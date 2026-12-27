import assert from 'node:assert/strict'
import test from 'node:test'
import {game, isOpen, rooms, step} from '../src/game.js'
import {lanternRooms} from '../src/lanterns.js'

function play(index) {
  const g = game(index)
  assert.equal(g.r.name, lanternRooms[index - 6].name)
  const p = g.p
  function tick(actions = {}) {
    step(g, actions, 1 / 120)
    assert.equal(p.dead, 0, 'No death on the route')
  }
  function reach(x, slab, jump = false) {
    for (let f = 0; f < 260; f++) {
      const stop = p.x + p.vx * Math.abs(p.vx) / (2 * (p.ground ? 74 : 43))
      const move = Math.abs(stop - x) > .04 ? Math.sign(x - stop) : 0
      tick({move, jump, jumpPress: jump && f === 0})
      if (p.on === slab && Math.abs(p.x - x) < .1 && Math.abs(p.vx) < 1) return
    }
    assert.fail(`Missed ${x} on slab ${slab}, at ${p.x}, ${p.y} on ${p.on}`)
  }
  function strike(expected) {
    tick({attackPress: true})
    for (let f = 0; f < 40; f++) tick()
    assert.equal(g.lanterns.mask, expected, 'One swing flips exactly one neighbourhood')
  }
  function turn() {
    const dest = 1 - g.view
    tick({turnPress:true})
    for (let f=0; f<55; f++) tick()
    assert.equal(g.view, dest)
  }
  function leave() {
    assert.equal(isOpen(g), true)
    for (let f = 0; !g.won && f < 300; f++) tick({move:1})
    assert.equal(g.won, true)
    assert.equal(g.events.filter(e => e.type==='open' && e.x===g.r.door).length, 1)
  }
  return {g, tick, reach, strike, turn, leave}
}

test('Marigold Thread allows an undo and requires darkening a lit lantern before the crossing', () => {
  const {g, reach, strike, turn, leave} = play(6)
  assert.equal(isOpen(g), false)
  assert.equal(g.lanterns.mask, 0b0101)
  strike(0b0110)
  strike(0b0101)
  assert.equal(isOpen(g), false)
  strike(0b0110)
  reach(5.8,0)
  strike(0b0001)
  assert.equal(isOpen(g), false)
  reach(10.3,0)
  strike(0b1111)
  reach(14.8,0)
  strike(0b1111) // The arch latches even if the last lamp takes another hit.
  reach(16.5,0)
  reach(21,1,true)
  turn()
  reach(31,2,true)
  leave()
})

test('Weaver’s Stair needs both angles, rethreads on the ride and remains reversible across the gap', () => {
  const {g, reach, strike, turn, leave} = play(7)
  assert.equal(g.lanterns.mask, 0b010010)
  const scene = g.r.createView(g)
  const middle = scene.root.children[2]
  const start = middle.position.x
  reach(3,0)
  reach(6.5,1,true)
  strike(0b010101)
  reach(11.2,2,true)
  strike(0b011011)
  assert.equal(isOpen(g),false)
  const thread = g.r.objective(g)
  turn()
  scene.update(g)
  assert.ok(Math.abs(middle.position.x - start - 5.2) < 1e-6)
  assert.notEqual(g.r.objective(g), thread)
  assert.equal(g.lanterns.mask, 0b011011, 'Turning only moves the threads')
  reach(21.1,2)
  strike(0b000111)
  reach(25.8,3,true)
  reach(30.5,4,true)
  strike(0b110111) // Wrong last lantern
  assert.equal(isOpen(g), false)
  strike(0b000111)
  reach(25.8,3,true)
  reach(21.1,2,true)
  turn()
  turn()
  reach(25.8,3,true)
  strike(0b111111)
  reach(30.5,4,true)
  leave()
})

test('Respawning preserves a partial thread, while restarting creates fresh lanterns and hints', () => {
  const {g, strike} = play(6)
  strike(0b0110)
  step(g, {reset:true}, 1/120)
  assert.ok(g.p.dead)
  for (let i=0; i<60; i++) step(g,{},1/120)
  assert.equal(g.p.dead, 0)
  assert.equal(g.lanterns.mask, 0b0110)
  assert.match(g.r.help(g), /undo/)
  assert.match(g.r.help(g), /dark/)
  assert.match(g.r.help(g), /lantern 2/)
  const restart = game(6)
  assert.equal(restart.lanterns.mask, 0b0101)
  assert.match(restart.r.help(restart), /undo/)
})

test('Every configuration has a progressive solution and the stair cannot be solved from just one side', () => {
  for (const index of [6,7]) {
    const r = rooms[index]
    const all = (1 << r.lamps.length) - 1
    // Derive direct neighbours from their physical spacing in each projection.
    const moves = [0,1].map(view => {
      const xs = r.lamps.map(([s, offset]) => r.slabs[s][0] + offset + view * (r.slabs[s][3] || 0))
      return xs.map(x => xs.reduce((mask, y, i) => Math.abs(y-x) < 5 ? mask | 1 << i : mask, 0))
    })
    if (index === 7) for (const side of moves) {
      const seen = new Set([r.initial])
      for (const mask of seen) for (const change of side) seen.add(mask ^ change)
      assert.ok(!seen.has(all))
    }
    assert.equal(r.distance.get(r.initial),index === 6 ? 3 : 4)
    for (let mask = 0; mask < all; mask++) {
      const g = game(index)
      g.lanterns.mask = mask
      g.r.help(g)
      g.r.help(g)
      const hint = g.r.help(g)
      const lamp = Number(hint.match(/lantern (\d)/)[1]) - 1
      const side = hint.includes('on the right') ? 1 : 0
      const after = mask ^ moves[side][lamp]
      assert.equal(r.distance.get(after), r.distance.get(mask) - 1)
    }
  }
})
