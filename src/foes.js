import * as THREE from 'three'

const ink=0x190e27, lapis=0x322044, violet=0x633167, plum=0x841545
const rose=0xe31b55, pink=0xff437b, gold=0xffb42c, bronze=0xb95416, cream=0xffedaa
const {sin,cos,PI}=Math

// A relief cut from layers of lacquered wood. Batch each articulated part.
function relief(parent, material, paint) {
  const vertices=[],colors=[],color=new THREE.Color()
  function tri(a,b,c,tint,shade=1){
    color.setHex(tint).multiplyScalar(shade)
    vertices.push(...a,...b,...c)
    for(let i=0;i<3;i++)colors.push(color.r,color.g,color.b)
  }
  function cut(tint,z,points,depth=.026){
    const contour=points.map(([x,y])=>new THREE.Vector2(x,y))
    const front=points.map(([x,y])=>[x,y,z])
    const back=points.map(([x,y])=>[x,y,z-depth])
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(contour,[])){
      tri(front[a],front[b],front[c],tint)
      tri(back[c],back[b],back[a],tint,.45)
    }
    for(let i=0;i<points.length;i++){
      const j=(i+1)%points.length
      tri(front[i],back[i],back[j],tint,.52)
      tri(front[i],back[j],front[j],tint,.52)
    }
  }
  function gem(tint,x,y,z,w,h=w,angle=0,n=10){
    const point=i=>{
      const u=w*cos(i*2*PI/n),v=h*sin(i*2*PI/n)
      return [x+u*cos(angle)-v*sin(angle),y+v*cos(angle)+u*sin(angle),z]
    }
    for(let i=0;i<n;i++)tri(point(i),point(i+1),[x,y,z+Math.min(w,h)*.46],tint)
  }
  paint(cut,gem)
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const mesh=new THREE.Mesh(geo,material)
  parent.add(mesh)
  return mesh
}

function mask(body,wood,light,boss){
  const head=new THREE.Group()
  body.add(head)
  relief(head,wood,(cut,gem)=>{
    gem(ink,0,0,.02,.62,.68,0,12)
    gem(lapis,0,0,.17,.53,.61,0,12)
    cut(ink,.36,[[-.52,.3],[0,.48],[.52,.3],[.45,-.1],[0,-.45],[-.45,-.1]],.18)
    for(const s of [-1,1]){
      const layer=(c,z,...pts)=>cut(c,z,pts.map(([x,y])=>[s*x,y]))
      layer(violet,.37,[.04,-.08],[.51,.05],[.44,-.23],[.21,-.46])
      layer(plum,.39,[.08,-.06],[.55,.22],[.45,-.03],[.19,-.16])
      layer(gold,.44,[0,.09],[.26,.27],[.61,.3],[.4,.18],[.31,.19],[.06,.03])
      layer(rose,.45,[.05,.14],[.25,.32],[.5,.34],[.24,.26])
      layer(gold,.41,[.44,-.06],[.39,-.18],[.29,-.21])
      if(!boss)continue
      // Gilded ear fans, earrings and swept moustache
      layer(bronze,.11,[.4,.28],[.82,.49],[.71,.06],[.54,-.14])
      layer(gold,.14,[.47,.24],[.79,.43],[.64,.13],[.72,.17],[.53,-.07])
      gem(gold,s*.57,-.07,.29,.12)
      gem(rose,s*.57,-.07,.35,.069)
      gem(gold,s*.6,-.28,.27,.061,.13,0,4)
      layer(cream,.435,[.14,-.28],[.29,-.27],[.26,-.44],[.17,-.54])
      layer(ink,.47,[0,-.29],[.12,-.18],[.39,-.27],[.58,-.2],[.68,-.07],[.66,-.27],[.5,-.37],[.35,-.38],[.13,-.3])
      layer(gold,.48,[.14,-.22],[.42,-.31],[.6,-.24],[.48,-.32],[.37,-.33])
    }
    gem(gold,0,.26,.46,.067,.096,0,4)
    gem(pink,0,.26,.49,.032,.055,0,4)
    cut(bronze,.49,[[0,.11],[-.122,-.16],[0,-.29],[.122,-.16]])
    cut(gold,.501,[[0,.11],[0,-.245],[.098,-.16]])
    if(boss){
      gem(rose,0,-.385,.405,.14,.048)
      gem(gold,0,-.52,.35,.08,.075,0,4)
    }
  })
  const eyes=relief(head,light,(cut,gem)=>{
    for(const s of [-1,1]){
      gem(pink,.243*s,.015,.4,.21,.086,s*.42)
      gem(cream,.243*s,.015,.44,.164,.053,s*.42)
    }
  })
  if(!boss)head.scale.set(.74,.74,.62)
  return {head,eyes}
}

