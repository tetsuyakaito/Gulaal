// The sister calls from behind the wall. No rhythm check and no lost steps.
export const calls=[[0,2],[2,1,3],[3,2,0,4]]
export const xBell=i=>15+i*2.7
const done=g=>g.chime.round===calls.length
const event=(g,type,i)=>g.events.push({type,bellIndex:i,x:xBell(i),y:2.97})
const names=['far left','left','middle','right','far right']
export function bellGuide(g,key){
  const c=g.chime
  if(c.wait>0)return '“You heard me!”'
  if(c.show>=0)return 'Your sister is calling. Watch, then ring the same bells.'
  const next=calls[c.round][c.beat]
  if(c.near===next)return key('attack')+'   Ring this bell'
  if(!c.round||c.remind>0)return (xBell(next)>g.p.x?key('right'):key('left'))+'   Walk under the glowing bell'
  return 'Her call   ·   '+calls[c.round].slice(c.beat).map(i=>names[i]).join('  →  ')+'\n'+key('attack')+'   Ring the next bell'
}
function tick(g,dt){
  const {chime:c,p}=g
  if(done(g))return
  if(c.wait>0){
    c.wait-=dt
    if(c.wait<=0){
      c.round++;c.beat=0;g.hints=0
      if(done(g)){
        g.r.slabs[3][4]=false
        g.events.push({type:'turn',x:31,y:1})
        g.tip='She sent the bridge back. Ride it across.';g.tipTime=2.4
      }else{c.show=0;c.timer=0;c.lights=0}
    }
    return
  }
  const call=calls[c.round]
  c.remind=Math.max(0,c.remind-dt)
  const i=Math.round((p.x-15)/2.7)
  c.near=p.on===2&&i>=0&&i<5?i:-1
  if(p.on!==2)return
  if(c.show>=0){
    c.timer-=dt
    if(c.timer<=0){
      c.timer=.64
      if(c.show===call.length){c.show=-1;c.playing=-1}
      else{c.playing=call[c.show++];event(g,'bell',c.playing)}
    }
  }
  if(c.near<0||p.attack<=.055||g.hits.has(c))return
  g.hits.add(c)
  if(i!==call[c.beat]){
    c.remind=4
    if(c.show<0){g.tip='Follow the pink glow. Try again.';g.tipTime=.95}
    return
  }
  c.show=c.playing=-1;c.remind=0;g.tipTime=0
  event(g,'bell',i);c.lights|=1<<i
  if(++c.beat===call.length){
    c.wait=.8;event(g,'burst',i)
  }
}
function help(g){
  const c=g.chime
  if(done(g))return g.enemies[0].hp?'Defeat the kite on the far bank.':'Walk through the arch.'
  if(g.p.x<11&&g.p.on!==1)return 'Jump onto the pink stone and ride it to the bells.'
  if(c.wait>0)return 'Your sister heard you.'
  c.show=c.playing=-1
  c.remind=7
  return 'Ring the '+names[calls[c.round][c.beat]]+' bell. Look for the pink glow.'
}
export const courtyard={
  name:'The Two Courtyards',art:'inner',start:0,door:44,exitY:.5,
  slabs:[[-2,0,11],[7,.9,3.8,3.7],[20.4,.5,15],[31,1.6,4,5.15,true],[43,.5,9]],
  enemies:[[43,.5]],hint:'Answer your sister’s bells.',
  init(g){g.chime={lights:0,round:0,beat:0,wait:0,near:-1,show:0,timer:0,playing:-1,remind:0}},
  tick,help,solved:done,
  objective:g=>done(g)?'Bridge restored':'Her call '+(g.chime.round+1)+'/3',
  focusX(g){if(!done(g)&&g.p.x>=12&&g.p.x<=29)return 20.4}
}
