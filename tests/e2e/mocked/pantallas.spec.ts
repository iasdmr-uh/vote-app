import type { Page } from '@playwright/test'
import { expect, test, type MockApi } from './api-fixture'

const screens = [
  { name: 'Asamblea', path: '/moderator/assembly' },
  { name: 'Votación', path: '/moderator/voting' },
  { name: 'Asistencia', path: '/moderator/attendance' },
  { name: 'Proyector', path: '/moderator/projector' },
] as const

async function signedIn(page: Page, assemblyId = 'synthetic-assembly') {
  await page.addInitScript((id) => {
    sessionStorage.setItem('moderatorToken', 'synthetic-moderator-token')
    if (id) sessionStorage.setItem('assemblyId', id)
    localStorage.setItem('assemblyJoinCode', 'SYNTH1')
    localStorage.setItem('assemblyJoinCodeAssemblyId', id)
  }, assemblyId)
}

function liveAssembly(api: MockApi, overrides: Record<string, unknown> = {}) {
  api.on(({ request, url }) => {
    if (request.method() === 'GET' && url.pathname.endsWith('/moderator/assemblies/synthetic-assembly')) {
      return { json: {
        id: 'synthetic-assembly', name: 'Asamblea de prueba', status: 'in_progress', completedAt: null,
        participants: [{ id: 'p1', firstName: 'Ana', lastName: 'Reyes' }, { id: 'p2', firstName: 'Luis', lastName: 'Mejía' }],
        participantCount: 2, attendanceRound: null, rounds: [], ...overrides,
      } }
    }
  })
}

const closedRound = {
  id: 'r1', title: 'Presidencia', status: 'published', format: 'single_choice', category: 'office', participationCount: 2, eligibleCount: 2,
  options: [{ id: 'a', label: 'Alfa' }, { id: 'b', label: 'Beta' }],
  results: [{ optionId: 'a', label: 'Alfa', count: 2 }, { optionId: 'b', label: 'Beta', count: 0 }], officialResult: null,
  outcome: { seats: 1, base: 2, threshold: 2, elected: ['a'], runoff: [], openSeats: 0 },
}

const openRound = { id: 'r2', title: 'Secretaría', status: 'open', format: 'single_choice', category: 'office', participationCount: 0, options: [{ id: 'x', label: 'Rosa' }, { id: 'y', label: 'Pedro' }], officialResult: null }

function menu(page: Page) {
  return page.getByRole('navigation', { name: 'Pantallas de la mesa' })
}

test('la mesa abre en Votación con una Asamblea activa', async ({ page, api }) => {
  await signedIn(page)
  liveAssembly(api)

  await page.goto('/moderator')

  await expect(page).toHaveURL(/\/moderator\/voting$/)
  const toggle = page.getByRole('button', { name: 'Menú' })
  if (await toggle.isVisible()) await toggle.click()
  await expect(menu(page).getByRole('link', { name: 'Votación' })).toHaveAttribute('aria-current', 'page')
})

test('la mesa abre en Votación al recuperar la Asamblea activa tras ingresar la credencial', async ({ page, api }) => {
  liveAssembly(api)
  api.on(({ url }) => url.pathname.endsWith('/moderator/assemblies/active')
    ? { json: { assembly: { id: 'synthetic-assembly', name: 'Asamblea de prueba', status: 'in_progress' } } }
    : undefined)

  await page.goto('/moderator')
  await page.getByLabel('Credencial de moderación').fill('synthetic-moderator-token')
  await page.getByRole('button', { name: 'Continuar' }).click()

  await expect(page).toHaveURL(/\/moderator\/voting$/)
})

test('la mesa abre en Asamblea cuando no hay Asamblea activa', async ({ page, api }) => {
  await signedIn(page, '')

  await page.goto('/moderator')

  await expect(page).toHaveURL(/\/moderator\/assembly$/)
  await expect(page.getByRole('heading', { name: 'Crear Asamblea' })).toBeVisible()
})

test('una Asamblea finalizada abre en Asamblea con el acta', async ({ page, api }) => {
  await signedIn(page)
  liveAssembly(api, { status: 'completed', completedAt: '2026-11-08T20:00:00.000Z', rounds: [closedRound] })

  await page.goto('/moderator')

  await expect(page).toHaveURL(/\/moderator\/assembly$/)
  await expect(page.getByRole('button', { name: 'Imprimir o guardar PDF' })).toBeVisible()
})

