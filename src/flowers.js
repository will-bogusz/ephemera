// The cut of each petal, in a local frame from the throat (0,0) to the lip (0,20).
const cup = [0, 0, -7, 6, -10, 12, -10, 16, -7, 19, -3, 20, 0, 18, 4, 20, 8, 19, 10, 16, 9, 11, 6, 5]
const shell = [0, 0, -8, 6, -10, 12, -9, 16, -7, 16, -6, 19, 0, 20, 5, 19, 8, 16, 10, 16, 10, 12, 8, 8]
const fringe = [0, 0, -6, 8, -9, 11, -10, 18, -6, 16, -4, 20, -1, 17, 3, 20, 5, 16, 9, 18, 10, 12, 7, 9]
const silk = [
  0, 0, -8, 5, -10, 10, -10, 14, -7, 16, -6, 18, -2, 18, 0, 20, 4, 19, 6, 16, 8, 16, 10, 13, 9, 8, 7, 6,
]
const lance = [0, 0, -8, 6, -10, 10, -8, 14, -4, 17, 0, 20, 3, 17, 8, 14, 10, 9, 6, 5]
const sail = [0, 0, -7, 6, -9, 10, -6, 16, -1, 19, 3, 20, 5, 18, 9, 16, 10, 12, 7, 10, 3, 8]
const flame = [0, 0, -7, 4, -10, 9, -6, 14, -5, 17, 0, 20, 2, 16, 6, 17, 9, 11, 7, 7]

// Pigments run from cool outline through the shadow and folds to the sunward edge.
function palette(colors) {
  return colors.split(' ').map((hex) => {
    const c = parseInt(hex, 16)
    return 0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >> 16)
  })
}

// Each whorl: cut, petal count, length, half breadth, turn in radians.
const varieties = [
  {
    // Buttercup
    colors: palette('512236 93351b c95f10 f7910e ffc120 ffe451 fff896 fffff0'),
    rings: [[cup, 6, 18.5, 10, -0.19]],
    eye: 5,
  },
  {
    // Cabbage rose
    colors: palette('4f183b 92204d c33160 f34b7b ff7492 ffa4ac ffd3c8 fff7e5'),
    rings: [
      [shell, 7, 19.5, 9, 0.2],
      [cup, 5, 13, 8, 0.64],
      [shell, 4, 8, 5, 0.06],
    ],
    eye: 3,
  },
  {
    // Cornflower
    colors: palette('211f51 273681 2851bb 2584ec 37bffa 68e2ff b2f8ff f1ffff'),
    rings: [
      [fringe, 10, 20.5, 5.6, 0.01],
      [lance, 9, 10, 3.6, 0.3],
    ],
    eye: 4,
  },
  {
    // Poppy
    colors: palette('41152f 771635 ac1f35 e73928 ff5931 ff884a ffbb72 fff0ad'),
    rings: [[silk, 4, 18.5, 15, 0.58]],
    eye: 6,
  },
  {
    // Clematis
    colors: palette('331949 662789 903fc4 b768ee d38fff e8b2ff ffddfa fffbec'),
    rings: [
      [lance, 6, 22, 8, 0.47],
      [sail, 6, 11, 4, 0.9],
    ],
    eye: 4,
  },
  {
    // Jade lotus
    colors: palette('122a43 07535d 09877d 18b794 48e6ac 83ffbb c5ffd3 fffff0'),
    rings: [
      [lance, 9, 20, 6.5, 0.18],
      [lance, 7, 16, 6, 0.5],
      [lance, 5, 10, 5, 0.09],
    ],
    eye: 4,
  },
  {
    // Moon lily
    colors: palette('2e2854 525084 817eb1 a9acdb d6defb fff7e0 ffffdc ffffff'),
    rings: [
      [lance, 3, 20.5, 7, -0.35],
      [sail, 3, 19.5, 8, 0.7],
    ],
    eye: 3,
  },
  {
    // Periwinkle
    colors: palette('241344 372177 4935b2 5952ed 757cfc 96adff c7dbff f2feff'),
    rings: [[sail, 5, 19.5, 12, -0.07]],
    eye: 3,
  },
  {
    // Sunburst dahlia
    colors: palette('5b1932 9e3021 db4b17 f97617 ffb72a ffdf60 fff7ad fffff3'),
    rings: [
      [flame, 13, 19.5, 4.4, 0],
      [flame, 10, 16, 4, 0.25],
      [lance, 8, 11, 4, 0.02],
    ],
    eye: 5,
  },
]