function crown(head,wood){
  relief(head,wood,(cut,gem)=>{
    for(let i=-2;i<=2;i++){
      const a=i*.36, h=1.39-Math.abs(i)*.128
      const point=(x,y)=>[cos(a)*x+sin(a)*y,y*cos(a)-x*sin(a)]
      const petal=(c,z,w,b,t)=>cut(c,z,[
        point(-w*.54,b),point(-w,t-.3),point(-w*.8,t-.165),point(0,t),
        point(w*.8,t-.165),point(w,t-.3),point(w*.54,b)])
      const z=.25-Math.abs(i)*.065
      petal(bronze,z,.27,.34,h)
      petal(gold,z+.01,.235,.38,h-.04)
      petal(plum,z+.02,.18,.42,h-.1)
      petal(rose,z+.03,.147,.45,h-.15)
      gem(gold,...point(0,h-.34),z+.04,.11,.17,-a,4)
      gem(lapis,...point(0,h-.34),z+.1,.055,.089,-a,4)
      gem(cream,...point(0,h-.34),z+.135,.026)
      gem(gold,...point(0,h),z,.048)
    }
    cut(bronze,.4,[[-.58,.57],[0,.8],[.58,.57],[.5,.31],[0,.45],[-.5,.31]])
    cut(gold,.415,[[-.59,.56],[0,.76],[.59,.56],[.51,.36],[0,.49],[-.51,.36]])
    for(let i=-4;i<=4;i++){
      if(!i)continue
      gem(plum,i*.12,.618-.038*Math.abs(i),.43,.052,.072,0,4)
      gem(cream,i*.12,.618-.038*Math.abs(i),.46,.023)
    }
    gem(gold,0,.622,.45,.193,.207)
    gem(ink,0,.622,.54,.136,.158)
    gem(pink,0,.622,.606,.11,.13,0,6)
    gem(cream,-.026,.673,.659,.032)
  })
}

function kite(body,wood){
  relief(body,wood,(cut,gem)=>{
    gem(ink,0,.055,-.18,.806,.744,0,4)
    gem(gold,0,.055,-.15,.77,.7,0,4)
    gem(rose,0,.055,-.12,.724,.65,0,4)
    gem(plum,0,.055,-.09,.608,.57,0,4)
    for(const s of [-1,1]){
      cut(gold,-.05,[[0,.29],[s*.43,.23],[s*.79,.055],[s*.42,.19],[0,.254]])
      gem(gold,s*.57,.044,-.046,.09,.079,0,4)
      gem(ink,s*.57,.044,0,.05,.039,0,4)
      cut(gold,-.04,[[0,-.48],[s*.22,-.694],[s*.143,-.52]])
    }
    gem(gold,0,.526,-.02,.078,.13,0,4)
    gem(ink,0,.526,.02,.042,.071,0,4)
  })
}

function claw(body,wood,s){
  const hand=relief(body,wood,(cut,gem)=>{
    cut(lapis,0,[[-.16,.08],[-.13,.32],[.13,.24],[.2,-.05],[.11,-.2],[-.13,-.18]],.12)
    for(let i=0;i<4;i++){
      const x=i*.11-.18,y=i===1?-.13:i===2?-.09:-.035
      cut(ink,.04,[[x,y],[x+.1,y+.034],[x+.14,y-.17],[x+.08,y-.29],[x,y-.16]],.09)
      cut(gold,.055,[[x+.02,y-.186],[x+.14,y-.16],[x+.09,y-.31],[x-.036,y-.38],[x+.04,y-.275]])
    }
    cut(ink,.1,[[-.1,.09],[-.28,.025],[-.35,-.11],[-.26,-.19],[-.18,-.073],[-.075,-.04]])
    cut(gold,.11,[[-.35,-.11],[-.26,-.12],[-.212,-.26],[-.326,-.201]])
    cut(gold,.11,[[-.23,.12],[-.18,.31],[.175,.31],[.243,.124]],.2)
    cut(bronze,.12,[[-.208,.17],[-.19,.265],[.18,.265],[.216,.17]])
    gem(rose,0,.21,.14,.081,.093,0,4)
    gem(pink,0,-.035,.118,.09,.098,0,4)
  })
  hand.scale.x=s
  return hand
}

