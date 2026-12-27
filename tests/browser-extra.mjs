import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {createServer} from 'node:http'
import {dirname,extname,join,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {chromium} from 'playwright'

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const fromRoot=path=>join(root,path)
const bytes=path=>readFileSync(fromRoot(path))
const sha=data=>createHash('sha256').update(data).digest('hex')

function verifyArtifacts(){
  const standalone=bytes('release/Gulaal.html')
  const expectedHtmlHash=sha(standalone)
  const readDist=path=>readFileSync(fromRoot(join('dist',path)),'utf8')
  const uri=(path,mime)=>'data:'+mime+';base64,'+readFileSync(fromRoot(join('dist',path))).toString('base64')
  const assets=readdirSync(fromRoot('dist/assets'))
  const asset=extension=>'assets/'+assets.find(file=>file.endsWith(extension))
  const art=Object.fromEntries(readdirSync(fromRoot('dist/art')).map(file=>[file.split('.')[0],uri('art/'+file,'image/webp')]))
  const css=readDist(asset('.css'))
    .replaceAll('../art/cover.webp',()=>art.cover)
    .replace(/url\((?:\.\/)?([a-zA-Z0-9._-]+\.woff2)\)/g,(_,font)=>'url('+uri('assets/'+font,'font/woff2')+')')
  delete art.cover
  const js=readDist(asset('.js')).replaceAll('./holi.mp3',()=>uri('holi.mp3','audio/mpeg')).replaceAll('</script','<\\/script')
  const html=readDist('index.html')
    .replace(/<link rel="preload".*?>/,'')
    .replace(/<script type="module".*?<\/script>/,()=>'<script>window.gulaalArt='+JSON.stringify(art)+'</script><script type="module">'+js+'</script>')
    .replace(/<link rel="stylesheet".*?>/,()=>'<style>'+css+'</style>')
    .replace('</body>',()=>'<script type="text/plain" id="notices">'+readDist('NOTICES.txt')+'</script></body>')
  assert.equal(Buffer.from(html).compare(standalone),0,'Standalone HTML differs from existing dist assets')

  const archives=['release/Gulaal-Source.zip','release/Gulaal-Transfer.zip']
  const entriesByArchive=new Map()
  const sourceMismatches=[]
  for(const archive of archives){
    const integrity=spawnSync('unzip',['-t',fromRoot(archive)],{encoding:'utf8'})
    assert.equal(integrity.status,0,integrity.stderr||integrity.stdout)
    const listing=spawnSync('unzip',['-Z1',fromRoot(archive)],{encoding:'utf8'})
    assert.equal(listing.status,0,listing.stderr)
    const entries=listing.stdout.trim().split('\n').filter(Boolean)
    assert.equal(new Set(entries).size,entries.length,archive+' contains duplicate paths')
    for(const entry of entries){
      assert.ok(entry.startsWith('Gulaal/'),'Unexpected archive root: '+entry)
      assert.ok(!entry.split('/').includes('..'),'Unsafe archive path: '+entry)
    }
    const archivedHtml=spawnSync('unzip',['-p',fromRoot(archive),'Gulaal/release/Gulaal.html'],{maxBuffer:12*1024*1024})
    assert.equal(archivedHtml.status,0)
    assert.equal(sha(archivedHtml.stdout),expectedHtmlHash,archive+' contains a different standalone build')
    const entryMap=new Map()
    for(const entry of entries){
      const content=spawnSync('unzip',['-p',fromRoot(archive),entry],{maxBuffer:16*1024*1024})
      assert.equal(content.status,0,'Could not read '+entry)
      entryMap.set(entry,content.stdout)
      const relative=entry.slice('Gulaal/'.length)
      if(relative!=='HANDOFF.md'&&relative!=='release/Gulaal.html'){
        if(content.stdout.compare(bytes(relative))!==0)sourceMismatches.push({archive,file:relative,archivedSha256:sha(content.stdout),workingSha256:sha(bytes(relative))})
      }
    }
    entriesByArchive.set(archive,entryMap)
  }
  const [source,transfer]=archives.map(archive=>entriesByArchive.get(archive))
  for(const [entry,content] of source){
    assert.ok(transfer.has(entry),'Transfer archive is missing '+entry)
    assert.equal(content.compare(transfer.get(entry)),0,'Shared archive entry differs: '+entry)
  }
  assert.deepEqual(sourceMismatches,[],'Archive source does not match working tree')
  console.log(JSON.stringify({artifacts:{
    htmlBytes:statSync(fromRoot('release/Gulaal.html')).size,
    htmlSha256:expectedHtmlHash,
    sourceZipSha256:sha(bytes(archives[0])),
    transferZipSha256:sha(bytes(archives[1])),
    sourceEntries:source.size,
    transferEntries:transfer.size,
    transferHandoffSha256:sha(transfer.get('Gulaal/HANDOFF.md')),
    workingHandoffSha256:sha(bytes('HANDOFF.md')),
    distMatchesStandalone:true,
    sharedEntriesMatch:true,
    sourceMismatches
  }},null,2))
}

const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.mp3':'audio/mpeg','.txt':'text/plain; charset=utf-8','.woff2':'font/woff2'}
let server
let baseURL=process.env.GULAAL_URL
const artifactsOnly=process.argv.includes('--artifacts-only')
if(!baseURL&&!artifactsOnly){
  const dist=fromRoot('dist')
  server=createServer((request,response)=>{
    let file
    try{
      const pathname=decodeURIComponent(new URL(request.url,'http://localhost').pathname)
      file=resolve(dist,pathname==='/'?'index.html':pathname.slice(1))
      if(file!==dist&&!file.startsWith(dist+sep))throw new Error('Unsafe path')
      const content=readFileSync(file)
      response.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Content-Length':content.length,'Cache-Control':'no-store'})
      response.end(content)
    }catch{
      response.writeHead(404).end('Not found')
    }
  })
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)})
  baseURL='http://127.0.0.1:'+server.address().port+'/'
}

