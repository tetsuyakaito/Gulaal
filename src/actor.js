import * as THREE from 'three'

// Local measurements in centimetres. All ornament on a rigid part is batched
// into the same indexed mesh; no textures or skeleton files are needed.
const { PI, sin, cos, max, min } = Math
const sat = v => max(0, min(v, 1))
const ink = 0x201529, teal = 0x09607b, sky = 0x23b9c2
const ivory = 0xffecbf, gold = 0xffbd42, brass = 0xb55419
const skin = 0xbe602f, red = 0xe52936, garnet = 0x8e1731
const silk = 0xffd694, hair = 0x271e30

function pivot(parent, x = 0, y = 0, z = 0) {
  const p = new THREE.Group()
  p.position.set(x, y, z)
  parent.add(p)
  return p
}

function painter(material) {
  const vertices = [], indices = [], colors = [], color = new THREE.Color()
  const vertex = (x, y, z, c, shade = 1) => {
    color.setHex(c).multiplyScalar(shade)
    vertices.push(x,y,z)
    colors.push(color.r, color.g, color.b)
  }
  // Loft a series of elliptical cross-sections along an arbitrary stroke.
  // The last column optionally changes the paint colour along the stroke.
  function stroke(c, path, depth = 1, sides = 8) {
    for (let i = 0; i < path.length; i++) {
      const [x,y,z,r,tint = c] = path[i]
      const a = path[max(0,i-1)], b = path[min(i+1,path.length-1)]
      const normal = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]).normalize()
      const u = new THREE.Vector3(0,0,1).cross(normal)
      if (u.lengthSq() < .001) u.set(1,0,0)
      u.normalize()
      const v = normal.clone().cross(u)
      const offset = vertices.length/3
      for (let k=0; k<sides; k++) {
        const t=k*PI*2/sides, w=max(r,.01)*cos(t), h=max(r,.01)*sin(t)*depth
        vertex(x+u.x*w+v.x*h, y+u.y*w+v.y*h, z+u.z*w+v.z*h, tint)
        if (i) {
          const j=offset+k, next=offset+(k+1)%sides
          indices.push(j-sides,next-sides,j, j,next-sides,next)
        }
      }
    }
  }
  function oval(c,x,y,z,rx,ry,rz,tilt=0,segments=10) {
    const rings=Math.ceil(segments*.66)
    const start=vertices.length/3
    for (let i=0; i<=rings; i++) {
      const t=PI*i/rings, dy=cos(t)*ry
      for (let j=0; j<segments; j++) {
        const angle=j*2*PI/segments, dx=cos(angle)*sin(t)*rx
        vertex(x+dx*cos(tilt)-dy*sin(tilt), y+dy*cos(tilt)+dx*sin(tilt),
          z+sin(angle)*sin(t)*rz, c, .86+.14*cos(t))
        if (i) {
          const m=start+i*segments+j,n=start+i*segments+(j+1)%segments
          indices.push(m-segments,n-segments,m, n-segments,n,m)
        }
      }
    }
  }
  function finish(p) {
    const geometry = new THREE.BufferGeometry()
    geometry.setIndex(indices)
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
    geometry.computeVertexNormals()
    const mesh = new THREE.Mesh(geometry,material)
    mesh.castShadow = true
    p.add(mesh)
    vertices.length=indices.length=colors.length=0
  }
  return { stroke, oval, finish }
}

