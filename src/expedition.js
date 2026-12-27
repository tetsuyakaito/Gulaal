import {emblems,colours as hues,motif,mirrorFrame} from './inlay.js'
import * as T from 'three'

// The workshop's plan is a sequence of corners. For example 13 is column
// one, row three. Linked pivots share a dial but may start a third turn apart.
// Zero is clear glass, one reflects /, two reflects backslash.
const xs=n=>Math.floor(n/10), ys=n=>n%10
// One distinct challenge per visit. Introduce the beam, then linked
// mirrors, then the five seals of the palace.
const sets=[
  [[[12,10],[20],[0,1],[2,2]]],
  [[[10,13,43,41],[12,33,51],[0,1,0,2],[1,2,2]]],
  [[[13,10,40,42,52,51],[11,30,41],[2,4,3,0,4,1],[2,1,2,1,1],[[22,4,0],[32,3,2],[23,0,2]]]]
]
function blueprint([route,stars,link,goal,extra=[]]){
  const start=ys(route[0]),end=ys(route.at(-1))
  const mirrors=route.map((n,i)=>{
    const prev=i?route[i-1]:-10+start
    const next=route[i+1]??60+end
    const type=(xs(next)-xs(prev))*(ys(next)-(i?ys(prev):start))<0?1:2
    return [n,link[i],(type+3-goal[link[i]])%3]
  })
  return {start,end,stars,mirrors:[...mirrors,...extra],count:goal.length}
}
export function trace(plan,dials){
  let x=-1,y=plan.start,dx=1,dy=0
  const points=[[x,y]],seen=new Set(),stars=new Set()
  while(true){
    x+=dx;y+=dy;points.push([x,y])
    if(x>5||y>3||y<0||x<0)break
    const cell=10*x+y,key=cell*10+dx*3+dy+4
    if(seen.has(key))break
    seen.add(key)
    if(plan.stars.includes(cell))stars.add(cell)
    const m=plan.mirrors.find(a=>a[0]===cell)
    if(m){
      const type=(dials[m[1]]+m[2])%3
      if(type===1)[dx,dy]=[-dy,-dx]
      if(type===2)[dx,dy]=[dy,dx]
    }
  }
  return {points,stars,done:stars.size===plan.stars.length&&x===6&&y===plan.end}
}
function planAt(g){
  const s=g.prism
  return g.r.plans[Math.min(s.stage,g.r.plans.length-1)]
}
const dialX=(i,n)=>6+(i-(n-1)*.5)*2.55
function nearest(g){
  const {p,prism:s}=g
  return s.dials.map((_,i)=>({i,d:Math.abs(p.x-dialX(i,s.dials.length))})).sort((a,b)=>a.d-b.d)[0]
}
function load(g){
  const s=g.prism
  s.dials=Array(planAt(g).count).fill(0)
  s.light=trace(planAt(g),s.dials)
  g.hints=0
}
function complete(g){return g.prism.stage===g.r.plans.length}
function tick(g,dt){
  const {p,prism:s}=g
  if(complete(g))return
  if(s.wait>0){
    s.wait-=dt
    if(s.wait<=0){s.stage++;if(!complete(g))load(g)}
    return
  }
  const {i,d}=nearest(g)
  if(!p.ground||p.attack<=.055||g.hits.has(s)||d>1.35)return
  g.hits.add(s)
  s.dials[i]=(s.dials[i]+1)%3
  s.light=trace(planAt(g),s.dials)
  g.events.push({type:'bell',x:dialX(i,s.dials.length),y:.84})
  if(s.light.done){
    s.wait=.85
    const last=s.stage===g.r.plans.length-1
    g.events.push({type:'open',x:12,y:3.75})
    g.tip=last?'The glass clears. Cross the painted stones.':'A flower opens. The next pattern slides into place.'
    g.tipTime=last?3:1.8
  }
}
function help(g){
  if(complete(g))return 'Ride the pink platform towards the arch. Turn back to bring the next one close.'
  if(!g.hints)return 'Stand by a seal and strike. Light must touch all the flowers before reaching the right socket.'
  if(g.hints===1)return 'A mirror can tilt either way or let light pass straight through. Mirrors with the same symbol move together.'
  const {dials}=g.prism
  let best=Infinity,answer
  for(let k=0;k<3**dials.length;k++){
    const extra=dials.map((_,j)=>Math.floor(k/3**j)%3)
    const cost=extra.reduce((a,b)=>a+b)
    if(cost>=best||!trace(planAt(g),dials.map((v,j)=>(v+extra[j])%3)).done)continue
    best=cost;answer=extra
  }
  const i=answer.findIndex(Boolean)
  return i<0?'The path is clear.':'Strike the '+emblems[i]+' seal'+(answer[i]===2?' twice.':' once.')+' Watch how the ray changes.'
}
function createView(g){
  const root=new T.Group()
  const canvas=document.createElement('canvas')
  canvas.width=1440;canvas.height=720
  const c=canvas.getContext('2d')
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const panel=new T.Mesh(new T.PlaneGeometry(12,6),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  panel.position.set(6,4.72,-.16);root.add(panel)
  const controls=[]
  const metal=new T.MeshStandardMaterial({color:0xcc8d4b,roughness:.38,metalness:.21})
  for(let i=0;i<5;i++){
    const node=new T.Group()
    const ring=new T.Mesh(new T.TorusGeometry(.59,.07,8,30),metal)
    const wheel=new T.Mesh(new T.CircleGeometry(.59,32),new T.MeshBasicMaterial({color:0x201225}))
    const pole=new T.Mesh(new T.CylinderGeometry(.07,.19,.72,8),metal)
    pole.position.set(0,-.5,-.11)
    const tag=document.createElement('canvas');tag.width=tag.height=128
    const ctx=tag.getContext('2d')
    motif(ctx,i,64,64,39)
    const text=new T.CanvasTexture(tag);text.colorSpace=T.SRGBColorSpace
    const num=new T.Mesh(new T.PlaneGeometry(1.48,1.48),new T.MeshBasicMaterial({map:text,transparent:true}))
    num.position.z=.065;wheel.position.z=-.04
    node.add(pole,wheel,num,ring);root.add(node)
    controls.push({node,wheel})
  }
  const u=x=>260+x*184,v=y=>147+y*141
  function line(x,y,a,b,col,w){
    c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
  function dot(x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
  }
  function draw(plan,{light,dials}){
    c.clearRect(0,0,1440,720)
    mirrorFrame(c)
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      const x=u(i),y=v(j)
      for(let k=1;k<7;k++){
        if(j<3)dot(x,y+k*141/7,2.2,'#ad956e')
        if(i<5)dot(x+k*184/7,y,2.2,'#ad956e')
      }
      c.fillStyle='#daac70';c.fill(new Path2D('M'+x+' '+(y-7)+'l6 7-6 7-6-7Z'))
    }
    for(const [x,y] of [[u(-1),v(plan.start)],[u(6),v(plan.end)]]){
      dot(x,y,41,'#44262a');dot(x,y,36,'#f9be5a');dot(x,y,30,'#14212a')
    }
    dot(u(-1),v(plan.start),24,'#ffb853');dot(u(6),v(plan.end),32,'#f1b25a')
    dot(u(6),v(plan.end),24,light.done?'#fffabe':'#2b1432')
    c.save()
    c.shadowBlur=25;c.shadowColor='#ff9219'
    for(let i=1;i<light.points.length;i++){
      const [x,y]=light.points[i-1],[a,b]=light.points[i]
      const end=Math.max(59,Math.min(660,v(b)))
      line(u(x),v(y),u(a),end,'#ff9935',13)
      line(u(x),v(y),u(a),end,'#fffbd4',6)
    }
    c.restore()
    for(const n of plan.stars){
      const x=u(xs(n)),y=v(ys(n)),lit=light.stars.has(n)
      c.save();c.translate(x,y)
      if(lit){c.shadowBlur=28;c.shadowColor='#ffd24a'}
      for(let j=0;j<10;j++){
        c.rotate(Math.PI/5)
        c.fillStyle=lit?'#ffd74d':'#f5557a'
        c.fill(new Path2D('M0 -8 Q-19 -22 0 -43 Q19 -22 0 -8'))
      }
      dot(0,0,15,lit?'#fffde2':'#521c32');dot(0,0,7,'#ffc36a')
      c.restore()
    }
    for(const [n,i,b] of plan.mirrors){
      const x=u(xs(n)),y=v(ys(n)),r=(dials[i]+b)%3
      dot(x,y,53,'#552f22');dot(x,y,49,'#edbc73');dot(x,y,44,'#161426')
      dot(x,y,39,'#22424b')
      if(r){
        const dy=r===1?29:-29
        line(x-29,y+dy,x+29,y-dy,'#1c1b27',19)
        line(x-29,y+dy,x+29,y-dy,'#fffbde',11)
      }else{
        dot(x,y,13,'#d2f8ff');dot(x,y,8,'#285460')
      }
      dot(x+49,y-35,33,'#cd995b');dot(x+49,y-35,29,'#211b2c')
      motif(c,i,x+49,y-35,22)
    }
    map.needsUpdate=true
  }
  let imageKey=''
  function update(g){
    const s=g.prism
    const id=s.stage+'-'+s.dials.join('')
    if(id!==imageKey){draw(planAt(g),s);imageKey=id}
    const choice=nearest(g)
    controls.forEach(({node,wheel},i)=>{
      node.visible=i<s.dials.length
      node.position.set(dialX(i,s.dials.length),.86,-.11)
      const near=choice.i===i&&choice.d<=1.35&&!complete(g)
      node.scale.setScalar(near?1.18:1);wheel.material.color.setHex(near?0x833352:0x251631)
    })
    panel.rotation.y=Math.atan(.58*g.view)
    panel.scale.x=Math.cos(panel.rotation.y)
  }
  return {root,update}
}
export const expedition=sets.map((set,i)=>({
  name:['The Sun Catcher','A Fold in the Sky','The Dyer’s Prism'][i],
  art:['sun','mirror','dye'][i],plans:set.map(blueprint),start:0,
  slabs:[[5,0,20],[19,1,4,6],[31,0,5],...(i===0?[]:[[37,1.5,4,6.6],[50,.3,6]])],
  door:i===0?32:51,exitY:i===0?0:.3,enemies:[],
  hint:i?'Mirrors with the same symbol turn together. Light every flower and reach the gold ring.':'Strike a seal to turn its matching mirror. Light every flower and reach the gold ring.',
  objective(g){return 'Flowers lit  '+g.prism.light.stars.size+' / '+planAt(g).stars.length},
  focusX:(g,span)=>g.p.x<12&&span>=15?6:undefined,
  init(g){g.prism={stage:0,wait:0};load(g)},
  tick,solved:complete,createView,help
}))
