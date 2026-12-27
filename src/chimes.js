// A bit per bell, left to right. Flowers mark the target, not the current light.
// Each round begins with the previous answer still lit.
const patterns=[
  {flowers:0b01100, reach:1},
  {flowers:0b10011, reach:2},
  {flowers:0b01001, reach:1,wrap:true}
]
export const xBell=i=>15+i*2.7
export function echoIndex(round,i,view){
  const rule=patterns[round]
  const j=i+(view?(rule.wrap?2:1):-1)*rule.reach
  return rule.wrap&&view?(j+5)%5:j
}
export function ring(round,lights,i,view){
  const j=echoIndex(round,i,view)
  return lights^(1<<i)^(j>=0&&j<5?1<<j:0)
}
export function nextNote(round,lights,view){
  const target=patterns[round].flowers
  const queue=[[lights,[]]],seen=new Set([lights])
  for(const [state,path] of queue){
    if(state===target)return path
    for(const side of [view,1-view])for(let i=0;i<5;i++){
      const next=ring(round,state,i,side)
      if(seen.has(next))continue
      seen.add(next)
      queue.push([next,[...path,{i,side}]])
    }
  }
  return null
}
const done=g=>g.chime.round===patterns.length
function tick(g,dt){
  const c=g.chime,p=g.p
  if(done(g))return
  if(c.wait>0){
    c.wait-=dt
    if(c.wait<=0){
      c.round++;g.hints=0
      if(done(g)){
        g.r.slabs[3][4]=false
        g.events.push({type:'turn',x:31,y:1})
        g.tip='The bridge is back. Ride it across the gap.';g.tipTime=3
      }else c.flowers=patterns[c.round].flowers
    }
    return
  }
  const i=Math.round((p.x-15)/2.7)
  c.near=p.on===2&&i>=0&&i<5&&Math.abs(p.x-xBell(i))<=1.28?i:-1
  if(c.near<0||p.attack<=.055||g.hits.has(c))return
  g.hits.add(c)
  c.lights=ring(c.round,c.lights,i,g.view)
  for(const k of [i,echoIndex(c.round,i,g.view)])if(k>=0&&k<5)g.events.push({type:'bell',x:xBell(k),y:2.45})
  g.tipTime=0
  if(c.lights===c.flowers){
    c.wait=.85
    g.events.push({type:'burst',x:xBell(2),y:3.3})
  }
}
function help(g){
  const c=g.chime
  if(done(g))return g.enemies[0].hp?'Defeat the kite on the far bank.':'Walk through the arch.'
  if(g.p.x<11)return 'Jump onto the pink stone. Shift it to the right while standing on it.'
  if(!g.hints)return 'Only bells with flowers should glow. A strike switches both the bell and its neighbour on or off.'
  const next=nextNote(c.round,c.lights,g.target)?.[0]
  if(!next)return 'Watch the flowers change.'
  return (next.side!==g.target?'Shift first. ':'')+'Strike bell '+(next.i+1)+' counting from the left. Ask again for the next move.'
}
export const courtyard={
  name:'The Two Courtyards',art:'inner',start:0,door:44,exitY:.5,
  slabs:[[-2,0,11],[7,.9,3.8,5],[20.4,.5,15],[31,1.6,4,6,true],[43,.5,9]],
  enemies:[[43,.5]],hint:'Light only the bells with flowers.',
  init(g){g.chime={lights:0,flowers:patterns[0].flowers,round:0,wait:0,near:-1}},
  tick,help,solved:done,
  objective:g=>done(g)?'Bridge restored':'Flowers '+(g.chime.round+1)+'/3',
  focusX(g,span){
    if(!done(g)&&g.p.x>=14&&g.p.x<=27)return 20.4
  }
}
