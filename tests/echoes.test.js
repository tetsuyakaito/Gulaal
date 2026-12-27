import assert from 'node:assert/strict'
import test from 'node:test'
import {game, isOpen, rooms, step} from '../src/game.js'
import {echoRooms} from '../src/echoes.js'

// Drive the same 120 Hz controller as main.js. No teleporting either actor.
function play(room) {
  const g=game(rooms.indexOf(echoRooms[room]))
  const {p,echo:e}=g
  const renderer=g.r.createView(g)
  const tick=(a={})=>{
    step(g,a,1/120)
    assert.equal(p.dead,0,'unexpected death')
  }
  const wait=(seconds=.55)=>{
    for(let i=0;i<seconds*120;i++)tick()
    renderer.update(g)
  }
  const turn=()=>{
    const target=1-g.view
    tick({turnPress:true})
    wait()
    assert.equal(g.view,target)
  }
  const strike=()=>{
    tick({attackPress:true})
    wait(.32)
  }
  const go=(x,on=0,jump=false)=>{
    for(let i=0;i<480;i++){
      const rest=p.x+p.vx*Math.abs(p.vx)/(2*(p.ground?74:43))
      const move=Math.abs(x-rest)<.04?0:Math.sign(x-rest)
      tick({move,jump,jumpPress:jump&&i===0})
      if(g.won || (p.on===on && Math.abs(p.x-x)<.09 && Math.abs(p.vx)<1)) return
    }
    assert.fail('Missed '+x+' on slab '+on+' at '+[p.x,p.y,p.on])
  }
  assert.equal(isOpen(g),false)
  return {g,e,go,wait,turn,strike}
}

test('Mirror screens change the distance between the siblings in both directions',()=>{
  const {g,e,go,turn,wait}=play(0)
  go(6); wait()
  assert.equal(e.count,1)
  turn()
  go(3); wait()
  assert.equal(e.count,1,'standing on gold alone cannot charge it')
  go(-1); go(3); wait()
  assert.equal(e.count,2)
  turn()
  go(10); go(7); wait()
  assert.equal(e.count,3)
  turn()
  go(1); go(6); wait()
  assert.ok(isOpen(g))
  turn()
  go(12); go(16,1,true); turn()
  go(23,2,true); go(26,2)
  assert.ok(g.won)
})

test('Record three footsteps, turn to answer each one and recover a missed beat on the next loop',()=>{
  const {g,e,go,turn,wait}=play(1)
  go(1); wait()
  assert.equal(e.stamps,1)
  turn(); wait()
  assert.equal(e.count,0)
  turn()
  go(5.4,2,true); wait()
  assert.equal(e.stamps,1,'third mark out of order')
  go(5.9,2); go(10,1,true); wait()
  go(5.4,2,true); wait()
  assert.equal(e.stamps,3)
  assert.equal(isOpen(g),false)
  turn()
  wait(2.5)
  assert.equal(e.count,0,'missed first beat')
  go(10,1,true)
  wait(12)
  assert.equal(e.count,1)
  go(1); wait(12)
  assert.equal(e.count,2)
  go(5.4,2,true); wait(12)
  assert.ok(isOpen(g))
  turn()
  go(5.9,2); go(10,1,true); go(11.3,1); go(15,3,true)
  turn()
  go(23,4,true); go(24,4)
  assert.ok(g.won)
})

test('The lamp can be rekindled at the last pair after walking into a stream or choosing the wrong projection',()=>{
  const {g,e,go,turn,strike}=play(2)
  go(6.2)
  assert.equal(e.lit,false)
  go(1.4); strike()
  assert.ok(e.lit && e.upper)
  go(6.2); strike()
  assert.equal(e.count,1)
  go(11.1); strike()
  go(15.6)
  assert.equal(e.lit,false,'upper rain blocks this view')
  go(6.2)
  assert.ok(e.lit)
  turn()
  go(11.1); strike()
  go(15.6); strike()
  assert.equal(e.count,2)
  turn()
  go(21.8); strike()
  go(25.6); strike()
  assert.ok(isOpen(g))
  go(27.2); go(31.1,1,true); go(34,1)
  assert.ok(g.won)
})

test('A turn cannot skip a stream, and an early trip to the locked arch leaves a route back',()=>{
  const {g,e,go,turn,strike}=play(2)
  go(1.4); strike()
  go(6.2)
  assert.ok(e.upper && e.lit)
  turn()
  assert.ok(!e.lit,'the shift crosses the upper stream')
  go(27.2); go(31.1,1,true); go(34,1)
  assert.equal(g.won,false)
  go(30.9,1); go(27,0,true)
  go(1.4)
  assert.ok(e.lit)
  turn()
  strike(); go(6.2); strike()
  assert.equal(e.count,1)
})

test('Mirror guidance reverses after overshooting and after meeting a screen',async()=>{
  const {mirrorGuide}=await import('../src/echoes.js')
  const {g,go,turn,wait}=play(0)
  const prompt=()=>mirrorGuide(g,a=>a)
  assert.match(prompt(),/^right/)
  go(8)
  assert.match(prompt(),/^left/)
  go(0);go(6);wait()
  assert.match(prompt(),/^turn/)
  turn()
  assert.match(prompt(),/^left/)
  go(-1)
  assert.match(prompt(),/^right/)
})
