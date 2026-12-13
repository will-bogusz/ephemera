// Hand-pixeled old-growth trees and foreground thickets, day palette.
// Every sprite is rasterised once per (kind, dir, seed) into a 1:1 pixel buffer,
// lit from the upper right, then blitted with nearest-neighbour scaling.

const rgb = (h, a = 255) => ((a << 24) | ((h & 255) << 16) | (h & 0xff00) | ((h >> 16) & 255)) >>> 0
const BARK = [
  0x0c1518, 0x121f23, 0x19292b, 0x223330, 0x2e3d37, 0x3f473e, 0x545246, 0x6d6150, 0x88725d, 0xa3846c,
  0xbc9880, 0xd4b097, 0xe6c8ae,
].map((c) => rgb(c))
const LEAF = [
  0x0a1b1f, 0x0f2629, 0x15342f, 0x1c4332, 0x275335, 0x376434, 0x4e7830, 0x698d2b, 0x88a228, 0xa9b52c,
  0xc7c63e, 0xe0d866, 0xf2e9a0,
].map((c) => rgb(c))
const MOSS = [0x17302a, 0x22432c, 0x33592d, 0x4c712c, 0x6c8a2a, 0x90a12c, 0xb3b53c, 0xd0cb62].map((c) =>
  rgb(c),
)
const IVY = [0x0b2125, 0x12302f, 0x1b4234, 0x295737, 0x3d6d37, 0x5a8636, 0x83a03e].map((c) => rgb(c))
const JEWELS = [
  [0x4a1438, 0x8a2059, 0xc6417f, 0xee86ad], // fuchsia
  [0x2a1d52, 0x4c3590, 0x7a5cc4, 0xb59ce8], // violet
  [0x142c5a, 0x24529a, 0x4686d0, 0x93c4f0], // sapphire
  [0x5e2420, 0xa33f2e, 0xdb6c48, 0xf6ac86], // coral
  [0x5a3a12, 0xa66f1c, 0xdcab36, 0xf6dc78], // topaz
  [0x5a2a3a, 0x95506a, 0xc98a98, 0xecc0c2], // dusty rose
].map((r) => r.map((c) => rgb(c)))
const HEART = [rgb(0x3a2410), rgb(0xd29a2a), rgb(0xf7e08a)]
const SHADOW = rgb(0x0b1d22, 120)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47)
const L = (() => {
  const v = [0.62, -0.56, 0.55],
    m = Math.hypot(...v)
  return v.map((x) => x / m)
})()

const cache = new Map()
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

function rand(seed) {
  let s = (seed * 2654435761) >>> 0 || 1
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function hash(x, y, s) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function noise(x, y, s) {
  const ix = Math.floor(x),
    iy = Math.floor(y),
    fx = x - ix,
    fy = y - iy
  const u = fx * fx * (3 - 2 * fx),
    v = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy, s),
    b = hash(ix + 1, iy, s),
    c = hash(ix, iy + 1, s),
    d = hash(ix + 1, iy + 1, s)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
const fbm = (x, y, s) => noise(x, y, s) * 0.65 + noise(x * 2.1, y * 2.1, s + 7) * 0.35

function buffer(w, h, ox, oy, dir) {
  const canvas =
    typeof OffscreenCanvas != 'undefined'
      ? new OffscreenCanvas(w, h)
      : Object.assign(document.createElement('canvas'), { width: w, height: h })
  const g = canvas.getContext('2d'),
    img = g.createImageData(w, h)
  return {
    canvas,
    g,
    img,
    w,
    h,
    ox,
    oy,
    dir,
    px: new Uint32Array(img.data.buffer),
    kind: new Uint8Array(w * h),
  }
}
function put(B, x, y, c, k = 1) {
  x |= 0
  y |= 0
  if (x < 0 || y < 0 || x >= B.w || y >= B.h) return
  B.px[y * B.w + x] = c
  B.kind[y * B.w + x] = k
}
const kindAt = (B, x, y) => (x < 0 || y < 0 || x >= B.w || y >= B.h ? 0 : B.kind[(y | 0) * B.w + (x | 0)])
const pick = (ramp, v, x, y) =>
  ramp[clamp(Math.floor(v + BAYER[(y & 3) * 4 + (x & 3)] * 0.9 + 0.5), 0, ramp.length - 1)]
const tone = (ramp, t) => ramp[clamp(Math.round(t), 0, ramp.length - 1)]
// local sprite coordinates -> buffer pixels (mirrored by dir so the sun never flips)
const at = (B, lx, ly) => [B.ox + B.dir * lx, B.oy + ly]

// Tapered tube along a polyline; shader receives a per-pixel normal and the tube's own frame.
function tube(B, pts, radii, shade) {
  const n = pts.length,
    acc = [0]
  for (let i = 1; i < n; i++)
    acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9
  pts.forEach(([x, y], i) => {
    const r = radii[i] + 1
    x0 = Math.min(x0, x - r)
    x1 = Math.max(x1, x + r)
    y0 = Math.min(y0, y - r)
    y1 = Math.max(y1, y + r)
  })
  x0 = Math.max(0, x0 | 0)
  y0 = Math.max(0, y0 | 0)
  x1 = Math.min(B.w - 1, Math.ceil(x1))
  y1 = Math.min(B.h - 1, Math.ceil(y1))
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5,
        py = y + 0.5
      let best = 1.0001,
        cx,
        cy,
        r,
        a,
        tx,
        ty
      for (let i = 0; i < n - 1; i++) {
        const [ax, ay] = pts[i],
          [bx, by] = pts[i + 1],
          dx = bx - ax,
          dy = by - ay,
          ll = dx * dx + dy * dy || 1
        const t = clamp(((px - ax) * dx + (py - ay) * dy) / ll, 0, 1)
        const qx = ax + dx * t,
          qy = ay + dy * t,
          rr = radii[i] + (radii[i + 1] - radii[i]) * t
        const q = Math.hypot(px - qx, py - qy) / rr
        if (q < best) {
          best = q
          cx = qx
          cy = qy
          r = rr
          a = acc[i] + (acc[i + 1] - acc[i]) * t
          const m = Math.sqrt(ll)
          tx = dx / m
          ty = dy / m
        }
      }
      if (best > 1) continue
      const nx = (px - cx) / r,
        ny = (py - cy) / r
      shade(x, y, nx, ny, clamp(tx * ny - ty * nx, -1, 1), a, r, best)
    }
}

