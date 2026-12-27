import * as T from 'three'

// All moving stones travel in the near plane. They and the marigold ledges
// have no checkpoint: the last permanent bank is always safe on a return.
const lift = (x, low, width, high, period = 4.6) => ({
  slab: [x, low, width, 0, false, true], axis: 1, end: high, period
})
const ferry = (x, y, end, bell) => ({
  slab: [x, y, 4, 0, true, true], axis: 0, end, period: 5.2, bell
})
const flowers = (x, y, width, life = 1.2, shift = 0) => ({
  slab: [x, y, width, shift, false, true], life
})

function before(g, dt) {
  const {p} = g
  g.stepStartY = p.y
  for (const m of g.steps) {
    const s = g.r.slabs[m.i]
    const riding = p.ground && p.on === m.i
    if (m.life) {
      if (s[4]) {
        m.time -= dt
        if (m.time <= 0) {
          m.time = 0
          s[4] = false
        }
      } else if (riding || m.time) {
        m.time += dt
        if (m.time >= m.life) {
          s[4] = true
          m.time = 1.65
          g.events.push({type: 'burst', x: s[0] + s[3] * g.view, y: s[1]})
        }
      }
      continue
    }
    // The bell summons a ferry to the near bank. It waits for the first
    // passenger, then shuttles continuously so a missed jump is recoverable.
    if (s[4] || (m.bell !== undefined && !riding && !m.time)) continue
    m.time += dt
    const a = m.axis
    const t = .5 - .5 * Math.cos(m.time * 2 * Math.PI / m.period)
    const position = m.slab[a] + (m.end - m.slab[a]) * t
    if (riding) {
      if (a === 0) p.x += position - s[a]
      else p.y += position - s[a]
    }
    m.previous = s[a]
    s[a] = position
  }
}

// The global one-way collision test uses the new top for both ends of
// the frame. Catch a descending foot crossed by a rising lift between ticks.
function catchLift(g) {
  const {p} = g
  if (p.ground || p.vy > 0) return
  for (const m of g.steps) {
    const s = g.r.slabs[m.i]
    if (m.axis !== 1 || m.previous >= s[1] || g.stepStartY < m.previous ||
        p.y > s[1] || Math.abs(p.x - s[0]) > s[2] / 2 + .1) continue
    Object.assign(p, {ground: true, on: m.i, y: s[1], vy: 0, coyote: .105})
    if (!p.dash) p.airDash = true
    g.events.push({type: 'land', x: p.x, y: p.y})
    return
  }
}

function summon(g) {
  for (const m of g.steps) {
    const s = g.r.slabs[m.i]
    if (m.bell === undefined || !s[4] || !g.bells[m.bell]) continue
    s[4] = false
    g.events.push({type: 'turn', x: s[0], y: s[1]})
    g.tip = 'The bell calls a ferry. Ride it to the far bank.'
    g.tipTime = 3
  }
}

function crossing({slabs, tick, ...room}) {
  const mechanisms = []
  const stones = slabs.map((entry, i) => {
    if (!entry.slab) return entry
    mechanisms.push({...entry, i})
    return entry.slab
  })
  return {
    start: 0, enemies: [], ...room, slabs: stones,
    init(g) { g.steps = mechanisms.map(m => ({...m, time: 0})) },
    before, createView,
    tick(g, dt) { catchLift(g); tick?.(g, dt) }
  }
}

