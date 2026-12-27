import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {game, isOpen, projected, step} from '../src/game.js'

const dt = 1 / 120

// Simulate only controls. Jump targets aim a little inside the next stone,
// allowing each landing to be followed by a short run to its takeoff point.
function runner(index) {
  const g = game(index)
  const {p, r} = g, stones = r.slabs
  function where() {
    return `${r.name} at t=${g.time.toFixed(2)}, p=(${p.x.toFixed(2)},${p.y.toFixed(2)}), on ${p.on}, view=${g.view}`
  }
  function tick(input = {}) {
    step(g, input, dt)
    if (p.dead) assert.fail('Unexpected death: ' + where())
    if (stones[g.save[1]][5]) assert.fail('Checkpoint on temporary ledge: ' + where())
  }
  function wait(until, input = () => ({})) {
    for (let i = 0; i < 800; ++i) {
      if (until()) return
      tick(input(i))
    }
    assert.fail('Timed out: ' + where())
  }
  function move(x) {
    const stop = p.x + p.vx * Math.abs(p.vx) / (p.ground ? 148 : 86)
    return Math.abs(x - stop) < .04 ? 0 : Math.sign(x - stop)
  }
  function walk(x) {
    wait(() => p.ground && Math.abs(p.x - x) < .08 && Math.abs(p.vx) < .9,
      () => ({move: move(x)}))
  }
  function jump(to, {dash = false, strike = false} = {}) {
    const s = stones[to]
    const x = projected(s, g.view) - (to === stones.length - 1 ? 2.2 : 0)
    assert.ok(!s[4], 'Cannot jump onto a missing ledge')
    tick({jumpPress: true, jump: true, move: move(x)})
    wait(() => p.ground, i => ({
      jump: true, move: move(x), dashPress: dash && i === 43, attackPress: strike && i === 24
    }))
    assert.equal(p.on, to, where())
  }
  function leap(from, to, options) {
    walk(from)
    jump(to, options)
  }
  function turn() {
    const v = 1 - g.view
    tick({turnPress: true})
    wait(() => g.view === v)
  }
  function leave() {
    for (const e of g.enemies) {
      wait(() => e.hp <= 0, () => {
        const dx = e.x - p.x
        const facing = Math.sign(dx) === p.face
        return {
          move: !facing || Math.abs(dx) > 1.9 ? Math.sign(dx) : 0,
          attackPress: facing && Math.abs(dx) < 2.24 && !p.attack
        }
      })
    }
    assert.ok(isOpen(g))
    wait(() => g.won, () => ({move: move(r.door)}))
    assert.equal(p.hp, 5)
  }
  return {g, p, stones, tick, wait, walk, jump, leap, turn, leave}
}

test('Water Stairs: two bells call ferries, which carry the rider between checkpoint islands', () => {
  const {g, p, stones, wait, walk, jump, leap, turn, leave} = runner(8)
  function cross(bell, island, takeoff, end) {
    const ferry = stones[island + 1]
    assert.ok(ferry[4])
    assert.equal(isOpen(g), false)
    leap(g.r.bells[bell][0], island, {strike: true})
    assert.ok(g.bells[bell])
    assert.equal(ferry[4], false)
    leap(takeoff, island + 1)
    const offset = p.x - ferry[0]
    wait(() => ferry[0] > end - .25)
    assert.ok(Math.abs(p.x - ferry[0] - offset) < .4)
    jump(island + 2)
  }

  leap(3.1, 1)
  walk(8.9)
  wait(() => p.y > 1.65)
  jump(2)
  cross(0, 2, 15.8, 26.6)
  leap(35, 5)
  turn()
  leap(48.4, 6)
  walk(55)
  wait(() => stones[7][1] < 1)
  jump(7)
  walk(60.8)
  wait(() => p.y > 2.75)
  jump(8)
  cross(1, 8, 68, 79)
  leap(86.9, 11)
  walk(93)
  wait(() => p.y > 2.2)
  jump(12)
  leave()
})