let browser
try{
  await verifyArtifacts()
  if(!artifactsOnly){
  browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
  const context=await browser.newContext({viewport:{width:960,height:540}})
  const page=await context.newPage()
  page.setDefaultTimeout(10000)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
  page.on('response',response=>{if(response.status()>=400)errors.push(response.status()+' '+response.url())})
  const storage=(key,value)=>page.evaluate(({key,value})=>{
    if(value===undefined)return localStorage.getItem('gulaal.'+key)
    localStorage.setItem('gulaal.'+key,String(value))
  },{key,value})
  const enterGame=async()=>{
    await page.waitForFunction(()=>!document.querySelector('#stage').hidden||document.querySelector('#book').childElementCount>0)
    if(await page.locator('#stage').isHidden())await page.keyboard.press('Escape')
    await page.locator('#world').waitFor({state:'visible'})
  }
  const renderSample=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
    const canvas=document.querySelector('#world')
    const gl=canvas.getContext('webgl2')
    const pixels=new Uint8Array(canvas.width*canvas.height*4)
    gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    const colours=new Set()
    let illuminated=0
    let samples=0
    for(let index=0;index<pixels.length;index+=160){
      const red=pixels[index],green=pixels[index+1],blue=pixels[index+2],alpha=pixels[index+3]
      if(alpha&&red+green+blue>24)illuminated++
      colours.add((red<<16)|(green<<8)|blue)
      samples++
    }
    resolve({width:canvas.width,height:canvas.height,lost:gl.isContextLost(),error:gl.getError(),colours:colours.size,illuminated,samples})
  })))

  await page.goto(baseURL)
  assert.equal(await page.locator('h1').innerText(),'Gulaal')
  assert.ok(await page.locator('#start').isVisible())
  await page.locator('#controls').click()
  await page.locator('.bind[data-code="right"]').click()
  await page.keyboard.press('l')
  assert.equal(JSON.parse(await storage('bindings')).right,'KeyL')
  await page.reload()
  await page.locator('#controls').click()
  assert.equal(await page.locator('.bind[data-code="right"] kbd').innerText(),'L')
  await page.locator('#back').click()
  await page.locator('#sound').click()
  assert.equal(await storage('mute'),'true')
  await page.locator('#start').click()
  await enterGame()
  assert.match(await page.locator('#room').innerText(),/^I · 1/)
  const initialHint=await page.locator('#hint').innerText()
  await page.keyboard.down('l')
  try{
    await page.waitForFunction(previous=>document.querySelector('#hint').textContent!==previous,initialHint)
  }finally{
    await page.keyboard.up('l')
  }
  assert.equal(await storage('room'),'0')
  await page.reload()
  assert.ok(await page.locator('#resume').isVisible())
  assert.equal(await page.locator('#sound').getAttribute('aria-label'),'Enable audio')
  await page.locator('#resume').click()
  await page.locator('#world').waitFor({state:'visible'})
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#heading').innerText(),'Paused')
  assert.equal(await page.locator('.bind[data-code="right"] kbd').innerText(),'L')
  await page.keyboard.press('Escape')

  const campaign=[
    [0,1,2,8],[6,5,9,17],[11,14,12,20],
    [7,3,15,18],[13,21,16,10],[19,4]
  ]
  const rooms=campaign.flatMap((ids,chapter)=>ids.map((id,index)=>({id,label:['I','II','III','IV','V','VI'][chapter]+' · '+(index+1)})))
  const renders=[]
  let framePacing
  for(const {id,label} of rooms){
    await storage('room',id)
    await storage('progress',21)
    await page.reload()
    await page.locator('#chapters').click()
    assert.equal(await page.locator('#routes section').count(),6)
    assert.equal(await page.locator('#routes button').count(),22)
    assert.equal(await page.locator('#routes button:enabled').count(),22)
    await page.locator('#routes button[data-room="'+id+'"]').click()
    await enterGame()
    assert.ok((await page.locator('#room').innerText()).startsWith(label),'Wrong chapter label for room '+id)
    const sample=await renderSample()
    assert.equal(sample.lost,false,'WebGL context lost in room '+id)
    assert.equal(sample.error,0,'WebGL error in room '+id)
    assert.ok(sample.width>0&&sample.height>0,'Zero-sized canvas in room '+id)
    assert.ok(sample.colours>16,'Blank or flat canvas in room '+id+': '+JSON.stringify(sample))
    assert.ok(sample.illuminated>100,'Insufficient rendered pixels in room '+id+': '+JSON.stringify(sample))
    const screenshot=await page.locator('#world').screenshot()
    assert.ok(screenshot.length>1000,'Missing compositor frame in room '+id)
    renders.push({id,label,...sample,screenshotSha256:sha(screenshot)})
    if(id===14){
      framePacing=await page.evaluate(()=>new Promise(resolve=>{
        const deltas=[]
        let previous
        const frame=now=>{
          if(previous!==undefined)deltas.push(now-previous)
          previous=now
          if(deltas.length<60)requestAnimationFrame(frame)
          else{
            const sorted=[...deltas].sort((a,b)=>a-b)
            resolve({medianMs:sorted[Math.floor(sorted.length*.5)],p95Ms:sorted[Math.floor(sorted.length*.95)],worstMs:Math.max(...deltas),over34Ms:deltas.filter(delta=>delta>34).length,samples:deltas.length})
          }
        }
        requestAnimationFrame(frame)
      }))
    }
    assert.deepEqual(errors,[],'Browser errors in room '+id)
  }
  await context.close()

  const mobileContext=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true})
  await mobileContext.addInitScript(()=>{
    localStorage.setItem('gulaal.room','0')
    localStorage.setItem('gulaal.progress','21')
    localStorage.setItem('gulaal.mute','true')
  })
  const mobile=await mobileContext.newPage()
  mobile.setDefaultTimeout(10000)
  mobile.on('pageerror',error=>errors.push(error.message))
  mobile.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
  await mobile.goto(baseURL)
  assert.equal(await mobile.evaluate(()=>matchMedia('(pointer:coarse)').matches),true)
  await mobile.locator('#resume').tap()
  await mobile.locator('#world').waitFor({state:'visible'})
  const touchButtons=mobile.locator('#touch button')
  assert.equal(await touchButtons.count(),7)
  assert.deepEqual(await touchButtons.allTextContents(),['←','→','↓','Turn','Dash','Hit','Jump'])
  const layout=async()=>touchButtons.evaluateAll((buttons)=>buttons.map(button=>{
    button.scrollIntoView({block:'nearest',inline:'nearest'})
    const box=button.getBoundingClientRect()
    return {text:button.textContent,left:box.left,top:box.top,right:box.right,bottom:box.bottom,width:box.width,height:box.height,visible:!!(box.width&&box.height)}
  }))
  const checkLayout=async(width,height)=>{
    const boxes=await layout()
    for(const box of boxes){
      assert.ok(box.visible,'Hidden touch button '+box.text)
      assert.ok(box.left>=0&&box.top>=0&&box.right<=width+1&&box.bottom<=height+1,'Off-screen touch button '+JSON.stringify(box))
    }
    for(let first=0;first<boxes.length;first++)for(let second=first+1;second<boxes.length;second++){
      const a=boxes[first],b=boxes[second]
      assert.ok(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,'Overlapping touch buttons '+a.text+' and '+b.text)
    }
    return boxes
  }
  const portraitLayout=await checkLayout(390,844)
  const mobileHint=await mobile.locator('#hint').innerText()
  const rightBox=await touchButtons.nth(1).boundingBox()
  const cdp=await mobileContext.newCDPSession(mobile)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rightBox.x+rightBox.width/2,y:rightBox.y+rightBox.height/2,id:1}]})
  try{
    await mobile.waitForFunction(previous=>document.querySelector('#hint').textContent!==previous,mobileHint)
  }finally{
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  await mobile.setViewportSize({width:844,height:390})
  await checkLayout(844,390)
  await mobile.setViewportSize({width:390,height:844})
  await checkLayout(390,844)
  const mobileRender=await mobile.evaluate(()=>({width:document.querySelector('#world').width,height:document.querySelector('#world').height,viewport:[innerWidth,innerHeight],coarse:matchMedia('(pointer:coarse)').matches}))
  assert.ok(mobileRender.width>0&&mobileRender.height>0)
  assert.deepEqual(errors,[])
  await mobileContext.close()
  console.log(JSON.stringify({browser:{baseURL,chromium:browser.version(),rebindPersistence:true,chapterEntries:22,renderedRooms:renders.length,framePacingRoom14:framePacing,touchPortrait:portraitLayout,mobileRender,errors}},null,2))
  }
}finally{
  await browser?.close()
  if(server)await new Promise(resolve=>server.close(resolve))
}