function barkShader(B, o) {
  return (x, y, nx, ny, side, a, r, q) => {
    const th = Math.asin(side),
      wob = noise(a * 0.05, th * 1.5, o.seed) * 2.2
    const fl = Math.sin(th * o.flutes + a * o.twist + o.ph + wob)
    if (q > 0.9 && fl < -0.25 && q > 1 - (-0.25 - fl) * 0.16) return // furrows notch the silhouette
    const ly = y - B.oy
    if (o.ground != null && ly > o.ground + 7 * Math.sqrt(Math.max(0, 1 - nx * nx))) return // 2:1 ellipse where trunk meets soil
    const ridge = Math.sin(
      th * o.flutes * 3 +
        a * o.twist * 1.4 +
        o.ph * 3 +
        wob * 2 +
        noise(a * 0.12, th * 3, o.seed + 3) * 3,
    )
    const mx = nx + fl * 0.42 * o.flute,
      my = ny
    const mz = Math.sqrt(Math.max(0, 1 - mx * mx - my * my))
    const lit = mx * L[0] + my * L[1] + mz * L[2]
    let v = 0.18 + 0.52 * lit + fl * 0.07 * (lit > 0 ? 1 : 0.4)
    if (fl < -0.55) v -= 0.1 + (-0.55 - fl) * 0.8 // deep furrow between flutes
    if (ridge > 0.7) v += lit > 0.15 ? 0.1 : -0.08 // fine stringy bark
    v += (fbm(th * 7 + o.seed, a * 0.07, o.seed) - 0.5) * 0.3 * (0.4 + Math.max(0, lit))
    v *= o.shadeAt ? o.shadeAt(ly) : 1
    const dap = noise(x * 0.14, y * 0.09, o.seed + 31)
    if (dap > 0.7 && lit > 0.05) v += (dap - 0.7) * 1.8
    if (q > 0.86 && lit < 0.25) v -= 0.1 // rim occlusion keeps the silhouette readable without an outline
    // moss: caps on upward faces, cushions in furrows on the cool side
    const m = fbm(x * 0.12, y * 0.16, o.seed + 9)
    const mossy =
      o.moss &&
      ((my < -0.35 && m > 0.58 - o.moss * 0.08) ||
        (mx < -0.15 && fl < -0.2 && m > 0.6 - smooth(-60, 0, ly) * 0.12))
    if (mossy) {
      put(B, x, y, pick(MOSS, 0.4 + (v + (my < -0.35 ? 0.15 : 0)) * 6.5, x, y), 4)
      return
    }
    put(B, x, y, pick(BARK, v * 12.4, x, y), 1)
  }
}

function bezier(p, steps) {
  const out = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      u = 1 - t
    if (p.length == 3)
      out.push([
        u * u * p[0][0] + 2 * u * t * p[1][0] + t * t * p[2][0],
        u * u * p[0][1] + 2 * u * t * p[1][1] + t * t * p[2][1],
      ])
    else
      out.push([
        u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0],
        u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1],
      ])
  }
  return out
}

// Leaf stamps: o body, l lit, h sun, s shade, d deep.
const STAMPS = [
  ['.lh', 'ool', 'so.'],
  ['..lh', '.ool', 'ooo.', 'so..'],
  ['.loh.', 'ooool', '.soo.'],
  ['.l.', 'ooh', 'soo', '.s.'],
  ['..oh', '.ool', 'soo.', 'd...'],
  ['ol.', 'soh', '.so'],
  ['.oh', 'ool', 'so.'],
  ['.ll.', 'oooh', 'soo.'],
  ['h.', 'ol', 'so'],
].map((rows) => rows.flatMap((row, y) => [...row].map((ch, x) => [x, y, ch]).filter((p) => p[2] != '.')))
const SMALL = [
  ['lh', 's.'],
  ['.h', 'so'],
  ['ol', 's.'],
  ['h', 'o', 's'],
].map((rows) => rows.flatMap((row, y) => [...row].map((ch, x) => [x, y, ch]).filter((p) => p[2] != '.')))
const SHIFT = { o: 0, l: 1, h: 2, s: -1, d: -2 }
function stamp(B, st, x, y, t, ramp = LEAF, k = 2) {
  for (const [dx, dy, ch] of st) put(B, x + dx, y + dy, tone(ramp, t + SHIFT[ch]), k)
}

