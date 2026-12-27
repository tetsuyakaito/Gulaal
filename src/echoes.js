import * as T from 'three'

// Echo positions live in projected, playable coordinates. The pink gallery is
// a shadow cast on the mural, never another platform the player can jump to.
const balcony = 3.15
const close = (a,b) => Math.abs(a-b) <= .76
const clamp = (x,a,b) => Math.min(b,Math.max(a,x))
function say(g, text, seconds=4) {
  g.tip = text
  g.tipTime = seconds
}
function ring(g, x, y) {
  g.events.push({type:'bell', x, y:y+.25})
}
function start(g, x) {
  g.echo = {x, y:balcony, count:0, hold:0, view:0, dx:0, done:false}
}
function finish(g) {
  g.echo.done = true
  g.echo.dx = 0
  g.events.push({type:'open',x:g.r.door,y:g.r.exitY+1})
  say(g,'“I see you now.”  Reach the arch.')
}
function before(g) {
  g.echo.prev = g.p.x
}
function accumulate(e, condition, dt, duration) {
  e.hold = condition ? e.hold + dt : 0
  if (e.hold < duration) return false
  e.hold = 0
  return true
}

// One sliding screen leaves her a six- or seven-pace corridor. Walking
// against a stop changes the sum of the two positions. Each new pairing
// needs a different sum. The engraved pips are one pace apart.
const pairs = [[6,4],[3,3],[7,7],[6,2]]
const leftStop = view => 4-4*view
const rightStop = view => 10-3*view
function guide({echo:e,p,view}) {
  const [x,y] = pairs[e.count]
  const error = (p.x+e.x)-(x+y)
  if (Math.abs(error)<.52) return x
  return x+y-(error>0 ? rightStop(view) : leftStop(view))
}
export function mirrorGuide(g,key){
  const {p,echo:e}=g
  if(e.done){
    if(p.on===1)return g.target?'Jump right to the arch.':key('turn')+'   Ride the pink platform to the right.'
    if(p.on===2)return 'Walk to the glowing arch.'
    return g.target?key('turn')+'   Bring the platform closer.':'Jump onto the pink platform.'
  }
  if(g.target!==e.count%2)return key('turn')+'   Slide the screens to reach the pink mark.'
  if(e.hold>0)return 'Stay still. Both marks are glowing.'
  const [lower,upper]=pairs[e.count]
  const x=guide(g)
  const direction=x>p.x?key('right'):key('left')
  if(x===lower){
    if(close(p.x,lower)&&close(e.x,upper))return 'Stop together on the two marks.'
    if(!e.count&&p.x<lower)return direction+'   Walk to gold. Your sister moves left to pink.'
    return direction+'   Walk back to gold and stop.'
  }
  if(e.count===1||g.hints>=2)return direction+'   Walk to the white diamond. Keep going even if she stops.'
  if(close(p.x,lower))return direction+'   Walk past gold. Let your sister reach the screen first.'
  return direction+'   Let her stop at the screen. Keep walking to change the distance.'
}
const mirror = {
  name:'The Mirror Walk', art:'inner', start:0, door:26, exitY:.4,
  slabs:[[4.5,0,16],[16,1.45,3.6,3.4],[25,.4,7]],
  enemies:[],
  hint:'You walk below. Your sister moves the other way above you.',
  focusX:g=>!g.echo.done&&g.p.x<11?5:undefined,
  init(g) { start(g,10) },
  before,
  tick(g,dt) {
    const {echo:e,p,view} = g
    if (e.done) return
    const old = e.x
    e.x = clamp(e.x - (p.x-e.prev), leftStop(view), rightStop(view))
    e.dx = (e.x-old)/dt
    const [lower,upper] = pairs[e.count]
    if (!accumulate(e, p.on===0 && close(p.x,lower) && close(e.x,upper), dt,.28)) return
    ring(g,upper,balcony)
    ring(g,lower,0)
    e.count++
    if (e.count===pairs.length) finish(g)
    else say(g,e.count===1 ? '“The screens can move, Bhaiya! Turn your mask.”' :
      '“Move the screens again. I’ll wait at the edge.”')
  },
  objective:g => 'Pairs  '+g.echo.count+' / '+pairs.length,
  help(g) {
    if (g.echo.done) return 'Jump onto the painted shelf, then ride it towards the arch.'
    if(!g.hints&&!g.echo.count)return 'You are on the front of the painting. She is on the back. Stop on gold when she reaches pink.'
    const left = g.echo.count%2
    if (g.view!==left) return 'Slide the screens '+(left?'left':'right')+', then follow the white diamond.'
    return 'Walk to the white diamond. When it moves back to gold, follow it and wait.'
  }
}

