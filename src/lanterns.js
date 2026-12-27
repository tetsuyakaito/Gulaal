import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A lamp is attached to a slab, with a horizontal offset. Its bit, and its
// position in the little HUD thread, always count from the left.
const height = 1.68
function xOf(g, i) {
  const [slab, offset] = g.r.lamps[i]
  const [x,,, shift = 0] = g.r.slabs[slab]
  return x + offset + shift * g.view
}
const yOf = (g, i) => g.r.slabs[g.r.lamps[i][0]][1] + height

// Each 1 is a garland between adjacent lanterns. Light only travels one
// knot in either direction. Render, hints and strikes all use these edges.
function flip(links, i) {
  let mask = 1 << i
  if (links[i - 1] === '1') mask |= 1 << (i - 1)
  if (links[i] === '1') mask |= 1 << (i + 1)
  return mask
}

// Strikes undo themselves, so walking backwards from the goal gives exact
// remaining strikes even after arbitrary detours. Only 16 or 64 states.
function distances(r) {
  const moves = r.links.flatMap(links => r.lamps.map((_, i) => flip(links, i)))
  const queue = [r.goal]
  const distance = new Map([[r.goal, 0]])
  for (const mask of queue) {
    for (const move of moves) {
      if (distance.has(mask ^ move)) continue
      distance.set(mask ^ move, distance.get(mask) + 1)
      queue.push(mask ^ move)
    }
  }
  return distance
}

function help(g) {
  const {r, lanterns: s} = g
  if (r.solved(g)) return r.weave ? 'Descend the right stair to the arch.' : 'Ride the painted stone across the gap.'
  if (s.hints++ === 0) return 'A strike reverses one lantern and its direct neighbours. Strike again to undo.'
  if (s.hints === 2) return r.weave
    ? 'Turn on the high ledge. Notice which two lanterns are left on their own.'
    : 'A lit lantern may need to go dark first. Try working from one end.'
  const remaining = r.distance.get(s.mask)
  const view = Math.round(g.target)
  for (const side of [view, 1 - view]) {
    const i = r.lamps.findIndex((_, j) => r.distance.get(s.mask ^ flip(r.links[side], j)) === remaining - 1)
    if (i < 0) continue
    const where = r.weave ? 'With the high ledge on the ' + (side ? 'right' : 'left') + ', strike ' : 'Strike '
    return where + 'lantern ' + (i + 1) + ' from the left.'
  }
}

function tick(g, dt) {
  const {r, lanterns: s, p} = g
  for (let i = 0; i < s.pulses.length; i++) s.pulses[i] = Math.max(0, s.pulses[i] - dt)
  if (r.solved(g) || p.attack <= .055 || g.hits.has(s)) return
  const i = r.lamps.findIndex((_, j) => {
    const dx = xOf(g, j) - p.x, dy = yOf(g, j) - p.y - .8
    return p.dive ? Math.abs(dx) < 1.15 && dy < .35 && dy > -2.4
      : Math.abs(dy) < 1.36 && dx * p.face > -.65 && Math.abs(dx) < 2.22
  })
  if (i < 0) return
  g.hits.add(s)
  const changed = flip(r.links[g.view], i)
  s.mask ^= changed
  for (let j = 0; j < s.pulses.length; j++) {
    if (changed & 1 << j) s.pulses[j] = .42
  }
  g.events.push({type: 'bell', x: xOf(g, i), y: yOf(g, i)})
  if (r.solved(g)) {
    g.events.push({type: 'open', x: r.door, y: r.exitY + 1})
    g.tip = r.weave ? 'Six little suns. The arch is open.' : 'Every lantern burns. Ride the painted stone across.'
    g.tipTime = 3.4
  }
}

