import * as T from 'three'

// Drums are one-way ledges in the same collision pass as the stonework.
// Only stone banks save progress, so respawning never triggers a bounce.
const drum = (x, y, w, travel = 0) => ({stone: [x, y, w, 0, false, true], travel})
const perch = (x, y) => ({stone: [x, y, 3.8, 0, false, true], feather: true})
const spring = 18

function parade({slabs, ...room}) {
  const drums = []
  let perchIndex
  const stones = slabs.map((s, i) => {
    if (!s.stone) return s
    if (s.feather) perchIndex = i
    else drums.push({i, rest: s.stone[0], travel: s.travel})
    return s.stone
  })
  return {
    ...room, slabs: stones, perchIndex, start: 0, enemies: [],
    init(g) {
      g.parade = {
        drums: drums.map(d => ({...d, pulse: 0})),
        clock: 0, feather: false, spent: false, tips: new Set()
      }
    },
    before(g, dt) {
      const s = g.parade
      s.clock += dt
      for (const d of s.drums) {
        d.pulse = Math.max(0, d.pulse - dt)
        if (d.travel) g.r.slabs[d.i][0] = d.rest + Math.sin(s.clock * 1.65) * d.travel
      }
    },
    tick, help, createView
  }
}

export const garlandRooms = [
  parade({
    name: 'The Festival Drums', art: 'sun', door: 186, exitY: .5,
    hint: 'Land on a drum to bounce. Hold Jump through the bounce to fly higher.',
    fork: 7, wide: [],
    slabs: [
      [-1, 0, 10], drum(7.8, .3, 4), [14.6, 3.8, 5.6],
      drum(21.85, 1.05, 3.8), drum(29.05, .45, 3.8), [36.25, 3.85, 5.5],
      [43, 2, 3.6, 7.4], [56.8, .7, 5.5],
      drum(63.85, 1.1, 3.75), drum(71.3, .2, 3.8),
      [80.3, .7, 6.4], perch(80.7, 4.9),
      drum(87.7, 1.1, 3.6), drum(95.3, 1.45, 3.6), drum(102.8, .3, 3.75),
      [110.5, 4.15, 6], [117.6, 2.75, 3.5, 7.7], [132.2, 1.05, 5.7],
      drum(139, 1.15, 3.7), drum(146.45, .3, 3.65), [154.2, .6, 6],
      drum(161.6, 1.3, 3.3), [169, 5.4, 5.6], [176, 3, 3.3], [184.1, .5, 8.8]
    ]
  }),
  parade({
    name: 'The Night Parade', art: 'lights', door: 239, exitY: 1.5,
    hint: 'The drums sway. Hold Jump and steer towards the next drum as you fall.',
    fork: 13, wide: [9, 20],
    slabs: [
      [-1, 0, 10], drum(7.45, .35, 3.9, .8), drum(14.8, .7, 3.9, -.85),
      [22.3, 3.8, 5.8], [29, 2.45, 3.8, 7.7], [43.3, .8, 5.8],
      drum(50, 1.1, 3.8, 1.1), drum(57.5, .75, 3.65, 1.1),
      drum(65.2, .25, 3.85, .75), [73, 1, 5.8],
      drum(79.95, .45, 4), [90.95, 3.45, 5.4],
      [98, 1.65, 3.6, 8.2], [113, .35, 5.9],
      drum(120.25, .75, 3.75, .9), [128.25, 1.2, 5.7], perch(129.65, 5.3),
      drum(135, .95, 3.7, .8), drum(142.2, 1.9, 3.8, -.65),
      drum(149.65, .35, 3.7, 1), [157, 4.4, 7],
      drum(164.55, 1.6, 3.7, .75), drum(172.25, .3, 3.5, .65), [183.35, 3.7, 6.5],
      [190.7, 1.4, 3.8, 8.5], [206, .45, 5.8],
      drum(213.5, .75, 3.65, 1), drum(221.5, .45, 3.75, 1),
      [229, 4.4, 6.3], [237.5, 1.5, 8]
    ]
  })
]

const forkHint = 'Optional feather above. Hold Jump on the last drum, then Dash at the peak.'
const wideHint = 'A wider gap ahead. Hold Jump and Dash at the top of the last bounce.'
function help(g) {
  const {p, r, parade} = g
  const bank = g.save[1]
  if (bank === r.fork && !parade.feather) return forkHint
  if (r.wide.includes(bank)) return wideHint
  if (r.slabs[p.on]?.[3]) return g.view
    ? 'Jump from the right edge to the stone bank.'
    : 'Turn on the handprint to ride it right.'
  if (r.slabs[bank + 1]?.[3]) return g.view
    ? 'Turn to bring the handprint close. Land on it and Turn again.'
    : 'Jump to the handprint, then Turn to cross the gap.'
  if (p.x > r.door - 14) return 'Drop down to the arch on the right.'
  if (parade.feather) return 'Each bounce restores two air Dashes. Steer towards the next drum as you fall.'
  return 'Keep Jump held as you land on each drum. Let go early to shorten a bounce.'
}

