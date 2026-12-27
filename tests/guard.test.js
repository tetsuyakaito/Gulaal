import {test} from 'node:test'
import assert from 'node:assert/strict'
import {game,step} from '../src/game.js'
import {clash} from '../src/guard.js'

test('A frontal swing connects once, three distinct impacts break the guard',()=>{
  const g=game(17),d=g.duel
  g.p.x=8;d.mode='warn';d.move='stomp';d.to=8;d.clock=d.span=1.4
  for(let i=1;i<=3;i++){
    step(g,{attackPress:true},1/120)
    for(let j=0;j<40;j++)step(g,{},1/120)
    assert.equal(d.guard,i%3)
  }
  assert.deepEqual(g.events.filter(e=>['block','crack'].includes(e.type)).map(e=>e.type),['block','block','crack'])
  assert.equal(d.hp,7);assert.equal(d.mode,'exposed')
})
test('Getting behind a guard or landing a dive bypasses the shield',()=>{
  const g=game(17),d=g.duel
  Object.assign(g.p,{attack:.25,face:-1})
  assert.ok(clash(g,d,-1,0,false))
  assert.equal(d.guard,0)
  g.hits.clear();Object.assign(g.p,{dive:true,face:1})
  assert.ok(clash(g,d,.4,-1,false))
  assert.equal(g.p.vy,11)
})
test('Keeper varies the attack chain and locks the warning point before the player dodges',()=>{
  function trial(roll){
    const g=game(4,()=>roll),d=g.duel
    g.p.x=2
    const moves=[]
    for(let n=0;n<1120&&!g.p.dead;n++){
      if(d.mode==='warn'){
        const to=d.to
        if(moves.at(-1)!==d.move)moves.push(d.move)
        step(g,{move:1},1/120)
        assert.equal(d.to,to)
      }else step(g,{},1/120)
    }
    return moves
  }
  assert.notDeepEqual(trial(.1),trial(.94))
})
