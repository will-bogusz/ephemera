import { acts, beds, validPath, verses, weave } from './flight.js'
import { colors, drawWing, names } from './wings.js'

const $ = (id) => document.getElementById(id)
const key = 'ephemera.loom.1'
const complete = (path, index) =>
  index < beds.length && validPath(index, path) && path.length === beds[index].points.length
export function readBook() {
  const blank = {
    run: [],
    path: [0],
    best: Array(9).fill(null),
    sound: true,
    motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
  let book
  try {
    book = JSON.parse(localStorage.getItem(key))
  } catch {
    return blank
  }
  if (
    !Array.isArray(book?.run) ||
    !book.run.every(complete) ||
    !Array.isArray(book.best) ||
    book.best.length !== 9 ||
    !book.best.every((p, i) => p === null || complete(p, i))
  )
    return blank
  if (
    book.run.length < 9 &&
    (!validPath(book.run.length, book.path) || complete(book.path, book.run.length))
  )
    return blank
  return book
}
export function save(book) {
  try {
    localStorage.setItem(key, JSON.stringify(book))
  } catch {
    /* Private windows can still play a complete day. */
  }
}

export function heirloom(run) {
  // A vein from every life; the more crossings made, the brighter its eyespots.
  const lines = [],
    stars = []
  run.forEach((path, index) => {
    const p = weave(index, path)
    lines.push(p.lines[0], p.lines.at(-1))
    if (p.stars.length) stars.push(p.stars[0])
    if (p.stars.length >= beds[index].goal) stars.push(p.stars.at(-1))
  })
  return { lines, stars }
}

function illustration(c, index, pattern, x, y, span) {
  drawWing(c, {
    x,
    y,
    span,
    index,
    time: 0,
    flap: 1,
    angle: 0,
    spent: 0,
    lines: pattern.lines,
    stars: pattern.stars,
  })
}

export function turnPage(book, index) {
  const path = book.best[index],
    pattern = weave(index, path || [0]),
    count = pattern.stars.length
  const open = !!path,
    unlocked = book.best.filter(Boolean).length
  $('kicker').textContent = `Book of wings · ${index + 1} / 9`
  $('heading').textContent = open ? names[index] : 'An unseen wing'
  $('verse').textContent = open
    ? verses[index]
    : index === 0
      ? 'Follow the light to the first flowers.'
      : `This wing appears in ${acts[Math.floor(index / 3)].toLowerCase()}.`
  $('folio').textContent = open
    ? `${count >= beds[index].goal ? 'Gilded · ' : ''}${count} / ${beds[index].goal} ${beds[index].goal === 1 ? 'star' : 'stars'}`
    : `${unlocked} of 9 discovered`
  const c = $('plate').getContext('2d')
  c.clearRect(0, 0, 660, 436)
  illustration(c, index, pattern, 330, 218, 492)
  if (!open) {
    c.globalCompositeOperation = 'source-in'
    c.fillStyle = '#6a827988'
    c.fillRect(0, 0, 660, 436)
    c.globalCompositeOperation = 'source-over'
  }
  $('practice').hidden = $('print').hidden = !open
  $('tabs').replaceChildren(
    ...beds.map(({ goal }, i) => {
      const mark = document.createElement('button'),
        p = book.best[i]
      mark.setAttribute('aria-label', p ? names[i] : `Undiscovered wing ${i + 1}`)
      mark.setAttribute('aria-pressed', index === i)
      mark.dataset.index = i
      mark.style.color = p ? colors[i] : '#4f6960'
      if (p && weave(i, p).stars.length >= goal) mark.style.filter = 'drop-shadow(0 0 4px #ffe08c)'
      mark.innerHTML =
        '<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M15 14Q10 3 1 3Q0 14 9 16 1 19 7 25 13 29 16 18 19 29 25 25 31 19 23 16 32 14 31 3 22 3 17 14L16 9Z"/></svg>'
      return mark
    }),
  )
}

export function keepsake(index, pattern, caption, final = false) {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 1500
  const c = canvas.getContext('2d'),
    bg = c.createRadialGradient(600, 600, 20, 600, 630, 880)
  bg.addColorStop(0, '#31504b')
  bg.addColorStop(0.67, '#10292a')
  bg.addColorStop(1, '#061819')
  c.fillStyle = bg
  c.fillRect(0, 0, 1200, 1500)
  c.strokeStyle = '#dcb775'
  c.lineWidth = 2
  c.strokeRect(40, 40, 1120, 1420)
  c.strokeRect(51, 51, 1098, 1398)
  c.textAlign = 'center'
  c.fillStyle = '#ebcd91'
  c.font = '64px Almendra, serif'
  c.fillText('Ephemera', 600, 175)
  const { lines, stars } = pattern
  for (const [x, y] of stars) {
    const a = x * 2 * Math.PI,
      r = 460 + y * 46
    c.fillText('✧', 600 + Math.cos(a) * r, 641 + Math.sin(a) * r * 0.77)
  }
  illustration(c, index, pattern, 600, 625, 894)
  c.font = '88px Almendra, serif'
  c.fillStyle = '#fff0c9'
  c.fillText(final ? 'The Dawnwing' : names[index], 600, 1104)
  c.font = '38px Alegreya, serif'
  c.fillText(final ? 'The garden remembered every flight.' : verses[index], 600, 1180, 1020)
  c.fillStyle = '#e3c48d'
  c.font = '600 26px Figtree, sans-serif'
  c.fillText(caption.toUpperCase(), 600, 1282)
  c.beginPath()
  for (const [x, y, u, v] of lines) {
    c.moveTo(520 + x * 160, 1320 + y * 90)
    c.lineTo(520 + u * 160, 1320 + v * 90)
  }
  c.stroke()
  canvas.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob),
      a = document.createElement('a')
    a.href = url
    a.download = `Ephemera - ${final ? 'Dawnwing' : names[index]}.png`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  })
}