// A leafy mass: dark core, then hundreds of individually lit leaves, sun-kissed on the upper-right rim.
function clump(B, R, cx, cy, rx, ry, o) {
  const ph1 = R() * 6.3,
    ph2 = R() * 6.3,
    a1 = 0.1 + R() * 0.12,
    a2 = 0.05 + R() * 0.08
  const shape = (dx, dy) => {
    const u = dx / rx,
      v = dy / ry,
      th = Math.atan2(v, u)
    return (
      Math.hypot(u, v * (v > 0 ? 1.18 : 1)) /
      (1 + a1 * Math.sin(3 * th + ph1) + a2 * Math.sin(5 * th + ph2))
    )
  }
  const lightAt = (u, v) => 0.62 * u - 0.78 * v
  const x0 = Math.floor(cx - rx * 1.3),
    x1 = Math.ceil(cx + rx * 1.3),
    y0 = Math.floor(cy - ry * 1.3),
    y1 = Math.ceil(cy + ry * 1.3)
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const s = shape(x + 0.5 - cx, y + 0.5 - cy)
      if (s < 0.84)
        put(
          B,
          x,
          y,
          pick(LEAF, o.base - 2.1 + lightAt((x - cx) / rx, (y - cy) / ry) * 1.1 - s * 0.6, x, y),
          2,
        )
    }
  const n = Math.round((Math.PI * rx * ry) / (o.density || 3.4)),
    list = []
  for (let i = 0; i < n; i++) {
    let dx,
      dy,
      s,
      tries = 0
    do {
      dx = (R() * 2 - 1) * rx * 1.1
      dy = (R() * 2 - 1) * ry * 1.1
      s = shape(dx, dy)
    } while (s > 1.02 && ++tries < 9)
    if (s > 1.02) continue
    const u = dx / rx,
      v = dy / ry,
      l = lightAt(u, v)
    let t = o.base + l * (o.contrast || 2.4) + (R() - 0.5) * 1.5 - (v > 0.45 ? 1 : 0) - (1 - s) * 0.5
    if (s > 0.7 && l > 0.2) t += (o.rim || 0) * (0.6 + R() * 0.6)
    list.push([t, cx + dx - 1, cy + dy - 1, STAMPS[(R() * STAMPS.length) | 0]])
  }
  list.sort((a, b) => a[0] - b[0])
  for (const [t, x, y, st] of list) stamp(B, st, x | 0, y | 0, t)
}

// Hanging curtain strand: alternating leaves on a thread that sways and curls at the tip.
function strand(B, R, x, y, len, o) {
  const ph = R() * 6.3,
    lean = (R() - 0.5) * 0.2,
    curl = (R() - 0.5) * 2.5
  let k = R() < 0.5 ? 0 : 1
  const pts = []
  for (let i = 0; i < len; i++) {
    const t = i / len
    pts.push([
      x + Math.sin(ph + i * 0.11) * 1.6 + lean * i + (t > 0.82 ? curl * (t - 0.82) * 12 : 0),
      y + i,
      t,
    ])
  }
  for (const [xx, yy, t] of pts) put(B, xx, yy, tone(LEAF, o.tone - 2.5 - t), 2)
  for (const [xx, yy, t] of pts) {
    if (R() > 0.78 - t * 0.2) continue
    const side = k++ & 1 ? 1 : -1,
      base = o.tone - t * 2.2
    const st = t < 0.7 ? STAMPS[[0, 3, 5, 6, 8][(R() * 5) | 0]] : SMALL[(R() * SMALL.length) | 0]
    stamp(
      B,
      st,
      xx + (side > 0 ? 0 : -2),
      yy - 1,
      base + (side > 0 ? 1.1 : -0.6) * o.sunSide + (R() - 0.5) * 1.3,
    )
  }
}

// A canopy mass: a dark core, then shelved sub-clumps whose lit tops overlap the shaded bellies above.
function mass(B, R, cx, cy, rx, ry, o) {
  clump(B, R, cx, cy + ry * 0.12, rx * 0.96, ry * 0.9, {
    base: o.base - 2.4,
    contrast: 1.6,
    rim: 0,
    density: 5,
  })
  const subs = [],
    n = 4 + Math.round((rx * ry) / 70)
  for (let i = 0; i < n; i++) {
    let u, v
    do {
      u = R() * 2 - 1
      v = R() * 2 - 1
    } while (u * u + v * v > 1)
    const sr = (8 + R() * 8) * (o.k || 1)
    subs.push({ x: cx + u * rx * 0.78, y: cy + v * ry * 0.72, u, v, rx: sr, ry: sr * (0.5 + R() * 0.14) })
  }
  subs.sort((a, b) => a.y - b.y)
  for (const s of subs) {
    const ml = 0.58 * s.u - 0.8 * s.v
    clump(B, R, s.x, s.y, s.rx, s.ry, {
      base: o.base + ml * 1.7 - (s.v > 0.35 ? 1.3 : 0),
      contrast: 3,
      rim: ml > 0 ? o.sun * 2 : o.sun * 0.4,
      density: 3.1,
    })
  }
}

