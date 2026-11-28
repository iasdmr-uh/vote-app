import { expect, test } from './api-fixture'

const joinCode = 'SyntheticJoinCode0123456789abcdefghijklmnop'

test('el aviso Asamblea creada no muestra el código de ingreso y el QR sigue disponible', async ({ page, api }) => {
  await page.addInitScript(() => sessionStorage.setItem('moderatorToken', 'synthetic-moderator-token'))
  api.on(({ request, url }) => {
    if (url.pathname.endsWith('/moderator/assemblies/active')) return { json: { assembly: null, completed: [] } }
    if (request.method() === 'POST' && url.pathname.endsWith('/moderator/assemblies')) {
      return { status: 201, json: { assemblyId: 'new-assembly', name: 'Asamblea de prueba', period: '2027–2029', status: 'lobby_open', joinCode, joinUrl: `http://localhost/?join=${joinCode}` } }
    }
    if (url.pathname.endsWith('/moderator/assemblies/new-assembly')) {
      return { json: { id: 'new-assembly', name: 'Asamblea de prueba', period: '2027–2029', status: 'lobby_open', completedAt: null, participants: [], participantCount: 0, rounds: [], positions: [] } }
    }
  })

  await page.goto('/moderator')
  await page.getByLabel('Nombre', { exact: true }).fill('Asamblea de prueba')
  await page.getByRole('button', { name: 'Crear Asamblea' }).click()

  const notice = page.locator('.notice.success')
  await expect(notice).toHaveText('Asamblea creada.')
  await expect(notice).not.toContainText(joinCode)
  await expect(notice).not.toContainText('Código de ingreso')
  await page.getByRole('link', { name: 'Asistencia' }).click()
  await expect(page.locator('.qr-panel img')).toBeVisible()
})
