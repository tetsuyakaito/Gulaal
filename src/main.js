import './style.css'
import {showBook} from './book.js'
import {game,step,isOpen,solid} from './game.js'
import {makeView} from './view.js'
import {audio} from './audio.js'

const el=id=>document.getElementById(id)
const order=[0,1,2,5,3,4]
const storage={
  read(key){try{return localStorage.getItem('gulaal.'+key)}catch{return null}},
  set(key,val){try{localStorage.setItem('gulaal.'+key,String(val))}catch{}}
}
const held=new Set(),press=new Set()
let mode='title',g,view,roomIndex=0,muted=storage.read('mute')==='true',previous='title'
const turnKeys=['KeyE','KeyQ']
const clear=()=>{press.clear();held.clear()}
function modeTo(next){
  clear();mode=next
  el('panel').hidden=next!=='panel'
  el('title').hidden=next!=='title'
  el('stage').hidden=next!=='game'&&!(next==='panel'&&previous==='game')
  el('pause').hidden=next!=='game'
  if(next==='title'){
    const saved=parseInt(storage.read('room'))
    el('resume').hidden=!order.includes(saved)
    el('start').className=el('resume').hidden?'ink':'sub'
    el('start').textContent=el('resume').hidden?'Begin the tale':'New game'
  }
  document.activeElement?.blur()
  audio.quiet(next==='panel'||document.hidden)
}
function story(kind,cb){
  modeTo('book');audio.play('page');showBook(kind,cb)
}
function start(index){
  roomIndex=index
  g=game(index)
  if(!view){
    try{view=makeView()}catch(error){
      console.error(error)
      modeTo('title')
      document.querySelector('.title-inner p').textContent='The painting needs WebGL 2. Enable graphics acceleration and reload.'
      return
    }
  }
  el('stage').classList.remove('reunion')
  view.load(g)
  storage.set('room',index)
  el('room').textContent=['I','II','III','IV','V','VI'][order.indexOf(index)]+'  ·  '+(index===4?'The Last Mural':g.r.name)
  el('boss').hidden=index!==4
  el('health').innerHTML='<i></i>'.repeat(5)
  modeTo('game');draw(0)
}
function nextRoom(){
  mode='changing';clear()
  el('fade').classList.add('out')
  setTimeout(()=>{
    const next=order[order.indexOf(roomIndex)+1]
    if(next===undefined){
      storage.set('room',-1)
      story('ending',()=>modeTo('title'))
    }else if(next===2)story('page',()=>start(next))
    else start(next)
    requestAnimationFrame(()=>el('fade').classList.remove('out'))
  },340)
}
function menu(){
  if(mode==='panel'){modeTo(previous);return}
  if(!['game','title'].includes(mode))return
  previous=mode
  const playing=mode==='game'
  el('heading').textContent=playing?'Paused':'How to play'
  el('back').textContent=playing?'Resume':'Back'
  el('home').hidden=el('retry').hidden=!playing
  modeTo('panel')
}
function setMute(value){
  muted=value;audio.setMuted(muted);storage.set('mute',muted)
  el('sound').classList.toggle('silent',muted)
  el('sound').setAttribute('aria-label',muted?'Enable audio':'Mute audio')
}
el('start').onclick=()=>story('intro',()=>start(0))
el('resume').onclick=()=>start(Number(storage.read('room')))
el('retry').onclick=()=>start(roomIndex)
el('home').onclick=()=>modeTo('title')
el('back').onclick=el('controls').onclick=el('pause').onclick=menu
el('sound').onclick=()=>{setMute(!muted);audio.start()}
el('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{el('full').hidden=true}
}
if(!document.fullscreenEnabled)el('full').hidden=true
for(const n of document.querySelectorAll('.rosette')){
  n.innerHTML='<svg viewBox="-40 -40 80 80" fill="none" stroke="currentColor">'+Array.from({length:12},(_,i)=>'<path d="M0 -6 Q-11 -18 0 -31 Q11 -18 0 -6Z M0 -16V-25 M0 -34V-37" transform="rotate('+i*30+')"/>').join('')+'<circle r="7" fill="#be305c"/><circle r="3" fill="#efdca9"/></svg>'
}
for(let i=0;i<72;i++){
  const m=document.createElement('i')
  m.style.cssText='left:'+Math.random()*100+'%;--s:'+(9+Math.random()*20)+'s;--d:-'+Math.random()*30+'s;--t:'+(i%3?'#b72e54':'#e6b06a')
  el('dust').append(m)
}
const mobile=matchMedia('(pointer:coarse)').matches
for(const [code,label] of Object.entries({KeyA:'←',KeyD:'→',KeyS:'↓',KeyE:'Turn',ShiftLeft:'Dash',KeyJ:'Hit',Space:'Jump'})){
  const btn=document.createElement('button')
  btn.textContent=label
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);held.add(code);press.add(code);e.preventDefault()}
  btn.onlostpointercapture=()=>held.delete(code)
  el('touch').append(btn)
}
setMute(muted);modeTo('title')
document.addEventListener('pointerdown',event=>{
  audio.start()
  if(event.target.closest('button'))audio.play(mode==='book'?'page':'click')
},{capture:true})
window.addEventListener('keydown',e=>{
  if(e.defaultPrevented)return
  if(mode==='game'&&e.code==='Space'&&e.repeat)e.preventDefault()
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
  audio.start()
  const k=e.code
  if(k==='KeyM'){el('sound').click();return}
  if(k==='KeyF'){el('full').click();return}
  if(mode==='book'||mode==='changing')return
  if(k==='Escape'){menu();return}
  if(mode==='title'&&['Enter','Space'].includes(k)&&!e.target.closest('button')){
    e.preventDefault();(el('resume').hidden?el('start'):el('resume')).click();return
  }
  if(mode!=='game')return
  if(k==='Space'||k.startsWith('Arrow'))e.preventDefault()
  held.add(k);press.add(k)
})
window.addEventListener('keyup',e=>held.delete(e.code))
window.addEventListener('blur',()=>{clear();if(mode==='game')menu()})
document.addEventListener('visibilitychange',()=>audio.quiet(document.hidden||mode==='panel'))
function input(){
  const down=(...keys)=>keys.some(k=>held.has(k))
  const hit=(...keys)=>keys.some(k=>press.has(k))
  const a={move:Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft')),
    jump:down('Space','KeyW','ArrowUp'),jumpPress:hit('Space','KeyW','ArrowUp'),down:down('KeyS','ArrowDown'),
    attackPress:hit('KeyJ','KeyX'),turnPress:hit(...turnKeys),dashPress:hit('ShiftLeft','ShiftRight','KeyK'),reset:hit('KeyR')}
  if(g.freeze<=0)press.clear()
  return a
}
function label(id,text){
  if(el(id).textContent!==text)el(id).textContent=text
}
function draw(dt){
  const {p,r,enemies,bells}=g
  view.draw(g,dt)
  for(const ev of g.events)audio.play(ev.type)
  g.events.length=0
  Array.from(el('health').children).forEach((e,i)=>e.classList.toggle('lost',i>=p.hp))
  const enemiesLeft=enemies.filter(e=>e.hp>0).length
  const progress=[]
  if(bells.length)progress.push('Bells '+bells.filter(Boolean).length+'/2')
  if(enemies.length&&roomIndex!==4)progress.push('Kites '+(enemies.length-enemiesLeft)+'/'+enemies.length)
  if(roomIndex===4){
    el('boss').style.setProperty('--life',enemies[0].hp*12.5+'%')
    el('stage').classList.toggle('reunion',!enemiesLeft)
  }
  label('objective',isOpen(g)?'Reach the arch':progress.join('   ·   ')|| (roomIndex===5?'Fill the lotus':'Break the seal'))
  let msg=g.time<7.5?r.hint:''
  if(roomIndex===0){
    msg=p.x>13?'':g.view===0?r.hint:p.x<6?'Move with A / D. Hold Space to jump from the edge.':'Jump across to the arch.'
  }else if(roomIndex===5&&!isOpen(g))msg=r.hint
  else if(roomIndex===2&&bellMissing())msg='Jump and strike each hanging bell with J.'
  if(g.tipTime>0)msg=g.tip
  if(roomIndex===4&&!enemiesLeft)msg='“Over here! I’m still counting.”'
  if(roomIndex===4&&enemiesLeft&&!solid(g,enemies[0]))msg='E  ·  Turn the mask to reach the Keeper.'
  if(mobile)msg=msg.replace('Move with A / D. Hold Space','Hold Jump').replace(/\bE\b/g,'Turn').replace(/\bJ\b/g,'Hit').replace('Shift','Dash')
  label('hint',msg)
  function bellMissing(){return bells.includes(false)&&g.time>9}
}
let last=performance.now(),debt=0
function animate(now){
  const dt=Math.min(.09,(now-last)/1000)
  last=now
  if(mode==='game'){
    debt+=dt
    while(debt>=1/120){step(g,input(),1/120);debt-=1/120}
    draw(dt)
    if(g.won)nextRoom()
  }else debt=0
  requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
if(import.meta.env.DEV&&location.search.includes('test')){
  window.testGame={start,read:()=>({mode,roomIndex,p:g?.p,view:g?.view,won:g?.won,enemy:g?.enemies,clock:g?.time})}
}
