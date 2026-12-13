// Isometric stonework. A course is one horizontal diamond, with vertical
// faces of equal depth. All drawing units are pixels in the garden atlas.
export function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function polygon(c, color, ...xy) {
  c.fillStyle = color
  c.beginPath()
  c.moveTo(xy[0], xy[1])
  for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1])
  c.closePath()
  c.fill()
}
export function spot(c, x, y, w, h, ink) {
  c.fillStyle = ink
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  c.fill()
}
export function diamond(c, x, y, r, col) {
  polygon(c, col, x - r, y, x, y - r / 2, x + r, y, x, y + r / 2)
}
const sandstone = ['#d9bf81', '#775742', '#ae8351', '#ffebad', '#573f36']
const warm = ['#d6b073', '#614c45', '#947051', '#fce3a3', '#4a3d3d']
const blue = ['#789079', '#283f45', '#4c6559', '#bec68b', '#203539']
const teal = ['#498775', '#143d43', '#2a645d', '#83bd91', '#193c44']
export function block(c, x, y, r, h, p = sandstone) {
  const z = r / 2
  polygon(c, p[4], x - r, y, x, y + z, x + r, y, x + r, y + h + 1, x, y + z + h + 1, x - r, y + h + 1)
  polygon(c, p[1], x - r, y, x, y + z, x, y + z + h, x - r, y + h)
  polygon(c, p[2], x, y + z, x + r, y, x + r, y + h, x, y + z + h)
  diamond(c, x, y, r, p[3])
  diamond(c, x, y - 0.65, r - 0.55, p[0])
  c.fillStyle = p[3]
  c.fillRect(x, y + z, 1, Math.min(3, h))
}
function tendril(c, x, y, len, rng) {
  for (let i = 0; i < len; i++) {
    x += rng() - 0.47
    c.fillStyle = '#133532'
    c.fillRect(x, y + i, 1, 2)
    if (rng() < 0.6) {
      const k = rng() > 0.5 ? 1 : -1
      c.fillStyle = '#174534'
      c.fillRect(x + (k > 0 ? 1 : -3), y + i, 3, 2)
      c.fillStyle = rng() < 0.4 ? '#8aa833' : '#53843d'
      c.fillRect(x + (k > 0 ? 1 : -3), y + i, 2, 1)
    }
  }
}
export function moss(c, x, y, spread, rng, n, lush = false) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2,
      b = Math.sqrt(rng()) * spread
    const u = Math.round(x + Math.cos(a) * b),
      v = Math.round(y + Math.sin(a) * b * 0.4)
    const w = Math.floor(rng() * 3) + 1,
      h = 1 + Math.floor(rng() * (lush ? 5 : 2))
    c.fillStyle = '#123637'
    c.fillRect(u - 1, v - h + 1, w + 1, h + 1)
    c.fillStyle = rng() > 0.4 ? '#36623d' : '#4c7836'
    c.fillRect(u, v - h, w, h)
    c.fillStyle = rng() > 0.36 ? '#95aa41' : '#718f43'
    c.fillRect(u + w - 1, v - h, 1, Math.ceil(h * 0.5))
    if (rng() > 0.86) {
      c.fillStyle = rng() > 0.46 ? '#ffe48a' : '#d79a5c'
      c.fillRect(u + w - 1, v - h - 1, 1, 1)
    }
  }
}
// Bed is anchored precisely at the bottom of the animated flower, including
// in portrait. The dipping roots and rings in the water track its footprint.
export function shrine(c, x, y, r, seed) {
  const rng = random(711 + seed * 83)
  c.save()
  c.translate(x, y)
  c.scale(r / 32, r / 32)
  spot(c, -6, 16, 41, 14, '#04232950')
  spot(c, 0, 17, 35, 12, '#03232d70')
  diamond(c, 0, 15, 34, '#41ae97')
  diamond(c, 0, 14, 33, '#234749')
  block(c, 0, 10, 31, 4, blue)
  block(c, 0, 5, 27, 5, warm)
  for (let i = -1; i <= 1; i += 2) {
    for (let k = 0; k < 3; k++) {
      const u = 5 + 9 * k,
        v = 18 - u * 0.5
      c.fillStyle = '#372f2a'
      c.fillRect(i * u, v, 1, 4)
      c.fillStyle = '#bd9a60'
      c.fillRect(i * u + 1, v, 1, 3)
    }
  }
  block(c, 0, 1, 31, 4, sandstone)
  block(c, 0, -1, 29, 2, blue)
  diamond(c, 0, -1, 25, '#e2bb68')
  diamond(c, 0, -1.5, 23, '#494831')
  diamond(c, 0, -1, 21, '#315440')
  for (let j = 0; j < 4; j++) {
    const a = (j * Math.PI) / 2
    diamond(c, 26 * Math.cos(a), 12.7 * Math.sin(a) - 1, 2.7, '#f5d17d')
  }
  for (let i = 0; i < 5; i++) {
    const u = (i - 2) * 9 + (rng() - 0.5) * 5,
      v = 11 - Math.abs(u) / 2
    if (i !== 2) tendril(c, u, v, 4 + Math.floor(rng() * 13), rng)
    moss(c, u, v - 2, 6, rng, 9)
  }
  moss(c, 0, -1, 19, rng, 61, true)
  for (let i = 0; i < 6; i++) {
    const u = (rng() - 0.5) * 38,
      v = 3 - Math.abs(u) * 0.25
    c.fillStyle = '#cbcc60'
    c.fillRect(u, v, 1, 1)
  }
  c.restore()
}

