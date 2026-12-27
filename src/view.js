import {brassKit,flowers,toran} from './brass.js'
import {sisterInk} from './book.js'
import {createWaves,lastColour} from './keeper.js'
import {calls,xBell} from './chimes.js'
import * as T from 'three'
import {canopy,gulal} from './festival.js'
import {art} from './campaign.js'
import {createActor} from './actor.js'
import {createStoneKit} from './stone.js'
import {createFoe} from './foes.js'
import {isOpen} from './game.js'
import {createParadoxView} from './paradox.js'

const pink=0xff2867, gold=0xffca64
function mesh(parent,geom,mat,x=0,y=0,z=0) {
  const m=new T.Mesh(geom,mat)
  m.position.set(x,y,z)
  parent.add(m)
  return m
}
const flat=color=>new T.MeshBasicMaterial({color})
function paintHand(){
  const c=document.createElement('canvas')
  c.width=128;c.height=128
  const ctx=c.getContext('2d')
  ctx.fillStyle='#dc134b'
  ctx.beginPath();ctx.arc(64,64,62,0,Math.PI*2);ctx.fill()
  ctx.lineWidth=3;ctx.strokeStyle='#f7b755';ctx.stroke()
  ctx.fillStyle='#fff4be'
  for(const [x,y,r,h,a] of [[64,79,26,25,0],[37,76,8,19,-.73],[43,49,5,17,-.35],[57,42,6,21,-.15],[73,43,6,18,.09],[88,51,5,15,.31]]){
    ctx.beginPath();ctx.ellipse(x,y,r,h,a,0,Math.PI*2);ctx.fill()
  }
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map:tex,transparent:true})
}

