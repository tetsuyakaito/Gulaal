// Run node tests/campaign.mjs. Record winning inputs from the route tests,
// then replay through Chromium in campaign order at accelerated fixed ticks.
import {registerHooks} from 'node:module'
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {createServer} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {order} from '../src/campaign.js'
if(process.env.TRACE_GULAAL){
  registerHooks({load(url,context,next){
    const mod=next(url,context)
    if(!url.endsWith('/src/game.js'))return mod
    return {...mod,source:mod.source.toString().replace('export function step(g,a,dt){',`
      export function step(g,a,dt){
        if(g.won)return
        ;(g.inputs??=[]).push({...a})
        tick(g,a,dt)
        if(g.won)globalThis.recordWin(g)
      }
      function tick(g,a,dt){`)}
  }})
  const seen=new Set()
  globalThis.recordWin=g=>{
    if(!seen.has(g.index))writeFileSync(process.env.TRACE_GULAAL+'/'+g.index,JSON.stringify(g.inputs))
    seen.add(g.index)
  }
  for(const file of readdirSync('tests').filter(f=>f.endsWith('.test.js')))await import('./'+file)
}else{
  const dir=mkdtempSync(tmpdir()+'/gulaal-')
  let browser,server
  try{
    const run=spawnSync(process.execPath,[process.argv[1]],{env:{...process.env,TRACE_GULAAL:dir},encoding:'utf8'})
    assert.equal(run.status,0,run.stderr+run.stdout.slice(-1200))
    const routes=Object.fromEntries(order.map(id=>[id,JSON.parse(readFileSync(dir+'/'+id))]))
    server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error'})
    await server.listen()
    browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
    const page=await browser.newPage({viewport:{width:800,height:450}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(routes=>{window.routes=routes;window.visited=[]},routes)
    await page.route('**/src/main.js*',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('g=game(index,Math.random)','g=game(index);window.visited.push(index)')
        .replace('debt+=dt','debt+=1')
        .replace('step(g,input(),1/120)','if(g.won)break;step(g,window.routes[roomIndex].shift(),1/120)')
      await route.fulfill({response,body})
    })
    await page.goto(server.resolvedUrls.local[0]+'?test')
    await page.click('#start')
    for(let n=0;n<55;n++){
      await page.waitForFunction(()=>['book','title'].includes(window.testGame.read().mode),null,{timeout:15000})
      if(await page.isVisible('#start'))break
      if(await page.isVisible('.fb-never')){await page.click('.fb-never');await page.waitForSelector('.fb-answer:not([hidden])')}
      await page.keyboard.press('Enter')
    }
    assert.deepEqual(errors,[])
    assert.deepEqual(await page.evaluate(()=>window.visited),order)
    assert.equal(await page.evaluate(()=>window.testGame.read().mode),'title')
    console.log('Chromium reached reunion and title via all',order.length,'rooms.')
  }finally{
    await browser?.close()
    await server?.close()
    rmSync(dir,{recursive:true})
  }
}
