import * as THREE from 'three'

const shelf = [7.1, 1.5, 4, 7.2]
const lotusX = 17.5
const rimHeight = .3
const potOffset = .48
const shelfCenter = view => shelf[0] + shelf[3] * view

export const paradoxRoom = {
  name: 'The Lotus Press',
  art: 'palace',
  door: 21.6,
  exitY: 0,
  start: 0,
  slabs: [[0, 0, 8], shelf, [20.2, 0, 7.2]],
  enemies: [],
  hint: 'Knock the pink pot into the brass lotus. Ride the shelf before striking.'
}

function freshPot(view) {
  return {
    x: shelfCenter(view) + potOffset, y: shelf[1], vx: 0, vy: 0,
    view, phase: 'rest', solved: false, spin: 0, timer: 0
  }
}

function miss(g, pot) {
  pot.phase = 'returning'
  pot.timer = .65
  pot.vx = pot.vy = 0
  g.tip = 'The pot returns to its shelf. Look where the lotus sits when you turn.'
  g.tipTime = 3.8
}

export function tickParadox(g, dt) {
  const pot = g.puzzle ??= freshPot(g.view)
  if (pot.solved) return
  if (pot.phase === 'returning') {
    pot.timer -= dt
    if (pot.timer <= 0) Object.assign(pot, freshPot(g.view))
    return
  }
  if (pot.phase === 'rest' || pot.phase === 'rolling') {
    pot.x += shelf[3] * (g.view - pot.view)
  }
  pot.view = g.view

  const p = g.p
  const dx = (pot.x - p.x) * p.face
  if (pot.phase === 'rest' && p.attack > .055 && !g.hits.has(pot) &&
      dx > -.48 && dx < 2.22 && Math.abs(p.y + .85 - pot.y - .48) < 1.2) {
    g.hits.add(pot)
    pot.phase = 'rolling'
    pot.vx = 3.85 * p.face
    g.events.push({type: 'hit', x: pot.x, y: pot.y + .5})
  }
  if (pot.phase === 'rest') return
  pot.x += pot.vx * dt
  pot.spin -= pot.vx * dt / .52
  if (pot.phase === 'rolling') {
    if (Math.abs(pot.x - shelfCenter(g.view)) <= shelf[2] / 2) return
    pot.phase = 'falling'
  }
  const previousY = pot.y
  pot.vy -= 23 * dt
  pot.y += pot.vy * dt
  if (previousY >= rimHeight && pot.y <= rimHeight && Math.abs(pot.x - lotusX) <= .77) {
    Object.assign(pot, {x: lotusX, y: .17, vx: 0, vy: 0, spin: -.14, solved: true, phase: 'caught'})
    g.events.push({type: 'bell', x: lotusX, y: rimHeight})
    g.events.push({type: 'open', x: g.r.door, y: g.r.exitY + 1})
    g.tip = 'The lotus sinks under the pot. The arch is open.'
    g.tipTime = 3
    return
  }
  const landed = pot.y <= 0 && g.r.slabs.some(s => !s[3] && Math.abs(pot.x - s[0]) <= s[2] / 2)
  if (landed) pot.y = 0
  if (landed || pot.y < -3) miss(g, pot)
}

