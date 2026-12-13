import { chromium, webkit, firefox } from 'playwright'
import { strict as assert } from 'node:assert'
import { mkdir } from 'node:fs/promises'
import { beds, layout } from '../src/flight.js'

const url = process.env.URL || 'http://localhost:4173',
  dir = process.env.SHOTS
const engine = process.env.ENGINE || 'chromium',
  mobile = process.env.MOBILE === '1'
const browser = await { chromium, webkit, firefox }[engine].launch({
  channel: process.env.CHANNEL || undefined,
})
try {
  const view = mobile ? { width: 390, height: 844 } : { width: 1360, height: 800 }
  const p = await browser.newPage({
    viewport: view,
    hasTouch: mobile,
    isMobile: mobile,
    deviceScaleFactor: mobile ? 2 : 1,
  })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e)
    console.error(e)
  })
  const wait = (mode) => p.waitForSelector(`#app[data-mode="${mode}"]`, { timeout: 10000 })
  const ready = () => wait('rest')
  const shot = async (name) => {
    if (dir) {
      await mkdir(dir, { recursive: true })
      await p.waitForFunction(() => {
        const stage = document.querySelector('#stage')
        return (
          Math.abs(stage.width / stage.height - innerWidth / innerHeight) < 0.01 &&
          document.getAnimations().every((a) => a.playState !== 'running')
        )
      })
      await p.screenshot({ path: `${dir}/${engine}-${mobile ? 'phone' : 'wide'}-${name}.png` })
    }
  }
  const tap = async (x, y) => (mobile ? p.touchscreen.tap(x, y) : p.mouse.click(x, y))
  const press = async (id) => (mobile ? p.tap('#' + id) : p.click('#' + id))
  const mark = async () => p.locator('#announce').textContent()
  const client = mobile && engine === 'chromium' ? await p.context().newCDPSession(p) : null
  const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  // Exercise the entire game from the lower fifth of the screen, never touching a flower.
  async function direct(points, from, to, width, height) {
    const x = Math.round(width * 0.44),
      y = Math.round(height * 0.84)
    const dx = points[to][0] - points[from][0],
      dy = points[to][1] - points[from][1]
    const scale = Math.min(44, height * 0.095) / Math.hypot(dx, dy)
    await touch('touchStart', { x, y })
    await touch('touchMove', { x: x + scale * dx, y: y + scale * dy })
    await p.waitForFunction(
      (n) => document.querySelector('#announce').textContent.includes(`Flower ${n}.`),
      to + 1,
      { timeout: 1800 },
    )
    await touch('touchMove', { x: x + scale * dx, y: y + scale * dy + 1 })
    assert.ok((await mark()).includes(`Flower ${to + 1}.`))
    await touch('touchEnd')
  }
  await p.goto(url)
  await wait('title')
  await p.evaluate(() => document.fonts.ready)
  await p.waitForFunction(() => Number(getComputedStyle(document.querySelector('#title')).opacity) === 1)
  await shot('title')
  await press('begin')
  await ready()
  await shot('sun')
  await press('audio')
  assert.equal(await p.getAttribute('#audio', 'aria-label'), 'Enable sound')
  await press('audio')
  const x = view.width * 0.5,
    y = view.height * 0.84
  await tap(x, y)
  await ready()
  assert.match(await mark(), /2 flowers left/)
  await press('rewind')
  assert.match(await mark(), /3 flowers left/)
  if (mobile) {
    await p.setViewportSize({ width: 844, height: 390 })
    await p.waitForFunction(
      () => document.querySelector('#stage').width > document.querySelector('#stage').height,
    )
    await shot('rotated')
    await tap(410, 324)
    await ready()
    assert.match(await mark(), /2 flowers left/)
    await press('rewind')
    await p.setViewportSize(view)
    await p.waitForFunction(
      () => document.querySelector('#stage').width < document.querySelector('#stage').height,
    )
    if (client) {
      await touch('touchStart', { x, y })
      await p.waitForFunction(() => document.querySelector('#announce').textContent.includes('Flower 4.'))
      await touch('touchEnd')
    } else await tap(x, y)
  } else {
    await p.keyboard.press('ArrowRight')
    await p.keyboard.press('Space')
  }
  await ready()
  assert.match(await mark(), /2 flowers left/)
  await p.reload()
  await wait('title')
  assert.equal(await p.textContent('#begin'), 'Continue')
  await press('begin')
  await ready()
  assert.match(await mark(), /2 flowers left/)
  await press('pause')
  await shot('pause')
  await press('retry')
  await ready()
  if (!mobile) {
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.move(x + 80, y - 20, { steps: 4 })
    await p.mouse.up()
    await ready()
    await press('rewind')
  }
  for (const [i, bed] of beds.entries()) {
    const rotate = client && i === 8
    const size = rotate ? { width: 844, height: 390 } : view
    if (rotate) {
      await p.setViewportSize(size)
      await p.waitForFunction(
        () => document.querySelector('#stage').width > document.querySelector('#stage').height,
      )
    }
    const { points } = layout(size.width, size.height, i)
    await ready()
    console.log(await mark())
    if (i === 3 || i === 6 || i === 8) await shot(`flight-${i + 1}`)
    const order =
      i === 0
        ? [2, 1, 3]
        : rotate
          ? [6, 8, 2, 4, 1, 5, 3, 7]
          : points
              .map((_, j) => j)
              .slice(1)
              .sort((a, b) => (a % 2) - (b % 2))
    for (const [k, j] of order.entries()) {
      if (k === 2 && [0, 4, 7].includes(i)) await shot(`threads-${i + 1}`)
      if (client) await direct(points, order[k - 1] ?? 0, j, size.width, size.height)
      else await tap(...points[j])
      await wait('fly')
      await wait(k === order.length - 1 ? 'glass' : 'rest')
    }
    if (i === 0) {
      assert.equal(await p.textContent('#score span'), '1 / 1')
      await press('journal')
      await shot('book')
      assert.match(await p.textContent('#folio'), /Gilded/)
      await press('next-page')
      assert.match(await p.textContent('#heading'), /unseen/)
      await press('prev')
      const file = p.waitForEvent('download')
      await press('print')
      assert.match((await file).suggestedFilename(), /\.png$/)
      await press('dismiss')
      if (process.env.SHORT) break
    }
  }
  if (!process.env.SHORT) {
    await wait('finale')
    await p.setViewportSize(view)
    await p.reload()
    await wait('title')
    await press('begin')
    await wait('finale')
    await p.waitForSelector('#release')
    await shot('dawn')
    const file = p.waitForEvent('download')
    await press('save')
    assert.match((await file).suggestedFilename(), /Dawnwing/)
    await press('release')
    await wait('end')
    await shot('end')
    await press('release')
    await ready()
    await press('journal')
    await press('practice')
    await ready()
    assert.equal(await p.textContent('#act'), 'Reprise')
  }
  assert.deepEqual(errors, [])
  console.log(engine, mobile ? 'touch' : 'pointer', process.env.SHORT ? 'opening' : 'complete', 'passed')
} finally {
  await browser.close()
}
