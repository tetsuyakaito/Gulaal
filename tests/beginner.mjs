// A first-run smoke test using the controls displayed in the browser.
// No position writes or room skips until the separate boss check.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({server:{port:0,host:'127.0.0.1',hmr:false,watch:null},logLevel:'error'})
let browser
try {
  await server.listen()
  browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.clock.install({time:new Date('2025-01-01T00:00:00Z')})
  await page.clock.pauseAt(new Date('2025-01-01T00:01:00Z'))
  await page.goto(server.resolvedUrls.local[0]+'?test')
  const keys=page.keyboard
  const next=()=>page.clock.fastForward(65)
  const read=()=>page.evaluate(()=>window.testGame.read())
  const hint=()=>page.locator('#hint').textContent()
  const wait=async predicate=>{
    for(let n=0;n<50;n++){await next();if(await predicate())return}
    assert.fail(await hint())
  }
  await keys.press('Enter')
  for(let n=0;n<6;n++)await keys.press('Enter')
  await wait(async()=> (await read()).mode==='game')
  assert.match(await hint(),/Walk/)
  await keys.down('ArrowRight')
  await wait(async()=> (await hint()).includes('Turn the mask'))
  await keys.up('ArrowRight')
  await keys.press('x')
  await wait(async()=> (await read()).view===1)
  await keys.down('ArrowRight')
  await wait(async()=> (await hint()).includes('jump from the edge'))
  // Allow about 130 ms to react, then tap, without holding through the arc.
  await next();await next()
  await keys.press('ArrowUp')
  await wait(async()=> (await read()).p.on===1)
  await wait(async()=> (await hint()).includes('Jump right'))
  await next()
  await keys.press('ArrowUp')
  await wait(async()=> (await read()).roomIndex===1)
  await keys.up('ArrowRight')
  await keys.press('Escape')
  await page.locator('.bind[data-code="turn"]').evaluate(b=>b.click())
  await keys.press('s')
  await keys.press('Escape')
  for(const id of [4,17,18,19]){
    await page.evaluate(n=>window.testGame.start(n),id)
    await keys.down('ArrowRight')
    for(let n=0;n<6;n++)await next()
    await keys.up('ArrowRight')
    await keys.press('s')
    await wait(async()=> (await read()).view===1)
    await keys.press('z')
    await wait(async()=> (await read()).p.attack>0)
    assert.ok(await page.locator('#world').isVisible())
  }
  assert.deepEqual(errors,[])
  console.log('First crossing with Up taps and remapped S on four guardians passed.')
}finally{
  await browser?.close()
  await server.close()
}
