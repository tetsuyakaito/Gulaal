import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
page.on('request',r=>{if(!r.url().startsWith('data:')&&!r.url().endsWith('Gulaal.html'))errors.push(r.url().slice(0,80))})
try{
  await page.goto(pathToFileURL(resolve('release/Gulaal.html')).href)
  await page.evaluate(()=>document.fonts.ready)
  await page.keyboard.press('Enter')
  await page.locator('#book .fb-turn').waitFor({timeout:4000})
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>document.querySelector('#world').width>640,null,{timeout:4000})
  // The 22-room tutorial now teaches movement before mask turning.
  assert.match(await page.locator('#hint').textContent(), /Walk to the edge/)
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction(()=>document.querySelector('#hint').textContent.includes('Turn the mask'),null,{timeout:4000})
  await page.keyboard.up('ArrowRight')
  await page.keyboard.press('x')
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction(()=>/jump from the edge/i.test(document.querySelector('#hint').textContent),null,{timeout:4000})
  await page.keyboard.up('ArrowRight')
  assert.ok(await page.evaluate(()=>getComputedStyle(document.querySelector('#sky')).backgroundImage.includes('data:image/webp')))
  console.log('Local HTML loaded offline, opened prologue, turned mask and loaded bundled art.')
}finally{
  await browser.close()
  assert.deepEqual(errors,[])
}
