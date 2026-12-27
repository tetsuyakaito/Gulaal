export const defaults={left:'ArrowLeft',right:'ArrowRight',jump:'ArrowUp',attack:'KeyZ',turn:'KeyX',dash:'KeyC',down:'ArrowDown',reset:'KeyR',help:'KeyH'}
const names={left:'Walk left',right:'Walk right',jump:'Jump · hold for height',attack:'Strike',turn:'Shift painted platforms',dash:'Dash',down:'Hold with Strike to dive',reset:'Return to safety',help:'Ask for a clue'}
const caption={ArrowLeft:'←',ArrowRight:'→',ArrowDown:'↓',ArrowUp:'↑',ShiftLeft:'L Shift',ShiftRight:'R Shift',Backquote:'`',Backslash:'\\',Comma:',',Period:'.',Slash:'/',Minus:'−',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'"}
export const keyName=code=>caption[code]||code.replace(/^(Key|Digit)/,'')
export function bindings(storage){
  const map={...defaults}
  const reserved=['KeyF','KeyM','Escape','Enter','Tab']
  const valid=code=>typeof code==='string'&&!reserved.includes(code)&&(/^(Key[A-Z]|Digit\d|Space)$/.test(code)||Object.hasOwn(caption,code))
  try{
    const saved=JSON.parse(storage.read('bindings'))
    // Migrate old default jumps without discarding other custom bindings.
    if(saved?.jump==='Space'&&!Object.values(saved).includes('ArrowUp')&&!storage.read('arrowLayout'))saved.jump='ArrowUp'
    if(saved&&!storage.read('zxcLayout')){
      for(const [action,old] of Object.entries({attack:'KeyA',turn:'KeyS',dash:'KeyD'})){
        if(saved[action]===old&&!Object.values(saved).includes(defaults[action]))saved[action]=defaults[action]
      }
    }
    const codes=Object.keys(map).map(a=>saved[a])
    if(codes.every(valid)&&new Set(codes).size===codes.length)for(const a in map)map[a]=saved[a]
  }catch{}
  const matches=(action,code)=>map[action]===code
  const pressed=(set,action)=>set.has(map[action])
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
    storage.set('arrowLayout','1')
    storage.set('zxcLayout','1')
    storage.set('bindings',JSON.stringify(map))
    cancel();return true
  }
  document.querySelector('#resetKeys').onclick=()=>{
    capture=null;Object.assign(map,defaults)
    storage.set('arrowLayout','1')
    storage.set('zxcLayout','1')
    storage.set('bindings',JSON.stringify(map));render()
  }
  render()
  return {map,matches,pressed,name,cancel,change}
}