function gnarl(pts, amp, seed) {
  return pts.map((p, i) => {
    if (i == 0) return p
    const q = pts[Math.min(pts.length - 1, i + 1)],
      r = pts[i - 1],
      dx = q[0] - r[0],
      dy = q[1] - r[1],
      m = Math.hypot(dx, dy) || 1
    const w = (noise(i * 0.35, 0, seed) - 0.5) * 2 * amp * Math.min(1, i / 4)
    return [p[0] - (dy / m) * w, p[1] + (dx / m) * w]
  })
}

function twig(B, R, x, y, ang, len, depth, t0) {
  let px = x,
    py = y
  for (let i = 0; i < len; i++) {
    ang += (R() - 0.5) * 0.35
    px += Math.cos(ang)
    py += Math.sin(ang)
    put(B, px, py, tone(BARK, t0 + (i < len * 0.3 ? 1 : 0)), 1)
    if (Math.cos(ang) * 0 + Math.sin(ang) > -2 && i % 3 == 0) put(B, px, py - 1, tone(BARK, t0 + 2), 1)
    if (depth > 0 && i > len * 0.4 && R() < 0.09)
      twig(B, R, px, py, ang + (R() < 0.5 ? -0.7 : 0.7), len * 0.5, depth - 1, t0)
  }
}

function ivy(B, R, pts, o) {
  const leaf = [
    [1, 0, 'o'],
    [3, 0, 'l'],
    [0, 1, 'o'],
    [1, 1, 'o'],
    [2, 1, 'l'],
    [3, 1, 'h'],
    [4, 1, 'l'],
    [1, 2, 's'],
    [2, 2, 'o'],
    [3, 2, 'o'],
    [2, 3, 's'],
  ]
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i]
    if (!kindAt(B, x, y) && !kindAt(B, x - 2, y) && !kindAt(B, x + 2, y)) continue
    put(B, x, y, IVY[1], 3)
    if (R() < o.density) {
      const ox = ((R() - 0.5) * 7) | 0,
        oy = ((R() - 0.5) * 4) | 0,
        lit = (x + ox - B.w * 0.45) / B.w
      const t = o.tone + lit * 2 + (R() - 0.5) * 1.6
      for (const [dx, dy, ch] of leaf)
        put(B, x + ox + dx - 2, y + oy + dy - 2, tone(IVY, t + SHIFT[ch]), 3)
    }
  }
}

function mossTuft(B, R, x, y, w, sun) {
  for (let i = 0; i < w; i++) {
    const h = (1 + R() * 3 * Math.sin((Math.PI * i) / w)) | 0
    for (let j = 0; j <= h; j++)
      put(B, x + i, y - j, tone(MOSS, 1 + j + sun * 2 + (R() < 0.2 ? 1 : 0)), 4)
  }
}

