import {duelRooms} from "./duels.js"
import {garlandRooms} from "./garlands.js"
import {lanternRooms} from './lanterns.js'
import {echoRooms} from './echoes.js'
import {stepRooms} from './steps.js'
import {expedition} from './expedition.js'
import {paradoxRoom,tickParadox} from './paradox.js'
// The painted plane is an orthographic projection. A far ledge sweeps
// horizontally as the lens turns. Feet follow it, free bodies obey gravity.
export const rooms = [
  {
    name:'The Borrowed Bridge', door:16, exitY:0, start:0, art:'well',
    slabs:[[-2,0,12], [2.25,1.28,4.8,6.75], [18,0,9]],
    hint:'Turn the mask to draw the far bridge closer.',
    enemies:[]
  },
  {
    name:'The Kite Court', door:36, exitY:.2, start:0, art:'well',
    slabs:[[-2,0,12],[7.6,.7,4,7],[17,.2,7],[17,1.7,4.8,7.7],[29,1.25,3],[37,.2,8]],
    enemies:[[16,.2],[34.8,.2]],
    hint:'Ride a painted ledge as you turn. Strike the kites twice.'
  },
  {
    name:'The Two Courtyards', door:34, exitY:.6, start:0, art:'inner',
    slabs:[[-2,0,11],[7,.9,3.8,7],[17.4,.5,6],[18,2.3,3.2,7],[29,1,3.5],[36,.6,8]],
    // Bells are fixed to the stone world. The high one is above a bare chasm.
    bells:[[14,3.4],[25,4.9]],
    hint:'Jump and strike both bells with your blade.',
    enemies:[[18,.5],[34,.6]]
  },
  {
    name:'The Falling Sky', door:43, exitY:1.4, start:0, art:'palace',
    slabs:[[-1,0,9],[7,1.45,3,6.2],[16,.25,4],[22,1.65,3.1,7.4],[34,.3,4],[43,1.4,8]],
    hint:'Dash in the air or dive onto a kite.',
    enemies:[[16,.25],[23,2.6],[34,.3],[42,1.4]]
  },
  {
    name:'The Keeper of Still Things', door:18, exitY:0,start:0,art:'mural',
    slabs:[[0,0,10],[9,0,8],[18,0,10],[6,2,3.2,5]],
    enemies:[[7,0,true]],
    hint:'Strike the Keeper. When he fades, turn the mask.'
  }
]

