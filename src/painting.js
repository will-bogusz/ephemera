import { drawGarden } from './garden.js'
import { drawFlower } from './flowers.js'
import { drawWing, colors } from './wings.js'
import { along, clamp, ease, mix, beds } from './flight.js'

const TAU = 2 * Math.PI
const gold = '#ffcf6c',
  white = '#fff6cf',
  aqua = '#7affeb'
const halos = new Map()
function glow(c, x, y, r, color, alpha = 1) {
  let sprite = halos.get(color)
  if (!sprite) {
    sprite = document.createElement('canvas')
    sprite.width = sprite.height = 128
    const g = sprite.getContext('2d'),
      fade = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    fade.addColorStop(0, color)
    fade.addColorStop(0.28, color + '88')
    fade.addColorStop(1, color + '00')
    g.fillStyle = fade
    g.fillRect(0, 0, 128, 128)
    halos.set(color, sprite)
  }
  const old = c.globalAlpha
  c.globalAlpha *= alpha
  c.drawImage(sprite, x - r, y - r, 2 * r, 2 * r)
  c.globalAlpha = old
}
function shine(c, x, y, r, color = white) {
  c.fillStyle = color
  c.beginPath()
  c.moveTo(x, y - r)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      b = a - Math.PI / 4
    c.quadraticCurveTo(
      x + Math.cos(b) * r * 0.13,
      y + Math.sin(b) * r * 0.13,
      x + Math.cos(a) * r,
      y + Math.sin(a) * r,
    )
  }
  c.fill()
}
function stroke(c, a, b, hue, width) {
  c.beginPath()
  c.moveTo(...a)
  c.lineTo(...b)
  c.lineWidth = width
  c.strokeStyle = hue
  c.stroke()
}
function sparkle(c, x, y, r, t, light = false) {
  const b = 0.91 + Math.sin(4 * t) * 0.09
  glow(c, x, y, 3.5 * r, light ? aqua : gold, 0.65)
  if (light) {
    c.fillStyle = '#b3fff3'
    c.beginPath()
    c.ellipse(x, y, r * 0.56, r * 0.56, 0, 0, TAU)
    c.fill()
    for (const sign of [-1, 1]) {
      c.beginPath()
      c.ellipse(x + r * 0.8 * sign, y - r * 0.5, r * 0.75, r * 0.34, sign * Math.sin(12 * t), 0, TAU)
      c.fill()
    }
  } else {
    shine(c, x, y, r * b + 2, '#8c4e21')
    shine(c, x, y, r * b, gold)
  }
  shine(c, x, y, 0.76 * r * b, '#ffffef')
}