function buildTree(dir, seed) {
  const R = rand(seed * 7 + (dir > 0 ? 1 : 2))
  const minL = -126,
    maxL = 210,
    top = 280,
    bottom = 24
  const w = maxL - minL,
    h = top + bottom
  const B = buffer(w, h, dir > 0 ? -minL : maxL, top, dir)
  const P = (lx, ly) => at(B, lx, ly)
  // sunlight reaching a canopy point: from the upper right of the frame
  const sunG = (bx, by) => clamp(0.45 + 0.7 * (bx / B.w - 0.5) + 0.55 * ((B.oy - by) / 265 - 0.72), 0, 1)
  const j = (a) => (R() - 0.5) * a
  const H = 168 + R() * 12,
    lean = (R() - 0.3) * 0.08,
    wig = 5 + R() * 6,
    ph = R() * 6.3
  const spine = (hh) => [
    lean * hh + Math.sin(hh * 0.026 + ph) * wig * (hh / H) + Math.sin(hh * 0.07 + ph * 2) * 2.4,
    -hh,
  ]
  const radius = (hh) =>
    15.5 -
    hh * 0.03 +
    12 * Math.exp(-hh / 10) +
    4 * Math.exp(-hh / 34) +
    (noise(hh * 0.07, 0, seed) - 0.5) * 4
  const bark = {
    flutes: 4 + ((R() * 3) | 0),
    twist: 0.02 + R() * 0.025 * (R() < 0.5 ? -1 : 1),
    ph: R() * 6.3,
    flute: 1,
    seed,
    moss: 1,
    shadeAt: (ly) => 1 - 0.32 * smooth(-110, -175, ly),
  }

  const top0 = spine(H)
  const limbs = [
    {
      from: 146 + j(12),
      c1: [58 + j(20), -206 + j(14)],
      c2: [124 + j(16), -204 + j(10)],
      to: [176 + j(10), -184 + j(10)],
      r: [11, 2.4],
    },
    {
      from: H - 8,
      c1: [-16, -218 + j(10)],
      c2: [-50 + j(14), -232],
      to: [-84 + j(10), -236 + j(8)],
      r: [9, 2.2],
    },
    { from: H, c1: [top0[0] + 6, -226], c2: [8 + j(16), -244], to: [22 + j(24), -258], r: [10, 2.6] },
    {
      from: 112 + j(10),
      c1: [26, -132],
      c2: [52 + j(10), -150],
      to: [84 + j(12), -156 + j(6)],
      r: [6, 1.6],
    },
    {
      from: 96 + j(10),
      c1: [-24, -110],
      c2: [-56, -126 + j(8)],
      to: [-92 + j(8), -122 + j(8)],
      r: [6, 1.6],
    },
  ].map((l, i) => {
    const pts = gnarl(bezier([spine(l.from), l.c1, l.c2, l.to], 30), 2.6, seed + i * 17)
    return { ...l, pts, buf: pts.map((p) => P(p[0], p[1])) }
  })
  const along = (l, t) => {
    const f = clamp(t, 0, 1) * (l.pts.length - 1),
      i = Math.min(l.pts.length - 2, f | 0),
      u = f - i
    return [
      l.pts[i][0] + (l.pts[i + 1][0] - l.pts[i][0]) * u,
      l.pts[i][1] + (l.pts[i + 1][1] - l.pts[i][1]) * u,
    ]
  }

  // canopy masses: [limb, t, rx, ry, lift]
  const plan = [
    [0, 0.42, 36, 20, 12],
    [0, 0.72, 38, 20, 10],
    [0, 1, 30, 16, 6],
    [1, 0.55, 30, 19, 12],
    [1, 1, 34, 20, 8],
    [2, 0.7, 34, 21, 14],
    [2, 1, 40, 22, 6],
    [3, 1, 22, 12, 5],
    [4, 1, 28, 15, 6],
  ]
  const masses = plan.map(([li, t, rx, ry, lift]) => {
    const [x, y] = along(limbs[li], t + j(0.06))
    return {
      x: x + j(8),
      y: y - lift + j(5),
      rx: rx * (0.9 + R() * 0.22),
      ry: ry * (0.9 + R() * 0.2),
      li,
    }
  })
  const backs = []
  for (let i = 0; i < 7; i++)
    backs.push({
      x: -80 + i * 40 + j(18),
      y: -236 + j(20) + Math.abs(i - 3.5) * 3,
      rx: 34 + R() * 10,
      ry: 22 + R() * 6,
    })
  for (let i = 0; i < 6; i++)
    backs.push({
      x: -70 + i * 46 + j(20),
      y: -190 + j(14) + (i < 2 ? 18 : 0),
      rx: 28 + R() * 10,
      ry: 16 + R() * 5,
    })

  // --- deep back canopy: cool, shadowed, gaps left for the ruins behind
  for (const m of backs.sort((a, b) => a.y - b.y)) {
    const [bx, by] = P(m.x, m.y)
    mass(B, R, bx, by, m.rx, m.ry, { base: 1.6 + sunG(bx, by) * 2.8, sun: 0.3 + sunG(bx, by) * 0.5 })
  }
  // branch silhouettes threading the back canopy
  for (const l of limbs)
    for (let t = 0.25; t < 1; t += 0.2) {
      const [x, y] = l.buf[Math.round(t * (l.buf.length - 1))]
      twig(B, R, x, y, -Math.PI / 2 + j(1.8), 10 + R() * 18, 2, 1)
    }

  // --- roots, trunk, limbs
  const roots = [
    { a: [-2, -1], len: 30, back: 1 },
    { a: [2, -1], len: 30, back: 1 },
    { a: [-0.3, -1], len: 18, back: 1 },
    { a: [-2.2, 0.2], len: 44 },
    { a: [2, 0.9], len: 52 },
    { a: [-2, 1], len: 46 },
    { a: [-0.4, 1], len: 24 },
    { a: [0.9, 1], len: 34 },
    { a: [2.3, 0.1], len: 40 },
  ]
  const rootTube = (r, front, i) => {
    const m = Math.hypot(...r.a),
      dx = r.a[0] / m,
      dy = r.a[1] / m,
      len = r.len * (0.75 + R() * 0.4)
    const sx = dx * 6,
      sy = -24
    // 2:1 ground plane: roots run out along the iso axes and sink as they go
    const pts = gnarl(
      bezier(
        [
          [sx, sy],
          [sx + dx * len * 0.3, sy + 18 + dy * len * 0.12],
          [dx * len * 0.65, dy * len * 0.32 + 2],
          [dx * len, dy * len * 0.5 + 3],
        ],
        18,
      ),
      1.8,
      seed + 50 + i,
    )
    const r0 = 11 + R() * 3
    tube(
      B,
      pts.map((p) => P(p[0], p[1])),
      pts.map((_, k) => r0 * (1 - k / 18) ** 1.15 + 0.9),
      barkShader(B, { ...bark, flutes: 2, twist: 0.06, ph: R() * 6, moss: front ? 1.3 : 1 }),
    )
  }
  roots.forEach((r, i) => r.back && rootTube(r, 0, i))
  const tpts = [],
    trad = []
  for (let hh = 0; hh <= H + 4; hh += 3) {
    tpts.push(P(...spine(hh)))
    trad.push(radius(hh))
  }
  limbs.forEach((l, i) => {
    if (i < 3) return
    tube(
      B,
      l.buf,
      l.buf.map(
        (_, k) =>
          (l.r[0] + (l.r[1] - l.r[0]) * (k / (l.buf.length - 1)) ** 0.8) *
          (0.85 + noise(k * 0.4, 9, seed) * 0.3),
      ),
      barkShader(B, { ...bark, flutes: 3, twist: 0.04, ph: bark.ph + i, moss: 0.7 }),
    )
  })
  tube(B, tpts, trad, barkShader(B, { ...bark, ground: 1 }))
  limbs.forEach((l, i) => {
    if (i >= 3) return
    tube(
      B,
      l.buf,
      l.buf.map(
        (_, k) =>
          (l.r[0] + (l.r[1] - l.r[0]) * (k / (l.buf.length - 1)) ** 0.8) *
          (0.85 + noise(k * 0.4, 9, seed) * 0.3),
      ),
      barkShader(B, { ...bark, flutes: 3, twist: 0.035 + i * 0.004, ph: bark.ph + i, moss: 0.8 }),
    )
  })
  roots.forEach((r, i) => !r.back && rootTube(r, 1, i))
  // knots: dark hollows with a sunlit lip
  for (let i = 0; i < 1 + ((R() * 2) | 0); i++) {
    const hh = 40 + R() * 90,
      [lx, ly] = spine(hh),
      [bx, by] = P(lx + j(radius(hh) * 0.8), ly)
    const kw = 1.2 + R(),
      kh = 2.2 + R() * 2
    for (let y = -6; y <= 6; y++)
      for (let x = -5; x <= 5; x++) {
        const d = Math.hypot(x / (kw + 1.4), y / (kh + 1.4))
        if (d > 1 || !kindAt(B, bx + x, by + y)) continue
        const inner = Math.hypot(x / kw, y / kh)
        const lip = (x * 0.62 - y * 0.78) / (kw + kh)
        put(B, bx + x, by + y, inner < 1 ? BARK[inner < 0.6 ? 0 : 1] : tone(BARK, 3.5 - lip * 6), 1)
      }
  }
  // ivy climbing the cool side of the trunk
  for (let v = 0; v < 2 + ((R() * 2) | 0); v++) {
    const pts = [],
      side = -0.9 + v * 0.5 + j(0.3),
      ph2 = R() * 6,
      top = 70 + R() * 90
    for (let hh = 4; hh < top; hh += 1) {
      const [lx, ly] = spine(hh),
        r = radius(hh)
      pts.push(P(lx + r * Math.sin(side + Math.sin(hh * 0.045 + ph2) * 0.55) * dir * 0.92, ly))
    }
    ivy(B, R, pts, { density: 0.3, tone: 2.4 })
  }
  // moss cushions at the root collar
  for (let i = 0; i < 12; i++) {
    const lx = -50 + R() * 100,
      ly = 6 - R() * 16 + Math.abs(lx) * 0.12,
      [bx, by] = P(lx, ly)
    if (kindAt(B, bx, by - 2) && kindAt(B, bx, by - 2) != 2)
      mossTuft(B, R, bx, by - 1, (3 + R() * 5) | 0, sunG(bx, by - 120))
  }

  // --- limb canopies, front to back by height, then curtains below them
  for (const m of masses.sort((a, b) => a.y - b.y)) {
    const [bx, by] = P(m.x, m.y),
      g = sunG(bx, by)
    mass(B, R, bx, by, m.rx, m.ry, { base: 3 + g * 4.2, sun: 0.4 + g * 0.9 })
  }
  for (const m of masses) {
    const count = Math.round(m.rx / 4.5)
    for (let i = 0; i < count; i++) {
      const u = ((i + R()) / count) * 1.7 - 0.85,
        lx = m.x + u * m.rx,
        ly = m.y + m.ry * Math.sqrt(1 - u * u) * 0.78
      const floor = lx > 24 ? -124 : lx > -30 ? -150 : -78
      const len = Math.min(floor - ly, (14 + R() * 30) * (1.1 - Math.abs(u) * 0.5))
      if (len < 6) continue
      const [bx, by] = P(lx, ly)
      strand(B, R, bx, by, len | 0, {
        tone: 2.6 + sunG(bx, by) * 3.4,
        sunSide: B.dir * (lx > 0 ? 1 : 0.6),
      })
    }
  }
  // sun-kissed sprays licking out of the upper rim
  for (let i = 0; i < 40; i++) {
    const lx = -60 + R() * 250,
      ly = -275 + R() * 70,
      [bx, by] = P(lx, ly),
      g = sunG(bx, by)
    if (g < 0.4 || kindAt(B, bx, by) || !kindAt(B, bx - 2, by + 4)) continue
    for (let k = 0; k < 4; k++)
      stamp(B, STAMPS[(R() * STAMPS.length) | 0], (bx + j(6)) | 0, (by + j(4)) | 0, 6.5 + g * 4.5 + R())
  }
  B.g.putImageData(B.img, 0, 0)
  return B
}