// Faceted painted earthenware, chased brass and the carved lotus share a
// vertex-coloured material. Each independently animated piece is one mesh.
const turn = 2 * Math.PI
const radial = (r, y, a) => [r * Math.sin(a), y, r * Math.cos(a)]
function sculpture(material, sculpt) {
  const positions = [], colors = []
  const shade = new THREE.Color()
  function tri(a, b, c, colour, light = 1) {
    positions.push(...a, ...b, ...c)
    shade.set(colour).multiplyScalar(light)
    for (let i = 0; i < 3; i++) colors.push(shade.r, shade.g, shade.b)
  }
  // A band takes its colour from the destination ring.
  function wheel(profile, sides) {
    for (let row = 1; row < profile.length; row++) {
      const [y0, r0] = profile[row - 1]
      const [y1, r1, colour] = profile[row]
      for (let i = 0; i < sides; i++) {
        const a = turn * i / sides, b = turn * (i + 1) / sides
        const p = radial(r0, y0, a), q = radial(r0, y0, b)
        const r = radial(r1, y1, b), s = radial(r1, y1, a)
        const grain = .94 + .05 * Math.cos(7 * a + row)
        if (r0) tri(p, q, r, colour, grain)
        if (r1) tri(p, r, s, colour, grain)
      }
    }
  }
  sculpt(wheel, tri)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

function vessel(wheel, tri) {
  wheel([
    [0,.18], [.055,.24,0x82402e], [.085,.25,0xf4b452],
    [.11,.22,0x993934], [.2,.33,0xab3b43], [.34,.41,0xe54463],
    [.39,.422,0xffb557], [.425,.42,0x743c49], [.48,.416,0xe52d61],
    [.55,.395,0xe34868], [.64,.33,0xe67c76], [.695,.25,0xba374a],
    [.71,.25,0xf5bd61], [.75,.245,0x91373c], [.77,.305,0xd08e3c],
    [.82,.312,0xffcb73], [.83,.265,0xffe4aa], [.80,.258,0x7e293e],
    [.81,0,0xf63578]
  ], 24)
  // Powder heaped above the turned lip. Unequal facets catch the light
  // differently from the glazed clay below.
  const top = [.04, 1.025, -.017]
  for (let i = 0; i < 12; i++) {
    const a = turn*i/12, b = turn*(i+1)/12
    const mid = t => radial(.155 + .02*Math.sin(3*t), .92+.023*Math.cos(5*t), t)
    const p = radial(.266,.833,a), q = radial(.266,.833,b)
    tri(p, q, mid(b), 0xff3b82, .88 + .12*Math.cos(a))
    tri(p, mid(b), mid(a), 0xfd3e7c)
    tri(mid(a), mid(b), top, 0xff699c, .91 + .09*Math.cos(2*a))
  }
  // Almond-shaped gold and celadon slipwork around the widest band.
  for (let i = 0; i < 12; i++) {
    const a = turn*i/12
    const left = radial(.422, .511, a-.126), right = radial(.422, .511, a+.126)
    const crown = radial(.36, .614, a), root = radial(.423, .442, a)
    const ridge = radial(.437, .523, a)
    tri(left,root,ridge,0xffd584)
    tri(root,right,ridge,0xffac54)
    tri(right,crown,ridge,0xffe0a0)
    tri(crown,left,ridge,0xd7a264)
    tri(radial(.438,.498,a-.033),radial(.438,.498,a+.033),radial(.424,.549,a),0x167a75)
  }
}

function press(wheel, tri) {
  wheel([
    [0,.6], [.04,.7,0x78493d], [.094,.71,0xcd9a66], [.12,.64,0xf3c893],
    [.135,.55,0x9e6043], [.19,.56,0x735146], [.21,.65,0xda9953],
    [.255,.69,0xffc56d], [.265,.59,0xe6a259], [.16,.48,0x805142],
    [.155,0,0x97585c]
  ], 24)
  for (let i = 0; i < 12; i++) {
    const a = turn * i / 12
    const root = radial(.56,.154,a), left = radial(.66,.22,a-.205)
    const right = radial(.66,.22,a+.205), crest = radial(.68,.298,a)
    const tip = radial(.855, i % 2 ? .36 : .414, a)
    tri(root,right,crest,0xa47638)
    tri(right,tip,crest,0xffd779)
    tri(tip,left,crest,0xffefaa)
    tri(left,root,crest,0xcf984c)
    tri(root,left,tip,0x9a683d)
    tri(root,tip,right,0xc38546)
  }
}

export function createParadoxView() {
  const root = new THREE.Group()
  root.position.z = .05
  const material = new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide})
  const vase = sculpture(material, vessel)
  // Rotate about the belly to give the small vessel a round rolling silhouette.
  vase.position.y = -.43
  const pivot = new THREE.Group()
  pivot.add(vase)
  const lotus = sculpture(material, press)
  lotus.position.set(lotusX, 0, 0)
  lotus.scale.z = .79
  root.add(pivot, lotus)
  function update(g) {
    const pot = g.puzzle
    const carried = !pot || pot.phase === 'rest' || pot.phase === 'rolling'
    const x = pot ? pot.x + (carried ? (g.view-pot.view)*shelf[3] : 0) : shelfCenter(g.view)+potOffset
    const scale = pot?.phase === 'returning' ? Math.min(1, Math.max(0, pot.timer/.35)) : 1
    pivot.scale.setScalar(scale)
    pivot.position.set(x, (pot?.y ?? shelf[1]) + .43*scale, .035)
    pivot.rotation.z = pot?.spin ?? 0
    lotus.position.y = pot?.solved ? -.085 : 0
  }
  update({view: 0})
  return {root, update}
}
