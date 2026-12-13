// Ephemera — score and soundscape. Native Web Audio, no dependencies.
//
// One harmonic world on D, darkening and then resolving:
//   sun  (lives 0-2)  D lydian   — open, warm, airy
//   dusk (lives 3-5)  D dorian   — lower, slower, wooden bells
//   moon (lives 6-8)  D aeolian  — glassy, sparse, wide
//   dawn (9)          D major    — the F# arrives; everything resolves
// Wind and a breathing pad sit underneath; the flowers you light are
// remembered and the garden softly sings them back between flights.

const LEVEL = 0.8 // master gain when audible
const MAX_VOICES = 48 // one-shot sources alive at once
const PAD = 0.4 // resting pad level
// Flowers spread gently across the stereo field.
const spot = (n) => (n - 4) / 8
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12)

function prng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Pad chord per life, then dawn. Each movement walks toward the next.
const PADS = [
  [38, 45, 54, 57, 64], // Dadd9
  [38, 45, 54, 59, 64], // D6/9
  [38, 45, 56, 59, 64], // E/D — lydian lift
  [38, 45, 53, 60, 64], // Dm9
  [38, 45, 53, 55, 60], // Dm11
  [38, 46, 53, 57, 62], // Bbmaj7/D — the hinge into night
  [38, 45, 58, 62, 64], // D A Bb D E — moonlit b6
  [38, 43, 58, 62, 65], // Gm/D
  [38, 45, 52, 57, 64], // open fifths, waiting
  [38, 45, 54, 57, 62, 66, 69], // D major, at last
]

const MOVES = [
  {
    scale: [62, 64, 66, 69, 71, 73, 74, 76, 78],
    ratio: 2,
    cut: [2400, 2100, 1800],
    wind: [0.5, 0.56, 0.64],
    gap: 4.6,
    bell: 2.6,
  },
  {
    scale: [62, 64, 65, 69, 71, 72, 74, 76, 77],
    ratio: 3,
    cut: [1500, 1250, 1050],
    wind: [0.72, 0.78, 0.66],
    gap: 5.6,
    bell: 2.2,
  },
  {
    scale: [62, 64, 65, 67, 69, 70, 72, 74, 77],
    ratio: 3.5,
    cut: [950, 850, 760],
    wind: [0.46, 0.42, 0.38],
    gap: 7.2,
    bell: 3.6,
  },
  {
    scale: [62, 64, 66, 69, 71, 74, 76, 78, 81],
    ratio: 2,
    cut: [3000],
    wind: [0.3],
    gap: 3.4,
    bell: 3.2,
  },
]

const GAP_SHAPE = [0, 1.3, 0.4, 2.1, 0.8, 1.7, 0.2, 2.6]

export class Music {
  constructor() {
    this.enabled = false
    this.paused = false
    this.index = 0
    this.ctx = null
    this.dead = false // no Web Audio, or it failed to build
    this.voices = 0
    this.garden = [] // flower notes lit this life, in order
    this.memory = [] // every bloom of the run, for the dawn
    this.pad = null
    this._clock = 0
    this._sleep = 0
    this._step = 0
    this._next = 0
    this._aimAt = -1
    this._aimNote = -1
    this._aimRun = 0
  }

  // ── public ──────────────────────────────────────────────────────────

  setEnabled(on) {
    this.enabled = !!on
    if (this.enabled && !this.ctx && !this.dead) this._build()
    this._apply()
  }

  pause(paused) {
    this.paused = !!paused
    this._apply()
  }

  scene(index) {
    const i = Math.max(0, Math.min(9, index | 0))
    if (i === this.index && this.pad) return
    if (i < this.index) this.memory.length = 0 // a new run
    this.index = i
    this.garden.length = 0
    this._step = 0
    if (this.ctx) this._setScene(true)
  }

  play(event, note = 0) {
    const ctx = this.ctx
    if (!ctx || !this.enabled || this.paused) return
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
    const n = Math.max(0, Math.min(8, note | 0))
    const t = ctx.currentTime + 0.012
    switch (event) {
      case 'begin':
        return this._begin(t)
      case 'aim':
        return this._aim(t, n)
      case 'fly':
        return this._fly(t, n)
      case 'bloom':
        return this._bloom(t, n)
      case 'star':
        return this._star(t, n)
      case 'glass':
        return this._glass(t, n)
      case 'birth':
        return this._birth(t, n)
      case 'finale':
        return this._finale(t)
      case 'leave':
        return this._leave(t, n)
      case 'page':
        return this._page(t)
    }
  }

