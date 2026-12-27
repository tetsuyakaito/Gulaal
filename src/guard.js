import * as T from 'three'

// Each swing can connect once. The enemy faces its chosen attack direction
// until recovery, so crossing behind it opens a genuine counterattack.
export function clash(g,d,dx,dy,open){
  const p=g.p
  if(p.attack<=.055||g.hits.has(d))return false
  const reaches=p.dive?Math.abs(dx)<1.32&&dy<.35&&dy>-2.4:
    Math.abs(dx)<2.52&&dx*p.face>-.78&&Math.abs(dy)<1.52
  if(!reaches)return false
  g.hits.add(d)
  const flank=dx*d.dir>.48
  if(p.dive){p.vy=11;p.airDash=true;p.dive=false;return true}
  if(open||flank)return true
  d.guard=(d.guard||0)+1
  d.flash=.19
  g.freeze=.042
  const broken=d.guard>=3
  g.events.push({type:broken?'crack':'block',x:d.x+d.dir*.9,y:d.y})
  if(!broken){
    p.vx=d.dir*3.8
    return false
  }
  d.guard=0
  d.stagger=1.18
  return true
}

export function buckler(parent){
  const shield=new T.Group()
  parent.add(shield)
  const gold=new T.MeshBasicMaterial({color:0xffcf75})
  const shell=new T.MeshStandardMaterial({color:0x144459,roughness:.42,metalness:.3,side:T.DoubleSide})
  const copper=new T.MeshBasicMaterial({color:0xff6954})
  const add=(geometry,material,x,y,z)=>{
    const m=new T.Mesh(geometry,material)
    m.position.set(x,y,z);shield.add(m);return m
  }
  add(new T.CylinderGeometry(.69,.63,.15,16),shell,0,0,0).rotation.x=Math.PI/2
  add(new T.TorusGeometry(.654,.05,6,24),gold,0,0,.08)
  add(new T.TorusGeometry(.29,.028,5,24),gold,0,0,.1)
  add(new T.OctahedronGeometry(.21),gold,0,0,.15)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    const petal=add(new T.OctahedronGeometry(.105),i%2?gold:copper,.46*Math.cos(a),.46*Math.sin(a),.11)
    petal.scale.set(1.25,.66,.5)
    petal.rotation.z=a
  }
  const cracks=[]
  for(const sign of [-1,1]){
    const path=new T.CatmullRomCurve3([[0,.67],[.08,.49],[-.12,.39],[0,.18]].map(([x,y])=>new T.Vector3(sign*x,y*sign,.18)))
    cracks.push(add(new T.TubeGeometry(path,7,.037,4,false),copper,0,0,0))
  }
  return (d,guarding,t)=>{
    const flash=Math.max(0,(d.flash||0)/.19)
    shield.visible=guarding||flash>.2
    if(!shield.visible)return
    shield.position.set(d.dir*(.91-flash*.32),.04*Math.sin(t*5),.93)
    shield.rotation.set(.06,d.dir*.74,-d.dir*flash*.4)
    shell.emissive.setHex(0xffae57).multiplyScalar(flash)
    cracks.forEach((m,i)=>m.visible=d.guard>i)
  }
}
