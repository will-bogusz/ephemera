import test from 'node:test'
import assert from 'node:assert/strict'
import { beds, destinations, weave, layout, steer, validPath } from '../src/flight.js'

for (const [index, bed] of beds.entries()) {
  test(`flight ${index + 1}: deliberate routes can gild the wing, simple ones can miss`, (t) => {
    let best = -1,
      worst = Infinity,
      route,
      wins = 0,
      total = 0
    function walk(path) {
      if (path.length === bed.points.length) {
        const n = weave(index, path).stars.length
        if (n > best) {
          best = n
          route = path
        }
        worst = Math.min(n, worst)
        total++
        if (n >= bed.goal) wins++
        return
      }
      for (const i of destinations(index, path)) walk([...path, i])
    }
    walk([0])
    t.diagnostic(
      `goal ${bed.goal}; ${wins}/${total} solutions; range ${worst}–${best}; one best: ${route}`,
    )
    assert.ok(wins > 0 && wins < total)
    assert.ok(validPath(index, route))
    for (const [w, h] of [
      [320, 568],
      [393, 852],
      [852, 393],
      [1024, 768],
      [1440, 900],
    ]) {
      const { points, size } = layout(w, h, index)
      for (let i = 1; i < route.length; i++) {
        const path = route.slice(0, i),
          from = path.at(-1),
          to = route[i]
        const [x, y] = points[from],
          [u, v] = points[to]
        assert.equal(
          steer(points, from, destinations(index, path), u - x, v - y),
          to,
          `${w}x${h} step ${i}`,
        )
        // On portrait the stage must clear the thumb resting in the bottom fifth.
        if (w < h) assert.ok(v + size < 0.8 * h)
      }
    }
  })
}

test('a crossing is one star, not a shared stem or an undo artifact', () => {
  assert.equal(weave(0, [0, 2, 1]).stars.length, 0)
  assert.equal(weave(0, [0, 2, 1, 3]).stars.length, 1)
  assert.equal(weave(0, [0, 1, 2, 3]).stars.length, 0)
  assert.equal(validPath(0, [0, 2, 1, 2]), false)
  assert.equal(validPath(0, [0, 4]), false)
})
test('a caught firefly returns if that flight is undone', () => {
  const before = weave(3, [0]),
    after = weave(3, [0, 2])
  assert.equal(before.motes.length, 2)
  assert.equal(after.motes.length, 1)
  assert.equal(after.stars.length, 1)
  assert.deepEqual(after.stars[0], before.motes[0])
})
