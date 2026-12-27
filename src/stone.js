import * as THREE from 'three'

// Local units are metres. Every prop and its mouldings share one indexed mesh.
// The single exception is the door's unlit, luminous inner courtyard.
const TAU = 2 * Math.PI
function seeded(seed) {
  let n = (31 * seed + 6799) >>> 0
  return () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296)
}

function texture(size, draw) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d'), size)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}

function sandstone() {
  const rand = seeded(27)
  const t = texture(512, (g, size) => {
    g.fillStyle = '#eee9e3'
    g.fillRect(0, 0, size, size)
    // Mineral clouds, chipped flecks and fine sediment at different scales.
    for (const [count, scale, opacity] of [[190, 75, .065], [1300, 18, .07], [17000, 3, .19]]) {
      g.globalAlpha = opacity
      for (let i = 0; i < count; i++) {
        const x = rand() * size, y = rand() * size
        const w = scale * (rand() + .1), h = w * (.1 + rand() * .65)
        g.fillStyle = rand() < .54 ? '#fffdfa' : (i % 2 ? '#865c4b' : '#53514e')
        for (const dx of [0, x < w ? size : -size]) {
          for (const dy of [0, y < h ? size : -size]) {
            if (dx && Math.abs(dx + x - size / 2) > size / 2 + w) continue
            if (dy && Math.abs(dy + y - size / 2) > size / 2 + w) continue
            g.beginPath()
            g.ellipse(x + dx, y + dy, w, h, -.15, 0, TAU)
            g.fill()
          }
        }
      }
    }
    g.globalAlpha = .34
    g.strokeStyle = '#58403a'
    g.lineWidth = 2.25
    for (let i = 0; i < 20; i++) {
      let x = 88 + rand() * 335, y = 80 + rand() * 335
      g.beginPath()
      g.moveTo(x, y)
      for (let k = 0; k < 8; k++) g.lineTo(x += rand() * 14 - 5, y += rand() * 9)
      g.stroke()
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

class Mason {
  pos = []
  uv = []
  colors = []
  indices = []
  tint = new THREE.Color()
  constructor(seed) {
    this.random = seeded(seed)
  }
  vertex([x, y, z], exposure) {
    const { r, g, b } = this.tint
    this.pos.push(x, y, z)
    this.uv.push(.55 * (x + z), .55 * (y - z * .83))
    this.colors.push(r * exposure, g * exposure, b * exposure)
  }
  face(a, b, c, d, color, light = 1, top = light) {
    this.tint.set(color)
    const n = this.pos.length / 3
    this.vertex(a, light)
    this.vertex(b, light)
    this.vertex(c, top)
    this.indices.push(n, n + 1, n + 2)
    if (d) {
      this.vertex(d, top)
      this.indices.push(n, n + 2, n + 3)
    }
  }
  // Horizontal section rings in clockwise order viewed from above.
  connect(a, b, color, strength, high = strength) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      this.face(a[i], a[j], b[j], b[i], color, strength, high)
    }
  }
  block(x, y, z, w, h, depth, color, bevel = 0, light = 1, top = light) {
    const e = Math.min(bevel, h * .4, depth * .35, w * .3)
    const ring = (height, shrink) => {
      const l = x - w * .5 + shrink, r = x + w * .5 - shrink
      const f = z + depth * .5 - shrink, b = z - depth * .5 + shrink
      return [[l, height, f], [r, height, f], [r, height, b], [l, height, b]]
    }
    const bottom = y - h * .5, peak = y + h * .5
    const a = ring(bottom + e, 0), b = ring(peak - e, 0)
    this.connect(a, b, color, light, top)
    const floor = ring(bottom, e), roof = ring(peak, e)
    if (e) {
      this.connect(floor, a, color, light * .6)
      this.connect(b, roof, color, top * 1.12)
    }
    this.face(...roof, color, top)
    this.face(...floor.reverse(), color, light * .5)
  }
  lathe(x, y, z, profile, sides = 10) {
    let prev
    for (const [h, r, color] of profile) {
      const ring = Array.from({ length: sides }, (_, i) => {
        const a = i * TAU / sides
        return [x + r * Math.sin(a), y + h, z + r * Math.cos(a)]
      })
      if (prev) this.connect(prev, ring, color)
      prev = ring
    }
  }
  // A faceted petal or lozenge, with a raised central ridge.
  jewel(x, y, z, w, h, angle, color) {
    const s = Math.sin(angle), c = Math.cos(angle)
    const p = [x, y, z + Math.min(w, h) * .45]
    const a = [x + w*c, y - w*s, z], b = [x + h*s, y + h*c, z]
    const d = [x - w*c, y + w*s, z], e = [x - h*s, y - h*c, z]
    this.face(a,b,p,null,color)
    this.face(b,d,p,null,color)
    this.face(d,e,p,null,color,.84)
    this.face(e,a,p,null,color,.84)
  }
  mesh(material) {
    const geo = new THREE.BufferGeometry()
    geo.setIndex(this.indices)
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    geo.computeVertexNormals()
    const group = new THREE.Group()
    const mesh = new THREE.Mesh(geo, material)
    mesh.receiveShadow = true
    group.add(mesh)
    return group
  }
}

function garland(m, x0, y0, x1, y1, z, drop) {
  const n = Math.ceil(Math.hypot(x1-x0, y1-y0, drop * 2) / .085)
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const x = x0 + (x1 - x0) * t, y = y0 + (y1-y0)*t - 4*t*(1-t)*drop
    const r = .055 + m.random() * .015
    const color = i % 9 === 0 ? 0xa23234 : i % 3 === 0 ? 0xff931b : 0xffc537
    m.jewel(x, y, z, r, r * 1.18, 0, color)
    m.jewel(x, y, z+.005, r, r, .8, color)
  }
}

function leaves(m, x, y, z, len) {
  const colors = [0x455436, 0x668447, 0x3c654a, 0x999543]
  let sign = 1
  for (let k = 0; k < len; k++) {
    x += .05 * (m.random() - .5)
    const scale = 1 - .5 * k / len
    const w = (.034 + .033*m.random()) * scale
    m.jewel(x + sign*w, y, z, w, .13 * scale, -.55 * sign, colors[k%4])
    sign *= -1
    y -= .087 * scale
  }
}

function pottery(m, x, z, k) {
  for (let i=0; i<10; i++) {
    const edge = i => [x + (.23*Math.cos(TAU*i/10) - .035)*k, .005, z + .19*Math.sin(TAU*i/10)*k]
    m.face([x,.005,z],edge(i+1),edge(i),null,0x754634)
  }
  const p = [[0,.14],[.04,.17,0x693032],[.16,.27,0xbd5d39],[.31,.285,0xc16b42],
    [.35,.276,0x8f4037],[.37,.27,0xf0ae66],[.40,.255,0x853738],[.5,.15,0xd07b49],
    [.55,.14,0xb26942],[.56,.19,0xe2a567],[.61,.185,0x9b5032],[.62,.147,0xf3b370],
    [.51,.13,0x532b2f],[.5,0,0x34222e]]
  m.lathe(x, .002, z, p.map(([y,r,c]) => [y*k,r*k,c]), 12)
}

// A shadowed recess behind a stone lattice screen, repeated in the piers.
function windowRecess(m,x) {
  const project = (r, z) => arch(r,.067).map(([xx,yy])=>[x+xx*.63,yy*.72-3.19,z])
  const rim = project(.865,.592), recess = project(.742,.566)
  for (let i=1; i<rim.length; i++) {
    m.face(recess[i-1],rim[i-1],rim[i],recess[i],0xbc835e,.76)
    m.face(recess[i],recess[i-1],[x,-2.1,.566],null,0x322331)
  }
  m.face(recess[0],recess.at(-1),[x,-2.1,.566],null,0x322331)
  for (let k=-2;k<=2;k++) {
    for (let j=0;j<9-Math.abs(k);j++) {
      m.jewel(x+k*.168,-3.09+j*.206,.567,.076,.098,0,0x6a4741)
      m.jewel(x+k*.168,-3.09+j*.206,.599,.025,.032,0,0x33262f)
    }
  }
  m.block(x,-3.2,.566,1.23,.128,.21,0x815546,.014)
  m.block(x,-3.31,.547,1.02,.11,.155,0x563b36,.01)
}

// Cloth dipped in madder. Shaded folds and the tiny gold seams are vertex
// colours so the banners share a draw with the stonework.
function banner(m,x,y,h) {
  const w=.81, n=10
  m.block(x,y,.812,w+.066,.064,.231,0xad6537,.013)
  const line=(i,d)=> [
    x+w*(i/n-.5)+.034*d*d, y-d*(h + .026*Math.sin(i*1.4) + .13*Math.sin(i*Math.PI/n)),
    .877+.044*Math.sin(i*1.32+d*.72)
  ]
  for (let i=0; i<n; i++) {
    for (const [a,b,c] of [[0,.055,0xe49f59],[.055,.88,0x9a3041],[.88,.92,0xf99a44],[.92,1,0x821839]]) {
      m.face(line(i,b),line(i+1,b),line(i+1,a),line(i,a),i===0||i===n-1 ? 0xbf6945 : c,.8,1)
    }
    if(i%2===0) {
      const [xx,yy,zz]=line(i,1)
      m.jewel(xx,yy-.068,zz,.027,.081,.06,0xd8914b)
    }
  }
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    m.jewel(x+.137*Math.sin(a),y-.5*h+.137*Math.cos(a),.922,.035,.086,a,0xe89243)
  }
  m.jewel(x,y-.5*h,.926,.062,.082,0,0xffc14b)
}