const greens = palette('0e2026 143534 1b5341 30744b 619449 9cbc54 c9db6b fff6a9')
const moonGreens = palette('10192c 142b39 14434a 246157 3e8771 80b27a a0da9c fffbb9')
const pollen = palette('3e1934 733130 b34f18 e98815 ffc732 fff168 fffaae fffff5')
const tau = 2 * Math.PI
const diameter = 40
const frames = 16

function canvas(w, h) {
  const image = document.createElement('canvas')
  image.width = w
  image.height = h
  return image
}

// Rasterize on the sprite grid, never at the display resolution. No translucent
// seams between facets or softened outlines when a flower is enlarged.
function sprite(w, h, originY, paint) {
  const image = canvas(w, h)
  const ctx = image.getContext('2d')
  const data = ctx.createImageData(w, h)
  const pixels = new Uint32Array(data.data.buffer)
  const origin = w * originY + w / 2
  const crossings = []
  function dot(color, x, y) {
    pixels[origin + Math.round(x) + Math.round(y) * w] = color
  }
  function poly(color, points) {
    let top = h,
      bottom = -h
    for (let i = 1; i < points.length; i += 2) {
      top = Math.min(top, points[i])
      bottom = Math.max(bottom, points[i])
    }
    for (let y = Math.ceil(top); y < bottom; y++) {
      crossings.length = 0
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        const a = points[i + 1],
          b = points[j + 1]
        if (a > y !== b > y) {
          crossings.push(points[i] + ((y - a) / (b - a)) * (points[j] - points[i]))
        }
      }
      if (crossings.length > 2) crossings.sort((a, b) => a - b)
      const row = origin + y * w
      for (let i = 0; i < crossings.length; i += 2) {
        pixels.fill(
          color,
          row + Math.ceil(Math.min(crossings[i], crossings[i + 1])),
          row + Math.ceil(Math.max(crossings[i], crossings[i + 1])),
        )
      }
    }
  }
  function oval(color, x, y, rx, ry) {
    for (let j = Math.ceil(-ry); j <= ry; j++) {
      const half = Math.round(rx * Math.sqrt(1 - (j / ry) ** 2))
      const row = origin + Math.round(x) + (Math.round(y) + j) * w
      pixels.fill(color, row - half, row + half + 1)
    }
  }
  paint({ poly, dot, oval })
  ctx.putImageData(data, 0, 0)
  return image
}