function room(config) {
  const r = {
    ...config, exitY: 0, start: 0, enemies: [],
    goal: (1 << config.lamps.length) - 1,
    init(g) {
      g.lanterns = {mask: r.initial, pulses: r.lamps.map(() => 0), hints: 0}
    },
    solved: g => g.lanterns.mask === r.goal,
    objective(g) {
      const links = r.links[Math.round(g.view)]
      return 'Light all   ' + r.lamps.map((_, i) =>
        (g.lanterns.mask & 1 << i ? '●' : '◇') + (links[i] === '1' ? '–' : ' ')
      ).join('').trim()
    },
    tick, help, createView
  }
  r.distance = distances(r)
  return r
}

export const lanternRooms = [
  room({
    name: 'The Marigold Thread', art: 'well', door: 34,
    slabs: [[6,0,22], [21,1.4,4,5.2], [33,0,9]],
    lamps: [[0,-4.7], [0,-.2], [0,4.3], [0,8.8]],
    initial: 0b0101, links: ['111', '111'],
    hint: 'Light every lantern. Strike one to switch it and its linked neighbours.'
  }),
  room({
    name: 'The Weaver’s Stair', art: 'inner', door: 34,
    slabs: [[0,0,8], [6.5,1.4,4], [13.55,2.8,8.7,5.2], [25.8,1.4,4], [32,0,8]],
    lamps: [[0,1.8], [1,0], [2,-2.35], [2,2.35], [3,0], [4,-1.5]],
    initial: 0b010010, links: ['11101', '10111'], weave: true,
    hint: 'Light all six. Turn to change which neighbours share a thread.'
  })
]

// Combine the small metal fittings, cut paper and flowers into batches.
// Their carved highlights are baked into vertex colours, leaving the silk
// and its glowing core free to change colour independently.
function batch(build) {
  const pieces = []
  function add(geometry, color, x = 0, y = 0, z = 0) {
    const geom = geometry.index ? geometry.toNonIndexed() : geometry
    geom.translate(x, y, z)
    const {normal} = geom.attributes
    const base = new T.Color(color)
    const colors = new Float32Array(normal.count * 3)
    for (let i = 0; i < normal.count; i++) {
      const shade = .81 + normal.getY(i) * .18 - normal.getX(i) * .18 + normal.getZ(i) * .12
      colors.set([base.r * shade, base.g * shade, base.b * shade], i * 3)
    }
    geom.deleteAttribute('uv')
    geom.setAttribute('color', new T.BufferAttribute(colors, 3))
    pieces.push(geom)
  }
  build(add)
  return new T.Mesh(mergeGeometries(pieces), new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide}))
}

const brass = 0xffbd50, rose = 0xe6325d, ivory = 0xffecb0
const bead = r => new T.IcosahedronGeometry(r, 0)
function frame(add) {
  // Beaten brass eaves, finials and a silk skirt of staggered pennants.
  for (const sign of [-1, 1]) {
    for (const [y, radius, depth, color] of [
      [.415,.33,.13,0x832440], [.48,.39,.064,brass], [.53,.26,.06,0xad4337],
      [.575,.22,.046,ivory], [.63,.085,.095,brass]
    ]) add(new T.CylinderGeometry(radius, radius, depth, 10), color, 0, y * sign)
  }
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5
    const x = Math.sin(a), z = Math.cos(a)
    const length = i % 2 ? .28 : .45
    add(new T.ConeGeometry(.072, length, 4).rotateX(Math.PI), i % 2 ? brass : rose, .255*x, -.55-length/2, .255*z)
    add(bead(.052), ivory, .257*x, -.57, .257*z)
    for (const sign of [-1, 1]) {
      const rib = new T.CylinderGeometry(.016,.016,.49,4).rotateX(-sign * .57).rotateY(a)
      add(rib, brass, .444*x, sign*.20, .444*z)
    }
    add(bead(.043), rose, x*.575, 0, z*.575)
  }
  add(new T.TorusGeometry(.125,.029,6,16), brass, 0,.75)
  add(new T.CylinderGeometry(.018,.021,11,5), 0x942847, 0,6.36)
  for (let i=0; i<5; i++) add(bead(i===2?.095:.06), i%2 ? brass : rose, 0, .93 + .117*i)
}

