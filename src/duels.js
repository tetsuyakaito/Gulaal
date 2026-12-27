import * as T from 'three'
import {ready,tickDuel} from './combat.js'
import {buckler} from './guard.js'
const ease=f=>f*f*(3-2*f)
const fraction=d=>1-d.clock/d.span
const featherY=u=>6.4-6.7*u
function objective(g){
  const d=g.duel
  if(d.mode==='waiting')return 'Approach the guardian'
  return d.hp ? (d.guarding?'Shield '+d.guard+'/3':'Open')+'  ·  '+d.hp+'/'+d.life : ''
}
function help(g){
  if(!g.duel.hp)return 'Ride the painted ledges to the arch.'
  return 'Jump or dash past the shield, turn around and strike. A downward strike also gets past it.'
}
function arena(config) {
  return {
    ...config, start:0, enemies:[],
    init(g) {
      g.duel = {kind:config.kind, hp:config.life, x:10, y:config.kind==='bird'?3.6:1.24,
        dir:-1, phase:0, cool:0, lanes:[], mode:'waiting', clock:1, span:1}
      ready(g.duel,config.kind)
      if (config.kind === 'pair') g.duel.resting={x:6,y:3.7}
    },
    tick:tickDuel, objective, help, solved:g=>g.duel.hp===0, createView
  }
}

export const duelRooms = [
  arena({
    kind:'tusker', name:'The Brass Tusker', art:'sun', life:8, door:34, exitY:0,
    slabs:[[6,0,20], [20,1.3,4,7], [33,0,8]],
    hint:'Jump over his tusks or dodge the stomp. Strike his back.'
  }),
  arena({
    kind:'bird', name:'The Rainbird', art:'lights', life:10, door:43, exitY:0,
    slabs:[[6,0,20], [20,1.6,4], [24.4,3,3.6,5.6], [34.8,1.5,3.6], [42,0,9]],
    hint:'Watch for a dive or falling feathers. Attack from behind.'
  }),
  arena({
    kind:'pair', name:'The Keeper’s Strings', art:'mural', life:12, door:46, exitY:.4,
    filter:'brightness(.58) saturate(.86)',
    slabs:[[6,0,20], [20,1.5,4,5], [30,.2,4], [35,1.7,4,5], [46,.4,8]],
    hint:'The dancers take turns. Follow the moving dancer.'
  })
]

// Polychrome carved parts. Each horizontal slice carries a radius, a depth,
// an offset and a paint colour. The same lathe can bend a trunk or pleat a skirt.
const ink=0x14132c, gold=0xffba40, bronze=0xae461b, ivory=0xffebbc
const ruby=0xdc2246, garnet=0x7d1433, blue=0x214e97, jade=0x019794, sky=0x3cd5bf
const {sin,cos,PI} = Math
function carve(parent, material, build) {
  const xyz=[], colors=[], c=new T.Color()
  function tri(a,b,d,color,k) {
    xyz.push(...a,...b,...d)
    c.setHex(color).multiplyScalar(k)
    for(let i=0;i<3;i++)colors.push(c.r,c.g,c.b)
  }
  function turn(rows, sides=12, pleat=0) {
    let prev
    for(const [y,w,depth,x,z,color] of rows) {
      const ring=Array.from({length:sides},(_,i)=>{
        const a=2*PI*i/sides, f=i%2?1-pleat:1
        return [x+w*sin(a)*f,y,z+depth*cos(a)*f]
      })
      if(prev)for(let i=0;i<sides;i++){
        const j=(i+1)%sides, k=i%2?.91:1
        tri(prev[i],prev[j],ring[j],color,k)
        tri(prev[i],ring[j],ring[i],color,k)
      }
      prev=ring
    }
  }
  function bead(color,x,y,z,w,h=w,a=0,n=10) {
    const edge=i=>{
      const u=w*cos(2*PI*i/n),v=h*sin(2*PI*i/n)
      return [x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),z]
    }
    const r=Math.min(w,h)*.62
    for(let i=0;i<n;i++){
      tri(edge(i),edge(i+1),[x,y,z+r],color,1)
      tri(edge(i+1),edge(i),[x,y,z-r],color,.66)
    }
  }
  build(turn,bead)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  const mesh=new T.Mesh(geometry,material)
  parent.add(mesh)
  return mesh
}