// Each stamp saves the actual route leading up to it. Sample the fixed-step
// simulation at 30 Hz. A long detour drops old travel samples, never a stamp.
// Her pauses at the stamps give enough time to take a different path below.
const steps = [[1,0],[10,1.2],[5.4,.7]]
const answers = [steps[1],steps[0],steps[2]]
const reprise = {
  name:'Three Footsteps', art:'palace', start:0, door:24, exitY:1.5,
  slabs:[[-.25,0,7.5],[10,1.2,4,0,false,true],[5.65,.7,3.8,0,false,true],
    [15,.5,3.3,4],[24,1.5,6]],
  enemies:[],
  hint:'Pause on each rose mark in order. Turn to watch her repeat your path.',
  init(g) {
    start(g,0)
    Object.assign(g.echo,{stamps:0,tape:[],travel:[],clock:0,sample:0})
  },
  tick(g,dt) {
    const {p,echo:e,view} = g
    if (e.done) return
    if (e.view!==view) {
      e.view = view
      e.clock = e.hold = 0
      if (view) say(g,e.stamps===3
        ? 'Meet her first step on the high gold mark. Follow the dots.'
        : 'She needs three footsteps. Turn back and pause on the next rose mark.')
    }
    const old = e.x
    if (!view) {
      e.x = p.x
      e.y = balcony+p.y*.55
      e.dx = p.vx
      if (e.stamps===3) return
      if (e.stamps && (e.sample++ % 4 === 0)) {
        e.travel.push([p.x,p.y])
        if (e.travel.length>150) e.travel.shift()
      }
      const [x,y] = steps[e.stamps]
      if (!accumulate(e, p.ground && p.y===y && close(p.x,x),dt,.42)) return
      e.tape.push(...e.travel)
      e.travel.length = 0
      // Stamps include a clear, generous beat on the upper rail.
      for (let i=0;i<64;i++) e.tape.push([p.x,p.y,e.stamps])
      e.stamps++
      ring(g,x,y)
      say(g,e.stamps===3 ? 'Three steps remembered. Turn to follow her.' :
        'Now pause on the mark with '+(e.stamps===1?'two':'three')+' dots.',3)
      return
    }
    if (e.stamps<3) return
    e.clock = (e.clock+dt*30) % e.tape.length
    const [x,y,beat] = e.tape[Math.floor(e.clock)]
    e.x = x
    e.y = balcony+y*.55
    e.dx = (x-old)/dt
    const [tx,ty] = answers[e.count]
    if (!accumulate(e, beat===e.count && p.ground && p.y===ty && close(p.x,tx),dt,.2)) return
    ring(g,x,e.y)
    ring(g,tx,ty)
    if (++e.count===3) finish(g)
    else say(g,'Follow the next gold mark. She will repeat the dance.',2.3)
  },
  objective({echo:e,view}) {
    return view && e.stamps===3 ? 'Together  '+e.count+' / 3' : 'Footsteps  '+e.stamps+' / 3'
  },
  help({echo:e,view,hints}) {
    if (e.done) return 'Bring the painted ledge left. Jump onto it and turn back.'
    if (!hints) return e.stamps===3
      ? 'Match her rose dots with your gold dots. A missed step will come around again.'
      : 'Count the dots. Stand still on each mark until you hear it ring.'
    if (e.stamps<3) return view ? 'Turn back to leave more footsteps.' :
      ['Rest on the low rose mark, just right of the entrance.',
       'Jump onto the highest step and pause there.',
       'Step back to the middle pedestal and wait there.'][e.stamps]
    if (!view) return 'Turn the mask. Your shadow remembers all three pauses.'
    return ['Wait on the highest pedestal while she stands above the entrance.',
      'Wait by the entrance while she stands on the high mark.',
      'Wait on the middle pedestal until she reaches the middle.'][e.count]
  }
}

