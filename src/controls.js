export const defaults={left:'ArrowLeft',right:'ArrowRight',jump:'Space',attack:'KeyA',turn:'KeyS',dash:'KeyD',down:'ArrowDown',reset:'KeyR',help:'KeyH'}
const shortcuts={jump:['ArrowUp','KeyW'],attack:['KeyX','KeyJ'],turn:['KeyQ','KeyE'],dash:['ShiftLeft','ShiftRight','KeyK']}
const names={left:'Walk left',right:'Walk right',jump:'Jump · hold for height',attack:'Strike',turn:'Turn the mask on a ledge',dash:'Dash',down:'Hold with Strike to dive',reset:'Return to safety',help:'Ask for a clue'}
const caption={ArrowLeft:'←',ArrowRight:'→',ArrowDown:'↓',ArrowUp:'↑',ShiftLeft:'L Shift',ShiftRight:'R Shift',Backquote:'`',Backslash:'\\',Comma:',',Period:'.',Slash:'/',Minus:'−',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'"}
export const keyName=code=>caption[code]||code.replace(/^(Key|Digit)/,'')
export function bindings(storage){
  const map={...defaults}
  const reserved=['KeyF','KeyM','Escape','Enter','Tab']
  const valid=code=>typeof code==='string'&&!reserved.includes(code)&&(/^(Key[A-Z]|Digit\d|Space)$/.test(code)||Object.hasOwn(caption,code))
  try{
    const saved=JSON.parse(storage.read('bindings'))
    const codes=Object.keys(map).map(a=>saved[a])
    if(codes.every(valid)&&new Set(codes).size===codes.length)for(const a in map)map[a]=saved[a]
  }catch{}
  const matches=(action,code)=>map[action]===code||(!Object.values(map).includes(code)&&shortcuts[action]?.includes(code))
  const pressed=(set,action)=>set.has(map[action])||!!shortcuts[action]?.some(k=>set.has(k)&&!Object.values(map).includes(k))
  const name=a=>keyName(map[a])
  const guide=document.querySelector('#guide')
  let capture=null
  function render(){
    guide.innerHTML=Object.keys(map).map(a=>'<div><span>'+names[a]+'</span><button class="bind" data-code="'+a+'"><kbd>'+name(a)+'</kbd></button></div>').join('')
    for(const btn of guide.querySelectorAll('button'))btn.onclick=()=>{
      cancel()
      capture=btn.dataset.code
      btn.querySelector('kbd').textContent='Press key…'
      btn.classList.add('active')
    }
  }
  function cancel(){if(!capture)return;capture=null;render()}
  function change(e){
    if(!capture)return false
    e.preventDefault()
    if(e.code==='Escape'){cancel();return true}
    if(!valid(e.code)){
      guide.querySelector('.active kbd').textContent='Unavailable'
      return true
    }
    const other=Object.keys(map).find(a=>map[a]===e.code)
    if(other)map[other]=map[capture]
    map[capture]=e.code
    storage.set('bindings',JSON.stringify(map))
    cancel();return true
  }
  document.querySelector('#resetKeys').onclick=()=>{
    capture=null;Object.assign(map,defaults)
    storage.set('bindings',JSON.stringify(map));render()
  }
  render()
  return {map,matches,pressed,name,cancel,change}
}