function pier(m, w) {
  m.block(0, -4.74, 0, w-.48, 8.5, .96, 0x402b31)
  for (let row = 0; row < 14; row++) {
    const count = Math.max(1, Math.round((w-.4) / 1.3)) + row%2
    const dx = (w-.4)/count
    let left = -(w-.4)/2
    for (let i = 0; i < count; i++) {
      const right = i+1===count ? (w-.4)/2 : dx*(i+1-count/2+.31*(m.random()-.5))
      const light = (.75 + m.random() * .25) * Math.max(.25, 1 - row*.092)
      m.block((left+right)/2, -.88-.62*row, 0, right-left-.008, .615, 1.04+m.random()*.04,
        row%4 === 0 ? 0x996654 : 0xad795e, .022, light, row === 0 ? .17 : light)
      left = right
    }
  }
  // Corbelled pilasters down both sides, with a shadowed recessed span between.
  const count = Math.max(1, Math.floor((w-.9)/3))
  for (let i = 0; i <= count; i++) {
    const x = (w-.91)*(i/count-.5)
    m.block(x, -5, 0, .43, 8, 1.26, 0xac7257, .035, .24, .71)
    m.block(x, -5, .633, .24, 7.3, .018, 0x794b41, 0, .18, .76)
    m.block(x, -1.38, 0, .5, .11, 1.32, 0xc08964, .017)
    m.block(x, -1.2, 0, .55, .25, 1.38, 0x98604d, .03, .98,.44)
    m.block(x, -.97, 0, .63, .24, 1.49, 0xb47a5a, .027, 1, .37)
    m.block(x, -.737, 0, .73, .24, 1.56, 0x965746, .03, .9, .31)
    m.jewel(x, -.98, .75, .093,.107,0,0xe1a275)
    if (i && (w-.91)/count > 1.3) {
      const b = (w-.91)/count-.51, mid = x-(w-.91)/count*.5
      const n = Math.floor(b / .25)
      for (let k=0; k<=n; k++) {
        const t = k/n, xx = mid + b * (t-.5), h = .36 + .77 * (2*t-1)**4
        m.block(xx, -.5-h/2, .54, b/n-.01, h, .16, 0xae7355, .017, .76,.24)
      }
      if (b > 1.8 && i%2) windowRecess(m,mid)
    }
  }
}

