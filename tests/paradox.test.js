import assert from 'node:assert/strict'
import test from 'node:test'
import {game, isOpen, rooms, step} from '../src/game.js'
import {createParadoxView, paradoxRoom} from '../src/paradox.js'

test('A missed pot comes back, then rides the shelf and drops into the lotus', () => {
  const g = game(rooms.indexOf(paradoxRoom))
  const dt = 1 / 120
  const tick = (actions = {}) => {
    step(g, actions, dt)
    assert.equal(g.p.dead, 0, 'The route is traversable without dying')
  }
  const approach = x => {
    const brake = g.p.ground ? 74 : 43
    const stop = g.p.x + g.p.vx * Math.abs(g.p.vx) / (2 * brake)
    return Math.abs(x - stop) < .04 ? 0 : Math.sign(x - stop)
  }
  function reach(x, on, jumping = false) {
    for (let i = 0; i < 250; i++) {
      tick({move: approach(x), jump: jumping, jumpPress: jumping && i === 0})
      if (g.p.ground && g.p.on === on && Math.abs(g.p.x-x) < .09 && Math.abs(g.p.vx)<1) return
    }
    assert.fail(`Did not reach ${x} on slab ${on}, player at ${g.p.x}, ${g.p.y}`)
  }
  tick()
  reach(3.35, 0)
  reach(6.52, 1, true)
  const origin = g.puzzle.x
  tick({attackPress: true})
  assert.equal(g.puzzle.phase, 'rolling')
  let fell = false
  for (let i = 0; i < 400 && g.puzzle.phase !== 'rest'; i++) {
    tick()
    if (g.puzzle.phase === 'falling' && g.puzzle.vy < 0) fell = true
  }
  assert.ok(fell)
  assert.equal(g.puzzle.phase, 'rest')
  assert.equal(g.puzzle.x, origin)
  assert.equal(isOpen(g), false)

  const visual = createParadoxView()
  visual.update(g)
  const vase = visual.root.children[0]
  const startX = vase.position.x
  tick({turnPress: true})
  for (let i = 0; i < 20; i++) tick()
  visual.update(g)
  assert.ok(vase.position.x > startX + 1 && vase.position.x < startX + 6)
  for (let i = 0; i < 45; i++) tick()
  assert.equal(g.p.on, 1)
  assert.ok(g.puzzle.x - origin > 7)
  assert.equal(isOpen(g), false)
  tick({attackPress: true})
  for (let i = 0; i < 180 && !isOpen(g); i++) tick()
  assert.equal(g.puzzle.phase, 'caught')
  assert.ok(isOpen(g))
  for (let i = 0; i < 300 && !g.won; i++) tick({move: 1})
  assert.ok(g.won, 'The exit arch is reachable from the aligned shelf')
})
