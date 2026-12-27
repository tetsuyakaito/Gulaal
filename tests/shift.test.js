import test from 'node:test'
import assert from 'node:assert/strict'
import {game,step,projected,solid} from '../src/game.js'
import {createFoe} from '../src/foes.js'
import {nextNote,ring} from '../src/chimes.js'

test('Each flower puzzle is recoverable after every combination of strikes',()=>{
  for(const [round,goal] of [12,19,9].entries()){
    for(let lights=0;lights<32;lights++)for(const side of [0,1]){
      let state=lights
      for(const {i,side:view} of nextNote(round,lights,side))state=ring(round,state,i,view)
      assert.equal(state,goal)
    }
  }
})

test('Shifting early keeps the Keeper visible, stationary and shielded until the return',()=>{
  const g=game(4),e=g.enemies[0],foe=createFoe(true)
  const x=e.x
  for(let n=0;n<200;n++){
    step(g,{turnPress:n===0},1/120)
    foe.update(e,g.time,solid(g,e))
    foe.root.traverse(m=>{if(m.isMesh)assert.equal(m.material.opacity,1)})
  }
  assert.equal(e.x,x)
  assert.equal(solid(g,e),false)
  for(let n=0;n<55;n++)step(g,{turnPress:n===0},1/120)
  assert.ok(solid(g,e)&&e.wind>0)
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
    e.x=4;e.hp=2;cast(e)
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
