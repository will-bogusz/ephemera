// All permanent marks live in garden coordinates. Changing the aspect ratio
// stretches the stage, never the solution or the wing saved in the book.
export const acts = ['Sunlight', 'Afterglow', 'Moonrise']
export const verses = [
  'The first wing took its colour from the sun.',
  'A thread of light held two afternoons together.',
  'What the flowers kept, the wind carried on.',
  'The last warm stones began to sing.',
  'In the blue between two hours, a lantern woke.',
  'Not every light in the garden was a star.',
  'The moths came out to mend the evening.',
  'For a little while, the dark was full of wings.',
  'Nothing left the garden quite as it arrived.',
]

// Clockwise beds. At dusk, little lights caught between flowers can be
// collected mid-flight; by night a single thread can call up a whole chord.
export const beds = [
  {
    goal: 1,
    points: [
      [0.13, 0.64],
      [0.34, 0.09],
      [0.91, 0.28],
      [0.67, 0.94],
    ],
  },
  {
    goal: 2,
    points: [
      [0.51, 0.96],
      [0.07, 0.44],
      [0.34, 0.03],
      [0.92, 0.21],
      [0.83, 0.78],
    ],
  },
  {
    goal: 4,
    points: [
      [0.9, 0.6],
      [0.53, 0.96],
      [0.08, 0.75],
      [0.18, 0.2],
      [0.56, 0.05],
      [0.82, 0.12],
    ],
  },
  {
    goal: 3,
    points: [
      [0.1, 0.29],
      [0.58, 0.04],
      [0.93, 0.54],
      [0.56, 0.94],
      [0.16, 0.82],
    ],
    lights: [
      [0, 2, 0.55],
      [1, 3, 0.7],
    ],
  },
  {
    goal: 5,
    points: [
      [0.48, 0.03],
      [0.91, 0.26],
      [0.8, 0.79],
      [0.37, 0.98],
      [0.09, 0.67],
      [0.18, 0.24],
    ],
    lights: [
      [0, 4, 0.7],
      [1, 3, 0.35],
      [2, 5, 0.55],
    ],
  },
  {
    goal: 6,
    points: [
      [0.88, 0.24],
      [0.91, 0.73],
      [0.55, 0.94],
      [0.1, 0.84],
      [0.07, 0.38],
      [0.38, 0.07],
      [0.61, 0.44],
    ],
    lights: [
      [0, 3, 0.65],
      [1, 5, 0.75],
      [2, 4, 0.75],
    ],
  },
  {
    goal: 7,
    points: [
      [0.12, 0.78],
      [0.06, 0.31],
      [0.4, 0.05],
      [0.77, 0.14],
      [0.96, 0.53],
      [0.69, 0.92],
      [0.42, 0.64],
    ],
    lights: [
      [0, 2, 0.65],
      [1, 3, 0.7],
      [2, 5, 0.45],
      [4, 6, 0.45],
    ],
  },
  {
    goal: 9,
    points: [
      [0.85, 0.79],
      [0.52, 0.95],
      [0.17, 0.85],
      [0.08, 0.4],
      [0.33, 0.08],
      [0.75, 0.06],
      [0.93, 0.33],
      [0.55, 0.51],
    ],
    lights: [
      [0, 4, 0.7],
      [1, 3, 0.65],
      [2, 6, 0.75],
      [3, 5, 0.3],
    ],
  },
  {
    goal: 12,
    points: [
      [0.5, 0.98],
      [0.14, 0.78],
      [0.07, 0.3],
      [0.32, 0.07],
      [0.7, 0.05],
      [0.94, 0.32],
      [0.87, 0.8],
      [0.46, 0.43],
      [0.65, 0.65],
    ],
    lights: [
      [0, 4, 0.75],
      [1, 5, 0.25],
      [2, 4, 0.7],
      [3, 6, 0.55],
      [2, 8, 0.3],
    ],
  },
]

export const mix = (a, b, t) => a + (b - a) * t
export const clamp = (x) => Math.max(0, Math.min(1, x))
export const ease = (t) => t * t * (3 - 2 * t)
export const along = ([x, y, u, v], t) => [mix(x, u, t), mix(y, v, t)]

function crossing([x, y, u, v], [a, b, c, d]) {
  const dx = u - x,
    dy = v - y,
    ex = c - a,
    ey = d - b
  const det = dx * ey - dy * ex
  if (Math.abs(det) < 1e-6) return
  const t = ((a - x) * ey - (b - y) * ex) / det,
    s = ((a - x) * dy - (b - y) * dx) / det
  if (t > 0.001 && t < 0.999 && s > 0.001 && s < 0.999) return t
}

export function weave(index, path) {
  const { points, lights = [] } = beds[index]
  const motes = lights.map(([a, b, t]) => along([...points[a], ...points[b]], t))
  const lines = [],
    stars = [],
    caught = new Set(),
    beats = []
  for (let i = 1; i < path.length; i++) {
    const line = [...points[path[i - 1]], ...points[path[i]]]
    const events = []
    for (const thread of lines) {
      const t = crossing(line, thread)
      if (t !== undefined) events.push({ t, point: along(line, t) })
    }
    const [x, y, u, v] = line,
      dx = u - x,
      dy = v - y
    motes.forEach((m, j) => {
      if (caught.has(j)) return
      const t = ((m[0] - x) * dx + (m[1] - y) * dy) / (dx * dx + dy * dy)
      if (t > 0 && t < 1 && Math.hypot(x + dx * t - m[0], y + dy * t - m[1]) < 0.052) {
        caught.add(j)
        events.push({ t, point: m, light: j })
      }
    })
    events.sort((a, b) => a.t - b.t)
    beats.push(events)
    for (const event of events) stars.push(event.point)
    lines.push(line)
  }
  return { lines, stars, beats, motes: motes.filter((_, j) => !caught.has(j)) }
}

export function destinations(index, path) {
  return beds[index].points.map((_, i) => i).filter((i) => !path.includes(i))
}

// Relative steering: the gesture may start on the bezel side of the stage.
// Measure angles *after* projection so portrait and landscape both feel direct.
export function steer(points, from, choices, dx, dy) {
  let best = -Infinity,
    selected
  const [x, y] = points[from]
  for (const i of choices) {
    const a = points[i][0] - x,
      b = points[i][1] - y
    const score = (a * dx + b * dy) / Math.hypot(a, b)
    if (score > best) {
      best = score
      selected = i
    }
  }
  return selected
}

export function layout(w, h, index) {
  const tall = w < h * 0.88,
    short = h < 480
  const width = Math.min(w * (tall ? 0.84 : 0.725), h * 1.25)
  const height = Math.min(h * (tall ? 0.445 : short ? 0.47 : 0.51), w * 1.04)
  const left = (w - width) / 2,
    top = h * (tall ? 0.431 : 0.484) - height / 2
  const points = beds[index].points.map(([x, y]) => [left + x * width, top + y * height])
  let spacing = Infinity
  for (let i = 0; i < points.length; i++)
    for (let j = 0; j < i; j++) {
      spacing = Math.min(spacing, Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]))
    }
  const size = Math.min(74, Math.max(27, Math.min(w * 0.105, h * 0.086, spacing * 0.57)))
  return {
    points,
    left,
    top,
    width,
    height,
    size,
    project: ([x, y]) => [left + x * width, top + y * height],
  }
}

export function validPath(index, path) {
  return (
    Array.isArray(path) &&
    path[0] === 0 &&
    new Set(path).size === path.length &&
    path.every((i) => Number.isInteger(i) && i >= 0 && i < beds[index].points.length)
  )
}
