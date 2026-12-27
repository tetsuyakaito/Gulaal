const musicVolume = 0.42
const effectVolume = 0.38

let context
let bus
let noiseBuffer
let score
let started = false
let muted = false
let paused = false
let playPending = false

const lastPlayed = new Map()

function active() {
  return started && !muted && !paused
}

function syncPlayback() {
  if (context && bus) {
    const now = context.currentTime
    bus.gain.cancelScheduledValues(now)
    bus.gain.setTargetAtTime(active() ? effectVolume : 0, now, 0.018)
  }

  if (!score) return
  if (!active()) {
    score.pause()
  } else if (score.paused && !playPending) {
    playPending = true
    Promise.resolve(score.play()).catch(() => {
      // A later interaction can retry after the browser grants playback.
    }).finally(() => {
      playPending = false
      if (!active()) score.pause()
    })
  }
}

function initEffects() {
  const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext
  if (!AudioContext || context) return

  try {
    context = new AudioContext()
    bus = context.createGain()
    bus.gain.value = 0
    const compressor = context.createDynamicsCompressor()
    compressor.threshold.value = -22
    compressor.ratio.value = 3
    bus.connect(compressor)
    compressor.connect(context.destination)

    noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate)
    const samples = noiseBuffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) {
      samples[i] = Math.random() * 2 - 1
    }
  } catch {
    context = bus = noiseBuffer = undefined
  }
}

function envelope(input, time, duration, level, attack) {
  const volume = context.createGain()
  volume.gain.setValueAtTime(0.0001, time)
  volume.gain.exponentialRampToValueAtTime(level, time + attack)
  volume.gain.exponentialRampToValueAtTime(0.0001, time + duration)
  input.connect(volume)
  volume.connect(bus)
  return volume
}

function rustle(time, duration, from, to, level, attack = 0.009, q = 0.75) {
  const source = context.createBufferSource()
  source.buffer = noiseBuffer
  const filter = context.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = q
  filter.frequency.setValueAtTime(from, time)
  filter.frequency.exponentialRampToValueAtTime(to, time + duration * 0.75)
  source.connect(filter)
  const volume = envelope(filter, time, duration, level, attack)
  source.start(time, Math.random() * (noiseBuffer.duration - duration))
  source.stop(time + duration)
  source.onended = () => {
    source.disconnect()
    filter.disconnect()
    volume.disconnect()
  }
}

function resonance(time, duration, from, to, level, attack = 0.004) {
  const source = context.createOscillator()
  source.frequency.setValueAtTime(from, time)
  source.frequency.exponentialRampToValueAtTime(to, time + duration * 0.6)
  const volume = envelope(source, time, duration, level, attack)
  source.start(time)
  source.stop(time + duration)
  source.onended = () => {
    source.disconnect()
    volume.disconnect()
  }
}

function strikeBell(time, fundamental, level) {
  rustle(time, 0.07, 4200, 1750, level * 0.6, 0.003)
  resonance(time, 0.95, fundamental, fundamental, level, 0.006)
  resonance(time, 0.67, fundamental * 2.76, fundamental * 2.76, level * 0.28)
  resonance(time, 0.32, fundamental * 5.39, fundamental * 5.39, level * 0.12)
  resonance(time, 0.17, fundamental * 8.08, fundamental * 8.08, level * 0.05)
}