function foliage(variant, g) {
  return sprite(56, 48, 2, ({ poly, dot, oval }) => {
    const bend = variant - 1
    oval(0x44201716, 1, 37, 17, 4)
    oval(0x76201716, 0, 36, 11, 2)
    function leaf(x, y, dx, dy, width, light) {
      const angle = Math.atan2(dy * Math.sign(dx), Math.abs(dx))
      const across = -Math.sin(angle),
        down = Math.cos(angle)
      const blade = (shade, ...path) => {
        for (let i = 0; i < path.length; i += 2) {
          const u = path[i] / 20,
            v = path[i + 1] / 10
          const offset = width * (v - 1.6 * u * (1 - u))
          path[i] = x + dx * u + offset * across
          path[i + 1] = y + dy * u + offset * down
        }
        poly(g[shade], path)
      }
      blade(0, 0, 0, 4, -6, 9, -10, 15, -9, 21, -3, 17, 6, 10, 10, 5, 8)
      blade(2, 1, 0, 6, -5, 15, -7, 20, -3, 15, 5, 8, 8)
      blade(3 + light, 2, 0, 8, -7, 14, -8, 20, -3, 13, -2, 10, 1)
      blade(4 + light, 3, 0, 11, -3, 19, -3, 10, 0, 15, 3, 10, 2)
      blade(5 + light, 7, -6, 12, -8, 17, -6, 12, -5)
    }
    leaf(0, 36, -9, -17 + bend * 3, 3.5, 0)
    leaf(0, 36, 9, -14 - bend * 2, 4, 0)
    leaf(-1, 37, -20, -3, 3.5, 0)
    leaf(0, 37, 19, -1, 3, 0)
    poly(g[0], [-2, 0, 2, 0, 5, 13, 4, 22, 1, 30, 2, 37, -3, 37, -3, 30, 0, 21, 1, 13])
    poly(g[3], [-1, 4, 1, 4, 4, 14, 2, 23, -1, 31, 1, 36, -2, 36, -2, 30, 1, 21, 2, 14])
    poly(g[5], [1, 11, 3, 14, 2, 20, -1, 29, 1, 19])
    leaf(2, 22 + bend, -20 + bend, -9 + 4 * bend, 6 - bend, 1)
    leaf(1, 28, 20 + bend, -14 - 5 * bend, 5 - bend, 1)
    leaf(-1, 36, 14 + bend, -6, 5, 0)
    leaf(0, 36, -15 - bend, -8 + bend, 5, 1)
    leaf(0, 37, 5, -10, 3, 1)
    dot(g[7], -9, 11 + 4 * bend)
    dot(g[6], 12, 16 - 3 * bend)
  })
}

// Fan the petals out of a cupped bud. On the near side they turn edge-on
// before showing their inside. Open outer whorls first, like loosening a knot.
function corolla(index, step) {
  const { colors: c, rings, eye } = varieties[index]
  const open = step / frames
  return sprite(48, 48, 24, ({ poly, dot, oval }) => {
    const petals = []
    for (let layer = 0; layer < rings.length; layer++) {
      const [cut, count, length, breadth, turn] = rings[layer]
      const spread = Math.max(0, (open - layer * 0.12) / (1 - layer * 0.12))
      for (let i = 0; i < count; i++) {
        const angle = turn + (tau * i) / count
        const side = Math.sin(angle),
          axis = Math.cos(angle)
        const reach = length - 0.65 * Math.sin(5.27 * (i + layer))
        const width = Math.min(breadth, 9) * (1 - spread) + breadth * spread
        const lift = 1 - spread
        const points = []
        const paint = (color, shape, scale = 1, shift = 0, drop = 0) => {
          for (let k = 0; k < shape.length; k += 2) {
            const v = (shape[k + 1] / 20) * scale
            const r = v * (reach * spread + (37 - 28 * v) * lift * (1 - layer * 0.18))
            const w = ((shape[k] * scale + shift) * width) / 10
            points[k] = axis * r - side * w
            points[k + 1] =
              (side * r + axis * w) * (0.81 - 0.25 * lift) +
              (11 - (22 + layer) * v) * lift +
              spread * (1 - 2 * v * v) +
              drop
          }
          points.length = shape.length
          poly(color, points)
        }
        const draw = () => {
          const sun = axis + side < -0.2 ? 1 : 0
          paint(c[0], cut, 1.04, 0, 1)
          paint(c[2 + sun], cut)
          paint(c[4 + sun], cut, 0.94, -0.25)
          paint(c[3], cut, 0.72, 1.3)
          paint(c[2], cut, 0.51, 0)
          paint(c[1], [0, 0, -6, 8, -2, 6, 0, 11, 2, 6, 6, 9, 4, 4])
          paint(c[5 + sun], [-5, 8, -7, 13, -5, 16, -1, 18, -2, 15, 0, 12, -4, 14])
          paint(c[6 + sun], [-5, 14, -5, 16, -2, 18, 0, 17, -3, 16])
          paint(c[4 + sun], [0, 4, 2, 12, 5, 15, 3, 10])
        }
        petals.push({ draw, depth: side + layer * (spread * 3 - 1) })
      }
    }
    petals.sort((a, b) => a.depth - b.depth)
    if (step < frames) oval(c[2], 0, -3, 11 * (1 - open), 11 * (1 - open))
    for (const petal of petals) petal.draw()
    const sepal = 1 - Math.min(1, open * 2)
    if (sepal > 0) {
      const g = index >= 6 ? moonGreens : greens
      for (const side of [-1, 1]) {
        const x = side * sepal
        poly(g[1], [0, 13, x * 9, 10, x * 13, 3, x * 7, 8, 0, 10])
        poly(g[4], [0, 11, x * 8, 10, x * 12, 4, x * 6, 9])
        poly(g[6], [x * 6, 10, x * 11, 5, x * 8, 9])
      }
    }
    if (open > 0.38) {
      const r = eye * Math.min(1, (open - 0.38) * 2)
      const y = Math.round(-4 * (1 - open))
      const dark = index === 2 || index === 3
      const seed = dark ? varieties[7].colors : pollen
      oval(c[0], 0, y + 1, r + 1, r * 0.8 + 1)
      oval(seed[1], 0, y, r, r * 0.82)
      oval(seed[dark ? 0 : 3], 0, y - 1, r * 0.65, r * 0.55)
      for (let i = 0; i < 11; i++) {
        const a = (i * tau) / 11
        const radius = r * (index === 6 ? 1.9 : 1.06)
        const x = Math.cos(a) * radius,
          z = y + Math.sin(a) * radius * 0.78
        dot(pollen[2], x, z + 1)
        dot(pollen[5 + (i % 3)], x, z)
      }
      dot(pollen[7], -1, y - 2)
      dot(pollen[5], 1, y - 1)
      dot(pollen[4], 0, y + 1)
    }
  })
}