function birdMask({stroke,oval,finish}, head) {
  oval(hair,-3,0,0,23,24,23,0,20)
  // Wind-swept locks. A dark silhouette frames the pale carved wood.
  for (let i=0;i<6;i++) {
    const a=i*.52-1.08
    const x=-18*cos(a), y=19*sin(a)
    stroke(i%2?hair:ink, [[x*.65,y*.65,0,3],[x,y,0,8],
      [x*1.27-3,y*1.14+3,0,5], [x*1.55-7,y*1.12+9,0,0]],1.9)
  }
  oval(teal,9,0,0,19,23,23,-.08,20)
  oval(ivory,11,-1,0,19,21,23,0,20)
  // The long, tapered bill has separate upper and lower gold faces.
  stroke(brass, [[23,0,0,3],[26,-2,0,8],[33,-5,0,6],[52,-14,0,0]],1.05)
  stroke(gold, [[24,3,0,3],[26,2,0,6],[35,-2,0,4],[52,-14,0,.1]],1.45)
  stroke(0xffef96, [[26,7,0,.1],[33,3,0,1.3],[50,-12,0,0]])
  for (const s of [-1,1]) {
    const mirror = pts => pts.map(([x,y,z,w,c])=>[x,y,z*s,w,c])
    // Blue wing markings engraved around the eyes.
    stroke(teal,mirror([[-15,15,17,0],[-6,8,18,4],[6,4,19,7],
      [14,4,18,8],[22,6,14,4],[26,12,6,0]]),.72)
    stroke(sky,mirror([[-19,8,14,0],[-8,4,19,1.6],[2,2,22,1.8],[10,1,22,0]]),.6)
    stroke(teal,mirror([[-10,-10,17,0],[-1,-8,20,1.4],[5,-8,22,1.5],[11,-6,21,0]]))
    stroke(gold,mirror([[-14,18,14,.1],[-3,15,18,1.5],[8,13,19,1.4],[18,15,14,.3]]))
    oval(ink,13,4,s*20,10.4,8.9,4.9,-.12,18)
    oval(gold,14,4,s*22.2,8.7,7.4,4.1,-.12,18)
    oval(ink,15,4,s*23.6,7.3,6.6,3.5,0,16)
    oval(0xfffceb,17.5,6,s*27,1.95,2,1,0,10)
    // A carved cheek fan and a reflected speck under the catchlight.
    oval(0x4bbfd0,13,1,s*26.8,1.45,1,.85)
    for(let i=0;i<3;i++){
      const y=-5-i*3
      stroke(i===1?gold:teal,mirror([[8,y,22-i,.1],[12,y-2,22-i,1.45],[19,y-3,19-i,.1]]))
    }
    oval(0xe54120,19,-5,s*21,2.2,2,1)
    oval(gold,-8,-8,s*20,3.3,4.5,2.6)
    oval(red,-8,-8,s*22,1.8,2.5,1.4)
    stroke(sky,mirror([[-6,17,10,2],[-10,23,10,5],[-19,26,8,4],[-28,32,5,0]]),.7)
    // Flower tucked into the tie.
    for(let i=0;i<6;i++) oval(i%2 ? 0xff941e : gold,-9+4*cos(i*PI/3),14+4*sin(i*PI/3),s*18,3,3,3,0,8)
    oval(0xff6a17,-9,14,s*20,3.6,3.6,3.4)
  }
  stroke(teal,[[-7,17,0,3],[-11,25,0,5],[-17,29,0,4],[-22,37,0,0]])
  oval(gold,8,19,0,3,4,4,.3)
  finish(head)
}

function dress({stroke,oval,finish}, waist, chest) {
  oval(0xde882e,0,2,0,15,10,16)
  oval(garnet,0,7,0,15,6,16,.15)
  oval(red,0,9,0,15.5,4,16.5,-.1)
  oval(gold,13,7,3,4,4,8)
  oval(0x803329,-5,4,15,8,8,6)
  oval(0xc26a31,-5,4,15,7.8,7.5,6.4)
  oval(ink,-5,10,15,6,2,5.5)
  oval(gold,-5,9,15,6.5,1.2,6.5)
  oval(0xff358a,-5,11,15,4,2.5,4.5)
  oval(gold,-4,3,21,1.6,1.6,1)
  finish(waist)
  oval(skin,0,36,0,7,11,7)
  stroke(teal,[[0,-2,0,0],[0,2,0,12],[0,16,0,11],[0,26,0,14],[0,35,0,9],[0,36,0,0]],1.08,16)
  stroke(gold,[[-10,3,6,0],[-9,6,9,5],[-1,13,12,5],[7,20,11,5],[11,27,8,4],[11,31,5,0]],.47)
  oval(garnet,-1,36,0,17,8.5,18,.15)
  oval(red,-2,39,0,18,8,18,-.14)
  oval(0xff593a,-3,43,0,15,5,18)
  oval(gold,10,31,10,3.2,4.2,3.7)
  finish(chest)
}

