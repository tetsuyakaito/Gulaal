import test from 'node:test'
import assert from 'node:assert/strict'
import {game,rooms,projected,step} from '../src/game.js'
const dt=1/120
test('Only one sunlight puzzle remains per visit',()=>{
  assert.deepEqual(rooms.filter(r=>r.plans).map(r=>r.plans.length),[1,1,1])
})

test('Close edge contacts land on both ends of static, painted, lift and flower ledges',()=>{
  for(const [id,i] of [[0,1],[1,1],[8,1],[9,1],[10,2],[12,2],[15,1],[19,1]]){
    for(const view of [0,1])for(const sign of [-1,1]){
      const g=game(id),s=g.r.slabs[i],x=projected(s,view)
      g.view=g.target=view
      Object.assign(g.p,{x:x+sign*(s[2]/2+.26),y:s[1]+.012,vy:-5,ground:false,on:-1})
      step(g,{},dt)
      assert.equal(g.p.on,i,[id,view,sign].join('/'))
      assert.ok(Math.abs(g.p.x-x)<=s[2]/2)
      for(let n=0;n<35;n++)step(g,{},dt)
      assert.equal(g.p.on,i)
    }
  }
})

test('No two nearby ledges overlap through either direction of a shift',()=>{
  for(const [id,r] of rooms.entries())for(let k=0;k<=30;k++){
    const v=k/30
    for(let i=0;i<r.slabs.length;i++)for(let j=0;j<i;j++){
      const a=r.slabs[i],b=r.slabs[j]
      if(Math.abs(a[1]-b[1])>3)continue // high alternate feather route
      const gap=Math.abs(projected(a,v)-projected(b,v))-(a[2]+b[2])/2
      assert.ok(gap>=-.00001,'room '+id+' slabs '+i+'/'+j+' at '+v+' overlap by '+(-gap))
    }
  }
})

test('An upward jump and a deep side miss cannot snap onto a platform',()=>{
  for(const vy of [4,-4]){
    const g=game(8)
    Object.assign(g.p,{x:5.52,y:-.21,vy,vx:6,ground:false,on:-1})
    step(g,{move:1,jump:true},dt)
    assert.equal(g.p.on,-1)
  }
})

test('Ten beginner takeoff timings using quick Up taps can reach the first pink stone',()=>{
  let landed=0
  for(let trial=0;trial<10;trial++){
    const g=game(0)
    for(let t=0;t<57;t++)step(g,{turnPress:t===0},dt)
    const start=29+4*trial
    for(let t=0;t<205;t++){
      step(g,{move:1,jumpPress:t===start,jump:t>=start&&t<start+8},dt)
      if(g.p.dead||g.p.on===1)break
    }
    if(g.p.on===1)landed++
  }
  assert.ok(landed>=9,'landed '+landed+'/10')
})

test('All four bosses take back hits during the shift and in both settled views',()=>{
  for(const id of [4,17,18,19])for(const state of ['near','turning','far']){
    const g=game(id),d=g.duel
    Object.assign(d,{mode:'warn',move:'rush',x:5,y:1.2,dir:1,clock:.65,span:.65,to:9})
    g.p.x=3.5
    if(state==='far')g.target=g.view=1
    const hp=d.hp
    step(g,{turnPress:state==='turning',attackPress:true},dt)
    assert.equal(d.hp,hp-1)
    assert.equal(d.guard,0)
  }
})
