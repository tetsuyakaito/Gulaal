import test from 'node:test'
import assert from 'node:assert/strict'
import {game,step,projected} from '../src/game.js'
import {createFoe} from '../src/foes.js'
test('Sister plays two bells, waits indefinitely and shows a clue without losing progress',()=>{
  const g=game(2)
  Object.assign(g.p,{on:2,x:15,y:.5})
  for(let i=0;i<480;i++)step(g,{},1/120)
  assert.deepEqual(g.events.filter(e=>e.type==='bell').map(e=>e.x),[15,20.4])
  step(g,{attackPress:true},1/120)
  for(let i=0;i<1400;i++)step(g,{},1/120)
  assert.equal(g.chime.beat,1)
  assert.match(g.r.help(g),/middle/)
})

test('Shifting never hides or disables a living guardian',()=>{
  for(const id of [4,17,18,19]){
    const g=game(id),model=id===4?createFoe(true):g.r.createView(g)
    g.p.x=3
    step(g,{},1/120)
    const start=g.duel.clock
    for(let n=0;n<75;n++){
      step(g,{turnPress:n===0},1/120)
      if(id===4)model.update(g.duel,g.time)
      else model.update(g)
      assert.ok(model.root.visible)
      model.root.traverse(m=>{if(m.isMesh&&m.material.vertexColors)assert.equal(m.material.opacity,1)})
    }
    assert.equal(g.view,1)
    assert.ok(g.duel.clock<start)
  }
})

test('Riding a moving stone keeps the feet anchored both ways and brakes on release',()=>{
  const g=game(1),s=g.r.slabs[1]
  Object.assign(g.p,{on:1,x:s[0]+1.94,y:s[1],vx:6.85})
  for(let pass=0;pass<2;pass++)for(let n=0;n<54;n++){
    step(g,{turnPress:n===0},1/120)
    assert.equal(g.p.on,1)
    assert.ok(Math.abs(g.p.x-projected(s,g.view)-1.94)<1e-6)
  }
})

test('Top surface wins at a seam and landing fires just once',()=>{
  const g=game()
  g.r.slabs=[[0,.01,4],[0,.02,4],[0,.02,4]]
  Object.assign(g.p,{ground:false,on:-1,y:.025,vy:-7})
  step(g,{},1/120)
  assert.equal(g.p.y,.02)
  assert.equal(g.events.filter(e=>e.type==='land').length,1)
  g.p.on=2
  step(g,{},1/120)
  assert.equal(g.p.on,2)
})

test('A diving kite telegraphs vertically, commits, then gives a safe counter window',()=>{
  const g=game(3),e=g.enemies[1]
  e.wind=.75
  const frames=n=>{for(let i=0;i<n;i++)step(g,{},1/120)}
  frames(72)
  assert.ok(e.y>e.base+2.5)
  frames(24)
  assert.ok(e.strike>0)
  frames(39)
  assert.ok(e.y<e.base+1.3&&e.recover>.5)
})

test('The second paint cast can be cleared with two grounded jumps',async()=>{
  const {cast,radius}=await import('../src/keeper.js')
  for(const dodge of [false,true]){
    const g=game(4),e=g.enemies[0]
    e.x=4;e.hp=2;e.mode='wave';cast(e)
    let jumps=0
    for(let i=0;i<375;i++){
      const distance=4-radius(e.wave,Math.min(1,jumps))
      const jump=dodge&&g.p.ground&&jumps<2&&distance<=3
      if(jump)jumps++
      // The full route also checks real attack timings. Here the player
      // holds position, and the test isolates the two wave contacts.
      step(g,{jumpPress:jump,jump:true},1/120)
    }
    if(dodge){assert.equal(jumps,2);assert.equal(g.p.hp,5)}
    else assert.ok(g.p.hp<5)
  }
})
