import {cast,tickWave} from './keeper.js'
import {courtyard} from './chimes.js'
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
  courtyard,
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
    hint:'Strike the Keeper twice. Shift when his shield turns blue.'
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
    style:boss?'keeper':index===1||index===3&&i===0?'kite':index===10||index===3&&i%2?'diver':'hunter',
    x,y:y+1,home:x,base:y, boss, hp:boss?8:index===1?2:3, phase:0, clock:i*.51, hit:0, wind:0, strike:0, dir:-1
  }))
  const p={x:r.start,y:0,face:1,vx:0,vy:0,ground:true,on:0,hp:5,coyote:.1,airDash:true,dash:0,attack:0,dive:false,hurt:0,dead:0,buffer:0}
  const state={index,r,p,enemies,bells:(r.bells||[]).map(()=>false),view:0,target:0,time:0,freeze:0,save:[0,0,0],hits:new Set(),won:false,events:[],turned:false,tip:'',tipTime:0}
  state.hints=0
  state.damage=dir=>damage(state,dir)
  r.init?.(state)
  return state
}
export function isOpen(g){
  if(g.index===4&&!g.rescued)return false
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
  if(p.hurt||p.dead||p.dash||p.rideGrace>0)return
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
    const diver=e.style==='diver',hunter=e.style==='hunter'
    const speed=diver?12.8:hunter?11.4:9.6
    const windTime=e.boss?.7:diver?.75:.55
    e.recover=Math.max(0,(e.recover||0)-dt)
    // A shielded Keeper waits at the marked spot. No invisible pursuit.
    if(!active){e.strike=e.wind=e.clock=0;continue}
    if(e.boss&&tickWave(g,e,dt))continue
    let previous=e.strike
    e.strike=Math.max(0,e.strike-dt)
    if(e.recover){e.dir=dx>=0?1:-1}
    else if(e.wind>0){
      e.wind=Math.max(0,e.wind-dt)
      if(!e.wind){ e.strike=e.boss?.43:.32; event(g,'lunge',e.x,e.y) }
    }else if(e.strike){
      e.x+=e.dir*(e.boss?13:speed)*dt
    }else{
      e.dir=dx>=0?1:-1
      const chase=dist<8 && (e.boss||Math.abs(p.x-e.home)<(hunter||diver?5.5:4.5))
      const dest=chase?p.x:e.home+Math.sin(e.clock*1.7)*.8
      e.x+=clamp(dest-e.x,-1,1)*dt*(e.boss?3.4:hunter?3.12:diver?2.8:2.05)
      if(active&&chase&&dist< (e.boss?5:diver?4.6:3.4)&&e.clock> (e.boss?.95:hunter?1.02:1.45)){
        e.wind=windTime;e.clock=0;event(g,'warn',e.x,e.y)
      }
    }
    if(previous&&!e.strike){
      e.clock=0
      e.recover=diver?.78:hunter?.53:e.boss?.65:.28
    }
    e.x=clamp(e.x,e.boss?-1:e.home-2,e.boss?17:e.home+2)
    e.y=e.base+(e.boss?1.38:1)+Math.sin(g.time*3+i)*.18

    if(diver){
      const rise=e.wind?Math.min(1,(windTime-e.wind)*2.5):e.strike?Math.max(0,(e.strike-.08)/.24):0
      e.y+=1.85*rise
    }
    const dy=e.y-(p.y+.75)
    const reachable=p.dive ? Math.abs(dx)<1.15 && dy<.35 && dy>-2.4 :
      Math.abs(dy)<(e.boss?1.75:1.25) && -dx*p.face>-.65 && dist<(e.boss?2.85:2.28)
    // Later charges resist frontal attacks. Jump, dive or dash through.
    const guarded=e.boss&&e.hp<=4&&(e.strike>0||e.wind>0&&e.wind<.32)&&!p.dive
    if(!guarded&&p.attack>.055&&reachable&&!g.hits.has(e)&&!e.hit){
      g.hits.add(e);e.hp--;e.hit=.34;g.freeze=.052
      e.strike=e.wind=0;e.x-=Math.sign(dx)*.55
      // Wounded guardians retreat, telegraph, then commit to a countercharge.
      if(e.hp===2&&!e.boss&&g.index!==1){
        e.x=clamp(e.x-Math.sign(dx)*1.7,e.home-2,e.home+2)
        e.dir=Math.sign(p.x-e.x)||1;e.recover=0;e.wind=windTime;event(g,'warn',e.x,e.y)
      }
      if(p.dive){p.vy=11;p.airDash=true;p.dive=false}
      event(g,e.hp?'hit':'burst',e.x,e.y)
      if(e.boss&&e.hp%2===0)e.wave=null
      if(e.boss&&!e.hp){
        e.hit=e.recover=0;e.dir=-1
        g.attackBuffer=g.turnBuffer=g.tipTime=0
        p.attack=0;p.dive=false
      }
      if(e.boss&&e.hp&&e.hp%2===0){
        e.phase=1-e.phase
        e.home=e.phase?6:13
        e.x=e.home;e.clock=0
        g.tipTime=0
      }
      if(isOpen(g)){event(g,'open',r.door,r.exitY+1);tip(g,'The way is open.')}
    }else if(!e.recover&&!e.hit&&dist<(e.boss?1.2:.82)&&Math.abs(dy)<(e.boss?1.55:1)){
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
      if(g.index===4)g.enemies[0].wave=null
      g.view=g.target=view;g.turnBuffer=g.attackBuffer=p.buffer=0;event(g,'return')
    }
    return
  }
  if(g.rescued){
    g.rescued+=dt
    if(g.rescued<.8&&g.rescued+dt>=.8)event(g,'open',13,3.1)
    if(g.rescued>=3.5)g.won=true
    return
  }
  if(a.reset){die(g);return}
  if(g.index===4&&!g.enemies[0].hp){
    const e=g.enemies[0]
    e.x+=(13-e.x)*Math.min(1,dt*5)
    e.y+=(.92-e.y)*Math.min(1,dt*5)
    if(a.attackPress&&p.ground&&g.view===0&&g.target===0&&Math.abs(p.x-13)<=3.2){
      g.rescued=dt;g.tipTime=0
      p.face=p.x<=13?1:-1;p.vx=p.dash=p.attack=0
      event(g,'turn',p.x,p.y+1)
      return
    }
    // The sword is put away. A misplaced throw never wastes the last colour.
    if(a.attackPress)a={...a,attackPress:false}
  }
  if(g.turnBuffer>0)g.turnBuffer-=dt
  if((a.turnPress||(g.turnBuffer>0&&p.ground))&&!g.enemies[0]?.wave){
    if(!p.ground){g.turnBuffer=.22;tip(g,'Land on a platform to shift it.',.65)}
    else if(g.view===g.target){g.target=1-g.target;g.turnBuffer=0;g.turned=true;g.shiftTime=0;g.tipTime=0
      if(g.index===4&&g.enemies[0].hp&&g.enemies[0].phase===g.target){
        const e=g.enemies[0]
        e.dir=Math.sign(p.x-e.x)||1
        if(e.hp<=4)cast(e)
        else {e.recover=0;e.wind=.7}
        event(g,'warn',e.x,e.y)
      }
      event(g,'turn')}
  }
  if(g.view!==g.target){
    const old=g.view
    g.shiftTime=Math.min(1,(g.shiftTime||0)+dt*2.35)
    const t=g.shiftTime,blend=t*t*(3-2*t)
    g.view=g.target?blend:1-blend
    if(!a.move&&!p.dash)p.vx=0
    if(a.attackPress)g.attackBuffer=.13
    if(p.on>=0&&r.slabs[p.on][3]){
      p.x+=r.slabs[p.on][3]*(g.view-old)
      if(g.view===g.target)p.rideGrace=.32
    }
    if(a.jumpPress)p.buffer=.13
    return
  }
  if(p.rideGrace>0)p.rideGrace-=dt
  const wasDashing=p.dash>0
  for(const n of ['dash','attack','hurt','coyote','buffer'])p[n]=Math.max(0,p[n]-dt)
  if(wasDashing&&!p.dash)p.vx=clamp(p.vx,-6.85,6.85)
  r.before?.(g,dt)
  if(a.jumpPress)p.buffer=.13
  if(a.attackPress)g.attackBuffer=.13
  if(g.attackBuffer>0)g.attackBuffer-=dt
  if(g.attackBuffer>0&&!p.attack&&!p.dash){
    g.attackBuffer=0
    p.rising=g.time-(p.lastStrike??-1)<.61&&!p.rising
    p.lastStrike=g.time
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
  const oldX=p.x
  p.x=clamp(p.x+p.vx*dt,-2.5,r.door+1.6)
  if(!p.dash)p.vy-=dt*(p.vy>0&&!a.jump?54:30)
  p.y+=p.vy*dt
  const oldOn=p.on
  p.ground=false;p.on=-1
  if(p.vy<=0){
    // Sweep the soles through this tick. Choose the highest top once, keeping
    // the current support at seams instead of depending on array order.
    let top=-Infinity
    r.slabs.forEach((s,i)=>{
      if(s[4]||p.y>s[1]||s[1]<top)return
      const x=projected(s,g.view),reach=s[2]/2+(s[5]?.1:.19)
      if(Math.abs(p.x-x)>reach)return
      // Catch the lip on a close approach, never pull a jump up through a slab.
      const lip=!s[5]&&oldOn<0&&!p.dive&&Math.abs(oldX-x)>reach&&prev>=s[1]-.15
      if(prev<s[1]-.0001&&!lip)return
      if(s[1]===top&&p.on===oldOn)return
      top=s[1];p.on=i
    })
    if(p.on>=0){
      const s=r.slabs[p.on]
      p.y=top;p.vy=0;p.ground=true;p.coyote=.105
      if(!p.dash)p.airDash=true
      if(oldOn<0)event(g,'land',p.x,p.y)
      if(!s[5]&&!s[3]&&s[2]>=3&&s[0]-s[2]/2>g.save[0]&&Math.abs(p.x-s[0])<s[2]/2-.22)
        g.save=[s[0]-s[2]/2+.75,p.on,g.view]
    }
  }
  if(p.ground&&oldOn>=0&&!p.dash){
    const distance=p.distance||0
    p.distance=distance+Math.abs(p.x-oldX)
    if(Math.floor(distance/.96)!==Math.floor(p.distance/.96))event(g,'step',p.x,p.y)
  }
  if(p.y< -3.4){die(g);return}
  fight(g,dt)
  if(g.index===5)tickParadox(g,dt)
  r.tick?.(g,dt)
  if(g.index===4&&!g.enemies[0].hp)return
  if(p.ground&&Math.abs(p.x-r.door)<.88&&Math.abs(p.y-r.exitY)<.2){
    if(isOpen(g)){g.won=true;event(g,'open')}
    else tip(g,g.index===5||r.solved&&!r.solved(g)?r.hint:g.bells.includes(false)?'Ring both bells to break the seal.':'Defeat the remaining guardians to open the arch.',1)
  }
}