  // ── lifecycle ───────────────────────────────────────────────────────

  _build() {
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
    if (!AC) {
      this.dead = true
      return
    }
    try {
      const ctx = new AC({ latencyHint: 'interactive' })
      this.ctx = ctx
      // iOS unlock: a silent buffer started inside the gesture.
      const unlock = ctx.createBufferSource()
      unlock.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
      unlock.connect(ctx.destination)
      unlock.start(0)

      const comp = ctx.createDynamicsCompressor()
      comp.threshold.value = -14
      comp.knee.value = 10
      comp.ratio.value = 6
      comp.attack.value = 0.004
      comp.release.value = 0.3
      comp.connect(ctx.destination)
      this.master = ctx.createGain()
      this.master.gain.value = 0
      this.master.connect(comp)

      // Reverb: a soft stone courtyard, generated once.
      this.verb = ctx.createConvolver()
      this.verb.buffer = this._impulse(3.4)
      const verbOut = ctx.createGain()
      verbOut.gain.value = 0.85
      this.verb.connect(verbOut).connect(this.master)

      // Echo: a dark, distant repeat for bells.
      this.echo = ctx.createDelay(1.5)
      this.echo.delayTime.value = 0.43
      const echoTone = ctx.createBiquadFilter()
      echoTone.type = 'lowpass'
      echoTone.frequency.value = 2000
      const echoFb = ctx.createGain()
      echoFb.gain.value = 0.34
      const echoOut = ctx.createGain()
      echoOut.gain.value = 0.3
      this.echo.connect(echoTone).connect(echoFb).connect(this.echo)
      echoTone.connect(echoOut)
      echoOut.connect(this.master)
      echoOut.connect(this.verb)

      // Bus for one-shots, with sends.
      this.fx = ctx.createGain()
      this.fx.connect(this.master)
      const toVerb = ctx.createGain()
      toVerb.gain.value = 0.42
      this.fx.connect(toVerb).connect(this.verb)
      this.bellSend = ctx.createGain()
      this.bellSend.gain.value = 0.22
      this.bellSend.connect(this.echo)

      // Pad bus: the duck target for 'leave'.
      this.padBus = ctx.createGain()
      this.padBus.gain.value = PAD
      const padHp = ctx.createBiquadFilter()
      padHp.type = 'highpass'
      padHp.frequency.value = 62
      padHp.Q.value = 0.5
      this.padBus.connect(padHp).connect(this.master)
      const padVerb = ctx.createGain()
      padVerb.gain.value = 0.55
      this.padBus.connect(padVerb).connect(this.verb)

      this.wave = ctx.createPeriodicWave(
        new Float32Array([0, 1, 0.38, 0.16, 0.07, 0.03, 0.012]),
        new Float32Array(7),
      )
      this.noise = this._noise(4, 2, 7) // stereo, decorrelated: wind
      this.puff = this._noise(1.5, 1, 19) // mono: point sources near the ear
      this._wind()
      this._setScene(false)
    } catch (e) {
      this.dead = true
      if (this.ctx) this.ctx.close().catch(() => {})
      this.ctx = null
    }
  }

  _apply() {
    const ctx = this.ctx
    if (!ctx) return
    const live = this.enabled && !this.paused
    const g = this.master.gain
    const now = ctx.currentTime
    clearTimeout(this._sleep)
    g.cancelScheduledValues(now)
    g.setValueAtTime(g.value, now)
    if (live) {
      if (ctx.state !== 'running') ctx.resume().catch(() => {})
      g.linearRampToValueAtTime(LEVEL, now + 0.9)
      if (this._next < now + 1) this._next = now + 1.5
      if (!this._clock) this._clock = setInterval(() => this._tick(), 250)
    } else {
      g.linearRampToValueAtTime(0, now + 0.25)
      clearInterval(this._clock)
      this._clock = 0
      this._sleep = setTimeout(() => {
        if (!(this.enabled && !this.paused) && ctx.state === 'running') ctx.suspend().catch(() => {})
      }, 400)
    }
  }

