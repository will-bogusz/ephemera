// Each specimen is painted on two tiny plates. The forewing hinges a little
// ahead of the hindwing; the pair on the other side is its mirror image.
export const names = [
  'Honeyveil',
  'Rosy Lace',
  'Kingfisher Blue',
  'Emberwing',
  'Viola',
  'Malachite',
  'Luna',
  'Starling',
  'The Sunkeeper',
]
export const colors = [
  '#ffae34',
  '#ff8ea4',
  '#60d8ff',
  '#ff5b39',
  '#ce91ff',
  '#65ebbb',
  '#cef7b4',
  '#7b9eff',
  '#ffd459',
]
const paints = [
  // inner velvet, shade, scale, light, edge, ocelli
  ['#190f24', '#b32c16', '#fa7419', '#ffce4b', '#fff5bf', '#58cede'],
  ['#441935', '#932051', '#fb598a', '#ffb7a9', '#fff7d5', '#ffce75'],
  ['#081a39', '#202397', '#087eff', '#4de6ff', '#edffff', '#ffce67'],
  ['#270e25', '#950f22', '#f43315', '#ff8b36', '#ffe5a4', '#4decec'],
  ['#221338', '#481486', '#a340ea', '#ff94ed', '#ffdbad', '#8afffa'],
  ['#072129', '#036256', '#18d893', '#c0ff9e', '#ffffc1', '#51bcff'],
  ['#323044', '#4f8882', '#91d8aa', '#e3ffaf', '#fffdda', '#f88da0'],
  ['#100d33', '#200a69', '#342dc0', '#62a4ff', '#fff8e5', '#ff9993'],
  ['#35192c', '#b84716', '#ff9422', '#ffe561', '#fffce1', '#5adadc'],
]
// Coordinates relative to the thorax, painted right side up. The trailing
// edge and tails give each butterfly its own outline even in silhouette.
const shapes = [
  [
    'M1 -4 Q18 -32 48 -46 Q70 -57 87 -57 Q94 -55 89 -43 Q87 -35 83 -33 L83 -28 L77 -19 L77 -15 L71 -8 L70 -4 Q57 14 31 9 L3 4Z',
    'M4 0 Q25 -7 57 -3 Q70 5 65 18 L62 20 Q63 29 56 30 Q56 39 48 39 Q45 47 39 45 Q32 52 26 47 Q20 49 16 43 Q9 42 9 33 L3 12Z',
  ],
  [
    'M2 -3 Q14 -27 48 -44 Q71 -59 80 -44 Q91 -35 84 -20 Q92 -13 79 -5 Q81 9 66 8 Q61 14 45 10 L3 5Z',
    'M2 4 Q28 -10 61 4 Q78 21 65 29 Q68 42 55 41 Q48 56 38 49 Q26 60 20 47 Q8 47 7 32Z',
  ],
  [
    'M1 -6 Q25 -37 57 -45 L82 -48 Q96 -47 91 -27 L87 -15 Q81 2 68 5 L35 11 L2 3Z',
    'M2 1 L62 -2 Q80 17 61 33 Q39 53 17 43 Q7 41 4 21Z',
  ],
  [
    'M2 -6 L28 -34 L53 -50 L69 -48 L91 -58 L86 -36 L91 -30 L79 -20 L80 -11 L69 -9 L65 1 L46 9 L2 5Z',
    'M2 4 L61 -2 L72 19 L63 18 L62 32 L51 30 L55 49 L43 41 L39 52 L27 44 L17 46 L6 30Z',
  ],
  [
    'M1 -5 Q27 -54 61 -56 Q87 -60 86 -36 L82 -31 Q93 -22 80 -15 Q86 -5 71 0 L69 6 Q51 15 3 4Z',
    'M2 1 Q35 -13 63 1 Q82 14 67 28 Q71 42 53 44 Q41 61 23 49 Q8 47 9 31Z',
  ],
  [
    'M2 -5 Q22 -38 59 -48 L91 -51 Q76 -38 87 -24 Q78 -21 80 -11 Q71 -6 72 1 L44 10 L3 5Z',
    'M3 4 L68 -3 Q64 26 55 26 Q49 34 51 42 L41 38 L33 55 L25 43 L15 48 L8 31Z',
  ],
  [
    'M2 -4 Q24 -33 58 -48 Q91 -62 92 -37 L87 -22 Q80 -6 66 -3 Q24 7 2 4Z',
    'M2 0 Q18 -7 58 -3 Q81 9 58 26 Q37 43 40 53 Q44 63 57 64 Q41 72 33 59 Q25 43 14 38 Q7 34 3 18Z',
  ],
  [
    'M2 -3 Q33 -53 79 -59 Q93 -55 89 -46 L82 -32 L85 -27 L74 -15 L78 -12 L60 5 L33 12 L2 4Z',
    'M1 2 L60 -3 Q76 17 56 31 L56 39 L43 36 Q37 56 28 58 L27 43 Q15 48 10 35Z',
  ],
  [
    'M1 -7 Q21 -39 59 -51 Q79 -56 93 -64 L88 -38 L83 -35 L85 -26 L75 -22 L76 -13 L66 -8 L65 -1 Q49 10 3 5Z',
    'M3 0 Q29 -10 61 -1 L68 15 L61 18 L60 28 L51 28 L50 37 L42 36 Q46 57 61 62 Q42 63 32 42 L24 46 L13 40 L7 31Z',
  ],
]
const cache = new Map(),
  tau = Math.PI * 2
