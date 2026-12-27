import assert from 'node:assert/strict'
import {test} from 'node:test'
import {game,isOpen,step,rooms} from '../src/game.js'
import {order} from '../src/campaign.js'
import {trace} from '../src/expedition.js'

test('Every room has one place in the story',()=>{
  assert.equal(new Set(order).size,rooms.length)
  assert.equal(order.length,rooms.length)
  for(const id of order)assert.ok(game(id).r.name)
})

function solutions(plan){
  const found=[]
  for(let k=0;k<3**plan.count;k++){
    const dials=Array.from({length:plan.count},(_,i)=>Math.floor(k/3**i)%3)
    if(trace(plan,dials).done)found.push(dials)
  }
  return found
}

for(const id of [14,15,16])test(rooms[id].name+' · unique light paths, sword strikes and full route',()=>{
  const g=game(id),{p,r}=g
  const tick=(a={})=>{step(g,a,1/120);assert.ok(!p.dead,'fell near '+p.x)}
  function moveTo(x){
    const stop=p.x+p.vx*Math.abs(p.vx)/(p.ground?148:86)
    return Math.abs(stop-x)<.04?0:Math.sign(x-stop)
  }
  function walk(x){
    for(let i=0;i<420;i++){
      if(g.won||p.ground&&Math.abs(x-p.x)<.1&&Math.abs(p.vx)<1)return
      tick({move:moveTo(x)})
    }
    assert.fail('walk '+x)
  }
  function turn(){
    tick({turnPress:true})
    for(let i=0;i<54;i++)tick()
  }
  function jump(x,i){
    tick({jumpPress:true,jump:true,move:1})
    for(let k=0;k<130&&!p.ground;k++)tick({move:moveTo(x),jump:true})
    assert.equal(p.on,i)
  }
  for(const [index,plan] of r.plans.entries()){
    assert.equal(g.prism.stage,index)
    assert.equal(isOpen(g),false)
    const found=solutions(plan)
    assert.equal(found.length,1)
    assert.ok(r.help(g))
    for(const [i,value] of found[0].entries()){
      walk(6+(i-(plan.count-1)*.5)*2.55)
      for(let k=0;k<value;k++){
        tick({attackPress:true})
        for(let j=0;j<36;j++)tick()
      }
    }
    for(let i=0;i<110;i++)tick()
  }
  assert.equal(isOpen(g),true)
  walk(14.5);jump(19,1);turn();walk(26.55);jump(31,2)
  if(id!==14){
    turn();walk(33);jump(37,3);turn();walk(45.1);jump(49.5,4)
  }
  walk(r.door)
  assert.ok(g.won)
})