  // The garden between flights: lit flowers echo back, sparse and soft.
  _tick() {
    const ctx = this.ctx
    if (ctx.state !== 'running') return
    const now = ctx.currentTime
    if (this._next > now + 0.4) return
    const t = Math.max(this._next, now + 0.05)
    const mv = this._move()
    const k = this._step++
    const lit = this.garden
    if (lit.length) {
      const n = lit[(k * 3 + (k >> 2)) % lit.length]
      this._bellNote(t, mv.scale[n], spot(n), 0.05, mv.bell * 1.2, true)
      if (lit.length > 2 && k % 3 === 2) {
        const m = lit[(k + 1) % lit.length]
        this._bellNote(t + 0.31, mv.scale[m] + (m < 4 ? 12 : 0), spot(m), 0.03, mv.bell, true)
      }
    } else if (k % 2 === 0) {
      const n = [0, 3, 1, 4, 2][(k >> 1) % 5]
      this._bellNote(t, mv.scale[n], spot(n + 2), 0.028, mv.bell * 1.3, true)
    }
    this._next = t + mv.gap + GAP_SHAPE[k % GAP_SHAPE.length] * (this.index === 9 ? 0.4 : 1)
  }

  _move() {
    return MOVES[this.index === 9 ? 3 : (this.index / 3) | 0]
  }

  // ── beds ────────────────────────────────────────────────────────────

  _wind() {
    const ctx = this.ctx
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    const low = ctx.createBiquadFilter()
    low.type = 'bandpass'
    low.frequency.value = 650
    low.Q.value = 0.7
    const high = ctx.createBiquadFilter()
    high.type = 'bandpass'
    high.frequency.value = 1500
    high.Q.value = 3
    const highG = ctx.createGain()
    highG.gain.value = 0.1
    const gust = ctx.createGain()
    gust.gain.value = 0.55
    this.windLevel = ctx.createGain()
    this.windLevel.gain.value = 0
    const floor = ctx.createBiquadFilter()
    floor.type = 'highpass'
    floor.frequency.value = 180
    src.connect(floor)
    floor.connect(low).connect(gust)
    floor.connect(high).connect(highG).connect(gust)
    gust.connect(this.windLevel).connect(this.master)
    const wv = ctx.createGain()
    wv.gain.value = 0.25
    this.windLevel.connect(wv).connect(this.verb)
    // Incommensurate slow LFOs: gusts that never quite repeat.
    this._lfo(0.071, 0.22, gust.gain)
    this._lfo(0.043, 0.18, gust.gain)
    this._lfo(0.029, 170, low.frequency)
    this._lfo(0.053, 380, high.frequency)
    this.windHigh = high
    src.start()
  }

  _lfo(rate, depth, param, phase = 0) {
    const ctx = this.ctx
    const o = ctx.createOscillator()
    o.frequency.value = rate
    const g = ctx.createGain()
    g.gain.value = depth
    o.connect(g).connect(param)
    o.start(ctx.currentTime - phase / rate)
    return o
  }

  _setScene(fade) {
    const ctx = this.ctx
    const now = ctx.currentTime
    const i = this.index
    const mv = this._move()
    const k = i === 9 ? 0 : i % 3
    const ramp = fade ? 2.5 : 0.01
    this.windLevel.gain.setTargetAtTime(mv.wind[k] * 0.5, now, ramp)
    this.windHigh.Q.setTargetAtTime(i >= 6 && i < 9 ? 6 : 3, now, ramp)
    const old = this.pad
    if (old) {
      old.out.gain.cancelScheduledValues(now)
      old.out.gain.setTargetAtTime(0, now, fade ? 1.6 : 0.05)
      for (const o of old.osc) o.stop(now + (fade ? 9 : 0.4))
    }
    this.pad = this._pad(PADS[i], mv.cut[k], now, fade ? (i === 9 ? 3.5 : 2.2) : 0.8)
  }