function fern(B, R, x, y, ang, len, t0) {
  const g = 0.9 + R() * 0.5,
    ca = Math.cos(ang),
    sa = Math.sin(ang)
  let prev = null
  for (let i = 0; i <= len; i++) {
    const t = i / len,
      px = x + ca * len * t,
      py = y + sa * len * t + g * len * t * t * 0.55
    const nx = ca,
      ny = sa + g * t * 1.1,
      m = Math.hypot(nx, ny),
      tx = nx / m,
      ty = ny / m
    put(B, px, py, tone(LEAF, t0 - 1 + t), 2)
    if (i % 2 || t < 0.08) continue
    const pl = 1.5 + 7 * Math.sin(Math.PI * (0.12 + 0.88 * t)) * (1 - t * 0.45)
    for (const s of [-1, 1]) {
      // pinna sweeps forward toward the tip
      const qx = -ty * s + tx * 0.55,
        qy = tx * s + ty * 0.55,
        qm = Math.hypot(qx, qy)
      const lit = (qx / qm) * 0.62 - (qy / qm) * 0.78
      for (let k = 1; k <= pl; k++) {
        const ex = px + (qx / qm) * k,
          ey = py + (qy / qm) * k + (k > pl * 0.6 ? 0.6 : 0)
        put(B, ex, ey, tone(LEAF, t0 + lit * 1.6 + (k == Math.ceil(pl) ? 1 : 0) + t * 0.8), 2)
        if (k < pl - 1 && k % 2 == 0) put(B, ex, ey + 1, tone(LEAF, t0 - 1.5 + lit), 2)
      }
    }
    prev = [px, py]
  }
}