export function lily(c, x, y, r, flower = false) {
  spot(c, x - 1, y + 2, r + 1, r * 0.52, '#0c4048b0')
  spot(c, x, y, r, r * 0.52, '#225849')
  spot(c, x, y - 1, r - 0.35, r * 0.51, '#658f51')
  spot(c, x - 1, y - 1, r * 0.78, r * 0.39, '#428360')
  polygon(c, '#18484a', x, y - 1, x + r, y - 1, x + r * 0.8, y + r * 0.25)
  c.fillStyle = '#adbc62'
  c.fillRect(x - r * 0.65, y - r * 0.49, Math.max(1, r * 0.64), 1)
  if (!flower) return
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.54,
      dx = Math.sin(a) * r * 0.62,
      h = Math.cos(a) * r * 0.7
    polygon(
      c,
      i % 2 ? '#ffad99' : '#ffe6bc',
      x - 1,
      y - 1,
      x + dx - 2,
      y - h * 0.75,
      x + dx,
      y - h - 1,
      x + dx + 2,
      y - h * 0.75,
      x + 1,
      y - 1,
    )
  }
  c.fillStyle = '#ffd151'
  c.fillRect(x - 1, y - 3, 3, 2)
}

export function paving(c, x, y, n, dir, r, seed, back) {
  const rng = random(seed)
  for (let j = 0; j < n; j++) {
    const u = x + dir * r * j,
      v = y + r * j * 0.5
    const gap = rng() < 0.13
    block(c, u, v + (gap ? 2 : 0), r + 0.4, back ? 7 : 4, gap ? blue : rng() > 0.5 ? sandstone : warm)
    for (let k = 0; k < 9; k++) {
      const tx = (rng() - 0.5) * r * 1.6,
        ty = (rng() - 0.5) * (r - Math.abs(tx))
      c.fillStyle = rng() < 0.5 ? '#4c413b35' : '#fffad364'
      c.fillRect(u + tx, v + ty, 1 + 2 * rng(), 1)
    }
    if (gap || rng() < 0.22) moss(c, u - r * 0.24, v, r * 0.74, rng, 18)
    if (back && rng() < 0.3) tendril(c, u + r * 0.34, v + r * 0.36, 6 + rng() * 9, rng)
  }
}

export function water(c, w, h, top, rng) {
  const depth = c.createLinearGradient(0, top, 0, h)
  for (const [t, ink] of [
    [0, '#9abba0'],
    [0.19, '#3e9989'],
    [0.57, '#206970'],
    [0.82, '#164857'],
    [1, '#0e2e3e'],
  ])
    depth.addColorStop(t, ink)
  c.fillStyle = depth
  c.fillRect(0, top, w, h - top)
  // Submerged paving: courses radiate from the vanishing terrace, broken in
  // places by silt, so the pool has the same axes as the stones above water.
  const tile = Math.max(12, Math.min(28, w / 24))
  for (let j = 0; j < (2 * (h - top)) / tile; j++) {
    for (let i = -1; i < w / (tile * 2) + 1; i++) {
      const x = (i * 2 + (j % 2)) * tile,
        y = top + (j * tile) / 2
      c.globalAlpha = 0.05 + rng() * 0.1
      diamond(c, x, y, tile - 0.75, rng() > 0.3 ? '#99c491' : '#103840')
    }
  }
  c.globalAlpha = 1
  for (let i = 0; i < (w * h) / 230; i++) {
    const x = rng() * w,
      y = top + rng() * (h - top),
      s = 1 + rng() * 11
    c.fillStyle = rng() < 0.5 ? '#b1f1bb13' : '#062a4115'
    c.fillRect(x, y, s, 1 + rng() * 1.5)
  }
  for (let j = 0; j < 4; j++) {
    const x = w * (0.25 + 0.18 * j),
      y = top + (h - top) * (0.2 + j * 0.12)
    const grd = c.createRadialGradient(x, y, 0, x, y, w * 0.2)
    grd.addColorStop(0, j % 2 ? '#71d6b327' : '#c9d27a24')
    grd.addColorStop(1, '#34958000')
    c.fillStyle = grd
    c.fillRect(0, top, w, h - top)
  }
  // A path of reflected light that narrows toward the sun.
  for (let i = 0; i < h * 1.8; i++) {
    const f = rng(),
      y = top + f * (h - top),
      x = w * (0.6 - 0.22 * f) + Math.sin(y * 0.084) * 7 + (rng() + rng() - 1) * w * (0.07 + 0.29 * f)
    c.globalAlpha = (1 - f) * rng() * 0.36
    c.fillStyle = i % 3 ? '#fff49a' : '#aaf3d6'
    c.fillRect(x, y, rng() * 13 + 1, 1 + rng())
  }
  c.globalAlpha = 1
}
