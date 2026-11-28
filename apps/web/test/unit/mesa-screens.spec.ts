import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { defaultMesaScreen, mesaScreenOf, mesaScreenPath, mesaScreens } from '../../src/mesa-screens'

describe('mesa screens', () => {
  test('mesaScreenPath: each screen has its own address under /moderator', () => {
    assert.deepEqual(mesaScreens.map(mesaScreenPath), ['/moderator/assembly', '/moderator/voting', '/moderator/attendance', '/moderator/projector'])
  })

  test('mesaScreenOf: reads the screen from its address, with or without a trailing slash', () => {
    assert.equal(mesaScreenOf('/moderator/attendance'), 'attendance')
    assert.equal(mesaScreenOf('/moderator/projector/'), 'projector')
  })

  test('mesaScreenOf: returns null for the bare mesa, unknown names and deeper paths', () => {
    assert.equal(mesaScreenOf('/moderator'), null)
    assert.equal(mesaScreenOf('/moderator/'), null)
    assert.equal(mesaScreenOf('/moderator/other'), null)
    assert.equal(mesaScreenOf('/moderator/voting/extra'), null)
    assert.equal(mesaScreenOf('/projector'), null)
  })

  test('defaultMesaScreen: a live assembly opens on voting and none opens on assembly', () => {
    assert.equal(defaultMesaScreen(true), 'voting')
    assert.equal(defaultMesaScreen(false), 'assembly')
  })
})
