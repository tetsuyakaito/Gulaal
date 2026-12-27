import './style.css'
import {showBook} from './book.js'
import {game,step,isOpen,rooms} from './game.js'
import {makeView} from './view.js'
import {audio} from './audio.js'

const el=id=>document.getElementById(id)
import {bindings} from './controls.js'
import {order,chapters,storyAt,roman,roomLabel,lesson,clue} from './campaign.js'
const storage={
  read(key){try{return localStorage.getItem('gulaal.'+key)}catch{return null}},
  set(key,val){try{localStorage.setItem('gulaal.'+key,String(val))}catch{}}
}
const held=new Set(),press=new Set()
let mode='title',g,view,roomIndex=0,muted=storage.read('mute')==='true',previous='title'
const controls=bindings(storage)
const button=a=>mobile?({turn:'Turn',jump:'Jump',attack:'Hit',down:'↓',right:'→',left:'←',dash:'Dash',help:'?'})[a]:controls.name(a)
const savedIndex=()=>parseInt(storage.read('room'))
const unlocked=()=>Math.max(Number(storage.read('progress'))||0,order.indexOf(savedIndex()))
const touchCodes={left:'ArrowLeft',right:'ArrowRight',down:'ArrowDown',turn:'Turn',dash:'Dash',attack:'Hit',jump:'Jump'}
function askClue(){
  if(mode!=='game')return
  g.tip=clue(g);g.hints++;g.tipTime=7
  audio.play('page')
}
el('clue').onclick=askClue
let beforeRoutes
function contents(){
  beforeRoutes=mode
  modeTo('contents')
  const max=unlocked()
  el('routes').innerHTML=chapters.map(({name,rooms:ids},ch)=>
    '<section><h3>'+roman(ch+1)+' &nbsp; '+name+'</h3>'+ids.map(id=>{
      const current=savedIndex()===id,locked=order.indexOf(id)>max
      return '<button data-room="'+id+'" '+(locked?'disabled':'')+(current?' class="here"':'')+'>'+ (locked?'◇ ':current?'◆ ':'✓ ')+(id===4?'The Last Mural':rooms[id]?.name||'')+'</button>'
    }).join('')+'</section>').join('')
  for(const btn of el('routes').querySelectorAll('button:enabled'))btn.onclick=()=>enter(Number(btn.dataset.room),true)
}
el('chapters').onclick=el('indexBtn').onclick=contents
el('closeRoutes').onclick=()=>modeTo(beforeRoutes)
const clear=()=>{press.clear();held.clear()}
function modeTo(next){
  clear();controls.cancel();mode=next
  el('contents').hidden=next!=='contents'
  el('clue').hidden=next!=='game'
  el('panel').hidden=next!=='panel'
  el('title').hidden=next!=='title'
  el('stage').hidden=next!=='game'&&!(next==='panel'&&previous==='game')
  el('pause').hidden=next!=='game'
  if(next==='title'){
    const saved=savedIndex()
    el('chapters').hidden=unlocked()<1
    el('resume').hidden=!order.includes(saved)
    el('start').className=el('resume').hidden?'ink':'sub'
    el('start').textContent=el('resume').hidden?'Begin the tale':'New game'
  }
  document.activeElement?.blur()
  audio.quiet(['panel','contents'].includes(next)||document.hidden)
}
function story(kind,cb){
  modeTo('book');audio.play('page');showBook(kind,cb,controls)
}
function enter(index,replay=false){
  const book=storyAt[index] || (index===0&&replay?'intro':null)
  if(book)story(book,duration=>start(index,duration))
  else start(index)
}
let arrival
function start(index,duration=0){
  roomIndex=index
  g=game(index,Math.random)
  if(index===0)for(const {item} of keys)item.classList.remove('tried')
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
  storage.set('progress',Math.max(unlocked(),order.indexOf(index)))
  storage.set('room',index)
  el('room').textContent=roomLabel(index)+'  ·  '+(index===4?'The Last Mural':g.r.name)
  el('boss').hidden=index!==4
  el('health').innerHTML='<i></i>'.repeat(5)
  modeTo('game')
  if(duration){
    mode='changing'
    arrival={time:performance.now(),duration}
    el('stage').classList.add('arriving')
    g.arrival=1
    draw(0)
    return ()=>{
      arrival=null;g.arrival=0
      el('stage').classList.remove('arriving')
      modeTo('game');draw(0)
    }
  }
  draw(0)
}
function nextRoom(){
  mode='changing';clear()
  el('fade').classList.add('out')
  setTimeout(()=>{
    const next=order[order.indexOf(roomIndex)+1]
    if(next===undefined){
      storage.set('room',-1)
      story('ending',()=>modeTo('title'))
    }else enter(next)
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
  el('home').hidden=el('retry').hidden=el('indexBtn').hidden=!playing
  modeTo('panel')
}
function setMute(value){
  muted=value;audio.setMuted(muted);storage.set('mute',muted)
  el('sound').classList.toggle('silent',muted)
  el('sound').setAttribute('aria-label',muted?'Enable audio':'Mute audio')
}
el('start').onclick=()=>story('intro',duration=>start(0,duration))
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
for(const action of Object.keys(touchCodes)){
  const code='touch-'+action,label=button(action)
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
  if(mode==='panel'&&controls.change(e))return
  if(mode==='contents'){if(e.code==='Escape')el('closeRoutes').click();return}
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
  if(controls.matches('help',k)){askClue();return}
  if(k==='Space'||k.startsWith('Arrow'))e.preventDefault()
  held.add(k);press.add(k)
})
window.addEventListener('keyup',e=>held.delete(e.code))
window.addEventListener('blur',()=>{clear();if(mode==='game')menu()})
document.addEventListener('visibilitychange',()=>audio.quiet(document.hidden||['panel','contents'].includes(mode)))
function input(){
  const down=a=>held.has('touch-'+a)||controls.pressed(held,a)
  const hit=a=>press.has('touch-'+a)||controls.pressed(press,a)
  const a={move:Number(down('right'))-Number(down('left')),
    jump:down('jump'),jumpPress:hit('jump'),down:down('down'),
    attackPress:hit('attack'),turnPress:hit('turn'),dashPress:hit('dash'),reset:hit('reset')}
  if(a.move)g.moved=true
  if(g.freeze<=0)press.clear()
  return a
}
function label(id,text){
  if(el(id).textContent!==text)el(id).textContent=text
}
const practice=el('practice')
const keys=['left','right','jump','attack','turn','dash'].map((action,i)=>{
  const item=document.createElement('span')
  const key=document.createElement('kbd')
  item.append(key,' '+['Back','Forward','Jump','Attack','Move platforms','Dash'][i])
  practice.append(item)
  return {item,key,action}
})
function showPractice(){
  practice.hidden=mobile||roomIndex>1||roomIndex===1&&g.enemies[0].hp===0
  if(practice.hidden)return
  for(const {item,key,action} of keys){
    const name=button(action)
    if(key.textContent!==name)key.textContent=name
    const active=controls.pressed(held,action)||({jump:g.p.vy>0,attack:g.p.attack,turn:g.view!==g.target,dash:g.p.dash})[action]
    item.classList.toggle('pressed',!!active)
    if(active)item.classList.add('tried')
  }
}
function labelBoss(title){
  const name=el('boss').querySelector('span')
  if(name.textContent!==title)name.textContent=title
}
function draw(dt){
  const {p,r,enemies,bells}=g
  view.draw(g,dt)
  for(const ev of g.events)audio.play(ev.type,ev.bellIndex)
  g.events.length=0
  Array.from(el('health').children).forEach((e,i)=>e.classList.toggle('lost',i>=p.hp))
  const enemiesLeft=enemies.filter(e=>e.hp>0).length
  const progress=[]
  if(bells.length)progress.push('Bells '+bells.filter(Boolean).length+'/'+bells.length)
  if(enemies.length&&roomIndex!==4)progress.push('Kites '+(enemies.length-enemiesLeft)+'/'+enemies.length)
  if(r.objective)progress.unshift(r.objective(g))
  if(roomIndex===4){
    labelBoss(enemies[0].hp>4?'I · The Keeper’s shield':'II · Waves of gulaal')
    if(enemiesLeft)progress.push(g.duel.guarding?'Shield '+g.duel.guard+'/3':'The Keeper')
    if(!enemiesLeft)progress.push('III · The last colour')
    el('boss').style.setProperty('--life',enemies[0].hp*12.5+'%')
    el('stage').classList.toggle('reunion',!enemiesLeft)
  }
  label('objective',g.rescued?'The way home':roomIndex===0&&p.x<12?'Cross the gap':isOpen(g)?'Reach the arch':progress.join('   ·   ')|| (roomIndex===5?'Fill the lotus':roomIndex===0?'Cross the gap':roomIndex===4?'Break his spell':'Break the seal'))
  showPractice()
  const text=lesson(g,button)
  label('hint',text)
  el('hint').classList.toggle('teach',roomIndex===0&&!g.tipTime)
  el('clue').title='Ask for a clue ('+button('help')+')'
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
  }else{
    debt=0
    if(arrival){
      const u=Math.max(0,Math.min(1,((now-arrival.time)/arrival.duration-.48)/.52))
      g.arrival=1-u*u*(3-2*u)
      draw(dt)
    }
  }
  requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
if(import.meta.env.DEV&&location.search.includes('test')){
  window.testGame={start,read:()=>({mode,roomIndex,p:g?.p,view:g?.view,won:g?.won,enemy:g?.enemies,clock:g?.time,canExit:g&&isOpen(g),objective:g?.r.objective?.(g)})}
}
