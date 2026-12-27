import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {game, step, projected} from '../src/game.js'

function play(index) {
  const g = game(index)
  const {p, r, parade} = g
  const {slabs} = r
  function state() {
    return `${r.name} t=${g.time.toFixed(2)}, p=(${p.x.toFixed(2)},${p.y.toFixed(2)}), ledge=${p.on}`
  }
  function frame(a = {}) {
    step(g, a, 1/120)
    if (p.dead) assert.fail('Fell at ' + state())
    if (slabs[g.save[1]][5]) assert.fail('Unsafe checkpoint at ' + state())
  }
  const steer = x => {
    const stop = p.x + p.vx * Math.abs(p.vx) / (p.ground ? 148 : 86)
    return Math.abs(x - stop) > .03 ? Math.sign(x - stop) : 0
  }
  function walk(x) {
    for (let i = 0; i < 300; i++) {
      if (Math.abs(p.x - x) < .08 && Math.abs(p.vx) < 1 && p.ground) return
      frame({move: steer(x)})
    }
    assert.fail('Could not walk to ' + x + ' at ' + state())
  }
  function turn() {
    assert.ok(p.ground)
    const target = 1 - g.view
    frame({turnPress: true})
    for (let i = 0; i < 55 && g.view !== target; i++) frame()
    assert.equal(g.view, target)
  }
  // The next jump is pressed only on a stone. On drums the same held button
  // sustains a chain, with directional corrections and occasional air dashes.
  function fly(to, dash = false) {
    const drum = parade.drums.find(d => d.i === to)
    for (let i = 0; i < 230; i++) {
      const target = projected(slabs[to], g.view)
      frame({jump: true, jumpPress: !i && p.ground, move: steer(target), dashPress: dash && i === 68})
      const struck = parade.drums.find(d => d.pulse === .4)
      if (struck || p.ground) {
        assert.equal(struck?.i ?? p.on, to, 'Target ' + to + ' at ' + state())
        if (drum) {
          assert.equal(p.on, -1)
          assert.ok(p.vy > 15 && p.airDash)
        }
        return
      }
    }
    assert.fail('Missed ' + to + ' at ' + state())
  }
  function leap(x, to) {
    walk(x)
    fly(to)
  }
  function leave() {
    for (let i = 0; i < 300 && !g.won; i++) frame({move: 1})
    assert.ok(g.won, state())
    assert.equal(p.hp, 5)
  }
  return {g, frame, walk, leap, fly, turn, leave}
}

function festivalFork(high) {
  const run = play(20)
  const {g, leap, fly, turn} = run
  leap(3.2, 1)
  fly(2)
  leap(16.85, 3)
  fly(4)
  fly(5)
  leap(38.5, 6)
  turn()
  leap(51.65, 7)
  leap(59.1, 8)
  fly(9)
  fly(high ? 11 : 10, high)
  assert.equal(g.parade.feather, high)
  return run
}

for (const high of [false, true]) {
  test('Festival Drums via ' + (high ? 'the golden perch' : 'the lower bank'), () => {
    const {leap, fly, turn, leave} = festivalFork(high)
    leap(high ? 82 : 83, 12)
    fly(13)
    fly(14)
    fly(15)
    turn()
    leap(113, 16)
    turn()
    leap(126.6, 17)
    leap(134.5, 18)
    fly(19)
    fly(20)
    leap(156.75, 21)
    fly(22)
    leap(171.2, 23)
    leap(177.15, 24)
    leave()
  })

  for (const delay of [0, 150, high ? 425 : 405]) {
    test('Night Parade via ' + (high ? 'the golden perch' : 'the lower bank') + ' after ' + delay + ' frames', () => {
      const {g, frame, leap, fly, turn, leave} = play(21)
      for (let i = 0; i < delay; i++) frame()
      leap(3.15, 1)
      fly(2)
      fly(3)
      leap(24.7, 4)
      turn()
      leap(38.1, 5)
      leap(45.75, 6)
      fly(7)
      fly(8)
      fly(9)
      leap(75.4, 10)
      fly(11, true)
      turn()
      leap(93.2, 12)
      turn()
      leap(107.5, 13)
      leap(115.5, 14)
      fly(high ? 16 : 15, high)
      assert.equal(g.parade.feather, high)
      leap(high ? 131.05 : 130.65, 17)
      fly(18)
      fly(19)
      fly(20)
      leap(159.35, 21)
      fly(22)
      fly(23, true)
      turn()
      leap(186.1, 24)
      turn()
      leap(200.6, 25)
      leap(208.45, 26)
      fly(27)
      fly(28)
      leap(231.7, 29)
      leave()
    })
  }
}

test('The golden feather grants exactly one extra air dash and survives a missed landing', () => {
  const {g, frame, walk} = festivalFork(true)
  assert.equal(g.save[1], 10, 'The perch shares the bank below as a checkpoint')
  walk(80.7)
  frame({jump: true, jumpPress: true})
  for (let i = 0; i < 24; i++) frame({jump: true})
  const start = g.events.length
  for (const move of [1, -1, 1]) {
    frame({move, dashPress: true})
    for (let i = 0; i < 20; i++) frame()
    assert.equal(g.p.ground, false)
  }
  assert.equal(g.events.slice(start).filter(e => e.type === 'dash').length, 2)
  step(g, {reset: true}, 1/120)
  for (let i = 0; i < 60; i++) step(g, {}, 1/120)
  assert.equal(g.p.on, 10)
  assert.equal(g.view, 1)
  assert.ok(g.parade.feather && !g.parade.spent)
  assert.equal(game(21).parade.feather, false)
})

test('Every spring has a visible drum instead of a stone, and keeps its save on the bank', () => {
  const {g, frame, leap} = play(21)
  const platforms = g.r.slabs.map(() => new T.Group())
  const view = g.r.createView(g, platforms)
  for (const d of g.parade.drums) assert.equal(platforms[d.i].visible, false)
  leap(3.15, 1)
  assert.equal(g.save[1], 0)
  assert.equal(g.parade.drums[0].pulse, .4)
  const bodies = view.root.children.filter(o => o.isMesh)
  assert.equal(bodies.length, g.parade.drums.length)
  for (let i = 0; i < 12; ++i) {
    frame({jump: true})
    view.update(g)
    assert.equal(bodies[0].position.x, g.r.slabs[1][0])
  }
})
