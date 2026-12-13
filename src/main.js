import { Painting } from './painting.js'
import { Music } from './music.js'
import { colors, names } from './wings.js'
import { acts, beds, weave, destinations, layout, steer, clamp, ease, mix } from './flight.js'
import { readBook, save, heirloom, turnPage, keepsake } from './book.js'

const $ = (id) => document.getElementById(id)
const app = $('app'),
  canvas = $('stage'),
  panel = $('panel'),
  nav = document.querySelector('nav')
const book = readBook(),
  art = new Painting(canvas),
  music = new Music()
const s = {
  view: 'loading',
  mode: 'loading',
  index: 0,
  phase: 0,
  age: 0,
  flash: 0,
  inherited: weave(0, [0]),
}
let clock = 0,
  last = 0,
  pointer = null,
  page = 0,
  practice = false,
  loaded = false
const empty = () => weave(0, [0])
const dayPhase = (i) => Math.floor(i / 3)
function setMode(mode) {
  s.mode = mode
  app.dataset.mode = mode
  s.age = 0
  pointer = null
}
function view(name) {
  s.view = app.dataset.scene = name
  $('title').hidden = name !== 'title'
  $('hud').hidden = $('pause').hidden = name !== 'play'
  $('coda').hidden = true
  nav.hidden = false
}
function resize() {
  pointer = null
  art.resize(app.clientWidth, app.clientHeight)
  s.layout = layout(art.w, art.h, s.index)
  if (loaded) art.draw(s, clock, 0, book.motion)
}
function title() {
  practice = false
  view('title')
  setMode('title')
  s.phase = 0
  s.index = 0
  s.trip = null
  s.inherited = empty()
  $('begin').textContent = book.run.length || book.path.length > 1 ? 'Continue' : 'Begin'
  music.scene(0)
}
function begin() {
  music.setEnabled(book.sound)
  music.play('begin')
  if (book.run.length === beds.length) finale()
  else openLife(book.run.length, book.path)
}
function openLife(index, path = [0], birth = false) {
  view('play')
  s.index = index
  s.path = path
  s.layout = layout(art.w, art.h, index)
  s.phase = dayPhase(index)
  s.sinceLanding = 2
  s.trip = null
  s.inherited = index > 0 && !practice ? weave(index - 1, book.run[index - 1]) : empty()
  music.scene(index)
  $('act').textContent = practice ? 'Reprise' : `${acts[dayPhase(index)]}  ·  ${index + 1} / 9`
  $('species').textContent = names[index]
  $('progress').replaceChildren(
    ...beds.map((_, i) => {
      const dot = document.createElement('i')
      dot.className = i === index ? 'current' : i < index ? 'past' : ''
      return dot
    }),
  )
  rest()
  if (birth) {
    setMode('birth')
    music.play('birth')
    s.flash = 0.74
  }
}
function select(target, sound = true) {
  if (sound && s.target !== target) music.play('aim', target)
  s.target = target
  s.preview = weave(s.index, [...s.path, target])
  const forecast = s.preview.beats.at(-1).length
  $('announce').textContent =
    `${names[s.index]}. Flower ${target + 1}. ${forecast} new stars. ${s.choices.length} flowers left.`
}
function cycle(step) {
  const choices = s.choices
  select(choices[(choices.indexOf(s.target) + step + choices.length) % choices.length])
}
function report(count) {
  const goal = beds[s.index].goal
  $('score').classList.toggle('gilded', count >= goal)
  $('score').querySelector('span').textContent = `${count} / ${goal}`
}
function guide(line, sub = '') {
  $('hint').textContent = line
  $('subhint').textContent = sub
}
function rest() {
  setMode('rest')
  s.trip = null
  s.pattern = weave(s.index, s.path)
  s.choices = destinations(s.index, s.path)
  // First flight shows the long diagonal, so the player can cross it next.
  select(s.index === 0 && s.path.length === 1 ? 2 : s.choices[0], false)
  report(s.pattern.stars.length)
  $('rewind').disabled = s.path.length === 1
  const n = s.path.length,
    i = s.index
  if (i === 0 && n === 1)
    guide('Tap to fly to the glowing bud', 'Drag anywhere to aim · Hold still to cycle')
  else if (i === 0) guide('Cross a thread to make a star', 'Visit every flower once')
  else if (i === 1 && n === 1)
    guide('Weave stars into your wings', 'Reach the star goal to gild this page')
  else if (i === 2 && n === 1)
    guide('Each flight leaves colour behind', 'Undo a turn to try another path')
  else if (i === 3 && n === 1) guide('Fly through the fireflies', 'Each light becomes another star')
  else if (i === 6 && n === 1) guide('Catch a constellation', 'A single thread can cross many others')
  else if (i > 6 && n === 1) guide('Choose your path', 'Hold below the garden to cycle through buds')
  else if (s.pattern.stars.length >= beds[i].goal)
    guide(
      'A gilded wing',
      s.choices.length === 1 ? 'One flower left' : `${s.choices.length} flowers left`,
    )
  else
    guide(
      s.choices.length === 1 ? 'One last flower' : `${s.choices.length} flowers left`,
      i >= 3 ? 'Cross threads or catch fireflies' : 'Cross threads to make stars',
    )
}
function fly() {
  if (s.mode !== 'rest') return
  const line = s.preview.lines.at(-1)
  const length = Math.hypot(line[0] - line[2], line[1] - line[3])
  s.trip = {
    duration: book.motion ? 0.48 + length * 0.68 : 0.38,
    next: s.preview,
    events: s.preview.beats.at(-1),
    played: 0,
  }
  setMode('fly')
  $('rewind').disabled = true
  music.play('fly', s.target)
}
function arrive() {
  const i = s.index
  s.path = [...s.path, s.target]
  s.sinceLanding = 0
  s.pattern = s.trip.next
  s.trip = null
  music.play('bloom', s.target)
  if (book.motion) art.burst(...s.layout.points[s.target], colors[i], 36, 0.8)
  if (s.path.length < beds[i].points.length) {
    if (!practice) {
      book.path = s.path
      save(book)
    }
    rest()
    return
  }
  const count = s.pattern.stars.length
  if (!book.best[i] || weave(i, book.best[i]).stars.length <= count) book.best[i] = s.path
  if (!practice) {
    book.run.push(s.path)
    book.path = [0]
  }
  save(book)
  setMode('glass')
  music.play('glass', i)
  report(count)
  guide(
    count >= beds[i].goal ? 'Gilded in starlight' : 'A wing remembered',
    practice
      ? 'Your best flight is kept in the book'
      : i === 8
        ? 'One last transformation'
        : 'Your path becomes the next wing’s markings',
  )
  $('announce').textContent = `${names[i]} complete with ${count} stars.`
}
function undo() {
  if (s.mode !== 'rest' || s.path.length <= 1) return
  const previous = s.path.at(-1)
  s.path = s.path.slice(0, -1)
  s.sinceLanding = 2
  if (!practice) {
    book.path = s.path
    save(book)
  }
  rest()
  select(previous, false)
  music.play('page')
}
function finale() {
  view('coda')
  setMode('finale')
  s.heir = heirloom(book.run)
  s.flash = 1
  s.phase = 3
  music.scene(9)
  music.play('finale')
  const count = book.run.reduce((n, path, i) => n + weave(i, path).stars.length, 0)
  s.caption = `Nine flights · ${count} ${count === 1 ? 'star' : 'stars'}`
  $('coda-label').textContent = s.caption
  $('outcome').textContent = 'The Dawnwing'
  $('reflection').textContent = 'Every path you took is written in its wings.'
  $('release').textContent = 'Let go'
}
function finish() {
  setMode('end')
  $('coda').hidden = false
  $('release').textContent = 'Fly again'
  $('outcome').textContent = 'The garden remembers.'
  $('reflection').textContent = 'Your wings are safe in the book.'
  book.run = []
  book.path = [0]
  save(book)
}
function release() {
  if (s.mode === 'end') {
    begin()
    return
  }
  if (s.mode !== 'finale' || $('coda').hidden) return
  $('coda').hidden = true
  setMode('leave')
  music.play('leave')
}
function transition(dt) {
  s.age += dt
  s.sinceLanding += dt
  s.flash = Math.max(0, s.flash - dt * 1.3)
  if (s.mode === 'rest' && pointer && !pointer.aimed && clock >= pointer.cycleAt) {
    cycle(1)
    pointer.cycleAt = clock + 0.78
  } else if (s.mode === 'fly') {
    const tr = s.trip,
      progress = ease(clamp(s.age / tr.duration))
    while (tr.played < tr.events.length && tr.events[tr.played].t <= progress) {
      const hit = tr.events[tr.played++]
      music.play('star', (s.target + tr.played) % 9)
      report(s.pattern.stars.length + tr.played)
      if (book.motion) art.burst(...s.layout.project(hit.point), '#ffe082', 23)
    }
    if (progress >= 1) arrive()
  } else if (s.mode === 'glass') {
    if (!practice)
      s.phase = mix(dayPhase(s.index), dayPhase(s.index + 1), ease(clamp((s.age - 1.04) / 1.51)))
    if (s.age - dt < 1.79 && s.age >= 1.79 && book.motion)
      art.burst(art.w / 2, art.h * 0.39, colors[s.index], 148, 2)
    if (s.age > 2.57) {
      if (practice) {
        const i = s.index
        title()
        showBook(i)
      } else if (book.run.length === 9) finale()
      else openLife(book.run.length, book.path, true)
    }
  } else if (s.mode === 'birth' && s.age > 0.92) rest()
  else if (s.mode === 'finale' && s.age > 1.7) $('coda').hidden = false
  else if (s.mode === 'leave' && s.age > 3.8) finish()
}
function frame(ms) {
  if (!loaded) return
  const dt = Math.min(0.08, (ms - last) * 0.001)
  last = ms
  if (!document.hidden && !panel.open) {
    clock += dt
    transition(dt)
    art.draw(s, clock, dt, book.motion)
  }
  requestAnimationFrame(frame)
}
function hit(x, y) {
  const points = s.layout.points
  let nearest,
    dist = Math.max(25, s.layout.size * 0.79)
  for (const i of s.choices) {
    const d = Math.hypot(x - points[i][0], y - points[i][1])
    if (d < dist) {
      nearest = i
      dist = d
    }
  }
  return nearest
}
canvas.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0 || pointer || !['rest', 'title'].includes(s.mode)) return
  canvas.setPointerCapture(e.pointerId)
  pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, cycleAt: clock + 0.68, aimed: false }
  if (s.mode === 'rest') {
    const destination = hit(e.clientX, e.clientY)
    if (destination !== undefined) {
      select(destination)
      pointer.aimed = true
    }
  }
})
function move(e) {
  if (!pointer || pointer.id !== e.pointerId || s.mode !== 'rest') return
  const dx = e.clientX - pointer.x,
    dy = e.clientY - pointer.y
  if (Math.hypot(dx, dy) < 13) return
  // Keep the preview steady through small thumb tremors on nearly parallel routes.
  if (pointer.drag && Math.hypot(dx - pointer.drag.x, dy - pointer.drag.y) < 5) return
  pointer.aimed = true
  pointer.drag = { x: dx, y: dy }
  const target = steer(s.layout.points, s.path.at(-1), s.choices, dx, dy)
  if (target !== s.target) select(target)
}
canvas.addEventListener('pointermove', move)
canvas.addEventListener('pointerup', (e) => {
  if (!pointer || pointer.id !== e.pointerId) return
  // The release coordinate can jump as a finger rolls off the screen.
  if (!pointer.drag) move(e)
  pointer = null
  if (s.mode === 'title') begin()
  else fly()
})
canvas.addEventListener('lostpointercapture', (e) => {
  if (pointer?.id === e.pointerId) pointer = null
})
canvas.addEventListener('contextmenu', (e) => e.preventDefault())