function tusker(body, wood) {
  const ears = [-1,1].map(s=>carve(body,wood,(_,bead)=>{
    bead(bronze,s*.89,.2,-.13,.73,.85,-s*.57,12)
    bead(gold,s*.9,.2,-.035,.67,.77,-s*.57,12)
    bead(garnet,s*.9,.21,.04,.57,.72,-s*.57,12)
    for(let i=-3;i<=3;i++){
      const a=i*.41
      const x=s*(.82+.6*cos(a)), y=.2+.63*sin(a)
      bead(gold,x,y,.22,.1,.07,s*a,6)
      bead(ruby,x,y,.27,.05)
      bead(i%2?bronze:ruby,s*(.59+.31*cos(a)),.2+.31*sin(a),.24,.27,.064,s*a)
    }
    bead(gold,s*1.13,-.51,.19,.12,.21,0,4)
    bead(jade,s*1.13,-.52,.24,.065,.115,0,4)
  }))
  carve(body,wood,(turn,bead)=>{
    turn([[-.61,.21,.21,0,0],[-.45,.48,.31,0,.08,ink],[-.12,.71,.43,0,.1,0x38405d],
      [.48,.78,.44,0,.07,0x646783],[.84,.55,.41,0,.03,0x484766],[1,.1,.19,0,0,ink]])
    for(const s of [-1,1]){
      turn([[-.36,.12,.12,s*.42,.35],[-.57,.127,.108,s*.51,.42,ivory],
        [-.65,.085,.075,s*.76,.47,ivory],[-.5,.064,.06,s*.92,.51,ivory],
        [-.18,0,0,s*1,.57,ivory]],8)
      bead(ink,s*.407,.06,.56,.229,.113,s*.26)
      bead(ivory,s*.41,.054,.635,.156,.058,s*.26)
      bead(ruby,s*.4,.05,.665,.048)
      bead(gold,s*.43,.253,.58,.331,.074,s*.33,4)
      bead(gold,s*.37,.688,.55,.29,.27,-s*.24,4)
      bead(garnet,s*.37,.688,.67,.2,.15,-s*.24,4)
      for(let i=0;i<5;i++)bead(ivory,s*(.09+.118*i),.8+.023*i,.57,.044)
    }
    bead(bronze,0,.66,.51,.49,.63,0,4)
    bead(gold,0,.66,.58,.43,.6,0,4)
    bead(garnet,0,.67,.65,.32,.48,0,4)
    bead(jade,0,.78,.78,.16,.225,0,4)
    bead(ivory,0,.81,.86,.042)
  })
  const trunk = carve(body,wood,(turn,bead)=>{
    turn([[-.1,.237,.213,0,.56],[-.36,.211,.183,0,.61,0x747891],
      [-.43,.21,.19,0,.62,gold],[-.67,.16,.13,-.01,.65,0x696882],
      [-.85,.13,.13,.09,.68,0x51506e],[-.915,.116,.09,.259,.71,0x79778c],
      [-.8,.09,.08,.414,.69,0x77718b],[-.663,.1,.1,.427,.67,gold]])
    for(let i=0;i<3;i++)bead(gold,0,-.23-.147*i,.79,.035,.047,0,4)
  })
  return (t,wind,strike,open,dir)=>{
    ears.forEach((ear,i)=>ear.rotation.z=(i?1:-1)*(.09*sin(t*3)+.21*wind-.38*strike))
    trunk.rotation.z=.14*sin(t*4)+dir*(.25*wind-.48*strike)
    body.rotation.z=dir*(.11*wind-.14*strike)+.05*open
  }
}