function disc(c, x, y, rx, ry, col, a = 0) {
  c.fillStyle = col
  c.beginPath()
  c.ellipse(x, y, rx, ry, a, 0, tau)
  c.fill()
}
function line(c, d, ink, w) {
  c.strokeStyle = ink
  c.lineWidth = w
  c.stroke(typeof d === 'string' ? new Path2D(d) : d)
}
function eye(c, x, y, r, p) {
  for (const [k, color] of [
    [1.13, p[0]],
    [1, p[4]],
    [0.88, p[1]],
    [0.72, p[5]],
    [0.54, p[0]],
  ])
    disc(c, x, y, r * k, r * k * 0.92, color)
  disc(c, x - r * 0.19, y - r * 0.22, r * 0.23, r * 0.18, '#fffde4', -0.55)
}
function plate(index, front, lines, stars) {
  const canvas = document.createElement('canvas')
  canvas.width = 96
  canvas.height = 144
  const c = canvas.getContext('2d', { willReadFrequently: true }),
    p = paints[index],
    h = front ? 0 : 1
  c.translate(0, 71)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const edge = new Path2D(shapes[index][h])
  const g = c.createLinearGradient(4, 0, front ? 79 : 47, front ? -43 : 36)
  for (const [t, col] of [
    [0, p[0]],
    [0.16, p[1]],
    [0.46, p[2]],
    [0.78, p[3]],
    [1, p[2]],
  ])
    g.addColorStop(t, col)
  line(c, edge, p[4], 3.5)
  c.fillStyle = g
  c.fill(edge)
  c.save()
  c.clip(edge)
  const ink = p[0],
    luna = index === 6,
    blue = index === 2,
    thin = luna || blue
  const rays = front
    ? [
        [70, -59],
        [92, -55],
        [93, -40],
        [86, -28],
        [81, -17],
        [72, -6],
        [62, 5],
        [49, 11],
      ]
    : [
        [72, 7],
        [68, 18],
        [61, 28],
        [54, 38],
        [42, 46],
        [31, 50],
        [20, 49],
        [12, 43],
      ]
  const hub = front ? [33, -14] : [21, 14]
  const thick = index === 0 || index === 8 || index === 5
  line(c, edge, ink, luna ? 4 : blue ? 10 : front ? 17 : 14)
  const cell = front
    ? 'M4 -4 Q26 -27 44 -25 Q51 -23 43 -17 L32 -11 L6 0Z'
    : 'M3 6 Q22 7 32 17 Q29 26 22 21 L6 10Z'
  c.fillStyle = p[2]
  c.fill(new Path2D(cell))
  line(c, cell, ink, thin ? 1 : 2.4)
  for (let j = 0; j < rays.length; j++) {
    const [x, y] = rays[j],
      u = j <= 1 ? 8 : j < 5 ? hub[0] : 5,
      v = j <= 1 ? -h * 2 : j < 5 ? hub[1] : 4
    const d = `M${u} ${v} Q${x * 0.73} ${y * 0.6} ${x} ${y}`
    line(c, d, p[4] + '90', thin ? 1.2 : 3.3)
    line(c, d, thin ? ink + '66' : ink, thin ? 0.8 : thick ? 2.45 : 1.6)
  }
  if (index === 3 || index === 5 || index === 7 || index === 1) {
    const ribbon = front ? 'M42 -47 Q72 -19 49 10' : 'M52 -5 Q66 25 8 37'
    line(c, ribbon, ink, index === 5 ? 15 : 10)
    line(c, ribbon, index === 7 ? p[5] : p[3], index === 5 ? 7 : 4)
    if (index === 5) line(c, front ? 'M14 -31 Q49 -21 29 12' : 'M32 -4 Q51 23 7 23', ink, 5)
  }
  if (index === 8 || index === 0 || index === 3) {
    c.fillStyle = ink
    c.fill(
      new Path2D(
        front
          ? 'M56 -52 L96 -73 L97 -30 L76 -16 L63 -24 L68 -38Z'
          : 'M18 40 L34 30 L50 34 L65 13 L77 50 L46 71 L12 57Z',
      ),
    )
  }
  if (front) {
    for (let j = 0; j < 6; j++) {
      const x = 75 - j * 3.6,
        y = -45 + 7 * j
      disc(c, x, y, j < 3 ? 4 : 3, 1.65, ink, -0.68)
      disc(c, x, y, j < 3 ? 3.3 : 2, 1.23, j % 2 ? p[4] : p[5], -0.68)
    }
    if (luna || index === 4 || index === 7) eye(c, 55, -26, luna ? 6 : 9, p)
    if (index === 0 || index === 8)
      for (let j = 0; j < 3; j++) disc(c, 57 + j * 4, -33 + j * 3, 3.6, 1.3, p[4], -0.74)
  } else {
    if ([1, 3, 4, 6, 7, 8].includes(index)) eye(c, 39, index === 6 ? 14 : 19, index === 4 ? 13 : 9, p)
    for (let j = 0; j < 6; j++) {
      const x = 17 + j * 7.5,
        y = 37 - (j - 1.7) ** 2 * 2.12
      disc(c, x, y, 3.3, 2.5, ink)
      disc(c, x, y, 2.3, 1.55, j % 2 ? p[4] : p[5])
    }
  }
  const image = c.getImageData(0, 0, 96, 144),
    d = image.data
  // Etch tiny facets and a dark dither along the thorax. Fixed noise, never
  // regenerated while the sprite is moving.
  let seed = 735 + index
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const n = seed / 4294967296,
      x = (i / 4) % 96
    const k = n > 0.964 ? 1.45 : n < 0.12 ? 0.8 : 0.95 + n * 0.1
    for (let j = 0; j < 3; j++) d[i + j] *= k * (x < 24 && n < 0.35 - x * 0.015 ? 0.45 : 1)
    d[i + 3] = d[i + 3] < 110 ? 0 : 255
  }
  c.putImageData(image, 0, 0)
  if (lines.length) {
    const xx = (x) => 13 + x * (front ? 56 : 38),
      yy = (y) => (front ? -9 - y * 25 : 4 + y * 26)
    c.beginPath()
    for (const [x, y, u, v] of lines) {
      c.moveTo(xx(x), yy(y))
      c.lineTo(xx(u), yy(v))
    }
    c.strokeStyle = '#42214585'
    c.lineWidth = 2
    c.stroke()
    c.strokeStyle = '#fff4bcbc'
    c.lineWidth = 0.83
    c.stroke()
    for (const [x, y] of stars) {
      disc(c, xx(x), yy(y), 2.3, 2.3, ink)
      disc(c, xx(x), yy(y), 1.6, 1.6, '#ffffde')
    }
  }
  c.restore()
  line(c, edge, ink, 1.6)
  const glass = document.createElement('canvas')
  glass.width = 96
  glass.height = 144
  const gc = glass.getContext('2d')
  gc.drawImage(canvas, 0, 0)
  gc.globalCompositeOperation = 'source-in'
  gc.fillStyle = '#daf8f6a8'
  gc.fillRect(0, 0, 96, 144)
  gc.translate(0, 71)
  gc.globalCompositeOperation = 'source-over'
  line(gc, edge, '#f9fbda', 1.45)
  line(gc, cell, '#edfaff', 1.24)
  gc.clip(edge)
  for (const [x, y] of rays) line(gc, `M3 3 Q${x * 0.63} ${y * 0.55} ${x} ${y}`, '#fffde4de', 1)
  for (const x of [9, 38, 46, 80]) line(gc, `M${x - 22} 54 l45 -111`, '#ffffff78', x === 46 ? 6 : 2)
  return { canvas, glass }
}
function plates(index, lines, stars) {
  // The finale shows both the unmarked sunkeeper and its heir at once.
  const key = index * 2 + Number(lines.length > 0)
  let entry = cache.get(key)
  if (!entry || entry.lines !== lines || entry.stars !== stars) {
    entry = {
      lines,
      stars,
      back: plate(index, false, lines, stars),
      front: plate(index, true, lines, stars),
    }
    cache.set(key, entry)
  }
  return entry
}
const blank = []
export function drawWing(c, { x, y, span, index, time, flap, angle, spent, lines, stars }) {
  const { back, front } = plates(index, lines.length ? lines : blank, stars.length ? stars : blank)
  const unit = span / 188,
    ink = paints[index][0],
    fold = 1 - flap
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(unit, unit)
  c.imageSmoothingEnabled = span < 127
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const opacity = c.globalAlpha
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    for (const wing of [back, front]) {
      c.save()
      const tip = wing === front
      c.transform(
        1 - fold * (tip ? 0.83 : 0.71),
        -fold * (tip ? 0.34 : 0.21),
        tip ? -fold * 0.09 : 0,
        1,
        0,
        0,
      )
      if (spent < 1) {
        c.globalAlpha = opacity * (1 - spent ** 1.6)
        c.drawImage(wing.canvas, 0, -71)
      }
      if (spent > 0) {
        c.globalAlpha = opacity * spent
        c.drawImage(wing.glass, 0, -71)
      }
      c.restore()
    }
    const tip = 14 + Math.sin(time * 3 + side) * 1.4
    line(c, `M0 -9 Q3 -25 ${tip} -30`, '#ffefa2', 2.8)
    line(c, `M0 -9 Q3 -25 ${tip} -30`, ink, 1.6)
    disc(c, tip, -30, 1.6, 2.4, ink, 0.7)
    c.restore()
  }
  disc(c, 0, 8, 3.4, 19, '#ffe8a1')
  disc(c, 0, 8, 2.8, 19, ink)
  disc(c, 0, -3, 4.8, 9, ink)
  disc(c, 0, -12, 3.4, 4, ink)
  for (let i = 0; i < 5; i++) disc(c, -0.8, 4 + i * 4, 1.85, 0.74, '#edb66b')
  disc(c, -1, -5, 1.5, 4.6, '#b57444')
  disc(c, -1, -9, 1.4, 1.3, '#fffbd0')
  c.restore()
}