rooms.push(paradoxRoom)
rooms.splice(6,0,...lanternRooms)
stepRooms.forEach((r,i)=>rooms[8+i]=r)
echoRooms.forEach((r,i)=>rooms[11+i]=r)
expedition.forEach((r,i)=>rooms[14+i]=r)
duelRooms.forEach((r,i)=>rooms[17+i]=r)
garlandRooms.forEach((r,i)=>rooms[20+i]=r)
export const projected = (s,v) => s[0]+(s[3]||0)*v
export function game(index=0){
  const def=rooms[index]
  const r={...def,slabs:def.slabs.map(s=>s.slice())}
  const enemies=r.enemies.map(([x,y,boss=false],i)=>({
    x,y:y+1,home:x,base:y, boss, hp:boss?8:2, phase:0, clock:i*.51, hit:0, wind:0, strike:0, dir:-1
  }))
  const p={x:r.start,y:0,face:1,vx:0,vy:0,ground:true,on:0,hp:5,coyote:.1,airDash:true,dash:0,attack:0,dive:false,hurt:0,dead:0,buffer:0}
  const state={index,r,p,enemies,bells:(r.bells||[]).map(()=>false),view:0,target:0,time:0,freeze:0,save:[0,0,0],hits:new Set(),won:false,events:[],turned:false,tip:'',tipTime:0}
  state.hints=0
  state.damage=dir=>damage(state,dir)
  r.init?.(state)
  return state
}
export function isOpen(g){
  if(g.index===5)return !!g.puzzle?.solved
  if(g.r.solved&&!g.r.solved(g))return false
  return g.enemies.every(e=>e.hp<=0)&&g.bells.every(Boolean)
}
export function solid(g,e){return !e.boss || Math.abs(e.phase-g.view)<.1}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
function tip(g,str,t=2.5){g.tip=str;g.tipTime=t}
function event(g,type,x=g.p.x,y=g.p.y+.75){g.events.push({type,x,y})}
function die(g){
  if(g.p.dead)return
  event(g,'die');Object.assign(g.p,{dead:.42,attack:0,dash:0})
}
function damage(g,dir){
  let {p}=g
  if(p.hurt||p.dead||p.dash)return
  p.hurt=1.2;p.hp--;p.vx=dir*6;p.vy=5;p.ground=false;p.on=-1
  event(g,'hurt')
  if(p.hp<=0)die(g)
}
function fight(g,dt){
  const {p,r}=g
  for(const [i,e] of g.enemies.entries()){
    if(e.hp<=0)continue
    e.hit=Math.max(0,e.hit-dt)
    e.clock+=dt
    const dx=p.x-e.x,dist=Math.abs(dx)
    const active=solid(g,e)
    let previous=e.strike
    e.strike=Math.max(0,e.strike-dt)
    if(e.wind>0){
      e.wind=Math.max(0,e.wind-dt)
      if(!e.wind){ e.strike=e.boss?.43:.32; event(g,'lunge',e.x,e.y) }
    }else if(e.strike){
      e.x+=e.dir*(e.boss?11:8)*dt
    }else{
      e.dir=dx>=0?1:-1
      const chase=dist<8 && (e.boss||Math.abs(p.x-e.home)<4.5)
      const dest=chase?p.x:e.home+Math.sin(e.clock*1.7)*.8
      e.x+=clamp(dest-e.x,-1,1)*dt*(e.boss?2.75:1.6)
      if(active&&chase&&dist< (e.boss?5:3.4)&&e.clock> (e.boss?1.25:1.95)){
        e.wind=e.boss?.7:.55;e.clock=0;event(g,'warn',e.x,e.y)
      }
    }
    if(previous&&!e.strike)e.clock=0
    e.x=clamp(e.x,e.boss?-1:e.home-2,e.boss?17:e.home+2)
    e.y=e.base+(e.boss?1.38:1)+Math.sin(g.time*3+i)*.18
    if(!active)continue
    const dy=e.y-(p.y+.75)
    const reachable=p.dive ? Math.abs(dx)<1.15 && dy<.35 && dy>-2.4 :
      Math.abs(dy)<(e.boss?1.75:1.25) && -dx*p.face>-.65 && dist<(e.boss?2.85:2.28)
    if(p.attack>.055&&reachable&&!g.hits.has(e)&&!e.hit){
      g.hits.add(e);e.hp--;e.hit=.34;g.freeze=.052
      e.strike=e.wind=0;e.x-=Math.sign(dx)*.55
      if(p.dive){p.vy=11;p.airDash=true;p.dive=false}
      event(g,e.hp?'hit':'burst',e.x,e.y)
      if(e.boss&&e.hp&&e.hp%2===0){
        e.phase=1-e.phase
        e.home=e.phase?6:13
        e.x=e.home;e.clock=0
        tip(g,'Follow the Keeper through the painting.')
      }
      if(isOpen(g)){event(g,'open',r.door,r.exitY+1);tip(g,'The way is open.')}
    }else if(!e.hit&&dist<(e.boss?1.2:.82)&&Math.abs(dy)<(e.boss?1.55:1)){
      damage(g,dx<0?-1:1)
    }
  }
  for(const [i,[x,y]] of (r.bells||[]).entries()){
    if(!g.bells[i]&&p.attack>.05&&Math.abs(x-p.x)<2.1&&Math.abs(y-p.y-.85)<1.45){
      g.bells[i]=true;event(g,'bell',x,y);tip(g,g.bells.every(Boolean)?'Both bells sing.':'One bell answers.')
    }
  }
}
// Buttons ending in Press are sampled once, movement and jump are held.
export function step(g,a,dt){
  const {p,r}=g
  if(g.won)return
  if(g.freeze>0){g.freeze-=dt;return}
  g.time+=dt;g.tipTime=Math.max(0,g.tipTime-dt)
  if(p.dead){
    p.dead=Math.max(0,p.dead-dt)
    if(!p.dead){
      const [x,on,view]=g.save
      Object.assign(p,{x,y:r.slabs[on][1],ground:true,on,vx:0,vy:0,hurt:1,hp:p.hp||5,airDash:true,dive:false})
      g.view=g.target=view;g.turnBuffer=g.attackBuffer=p.buffer=0;event(g,'return')
    }
    return
  }
  if(a.reset){die(g);return}
  if(g.turnBuffer>0)g.turnBuffer-=dt
  if(a.turnPress||(g.turnBuffer>0&&p.ground)){
    if(!p.ground){g.turnBuffer=.22;tip(g,'The mask turns when you land.',1.1)}
    else if(g.view===g.target){g.target=1-g.target;g.turnBuffer=0;g.turned=true;event(g,'turn')}
  }
  if(g.view!==g.target){
    const old=g.view
    g.view+=clamp(g.target-g.view,-dt*2.35,dt*2.35)
    if(p.on>=0)p.x+=(r.slabs[p.on][3]||0)*(g.view-old)
    if(a.jumpPress)p.buffer=.13
    return
  }
  for(const n of ['dash','attack','hurt','coyote','buffer'])p[n]=Math.max(0,p[n]-dt)
  r.before?.(g,dt)
  if(a.jumpPress)p.buffer=.13
  if(a.attackPress)g.attackBuffer=.13
  if(g.attackBuffer>0)g.attackBuffer-=dt
  if(g.attackBuffer>0&&!p.attack&&!p.dash){
    g.attackBuffer=0
    p.attack=.28;p.dive=!!(a.down&&!p.ground);g.hits.clear()
    if(p.dive)p.vy=-15
    event(g,'slash')
  }
  if(!p.attack)p.dive=false
  const move=a.move||0
  if(move&&!p.dash)p.face=Math.sign(move)
  if(a.dashPress&&p.airDash&&!p.dash){
    p.dash=.16;p.airDash=false;p.vy=0;event(g,'dash')
  }
  if(p.buffer&&p.coyote&&!p.dash){
    p.buffer=p.coyote=0;p.ground=false;p.on=-1;p.vy=12.3;event(g,'jump',p.x,p.y)
  }
  if(p.hurt<=1.02)p.vx+=clamp(move*6.85-p.vx,-dt*(p.ground?74:43),dt*(p.ground?74:43))
  if(p.dash)p.vx=p.face*17
  const prev=p.y
  p.x=clamp(p.x+p.vx*dt,-2.5,r.door+1.6)
  if(!p.dash)p.vy-=dt*(p.vy>0&&!a.jump?54:30)
  p.y+=p.vy*dt
  const oldOn=p.on
  p.ground=false;p.on=-1
  if(p.vy<=0){
    r.slabs.forEach((s,i)=>{
      if(s[4]||prev<s[1]-.0001||p.y>s[1]||Math.abs(p.x-projected(s,g.view))>s[2]/2+.1)return
      p.y=s[1];p.vy=0;p.ground=true;p.on=i;p.coyote=.105
      if(!p.dash)p.airDash=true
      if(oldOn<0)event(g,'land',p.x,p.y)
      if(!s[5]&&!s[3]&&s[2]>=3 && s[0]-s[2]/2>g.save[0]&&Math.abs(p.x-s[0])<s[2]/2-.22){
        g.save=[s[0]-s[2]/2+.75,i,g.view]
      }
    })
  }
  if(p.y< -3.4){die(g);return}
  fight(g,dt)
  if(g.index===5)tickParadox(g,dt)
  r.tick?.(g,dt)
  if(p.ground&&Math.abs(p.x-r.door)<.88&&Math.abs(p.y-r.exitY)<.2){
    if(isOpen(g)){g.won=true;event(g,'open')}
    else tip(g,g.index===5||r.solved&&!r.solved(g)?r.hint:g.bells.includes(false)?'Ring both bells to break the seal.':'Defeat the remaining guardians to open the arch.',1)
  }
}
