import { arcade, column } from './arcade.js'
import { tree, thicket } from './grove.js'
import { valley } from './valley.js'
import { block, diamond, lily, moss, paving, polygon, random, shrine, spot, water } from './stone.js'

const { sin, cos, PI, abs } = Math,
  tau = 2 * PI
function surface(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}

// Hand-tinted tonal ramps for the four hours. Keep some of the source hue
// so moss, water and limestone are still distinguishable in moonlight.
const inks = [
  null,
  [
    [12, 21, 40],
    [45, 41, 65],
    [109, 65, 86],
    [202, 105, 87],
    [255, 165, 95],
    [255, 238, 170],
  ],
  [
    [4, 9, 30],
    [12, 26, 58],
    [22, 55, 90],
    [42, 82, 118],
    [91, 139, 176],
    [196, 226, 244],
  ],
  [
    [20, 29, 52],
    [44, 67, 82],
    [109, 133, 139],
    [201, 159, 144],
    [255, 204, 157],
    [255, 252, 217],
  ],
]
function grade(image, phase) {
  if (!phase) return image
  const canvas = surface(image.width, image.height),
    c = canvas.getContext('2d')
  c.drawImage(image, 0, 0)
  const paint = c.getImageData(0, 0, canvas.width, canvas.height),
    d = paint.data,
    ramp = inks[phase]
  const keep = [1, 0.38, 0.23, 0.49][phase]
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    const l = d[i] * 0.29 + d[i + 1] * 0.58 + d[i + 2] * 0.13,
      v = l / 51.01,
      j = v | 0,
      f = v - j
    for (let k = 0; k < 3; k++)
      d[i + k] = ramp[j][k] * (1 - f) + ramp[j + 1][k] * f + (d[i + k] - l) * keep
  }
  c.putImageData(paint, 0, 0)
  return canvas
}
function sample(c, images, phase) {
  const a = Math.floor(phase),
    mix = phase - a
  images[a] ??= grade(images[0], a)
  c.drawImage(images[a], 0, 0)
  if (mix) {
    images[a + 1] ??= grade(images[0], a + 1)
    c.globalAlpha = mix
    c.drawImage(images[a + 1], 0, 0)
    c.globalAlpha = 1
  }
}
function radiance(c, x, y, r, ink, strength) {
  const fade = c.createRadialGradient(x, y, 0, x, y, r)
  fade.addColorStop(0, ink)
  fade.addColorStop(1, ink + '00')
  c.fillStyle = fade
  c.globalAlpha = strength
  c.fillRect(x - r, y - r, r * 2, r * 2)
  c.globalAlpha = 1
}
function lamp(c, x, y, size) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  block(c, 0, 0, 11, 4)
  block(c, 0, -14, 5, 14)
  block(c, 0, -17, 9, 3)
  block(c, 0, -30, 6, 12, ['#ffe4a2', '#bc532e', '#ffb039', '#ffef9d', '#804533'])
  c.fillStyle = '#713e31'
  c.fillRect(-6, -30, 1, 12)
  c.fillRect(-0.6, -28, 1.4, 12)
  c.fillRect(5, -30, 1, 12)
  block(c, 0, -32, 10, 2)
  block(c, 0, -35, 7, 3)
  block(c, 0, -38, 4, 3)
  diamond(c, 0, -41, 2, '#f6d18e')
  c.restore()
}
function garden(w, h) {
  const image = surface(w, h),
    c = image.getContext('2d'),
    rng = random(9871)
  const tall = h > w * 1.14,
    mid = w / 2,
    u = Math.min(w / 460, h / 480, 1.15)
  const crest = h * (tall ? 0.165 : 0.134),
    arm = Math.min(0.39 * w, h * 0.69),
    reach = arm * 0.5
  const left = mid - arm,
    right = mid + arm,
    foot = crest + reach
  const floor = new Path2D()
  floor.moveTo(0, foot)
  floor.lineTo(left, foot)
  floor.lineTo(mid, crest)
  floor.lineTo(right, foot)
  floor.lineTo(w, foot)
  floor.lineTo(w, h)
  floor.lineTo(0, h)
  floor.closePath()
  const lamps = []
  valley(c, w, Math.ceil(foot + 24))
  // Fern banks behind the arcade, silhouetted through the openings.
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const dx = arm * (0.12 + i * 0.103)
      thicket(c, mid + dir * dx, crest + dx * 0.5 + 15 * u, (0.45 + 0.57 * rng()) * u, 133 + i + dir * 83)
    }
  }
  c.save()
  c.clip(floor)
  water(c, w, h, crest, rng)
  for (const dir of [-1, 1]) {
    // Arch shadows lie in the pool, never painted over the flower heads.
    const x = mid + dir * arm
    polygon(c, '#102d3840', mid, crest, x, foot, x - dir * 44 * u, foot + 22 * u, mid, crest + 42 * u)
    polygon(c, '#07263740', mid, crest, x, foot, x - dir * 18 * u, foot + 10 * u, mid, crest + 20 * u)
    for (let j = 0; j < 80; j++) {
      const t = rng() * arm,
        y = crest + t * 0.5 + rng() * 36 * u
      c.fillStyle = '#85d6ac49'
      c.fillRect(mid + dir * t, y, rng() * 12 + 1, 1)
    }
  }
  c.restore()
  // The coping, lintels, flags under the water and the flower pedestals
  // share the same 2:1 axes. Only the number of courses changes on rotation.
  const steps = Math.ceil(arm / (18 * u)),
    r = arm / steps
  for (const dir of [-1, 1]) {
    const side = dir > 0 ? 1 : 0
    paving(c, mid, crest - 5 * u, steps + 1, dir, r, 231 + side, true)
    const x = mid + dir * arm
    const span = arm * (tall ? 0.82 : 0.78),
      a = span / 224
    arcade(c, x, foot - 6 * u, -dir, a, side ? 48 : 7)
    // Smaller ruined abutments on either side of the central spillway.
    const spill = arm - span
    for (let j = 0; j < 3; j++) {
      const t = spill * (0.13 + 0.29 * j)
      block(c, mid + dir * t, crest + t * 0.5 - 10 * u, spill * 0.24, 7 * u)
    }
    const lu = mid + dir * spill,
      lv = crest + spill * 0.5 - 8 * u
    lamp(c, lu, lv, u * 0.83)
    lamps.push([lu, lv - 19 * u])
    for (let j = 0; j < 8; j++) {
      const k = rng() * arm
      moss(c, mid + dir * k, crest + k * 0.5 + 3 * u, rng() * 10 * u + 2, rng, 16, true)
    }
    // Trees and side abutments bridge the cut between the back and front.
    for (let k = 0; k < 6; k++)
      thicket(
        c,
        x + dir * (k - 1) * 24 * u,
        foot + u * (9 + rng() * 27),
        (0.82 + rng() * 0.56) * u,
        side * 65 + k * 9,
      )
    const tx = dir < 0 ? Math.max(-12, left - 55 * u) : Math.min(w + 12, right + 55 * u)
    tree(c, tx, foot + 27 * u, -dir, (tall ? 1.13 : 1) * u, side ? 32 : 77)
    thicket(c, tx + dir * 7 * u, foot + 33 * u, u * 0.72, 115 + side)
    // Continuous shoreline on tall phones: vary the overhang, not the
    // distance between bushes, so the bank doesn't break into floating rows.
    if (tall) {
      for (let j = 0; j < 25; j++) {
        const v = foot + (j * (h - foot)) / 24
        thicket(
          c,
          (dir < 0 ? 0 : w) + dir * u * (27 + 8 * sin(j * 0.73)),
          v,
          u * (0.8 + 0.12 * cos(j * 0.82)),
          35 + j + side * 19,
        )
      }
    }
    for (let k = 0; k < 13; k++) {
      const f = (k + 0.31 * sin(k * 4.26 + side * 2)) / 12,
        cx = (dir < 0 ? 0 : w) + dir * 6 * u + sin(k * 2.6) * 9 * u
      thicket(
        c,
        cx,
        foot + f * (h - foot) + rng() * 14 * u,
        u * (0.46 + rng() * 0.64),
        39 + k + side * 86,
      )
    }
    for (let j = 0; j < 7; j++) {
      const f = rng(),
        xx = (dir < 0 ? 0 : w) - dir * (14 + rng() * 32) * u,
        yy = foot + (h - foot) * f
      for (let k = 0; k < 4; k++)
        lily(c, xx + rng() * 20 * u, yy + 12 * rng() * u, (3 + rng() * 7) * u, j % 3 === 1 && k === 2)
    }
  }
  // Near parapet bends around a stair descending into the water. Keep
  // both banks clear of the last playable row, especially on a narrow phone.
  const front = h * (tall ? 0.837 : 1.06),
    edge = Math.min(arm, h * 0.61)
  const lip = Math.round(edge / (19 * u)),
    step = edge / lip
  for (const dir of [-1, 1]) {
    const x = mid + dir * edge,
      y = front - edge * 0.5
    for (let j = 0; j < 6; j++) {
      const f = rng() * edge
      lily(c, mid + dir * f, front - f * 0.5 - (18 + rng() * 21) * u, (5 + rng() * 7) * u, j === 2)
    }
    for (let j = 0; j < 4; j++) paving(c, x, y + j * step, lip + 1, -dir, step, 246 + j + dir, false)
    for (let j = 0; j < 6; j++) {
      const k = rng() * edge
      moss(c, mid + dir * k, front - k * 0.5, rng() * 17 * u, rng, 26, true)
    }
    const px = mid + dir * edge,
      py = y + step * 1.42
    column(c, px, py, u * (dir === 1 ? 0.91 : 0.73), dir === 1 ? 17 : 42)
    lamp(c, px - dir * step * 1.42, py + 0.7 * step, u)
    lamps.push([px - dir * step * 1.42, py + 0.7 * step - 23 * u])
    for (let j = 0; j < 13; j++) {
      const delta = (edge * 1.45 * j) / 12
      thicket(
        c,
        mid + dir * delta,
        front - 0.5 * delta + (60 + rng() * 32) * u,
        u * (0.86 + rng() * 0.67),
        283 + j * 3 + dir,
      )
    }
  }
  // A dark recess between the ivy and the lower edge of the frame.
  if (tall) {
    const base = front + 26 * u
    const deep = c.createLinearGradient(0, base, 0, h)
    deep.addColorStop(0, '#09283100')
    deep.addColorStop(1, '#081c2c')
    c.fillStyle = deep
    c.fillRect(0, base, w, h - base)
  }
  for (let i = 0; i < w / (50 * u) + 2; i++) {
    thicket(c, i * 50 * u, h + (6 + rng() * 26) * u, u * (1 + rng()), i + 39)
  }
  return { images: [image], lamps, floor, crest, u, front }
}