  _pad(chord, cutoff, t, rise) {
    const ctx = this.ctx
    const out = ctx.createGain()
    out.gain.value = 0
    out.gain.setTargetAtTime(1, t, rise)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = cutoff
    lp.Q.value = 0.4
    lp.connect(out).connect(this.padBus)
    const osc = []
    // Two shared breathing LFOs, alternating across voices.
    const lfoA = ctx.createOscillator()
    lfoA.frequency.value = 0.067
    const lfoB = ctx.createOscillator()
    lfoB.frequency.value = 0.097
    const swell = ctx.createOscillator()
    swell.frequency.value = 0.023
    const swellG = ctx.createGain()
    swellG.gain.value = cutoff * 0.35
    swell.connect(swellG).connect(lp.frequency)
    osc.push(lfoA, lfoB, swell)
    chord.forEach((m, v) => {
      const f = hz(m)
      const bass = m < 44
      const level = (bass ? 0.045 : m < 56 ? 0.07 : 0.05) * (chord.length > 5 ? 0.85 : 1)
      const g = ctx.createGain()
      g.gain.value = level
      const depth = ctx.createGain()
      depth.gain.value = level * 0.35
      ;(v % 2 ? lfoB : lfoA).connect(depth).connect(g.gain)
      // Bass centred; the rest fan out in mirrored pairs.
      const pan = this._panner(v ? (v % 2 ? -1 : 1) * Math.min(0.7, 0.3 * Math.ceil(v / 2)) : 0)
      g.connect(pan).connect(lp)
      // Detune pairs by beat rate, not cents: slow breathing in the low
      // voices (no wobble), a gentle shimmer up high. The partner is
      // quieter so the beats swell rather than cancel.
      const beat = f < 150 ? 0.22 : f < 300 ? 0.45 : 1.1
      const half = (1731 * beat) / f / 2
      const partner = ctx.createGain()
      partner.gain.value = 0.5
      partner.connect(g)
      for (const d of [-half, half]) {
        const o = ctx.createOscillator()
        o.setPeriodicWave(this.wave)
        o.frequency.value = f
        o.detune.value = d
        o.connect(d < 0 ? g : partner)
        o.start(t)
        osc.push(o)
      }
    })
    for (const o of [lfoA, lfoB, swell]) o.start(t)
    osc[osc.length - 1].onended = () => out.disconnect()
    return { out, osc }
  }

  // ── instruments ─────────────────────────────────────────────────────

  _panner(p) {
    const ctx = this.ctx
    if (!ctx.createStereoPanner) return ctx.createGain()
    const s = ctx.createStereoPanner()
    s.pan.value = Math.max(-1, Math.min(1, p))
    return s
  }

  _track(src) {
    this.voices++
    src.addEventListener('ended', () => {
      this.voices--
    })
  }

  // Clean exponential envelope from silence to silence.
  _env(param, t, peak, attack, decay) {
    param.setValueAtTime(0.0001, t)
    param.exponentialRampToValueAtTime(peak, t + attack)
    param.exponentialRampToValueAtTime(0.0001, t + attack + decay)
    return t + attack + decay + 0.05
  }

  // FM bell: bright strike mellowing into a sine.
  _bellNote(t, midi, pan, peak, decay, echo, ratio) {
    if (this.voices > MAX_VOICES) return
    const ctx = this.ctx
    const f = hz(midi)
    const r = ratio || this._move().ratio
    const car = ctx.createOscillator()
    car.frequency.value = f
    const mod = ctx.createOscillator()
    mod.frequency.value = f * r
    const idx = ctx.createGain()
    idx.gain.setValueAtTime(f * 1.4, t)
    idx.gain.exponentialRampToValueAtTime(f * 0.04, t + Math.min(1.2, decay * 0.4))
    mod.connect(idx).connect(car.frequency)
    const amp = ctx.createGain()
    const end = this._env(amp.gain, t, peak, 0.005, decay)
    const p = this._panner(pan)
    car.connect(amp).connect(p).connect(this.fx)
    if (echo) p.connect(this.bellSend)
    car.start(t)
    mod.start(t)
    car.stop(end)
    mod.stop(end)
    this._track(car)
    car.onended = () => p.disconnect()
  }

  // Plucked string: triangle through a closing lowpass.
  _pluck(t, midi, pan, peak, decay = 1.8) {
    if (this.voices > MAX_VOICES) return
    const ctx = this.ctx
    const o = ctx.createOscillator()
    o.type = 'triangle'
    o.frequency.value = hz(midi)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.Q.value = 1.5
    lp.frequency.setValueAtTime(4200, t)
    lp.frequency.exponentialRampToValueAtTime(500, t + 0.5)
    const amp = ctx.createGain()
    const end = this._env(amp.gain, t, peak, 0.003, decay)
    const p = this._panner(pan)
    o.connect(lp).connect(amp).connect(p).connect(this.fx)
    p.connect(this.bellSend)
    o.start(t)
    o.stop(end)
    this._track(o)
    o.onended = () => p.disconnect()
  }

