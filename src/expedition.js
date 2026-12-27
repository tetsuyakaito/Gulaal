import * as T from 'three'

// The workshop's plan is a sequence of corners. For example 13 is column
// one, row three. Linked pivots share a dial but may start a third turn apart.
// Zero is clear glass, one reflects /, two reflects backslash.
const xs=n=>Math.floor(n/10), ys=n=>n%10
const numerals=['I','II','III','IV','V']
const hues=['#ffc44f','#fe739c','#76e6e0','#bc9aff','#bce374']
const sets=[
  [
    [[12,10],[20], [0,1], [2,2]],
    [[11,13,33,30],[12,23,31,40],[0,1,2,0],[2,1,2]],
    [[10,13,43,41],[12,33,51], [0,1,0,2], [1,2,2]]
  ],[
    [[22,20,50,53],[21,40], [2,0,1,0], [2,1,1],[[32,1,2],[41,0,1]]],
    [[11,13,43,40,50,52],[12,23,41,51], [0,2,1,3,2,1],[1,2,2,1],[[31,0,1]]],
    [[20,23,43,41,11,12],[10,22,33,42,31,32],[3,0,1,2,0,1],[1,2,1,2],[[52,2,2]]],
    [[30,32,12,13,53,51],[20,22,33,52], [2,0,3,1,0,1],[2,2,2,1],[[41,1,1],[11,0,1]]]
  ],[
    [[13,10,40,42,52,51],[11,30,41], [2,4,3,0,4,1],[2,1,2,1,1],[[22,4,0],[32,3,2],[23,0,2]]],
    [[21,23,53,50,30,32],[22,43,51,31,42], [3,1,2,0,4,3],[2,2,1,2,1],[[11,2,2],[41,1,1]]],
    [[10,12,42,40,20,23,53,51],[11,32,41,30,21,33,52],[4,2,0,1,3,4,0,2],[2,1,2,2,1],[[31,1,0]]],
    [[41,40,10,13,53,52],[21,30,12,33], [0,3,4,2,1,3],[2,2,2,1,2],[[31,4,1],[23,1,1],[32,0,1],[42,3,2]]]
  ]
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
  if(!g.hints)return 'Stand by a dial and strike. Light must touch all the flowers before reaching the right socket.'
  if(g.hints===1)return 'Each strike cycles three positions. Mirrors with the same number move together.'
  const {dials}=g.prism
  let best=Infinity,answer
  for(let k=0;k<3**dials.length;k++){
    const extra=dials.map((_,j)=>Math.floor(k/3**j)%3)
    const cost=extra.reduce((a,b)=>a+b)
    if(cost>=best||!trace(planAt(g),dials.map((v,j)=>(v+extra[j])%3)).done)continue
    best=cost;answer=extra
  }
  const i=answer.findIndex(Boolean)
  return i<0?'The path is clear.':'Strike dial '+numerals[i]+(answer[i]===2?' twice.':' once.')+' Watch how the ray changes.'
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
    const ring=new T.Mesh(new T.TorusGeometry(.5,.07,8,30),metal)
    const wheel=new T.Mesh(new T.CircleGeometry(.48,32),new T.MeshBasicMaterial({color:0x201225}))
    const pole=new T.Mesh(new T.CylinderGeometry(.07,.19,.72,8),metal)
    pole.position.set(0,-.5,-.11)
    const tag=document.createElement('canvas');tag.width=tag.height=128
    const ctx=tag.getContext('2d');ctx.font='bold 60px Georgia,serif';ctx.textAlign='center';ctx.fillStyle=hues[i]
    ctx.fillText(numerals[i],64,85)
    const text=new T.CanvasTexture(tag);text.colorSpace=T.SRGBColorSpace
    const num=new T.Mesh(new T.PlaneGeometry(1.24,1.24),new T.MeshBasicMaterial({map:text,transparent:true}))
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
    const fill=c.createRadialGradient(720,390,130,720,390,750)
    fill.addColorStop(0,'#312942f2');fill.addColorStop(1,'#130e21fc')
    c.beginPath();c.roundRect(15,12,1410,694,100);c.fillStyle=fill;c.fill()
    c.strokeStyle='#b3844f';c.lineWidth=7;c.stroke()
    c.strokeStyle='#ae8354';c.lineWidth=2;c.beginPath();c.roundRect(31,26,1378,666,91);c.stroke()
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      const x=u(i),y=v(j)
      if(j<3)line(x,y,x,y+141,'#776076',2)
      if(i<5)line(x,y,x+184,y,'#776076',2)
      dot(x,y,5,'#e9ae88')
    }
    dot(u(-1),v(plan.start),24,'#ffb853');dot(u(6),v(plan.end),32,'#f1b25a')
    dot(u(6),v(plan.end),24,light.done?'#fffabe':'#2b1432')
    c.save()
    c.shadowBlur=25;c.shadowColor='#ff9219'
    for(let i=1;i<light.points.length;i++){
      const [x,y]=light.points[i-1],[a,b]=light.points[i]
      line(u(x),v(y),u(a),Math.max(38,Math.min(670,v(b))),'#ffeb99',10)
    }
    c.restore()
    for(const n of plan.stars){
      const x=u(xs(n)),y=v(ys(n)),lit=light.stars.has(n)
      for(let j=0;j<8;j++)dot(x+23*Math.cos(j*Math.PI/4),y+23*Math.sin(j*Math.PI/4),12,lit?'#ffca56':'#d64671')
      dot(x,y,15,lit?'#fffde2':'#31132b')
    }
    for(const [n,i,b] of plan.mirrors){
      const x=u(xs(n)),y=v(ys(n)),r=(dials[i]+b)%3
      dot(x,y,45,hues[i]);dot(x,y,39,'#261d37')
      if(r)line(x-29,y+(r===1?29:-29),x+29,y+(r===1?-29:29),'#fff6dc',10)
      else dot(x,y,9,hues[i])
      c.font='bold 36px Georgia,serif';c.fillStyle=hues[i];c.fillText(numerals[i],x+46,y-24)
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
  hint:i?'Matching numbers turn together. Light every flower and reach the gold ring.':'Strike a numbered dial to turn the glass. Light every flower and reach the gold ring.',
  objective(g){return 'Glass '+Math.min(g.r.plans.length,g.prism.stage+1)+' / '+g.r.plans.length+'   ·   Flowers '+g.prism.light.stars.size+' / '+planAt(g).stars.length},
  focusX:(g,span)=>g.p.x<12&&span>=15?6:undefined,
  init(g){g.prism={stage:0,wait:0};load(g)},
  tick,solved:complete,createView,help
}))