// Water puts the lamp out. Turning slides her along the far rail, so a
// stretch of dry balcony in one view can be split by a stream in the other.
// Each crossing ends at a brass dish, which also becomes a safe relight.
const lowerWater = [4,14,23.5]
const upperWater = [8,12.75,20.8,27.5]
const dishes = [1.4,6.2,11.1,15.6,21.8,25.6]
const shift = 4
const carrierX = ({p,view},upper) => p.x+(upper ? shift*view : 0)
function wet(from,to,upper) {
  return (upper ? upperWater : lowerWater).some(x =>
    Math.min(from,to) <= x+.22 && Math.max(from,to) >= x-.22)
}
function douse(g) {
  const e = g.echo
  e.transfer = null
  e.lit = e.upper = false
  say(g,'The water took the flame. Return to the glowing dish to relight it.')
}
const relay = {
  name:'A Light Between Us', art:'inner', start:0, door:34, exitY:1.4,
  slabs:[[12,0,31],[34,1.4,7]],
  enemies:[],
  hint:'Strike at a brass dish to pass the flame. Keep it out of the blue rain.',
  init(g) {
    start(g,0)
    Object.assign(g.echo,{lit:true,upper:false,safe:0,last:0})
  },
  tick(g,dt) {
    const {p,echo:e,view} = g
    if (e.done) return
    const x = carrierX(g,true)
    e.dx = (x-e.x)/dt
    e.x = x
    const end = carrierX(g,e.upper)
    const dish = dishes.findIndex(x=>close(p.x,x))
    if (e.lit && wet(e.last,end,e.upper)) douse(g)
    if (!e.lit && dish===e.safe && p.on===0) {
      e.lit = true
      ring(g,p.x,.5)
      say(g,'Pass the flame again. Turn while you carry it to change her path.')
    }
    if (e.lit && p.attack>.055 && !g.hits.has(e) && dish>=0 && p.on===0) {
      g.hits.add(e)
      const receiving = carrierX(g,!e.upper)
      if (wet(receiving,receiving,!e.upper)) {
        say(g,'She stands in the rain. Turn before you pass the flame.')
      } else {
        e.transfer = {at:g.time, x:end, y:e.upper ? balcony+1.58 : p.y+1.99}
        e.upper = !e.upper
        ring(g,p.x,1)
        if (!e.upper && dish===e.count*2+1) {
          e.count++
          e.safe = dish
          if (e.count===3) finish(g)
          else say(g,'This dish will keep a spark. Turn to change her route.')
        } else if (e.upper) say(g,'Watch the rain above. Strike at the next dish to bring the flame down.',3)
      }
    }
    e.last = carrierX(g,e.upper)
  },
  objective({echo:e}) {
    return !e.lit ? 'Relight the lamp' : (e.upper ? 'She carries' : 'You carry')+'  ·  '+e.count+' / 3'
  },
  help(g) {
    const e = g.echo
    if (e.done) return 'Jump across the last gap to the arch.'
    if (!e.lit) return 'Find the flame below, stand beside it, then try again.'
    if (!g.hints) return 'Blue rain blocks only the lane it falls on. Turn to shift her by four paces.'
    if (e.upper) {
      const target=dishes[e.count*2+1]+g.view*shift
      if (wet(e.x,target,true)) return 'Rain blocks her way. Return to the previous dish, take the flame back, then turn.'
      return 'Bring her to the first dish beyond the lower rain. Strike to take the flame back.'
    }
    return [
      'Keep her directly above you. Strike at the first dish, walk past the rain and strike at the second.',
      'Turn so she leads by four paces. Pass up at the next dish and down just beyond the rain.',
      'Bring her directly above you again. Pass up before the last rain and down on the far side.'
    ][e.count]
  }
}

export const echoRooms = [mirror,reprise,relay]
for (const room of echoRooms) {
  room.solved = g => g.echo.done
  room.createView = createView
}

