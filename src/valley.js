// The long view through the cloister. Keep the distant silhouettes in whole
// pixels; the final veil of light and air ties all the planes together.
export function valley(ctx, w, h) {
  const image = ctx.createImageData(w, h)
  const pixels = image.data
  const sx = Math.round(w * 0.63),
    sy = Math.round(h * 0.2)
  const round = Math.round,
    floor = Math.floor
  const clamp = (n) => Math.max(0, Math.min(1, n))
  let state = 7931
  function rand() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  function dot(x, y, c, a = 1) {
    if (x < 0 || y < 0 || x >= w || y >= h) return
    const i = (x + y * w) * 4
    pixels[i] += ((c >> 16) - pixels[i]) * a
    pixels[i + 1] += (((c >> 8) & 255) - pixels[i + 1]) * a
    pixels[i + 2] += ((c & 255) - pixels[i + 2]) * a
  }
  function box(x, y, width, height, c, a) {
    for (let j = y; j < y + height; j++) for (let i = x; i < x + width; i++) dot(i, j, c, a)
  }
  // Unequal, interlocking shelves of cloud, with hot upper rims and thin tails.
  pixels.fill(255)
  for (let y = 0; y < h; y++) {
    const t = clamp(1 - y / (h * 0.39))
    for (let x = 0; x < w; x++) {
      dot(x, y, 0xffdfab)
      dot(x, y, 0x83b8bc, t * t * 0.9)
    }
  }
  function cloud(x, y, size) {
    const height = round(size * 0.19)
    let top = 0
    for (let j = -size; j <= size; j++) {
      top = Math.max(0, top * 0.84 + rand() * 1.6 - 0.65)
      const v = j / size
      const bank = Math.max(0, 1 - v * v)
      const rise = round(bank * (height * (0.6 + 0.24 * Math.cos(v * 9) + 0.12 * Math.sin(v * 15)) + top))
      if (!rise) continue
      const base = y - round(1.6 * Math.sin(v * 5))
      box(x + j, base - rise, 1, rise, 0xffe1c0, 0.62)
      box(x + j, base - rise, 1, Math.min(rise, 2), 0xfff0c7, 0.77)
      box(x + j, base - floor(rise * 0.44), 1, floor(rise * 0.44), 0xcf9d99, 0.21)
    }
    for (let i = 0; i < size / 3; i++) {
      const len = floor(2 + rand() * size * 0.6)
      box(
        x + round((rand() - 0.5) * size * 2.7) - floor(len / 2),
        y + round((rand() - 0.6) * 9),
        len,
        1,
        0xffefc6,
        0.55,
      )
    }
  }
  for (let x = -20; x < w + 50; x += 45 + floor(rand() * 60))
    cloud(x, round((0.1 + rand() * 0.19) * h), round(34 + rand() * 54))
  cloud(round(w * 0.49), round(h * 0.29), 32)
  cloud(round(w * 0.74), round(h * 0.12), 38)

  // Each profile is a row of surveyed heights across the panorama. Smaller
  // displacements break its slopes into outcrops, then into individual crowns.
  function profile(heights, rough) {
    const line = new Int32Array(w)
    for (let x = 0; x < w; x++) {
      const t = (x / w) * (heights.length - 1),
        n = floor(t)
      line[x] = round(h * (heights[n] + (heights[n + 1] - heights[n]) * (t - n)))
    }
    for (let span = 48; span >= 1; span >>= 1) {
      let a = rand() - 0.5
      for (let start = 0; start < w; start += span) {
        const b = rand() - 0.5
        for (let j = 0; j < span && start + j < w; j++)
          line[start + j] += round((a + ((b - a) * j) / span) * Math.sqrt(span) * rough)
        a = b
      }
    }
    return line
  }
  function ridge(line, rock, mist, depth) {
    for (let x = 0; x < w; x++) {
      let base = 0
      for (let k = -10; k <= 10; k++) base += line[Math.max(0, Math.min(w - 1, x + k))]
      base /= 21
      for (let y = line[x]; y < h; y++) {
        dot(x, y, rock)
        const air = clamp((y - base) / depth)
        dot(x, y, mist, air * (2 - air))
      }
    }
  }
  ridge(
    profile([0.26, 0.14, 0.29, 0.22, 0.32, 0.41, 0.38, 0.29, 0.24, 0.13, 0.28], 1.45),
    0xc99893,
    0xffdfab,
    34,
  )
  ridge(
    profile([0.24, 0.32, 0.23, 0.38, 0.43, 0.47, 0.45, 0.38, 0.28, 0.32, 0.2], 1.8),
    0x928589,
    0xf6c597,
    43,
  )

  const cx = round(w * 0.439),
    cy = round(h * 0.405)
  // Shattered bridge: two spans still cling to the sanctuary's east face.
  for (let j = 0; j < 2; j++) {
    const x = cx + 23 + j * 12,
      y = cy + 7
    box(x, y, 12, 3, 0x908182)
    box(x, y, 12, 1, 0xf1bb8b)
    box(x + 10, y + 3, 3, 49, 0x8c8081)
    box(x + 12, y + 3, 1, 49, 0xe3ad88)
    for (let k = 0; k < 3; k++) {
      box(x + 1 + k, y + 3, 1, 3 - k, 0x908182)
      box(x + 9 - k, y + 3, 1, 3 - k, 0x908182)
    }
  }
  function tower(offset, lift, radius, roof) {
    const x = cx + offset,
      y = cy - lift
    const dark = 0x796d78,
      wall = 0xa7817a,
      pale = 0xf1b783
    box(x - radius, y, 2 * radius + 1, lift + 3, wall)
    box(x - radius, y, radius, lift + 2, dark)
    box(x + floor(radius / 2), y, Math.ceil(radius / 2) + 1, lift + 1, pale)
    box(x - radius - 1, y, 2 * radius + 3, 2, dark)
    box(x, y, radius + 2, 1, 0xe8a579)
    if (roof) {
      for (let k = 1; k <= roof; k++) {
        const r = floor((radius + 2) * (1 - k / roof) ** 1.45)
        box(x - r, y - k, 2 * r + 1, 1, 0x716978)
        if (r) box(x + r, y - k, 1, 1, 0xca8871)
      }
      box(x, y - roof - 3, 1, 4, dark)
      if (roof > 12) {
        box(x - 4, y - roof - 3, 4, 2, 0xc07663)
        box(x - 7, y - roof - 2, 4, 1, 0xc07663)
      }
    } else {
      for (let i = -radius; i <= radius; i += 3) box(x + i, y - 2, 2, 2, dark)
    }
    for (let k = 4; k < lift - 1; k += 7) {
      box(x, y + k, 1, 3, 0x645f70)
      if (radius >= 4) box(x - 3, y + k, 1, 3, 0x635f70)
    }
  }
  tower(-20, 12, 3, 0)
  tower(8, 25, 3, 11)
  tower(17, 15, 3, 0)
  tower(-5, 34, 4, 16)
  tower(-12, 21, 2, 9)
  tower(1, 18, 5, 9)
  tower(-7, 10, 4, 0)
  tower(11, 8, 3, 6)
  const bluff = profile([0.31, 0.35, 0.4, 0.42, 0.52, 0.62, 0.69, 0.52, 0.44, 0.39, 0.3], 1.5)
  for (let x = 0; x < w; x++) {
    const d = Math.abs(x - cx)
    bluff[x] = Math.min(bluff[x], cy - 2 + round(Math.max(0, d - 15) * 0.72 + rand() * 4))
  }
  ridge(bluff, 0x696a71, 0xeaba90, 45)
  // Fractured buttresses on the crag. Fade the stone into low-lying mist
  // instead of carrying sharp vertical seams all the way to the forest.
  for (const [offset, width, drop] of [
    [-28, 9, 24],
    [-18, 8, 20],
    [-10, 11, 32],
    [3, 7, 16],
    [10, 6, 25],
    [18, 9, 19],
    [29, 4, 13],
  ]) {
    for (let k = 0; k < width; k++) {
      const x = cx + offset + k
      if (x < 0 || x >= w) continue
      const length = drop - Math.abs(k - floor(width / 2))
      for (let j = 0; j < length; j++) {
        const face = k + floor(j / 7) >= width * 0.72
        dot(x, bluff[x] + j, face ? 0xfac488 : 0x665f70, (1 - j / length) * 0.62)
      }
    }
  }
  for (let j = 0; j < 68; j++) {
    const x = cx + floor(rand() * 57) - 28
    if (x >= 0 && x < w)
      box(x, bluff[x] + 1, 1 + floor(rand() * 3), 3 + floor(rand() * 21), 0xf0b880, rand() * 0.26)
  }

  // Cypress boughs are built from ragged overlapping fans, with a narrow
  // amber edge on the side facing the opening in the trees.
  function cypress(x, y, height, dark, middle, light) {
    const side = x < sx ? 1 : -1
    const width = height * (0.055 + rand() * 0.047)
    const lean = (rand() - 0.5) * height * 0.07
    box(x, y - floor(height * 0.7), 1, floor(height * 0.7), dark)
    for (let k = 1; k < height; k++) {
      const t = k / height,
        center = x + round(lean * (1 - t))
      const r = round(width * (1 - (1 - t) ** 1.7) * clamp((1 - t) * 5) * (0.68 + rand() * 0.45))
      const yy = y - height + k
      box(center - r, yy, 2 * r + 1, 1, dark)
      const bough = floor(rand() * (r + 1))
      for (let j = bough; j <= r; j++) {
        dot(center + side * j, yy, middle)
        if (rand() < 0.28) dot(center + side * j, yy - 1, middle)
      }
      if (rand() < 0.58) dot(center + side * r, yy - 1, light)
      if (rand() < 0.32) dot(center - side * (r + 1), yy - 1, dark)
    }
  }
  function crown(x, y, size, dark, middle, light) {
    const sun = x < sx ? 1 : -1
    for (let i = 0; i < 13; i++) {
      const u = (rand() - 0.5) * 1.6
      const cx = x + round(size * u),
        cy = y + round(size * (u * u * 0.7 - rand() * 0.65))
      const r = round(size * (0.2 + rand() * 0.36))
      for (let j = -r; j <= r; j++) {
        const span = round(Math.sqrt(r * r - j * j) * 0.77)
        const top = cy - span + floor(rand() * 3)
        box(cx + j, top, 1, span * 2 + 1, dark)
        const lit = round((1 + (j * sun) / r) * span * (0.25 + rand() * 0.55))
        box(cx + j, top, 1, lit, middle)
        if (lit && rand() < 0.45) box(cx + j, top - 1, 2, 1, light, 0.65)
        if (lit && rand() < 0.55) dot(cx + j, top + floor(lit * rand()), dark)
      }
    }
  }
  function woods(line, dark, middle, light, size) {
    for (let x = 0; x < w; x += 1 + floor(rand() * size * 0.32)) {
      const y = line[x] + 2
      if (rand() < 0.31) cypress(x, y, round(size * (0.6 + rand() * 1.8)), dark, middle, light)
      const radius = 1 + floor(rand() * size * 0.6)
      for (let j = 0; j < radius * 3; j++) {
        const dx = round((rand() - 0.5) * radius * 2)
        const yy = y - round(Math.sqrt(radius * radius - dx * dx) * rand())
        box(x + dx, yy, 2, 2, middle)
        if (rand() < 0.55) box(x + dx, yy - 1, 2, 1, light)
        box(x + dx, yy + 2, 2, 2, dark)
      }
    }
  }
  woods(bluff, 0x696a71, 0x928273, 0xbb956d, 5)
  const hills = profile([0.39, 0.47, 0.4, 0.51, 0.59, 0.67, 0.61, 0.5, 0.43, 0.39, 0.48], 1.7)
  ridge(hills, 0x496260, 0xb2b28a, 47)
  woods(hills, 0x496260, 0x717d60, 0xaf9e68, 10)
  for (let x = 0; x < w; x += 5 + floor(rand() * 8))
    crown(x, hills[x] + 4, 5 + floor(rand() * 6), 0x506963, 0x758560, 0xb0a464)
  const bank = profile([0.48, 0.52, 0.55, 0.61, 0.73, 0.83, 0.77, 0.72, 0.56, 0.51, 0.46], 1.8)
  ridge(bank, 0x24494b, 0x153a40, 70)
  woods(bank, 0x24494b, 0x416254, 0x859359, 16)
  for (const [u, v] of [
    [0.19, 0.51],
    [0.26, 0.45],
    [0.29, 0.56],
    [0.312, 0.45],
    [0.353, 0.37],
    [0.371, 0.25],
    [0.69, 0.32],
    [0.726, 0.46],
    [0.737, 0.39],
    [0.757, 0.53],
    [0.82, 0.46],
    [0.91, 0.44],
  ]) {
    const x = round(u * w)
    cypress(x, bank[x] + 5, round(v * h), 0x24494b, 0x4f6951, 0x9a9e57)
  }
  for (let row = 0; row < 4; row++) {
    for (let x = 0; x < w; x += 9 + floor(rand() * 9)) {
      const size = 11 + floor(rand() * 12)
      const y = bank[x] + 6 + row * 18 + floor(rand() * 12)
      if (row === 0) crown(x, y, size, 0x2a504b, 0x526d48, 0xb2ac5a)
      else if (row === 1) crown(x, y, size, 0x1b4443, 0x365c48, 0x899948)
      else crown(x, y, size, 0x17393e, 0x244c45, 0x486c48)
    }
  }
  for (const [dx, dy, span] of [
    [-23, -17, 3],
    [-13, -21, 2],
    [-6, -15, 2],
    [12, -27, 3],
    [19, -30, 2],
  ]) {
    const x = round(w * 0.552) + dx,
      y = sy + dy
    dot(x, y, 0x544953)
    for (let i = 1; i <= span; i++) {
      dot(x - i, y - Math.ceil(i / 2), 0x544953)
      dot(x + i, y - Math.ceil((i + 1) / 2), 0x544953)
    }
  }

  // Staggered bands of honey-coloured air and light. Distances are measured
  // in pixels for a round sun even on the narrowest garden.
  const radius = Math.max(6, round(h * 0.04))
  for (let y = 0; y < h; y++) {
    const dy = y - sy,
      fade = clamp(1.22 - (y / h) * 1.42)
    for (let x = 0; x < w; x++) {
      const dx = x - sx,
        d2 = dx * dx + dy * dy
      const spread = dx / (w * 0.32),
        rise = dy / (h * 0.58)
      const n = ((rand() - 0.5) * 0.045 + ((x + y) & 1) * 0.019) * fade
      const air = (0.64 * fade) / (1 + spread * spread + rise * rise)
      dot(x, y, 0xffd283, clamp(air + n))
      const beam = (dx + dy * 0.76) / (1 + Math.max(0, dy) * 0.008)
      const rays = Math.max(
        0,
        1 - Math.abs(beam + 27) * 0.062,
        0.7 - Math.abs(beam + 54) * 0.14,
        0.5 - Math.abs(beam - 17) * 0.05,
      )
      dot(
        x,
        y,
        0xffefa8,
        clamp(0.3 * rays * fade * clamp(dy / 26) + 1.45 / (1 + d2 / (radius * radius * 6)) + n),
      )
      if (d2 < radius * radius) dot(x, y, 0xfffce1)
    }
  }
  ctx.save()
  ctx.putImageData(image, 0, 0)
  ctx.restore()
}