test('una dirección desconocida de la mesa vuelve a la pantalla de inicio', async ({ page, api }) => {
  await signedIn(page)
  liveAssembly(api)

  await page.goto('/moderator/otra-cosa')

  await expect(page).toHaveURL(/\/moderator\/voting$/)
})

test('el menú lleva a cada pantalla con su dirección, y recargar o volver la conserva', async ({ page, api }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await signedIn(page)
  liveAssembly(api, { rounds: [closedRound] })
  await page.goto('/moderator')
  await expect(menu(page).getByRole('link')).toHaveText(['Asamblea', 'Votación', 'Asistencia', 'Proyector'])

  for (const screen of screens) {
    await menu(page).getByRole('link', { name: screen.name }).click()
    await expect(page).toHaveURL(new RegExp(`${screen.path}$`))
    await expect(menu(page).getByRole('link', { name: screen.name })).toHaveAttribute('aria-current', 'page')
  }

  await page.reload()
  await expect(page).toHaveURL(/\/moderator\/projector$/)
  await expect(page.getByRole('button', { name: 'Abrir proyector' })).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL(/\/moderator\/attendance$/)
  await expect(page.getByRole('heading', { name: 'Participantes' })).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\/moderator\/voting$/)
  await expect(page.getByRole('heading', { name: 'Resultados' })).toBeVisible()
})

test('cada control aparece solo en la pantalla de su dominio', async ({ page, api }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await signedIn(page)
  liveAssembly(api, { status: 'lobby_open', rounds: [closedRound] })

  const controls: Record<string, (p: Page) => ReturnType<Page['locator']>> = {
    Asamblea: (p) => p.getByRole('button', { name: 'Finalizar Asamblea…' }),
    Votación: (p) => p.getByRole('heading', { name: 'Avance por elección' }),
    VotaciónRegistro: (p) => p.getByRole('heading', { name: 'Resultados' }),
    VotaciónPapeleta: (p) => p.getByRole('button', { name: 'Preparar otra papeleta' }),
    Asistencia: (p) => p.getByRole('heading', { name: 'Participantes' }),
    AsistenciaCerrar: (p) => p.getByRole('button', { name: 'Cerrar ingreso' }),
    AsistenciaCodigo: (p) => p.getByRole('button', { name: 'Nuevo código' }),
    ProyectorAbrir: (p) => p.getByRole('button', { name: 'Abrir proyector' }),
    ProyectorOficiales: (p) => p.getByRole('button', { name: 'Presentar oficiales' }),
  }
  const home: Record<string, string> = {
    Asamblea: 'Asamblea', Votación: 'Votación', VotaciónRegistro: 'Votación', VotaciónPapeleta: 'Votación',
    Asistencia: 'Asistencia', AsistenciaCerrar: 'Asistencia', AsistenciaCodigo: 'Asistencia',
    ProyectorAbrir: 'Proyector', ProyectorOficiales: 'Proyector',
  }

  await page.goto('/moderator')
  for (const screen of screens) {
    await menu(page).getByRole('link', { name: screen.name }).click()
    await expect(page).toHaveURL(new RegExp(`${screen.path}$`))
    for (const [control, find] of Object.entries(controls)) {
      await expect(find(page), `${control} en ${screen.name}`).toHaveCount(home[control] === screen.name ? 1 : 0)
    }
  }
})

test('el encabezado de la mesa ya no trae Abrir proyector', async ({ page, api }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await signedIn(page)
  liveAssembly(api)

  for (const screen of screens) {
    await page.goto(screen.path)
    await expect(page.locator('header').getByText('Abrir proyector')).toHaveCount(0)
  }
  await expect(page.locator('header').getByRole('link', { name: 'Delegado' })).toBeVisible()
})