function ledge(m, w, floating) {
  const trim = floating ? 0x97664f : 0xb37854
  if (!floating) pier(m,w)
  else {
    m.block(0,-.66,0,w-.45,.16,1.08,0x75473a,.035)
    m.block(0,-.772,0,w-.7,.086,.88,0xe19551,.018)
  }
  m.block(0, -.57,0,w-.1,.11,1.45,trim,.018)
  m.block(0, -.39,0,w-.16,.27,1.35,floating ? 0x287068 : 0x76483c,.008,.9,.52)
  const count = Math.max(4, Math.floor((w-.18)/.285))
  for (let i=0; i<count; i++) {
    const x = (w-.18) * ((i+.5)/count-.5)
    m.jewel(x, -.388,.676,.085,.101,0,floating ? 0xf0b052 : 0xb37d59)
    m.jewel(x, -.388,.713,.035,.046,0,0x73422f)
  }
  m.block(0,-.265,0,w-.05,.083,1.5,0xc99467,.012)
  const n = Math.ceil(w/1.07)
  m.block(0,-.16,0,w-.06,.1,1.48,0x72483c)
  for (let i=0; i<n; i++) {
    const left = w * (i/n-.5) + (i ? .005 : 0)
    const right = w * ((i+1)/n-.5) - (i<n-1 ? .005 : 0)
    const x = (left+right)*.5
    const depth = 1.61-.038*m.random()
    m.block(x,-.118,0,right-left,.236,depth,0xeaba88,.027,.64,.87+.22*m.random())
    if(m.random()>.45) {
      const a=x+.6*(m.random()-.5), z=depth*.5
      const r=.04+.18*m.random()
      m.face([a,-.1,z+.002],[a+r*.6,-.026,z+.002],[a-r*.22,-.026,z+.002],null,0xb37854)
      m.face([a,-.1,z+.002],[a+r*.9,-.026,z+.002],[a+r*.6,-.026,z+.002],null,0xe7b889)
    }
  }
  for (let i=0; i<w*2; i++) {
    const x = (w-.3)*(m.random()-.5)
    const z = (m.random()-.5)*1.35
    m.block(x,.011,z,.052+m.random()*.049,.025,.055,m.random()<.5 ? 0xe4731b : 0xffc344)
  }
  if (!floating) {
    if (w>5 && m.random()>.22) banner(m,(w-2.3)*(m.random()-.5),-.16,1.16 + .5*m.random())
    for (let i=0; i<w*.33; i++) {
      const x = (m.random()-.5)*(w-.48)
      for (let k=0; k<3; k++) leaves(m,x+.1*k,-.196,.804+.008*k,3 + Math.floor(m.random()*15))
    }
    if (w>3) {
      const side = m.random()>.5?1:-1
      pottery(m,side*(w*.5-.48),-.47,.82 + m.random()*.49)
      if (w>5) pottery(m,side*(w*.5-.91),-.53,.52)
    }
  } else {
    garland(m,-w/2+.17,-.4,w/2-.17,-.4,.74,.37)
  }
}