function tick(g) {
  const {p, r, parade: s} = g
  if (p.ground) {
    s.spent = false
    const drum = s.drums.find(d => d.i === p.on)
    if (drum) {
      drum.pulse = .4
      Object.assign(p, {
        vy: spring, ground: false, on: -1, airDash: true,
        buffer: 0, coyote: 0, dash: 0, dive: false
      })
      g.events.push({type: 'jump', x: p.x, y: p.y})
    } else if (p.on === r.perchIndex && !s.feather) {
      s.feather = true
      // Give both routes the same safe return point below the bonus ledge.
      const low = r.perchIndex - 1
      const [x, , width] = r.slabs[low]
      if (g.save[1] < low) g.save = [x - width / 2 + .75, low, g.view]
      g.events.push({type: 'bell', x: p.x, y: p.y + 1})
      g.tip = 'Golden feather! You can Dash twice in the air until the next arch.'
      g.tipTime = 4.5
    } else if (!s.tips.has(p.on) && (p.on === r.fork || r.wide.includes(p.on))) {
      s.tips.add(p.on)
      g.tip = p.on === r.fork ? forkHint : wideHint
      g.tipTime = 5
    }
  } else if (s.feather && !s.spent && p.dash && !p.airDash) {
    // The core consumes airDash on launch. Restore it once per flight.
    s.spent = true
    p.airDash = true
  }
}

// Turned wooden shells, two hide hoops and hand-laced braces. Every drum
// shares one vertex-coloured mesh and animates around the fixed playing edge.
function drumSkin() {
  const positions = [], colors = []
  const color = new T.Color()
  function face(a, b, c, hex) {
    positions.push(...a, ...b, ...c)
    color.setHex(hex)
    for (let i = 0; i < 3; ++i) colors.push(color.r, color.g, color.b)
  }
  function strip(a, b, c, d, hex) {
    face(a, b, c, hex)
    face(a, c, d, hex)
  }
  const at = (t, r, y) => [Math.sin(t) * r, y, Math.cos(t) * r]
  const profile = [
    [0, 0], [.36, 0, 0x63383d], [.94, 0, 0xffeba4], [1, -.05, 0xf7ad36],
    [1, -.15, 0xffdb78], [.94, -.19, 0x842729], [.96, -.53, 0xd32d42],
    [.9, -.96, 0x891831], [.95, -1, 0xfc9931], [.95, -1.08, 0xffc455],
    [.85, -1.13, 0x8e2c27], [0, -1.18, 0x692134]
  ]
  for (let i = 0; i < 48; ++i) {
    const a = Math.PI * i / 24, b = Math.PI * (i + 1) / 24
    for (let k = 1; k < profile.length; ++k) {
      const [r0, y0] = profile[k - 1], [r, y, c] = profile[k]
      strip(at(a, r0, y0), at(a, r, y), at(b, r, y), at(b, r0, y0), c)
    }
    const top = i % 2 === 0 ? a : b
    const foot = i % 2 === 0 ? b : a
    strip(at(top - .014, .997, -.15), at(foot - .014, .97, -1),
      at(foot + .014, .97, -1), at(top + .014, .997, -.15), 0xffcf72)
  }
  // A double gold chevron in a turquoise lozenge marks the spring surface.
  for (const dir of [-1, 1]) {
    face([0, -.06, 1.02], [dir * .3, -.57, 1.02], [0, -1.09, 1.02], 0xffc24b)
    face([0, -.125, 1.03], [dir * .26, -.57, 1.03], [0, -1.025, 1.03], 0x13615b)
    for (const y of [-.28, -.53]) {
      strip([0, y, 1.045], [.14 * dir, y - .2, 1.045],
        [.14 * dir, y - .32, 1.045], [0, y - .12, 1.045], 0xffe691)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

function goldenFeather() {
  const root = new T.Group()
  const stem = new T.Mesh(new T.BoxGeometry(.05, 1.7, .04), new T.MeshBasicMaterial({color: 0xffdf72}))
  root.add(stem)
  for (const side of [-1, 1]) {
    const vane = new T.Shape()
    vane.moveTo(0, -.53)
    vane.quadraticCurveTo(side * .45, -.45, side * .3, .29)
    vane.lineTo(side * .14, .31)
    vane.lineTo(side * .28, .39)
    vane.quadraticCurveTo(side * .25, .59, 0, .9)
    vane.closePath()
    const m = new T.Mesh(new T.ShapeGeometry(vane),
      new T.MeshBasicMaterial({color: side > 0 ? 0xf9a71a : 0xffe881, side: T.DoubleSide}))
    root.add(m)
  }
  const glint = new T.Mesh(new T.RingGeometry(.67, .69, 36),
    new T.MeshBasicMaterial({color: 0xffda65}))
  glint.position.z = -.04
  root.add(glint)
  return root
}

function createView(g, meshes) {
  const root = new T.Group(), skin = drumSkin()
  const feather = goldenFeather()
  root.add(feather)
  const bodies = g.parade.drums.map(d => {
    meshes[d.i].visible = false
    const body = new T.Mesh(skin, new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}))
    root.add(body)
    return body
  })
  function update(g) {
    const {parade, r, p} = g
    parade.drums.forEach((d, i) => {
      const [x, y, width] = r.slabs[d.i], body = bodies[i]
      const pulse = d.pulse / .4
      const beat = Math.sin((1 - pulse) * Math.PI * 3) * pulse
      body.position.set(x, y, 0)
      body.scale.set(width / 2 + beat * .1, 1 - beat * .22, .86)
      body.material.emissive.setHex(parade.feather ? 0xffa013 : 0xff4536)
      body.material.emissiveIntensity = pulse * .65 + (parade.feather ? .34 : 0)
    })
    const [x, y] = r.slabs[r.perchIndex]
    const wave = Math.sin(parade.clock * 3)
    if (parade.feather) {
      feather.visible = !p.dead && !parade.spent
      feather.position.set(p.x - .72 * p.face, p.y + 1.35 + wave * .08, .18)
      feather.scale.setScalar(.35)
    } else feather.position.set(x, y + 1.36 + wave * .16, .15)
    feather.rotation.z = -.48 + wave * .09
  }
  update(g)
  return {root, update}
}