  // Breathy flute-like voice with delayed vibrato; optional glide.
  _breath(t, midi, pan, peak, hold, to) {
    if (this.voices > MAX_VOICES) return
    const ctx = this.ctx
    const f = hz(midi)
    const o = ctx.createOscillator()
    o.frequency.setValueAtTime(f, t)
    if (to !== undefined) o.frequency.setTargetAtTime(hz(to), t + hold * 0.45, 0.18)
    const o2 = ctx.createOscillator()
    o2.type = 'triangle'
    o2.frequency.value = f * 2
    if (to !== undefined) o2.frequency.setTargetAtTime(hz(to) * 2, t + hold * 0.45, 0.18)
    const vib = ctx.createOscillator()
    vib.frequency.value = 4.8
    const vd = ctx.createGain()
    vd.gain.setValueAtTime(0, t)
    vd.gain.linearRampToValueAtTime(f * 0.006, t + 0.6)
    vib.connect(vd)
    vd.connect(o.frequency)
    vd.connect(o2.detune)
    const h = ctx.createGain()
    h.gain.value = 0.18
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0.0001, t)
    amp.gain.exponentialRampToValueAtTime(peak, t + 0.14)
    amp.gain.setValueAtTime(peak, t + hold)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + hold + 0.7)
    const p = this._panner(pan)
    o.connect(amp)
    o2.connect(h).connect(amp)
    amp.connect(p).connect(this.fx)
    const end = t + hold + 0.75
    for (const x of [o, o2, vib]) {
      x.start(t)
      x.stop(end)
    }
    this._track(o)
    o.onended = () => p.disconnect()
  }

  // Wing beats: alternating down/up strokes of filtered air, slowing.
  _flutter(t, pan0, pan1, strength, beats, rate = 13) {
    if (this.voices > MAX_VOICES - 6) return t
    const ctx = this.ctx
    const src = ctx.createBufferSource()
    src.buffer = this.puff
    src.loop = true
    src.playbackRate.value = 0.8 + 0.05 * (beats % 5)
    const env = ctx.createGain()
    env.gain.value = 0
    const air = ctx.createBiquadFilter()
    air.type = 'bandpass'
    air.frequency.value = 2300
    air.Q.value = 0.8
    const body = ctx.createBiquadFilter()
    body.type = 'bandpass'
    body.frequency.value = 190
    body.Q.value = 1.1
    const bodyG = ctx.createGain()
    bodyG.gain.value = 1.4
    const p = this._panner(pan0)
    if (p.pan) p.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, pan1)), t + (beats / rate) * 1.4)
    src.connect(env)
    env.connect(air).connect(p)
    env.connect(body).connect(bodyG).connect(p)
    p.connect(this.fx)
    let bt = t
    for (let i = 0; i < beats; i++) {
      const fall = Math.pow(1 - i / beats, 1.3)
      const a = strength * fall * (i % 2 ? 0.55 : 1)
      env.gain.setValueAtTime(0, bt)
      env.gain.linearRampToValueAtTime(a, bt + 0.007)
      env.gain.linearRampToValueAtTime(0, bt + (i % 2 ? 0.035 : 0.055))
      bt += 1 / (rate - (i * (rate * 0.45)) / beats)
    }
    src.start(t, (beats * 0.37) % 0.6)
    src.stop(bt + 0.1)
    this._track(src)
    src.onended = () => p.disconnect()
    return bt
  }

  // A noise gust through a moving bandpass.
  _swish(t, f0, f1, dur, peak, pan) {
    if (this.voices > MAX_VOICES) return
    const ctx = this.ctx
    const src = ctx.createBufferSource()
    src.buffer = this.puff
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = 1.2
    bp.frequency.setValueAtTime(f0, t)
    bp.frequency.exponentialRampToValueAtTime(f1, t + dur)
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0.0001, t)
    amp.gain.exponentialRampToValueAtTime(peak, t + dur * 0.35)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    const p = this._panner(pan)
    src.connect(bp).connect(amp).connect(p).connect(this.fx)
    src.start(t, 0.4)
    src.stop(t + dur + 0.05)
    this._track(src)
    src.onended = () => p.disconnect()
  }

  // ── events ──────────────────────────────────────────────────────────

  _begin(t) {
    const s = this._move().scale
    const pb = this.padBus.gain
    pb.cancelScheduledValues(t)
    pb.setValueAtTime(pb.value, t)
    pb.linearRampToValueAtTime(PAD * 1.3, t + 2.5)
    pb.setTargetAtTime(PAD, t + 3, 2)
    this._bellNote(t, s[0] - 12, -0.15, 0.07, 4.5, true, 2)
    this._bellNote(t + 0.55, s[3] - 12, 0.15, 0.045, 4, true, 2)
    this._pluck(t + 1.1, s[4], 0.3, 0.035, 2.4)
  }

  _aim(t, n) {
    // Repeated while choosing: soften streaks, skip stutters.
    const dt = t - this._aimAt
    if (dt < 0.09 || (n === this._aimNote && dt < 0.5)) return
    this._aimRun = dt < 1.2 ? Math.min(this._aimRun + 1, 6) : 0
    this._aimAt = t
    this._aimNote = n
    if (this.voices > MAX_VOICES - 10) return
    const s = this._move().scale
    const k = 1 - this._aimRun * 0.1
    this._breath(t, s[n] + 12, spot(n), 0.012 * k, 0.04)
    this._flutter(t, spot(n), spot(n), 0.05 * k, 2, 16)
  }

  _fly(t, n) {
    const s = this._move().scale
    const pan = spot(n)
    this._flutter(t, -pan * 0.5, pan, 0.28, 11, 13)
    this._swish(t + 0.02, 500, 1700, 0.55, 0.05, pan * 0.5)
    this._breath(t + 0.08, s[0], pan * 0.4, 0.012, 0.25, s[n])
  }

  _bloom(t, n) {
    const mv = this._move()
    const pan = spot(n)
    if (!this.garden.includes(n)) this.garden.push(n)
    if (this.memory.length < 24) this.memory.push(n)
    this._bellNote(t, mv.scale[n], pan, 0.16, mv.bell + 0.6, true)
    this._bellNote(t + 0.004, mv.scale[n] + 12, pan, 0.018, mv.bell * 0.5, false, 1)
    // Bring the garden's next echo forward a little.
    const ctx = this.ctx
    this._next = Math.min(this._next, ctx.currentTime + mv.gap * 0.7)
  }

  _star(t, n) {
    const s = this._move().scale
    const pan = spot(n)
    ;[2, 4, 7].forEach((d, i) => {
      this._bellNote(
        t + i * 0.075,
        s[(n + d) % 9] + 12,
        pan + (i - 1) * 0.25,
        0.07 - i * 0.012,
        1.6,
        i === 2,
        2,
      )
    })
    this._swish(t, 7000, 11000, 0.35, 0.03, -pan)
  }

  _glass(t, n) {
    if (this.voices > MAX_VOICES) return
    const ctx = this.ctx
    const f = hz(this._move().scale[n] + 12)
    const p = this._panner(spot(n))
    p.connect(this.fx)
    p.connect(this.bellSend)
    let last
    // Wine-glass partials; the pair at 1.0/1.004 beats slowly.
    ;[
      [1, 0.05, 3.2],
      [1.004, 0.03, 3.4],
      [2.32, 0.02, 1.6],
      [4.25, 0.012, 0.9],
      [6.63, 0.006, 0.5],
    ].forEach(([r, g, d]) => {
      const o = ctx.createOscillator()
      o.frequency.value = f * r
      const a = ctx.createGain()
      const end = this._env(a.gain, t, g, 0.003, d)
      o.connect(a).connect(p)
      o.start(t)
      o.stop(end)
      last = o
    })
    this._track(last)
    last.onended = () => p.disconnect()
  }

  _birth(t, n) {
    const s = this._move().scale
    ;[0, 2, 4, 7].forEach((d, i) =>
      this._pluck(t + i * 0.12, s[d], -0.3 + i * 0.2, 0.05 - i * 0.006, 2.2),
    )
    this._flutter(t + 0.5, -0.2, 0.25, 0.14, 7, 11)
    this._bellNote(t + 0.5, s[Math.min(8, 4 + (n % 5))], 0.2, 0.03, 3, true)
  }

  _leave(t, n) {
    const s = this._move().scale
    const pb = this.padBus.gain
    pb.cancelScheduledValues(t)
    pb.setValueAtTime(pb.value, t)
    pb.linearRampToValueAtTime(PAD * 0.6, t + 1.2)
    pb.setTargetAtTime(PAD, t + 3.5, 2.5)
    const pan = n < 4 ? -0.6 : 0.6
    this._flutter(t, pan * 0.3, pan * 1.6, 0.12, 12, 10)
    this._breath(t + 0.35, s[4], pan * 0.3, 0.035, 1.3, s[2])
    this._bellNote(t + 2.1, s[0] - 12, 0, 0.04, 5, true)
  }

  _page(t) {
    this._swish(t, 3200, 900, 0.24, 0.09, 0.15)
    this._pluck(t + 0.03, this._move().scale[0] - 12, -0.1, 0.02, 1)
  }

  _finale(t) {
    if (this.index !== 9) this.scene(9)
    const s = MOVES[3].scale
    // Every remembered flower gathering into one wing: the run's blooms,
    // in the order they were lit, retuned to the dawn scale.
    const mem = this.memory.length >= 3 ? this.memory.slice(0, 12) : [0, 1, 2, 3, 4, 5, 6, 7, 8]
    const step = 1.5 / mem.length
    mem.forEach((n, i) => this._pluck(t + i * step, s[n], spot(n) * 1.4, 0.045, 2.6))
    // The dawn garden goes on singing all of them.
    this.garden = [...new Set(this.memory)]
    this._flutter(t + 1.2, -0.4, 0.4, 0.2, 14, 8)
    // Melody over the dawn pad.
    const beat = 0.72
    let at = t + 2.4
    const line = [
      [69, 1],
      [74, 1],
      [76, 1.5],
      [78, 2.5],
      [76, 1],
      [74, 1],
      [73, 1],
      [74, 4],
    ]
    line.forEach(([m, b], i) => {
      const pan = Math.sin(i * 1.3) * 0.25
      this._breath(at, m, pan, 0.045, b * beat * 0.9)
      this._bellNote(at, m, pan, 0.035, 2.6, true, 2)
      at += b * beat
    })
    // Cadence: open D major, low to high.
    ;[50, 57, 62, 66, 69, 74].forEach((m, i) =>
      this._bellNote(at - 2.2 + i * 0.09, m, -0.5 + i * 0.2, 0.05, 6, i > 3, 2),
    )
    this._next = at + 4
  }

  // ── buffers ─────────────────────────────────────────────────────────

  _noise(seconds, channels, seed) {
    const ctx = this.ctx
    const len = Math.floor(ctx.sampleRate * seconds)
    const buf = ctx.createBuffer(channels, len, ctx.sampleRate)
    for (let c = 0; c < channels; c++) {
      const r = prng(seed + c * 101)
      const d = buf.getChannelData(c)
      // Pink-ish (Kellet economy). Generate a little past the end and
      // crossfade that overrun into the head so the loop has no seam.
      const fade = Math.floor(ctx.sampleRate * 0.05)
      const tail = new Float32Array(fade)
      let b0 = 0,
        b1 = 0,
        b2 = 0
      for (let i = 0; i < len + fade; i++) {
        const w = r() * 2 - 1
        b0 = 0.99765 * b0 + w * 0.099046
        b1 = 0.963 * b1 + w * 0.2965164
        b2 = 0.57 * b2 + w * 1.0526913
        const v = (b0 + b1 + b2 + w * 0.1848) * 0.2
        if (i < len) d[i] = v
        else tail[i - len] = v
      }
      for (let i = 0; i < fade; i++) {
        const k = i / fade
        d[i] = d[i] * k + tail[i] * (1 - k)
      }
    }
    return buf
  }

  _impulse(seconds) {
    const ctx = this.ctx
    const rate = ctx.sampleRate
    const len = Math.floor(rate * seconds)
    const buf = ctx.createBuffer(2, len, rate)
    for (let c = 0; c < 2; c++) {
      const r = prng(31 + c * 17)
      const d = buf.getChannelData(c)
      const pre = Math.floor(rate * 0.018)
      let lp = 0
      for (let i = pre; i < len; i++) {
        const x = (i - pre) / (len - pre)
        // Darker as it decays: a one-pole lowpass closing over time.
        const k = 0.75 - 0.6 * x
        lp += k * (r() * 2 - 1 - lp)
        d[i] = lp * Math.pow(1 - x, 2.2) * Math.exp(-x * 2.5) * 0.5
      }
    }
    return buf
  }
}