function rainbird(body, wood) {
  const fan = Array.from({length:15},(_,i)=>{
    const plume=carve(body,wood,(turn,bead)=>{
      const h=2.26-.005*(i-7)**2
      turn([[0,.036,.027,0,0],[h*.48,.104,.059,0,0,blue],[h*.78,.235,.08,0,0,jade],
        [h*.91,.204,.066,0,0,sky],[h,0,0,0,0,jade]],8)
      bead(gold,0,h*.45,.075,.018,h*.4)
      bead(gold,0,h*.796,.09,.172,.25)
      bead(blue,0,h*.796,.145,.123,.19)
      bead(ink,0,h*.791,.21,.087,.136)
      bead(sky,-.03,h*.802,.262,.045,.073)
    })
    plume.position.set(0,-.34,-.36-.025*Math.abs(i-7))
    return plume
  })
  carve(body,wood,(turn,bead)=>{
    for(const s of [-1,1]){
      for(let i=0;i<5;i++){
        const a=s*(.21+i*.215)
        bead(i%2?jade:blue,s*(.3+.13*i),-.3+i*.073,.07-.04*i,.175,.67,-a)
        bead(gold,s*(.35+.18*i),-.66+i*.097,.19-.04*i,.048,.19,-a)
      }
    }
    turn([[-.66,.02,.04,0,.08],[-.39,.35,.235,0,.13,ink],[-.16,.42,.29,0,.17,blue],
      [.14,.291,.243,0,.18,0x3466ab],[.22,.258,.245,.034,.17,gold],
      [.55,.145,.15,.139,.15,blue],[.81,.158,.164,.07,.19,jade],[.9,.149,.17,0,.14,jade]])
    bead(blue,-.056,.95,.24,.298,.22)
    bead(gold,-.377,.925,.285,.226,.108,.125,4)
    bead(ivory,-.145,.998,.406,.117,.067,.22)
    bead(ink,-.168,.995,.45,.047)
    for(let i=-1;i<=1;i++){
      bead(gold,.058+i*.058,1.242,.29,.018,.16,-i*.44)
      bead(sky,.058+i*.137,1.41,.29,.055,.077,-i*.44)
    }
  })
  return (t,wind,strike,open,dir)=>{
    body.scale.x=-dir
    fan.forEach((f,i)=>{
      f.rotation.z=(i-7)*(.229+wind*.049-strike*.02-open*.169)+.025*sin(t*3+i)
      f.scale.y=1-open*.53
    })
    body.rotation.z=.05*sin(t*3)
  }
}

function dancer(body, wood, high) {
  const dye = high ? jade : ruby, trim=high ? blue : garnet
  const arms=[]
  carve(body,wood,(turn,bead)=>{
    turn([[-1.07,.78,.51,0,0],[-.98,.81,.54,0,0,gold],[-.91,.78,.53,0,0,trim],
      [-.77,.744,.47,0,0,dye],[-.72,.727,.459,0,0,ivory],[-.31,.29,.26,0,0,dye],
      [-.2,.25,.25,0,0,gold],[.15,.456,.35,0,0,trim],[.26,.34,.26,0,0,gold]],24,.18)
    for(let i=-3;i<=3;i++)bead(gold,i*.165,-.621+.017*Math.abs(i),.451-.05*Math.abs(i),.045,.099,i*.12,4)
    bead(ink,0,.63,.015,.52,.54)
    bead(0xffb471,0,.612,.22,.394,.45)
    bead(dye,0,.98,.38,.482,.247,-.25)
    bead(trim,0,.96,.436,.545,.136,.28)
    bead(gold,0,.946,.495,.55,.052,.28)
    bead(gold,-.16,1.149,.43,.111,.226,-.18,4)
    bead(dye,-.16,1.149,.5,.066,.123,-.18,4)
    for (const s of [-1,1]){
      bead(ink,s*.178,.682,.47,.151,.058,s*.37)
      bead(ivory,s*.161,.675,.506,.08,.026,s*.37)
      bead(gold,s*.434,.459,.215,.077,.145,0,4)
      bead(ruby,s*.434,.46,.27,.033)
      if(!high)bead(ink,s*.133,.41,.485,.163,.053,s*.26)
    }
    bead(ruby,0,.806,.504,.034,.065,0,4)
    bead(bronze,0,.558,.51,.053,.124,0,4)
    bead(garnet,0,.337,.46,.067,.025)
    turn([[1.08,.017,.017,0,-.04],[11,.017,.017,0,-.04,gold]],5)
  })
  for(const s of [-1,1]){
    const arm=carve(body,wood,(_,bead)=>{
      bead(trim,s*.28,-.163,.04,.39,.13,-s*.51)
      bead(gold,s*.59,-.29,.09,.105)
      bead(dye,s*.695,-.036,.114,.105,.32,-s*.43)
      bead(gold,s*.784,.156,.168,.113,.051,-s*.43)
      bead(0xffb471,s*.863,.271,.16,.082,.167,-s*.43)
    })
    arm.position.set(s*.32,.12,0)
    const string=carve(body,wood,turn=>turn([[0,.016,.016,0,0],[10,.016,.016,0,0,gold]],5))
    arms.push({arm,string,s})
  }
  return (t,wind,strike,open,dir)=>{
    body.rotation.z=.058*sin(t*3)-dir*.21*strike
    for(const {arm,string,s} of arms){
      const a=s*(.21*sin(5*t+s)+.64*wind-.69*open)
      arm.rotation.z=a
      string.position.set(arm.position.x+s*.86*cos(a)-.27*sin(a),.39+s*.86*sin(a),.1)
      string.rotation.z=-body.rotation.z
    }
  }
}

