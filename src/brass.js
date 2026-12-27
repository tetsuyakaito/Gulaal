import * as T from 'three'

function put(root,geometry,material,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,material)
  m.position.set(x,y,z);root.add(m);return m
}
const lacquer=color=>new T.MeshStandardMaterial({color,metalness:.23,roughness:.51})
// Chased lotus petals, punch marks and alternating bands around the lathe.
function engraving(){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=512
  const c=canvas.getContext('2d')
  const g=c.createLinearGradient(0,0,80,512)
  for(const [u,col] of [[0,'#4a1f13'],[.19,'#b45322'],[.34,'#ffd777'],[.53,'#ac521e'],[.8,'#ffd475'],[1,'#6c290c']])g.addColorStop(u,col)
  c.fillStyle=g;c.fillRect(0,0,1024,512)
  for(const y of [164,184,334,356,384,424]){
    c.fillStyle='#642911';c.fillRect(0,y,1024,7)
    c.fillStyle='#ffe6a3';c.fillRect(0,y+6,1024,4)
  }
  for(let i=0;i<16;i++){
    c.save();c.translate(32+64*i,0)
    const leaf=new Path2D('M0 205 Q-61 271 0 322 Q61 271 0 205 M0 239 Q-22 267 0 300 Q22 267 0 239')
    c.fillStyle='#67331b';c.fill(leaf,'evenodd');c.strokeStyle='#f6c460';c.lineWidth=4;c.stroke(leaf)
    c.beginPath();c.arc(0,404,9,0,Math.PI*2);c.fillStyle='#5c220f';c.fill()
    c.restore()
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
  return tex
}
export function brassKit(scene){
  const tex=engraving(),brim= lacquer(0xffce6b),rope=lacquer(0xad2640)
  const profile=[[.01,-.39],[.42,-.39],[.51,-.46],[.62,-.42],[.62,-.34],[.52,-.31],[.44,-.2],[.37,.06],[.34,.24],[.29,.36],[.22,.44],[.12,.48],[.05,.6],[0,.6]]
  const shell=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),48)
  const uv=shell.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setY(i,(profile[i%profile.length][1]+.46)/1.06)
  function bell(x,y){
    const bell=new T.Group();scene.add(bell);bell.position.set(x,y,0)
    const brass=new T.MeshStandardMaterial({map:tex,roughness:.45,metalness:.26,emissive:0x311408})
    put(bell,shell,brass)
    put(bell,new T.TorusGeometry(.17,.052,8,22),brim,0,.67)
    put(bell,new T.CylinderGeometry(.039,.039,10,10),rope,0,5.76)
    put(bell,new T.SphereGeometry(.144,12,8),brim,0,-.51)
    for(const [r,h] of [[.62,-.405],[.54,-.31],[.35,.206],[.22,.451]])
      put(bell,new T.TorusGeometry(r,.024,6,40),brim,0,h).rotation.x=Math.PI/2
    for(let i=0;i<4;i++)put(bell,new T.OctahedronGeometry(.102),i%2?brim:rope,0,.91+.134*i)
    return {bell,brass}
  }
  return bell
}

// Batch the petals and leaves into one draw call per garland.
export function flowers(parent,centres){
  const count=centres.length*15
  const batch=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),count)
  const stub=new T.Object3D()
  let i=0
  for(const [x,y,size,leaf] of centres){
    for(let j=0;j<15;j++){
      const angle=j*2.39996,rad=size*Math.sqrt(j/15)
      stub.position.set(x+Math.cos(angle)*rad,y+Math.sin(angle)*rad,.16+size*(1-rad/size)*.58)
      stub.scale.setScalar(size*.48)
      stub.rotation.z=angle;stub.updateMatrix()
      batch.setMatrixAt(i,stub.matrix)
      batch.setColorAt(i++,new T.Color(leaf?j%2?0x175b43:0x42924f:[0xff7415,0xffad0c,0xffd539,0xff8b0e][j%4]))
    }
  }
  parent.add(batch)
  return batch
}
export function toran(scene,x,y){
  const nodes=[]
  for(let k=0;k<4;k++)for(let i=0;i<17;i++){
    const f=i/17
    nodes.push([x+(k+f)*2.7,y-2.4*f*(1-f),.105,i%6===0])
  }
  flowers(scene,nodes)
  for(let i=0;i<5;i++){
    const bead=put(scene,new T.OctahedronGeometry(.18),lacquer(0xffc252),x+2.7*i,y,.17)
    bead.scale.y=1.6
  }
}