function koi(c, x, y, dir, angle, t, u, col) {
  c.save()
  c.translate(x, y)
  c.scale(dir * u, 0.55 * u)
  c.rotate(angle)
  c.globalAlpha = 0.42
  const flex = sin(5 * t) * 3
  polygon(c, col, -6, 0, -16, flex - 4, -14, flex, -16, flex + 4)
  spot(c, 0, 0, 10, 3.4, col)
  spot(c, 4, -1, 4, 1.8, '#ffd993')
  spot(c, -2, 1, 3, 1.8, '#f67631')
  c.fillStyle = '#142f3a'
  c.fillRect(7, -2, 1, 1)
  c.restore()
}
function breeze(c, w, h, env, t, phase) {
  const night = Math.max(0, 1 - abs(phase - 2)),
    dusk = Math.max(0, 1 - abs(phase - 1)),
    u = env.u
  c.save()
  c.clip(env.floor)
  for (let i = 0; i < 5; i++) {
    const a = t * 0.094 + 4.7 * i
    koi(
      c,
      w * (0.49 + 0.37 * sin(a)),
      h * (0.59 + 0.13 * cos(a * 0.8 + i)),
      cos(a) > 0 ? 1 : -1,
      0.6 * cos(a * 1.6),
      t + i,
      u,
      i % 2 ? '#ff7734' : '#f5d998',
    )
  }
  for (let i = 0; i < 170; i++) {
    const a = i * 425.366,
      x = (a + sin(i * 26 + t) * 5) % w,
      y = h * (0.15 + 0.76 * ((i * 1.618) % 1))
    c.globalAlpha = 0.43 * (0.5 + 0.5 * sin(i * 9.3 + t * 2.2)) ** 3
    c.fillStyle = i % 3 ? '#c4ffe2' : '#ffed98'
    c.fillRect(x, y, 1 + abs(sin(i + t * 0.4)) * 8 * u, 0.9)
  }
  c.restore()
  c.save()
  c.globalCompositeOperation = 'lighter'
  const sun = night > 0.65 ? '#94beff' : dusk > 0.5 ? '#ff994c' : '#ffe48b'
  radiance(c, w * 0.6, h * 0.1, h * 0.5, sun, 0.21 - night * 0.1)
  for (let i = 0; i < 7; i++) {
    const x = w * 0.61 + (i - 3) * w * 0.034 + sin(t * 0.34 + i) * 4
    const gx = c.createLinearGradient(x, 0, x - h * 0.47, h * 0.68)
    gx.addColorStop(0, sun)
    gx.addColorStop(1, sun + '00')
    c.globalAlpha = (0.032 + 0.027 * sin(t * 0.37 + i)) * (1 - night * 0.76)
    polygon(
      c,
      gx,
      x,
      0,
      x + (i % 3 === 0 ? 19 : 6) * u,
      0,
      x - h * 0.47 + 28 * u,
      h * 0.67,
      x - h * 0.5,
      h * 0.67,
    )
  }
  for (const [x, y] of env.lamps)
    radiance(
      c,
      x,
      y,
      39 * u,
      '#ffa140',
      (0.18 + 0.54 * night + dusk * 0.3) * (0.9 + 0.1 * sin(t * 5 + x)),
    )
  for (let i = 0; i < 42; i++) {
    const x = w * (0.5 + 0.47 * sin(i * 7.2)) + u * 9 * sin(t * 0.8 + i),
      y = h * (0.47 + 0.39 * cos(i * 3.8)) + u * 11 * cos(i + t * 0.63)
    const lum = (0.5 + 0.5 * sin(i * 7.3 + t * 1.6)) ** 3
    if (lum > 0.18) {
      radiance(c, x, y, 8 * u, '#ffd371', lum * (0.18 + night * 0.39))
      c.globalAlpha = lum
      c.fillStyle = '#fffbc4'
      c.fillRect(x, y, 1.3 * u, 1.3 * u)
    }
  }
  c.restore()
  c.save()
  for (let i = 0; i < 26; i++) {
    const a = t * 0.72 + i * 47.2,
      x = ((w * 1.8 + i * 76.55 - ((t * 10 * u) % (w + 40)) + sin(a) * 17 * u) % (w + 40)) - 15,
      y = ((i * 55.6 + t * (8 + (i % 5)) * u) % (h + 20)) - 10
    c.globalAlpha = 0.64
    c.fillStyle = i % 3 ? '#ffd77b' : '#ff957a'
    c.fillRect(x, y, (1 + 2 * abs(sin(a))) * u, 1.6 * u)
  }
  c.restore()
}

