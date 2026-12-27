import assert from 'node:assert/strict'
import test from 'node:test'
import {game, isOpen, step} from '../src/game.js'
import {duelRooms} from '../src/duels.js'

function play(index) {
  const g = game(index)
  const {p, duel:d} = g
  const scene = g.r.createView(g)
  const describe = () => `${g.r.name} at ${p.x}, ${p.y}, enemy ${d.mode} at ${d.x}, ${d.y}, hp ${d.hp}`
  function tick(input={}) {
    step(g,input,1/120)
    if (g.events.length % 17 === 0) scene.update(g)
    assert.ok(!p.dead,describe())
  }
  function moveTo(x) {
    const stop = p.x + p.vx*Math.abs(p.vx)/(2*(p.ground?74:43))
    return Math.abs(x-stop)<.04 ? 0 : Math.sign(x-stop)
  }
  function reach(x, slab, jump=false) {
    for (let i=0;i<260;i++) {
      tick({move:moveTo(x),jump,jumpPress:jump && i===0})
      if (p.on===slab && Math.abs(p.x-x)<.11 && Math.abs(p.vx)<1) return
    }
    assert.fail(`Failed crossing to slab ${slab} at ${x}. ${describe()}`)
  }
  function turn() {
    while (!p.ground || g.freeze>0) tick()
    const expected = 1-g.view
    tick({turnPress:true})
    for (let i=0;i<56;i++) tick()
    assert.equal(g.view,expected)
  }
  function fight() {
    assert.equal(isOpen(g),false)
    let safeX, lastMode, changes=0, volleys=0, charges=0
    reach(4,0)
    for (let i=0;i<11000 && d.hp;i++) {
      if (d.phase!==g.view) {
        const saved = d.clock
        for (let j=0;j<50;j++) tick({attackPress:!p.attack})
        assert.equal(d.clock,saved)
        assert.match(g.r.help(g),/Turn/)
        turn()
        changes++
      }
      const high = d.kind==='bird' || d.kind==='pair' && d.phase===1
      const input={}
      if (d.mode==='warn' && lastMode!=='warn') {
        if (high) {
          volleys++
          const centre = d.lanes[(d.lanes.length-1)/2]
          safeX = centre + Math.sign(d.x-centre)*1.72
        } else charges++
      }
      if (high && (d.mode==='warn'||d.mode==='strike')) input.move=moveTo(safeX)
      if (!high && d.mode==='warn' && d.clock<.05) input.jumpPress=p.ground
      input.jump=true
      if (d.mode==='exposed') {
        const dx = d.x-p.x
        if (Math.abs(dx)>1.84 || p.face*dx<-.65) input.move=Math.sign(dx)
        input.jumpPress=high && p.ground
        input.attackPress=!p.attack && !d.cool && Math.abs(dx)<2.4
      }
      lastMode=d.mode
      const before = d.hp
      tick(input)
      if (d.hp<before) assert.equal(lastMode,'exposed')
    }
    assert.ok(isOpen(g),describe())
    assert.equal(p.hp,5,'Each attack can be avoided')
    assert.equal(changes, index===17?1:index===18?4:5)
    if(index!==18)assert.ok(charges>=3)
    if(index!==17)assert.ok(volleys>=3)
    assert.equal(g.events.filter(e=>e.type==='hit'||e.type==='burst').length,g.r.life)
    assert.equal(g.events.filter(e=>e.type==='open').length,1)
    scene.update(g)
    assert.equal(scene.root.visible,false)
  }
  function finish() {
    for(let i=0;i<240 && !g.won;i++) tick({move:1})
    assert.ok(g.won,describe())
  }
  return {g, fight, turn, reach, finish}
}

test('Brass Tusker has a double charge, a phase change and a moving bridge', () => {
  const {fight, reach, turn, finish}=play(17)
  fight()
  turn()
  reach(15.5,0)
  reach(20,1,true)
  turn()
  reach(31,2,true)
  finish()
})

test('Rainbird can be defeated by dodging the falling quills then striking in midair', () => {
  const {fight, reach, turn, finish}=play(18)
  fight()
  reach(15.5,0)
  reach(20,1,true)
  reach(24.4,2,true)
  turn()
  reach(34.8,3,true)
  reach(39,4,true)
  finish()
})

test('Keeper’s Strings alternates charge and feather patterns before the final two crossings', () => {
  const {fight, reach, turn, finish}=play(19)
  fight()
  turn()
  reach(15.5,0)
  reach(20,1,true)
  turn()
  reach(30,2,true)
  turn()
  reach(35,3,true)
  turn()
  reach(44,4,true)
  finish()
})

test('Standing inside a warning causes damage and respawning resumes the duel',()=>{
  for (const i of [17,18,19]) {
    const g=game(i)
    assert.equal(g.r.name,duelRooms[i-17].name)
    for (let f=0; f<500 && !g.p.hurt; f++) step(g,{move:g.p.x<3?1:0,attackPress:!g.p.attack},1/120)
    assert.equal(g.p.hp,4)
    assert.equal(g.duel.hp,g.r.life)
    step(g,{reset:true},1/120)
    assert.ok(g.p.dead)
    for(let f=0; f<60; f++) step(g,{},1/120)
    assert.equal(g.p.dead,0)
    assert.ok(g.p.hurt)
    assert.ok(!isOpen(g))
  }
})

test('A lethal charge preserves damage dealt and leaves the next opening playable', () => {
  const g = game(17)
  const {duel:d, p} = g
  const tick = input => step(g,input,1/120)
  function landBlow() {
    const hp = d.hp
    for (let i=0;i<1250 && d.hp===hp;i++) {
      const open = d.mode==='exposed'
      const move = open ? Math.sign(d.x-p.x) : Math.sign(4-p.x)
      tick({move, attackPress:open && !p.attack})
    }
    assert.equal(d.hp,hp-1)
  }
  landBlow()
  for(let i=0;i<4500 && !p.dead;i++) tick({move:Math.sign(4-p.x)})
  assert.ok(p.dead)
  assert.equal(p.hp,0)
  const remaining = d.clock
  for(let i=0;i<55;i++) tick({})
  assert.equal(p.dead,0)
  assert.equal(p.hp,5)
  assert.equal(d.hp,7)
  assert.ok(d.clock>=remaining-.05 || d.mode==='exposed')
  assert.ok(g.events.some(e=>e.type==='return'))
  landBlow()
})