function syncAudio() {
  $('audio')
    .querySelector('use')
    .setAttribute('href', book.sound ? '#sound' : '#silent')
  $('audio').setAttribute('aria-label', book.sound ? 'Mute sound' : 'Enable sound')
}
function pauseMusic() {
  music.pause(document.hidden || panel.open)
  pointer = null
  last = performance.now()
}
function showPanel(help) {
  $('help').hidden = !help
  $('pages').hidden = help
  if (help) {
    $('heading').textContent = 'How to fly'
    $('kicker').textContent = 'Garden paused'
    $('still').checked = !book.motion
    $('retry').hidden = s.mode === 'glass'
  }
  panel.showModal()
  pauseMusic()
}
function showBook(i) {
  page = i
  turnPage(book, i)
  showPanel(false)
}
function flip(i) {
  page = (i + 9) % 9
  turnPage(book, page)
}
function journal() {
  showBook(book.best[s.index] ? s.index : Math.max(0, book.best.findLastIndex(Boolean)))
}
function toggleSound() {
  book.sound = !book.sound
  music.setEnabled(book.sound)
  syncAudio()
  save(book)
}
function pause() {
  if (s.view === 'play') showPanel(true)
}
function close() {
  panel.close()
  pauseMusic()
}
panel.addEventListener('close', pauseMusic)
panel.addEventListener('click', (e) => {
  if (e.target !== panel) return
  const r = panel.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
})
$('begin').onclick = begin
$('audio').onclick = toggleSound
$('rewind').onclick = undo
$('release').onclick = release
$('journal').onclick = journal
$('pause').onclick = pause
$('dismiss').onclick = $('resume').onclick = close
$('home').onclick = () => {
  close()
  title()
}
$('retry').onclick = () => {
  close()
  if (!practice) {
    book.path = [0]
    save(book)
  }
  openLife(s.index)
}
$('still').onchange = () => {
  book.motion = !$('still').checked
  art.dust.length = 0
  save(book)
}
$('prev').onclick = () => flip(page - 1)
$('next-page').onclick = () => flip(page + 1)
$('tabs').onclick = (e) => {
  const button = e.target.closest('button')
  if (button) flip(+button.dataset.index)
}
$('practice').onclick = () => {
  close()
  practice = true
  music.setEnabled(book.sound)
  openLife(page)
}
$('print').onclick = () => keepsake(page, weave(page, book.best[page]), $('folio').textContent)
$('save').onclick = () => keepsake(8, s.heir, s.caption, true)
window.addEventListener('keydown', (e) => {
  if (!loaded || e.altKey || e.ctrlKey || e.metaKey) return
  const key = e.key.toLowerCase()
  if (panel.open) {
    if (!$('pages').hidden) {
      if (key === 'arrowleft') flip(page - 1)
      if (key === 'arrowright') flip(page + 1)
      if (key === 'j') close()
    }
    return
  }
  if (e.repeat) return
  if (key === 'm') toggleSound()
  else if (key === 'j') journal()
  else if (key === 'escape' || key === 'p') pause()
  else if (key === 'u' || key === 'backspace') undo()
  else if (key.startsWith('arrow') && s.mode === 'rest') {
    e.preventDefault()
    canvas.focus({ preventScroll: true })
    cycle(key === 'arrowleft' || key === 'arrowup' ? -1 : 1)
  } else if (key === ' ' || key === 'enter') {
    if (document.activeElement?.matches('button:focus-visible')) return
    e.preventDefault()
    if (s.mode === 'title') begin()
    else if (s.view === 'coda') release()
    else fly()
  }
})
window.addEventListener('resize', resize)
window.addEventListener('blur', () => {
  pointer = null
})
document.addEventListener('visibilitychange', pauseMusic)
function start() {
  $('loading').hidden = true
  syncAudio()
  title()
  resize()
  loaded = true
  last = performance.now()
  requestAnimationFrame(frame)
}
start()
