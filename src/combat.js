import {clash} from './guard.js'
import {cast,tickWave,waveHint} from './keeper.js'

export const high=d=>d.kind==='bird'||d.kind==='pair'&&d.phase===1
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const curve=t=>t*t*(3-2*t)
const cue=(g,type,d)=>g.events.push({type,x:d.x,y:d.y})
export function ready(d,kind){
  return Object.assign(d,{kind,phase:0,cool:0,guard:0,flash:0,lanes:[],mode:'waiting',clock:1,span:1,
    last:'',queue:[],round:0,life:d.hp})
}
function enter(d,mode,time){
  d.mode=mode;d.clock=d.span=time;d.from=d.x;d.fromY=d.y
}
function plan(g){
  const d=g.duel
  const second=d.hp<=d.life/2
  if(d.kind==='pair'&&d.round){
    const pos={x:d.x,y:d.y}
    Object.assign(d,d.resting)
    d.resting=pos;d.phase=1-d.phase
  }
  const moves=d.boss?['rush','rain','dive','wave']:high(d)?['rain','dive']:['rush','stomp']
  const choices=moves.filter(a=>a!==d.last)
  const pick=arr=>arr[Math.floor(g.roll()*arr.length)]
  let first=d.round?pick(choices):moves[0]
  if(d.boss&&second&&!d.flood){first='wave';d.flood=true}
  d.queue=[first]
  if(first!=='wave'&&d.round&&(second||g.roll()<.32)){
    d.queue.push(pick(moves.filter(m=>m!=='wave'&&(m!==first||m==='rush'))))
  }
  d.round++;d.last=first
  approach(g)
}
function approach(g){
  const d=g.duel
  d.move=d.queue.shift()
  d.dir=g.p.x<d.x?-1:1
  const distance=d.move==='stomp'?2.7:d.move==='rain'?3.5:5
  d.to=clamp(g.p.x-d.dir*distance,1,d.boss?17:14)
  d.altitude=high(d)||d.move==='dive'||d.move==='rain'?3.5:1.24
  enter(d,'stalk',d.hp>d.life/2?.68:.5)
}
function warn(g){
  const {duel:d,p}=g
  d.dir=p.x<d.x?-1:1
  const fast=d.hp<=d.life/2
  d.to=clamp(p.x+d.dir*(d.move==='rush'?2.4:0),-.8,d.boss?18:15)
  d.lanes=[]
  if(d.move==='wave'){
    cast(d);enter(d,'wave',3.6)
  }else{
    if(d.move==='rain'){
      const n=fast?2:1
      for(let i=-n;i<=n;i++)d.lanes.push(p.x+3.45*i)
    }
    enter(d,'warn',({rush:.78,stomp:.91,dive:.94,rain:1.06})[d.move]-(fast?.12:0))
  }
  cue(g,'warn',d)
}
function rest(d,seconds){
  d.queue=[];d.hits=0;d.guarding=false
  enter(d,'exposed',seconds)
}
function strike(g,u){
  const {duel:d,p}=g
  if(d.move==='rain'){
    for(const x of d.lanes)if(Math.abs(x-p.x)<.7&&Math.abs(p.y+.8-(6.4-6.7*u))<1.23)g.damage(p.x<x?-1:1)
  }else if(d.move==='rush'){
    d.x=d.from+u*(d.to-d.from)
    if(Math.abs(d.x-p.x)<1.08&&p.y<1.36)g.damage(d.dir)
  }else{
    const leap=d.move==='stomp'
    d.x=d.from+curve(u)*(d.to-d.from)
    d.y=d.fromY+(1.19-d.fromY)*u+(leap?3.2*Math.sin(Math.PI*u):0)
    if(u>.79&&Math.abs(p.x-d.to)<(leap?2.25:1.52)&&p.y<1.48)g.damage(p.x<d.to?-1:1)
  }
}
function contact(g,d){
  const p=g.p
  if(d.cool||!clash(g,d,d.x-p.x,d.y-p.y-.83,d.mode==='exposed'))return
  d.hp--;d.cool=.265;d.hit=.265;g.freeze=.048
  cue(g,d.hp?'hit':'burst',d)
  if(!d.hp){
    d.wave=null;d.guarding=false;d.strike=d.wind=d.hit=d.flash=0
    p.attack=0;p.dive=false;g.attackBuffer=g.turnBuffer=g.tipTime=0
    if(d.boss){d.dir=-1;return}
    g.events.push({type:'open',x:g.r.door,y:g.r.exitY+1})
    g.tip='The way is clear. Ride the pink stones to the arch.';g.tipTime=2.5
  }else if(d.stagger){
    d.stagger=0;d.wave=null;rest(d,1.35)
  }else if(d.mode==='exposed'&&++d.hits===2)plan(g)
}
export function tickDuel(g,dt){
  const {duel:d,p}=g
  if(!d.hp)return
  d.cool=Math.max(0,d.cool-dt);d.hit=d.cool;d.flash=Math.max(0,d.flash-dt)
  if(d.mode==='waiting'){
    if(p.x>1.4)plan(g)
    else return
  }
  d.clock=Math.max(0,d.clock-dt)
  const u=1-d.clock/d.span
  if(d.wave)tickWave(g,d,dt)
  switch(d.mode){
    case 'stalk':
      d.x=d.from+curve(u)*(d.to-d.from)
      d.y=d.fromY+curve(u)*(d.altitude-d.fromY)
      if(!d.clock)warn(g)
      break
    case 'warn':
      if(!d.clock){
        enter(d,'strike',({rush:.5,stomp:.57,dive:.43,rain:.5})[d.move])
        cue(g,'lunge',d)
      }
      break
    case 'strike':
      strike(g,u)
      if(!d.clock){
        if(d.queue.length)approach(g)
        else rest(d,high(d)?1.98:1.44)
      }
      break
    case 'wave':
      if(!d.wave||d.wave.released)rest(d,1.8)
      break
    case 'exposed':
      d.y=d.fromY+curve(Math.min(1,u*4))*((high(d)?2.56:1.23)-d.fromY)
      if(!d.clock)plan(g)
      break
  }
  d.guarding=d.mode!=='exposed'
  d.wind=d.mode==='warn'?d.clock/d.span*.7:0
  d.strike=d.mode==='strike'?d.clock:0
  if(!p.dead)contact(g,d)
}
export function tactic(g,b){
  const d=g.duel
  if(!d?.hp)return ''
  if(d.flash>0)return d.guarding?'Blocked · '+d.guard+' of 3 hits on the shield':'Guard broken! Strike now.'
  const wave=d.wave&&waveHint(g,b)
  if(wave)return wave
  if(d.mode==='exposed')return high(d)?'Jump and strike while the wings are down.':'Guard down! Strike now.'
  if(d.mode==='warn'||d.mode==='strike'){
    return ({rush:b('jump')+'   Jump over the charge',stomp:'Move out of the landing circle!',rain:'Slip between the falling feathers.',dive:b('dash')+'   Dash out of the dive'})[d.move]
  }
  return 'Break the shield with three strikes, or get behind it.'
}