test('Marigold Run: chain the flowers, ride both painted stones and defeat the kite', () => {
  const {g, leap, turn, leave} = runner(9)
  leap(3, 1)
  leap(8.4, 2)
  leap(15.3, 3)
  leap(20.2, 4)
  leap(25.3, 5)
  leap(30.8, 6)
  leap(38, 7)
  turn()
  leap(50, 8)
  leap(57, 9)
  leap(62, 10)
  leap(67.2, 11)
  leap(72.55, 12)
  leap(78.5, 13)
  turn()
  leap(86.25, 14)
  const time = g.steps.find(m => m.i === 14).time
  turn()
  assert.equal(g.steps.find(m => m.i === 14).time, time, 'Turning suspends the fuse')
  leap(98.95, 15)
  leap(104.5, 16)
  leave()
})

test('Sky Procession: trade lifts, dash across the breach, then escape the last falling stone', () => {
  const {g, p, stones, walk, wait, leap, jump, turn, leave} = runner(10)
  leap(3, 1)
  walk(8.65)
  wait(() => p.y > 1.55)
  jump(2)
  walk(14.45)
  wait(() => p.y > 2.95)
  jump(3)
  leap(21.75, 4)
  leap(27, 5)
  leap(32.7, 6)
  leap(39.9, 7)
  turn()
  leap(53, 8)
  walk(59.5)
  wait(() => stones[9][1] < 1)
  jump(9)
  walk(65.5)
  wait(() => p.y > 2.85)
  jump(10)
  leap(71.4, 11)
  assert.ok(g.stepsDashTip)
  leap(79, 12, {dash: true})
  leap(89.5, 13)
  leap(95.3, 14)
  leap(100.9, 15)
  walk(108)
  wait(() => stones[16][1] < 1)
  jump(16)
  walk(113.5)
  wait(() => p.y > 2.1)
  jump(17)
  walk(119.5)
  wait(() => p.y > 2.55)
  jump(18)
  leap(125.35, 19)
  leave()
})

test('A collapsed stone loses collision and visibility, then grows back after a safe respawn', () => {
  const {g, p, stones, leap} = runner(9)
  const meshes = stones.map(() => new T.Group())
  const view = g.r.createView(g, meshes)
  leap(3, 1)
  assert.equal(g.save[1], 0)
  let fell = false, returned = false
  for (let frame = 0; frame < 480; ++frame) {
    step(g, {}, dt)
    view.update(g)
    assert.equal(meshes[1].visible, !stones[1][4])
    if (stones[1][4] && !p.ground) fell = true
    if (fell && p.ground && p.on === 0) returned = true
  }
  assert.ok(returned && meshes[1].visible)
  leap(3, 1)
  leap(8.4, 2)
  leap(15.3, 3)
  assert.equal(g.save[1], 2)
  assert.equal(game(9).r.slabs[1][4], false, 'Fresh runs start intact')
})

test('A running first jump lands throughout the lift cycle, including rising-edge contacts', () => {
  for (const index of [8, 10]) {
    for (let delay = 0; delay < 4.6; delay += .08) {
      const {g, p, tick, wait} = runner(index)
      wait(() => g.time >= delay)
      wait(() => p.x >= 2.9, () => ({move: 1}))
      tick({jumpPress: true, jump: true, move: 1})
      wait(() => p.ground, () => ({move: p.x < 7.3 ? 1 : 0, jump: true}))
      assert.equal(p.on, 1, `Opening jump after ${delay}s in ${g.r.name}`)
    }
  }
})

test('An abandoned ferry returns to the bell island after the rider respawns', () => {
  const {g, p, stones, jump, leap, walk, wait} = runner(8)
  const meshes = stones.map(() => new T.Group())
  const view = g.r.createView(g, meshes)
  assert.equal(meshes[3].visible, false)
  leap(3.1, 1)
  walk(8.9)
  wait(() => p.y > 1.65)
  jump(2)
  leap(14, 2, {strike: true})
  view.update(g)
  assert.ok(meshes[3].visible)
  assert.equal(meshes[9].visible, false)
  leap(15.8, 3)
  wait(() => stones[3][0] > 23)
  step(g, {reset: true}, dt)
  for (let i = 0; i < 60; ++i) step(g, {}, dt)
  assert.equal(p.on, 2)
  assert.ok(g.bells[0])
  walk(15.8)
  wait(() => stones[3][0] < 20.5)
  jump(3)
  assert.equal(g.save[1], 2)
})