function flowers(add, slope) {
  for (let i = 0; i <= 36; i++) {
    const t = i / 36
    const x = 4.7*t, y = slope*t - 1.4*t*(1-t)
    const knot = i % 9 === 0
    add(bead(knot ? .138 : .093), knot ? rose : i%2 ? 0xff8e24 : brass, x,y)
    add(bead(.041), ivory, x-.022,y+.022,.085)
    if (knot && i && i < 36) {
      add(bead(.066), brass, x,y-.16)
      add(new T.OctahedronGeometry(.08).scale(1,1.65,1), rose, x,y-.3)
    }
  }
}

// A tiny procedural falloff texture keeps the paper glow soft against stone.
function glowMap() {
  const data = new Uint8Array(64 * 64 * 4)
  for (let i = 0; i < 4096; i++) {
    const r = Math.hypot(i%64-31.5, Math.floor(i/64)-31.5) / 32
    data.set([255,255,255,255*Math.max(0,1-r)**2], 4*i)
  }
  const map = new T.DataTexture(data,64,64)
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

function createView(g) {
  const root = new T.Group()
  const fittings = batch(frame)
  const silk = new T.LatheGeometry([[0,-.48],[.32,-.415],[.576,0],[.32,.415],[0,.48]]
    .map(([x,y])=>new T.Vector2(x,y)),10)
  const map = glowMap()
  const lights = g.r.lamps.map(() => {
    const lamp = new T.Group()
    const shade = new T.Mesh(silk, new T.MeshLambertMaterial({flatShading:true}))
    const halo = new T.Sprite(new T.SpriteMaterial({map, color:0xff9624, blending:T.AdditiveBlending, depthWrite:false}))
    halo.position.z=-.65
    halo.scale.setScalar(3.7)
    // Hollow diamond on blue silk or a solid sun on amber, also readable
    // in monochrome. Face the player as the camera turns.
    const gem = new T.Mesh(new T.RingGeometry(.144,.21,4), new T.MeshBasicMaterial({color:ivory}))
    gem.position.z=.6
    const sun = new T.Mesh(new T.CircleGeometry(.174,16),new T.MeshBasicMaterial({color:0xfffdeb}))
    sun.position.z=.68
    lamp.add(fittings.clone(), shade, halo, gem, sun)
    root.add(lamp)
    return {lamp, shade, halo, gem, sun}
  })
  const garlands = g.r.lamps.slice(1).map((_, i) => {
    const garland = batch(add => flowers(add, yOf(g,i+1)-yOf(g,i)))
    garland.material.transparent = true
    root.add(garland)
    return garland
  })
  function update(g) {
    const {pulses, mask} = g.lanterns
    for (const [i, {lamp, shade, halo, gem, sun}] of lights.entries()) {
      const lit = !!(mask & 1 << i)
      const t = pulses[i] / .42
      const pulse = t * Math.sin((1-t) * Math.PI * 2)
      lamp.position.set(xOf(g,i), yOf(g,i), -.1)
      lamp.rotation.y = Math.atan(.58 * g.view)
      lamp.scale.setScalar(1 + .18 * pulse)
      shade.material.color.setHex(lit ? 0xff8214 : 0x21204a)
      shade.material.emissive.setHex(lit ? 0xe67c09 : 0x090f2b)
      halo.material.opacity = lit ? .85 + .13*Math.sin(g.time*3+i) : t*.6
      halo.visible = lit || t > 0
      sun.visible = lit
      gem.visible = !lit
    }
    for (const [i, thread] of garlands.entries()) {
      const reach = xOf(g,i+1) - xOf(g,i)
      thread.position.set(xOf(g,i), yOf(g,i)+.8, -.1)
      thread.scale.x = reach / 4.7
      // Lose the old thread before the new one appears across the gap.
      const [left, right] = g.r.links
      const tension = (left[i] === '1' ? 1-g.view : 0) + (right[i] === '1' ? g.view : 0)
      thread.material.opacity = Math.max(0, 3*tension - 2)
      thread.visible = thread.material.opacity > .01
    }
  }
  update(g)
  return {root, update}
}