function figure(root, kind, high) {
  const anchor = new T.Group(), body = new T.Group()
  root.add(anchor)
  anchor.add(body)
  const wood = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const light = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const move = (kind==='pair' ? dancer : high ? rainbird : tusker)(body,wood,high)
  const guard=buckler(anchor)
  return (g,selected)=>{
    const d=g.duel
    const active=selected
    const wind=active && d.mode==='warn' ? fraction(d) : 0
    const strike=active && d.mode==='strike' ? 1 : 0
    const open=active && d.mode==='exposed'
    let fold=open ? 1 : 0
    if(high && strike)fold=ease(fraction(d))
    if(high && active && d.mode==='stalk' && d.fromY<3.1) fold=1-ease(Math.min(1,3*fraction(d)))
    const hit=selected ? (d.cool/.38)**3 : 0
    const {x,y}=selected ? d : d.resting
    anchor.position.set(x-.58*g.view*1.1,y-.093+.048*sin(g.time*3),-1.1)
    anchor.rotation.y=Math.atan(.58*g.view)
    wood.transparent=false
    wood.depthWrite=true
    wood.opacity=1
    wood.color.setHex(active?0xffffff:0x91eaff)
    wood.emissive.setHex(active ? hit>.16 ? 0xffecae : 0xff153e : 0x427299)
      .multiplyScalar(active ? hit+wind*.41+strike*.13 : .89)
    guard(selected?d:{dir:d.dir},selected&&d.guarding,g.time)
    body.rotation.z=selected&&d.flash?d.dir*d.flash*.7:0
    body.position.x=selected ? d.dir*(strike*.11-wind*.21-hit*.2) : 0
    move(g.time,wind,strike,fold,d.dir)
  }
}

export function createView(g) {
  const root = new T.Group()
  const pair = g.duel.kind==='pair'
  const low = !g.duel.boss && g.duel.kind!=='bird' && figure(root,g.duel.kind,false)
  const high = !g.duel.boss && g.duel.kind!=='tusker' && figure(root,g.duel.kind,true)
  const red = new T.MeshBasicMaterial({color:0xff214f,transparent:true,depthWrite:false})
  function mark(material) {
    const mesh=new T.Mesh(new T.PlaneGeometry(1,.16),material)
    root.add(mesh)
    return mesh
  }
  const path = mark(red), fill = mark(new T.MeshBasicMaterial({color:ivory}))
  const feather = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const lanes = Array.from({length:high||g.duel.boss?5:0},()=>{
    const quill=carve(root,feather,(_,bead)=>{
      bead(ruby,0,0,0,.244,.78,0,6)
      bead(gold,0,0,.04,.035,.87,0,4)
      bead(ink,0,.29,.13,.175,.229)
      bead(sky,0,.29,.19,.111,.153)
      bead(ivory,0,.29,.24,.051,.09)
    })
    return {quill, shadow:mark(red)}
  })
  const impact=new T.Mesh(new T.RingGeometry(.89,1,48),new T.MeshBasicMaterial({color:0xffbc4e,side:T.DoubleSide}))
  impact.rotation.x=-Math.PI/2
  root.add(impact)
  function update(g) {
    const d=g.duel
    root.visible=d.hp>0
    if(!root.visible)return
    if(low)low(g,!pair||!d.phase)
    if(high)high(g,!pair||!!d.phase)
    const warning=d.mode==='warn'
    const danger=warning||d.mode==='strike'
    const slam=d.move==='dive'||d.move==='stomp'
    impact.visible=danger&&slam
    impact.position.set(d.to,.17,0)
    impact.scale.setScalar(d.move==='dive'?1.52:2.25)
    red.opacity=.78+.21*sin(g.time*16)
    path.visible=fill.visible=danger && (d.move==='rush'||slam)
    if(path.visible){
      path.position.set(slam?d.to:(d.from+d.to)/2,.16,0)
      path.scale.x=slam?2*impact.scale.x:Math.abs(d.to-d.from)+1.9
      fill.scale.set(path.scale.x*(warning?fraction(d):1),.31,1)
      fill.position.set(path.position.x+(slam?0:d.dir)*(fill.scale.x-path.scale.x)*.5,.165,.035)
    }
    lanes.forEach(({quill,shadow},i)=>{
      shadow.visible=quill.visible=danger && d.move==='rain' && i<d.lanes.length
      if(!shadow.visible)return
      shadow.position.set(d.lanes[i],.135,0)
      shadow.scale.x=1.36
      quill.position.set(d.lanes[i],warning?6.4+.09*sin(g.time*12):featherY(fraction(d)),0)
    })
  }
  update(g)
  return {root,update}
}