export const stepRooms = [
  crossing({
    name: 'The Water Stairs', art: 'well', door: 100.5, exitY: 2.8,
    hint: 'Ride the rising stones. Strike each bell to call a ferry.',
    bells: [[14, 5.5], [66, 6.25]], tick: summon,
    slabs: [
      [-1, 0, 10], lift(7.8, .3, 4, 2), [14, 2.85, 5.4],
      ferry(19.8, 2, 26.6, 0), [33, .5, 5],
      [39.7, 1.75, 3.6, 7.6], [53, .5, 5],
      lift(59.7, .45, 3.7, 3.25), [66, 3.6, 5.5],
      ferry(72, 2.4, 79, 1), [85, .7, 4.8],
      lift(91.8, .65, 3.6, 2.6, 4), [99.4, 2.8, 6.6]
    ],
    help(g) {
      const x = g.p.x
      if (x < 10 || (x > 50 && x < 63) || x > 82)
        return 'Jump onto a low lift. Wait until it rises, then jump from its edge.'
      if (x > 29 && x < 50)
        return 'Bring the handprint close. Jump onto it and Turn to cross the well.'
      if (!g.bells[x < 29 ? 0 : 1]) return 'Jump under the bell and Strike to summon a ferry.'
      return 'Board the ferry. Jump when its golden rail ends.'
    }
  }),
  crossing({
    name: 'The Marigold Run', art: 'inner', door: 111, exitY: .75,
    hint: 'When the flowers fall, the ledge follows. Keep jumping.',
    enemies: [[111.6, .75]],
    slabs: [
      [-1, 0, 10], flowers(7.3, .75, 3.8, 1.65), [13.4, .3, 5],
      flowers(19.4, 1.3, 3.2), flowers(24.6, 2.45, 3.2),
      flowers(30, 1.9, 3), [36, 1, 5],
      [42, 2.4, 3.5, 7.2], [55, 1, 5],
      flowers(61.2, 1.9, 3.3), flowers(66.4, 3, 3.1),
      flowers(71.8, 3.9, 3.1), flowers(77.4, 2.2, 3.2), [84, .75, 5.6],
      // A painted ledge with a short-lived garland. Turning suspends its clock.
      flowers(90.5, 1.8, 4, 1.65, 7.2), flowers(103.6, 2, 3.4),
      [109.8, .75, 8]
    ],
    help(g) {
      const x = g.p.x
      if (x > 105) return 'Strike the kite twice to free the arch.'
      if ((x > 33 && x < 52) || (x > 81 && x < 101))
        return 'Turn to bring the handprint close. Land on it, then Turn again before jumping.'
      return 'Hold Jump for height. Leap again before the last flower drops. Lost ledges grow back.'
    }
  }),
  crossing({
    name: 'The Sky Procession', art: 'palace', door: 133, exitY: .6,
    hint: 'The lifts trade places. Jump as they draw level.',
    enemies: [[133.35, .6]],
    slabs: [
      [-1, 0, 10], lift(7.5, .3, 3.7, 2.15), lift(13.3, 3.35, 3.7, .3),
      [19.8, 3.8, 5],
      flowers(26.05, 2.9, 3.25, 1), flowers(31.7, 1.9, 3.15, 1), [37.9, .6, 5],
      [44, 1.85, 3.7, 7.85], [57.6, .7, 4.9],
      lift(64.4, .5, 3.6, 3.3), flowers(70.3, 3.5, 3.3), [76.8, 2.55, 5.2],
      // A longer reach than a running jump even with coyote time.
      [87.9, 3.1, 4.3], flowers(94.3, 2.1, 3.2, 1), flowers(99.9, 1, 3, 1), [106, .6, 5],
      lift(112.3, .35, 3.8, 3.25, 4), lift(118.3, 3.25, 3.8, .35, 4),
      flowers(124.2, 2.95, 3.4, 1), [131.5, .6, 8.4]
    ],
    tick(g) {
      if (g.p.on === 11 && !g.stepsDashTip) {
        g.stepsDashTip = true
        g.tip = 'Jump from the edge, then Dash at the top of your leap.'
        g.tipTime = 5
      }
    },
    help(g) {
      const x = g.p.x
      if (x < 17 || (x > 103 && x < 121))
        return 'Leap to the second lift while it is low. Ride it up before jumping again.'
      if (x > 35 && x < 55)
        return 'Land on the painted hand and Turn to ride it across.'
      if (x > 54 && x < 69)
        return 'Catch the lift near the bottom. Wait for it to rise to the flowers.'
      if (x > 74 && x < 85)
        return 'Hold Jump from the edge. Dash forward at the top of the arc.'
      if (x > 127) return 'Strike the kite twice, then enter the arch.'
      return 'Cross the flowers before they fall. Aim for the next stone pier.'
    }
  })
]

// A five-flower fuse, facing out from the lip. The blossoms drop one by one
// while the stone is crumbling, leaving the projected walking edge unobscured.
function marigold() {
  const positions = [], colors = []
  for (const [radius, tint] of [[.228, 0x8b2113], [.19, 0xff9e15], [.112, 0xffdf43], [.052, 0xdb5610]]) {
    const c = new T.Color(tint)
    for (let k = 0; k < 24; k++) {
      positions.push(0, 0, -radius * .12)
      for (const n of [k, k+1]) {
        const a = n * Math.PI / 12
        const r = n % 3 === 0 ? radius * .73 : radius
        positions.push(r * Math.cos(a), r * Math.sin(a), -radius * .12)
      }
      for (let i = 0; i < 3; i++) colors.push(c.r, c.g, c.b)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return geometry
}

function createView(g, meshes) {
  const root = new T.Group()
  const blossom = marigold()
  const petals = new T.MeshBasicMaterial({vertexColors: true})
  const brass = new T.LineDashedMaterial({color: 0xffd687, dashSize: .12, gapSize: .1})
  const transform = new T.Object3D()
  const details = g.steps.map(m => {
    const [x, y] = m.slab
    if (m.life) {
      const garland = new T.InstancedMesh(blossom, petals, 5)
      garland.frustumCulled = false
      meshes[m.i].add(garland)
      return garland
    }
    const a = new T.Vector3(x, y - .36, -.15)
    const b = a.clone().setComponent(m.axis, m.end - (m.axis ? .36 : 0))
    const rail = new T.Line(new T.BufferGeometry().setFromPoints([a, b]), brass)
    rail.computeLineDistances()
    root.add(rail)
    return rail
  })
  function update(g) {
    g.steps.forEach((m, j) => {
      const s = g.r.slabs[m.i]
      meshes[m.i].visible = details[j].visible = !s[4]
      if (!m.life || s[4]) return
      for (let k = 0; k < 5; k++) {
        const t = Math.max(0, m.time / m.life * 5 - k)
        const u = (k - 2) / 2
        const x = s[3] ? Math.sign(u) * (.45 + Math.abs(u) * .96) : u * (s[2] / 2 - .28)
        transform.position.set(x, (s[3] && !u ? -.83 : -.2) - t*t, .89)
        transform.rotation.z = t * 2
        transform.scale.setScalar(Math.max(0, 1 - t))
        transform.updateMatrix()
        details[j].setMatrixAt(k, transform.matrix)
      }
      details[j].instanceMatrix.needsUpdate = true
    })
  }
  update(g)
  return {root, update}
}