function buildDust(scene){
  const count=1050
  const coords=new T.BufferAttribute(new Float32Array(count*3),3)
  const colors=new T.BufferAttribute(new Float32Array(count*3),3)
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',coords);geom.setAttribute('color',colors)
  const mat=new T.PointsMaterial({size:3,vertexColors:true,transparent:true,opacity:.85,depthWrite:false})
  const cloud=new T.Points(geom,mat)
  cloud.frustumCulled=false;scene.add(cloud)
  const all=[],c=new T.Color()
  function burst(x,y,n,color,force){
    for(let i=0;i<n;i++){
      const a=Math.random()*Math.PI*2,v=Math.random()*force
      all.push({x,y,z:1+Math.random()*.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v+1.6,life:.13+Math.random()*.55,color:i%6?color:0xffefbb})
    }
  }
  return {burst,update(dt,center,t,scale){
    let n=0
    for(let i=all.length-1;i>=0;i--){
      const s=all[i]
      s.life-=dt
      if(s.life<=0||n>=count-90){all.splice(i,1);continue}
      s.x+=dt*s.vx;s.y+=dt*s.vy;s.vy-=dt*6
      coords.setXYZ(n,s.x,s.y,s.z)
      c.setHex(s.color)
      colors.setXYZ(n++,c.r,c.g,c.b)
    }
    for(let i=0;i<85;i++){
      coords.setXYZ(n,center+(i*53.17+t*.34)%31-15.5,((i*3.7+t*.32)%14)-4,-1-i%6)
      colors.setXYZ(n++,1,i%3?.51:.025,.15)
    }
    geom.setDrawRange(0,n);mat.size=Math.max(1.45,scale*.039)
    coords.needsUpdate=colors.needsUpdate=true
  }}
}
function dispose(group){
  group.traverse(m=>{
    m.geometry?.dispose()
    for(const mat of [m.material].flat())if(mat){mat.map?.dispose();mat.dispose()}
  })
}
export function makeView(){
  const renderer=new T.WebGLRenderer({canvas:document.querySelector('#world'),antialias:true,alpha:true,powerPreference:'high-performance'})
  const sky=document.querySelector('#sky')
  const actor=createActor()
  const cam=new T.OrthographicCamera(-10,10,6,-6,.1,140)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let current
  function load(g){
    if(current){
      current.scene.remove(actor.root)
      current.kit.dispose();dispose(current.scene)
    }
    const {r}=g
    const scene=new T.Scene(),kit=createStoneKit()
    const day=['palace','mural'].includes(r.art)
    const sun=new T.DirectionalLight(day?0xffddac:0xffedd9,day?2.3:1.98)
    sun.position.set(-5,8,4)
    const rim=new T.DirectionalLight(day?0xffbc91:0x89d9ff,1.95)
    rim.position.set(4,6,-5)
    scene.add(new T.HemisphereLight(day?0xffebdc:0xbacfff,0x774c63,1.9),sun,rim,actor.root)
    const theme=art[g.index]||r.art
    const bg=window.gulaalArt?.[theme]??(import.meta.env.BASE_URL+'art/'+theme+'.webp')
    sky.style.backgroundImage='url('+bg+')'
    sky.style.transition='none'
    sky.style.filter=['brightness(.62) saturate(.77)','brightness(.76)','brightness(.76) saturate(.8)','brightness(.93)','brightness(.61) saturate(.96)','brightness(.86)'][g.index]??r.filter??'brightness(.78)'
    requestAnimationFrame(()=>sky.style.transition='')
    const hand=paintHand(),pigment=gulal()
    const fringe=canopy(g.index)
    scene.add(fringe)
    const slabs=r.slabs.map(([x,y,w,s],i)=>{
      const m=kit.platform(w,s||r.slabs[i][5]?'floating':'solid',13*g.index+i+5)
      scene.add(m)
      m.position.set(x,y,s?-Math.abs(s)/.58:0)
      if(s){
        mesh(m,new T.PlaneGeometry(.62,.62),hand,0,-.34,.836)
        mesh(m,new T.PlaneGeometry(w,1.6),pigment,0,.027,0).rotation.x=-Math.PI/2
        mesh(m,new T.PlaneGeometry(w,.22),pigment,0,-.072,.81)
      }
      return m
    })
    // A dotted painted edge marks the destination before the player shifts.
    const preview=new T.Group()
    scene.add(preview)
    const dot=new T.OctahedronGeometry(.067),glow=flat(0xffca95)
    for(let i=0;i<=12;i++)mesh(preview,dot,glow,i/12-.5,0,0)
    const exit=kit.door()
    exit.position.set(r.door,r.exitY,-.5);scene.add(exit)
    let rescue=null
    if(g.index===4){
      const image=new T.TextureLoader().load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sisterInk()))
      image.colorSpace=T.SRGBColorSpace
      const girl=mesh(scene,new T.PlaneGeometry(1.75,1.75),new T.MeshBasicMaterial({map:image,transparent:true,side:T.DoubleSide}),r.door,.91,-.08)
      girl.scale.x=-1
      const umbrella=lastColour(scene,reduced)
      rescue=state=>{
        umbrella(state)
        const t=state.rescued||0
        const free=Math.max(0,Math.min(1,(t-1.05)/1.6))
        girl.visible=!state.enemies[0].hp
        girl.position.x=r.door-.3+(Math.min(17,state.p.x+1.05)-r.door+.3)*free
        girl.position.y=.91+.12*Math.abs(Math.sin(free*Math.PI*5))
        girl.material.opacity=.78+free*.22
        if(t>0&&t<.84){
          const u=t/.84
          current.dust.burst(state.p.x*(1-u)+13*u,1+2*u+Math.sin(u*Math.PI)*1.2,10,pink,1.6)
        }
      }
    }
    const enemies=g.enemies.map(e=>{
      const foe=createFoe(e.boss,e.style)
      scene.add(foe.root);return foe
    })
    const hangingBell=(g.chime||r.bells)&&brassKit(scene)
    if(g.chime)toran(scene,xBell(0),5.93)
    const bells=(r.bells||[]).map(([x,y])=>hangingBell(x,y))
    const chimes=g.chime?Array.from({length:5},(_,i)=>{
      const {bell,brass}=hangingBell(xBell(i),2.97)
      const curtain=new T.Shape()
      curtain.moveTo(-.93,3.04);curtain.lineTo(-.93,-.63);curtain.quadraticCurveTo(-.61,-.65,0,-1.09)
      curtain.quadraticCurveTo(.61,-.65,.93,-.63);curtain.lineTo(.93,3.04)
      const backing=new T.ShapeGeometry(curtain)
      for(const [tone,k,z] of [[0xbb7940,1,-.21],[0x421c2d,.97,-.20],[0x591e33,.9,-.19]]){
        const valance=mesh(scene,backing,flat(tone),xBell(i),2.97,z)
        valance.scale.set(k,k,1)
      }
      const flower=new T.Group()
      bell.add(flower)
      flowers(flower,[[-.44,1.47,.19,true],[.44,1.47,.19,true],[0,1.61,.32],[-.28,1.32,.2],[.28,1.32,.2]])
      const halo=mesh(bell,new T.TorusGeometry(.79,.035,6,36),flat(0xffda68))
      const mark=mesh(scene,new T.OctahedronGeometry(.17),flat(pink),xBell(i),.65,0)
      return {bell,brass,flower,halo,mark}
    }):[]
    const extra=g.index===5?createParadoxView():r.createView?.(g,slabs)
    if(extra)scene.add(extra.root)
    const shade=mesh(scene,new T.CircleGeometry(.49,24),new T.MeshBasicMaterial({color:0x150a1a,transparent:true,opacity:.53,depthWrite:false}))
    shade.rotation.x=-1.56
    const arc=mesh(scene,new T.RingGeometry(1.53,1.65,38,1,-1.04,2.08),new T.MeshBasicMaterial({color:0xffdb80,side:T.DoubleSide,transparent:true,depthWrite:false}))
    const splash=new T.PointLight(0xff3d74,0,4)
    scene.add(splash)
    const dust=buildDust(scene)
    current={scene,rescue,waves:g.index===4?createWaves(scene):null,preview,chimes,fringe,kit,slabs,exit,enemies,bells,arc,shade,splash,dust,extra,cx:g.index===0?7.25:5.1,cy:2.1,shake:0,w:0,h:0,previous:g.p.x}
  }
  function draw(g,dt){
    const v=current,{p,r,time:t}=g
    const w=innerWidth,h=innerHeight
    if(v.w!==w||v.h!==h){
      v.w=w;v.h=h
      renderer.setPixelRatio(Math.min(1.55,devicePixelRatio,2000/w))
      renderer.setSize(w,h,false)
    }
    const yaw=Math.atan(.58*g.view),cs=Math.cos(yaw),pitch=.091
    const phase=Math.sin(g.view*Math.PI)
    const reveal=g.arrival||0
    const span=(1-.47*reveal)*Math.max(g.index===4&&g.enemies[0].hp?Math.abs(p.x-g.enemies[0].x)+6:g.chime?17:0,Math.min(29,Math.max(14,(g.index===0?13.8:12)*w/h)))*(1+(reduced?0:phase*.058))
    const height=span*h/w
    const dest=g.index===4&&!g.enemies[0].hp?Math.min(14.1,(p.x+18)*.5):g.index===4&&g.enemies[0].hp?(g.enemies[0].x+p.x)/2:r.focusX?.(g,span)??Math.max(Math.min(g.index===0?7.25:5,span*.32),Math.min(p.x+Math.min(3,span*.145),r.door-2.2))
    const rate=1-Math.exp(-6.5*dt)
    v.cx+=(dest-v.cx)*(Math.abs(p.x-v.previous)>3?1:rate)
    v.previous=p.x
    v.cy+=(Math.max(g.chime?2.62:g.prism&&p.x<12?2.7:1.95,1.95+Math.max(0,p.y)*.21,p.y+3.6-height/2)-v.cy)*rate
    v.shake=Math.max(0,v.shake-dt*1.5)
    const center=v.cx+(p.x-v.cx)*reveal+(reduced?0:v.shake*Math.sin(122*t))
    cam.left=-span*cs/2;cam.right=-cam.left
    cam.top=height/2;cam.bottom=-cam.top
    cam.position.set(center+Math.sin(yaw)*50,v.cy+50*Math.tan(pitch),cs*50)
    cam.lookAt(center,v.cy,0)
    cam.updateProjectionMatrix()
    const movement=(center/r.door-.5)*.11+g.view*.044
    v.fringe.quaternion.copy(cam.quaternion)
    const layerH=Math.min(height*.4,span*.25)
    v.fringe.scale.set(span*cs*1.32,layerH,1)
    v.fringe.position.set(-movement*span,height/2-layerH*.48,-38).applyQuaternion(cam.quaternion).add(cam.position)
    // Keep the projected walking surface glued to physics during camera yaw.
    v.slabs.forEach((m,i)=>{
      const s=r.slabs[i]
      m.visible=!s[4]
      m.position.x=s[0]+((s[3]||0)+.58*m.position.z)*g.view
      m.position.y=s[1]+Math.tan(pitch)*m.position.z/cs
      // Compensate for yaw across the stone's depth, keeping the shaded
      // sides and the front lip directly under the playable footprint.
      m.matrixAutoUpdate=false
      m.updateMatrix()
      m.matrix.elements[8]+=.58*g.view
    })
    const nextStone=r.slabs[p.on]?.[3]?r.slabs[p.on]:r.slabs
      .filter(s=>s[3]&&!s[4]&&s[0]+s[3]*g.view>p.x-2)
      .sort((a,b)=>a[0]+a[3]*g.view-b[0]-b[3]*g.view)[0]
    v.preview.visible=!!nextStone&&p.ground&&g.view===g.target&&g.index!==4&&(!g.chime||g.chime.round===3||p.x<13)
    if(v.preview.visible){
      const [x,y,width,shift]=nextStone
      v.preview.position.set(x+shift*(1-g.view),y+.09,0)
      v.preview.scale.set(width,1,1)
      for(const d of v.preview.children)d.scale.x=1/width
    }
    const pan=50*(center/r.door-.5)
    sky.style.transform='scale(1.14) translate('+(-pan*.115+g.view*2.85)+'%,'+((v.cy-2)*1.6)+'%)'
    v.exit.children[1].material.color.set(isOpen(g)?0xffffff:0x49213a)
    actor.root.position.set(p.x,p.y,.05)
    actor.update(p,t,dt)
    v.shade.visible=p.ground&&!p.dead
    v.shade.position.set(p.x,p.y+.038,.05)
    v.arc.visible=!!p.attack&&!p.dead
    if(p.attack){
      v.arc.position.set(p.x,p.y+.78,.6)
      v.arc.rotation.z=(p.dive?-Math.PI/2:p.face===1?0:Math.PI)+(p.attack-.14)*p.face*(p.rising&&!p.dive?-5:5)
      v.arc.material.opacity=Math.sin(p.attack/.28*Math.PI)
    }
    v.enemies.forEach((obj,i)=>{
      const e=g.enemies[i]
      const small=e.boss&&!e.hp
      obj.root.visible=e.hp>0||e.boss
      if(small)obj.root.scale.setScalar(.67)
      obj.root.position.set(e.x,e.y,.1)
      obj.update(e,t)
    })
    v.rescue?.(g)
    v.waves?.(g,g.enemies[0])
    v.bells.forEach(({bell,brass},i)=>{
      brass.emissive.setHex(g.bells[i]?0xbd1243:0x763616)
      bell.rotation.z=Math.sin(t*3+i)*.024
    })
    v.chimes.forEach(({bell,brass,flower,halo,mark},i)=>{
      const {lights,near,round,beat,remind,playing}=g.chime
      const pattern=calls[round]||[]
      const hint=playing===i||playing<0&&(!round||remind>0)&&i===pattern[beat]
      flower.visible=round===calls.length||pattern.includes(i)
      halo.visible=hint||!!(lights&1<<i)
      halo.material.color.setHex(hint?0xff598c:0xffcc5e)
      brass.emissive.setHex(hint?0xff3a65:halo.visible?0xe88c22:0x422209)
      bell.rotation.z=Math.sin(t*(hint?10:3)+i)*(hint&&!reduced?.13:.018)
      mark.visible=round<calls.length&&near===i
      mark.material.color.setHex(0xffefce)
      mark.position.y=2.1
    })
    v.extra?.update(g)
    v.splash.intensity*=Math.exp(-dt*10)
    for(const {type,x,y} of g.events){
      if(type==='block'||type==='crack') {
        v.dust.burst(x,y,type==='crack'?102:27,gold,5)
        v.shake=type==='crack'?.135:.047
      }
      if(type==='step'&&!reduced)v.dust.burst(x-p.face*.12,y+.03,4,0xf9a467,.72)
      if(type==='land'||type==='jump')v.dust.burst(x,y,13,gold,1.7)
      if(type==='slash')v.dust.burst(x+p.face,y,24,gold,3)
      if(['hurt','hit','die','burst','turn','open','bell','return'].includes(type)){
        v.dust.burst(x,y,type==='burst'||type==='die'?345:140,type==='hit'||type==='bell'?gold:pink,type==='turn'?2.8:5.5)
        if(type==='burst'&&g.index===4){
          for(const [dx,color] of [[-2,0x18cddd],[-1,gold],[0,pink],[1,0xff7e26],[2,0xdc327a]]){
            v.dust.burst(x+dx,y+.6,120,color,7.5)
          }
        }
        v.splash.position.set(x,y,1.32);v.splash.intensity=8
        if(['hurt','hit','burst'].includes(type))v.shake=.115
      }
    }
    if(phase>.01){
      const nearest=r.slabs.filter(s=>s[3]).sort((a,b)=>Math.abs(a[0]+g.view*a[3]-p.x)-Math.abs(b[0]+g.view*b[3]-p.x))[0]
      if(nearest){
        const f=g.target===1?g.view:1-g.view
        const x=p.x+(nearest[0]+nearest[3]*g.view-p.x)*f
        const y=(p.y+1)*(1-f)+nearest[1]*f+phase*1.9
        v.dust.burst(x,y,45,pink,1.6)
      }
    }
    if(p.dash||phase>.01)v.dust.burst(p.x,p.y+.66,16,pink,2)
    v.dust.update(dt,center,t,w/span)
    renderer.render(v.scene,cam)
  }
  return {draw,load}
}