// The radial undulations are deliberately broken at the cusps. The four
// outer rings have a shallower cusp so the carving swells at each joint.
function arch(r, cusp) {
  const left = [[-r,0],[-r,1.84]]
  for (let i=1; i<=32; i++) {
    const t = i/32, a = Math.PI*.5*t
    const rad = r + cusp*Math.abs(Math.sin(Math.PI*4*t))
    left.push([-Math.cos(a)*rad,1.84+Math.sin(a)*rad+.29*t**4])
  }
  return [...left,...left.slice(0,-1).reverse().map(([x,y])=>[-x,y])]
}

function passage() {
  const t = texture(512, (g,s) => {
    const glow = g.createRadialGradient(s/2,s*.46,0,s/2,s*.46,s*.61)
    glow.addColorStop(0, '#ffffec')
    glow.addColorStop(.52, '#ffdb85')
    glow.addColorStop(.83, '#ff8d44')
    glow.addColorStop(1, '#934823')
    g.fillStyle = glow
    g.fillRect(0,0,s,s)
    // Backlit carved jali in the light behind the door.
    g.lineWidth = 3
    g.strokeStyle = '#fffed986'
    for (let j=0;j<13;j++) {
      for (let i=0;i<7;i++) {
        g.beginPath()
        for (let k=0;k<=16;k++) {
          const r = k%2?15:25
          g.lineTo(86*i+1.66*r*Math.cos(k*TAU/16),52*j+r*Math.sin(k*TAU/16))
        }
        g.stroke()
      }
    }
    const floor = g.createLinearGradient(0,s*.73,0,s)
    floor.addColorStop(0,'#fffce200')
    floor.addColorStop(1,'#fffbd3f5')
    g.fillStyle = floor
    g.fillRect(0,0,s,s)
  })
  return new THREE.MeshBasicMaterial({map:t, toneMapped:false})
}

