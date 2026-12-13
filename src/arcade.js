// Sandstone, from the wet foot of the wall to the lip of the coping, then ivy.
const colors = `000000 142830 203239 303d43 42494d 565357 6c5e5b 836a60 997867
  b18971 c49a7b d9ae87 eabf91 f6d19a ffdfa6 ffeab7 fff4d5
  102929 173737 24423b 36543b 526941 718341 91a142 b4b94d d5cb58 f2dc6a fff296
  b06657 f3aa80 ffddaa`
  .trim()
  .split(/\s+/)
  .map((hex) => {
    const n = parseInt(hex, 16)
    return 0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)
  })
const stone = (n) => Math.min(16, Math.max(1, n))
const green = (n) => Math.min(27, Math.max(17, n))

// u runs along the wall, v across it, z up. On one screen column p = u - v,
// a block's visible face starts at v = max(front, left - p). Each further
// step across its top lifts the pixel one whole row, regardless of direction.
function masonry(c, x, y, dir, scale, seed, pillar) {
  const w = pillar ? 64 : 280,
    h = pillar ? 152 : 256
  const left = pillar ? 32 : 40,
    base = h - 16
  const grid = new Uint8Array(w * h)
  const index = (p, row) => (base + row) * w + left + p
  const at = (p, z) => index(p, -(p >> 1) - z)
  let state = Math.imul(seed * 65537, 1597334677) ^ 0x73a3f1
  function random(n) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * n)
  }
  const front = dir === 1 ? 11 : 7,
    side = dir === 1 ? 6 : 10
  const depth = 20

  // Squared stones and projecting mouldings. Keep the mortar on the return
  // faces cooler than the chipped, sun-catching top arrises.
  function block(a, b, near, far, bottom, top, tint = 0, pierLeft, pierRight) {
    const cap = top - bottom >= 5 && top > 50
    const chip = a - near + random(b - a),
      split = cap && !random(4)
    for (let p = a - far; p < b - near; p++) {
      const v = Math.max(near, a - p)
      // The top lip of a projecting course stops where it meets the pier.
      const stop = p < pierRight && p >= pierLeft - depth ? Math.max(0, pierLeft - p) : far
      const back = Math.min(stop, b - p)
      const shade = (p < a - near ? side : front) + tint
      const edge = p === a - near
      const loss = cap ? Math.max(0, 3 - Math.abs(p - chip) - random(2)) : 0
      for (let z = bottom; z < top; z++) {
        let k = shade + (edge ? 2 : 0)
        if (z === bottom && top - bottom > 2) k -= 3
        else if (z === top - 1) k++
        else if (!random(30)) k--
        if (z >= top - loss) k -= 3
        grid[at(p, v + z)] = stone(k)
      }
      for (let t = v; t < back; t++) {
        let k = 13 + tint
        if (t === v) k = random(6) ? k + 2 : k - 1
        else if (t === back - 1) k -= 2
        else if (!random(22)) k--
        if (t < v + loss) k = shade - 2
        if (split && p === chip - ((t - near) >> 1) - ((t >> 1) & 1)) k -= 4
        grid[at(p, top + t)] = stone(k)
      }
    }
  }

  // Ragged sprays of three-lobed leaves. The lower blades hang in the blue
  // shadow of the crown; only the small new leaves take the full sun.
  function leaf(p, row, k) {
    const i = index(p, row),
      s = random(2) ? 1 : -1
    grid[i + 2 * w + s] = green(k - 2)
    grid[i + w] = grid[i + w + s] = grid[i - s] = green(k - 1)
    grid[i] = grid[i + s] = grid[i + 2 * s - w] = green(k)
    grid[i - w] = green(k + 1)
  }
  function spray(p, row, size, light) {
    for (let i = 0; i < size * size; i++) {
      const a = random(size * 2 + 1) - size,
        b = random(size * 2 + 1) - size
      if (a * a + b * b > size * size) continue
      const r = index(p + a, row + (b >> 1))
      grid[r] = grid[r + w] = grid[r + 1] = grid[r + w + 1] = green(light - 4 + random(2))
    }
    for (let i = size * 2; i >= 0; i--) {
      const a = random(size * 2 + 1) - size,
        b = (i - size) >> 1
      leaf(p + a, row + b, light + random(3) - 2 + Math.round((a * dir - b * 4) / size))
    }
  }
  function ivy(p, row, size, length, light) {
    for (let a = -size; a <= size; a += 4) {
      let u = p + a,
        r = row - (a >> 1)
      const n = length - Math.floor((length * Math.abs(a)) / (size * 1.5)) - random(9)
      for (let j = 0; j < n; j++, r++) {
        if (!random(3)) u += random(3) - 1
        if (u < 4 - left || u >= w - left - 4) break
        grid[index(u, r)] = 18
        if (!random(2)) leaf(u + random(5) - 2, r, light - 3 - Math.floor((j * 3) / n) + random(4))
      }
    }
    for (let a = -size; a <= size; a += 5) {
      spray(p + a, row - (a >> 1) + random(5) - 2, 4 + random(3), light - random(3))
    }
  }
  function tuft(p, row, light) {
    spray(p, row, 5, light)
    for (let j = 0; j < 5; j++) {
      const i = index(p + random(10) - 5, row - random(5))
      grid[i + w] = 28
      grid[i] = random(3) ? 29 : 30
    }
  }

  if (pillar) {
    const height = 68 + random(36) // The inset crown rises two more pixels.
    const slab = (r, lo, hi, tint) => block(-r, r, -r, r, lo, hi, tint)
    slab(11, 0, 5, -3)
    slab(10, 5, 8, -1)
    slab(8, 8, 12, -2)
    slab(9, 12, 15, 0)
    // Fluted drums and a leaf-carved bell below the abacus.
    const neck = height - 19
    for (let z = 15; z < neck; z += 15) {
      const top = Math.min(neck, z + 15)
      slab(7, z, top, random(2) - 2)
      for (let p = -13; p < 14; p++) {
        const v = Math.max(-7, -7 - p)
        for (let t = z + 1; t < top; t++) {
          const i = at(p, v + t)
          const flute = Math.abs(p) % 4
          const shade = t > neck - 7 ? -2 : 0
          grid[i] = stone(grid[i] + shade + (flute === 2 ? -2 : flute === 1 ? 1 : 0))
        }
      }
    }
    slab(8, neck, neck + 3, 0)
    slab(7, neck + 3, neck + 6, -2)
    slab(9, neck + 6, neck + 12, -1)
    for (let p = -17; p < 18; p++) {
      const v = Math.max(-9, -9 - p)
      const d = Math.abs((Math.abs(p) % 6) - 3)
      for (let z = 0; z < 5; z++) {
        const i = at(p, v + neck + 7 + z)
        grid[i] = stone(grid[i] + (d === z || d === 0 ? 2 : d > z ? -2 : -1))
      }
    }
    slab(10, height - 7, height - 5, -2)
    slab(11, height - 5, height, 0)
    slab(8, height, height + 1, -2)
    slab(7, height + 1, height + 2, 0)
    const drift = random(8) - 8
    ivy(drift, -height + 7, 7, 15 + random(24), 24)
    tuft(6, -height - 1, 24)
    spray(-11, 0, 7, 20)
    tuft(6, 4, 22)
  } else {
    const spring = 42,
      radius = 25,
      rise = 32
    const inner = (t) => spring + Math.round(rise * Math.sqrt(1 - (t * t) / (radius * radius)))
    // From the eye to the back of an opening only its far jamb and the
    // descending part of the vault are visible. Sweep their curved intrados
    // towards the viewer, leaving the actual passage entirely unpainted.
    for (const center of [40, 112, 184]) {
      for (let v = depth; v > 0; v--) {
        const p = center + radius - v
        for (let z = 0; z < spring; z++) {
          let k = side - 2 - (v < 3 ? 2 : 0) + (v > depth - 4 ? 1 : 0)
          if (z > 28 + (v >> 1) || z < 7) k--
          if (v === 3 || (z % 9 === 8 && random(2))) k++
          if (z % 9 === 0 || (v === 10 && z % 18 < 9)) k -= 2
          if (z >= spring - 4) k += z === spring - 4 ? -2 : 1
          grid[at(p, z + v)] = stone(k)
        }
        for (let t = radius - 1; t >= 0; t--) {
          const top = inner(t),
            low = inner(t + 1) + 1
          if (top < low) continue
          const k = Math.max(2, side - 3 - ((top - spring) >> 3))
          for (let z = low - 1; z < top; z++) {
            grid[at(p + t - radius, z + v)] = stone(k + (z % 8 === 0 ? -1 : 0))
          }
        }
      }
    }
    // Uneven courses along the broken silhouette: [left edge, coping height].
    const crown = [
      [0, 54],
      [5, 66],
      [11, 76],
      [17, 84],
      [25, 92],
      [39, 92],
      [53, 99],
      [67, 90],
      [82, 90],
      [94, 97],
      [109, 97],
      [123, 90],
      [135, 83],
      [147, 76],
      [154, 84],
      [162, 91],
      [176, 91],
      [191, 98],
      [204, 84],
      [212, 73],
      [218, 61],
      [224, 0],
    ]
    for (const j of [1, 6, 7, 9, 12, 13, 15, 17, 20]) crown[j][1] += 6 * (random(3) - 1)
    for (let j = crown.length - 2; j >= 0; j--) {
      const [a, top] = crown[j],
        b = crown[j + 1][0]
      const previous = j ? crown[j - 1][1] : 0
      if (previous < top) {
        for (let v = 1; v <= depth; v++) {
          for (let z = previous; z < top; z++) {
            const seam = z % 9 === 0 || (v + 7 * Math.floor(z / 9)) % 16 === 0
            grid[at(a - v, z + v)] = stone(side - 1 - (seam ? 2 : 0))
          }
        }
      }
      for (let u = a; u < b; u++) {
        const t = ((u - 4) % 72) - 36,
          d = Math.abs(t)
        const opening = d < radius ? inner(t) : 0
        for (let z = opening; z < top; z++) {
          const row = Math.floor(z / 9),
            joint = (u + ((row * 7) % 19)) % 17
          let k = front + (Math.floor((u + ((row * 7) % 19)) / 17 + row * 3) % 4 === 0 ? 0 : -1)
          if (!joint || !(z % 9)) k -= 2
          else if ((joint === 1 || z % 9 === 8) && random(4)) k++
          if (z < 16) k -= 2
          if (z < 36 && z > 30 + (joint >> 2)) k -= 2
          if (top - z < 13) k -= 2
          if (!random(35)) k--
          if (z >= spring && d <= 34) {
            const dy = (z - spring) / rise,
              dx = t / radius
            const r = Math.hypot(dx, dy)
            if (r < 1.34) {
              const segment = (Math.atan2(dy, dx) * 13) / Math.PI
              const f = segment % 1
              k = front + (Math.floor(segment) % 3 === 1 ? 1 : 0)
              if (r > 1.29) k -= 4
              else if (r > 1.24) k += 2
              else if (f < 0.11) k -= 4
              else if (f < 0.23) k++
              if (r < 1.04) k -= 2
              if (Math.abs(segment - 6.5) < 0.46) k += 2
            }
          } else if (z < spring && d >= radius && d < 33) {
            if (d === radius) k -= 3
            if (d === radius + 1) k += 2
            if (d === 32) k -= 2
          }
          grid[at(u, z)] = stone(k)
        }
      }
      block(a, b, -1, depth + 1, top - 7, top, random(3) - 2)
    }
    for (const p of [220, 148, 76, 4]) {
      const a = Math.max(0, p - 11),
        b = Math.min(224, p + 11)
      block(a - 1, b + 1, -2, depth + 1, 0, 6, -3, a, b)
      block(a, b, -1, depth, 6, 9, -1, a, b)
      block(a, b, -1, depth, spring - 6, spring - 3, -2, a, b)
      block(a - 1, b + 1, -2, depth + 1, spring - 3, spring, 0, a, b)
    }
    // A carved lozenge between the archivolts, repeated on each keystone.
    for (const p of [40, 76, 112, 148, 184]) {
      const middle = p === 76 || p === 148
      const z = middle ? 61 : 79,
        r = middle ? 6 : 3
      for (let u = -r; u <= r; u++) {
        for (let t = -r; t <= r; t++) {
          const d = Math.abs(u) + Math.abs(t)
          if (d > r) continue
          const k = d === r ? -3 : d === r - 1 ? 2 : !u || !t ? 1 : -2
          grid[at(p + u, z + t)] = stone(front + k + (t > 0 ? 1 : 0))
        }
      }
    }
    // Islets of lichen interrupt the clean highlights across the parapet.
    for (const j of [2, 4, 8, 10, 14, 17, 18]) {
      const [a, top] = crown[j],
        v = 7 + random(10)
      const p = a + 2 - v
      spray(p, -(p >> 1) - top - v, 3 + random(4), 22 + random(4))
    }
    for (const p of [5, 76, 148, 218]) {
      spray(p - 10, -(p >> 1) - 3, 8, 20)
      tuft(p, -(p >> 1) - 5, 22)
      spray(p + 7, -(p >> 1) - 1, 5, 21)
      const tendril = p - 14 - random(8),
        baseRow = -(p >> 1) - 6
      const height = 5 + random(15)
      for (let j = 0; j < height; j += 2) {
        leaf(tendril + random(4), baseRow - j, 18 + random(4))
      }
      if (height > 14) tuft(tendril, baseRow - 3, 21)
    }
    ivy(8, -65, 7, 34, 23)
    ivy(19, -91, 6, 23, 24)
    ivy(66, -127, 12, 39 + random(24), 25)
    ivy(84, -132, 8, 27, 23)
    ivy(125, -154, 7, 19, 24)
    ivy(151, -157, 8, 22 + random(28), 24)
    if (random(2)) ivy(142, -115, 5, 22, 22)
    else ivy(72, -80, 5, 20, 23)
    ivy(200, -198, 9, 29, 25)
    ivy(212, -181, 6, 47, 22)
    tuft(47, -117, 24)
    tuft(173, -181, 24)
  }

  // Cast the broken silhouettes of the leaves only onto existing masonry.
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] < 17) continue
    const shade = i + 5 * w - 3 * dir
    if (grid[shade] && grid[shade] < 17) grid[shade] = stone(grid[shade] - 4)
  }
  const image = document.createElement('canvas')
  image.width = w
  image.height = h
  const ctx = image.getContext('2d')
  const data = ctx.createImageData(w, h),
    pixels = new Uint32Array(data.data.buffer)
  for (let i = 0; i < grid.length; i++) if (grid[i]) pixels[i] = colors[grid[i]]
  ctx.putImageData(data, 0, 0)
  c.save()
  c.translate(x, y)
  c.scale(scale * dir, scale)
  c.imageSmoothingEnabled = false
  c.drawImage(image, -left, -base)
  c.restore()
}

export function arcade(c, x, y, dir, scale, seed) {
  masonry(c, x, y, dir, scale, seed, false)
}

export function column(c, x, y, scale, seed) {
  masonry(c, x, y, 1, scale, seed, true)
}