function glow(color) {
  const image = canvas(80, 80)
  const ctx = image.getContext('2d')
  const tint = `${color & 255},${(color >> 8) & 255},${(color >> 16) & 255}`
  const halo = ctx.createRadialGradient(40, 40, 0, 40, 40, 40)
  halo.addColorStop(0, `rgba(${tint}, .82)`)
  halo.addColorStop(0.38, `rgba(${tint}, .44)`)
  halo.addColorStop(1, `rgba(${tint}, 0)`)
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, 80, 80)
  return image
}

const stems = []
const heads = varieties.map(() => [])
const halos = []

export function drawFlower(ctx, { x, y, size, index, time, open, lit, seed }) {
  const style = Math.floor(Math.abs(seed * 17))
  const variant = style % 3
  const step = Math.round(open * frames)
  const stem = (stems[variant + (index >= 6 ? 3 : 0)] ??= foliage(
    variant,
    index >= 6 ? moonGreens : greens,
  ))
  const head = (heads[index][step] ??= corolla(index, step))
  const breeze = Math.sin(time * 1.58 + seed * 7.3)
  const pulse = Math.sin(time * 3.3 + seed)
  const unit = size / diameter
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(unit, unit)
  ctx.imageSmoothingEnabled = false
  ctx.save()
  ctx.transform(style % 2 ? -1 : 1, 0, 0.12 * Math.sin(seed * 17) - 0.03 * breeze, 1, 1.1 * breeze, 0)
  ctx.drawImage(stem, -28, -2)
  ctx.restore()
  ctx.translate(1.1 * breeze, 0.4 * pulse)
  const alpha = ctx.globalAlpha
  if (lit > 0) {
    const halo = (halos[index] ??= glow(varieties[index].colors[5]))
    ctx.globalAlpha = alpha * lit * (0.8 + 0.2 * pulse)
    ctx.drawImage(halo, -40, -40)
    ctx.globalAlpha = alpha
  }
  ctx.drawImage(head, -24, -24)
  if (pulse > 0.54) {
    ctx.globalAlpha = alpha * (pulse - 0.54) * 2
    ctx.fillStyle = '#fffde5'
    const sx = -7 - 3 * open,
      sy = -8 - 2 * open
    ctx.fillRect(sx - 1, sy, 3, 1)
    ctx.fillRect(sx, sy - 2, 1, 5)
  }
  ctx.restore()
}