function blade(B, x, y, ang, len, wid, t0, ramp = LEAF, bend = 0) {
  const steps = len * 2
  for (let i = 0; i < steps; i++) {
    const t = i / steps,
      a = ang + bend * t * t,
      px = x + Math.cos(ang) * len * t + Math.cos(a) * bend * t * 2,
      py = y + Math.sin(ang) * len * t + bend * len * t * t * 0.4
    const half = wid * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.08)) ** 0.7 * (1 - t * 0.3)
    const nx = -Math.sin(a),
      ny = Math.cos(a)
    for (let v = -half; v <= half; v += 0.5) {
      const s = v >= 0 ? 1 : -1,
        lit = nx * s * 0.62 - ny * s * 0.78
      put(
        B,
        px + nx * v,
        py + ny * v,
        tone(
          ramp,
          t0 +
            lit * 1.4 +
            (Math.abs(v) < 0.6 ? -0.8 : 0) +
            (Math.abs(v) > half - 0.7 && lit > 0 ? 1.2 : 0) +
            t * 0.7,
        ),
        2,
      )
    }
  }
}

const FLOWERS = [
  ['..p..', '.pph.', 'spcpl', '.dpp.', '..d..'],
  ['.h.', 'pcp', '.s.'],
  ['.p.', 'php', 'ppl', 'd.d'],
  ['.pl.', 'pcch', 'spcp', '.dp.'],
]
function flower(B, x, y, kind, ramp) {
  const rows = FLOWERS[kind],
    fx = x - (rows[0].length >> 1),
    fy = y - (rows.length >> 1)
  rows.forEach((row, yy) =>
    [...row].forEach((ch, xx) => {
      const c =
        ch == 'p'
          ? ramp[2]
          : ch == 'h'
            ? ramp[3]
            : ch == 'l'
              ? ramp[3]
              : ch == 's'
                ? ramp[1]
                : ch == 'd'
                  ? ramp[0]
                  : ch == 'c'
                    ? HEART[kind == 3 ? 2 : 1]
                    : 0
      if (c) put(B, fx + xx, fy + yy, c, 5)
    }),
  )
}