let scenery
export function drawGarden(c, { width, height, time, phase, motion, layout, view, path, sinceLanding }) {
  const ratio = Math.max(1, width / 1000, height / 640, Math.min(width, height) / 480)
  const w = Math.round(width / ratio),
    h = Math.round(height / ratio)
  if (!scenery || scenery.w !== w || scenery.h !== h) scenery = { w, h, ...garden(w, h) }
  const t = motion ? time : 2
  c.save()
  c.imageSmoothingEnabled = false
  c.scale(width / w, height / h)
  sample(c, scenery.images, phase)
  breeze(c, w, h, scenery, t, phase)
  if (view === 'play') {
    if (scenery.layout !== layout) {
      const stamp = surface(w, h),
        ctx = stamp.getContext('2d')
      const size = layout.size / ratio
      const stones = layout.points
        .map(([x, y], i) => [(x * w) / width, (y * h) / height + size * 0.96, i])
        .sort((a, b) => a[1] - b[1])
      for (const [x, y, i] of stones) shrine(ctx, x, y, size * 0.87, i)
      scenery.stones = stones
      scenery.layout = layout
      scenery.beds = [stamp]
    }
    const radius = layout.size / ratio
    for (const [x, y, i] of scenery.stones) {
      const f = (t * 0.4 + i * 0.28) % 1
      const visited = path.includes(i)
      c.globalAlpha = (visited ? 0.57 : 0.3) * (1 - f)
      c.strokeStyle = visited ? '#ffdc81' : '#aef0ca'
      c.lineWidth = 0.82
      c.beginPath()
      c.ellipse(x, y + 0.39 * radius, radius * (1 + f * 0.7), radius * (0.43 + f * 0.24), 0, 0, tau)
      c.stroke()
    }
    c.globalAlpha = 1
    sample(c, scenery.beds, phase)
    c.globalCompositeOperation = 'lighter'
    for (const [x, y, i] of scenery.stones) {
      if (!path.includes(i)) continue
      const v = y + 0.59 * radius
      radiance(c, x, v, radius * 0.36, '#ffad39', 0.4 + 0.085 * sin(t * 3 + i))
      diamond(c, x, v, radius * 0.086, '#ffdd7a')
      if (motion && i === path.at(-1) && sinceLanding < 1.4) {
        const ripple = 1 - (1 - sinceLanding / 1.4) ** 2
        c.globalAlpha = (1 - ripple) * 0.66
        c.beginPath()
        c.ellipse(
          x,
          y + 0.38 * radius,
          radius * (1 + 1.5 * ripple),
          radius * (0.47 + 0.75 * ripple),
          0,
          0,
          tau,
        )
        c.strokeStyle = '#ffd585'
        c.stroke()
        c.globalAlpha = 1
      }
    }
  }
  c.restore()
}