// Cut-paper ornaments. Keep their plane facing the camera as the mask turns.
// Group rigid pieces into one coloured mesh per articulated part.
const ink=0x35132d, plum=0x7c1542, rose=0xff386e, gold=0xffb33c, ivory=0xffefbd
function ornament(parent,paint) {
  const xyz=[], rgb=[], color=new T.Color()
  function shape(tint,points) {
    color.setHex(tint)
    for(let i=1;i<points.length-1;i++) {
      for(const [x,y] of [points[0],points[i],points[i+1]]) {
        xyz.push(x,y,xyz.length*.000003)
        rgb.push(color.r,color.g,color.b)
      }
    }
  }
  function ellipse(c,x,y,w,h=w,n=20,angle=0) {
    shape(c,Array.from({length:n},(_,i)=>{
      const a=i*Math.PI*2/n+angle
      return [x+w*Math.cos(a),y+h*Math.sin(a)]
    }))
  }
  function box(c,x,y,w,h) {
    shape(c,[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]])
  }
  paint({shape,ellipse,box})
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  parent.add(m)
  return m
}
function group(parent,x=0,y=0,z=0) {
  const g = new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}

function sister(parent) {
  const doll=group(parent)
  doll.scale.x=-1
  const legs=[1,-1].map(sign=>{
    const leg=ornament(doll,({ellipse,box})=>{
      box(ink,0,-.22,.105,.45)
      box(rose,0,-.40,.115,.035)
      ellipse(ink,.044,-.458,.105,.056)
    })
    leg.position.set(sign*.1,.51,-.04)
    return leg
  })
  const hair=ornament(doll,({ellipse,shape})=>{
    shape(ink,[[0,.08],[-.14,.09],[-.48,-.24],[-.4,-.32],[-.18,-.28],[0,-.08]])
    ellipse(ink,-.44,-.245,.14,.09)
    ellipse(rose,-.5,-.23,.04,.09)
    ellipse(rose,-.60,-.19,.12,.06,4)
    ellipse(gold,-.61,-.29,.11,.037,4)
  })
  hair.position.set(-.17,1.31,-.015)
  const dress=ornament(doll,({ellipse,shape,box})=>{
    ellipse(rose,0,1.25,.294,.297)
    ellipse(ink,0,1.25,.267,.276)
    shape(ink,[[.225,1.31],[.315,1.2],[.202,1.18]])
    ellipse(gold,-.08,1.15,.036,.062,4)
    ellipse(rose,-.205,1.36,.069)
    ellipse(ivory,-.205,1.36,.03)
    shape(plum,[[-.17,1],[.16,1],[.1,.72],[-.12,.72]])
    for(const [c,h] of [[rose,.26],[gold,.3],[plum,.327],[rose,.366],[ink,.389]]) {
      shape(c,[[-.118,.75],[.108,.75],[.38,h+.13],[.08,h],[-.21,h],[-.49,h+.114]])
    }
    box(gold,0,.74,.26,.046)
    shape(plum,[[-.1,.97],[-.18,1],[-.31,.8],[-.46,.72],[-.29,.72]])
    shape(ink,[[.13,.86],[.09,.99],[.32,1.05],[.53,1.2],[.51,1.06],[.34,.93]])
    ellipse(gold,.38,1.03,.023,.08)
    ellipse(rose,.52,1.15,.065)
    box(rose,-.024,1,.39,.087)
  })
  const silk=ornament(doll,({shape})=>{
    shape(rose,[[0,.05],[-.23,.04],[-.59,-.08],[-.78,.017],[-.56,-.19],[-.14,-.055],[0,-.03]])
    shape(rose,[[-.04,.02],[-.28,-.12],[-.58,-.34],[-.24,-.19],[0,-.03]])
  })
  silk.position.set(-.1,1,.03)
  return (g,x)=>{
    const {echo:e,time:t} = g
    doll.position.set(x,Math.min(e.y,4.5),.018)
    if(Math.abs(e.dx)>.2)doll.scale.x=Math.sign(e.dx)
    const pace=Math.min(Math.abs(e.dx)/6,1)
    legs.forEach((l,i)=>l.rotation.z=(i?1:-1)*Math.sin(t*19)*.72*pace)
    dress.position.y=.023*Math.sin(t*4)+pace*.035*Math.cos(t*38)
    hair.position.y=1.31+dress.position.y
    hair.rotation.z=.1*Math.sin(t*5)-pace*.4
    silk.rotation.z=.12*Math.sin(t*7)-pace*.2
  }
}
function gallery(parent,left,right,y) {
  const rail=ornament(parent,({box,ellipse})=>{
    const x=(left+right)/2,w=right-left
    box(ink,x,-.104,w,.22)
    box(rose,x,-.027,w,.062)
    box(gold,x,-.183,w,.025)
    for(let i=0;i<w*2;i++) {
      const px=left+.25+i*.5
      if (px>=right) break
      ellipse(i%2?rose:ivory,px,-.104,.097,.041,4)
      if(y===balcony && i%4===0) {
        box(ink,px,-.245,.056,.13)
        ellipse(gold,px,-.315,.080,.119,4)
        ellipse(plum,px,-.315,.036,.07,4)
      }
    }
  })
  rail.position.set(0,y,-.18)
  return rail
}
function seal(parent,c,n=1) {
  const seal=group(parent)
  ornament(seal,({ellipse,box})=>{
    box(ink,0,0,1.62,.14)
    box(c,0,.056,1.57,.082)
    for(const x of [-.80,.80])ellipse(ivory,x,.094,.076,.15,4)
    ellipse(ink,0,-.246,.55,.34,8)
    ellipse(c,0,-.246,.499,.308,8)
    ellipse(ink,0,-.246,.445,.246,8)
    for(let i=0;i<n;i++)ellipse(ivory,(i-(n-1)/2)*.246,-.246,.091)
  })
  const active=ornament(seal,({box,ellipse})=>{
    box(ivory,0,.09,1.54,.054)
    for(const sign of [1,-1])ellipse(c,sign*.75,.45,.072,.134,4)
  })
  active.position.z=.04
  return (x,y,glow,front=true)=>{
    seal.position.set(x,y+(front ? .068 : 0),front ? .91 : .04)
    active.visible=glow
    active.scale.y=glow ? 1.35 : 1
    seal.visible=true
  }
}
function screens(parent) {
  // The reverse of the same painting sits in a gilded, rose-tinted frame.
  const pane=new T.Mesh(new T.PlaneGeometry(12,2.95),new T.MeshBasicMaterial({color:0x4d1036,transparent:true,opacity:.53,depthWrite:false}))
  pane.position.set(5,balcony+1.46,-.36);parent.add(pane)
  const frame=ornament(parent,({box,ellipse,shape})=>{
    for(const x of [-1,11]){
      box(ink,x,1.48,.19,3.08);box(gold,x,1.48,.036,3)
      for(let k=1;k<7;k++)ellipse(rose,x,k*.44,.075,.14,4)
    }
    for(const y of [2.89,2.99])box(gold,5,y,12,.04)
    for(let i=0;i<6;i++){
      const x=i*2
      for(let k=0;k<=16;k++){
        const a=k*Math.PI/16
        ellipse(k%4?gold:ivory,x+.98*Math.cos(a),2.85-.33*Math.sin(a),.046,.057,6)
      }
      shape(rose,[[x-.07,2.43],[x,2.52],[x+.07,2.43],[x,2.27]])
    }
  })
  frame.position.set(0,balcony,-.28)
  const link=new T.BufferGeometry()
  const thread=new T.BufferAttribute(new Float32Array(31*3),3)
  link.setAttribute('position',thread)
  const silk=new T.Line(link,new T.LineBasicMaterial({color:0xffcda2,transparent:true,opacity:.78}))
  silk.frustumCulled=false;parent.add(silk)

  const walls=[-1,1].map(()=>ornament(parent,({ellipse,box,shape})=>{
    box(ink,0,.75,.28,1.75)
    for(const s of [-1,1])box(gold,.12*s,.77,.028,1.67)
    for(let i=0;i<5;i++)ellipse(rose,0,.133+i*.299,.10,.14,4)
    shape(rose,[[-.19,1.60],[0,1.94],[.19,1.6]])
    box(gold,0,1.61,.4,.075)
    ellipse(ivory,0,1.96,.045)
  }))
  const upper=seal(parent,rose),lower=seal(parent,gold)
  const guideStar=ornament(parent,({ellipse})=>{
    ellipse(ink,0,0,.24,.39,4)
    ellipse(ivory,0,0,.2,.32,4)
    ellipse(gold,0,0,.11,.18,4)
  })
  guideStar.position.z=.83
  ornament(parent,({ellipse})=>{
    for(let i=-2;i<=12;i++)ellipse(i===0?rose:gold,i,-.35,.064,.09,4)
  }).position.z=.91
  return g=>{
    silk.visible=!g.echo.done
    const herX=clamp(g.echo.x,leftStop(g.view),rightStop(g.view))
    for(let i=0;i<=30;i++){
      const u=i/30
      thread.setXYZ(i,g.p.x*(1-u)+herX*u,(g.p.y+1)*(1-u)+(balcony+1)*u-.55*Math.sin(Math.PI*u),-.09)
    }
    thread.needsUpdate=true

    walls[0].position.set(leftStop(g.view)-.6,balcony,.03)
    walls[1].position.set(rightStop(g.view)+.6,balcony,.03)
    guideStar.visible=(g.hints>=2||g.echo.count===1) && !g.echo.done && g.view===g.echo.count%2
    if (guideStar.visible) {
      const dx=guide(g)-g.p.x
      // On a narrow viewport keep a direction arrow in sight until the
      // intended stopping point itself is in view.
      guideStar.position.x=g.p.x+clamp(dx,-4,6)
      guideStar.position.y=1.94+.08*Math.sin(g.time*5)
      guideStar.rotation.z=dx < -4 || dx > 6 ? Math.PI/2 : 0
    }
    const [x,y]=pairs[g.echo.count]??pairs.at(-1)
    upper(y,balcony,close(g.echo.x,y),false)
    lower(x,0,g.p.on===0 && close(g.p.x,x))
  }
}
function footsteps(parent) {
  const record=group(parent),replay=group(parent)
  const lower=steps.map((_,i)=>seal(record,rose,i+1))
  const upper=steps.map((_,i)=>seal(parent,rose,i+1))
  const golds=steps.map((_,i)=>seal(replay,gold,i+1))
  // Keep the two sets of symbols distinct, even at coincident positions.
  return g=>{
    const {echo:e} = g
    const watch=g.view>.5 && e.stamps===3
    record.visible=!watch
    replay.visible=watch
    steps.forEach(([x,y],i)=>{
      const [tx,ty]=answers[i]
      lower[i](x,y,e.stamps===i)
      upper[i](x,balcony+y*.55,watch ? e.count===i : e.stamps>i,false)
      golds[i](tx,ty,e.count===i)
    })
  }
}
function rain(parent,x,y) {
  const falls=group(parent,x,y,-.1)
  const turquoise=0x5ceaff
  ornament(falls,({box,ellipse,shape})=>{
    box(0x085279,0,1.35,.34,2.7)
    box(0x169ee6,0,1.35,.22,2.7)
    box(turquoise,.14,1.35,.055,2.7)
    box(turquoise,-.14,1.35,.035,2.7)
    shape(ink,[[-.47,2.9],[.47,2.9],[.25,2.58],[-.25,2.58]])
    box(gold,0,2.89,1,.076)
    ellipse(turquoise,0,2.74,.11,.11,4)
    ellipse(0x0b699a,0,.084,.54,.118)
    ellipse(turquoise,0,.116,.44,.071)
  })
  const drops=ornament(falls,({ellipse})=>{
    for(let i=0;i<6;i++)ellipse(ivory,i%2?.045:-.055,.415+i*.386,.028,.16,4)
    for(const sign of [1,-1])ellipse(turquoise,sign*.3,.56,.059,.095,4)
  })
  drops.position.z=.014
  return t=>drops.position.y=-.39*((2.7*t+.11*x)%1)
}
function lamps(parent) {
  const falls=[...lowerWater.map(x=>rain(parent,x,0)), ...upperWater.map(x=>rain(parent,x,balcony))]
  const plates=dishes.map((x,i)=>{
    const plate=group(parent,x,0,.08)
    ornament(plate,({shape,box,ellipse})=>{
      shape(ink,[[-.62,.39],[.62,.39],[.26,.078],[-.26,.078]])
      shape(gold,[[-.48,.34],[.48,.34],[.19,.112],[-.19,.112]])
      box(ink,0,.055,.69,.12)
      box(gold,0,.105,.64,.035)
      box(ivory,0,.395,1.18,.06)
      ellipse(plum,0,.227,.113,.109,4)
      ellipse(ivory,0,.227,.058,.058,4)
      const dir=i%2===0?1:-1
      for(const s of [-1,1]) {
        const x=s*.67
        shape(gold,[[x,.66+dir*.16],[x-.099,.66-dir*.095],[x+.099,.66-dir*.095]])
      }
    })
    const glow=ornament(plate,({ellipse})=>ellipse(ivory,0,.35,.423,.088))
    glow.position.z=.025
    return lit=>glow.visible=lit
  })
  const flame=ornament(parent,({ellipse,shape})=>{
    ellipse(ink,0,.16,.27)
    shape(rose,[[-.225,.2],[.076,.78],[.22,.23],[.05,-.02]])
    ellipse(gold,0,.17,.192,.212)
    shape(gold,[[-.19,.17],[.061,.67],[.18,.20]])
    ellipse(ivory,0,.15,.108,.145)
    shape(ivory,[[-.105,.185],[0,.435],[.108,.149]])
  })
  // A dotted thread shows both endpoints before a transfer.
  const thread=group(parent)
  ornament(thread,({ellipse})=>{
    for(let i=0;i<8;i++)ellipse(ivory,0,i*.26,.049,.064,4)
  })
  return g=>{
    const {echo:e,p,time:t,view} = g
    falls.forEach(update=>update(t))
    plates.forEach((update,i)=>update(i<e.count*2 || close(p.x,dishes[i])))
    const x=e.done ? dishes.at(-1) : !e.lit ? dishes[e.safe] : carrierX(g,e.upper)
    const y=e.done || !e.lit ? .52 : e.upper ? balcony+1.58 : p.y+1.99
    const origin=e.transfer
    const arc=origin ? clamp((t-origin.at)/.27,0,1) : 1
    const travel=arc*arc*(3-2*arc)
    const fx=origin ? origin.x+(x-origin.x)*travel : x
    const fy=origin ? origin.y+(y-origin.y)*travel : y
    flame.position.set(fx,fy+.06*Math.sin(7*t)+.45*Math.sin(arc*Math.PI),.29)
    flame.scale.y=1+.12*Math.sin(t*13)
    thread.visible=e.lit && !e.done && p.on===0 && dishes.some(x=>close(p.x,x))
    thread.position.set(p.x,.95,.18)
    thread.rotation.z=-Math.atan2(view*shift,2.2)
    thread.scale.y=Math.hypot(view*shift,2.2)/1.82
  }
}

function createView(g) {
  const root=new T.Group()
  const isMirror=g.r.tick===mirror.tick, isReprise=g.r.tick===reprise.tick
  gallery(root,isMirror?-1:-3,isMirror?11:isReprise?12:32,balcony)
  if(isReprise)for(const [x,y] of steps.slice(1)) gallery(root,x-1.33,x+1.33,balcony+y*.55)
  const animate=sister(root)
  const decorate=isMirror?screens(root):isReprise?footsteps(root):lamps(root)
  function update(g) {
    root.rotation.y=Math.atan(.58*g.view)
    root.scale.x=Math.cos(root.rotation.y)
    let x=g.echo.x
    if (!g.echo.done) {
      if (isMirror) x=clamp(x,leftStop(g.view),rightStop(g.view))
      else if (!isReprise) x=carrierX(g,true)
    }
    animate(g,x)
    decorate(g)
  }
  update(g)
  return {root,update}
}
