import * as T from 'three'

// One radial pulse at half life. The second cast answers with another
// pulse, spaced far enough apart to land and jump again.
export function cast(e){
  e.wave={origin:e.x,age:0,count:e.hp===2?2:1}
  e.recover=e.strike=e.wind=e.clock=0
}
const delay=.92, interval=1.13, speed=9.2
export const radius=(w,i)=>(w.age-delay-i*interval)*speed
export function tickWave(g,e,dt){
  const w=e.wave
  if(!w)return false
  w.age+=dt
  for(let i=0;i<w.count;i++){
    const r=radius(w,i)
    if(r>=0&&r<dt*speed)g.events.push({type:'lunge',x:e.x,y:.3})
    if(r>=0&&Math.abs(Math.abs(g.p.x-w.origin)-r)<.48&&g.p.y<.68)
      g.damage(Math.sign(g.p.x-w.origin)||1)
  }
  const last=radius(w,w.count-1)
  if(last>21)e.wave=null
  // Stay still through the telegraph, then give the player a clear opening.
  if(last<1.1)return true
  if(!w.released){w.released=true;e.recover=1.32}
  return false
}
export function waveHint(g,key){
  const w=g.enemies[0].wave
  if(!w||w.released)return ''
  const delta=Math.abs(g.p.x-w.origin)
  const i=w.count===2&&radius(w,0)>delta+.48?1:0
  const remaining=delta-radius(w,i)
  if(remaining<-.5)return ''
  if(remaining<4.6)return key('jump')+'   Jump over the paint!'
  return w.count===2&&i===0?'Two waves! Jump once for each.':'Watch the ground. Jump when the paint gets close.'
}
export function createWaves(scene){
  const root=new T.Group()
  scene.add(root)
  const ring=new T.Mesh(new T.TorusGeometry(1,.042,6,40),new T.MeshBasicMaterial({color:0xffdc85}))
  root.add(ring)
  const fronts=[]
  const seed=new T.OctahedronGeometry(.1)
  const pigments=[0xff276a,0xff7541,0xffd984].map(color=>new T.MeshBasicMaterial({color}))
  for(let i=0;i<4;i++){
    const front=new T.Group()
    for(let j=0;j<3;j++){
      const curl=new T.CatmullRomCurve3(Array.from({length:10},(_,k)=>{
        const u=k/9
        return new T.Vector3(-1.45*u+.24*Math.sin(4*u),.08+(.61-j*.14)*(1-u)**2+.09*Math.sin(u*7),.04*j)
      }))
      front.add(new T.Mesh(new T.TubeGeometry(curl,15,.094-j*.021,6,false),pigments[j]))
    }
    for(let j=0;j<10;j++){
      const mote=new T.Mesh(seed,pigments[j%3])
      mote.position.set(-.13*j,.08+.76*Math.abs(Math.sin(j*2.4)),0)
      mote.scale.setScalar(1-j*.07)
      front.add(mote)
    }
    root.add(front);fronts.push(front)
  }
  return (g,e)=>{
    const w=e.wave
    root.visible=!!w&&e.hp>0
    if(!root.visible)return
    const next=radius(w,0)<0?0:w.count-1
    const r=radius(w,next)
    ring.visible=r<0
    ring.position.set(w.origin,1.26,.1)
    ring.scale.setScalar(.45-r*.135)
    fronts.forEach((m,i)=>{
      const n=i>>1,dir=i%2?1:-1,d=radius(w,n)
      const x=w.origin+dir*d
      m.visible=n<w.count&&d>=0&&x>=-5&&x<=23
      m.position.set(x+.15*g.view,0,.26)
      m.scale.set(dir,1+.12*Math.sin(g.time*32),1)
    })
  }
}

// The painted canopy follows the same projection as the pink stone. Its
// curved ribs are visible before the last pinch of powder fills each panel.
export function lastColour(scene,reduced){
  const root=new T.Group(),canopy=new T.Group()
  root.add(canopy);scene.add(root)
  const gold=new T.MeshBasicMaterial({color:0xffd27a})
  const cloth=[0xeb1758,0xff5288,0xa5134d].map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide,emissive:0x49051e}))
  const panels=[]
  function add(geometry,material,point){
    const part=new T.Mesh(geometry,material)
    if(point)part.position.copy(point)
    canopy.add(part)
    return part
  }
  const point=(i,u)=>new T.Vector3(1.88*u*Math.cos(i*Math.PI/6),.96*(1-u*u)-.16*u**4*Math.abs(Math.sin(i*Math.PI)),1.88*u*Math.sin(i*Math.PI/6))
  for(let i=0;i<12;i++){
    const vertices=[],indices=[]
    for(let j=0;j<=10;j++)for(let k=0;k<=6;k++){
      vertices.push(...point(i+k/6,j/10).toArray())
      const a=j*7+k
      if(j&&k)indices.push(a-8,a-1,a,a-8,a,a-7)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setIndex(indices);geo.computeVertexNormals()
    panels.push(add(geo,cloth[i%3]))
    const rib=new T.CatmullRomCurve3(Array.from({length:8},(_,j)=>point(i,j/7)))
    const edge=new T.CatmullRomCurve3(Array.from({length:7},(_,j)=>point(i+j/6,1)))
    for(const curve of [rib,edge])add(new T.TubeGeometry(curve,12,.024,5,false),gold)
    const tip=add(new T.OctahedronGeometry(.078),gold,point(i,1))
    tip.position.y-=.09;tip.scale.y=1.7
  }
  add(new T.CylinderGeometry(.032,.052,2.55,8),gold,new T.Vector3(0,-.25,0))
  add(new T.OctahedronGeometry(.122),gold,new T.Vector3(0,1.09,0)).scale.y=1.7
  const coords=new T.BufferAttribute(new Float32Array(340*6),3)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',coords)
  const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc4eaff,transparent:true,opacity:.65}))
  rain.frustumCulled=false;root.add(rain)
  return g=>{
    root.visible=!g.enemies[0].hp
    if(!root.visible)return
    const t=g.rescued||0
    canopy.position.set(13+5*g.view,2.56,-.05)
    canopy.rotation.y=.11
    panels.forEach((m,i)=>m.visible=t>.18+i*.046)
    rain.visible=t>.89
    if(!rain.visible)return
    for(let i=0;i<340;i++){
      const y=9-((i*.337+(reduced?0:t)*(6+i%6))%9)
      const x=-1+(i*7.313)%28+y*.084
      const h=Math.abs(x-13)<1.95&&y<3.48?-10:y
      coords.setXYZ(i*2,x,h,.53)
      coords.setXYZ(i*2+1,x+.021,h+.12+.065*(i%3),.53)
    }
    coords.needsUpdate=true
  }
}