export class Painting {
  constructor(canvas) {
    this.canvas = canvas
    this.c = canvas.getContext('2d', { alpha: false })
    this.dust = []
  }
  resize(w, h) {
    const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(3400000 / (w * h)))
    this.canvas.width = Math.round(w * dpr)
    this.canvas.height = Math.round(h * dpr)
    this.c.setTransform(this.canvas.width / w, 0, 0, this.canvas.height / h, 0, 0)
    this.w = w
    this.h = h
    this.unit = Math.min(w, h)
    this.dust.length = 0
    this.masks = {}
  }
  shade(kind) {
    const { w, h, c } = this
    if (!this.masks[kind]) {
      const g = c.createLinearGradient(0, 0, 0, h)
      const stops =
        kind === 'play'
          ? [
              [0, 0.79],
              [0.2, 0.1],
              [0.53, 0.08],
              [0.76, 0.16],
              [1, 0.91],
            ]
          : kind === 'title'
            ? [
                [0, 0.29],
                [0.18, 0.05],
                [0.38, 0.17],
                [0.61, 0.64],
                [0.86, 0.49],
                [1, 0.83],
              ]
            : [
                [0, 0.62],
                [0.38, 0.47],
                [0.66, 0.76],
                [1, 0.95],
              ]
      for (const [stop, a] of stops) g.addColorStop(stop, `rgba(3,20,26,${a})`)
      this.masks[kind] = g
    }
    c.fillStyle = this.masks[kind]
    c.fillRect(0, 0, w, h)
  }
  burst(x, y, color, count, strength = 1) {
    for (let i = 0; i < count && this.dust.length < 320; i++) {
      const a = Math.random() * TAU,
        v = (0.15 + Math.random()) * strength * this.unit * 0.15
      this.dust.push({
        x,
        y,
        vx: v * Math.cos(a),
        vy: v * Math.sin(a) - v * 0.42,
        life: 0.55 + Math.random() * 1.07,
        age: 0,
        r: (1 + Math.random() * 3) * Math.min(1.5, this.unit / 600 + 0.35),
        color: i % 3 ? color : white,
      })
    }
  }
  particles(dt) {
    const { c, dust } = this
    for (let i = dust.length - 1; i >= 0; i--) {
      const p = dust[i]
      p.age += dt
      if (p.age >= p.life) {
        dust[i] = dust[dust.length - 1]
        dust.pop()
        continue
      }
      const k = 1 - p.age / p.life
      p.x += (p.vx * k + Math.sin(p.age * 8) * 9) * dt
      p.y += (p.vy * k + p.age * 44) * dt
      c.globalAlpha = Math.min(1, k * 2.5)
      if (p.r > 3.6) shine(c, p.x, p.y, p.r * 1.8, p.color)
      else {
        c.fillStyle = p.color
        c.fillRect(p.x, p.y, p.r, p.r)
      }
    }
    c.globalAlpha = 1
  }
  title(t, index, pattern) {
    const { w, h, c, unit } = this,
      small = h < 500
    const span = Math.min(w * 0.54, h * (small ? 0.34 : 0.32), 380),
      x = w * 0.5,
      y = h * (small ? 0.21 : w < h * 0.875 ? 0.289 : 0.255)
    glow(c, x, y, span * 0.81, '#ffdf87', 0.57)
    for (let i = 0; i < 60; i++) {
      const a = i * 1.718 + t * 0.088,
        r = span * (0.22 + (i % 17) / 38)
      const sx = x + r * Math.cos(a) * 1.31,
        sy = y + r * Math.sin(a) * 0.68
      c.globalAlpha = (0.5 + 0.5 * Math.sin(t * 2.6 + i)) ** 3
      shine(c, sx, sy, span * (i % 5 === 0 ? 0.032 : 0.011))
    }
    c.globalAlpha = 1
    drawWing(c, {
      ...pattern,
      index,
      x,
      y: y + Math.sin(1.81 * t) * span * 0.021,
      span,
      time: t,
      angle: 0.055 * Math.sin(t),
      flap: 0.97 - 0.34 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.82), 3),
      spent: 0,
    })
    for (let i = 0; i < 5; i++) {
      const a = i * 3.9 + t * (i % 2 ? 0.39 : 0.25),
        side = i % 2 ? -1 : 1
      const u = x + side * (w * (0.24 + (i % 3) * 0.072) + unit * 0.047 * Math.sin(a)),
        v = h * (0.19 + 0.145 * i) + unit * 0.07 * Math.cos(a)
      c.globalAlpha = 0.85
      drawWing(c, {
        x: u,
        y: v,
        index: [1, 5, 8, 2, 0][i],
        span: unit * (0.037 + 0.009 * (i % 3)),
        angle: side * 0.5 * Math.cos(a),
        flap: 0.53 + 0.46 * Math.sin(t * 9 + i),
        spent: 0,
        time: t,
        lines: [],
        stars: [],
      })
    }
    c.globalAlpha = 1
  }
  board(s, t, dt, motion) {
    const { c, unit } = this,
      { layout: L, pattern: p, index, path, trip, target, preview, age, mode } = s
    const { points, project, size } = L,
      color = colors[index],
      current = path.at(-1),
      a = points[current]
    const fading = mode === 'glass' ? ease(clamp((age - 1.16) / 1.36)) : 0
    const coming = mode === 'birth' ? ease(clamp(age / 0.92)) : 1
    c.save()
    c.globalAlpha = (1 - fading) * coming
    for (const [x, y, u, v] of p.lines) {
      const start = project([x, y]),
        end = project([u, v])
      stroke(c, start, end, '#10222577', 4)
      stroke(c, start, end, color + 'a0', 2.8)
      stroke(c, start, end, white, 1)
    }
    let b,
      progress = 0
    if (trip) {
      progress = ease(clamp(age / trip.duration))
      b = along([...a, ...points[target]], progress)
      stroke(c, a, b, color, 4)
      stroke(c, a, b, white, 1.5)
    }
    if (mode === 'rest') {
      const dest = points[target]
      c.save()
      c.setLineDash([2, 8])
      c.lineCap = 'round'
      c.lineDashOffset = -t * 20
      stroke(c, a, dest, '#09272a99', 4.5)
      stroke(c, a, dest, '#fff6c7', 2.5)
      c.restore()
      const q = along([...a, ...dest], (0.5 + t * 0.66) % 1)
      glow(c, ...q, 17, gold, 0.75)
      shine(c, ...q, 5)
      for (const beat of preview.beats.at(-1)) {
        const m = project(beat.point)
        const r = 6 + Math.sin(t * 4) * 1.4
        glow(c, ...m, 16, gold)
        shine(c, ...m, r)
      }
    }
    for (const [j, m] of p.motes.entries()) {
      if (trip && trip.events.some((e) => e.t < progress && e.light !== undefined && e.point[0] === m[0]))
        continue
      const [x, y] = project(m)
      sparkle(c, x, y + Math.sin(t * 3 + j) * 2, Math.max(6, size * 0.145), t + j, true)
    }
    for (const [i, m] of p.stars.entries()) sparkle(c, ...project(m), Math.max(7, size * 0.18), t + i)
    if (trip)
      for (const e of trip.events)
        if (progress >= e.t) sparkle(c, ...project(e.point), Math.max(8, size * 0.2), t)
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i],
        visited = path.includes(i),
        active = i === target && (mode === 'rest' || trip)
      const open = visited
        ? i === current && path.length > 1
          ? ease(clamp(s.sinceLanding / 0.52))
          : 1
        : 0
      glow(c, x, y, size * 1.12, '#061820', 0.62)
      if (visited) glow(c, x, y, size * 1.35, color, 0.42)
      if (active) {
        const r = size * (0.68 + 0.045 * Math.sin(4 * t))
        glow(c, x, y, size * 1.65, gold, 0.82)
        c.lineWidth = 2
        c.strokeStyle = '#fff1b0'
        c.beginPath()
        c.arc(x, y, r, 0, TAU)
        c.stroke()
        for (let j = 0; j < 4; j++) {
          const theta = (j * TAU) / 4 + t * 0.43
          shine(c, x + r * Math.cos(theta), y + r * Math.sin(theta), size * 0.108)
        }
      }
      drawFlower(c, { x, y, size, index, time: t, open, lit: active ? 1 : 0, seed: i + index * 10 })
    }
    c.restore()
    let [x, y] = b || a,
      span = size * 1.64,
      angle = 0.1 * Math.sin(2 * t),
      flap = 0.88 - 0.45 * (0.5 + 0.5 * Math.sin(5 * t)) ** 2
    const glass = mode === 'glass',
      departed = path.length - 1 + progress
    const spent = clamp(departed / (points.length - 1))
    if (trip) {
      angle = motion
        ? Math.atan2(points[target][0] - a[0], a[1] - points[target][1]) * Math.sin(progress * Math.PI)
        : 0
      flap = 0.56 + 0.44 * Math.sin(24 * t)
      span *= 1 + 0.25 * Math.sin(progress * Math.PI)
      if (motion && dt > 0) this.burst(x, y, color, 2, 0.28)
    } else if (glass) {
      const up = ease(clamp((age - 0.18) / 1.48))
      x = mix(x, this.w * 0.5, up)
      y = mix(y, this.h * 0.39, up)
      span = mix(span, Math.min(unit * 0.45, 340), up)
      angle *= 1 - up
      flap = 0.96 - 0.17 * Math.sin(t * 5) ** 2
    } else if (mode === 'birth') {
      x = mix(this.w * 0.5, x, coming)
      y = mix(this.h * 0.39, y, coming)
      span = mix(unit * 0.32, span, coming)
    }
    y -= size * (0.48 + 0.062 * Math.sin(3 * t)) * (1 - fading)
    c.save()
    c.globalAlpha = glass ? 1 - ease(clamp((age - 1.74) / 0.77)) : mode === 'birth' ? clamp(age * 4) : 1
    glow(c, x, y, span * 0.76, '#14212b', 0.69)
    glow(c, x, y, span * 0.66, color, 0.48)
    drawWing(c, {
      x,
      y,
      span,
      index,
      time: t,
      angle,
      flap,
      spent,
      lines: s.inherited.lines,
      stars: s.inherited.stars,
    })
    c.restore()
  }
  ending(s, t) {
    const { w, h, c, unit } = this,
      leaving = s.mode === 'leave' || s.mode === 'end'
    const away = s.mode === 'end' ? 1 : leaving ? ease(clamp(s.age / 3.7)) : 0
    const span = Math.min(w * 0.78, h * 0.55, 540),
      x = w * 0.5,
      y = h * (h < 500 ? 0.28 : 0.32)
    const arrival = s.mode === 'finale' ? ease(clamp(s.age / 2.3)) : 1
    const r = span * (0.22 + 0.78 * arrival) * (1 - away * 0.94)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.25 * t,
        dist = (0.68 + away * 1.9) * span
      const u = x + Math.cos(a) * dist,
        v = y + Math.sin(a) * dist * 0.53 - away * h * 0.7
      glow(c, u, v, unit * 0.1, colors[i], 0.36)
      drawWing(c, {
        x: u,
        y: v,
        span: unit * 0.071,
        index: i,
        angle: a + Math.PI * 0.5,
        time: t,
        flap: 0.58 + 0.4 * Math.sin(9 * t + i),
        spent: 0,
        lines: [],
        stars: [],
      })
    }
    const v = y - away * (h * 0.54) + Math.sin(1.64 * t) * r * 0.024
    glow(c, x, v, r * 0.9, '#ffe497', 0.6)
    drawWing(c, {
      x,
      y: v,
      span: r,
      index: 8,
      time: t,
      flap: 0.98 - (leaving ? 0.68 : 0.32) * (0.5 + 0.5 * Math.cos((leaving ? 13 : 4) * t)) ** 2,
      spent: 0,
      angle: 0.045 * Math.sin(t),
      ...s.heir,
    })
    for (let i = 0; i < 50; i++) {
      const a = i * 2.39 + 0.08 * t,
        rad = span * (0.24 + (i % 19) * 0.023)
      c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2.5 + i)
      shine(c, x + Math.cos(a) * rad, v + Math.sin(a) * rad * 0.77, unit * (i % 3 ? 0.005 : 0.013))
    }
    c.globalAlpha = 1
  }
  draw(s, time, dt, motion) {
    const { w, h, c } = this,
      t = motion ? time : 1.8
    drawGarden(c, {
      width: w,
      height: h,
      time: t,
      motion,
      phase: s.phase,
      layout: s.layout,
      path: s.path,
      sinceLanding: s.sinceLanding,
      view: s.view,
    })
    this.shade(s.view)
    if (s.view === 'title') this.title(t, s.index, s.inherited)
    else if (s.view === 'play') this.board(s, t, dt, motion)
    else this.ending(s, t)
    if (motion) this.particles(dt)
    if (s.flash > 0) {
      c.fillStyle = `rgba(255,230,167,${s.flash * 0.26})`
      c.fillRect(0, 0, w, h)
    }
  }
}