function buildThicket(seed) {
  const R = rand(seed * 13 + 5)
  const w = 124,
    h = 66
  const B = buffer(w, h, 62, 61, 1)
  const P = (lx, ly) => at(B, lx, ly)
  const sunG = (bx) => 0.35 + (0.45 * bx) / w
  // contact shadow on the 2:1 footprint
  for (let y = -6; y <= 3; y++)
    for (let x = -56; x <= 56; x++) {
      const e = (x / 56) ** 2 + ((y + 1.5) / 4.6) ** 2
      if (e < 1 && (e < 0.6 || BAYER[((y + 64) & 3) * 4 + ((x + 64) & 3)] > e - 0.85))
        put(B, ...P(x, y), SHADOW, 0)
    }
  // back mound: two or three shelved masses, tallest off-centre
  const peak = (R() - 0.5) * 30,
    nm = 3 + ((R() * 2) | 0)
  for (let i = 0; i < nm; i++) {
    const lx = -32 + (64 * i) / (nm - 1) + (R() - 0.5) * 8
    const hgt = 22 + 18 * Math.cos((clamp((lx - peak) / 60, -1, 1) * Math.PI) / 2) + R() * 5
    const [bx, by] = P(lx, -hgt * 0.55 - 2)
    mass(B, R, bx, by, 22 + R() * 6, hgt * 0.5, {
      base: 2.6 + sunG(bx) * 3,
      sun: 0.5 + sunG(bx) * 0.8,
      k: 0.75,
    })
  }
  // jewel flowers: one spire variety and one cushion variety
  const spire = JEWELS[(R() * JEWELS.length) | 0],
    star = JEWELS[(R() * JEWELS.length) | 0],
    kind = [0, 1, 3][(R() * 3) | 0]
  const ns = R() < 0.7 ? 2 + ((R() * 3) | 0) : 0,
    sx = (R() - 0.5) * 50
  for (let i = 0; i < ns; i++) {
    const lx = sx + (R() - 0.5) * 16,
      [bx, by] = P(lx, -16 - R() * 8),
      tall = 12 + R() * 12
    for (let s = 0; s < tall + 6; s++) put(B, bx, by - s + 6, tone(LEAF, 3 + (s & 1)), 2)
    // stacked florets alternating around the stem, broad and open below, tight green-tipped buds above
    for (let s = 0, k = 0; s < tall; s += 2, k++) {
      const yy = by - s,
        t = s / tall,
        side = k & 1 ? 1 : -1,
        wd = t < 0.45 ? 2 : 1
      if (t > 0.82) {
        put(B, bx, yy, k & 1 ? spire[1] : tone(LEAF, 6), 5)
        continue
      }
      for (let q = 0; q < wd; q++) {
        const fx = bx + side * (q + (wd > 1 ? 0 : 1))
        put(B, fx, yy, spire[side > 0 ? 3 - q : 2 - q], 5)
        put(B, fx, yy + 1, spire[side > 0 ? 1 : 0], 5)
      }
      put(B, bx, yy, spire[t < 0.5 ? 2 : 1], 5)
    }
  }
  // ferns arching out of the mound
  const nf = 2 + ((R() * 3) | 0)
  for (let i = 0; i < nf; i++) {
    const lx = -34 + (68 * (i + 0.5)) / nf + (R() - 0.5) * 10,
      out = lx < 0 ? -1 : 1
    const ang = -Math.PI / 2 + out * (0.5 + R() * 0.5)
    fern(B, R, ...P(lx, -3 - R() * 4), ang, 24 + R() * 14, 4.6 + sunG(P(lx, 0)[0]) * 3)
  }
  for (let i = 0; i < 2 + ((R() * 2) | 0); i++) {
    const ramp = star,
      gx = -38 + R() * 76,
      gy = -14 - R() * 16,
      count = 4 + ((R() * 6) | 0)
    for (let k = 0; k < count; k++) {
      const [bx, by] = P(gx + (R() - 0.5) * 16, gy + (R() - 0.5) * 8)
      for (let s = 2; s < 6; s++) put(B, bx, by + s, tone(LEAF, 3), 2)
      flower(B, bx, by, k % 3 == 2 ? 1 : kind, ramp)
    }
  }
  // side shelves, lower and brighter, leaving the ferns readable
  for (const side of [-1, 1]) {
    const [bx, by] = P(side * (34 + R() * 10), -8 - R() * 4)
    clump(B, R, bx, by, 10 + R() * 4, 6 + R() * 2, { base: 3 + sunG(bx) * 3.4, contrast: 2.8, rim: 1.6 })
  }
  // grass-like sprays and iris blades
  const nb = 6 + ((R() * 8) | 0)
  for (let i = 0; i < nb; i++) {
    const lx = -50 + R() * 100,
      out = lx < 0 ? -1 : 1,
      [bx, by] = P(lx, -1 - R() * 4)
    blade(
      B,
      bx,
      by,
      -Math.PI / 2 + out * (0.15 + R() * 0.5),
      10 + R() * 16,
      0.7 + R() * 0.5,
      4 + sunG(bx) * 4,
      LEAF,
      out * (0.3 + R() * 0.5),
    )
  }
  // broad hosta leaves at the front lip, ground them in cool shade
  const nl = 3 + ((R() * 3) | 0)
  for (let i = 0; i < nl; i++) {
    const lx = -40 + (80 * (i + 0.5)) / nl + (R() - 0.5) * 10,
      out = lx < 0 ? -1 : 1,
      [bx, by] = P(lx, -1)
    blade(
      B,
      bx,
      by,
      -Math.PI / 2 + out * (0.9 + R() * 0.5),
      9 + R() * 6,
      2.6 + R(),
      3 + sunG(bx) * 3,
      LEAF,
      out * 0.4,
    )
  }
  B.g.putImageData(B.img, 0, 0)
  return B
}

function blit(c, B, x, y, scale) {
  c.save()
  c.imageSmoothingEnabled = false
  c.drawImage(
    B.canvas,
    Math.round(x - B.ox * scale),
    Math.round(y - B.oy * scale),
    Math.round(B.w * scale),
    Math.round(B.h * scale),
  )
  c.restore()
}

export function tree(c, x, y, dir = 1, scale = 1, seed = 1) {
  dir = dir < 0 ? -1 : 1
  const key = `t${dir}:${seed}`
  if (!cache.has(key)) cache.set(key, buildTree(dir, seed))
  blit(c, cache.get(key), x, y, scale)
}

export function thicket(c, x, y, scale = 1, seed = 1) {
  // A finite bank of sprites. Placement and scale vary independently.
  const variety = seed % 17
  const key = `k${variety}`
  if (!cache.has(key)) cache.set(key, buildThicket(100 + variety))
  blit(c, cache.get(key), x, y, scale)
}