function limbSet({stroke,oval,finish}, pelvis,chest,s) {
  const hip=pivot(pelvis,0,0,s*7)
  const knee=pivot(hip,0,-25,0)
  const foot=pivot(knee,0,-23,0)
  stroke(silk,[[0,7,0,0],[0,3,0,9],[-2,-10,0,12],[0,-21,0,10],[0,-26,0,8],[0,-31,0,0]],.89,14)
  stroke(ivory,[[-7,1,4,0],[-8,-7,6,2],[-4,-16,8,2],[1,-23,8,0]])
  finish(hip)
  stroke(silk,[[0,8,0,0],[0,3,0,8],[-2,-5,0,9],[-1,-11,0,7],[0,-14,0,5],[0,-14,0,0]])
  oval(skin,0,-17,0,3.9,8,3.7)
  oval(teal,0,-13,0,6,3,5.5)
  oval(gold,0,-14,0,5.8,1.1,5.8)
  oval(brass,0,-20,0,4.4,1.5,4.4)
  finish(knee)
  oval(skin,4,-1.5,0,9,3.6,4.8,-.12)
  oval(0x6b3126,4,-4,0,9.7,1.4,5)
  oval(gold,6,-1,0,2.6,3.5,5.1)
  finish(foot)
  const shoulder=pivot(chest,0,26,s*16)
  const elbow=pivot(shoulder,0,-19,s*3)
  const hand=pivot(elbow,0,-18,s*4)
  oval(skin,0,-10,0,4.4,13,4.5)
  oval(teal,0,-3,0,7,9,7)
  oval(gold,0,-9,0,6.2,2,6.2)
  finish(shoulder)
  oval(skin,0,-8,0,4.6,10,4)
  oval(ink,0,-12,0,5,4.7,4.9)
  for(let i=0;i<2;i++) oval(gold,0,-10-i*4,0,5.1,1,5)
  finish(elbow)
  oval(skin,0,0,0,5,6,5)
  oval(skin,3,2,2,3,4,3)
  finish(hand)
  return {hip,knee,foot,shoulder,elbow,hand}
}

function blade({stroke,oval,finish}, hand) {
  const hilt=pivot(hand)
  stroke(garnet,[[-11,0,0,0],[-9,0,0,2.7],[8,0,0,2.7],[10,0,0,0]])
  oval(gold,-10,0,0,3,3,3)
  oval(gold,8,0,0,2.5,8,4,.15)
  stroke(gold,[[9,0,0,3],[17,0,0,4],[32,2,0,5],[46,8,0,3.4],[56,18,0,0]],.42)
  stroke(ivory,[[10,-2,0,0],[20,-3,0,1.3],[32,-2,0,1.5],[47,6,0,1.5],[56,18,0,0]],.75)
  stroke(0xfffcda,[[11,2,1,0],[27,5,1,1.3],[44,10,1,1.25],[56,18,0,0]],.65)
  oval(teal,8,0,4,2.1,2.1,1.4)
  finish(hilt)
  return hilt
}

// A woven band with two loose ends. Build once and animate its centreline.
function streamers(parent, material) {
  const count=24, xyz=new Float32Array(2*(count+1)*2*3)
  const position=new THREE.BufferAttribute(xyz,3).setUsage(THREE.DynamicDrawUsage)
  const indices=[],colors=[],color=new THREE.Color()
  for(let tail=0;tail<2;tail++) {
    for(let i=0;i<=count;i++) {
      const j=(tail*(count+1)+i)*2
      const stripe=i===count-2||i===count-4
      color.setHex(stripe?gold:tail?0x9e1525:0xe91b36)
      colors.push(color.r,color.g,color.b)
      color.setHex(stripe?gold:tail?0xeb3432:0xff6140)
      colors.push(color.r,color.g,color.b)
      if (i) indices.push(j-2,j,j+1,j-2,j+1,j-1)
    }
  }
  const g=new THREE.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position',position)
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  const silkMesh=new THREE.Mesh(g,material)
  silkMesh.frustumCulled=false
  parent.add(silkMesh)
  let trail=0,lift=0
  return (t,speed,vertical,angle,dt) => {
    const lag=1-Math.exp(-9*dt)
    trail+=(speed-trail)*lag
    lift+=(vertical-lift)*lag
    for(let tail=0;tail<2;tail++) {
      for(let i=0;i<=count;i++) {
        const u=i/count
        const phase=u*8-t*6-tail
        const x=-(70+32*trail-tail*10)*u
        const y=u*(-29+39*trail-lift*2-tail*13+4*sin(t*2+tail))+
          sin(phase)*u*9+7*sin(phase*.65)*u
        const z=tail*-5+4*sin(phase)*u
        const w=(6-tail*2)*(1-.5*u)*(1+.2*cos(phase))
        const j=2*(tail*(count+1)+i)
        const px=x*cos(angle)+y*sin(angle), py=y*cos(angle)-x*sin(angle)
        position.setXYZ(j,px,py-w,z)
        position.setXYZ(j+1,px-(i===count?6:0),py+w,z+2*sin(phase))
      }
    }
    position.needsUpdate=true
    g.computeVertexNormals()
  }
}