const effects = {
  slash(t) {
    rustle(t, 0.23, 580, 3450, 0.36, 0.035)
    rustle(t + 0.043, 0.10, 6200, 1480, 0.14)
  },
  dash(t) {
    rustle(t, 0.29, 290, 1240, 0.42, 0.045)
    resonance(t + 0.012, 0.12, 134, 49, 0.07)
  },
  jump(t) {
    rustle(t, 0.17, 460, 1980, 0.15, 0.025)
    rustle(t, 0.058, 880, 380, 0.12, 0.003)
  },
  step(t) {
    rustle(t,.063,1020,370,.064,.003)
    resonance(t,.049,117,64,.023)
  },
  land(t) {
    rustle(t, 0.115, 1230, 370, 0.22, 0.004)
    resonance(t, 0.072, 105, 60, 0.064)
  },
  block(t) {
    rustle(t,.08,4600,950,.27,.001)
    resonance(t,.2,1250,1180,.1)
    resonance(t,.12,655,640,.08)
  },
  crack(t) {
    rustle(t,.27,3300,280,.4,.001)
    resonance(t,.18,380,62,.17)
  },
  hit(t) {
    rustle(t, 0.12, 2850, 390, 0.46, 0.003)
    resonance(t, 0.11, 175, 65, 0.21)
  },
  burst(t) {
    rustle(t, 0.36, 1250, 240, 0.48, 0.006)
    rustle(t + 0.018, 0.26, 5350, 1860, 0.22, 0.024)
    rustle(t + 0.12, 0.3, 2650, 740, 0.13, 0.045)
    resonance(t, 0.24, 120, 41, 0.3)
  },
  hurt(t) {
    rustle(t, 0.18, 910, 210, 0.42, 0.006)
    resonance(t, 0.19, 115, 46, 0.26)
  },
  die(t) {
    rustle(t, 0.52, 1970, 137, 0.45, 0.038)
    rustle(t + 0.11, 0.5, 400, 110, 0.28, 0.035)
    resonance(t, 0.34, 88, 36, 0.2)
  },
  warn(t) {
    rustle(t, 0.29, 430, 1860, 0.27, 0.11, 1.8)
    rustle(t + 0.105, 0.19, 1150, 2140, 0.16, 0.057)
  },
  lunge(t) {
    rustle(t, 0.26, 1790, 290, 0.5, 0.028)
    resonance(t, 0.15, 108, 53, 0.14, 0.02)
  },
  bell(t,index) {
    strikeBell(t, [311,361,412,481,567][index]??394, 0.18)
  },
  open(t) {
    rustle(t, 0.64, 205, 140, 0.4, 0.11)
    rustle(t + 0.085, 0.44, 1730, 265, 0.26, 0.06)
    rustle(t + 0.37, 0.15, 935, 216, 0.26, 0.009)
    resonance(t + 0.36, 0.3, 112, 46, 0.16)
  },
  turn(t) {
    rustle(t, 0.5, 1150, 270, 0.43, 0.09)
    rustle(t + 0.08, 0.32, 5500, 1550, 0.18, 0.095)
  },
  return(t) {
    rustle(t, 0.36, 440, 1820, 0.28, 0.065)
    rustle(t + 0.12, 0.24, 2800, 960, 0.16, 0.038)
  },
  page(t) {
    rustle(t, 0.44, 3100, 1280, 0.32, 0.027)
    rustle(t + 0.09, 0.16, 4500, 2400, 0.14, 0.027)
    rustle(t + 0.24, 0.24, 1720, 510, 0.24, 0.055)
  },
  click(t) {
    rustle(t, 0.073, 1850, 505, 0.25, 0.003)
    resonance(t, 0.058, 223, 99, 0.092)
  }
}

export const audio = {
  start() {
    started = true
    initEffects()
    if (context?.state === 'suspended' || context?.state === 'interrupted') {
      context.resume().catch(() => {})
    }
    if (!score && typeof globalThis.Audio === 'function') {
      const base = import.meta.env?.BASE_URL || './'
      score = new Audio(base + 'holi.mp3')
      score.loop = true
      score.volume = musicVolume
    }
    syncPlayback()
  },

  setMuted(value) {
    muted = Boolean(value)
    syncPlayback()
  },

  quiet(value) {
    paused = Boolean(value)
    syncPlayback()
  },

  play(event,index) {
    if (!active() || context?.state !== 'running' || !noiseBuffer) return
    if (!Object.hasOwn(effects, event)) return
    const time = context.currentTime
    const cooldown = event === 'land' ? 0.16 : event === 'open' ? 0.7 : 0.075
    if (time - (lastPlayed.get(event) ?? -Infinity) < cooldown) return
    lastPlayed.set(event, time)
    effects[event](time + 0.005,index)
  }
}
