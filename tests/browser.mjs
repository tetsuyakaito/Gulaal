// Run with node tests/browser.mjs after npx playwright install chromium.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  logLevel: 'error'
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.setDefaultTimeout(8000)

  // Use real key events and the game's own animation loop. A single 80 ms
  // frame stays under the game's 90 ms cap, even under software rendering.
  await page.clock.install({ time: new Date('2025-01-01T00:00:00Z') })
  await page.clock.pauseAt(new Date('2025-01-01T00:01:00Z'))
  const read = () => page.evaluate(() => window.testGame.read())
  async function advance(label, condition) {
    let state
    for (let frame = 0; frame < 45; frame++) {
      await page.clock.fastForward(80)
      assert.deepEqual(errors, [])
      state = await read()
      if (condition(state)) return state
    }
    assert.fail(`${label} timed out at ${JSON.stringify(state)}`)
  }

  await page.goto(server.resolvedUrls.local[0] + '?test')
  const keys = page.keyboard
  assert.equal((await read()).mode, 'title')
  assert.equal(await page.locator('#resume').isVisible(), false)
  await keys.press('Enter')
  const pages = new Set()
  for (const key of ['ArrowRight', 'Space', 'Enter', 'Enter', 'Enter', 'Enter']) {
    assert.equal((await read()).mode, 'book')
    pages.add(await page.locator('#book h2').innerText())
    await keys.press(key)
  }
  assert.equal(pages.size, 6)
  await advance('pass through the mural',s=>s.mode==='game')
  assert.equal((await read()).roomIndex, 0)
  assert.ok(await page.locator('#world').isVisible())

  assert.deepEqual(await page.locator('#practice kbd').allTextContents(),['←','→','↑','Z','X','C'])
  for(const key of ['a','s','d','e','w','j','k','q','Shift','Space'])await keys.press(key)
  await page.clock.fastForward(80)
  const still=await read()
  assert.ok(still.p.ground&&!still.p.dash&&!still.p.attack&&!still.view)
  await keys.down('ArrowRight')
  await advance('fall into the gap', ({ p }) => p.dead > 0 && p.y < 0)
  await keys.up('ArrowRight')
  const respawn = await advance('respawn', ({ p }) => !p.dead && p.ground)
  assert.equal(respawn.p.on, 0)
  assert.equal(respawn.p.x, 0)

  await keys.press('x')
  await advance('turn the mask', state => state.view === 1)
  await keys.down('ArrowRight')
  await advance('approach edge', ({ p }) => p.x >= 3)
  await keys.down('ArrowUp')
  await advance('jump', ({ p }) => p.y > 1 && !p.ground)
  await advance('land on painted bridge', ({ p }) => p.on === 1)
  await keys.up('ArrowUp')
  await advance('cross bridge', ({ p }) => p.x >= 10)
  await keys.down('ArrowUp')
  await advance('reach the arch', state => state.mode === 'changing')
  await keys.up('ArrowUp')
  await keys.up('ArrowRight')
  await advance('enter Kite Court', state => state.mode === 'game' && state.roomIndex === 1)

  await keys.press('Escape')
  assert.ok(await page.getByRole('dialog', { name: 'Paused' }).isVisible())
  const paused = await read()
  await keys.press('Space')
  await page.clock.fastForward(500)
  assert.deepEqual(await read(), paused)
  await keys.press('Escape')
  await advance('resume play', state => state.clock > paused.clock)
  assert.ok((await read()).p.ground, 'Paused jump must not be buffered')

  await keys.press('m')
  await page.reload()
  assert.ok(await page.locator('#resume').isVisible())
  assert.ok(await page.getByRole('button', { name: 'Enable audio' }).isVisible())
  await keys.press('Enter')
  const saved = await advance('continue saved game', state => state.mode === 'game')
  assert.equal(saved.roomIndex, 1)
  assert.equal(saved.enemy.length, 2)
  await keys.press('z')
  await advance('slash', ({ p }) => p.attack > 0)
  await keys.press('c')
  await advance('dash', ({ p }) => p.dash > 0 && p.x > 0)
  await keys.press('r')
  await advance('return to safety', ({ p }) => p.dead > 0)
  await advance('return to starting ledge', ({ p }) => !p.dead && p.on === 0)

  async function jumpFrom(x, ledge, { coastAt, slash = false } = {}) {
    await keys.down('ArrowRight')
    await advance('run toward jump', ({ p }) => p.x >= x)
    await keys.down('ArrowUp')
    if (coastAt) {
      await advance('release before landing', ({ p }) => p.x >= coastAt)
      await keys.up('ArrowRight')
    }
    if (slash) {
      await advance('descend toward kite', ({ p }) => p.vy < 0 && p.y < 2.4)
      await keys.press('z')
    }
    await advance('land on ledge ' + ledge, ({ p }) => p.on === ledge)
    await keys.up('ArrowUp')
    if (!coastAt) await keys.up('ArrowRight')
  }

  async function defeatKite(index) {
    for (let i = 0; i < 10; i++) {
      const { p, enemy } = await read()
      const dx = enemy[index].x - p.x
      const key = dx < 0 ? 'ArrowLeft' : 'ArrowRight'
      const approach = dx * p.face < 0 || Math.abs(dx) > 2
      if (approach) await keys.down(key)
      await keys.press('z')
      await page.clock.fastForward(80)
      if (approach) await keys.up(key)
      if (!(await read()).enemy[index].hp) return
    }
    assert.fail('Could not defeat kite ' + index + ': ' + JSON.stringify(await read()))
  }
  await jumpFrom(1.6, 1)
  await keys.press('x')
  await advance('ride the ledge', ({ p, view }) => p.x > 13 && view === 1)
  await defeatKite(0)
  assert.match(await page.locator('#objective').innerText(), /1\/2/)
  await jumpFrom(19.5, 3)
  await jumpFrom(25, 4, { coastAt: 28 })
  await jumpFrom(29.5, 5, { coastAt: 33, slash: true })
  await defeatKite(1)
  assert.match(await page.locator('#objective').innerText(), /reach the arch/i)
  await keys.down('ArrowRight')
  await advance('open the book', state => state.mode === 'book')
  await keys.up('ArrowRight')
  await keys.press('Enter')
  await page.clock.runFor(2400)
  assert.ok(await page.locator('#book .fb-answer').isVisible())
  await keys.press('Enter')
  await advance('enter the courtyards', state => state.roomIndex === 2 && state.mode === 'game')

  // Jump to the boss room boundary. The fight itself uses keyboard inputs only.
  await page.evaluate(()=>window.testGame.start(4))
  await keys.press('x')
  await advance('shift with the Keeper visible',s=>s.view===1)
  let heldDirection=''
  for(let i=0;i<320;i++){
    const s=await read()
    if(s.mode==='book')break
    const keeper=s.enemy[0]
    const dx=(keeper.hp ? keeper.x : 11.5)-s.p.x
    const opposite=Math.sign(dx)!==s.p.face
    let next=Math.abs(dx)>2.3||opposite||!keeper.hp ? (dx<0?'ArrowLeft':'ArrowRight') : ''
    if(!keeper.hp&&s.view!==0){
      next=''
      if(s.view===1&&s.p.ground)await keys.press('x')
    }else if(!keeper.hp&&Math.abs(dx)<.8){
      next=''
      if(s.mode==='game'&&s.p.ground)await keys.press('z')
    }
    if(keeper.hp&&s.p.ground&&(keeper.y>2.65||keeper.mode==='warn'&&keeper.clock<.15||keeper.wave&&
       Math.abs(dx)-9.2*(keeper.wave.age-.92)<3.1))await keys.down('ArrowUp')
    else if(s.p.vy<0)await keys.up('ArrowUp')
    if(next!==heldDirection){
      if(heldDirection)await keys.up(heldDirection)
      heldDirection=next
      if(next)await keys.down(next)
    }
    if(keeper.hp&&!s.p.attack)await keys.press('z')
    await page.clock.fastForward(60)
  }
  if(heldDirection)await keys.up(heldDirection)
  await keys.up('ArrowUp')
  assert.equal((await read()).mode,'book')
  assert.equal((await read()).enemy[0].hp,0)
  assert.equal(await page.locator('#book h2').innerText(),'The first drop')
  await keys.press('Enter')
  await keys.press('Enter')
  assert.equal(await page.locator('#book h2').innerText(),'A hundred and one')
  await keys.press('Enter')
  assert.equal((await read()).mode,'title')
  assert.equal(await page.locator('#resume').isVisible(),false)
  assert.deepEqual(errors, [])
  console.log('Passed keyboard story, respawn, bridge crossing, pause, saved room, mute, dash, kite combat, word puzzle, boss and reunion.')
} finally {
  await browser?.close()
  await server.close()
}