export function createActor() {
  const root=new THREE.Group()
  const facing=pivot(root)
  const material=new THREE.MeshLambertMaterial({vertexColors:true, side:THREE.DoubleSide})
  const paint=painter(material)
  const waist=pivot(facing)
  const chest=pivot(waist,0,7)
  const head=pivot(chest,1,59)
  const far=limbSet(paint,waist,chest,-1)
  dress(paint,waist,chest)
  const near=limbSet(paint,waist,chest,1)
  const weapon=blade(paint,near.hand)
  birdMask(paint,head)
  const scarf=streamers(pivot(chest,-11,38,-4),material)
  let landing=0,grounded=true,run=0, air=0, rush=0, vy=0, reform=1
  function update(state,t,dt=1/60) {
    const {face=1,vx=0,attack=0,dash=0,hurt=0,dead=0,dive=false,ground=true}=state
    const swing=attack>0?sin(PI*Math.sqrt(1-sat(attack/.28))):0
    const progress=sat((.28-attack)/.19)
    const cut=state.rising&&!dive?1-progress:progress
    const phase=(state.distance||0)*PI/.96
    if(ground&&!grounded)landing=sat(-vy/9)
    grounded=ground
    landing*=Math.exp(-dt*12)
    const flinch=sat((hurt-.94)*5)
    // Hide at the point of defeat; re-form only at the safe foothold.
    reform=dead>0?0:sat(reform+dt*8)
    const blend=1-Math.exp(-21*dt)
    run+=(sat(Math.abs(vx)/4)-run)*blend
    air+=((ground?0:1)-air)*blend
    rush+=((dash>0?1:0)-rush)*blend
    vy+=(max(-12,min(state.vy??0,12))-vy)*blend
    head.scale.setScalar(1.055)
    facing.visible=reform>0
    facing.scale.setScalar(.01*max(.01,1-(1-reform)**3))
    material.emissive.setRGB(.45*flinch,.075*flinch,.02*flinch)
    facing.scale.x*=face<0?-1:1
    const stride=run*(1-air)*(1-rush)
    waist.position.y=49+sin(4*t)*.65-stride*(3+3*cos(phase*2))-rush*9-landing*8-3*swing
    chest.rotation.z=-.095-.26*run-.33*rush-.32*swing+.38*flinch-.18*landing
    head.rotation.z=-chest.rotation.z*.75+.05*sin(t*4)+vy*.021
    head.rotation.y=-.24+.09*sin(t*2)
    scarf(t,run+rush*.6,vy,chest.rotation.z,dt)
    for (const side of [-1,1]) {
      const {hip,knee,foot,shoulder,elbow}=side===1?near:far
      const lift=max(0,-side*sin(phase))
      const dx=((1-run)*side*15.5+stride*side*23*cos(phase))*(1-rush)+rush*(side*26-3)
      const dy=waist.position.y-5-stride*lift*19
      const bend=Math.acos(sat(Math.hypot(dx,dy)/48))
      const jump=side===1?1.16+.02*vy:.09-.03*vy
      hip.rotation.z=(Math.atan2(dx,dy)+bend)*(1-air)+jump*air-.08*rush
      knee.rotation.z=-2*bend*(1-air)-air*(side===1?1.52:1.34)
      foot.rotation.z=-(hip.rotation.z+knee.rotation.z)-air*.42-lift*stride*.73
      const reach=side===1 ? (dive ? .75 : 1.73+1.13*cos(PI*cut)) : -1.3
      const arm=-.31+side*(.34-1.3*stride*cos(phase)-.25*air)-.86*rush+.055*sin(t*4)
      shoulder.rotation.z=arm+(reach-arm)*swing
      elbow.rotation.z=(.87+stride*.28+.21*side)*(1-swing)+swing*.17
    }
    weapon.rotation.z=-(chest.rotation.z+near.shoulder.rotation.z+near.elbow.rotation.z)
      -.51+.1*sin(4*t)+(dive?-1.19:1.8-2.35*cut)*swing
  }
  return {root,update}
}