test('Finalizar Asamblea está solo en Asamblea, pide confirmación y espera a que cierre la votación abierta', async ({ page, api }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  let status = 'open'
  let completed = false
  await signedIn(page)
  api.on(({ request, url }) => {
    if (request.method() === 'POST' && url.pathname.endsWith('/moderator/assemblies/synthetic-assembly/complete')) {
      completed = true
      return { status: 201, json: { id: 'synthetic-assembly', status: 'completed' } }
    }
    if (request.method() === 'GET' && url.pathname.endsWith('/moderator/assemblies/synthetic-assembly')) {
      return { json: {
        id: 'synthetic-assembly', name: 'Asamblea de prueba', status: completed ? 'completed' : 'in_progress', lobbyStatus: 'lobby_closed', completedAt: null,
        participants: [{ id: 'p1', firstName: 'Ana', lastName: 'Reyes' }], participantCount: 1, attendanceRound: null,
        rounds: [{ ...openRound, status }],
      } }
    }
  })

  await page.goto('/moderator/voting')
  await expect(page.getByRole('button', { name: /Finalizar Asamblea/ })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Finalizar Asamblea' })).toHaveCount(0)

  await menu(page).getByRole('link', { name: 'Asamblea' }).click()
  const finish = page.getByRole('button', { name: 'Finalizar Asamblea…' })
  await expect(finish).toBeDisabled()

  status = 'closed'
  await page.reload()
  await expect(finish).toBeEnabled()
  await finish.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  expect(completed).toBe(false)
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  expect(completed).toBe(false)
  await finish.click()
  await dialog.getByRole('button', { name: 'Finalizar Asamblea' }).click()
  await expect.poll(() => completed).toBe(true)
})

test('la alerta de limpieza del secreto vive en Asamblea', async ({ page, api }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await signedIn(page)
  liveAssembly(api, { rounds: [{ ...closedRound, secrecyCleanupPending: true }] })

  await page.goto('/moderator/voting')
  await expect(page.getByRole('alert').filter({ hasText: 'Limpieza del secreto del voto pendiente' })).toHaveCount(0)
  await menu(page).getByRole('link', { name: 'Asamblea' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Limpieza del secreto del voto pendiente' })).toBeVisible()
})

test('en una pantalla angosta el menú se esconde tras un botón de menú', async ({ page, api }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await signedIn(page)
  liveAssembly(api)
  await page.goto('/moderator')

  const toggle = page.getByRole('button', { name: 'Menú' })
  await expect(toggle).toBeVisible()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(menu(page).getByRole('link', { name: 'Asistencia' })).toBeHidden()

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await menu(page).getByRole('link', { name: 'Asistencia' }).click()
  await expect(page).toHaveURL(/\/moderator\/attendance$/)
  await expect(menu(page).getByRole('link', { name: 'Asistencia' })).toBeHidden()
})

test('en una pantalla ancha el menú está a la vista y no hay botón de menú', async ({ page, api }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await signedIn(page)
  liveAssembly(api)
  await page.goto('/moderator')

  await expect(page.getByRole('button', { name: 'Menú' })).toBeHidden()
  await expect(menu(page).getByRole('link', { name: 'Asistencia' })).toBeVisible()
})

test('la credencial sigue valiendo al cambiar de pantalla y al recargar, sin pedirla otra vez', async ({ page, api }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  let sessionChecks = 0
  liveAssembly(api)
  api.on(({ url }) => {
    if (url.pathname.endsWith('/moderator/session')) sessionChecks += 1
    if (url.pathname.endsWith('/moderator/assemblies/active')) return { json: { assembly: { id: 'synthetic-assembly', name: 'Asamblea de prueba', status: 'in_progress' } } }
  })

  await page.goto('/moderator')
  await page.getByLabel('Credencial de moderación').fill('synthetic-moderator-token')
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page).toHaveURL(/\/moderator\/voting$/)
  const checksAfterSignIn = sessionChecks

  for (const name of ['Asistencia', 'Proyector', 'Asamblea']) {
    await menu(page).getByRole('link', { name }).click()
    await expect(page.getByLabel('Credencial de moderación')).toHaveCount(0)
  }
  expect(sessionChecks).toBe(checksAfterSignIn)

  await page.reload()
  await expect(page).toHaveURL(/\/moderator\/assembly$/)
  await expect(page.getByRole('button', { name: 'Finalizar Asamblea…' })).toBeVisible()
  await expect(page.getByLabel('Credencial de moderación')).toHaveCount(0)
})