// Shared deforming strips carry the cracked embroidery with the silk.
function ribbons(body,wood,boss){
  const count=boss?7:3, length=boss?1.49:.45
  const mesh=relief(body,wood,(cut)=>{
    for(let i=0;i<count;i++){
      const x=i-(count-1)/2,w=boss?.24:.039,z=-.32-Math.abs(x)*.03
      const stripe=(c,d,a,b,l,r)=>cut(c,z+d,[[x+l*w,a],[x+r*w,a],[x+r*w,b],[x+l*w,b]],.004)
      for(let j=0;j<16;j++){
        stripe(i%2?lapis:ink,0,j/16,(j+1)/16,-1,1)
        stripe(i%2?plum:violet,.006,j/16,(j+1)/16,-1,-.65)
        if(j===13)stripe(gold,.012,j/16,(j+1)/16,-1,1)
        if(j>2&&j<13){
          const u=k=>.49*sin(k*2+i)
          cut(i%2?rose:pink,z+.013,[[x+w*u(j),j/16],[x+w*(u(j)+.16),j/16],
            [x+w*(u(j+1)+.16),(j+1)/16],[x+w*u(j+1),(j+1)/16]],.004)
        }
      }
    }
  })
  const pos=mesh.geometry.attributes.position,base=pos.array.slice()
  mesh.frustumCulled=false
  return (t,dir,strike)=>{
    for(let k=0;k<base.length;k+=3){
      const i=Math.round(base[k]),dx=base[k]-i,u=base[k+1]
      const wave=sin(t*5-6*u+i*.61)
      pos.array[k]=i*(boss?.22:.036)*(1+.43*u)+dx*(1-.59*u)+u*(wave*(boss?.18:.084)-dir*(strike*.61+.1))
      pos.array[k+1]=(boss?.22:-.52)-length*u*(1-.047*i*i-.08*wave-.18*strike)-dx*.38
    }
    pos.needsUpdate=true
    mesh.geometry.computeVertexNormals()
  }
}

export function createFoe(boss=false,style='kite'){
  const root=new THREE.Group(),body=new THREE.Group()
  root.add(body)
  const wood=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.78})
  const light=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})
  const {head,eyes}=mask(body,wood,light,boss)
  const hands=[]
  if(boss){
    crown(head,wood)
    for(const s of [-1,1])hands.push(claw(body,wood,s))
  }else kite(body,wood)
  const fins=[]
  if(style==='diver'||style==='hunter'){
    const flying=style==='diver'
    for(const side of [-1,1]){
      const fin=relief(body,wood,(cut,gem)=>{
        cut(ink,0,[[0,-.17],[.32,.27],[.9,.5],[.64,-.09],[.31,-.23]])
        cut(gold,.025,[[.03,-.12],[.34,.25],[.86,.46],[.57,-.05],[.33,-.19]])
        cut(flying?0x13b4c7:rose,.05,[[.1,-.1],[.37,.23],[.77,.4],[.54,-.03],[.32,-.14]])
        gem(cream,.39,.075,.08,.085,.064,0,4)
      })
      fin.position.set(side*.42,.09,-.1)
      fin.scale.set(side*(flying?1:.61),flying?1:.76,1)
      fins.push(fin)
    }
  }
  const flow=ribbons(body,wood,boss)
  const warning=relief(root,light,(cut,gem)=>{
    gem(cream,0,.15,0,.064,.194,0,4)
    gem(pink,0,-.11,0,.056)
  })
  const shield=boss?new THREE.Mesh(new THREE.TorusGeometry(1.69,.046,8,64),new THREE.MeshBasicMaterial({color:0x89faff})):null
  if(shield)root.add(shield)
  function update(e,time,active=true){
    if(shield){
      shield.visible=!active
      shield.scale.setScalar(1+.026*sin(time*5))
    }
    const dir=e.dir,t=time+e.home*.25
    const wind=e.wind?1-e.wind/(boss?.7:style==='diver'?.75:.55):0,strike=e.strike?1:0
    const hit=Math.min(1,e.hit/.34)**3
    for(const mat of [wood,light]){
      mat.transparent=false
      mat.depthWrite=true
      mat.opacity=1
      mat.color.setHex(active?0xffffff:0x82daff)
    }
    if(!active)wood.emissive.setHex(0x30528f)
    else wood.emissive.setHex(hit>.35?0xffe5ae:0xf61731).multiplyScalar(hit+wind*.52+strike*.14)
    fins.forEach((fin,i)=>{
      const beat=style==='diver'?.38*sin(time*(e.wind?18:7)):-.43
      fin.rotation.z=(i?1:-1)*(beat+wind*.48-.69*strike-(e.recover?.75:0))
    })
    if(e.recover)wood.emissive.setHex(0x58321a)
    warning.visible=!!e.wind
    warning.position.set(dir*(boss?.84:.53),boss?1.12:.76,.67)
    warning.scale.setScalar(1+.22*sin(time*33))
    eyes.scale.y=1+wind*1.05+strike*.69
    body.rotation.z=dir*(.22*wind-.28*strike+.3*hit)+.05*sin(3*t)
    body.position.x=dir*(-.22*wind+.08*strike-.19*hit)
    head.rotation.y=dir*(.25+.08*strike-.15*wind)
    head.rotation.x=.07*cos(t*3)+.11*wind
    for(const hand of hands){
      const s=hand.scale.x,front=s===dir
      hand.position.set(s*(1.035+wind*.17)+dir*strike*.68,-.25+.11*sin(4*t+s)+wind*.72+strike*.28,.22)
      hand.rotation.z=s*(.34+wind*1.75+strike*(front?1.25:-1.7))
    }
    flow(t,dir,strike)
  }
  return {root,update}
}