function portal(m, material, opening) {
  let prev
  for (const [radius, cusp, depth, tint] of [
    [.72,.098,-.16], [.72,.098,.12,0xc77937],[.75,.1,.16,0xffc872],
    [.78,.085,.155,0xffdb84],[.81,.08,.105,0xab583b],[.83,.078,.14,0xbd7352],
    [.92,.065,.14,0xeeae68],[.95,.055,.175,0xffde92],[.98,.05,.175,0xcc874f],
    [1.02,.04,.125,0x9a573d],[1.055,.04,.12,0xd0915d],[1.055,.04,-.21,0x975238],
  ]) {
    const next = arch(radius,cusp).map(([x,y])=>[x,y,depth])
    if (prev) {
      for (let i=1; i<next.length; i++) {
        m.face(prev[i-1],prev[i],next[i],next[i-1],tint)
      }
    }
    prev = next
  }
  for (const side of [-1,1]) {
    const x = .899*side
    m.lathe(x,0,.171,[[0,.125],[.18,.125,0xb57447],[.23,.08,0xfabd70],
      [.29,.099,0xcc8650],[.34,.084,0xb57447],[1.5,.076,0xefa766],
      [1.55,.115,0xffb45f],[1.58,.105,0xbf6d42],[1.7,.12,0xf0b167],
      [1.81,.161,0xe6a65b],[1.84,.161,0x97613c],[1.855,0,0xe6a86a]],8)
    m.block(x,.144,0,.45,.277,.64,0xc78a5c,.025)
    m.block(x,.29,0,.4,.073,.6,0xf0b16d,.015)
    m.block(x,1.82,0,.44,.146,.63,0xc58451,.023)
    m.block(x,1.92,0,.48,.078,.68,0xf0b16d,.012)
    m.jewel(x,1.82,.32,.08,.06,0,0xfdb848)
    garland(m,.14*side,3.06,.92*side,1.94,.35,.18)
    garland(m,1.064*side,1.91,1.073*side,1.12,.362,0)
    leaves(m,side*1.07,1.1,.36,5)
    for (let i=0; i<8; i++) {
      const a = i*TAU/8
      m.jewel(x+.108*Math.sin(a),1.94+.108*Math.cos(a),.372,.044,.089,a,0xc03935)
    }
    m.jewel(x,1.94,.403,.087,.087,.7,0xffae2b)
  }
  m.jewel(0,3.05,.2,.18,.21,0,0xffb941)
  m.jewel(0,3.05,.287,.096,.135,0,0x9d3439)
  m.jewel(0,3.05,.332,.043,.067,0,0xffcc62)
  m.block(0,.035,0,2.28,.07,.76,0xffc772,.014)
  const g = m.mesh(material)
  const shape = new THREE.Shape(arch(.728,.098).map(([x,y]) => new THREE.Vector2(x,y)))
  const geo = new THREE.ShapeGeometry(shape)
  const uv = geo.attributes.uv
  for (let i=0;i<uv.count;i++) uv.setXY(i, .5 + uv.getX(i)/1.66, uv.getY(i)/2.88)
  const portal = new THREE.Mesh(geo,opening)
  portal.position.z = -.156
  g.add(portal)
  return g
}

export function createStoneKit() {
  const map = sandstone()
  const material = new THREE.MeshLambertMaterial({map,vertexColors:true})
  const opening = passage()
  return {
    platform(width,kind,seed=0) {
      const m = new Mason(seed)
      ledge(m,width,kind === 'floating')
      return m.mesh(material)
    },
    door() { return portal(new Mason(8), material, opening) },
    dispose() {
      map.dispose()
      material.dispose()
      opening.map.dispose()
      opening.dispose()
    },
  }
}
