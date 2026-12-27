import {mirrorGuide} from './echoes.js'
import {bellGuide} from './chimes.js'
import {tactic} from './combat.js'
// Stable save ids are independent from chapter and room order.
export const chapters=[
  {name:'A third shadow',rooms:[0,1,2,8]},
  {name:'The dyers’ quarter',rooms:[6,5,9,17]},
  {name:'Two sides of the wall',rooms:[11,14,12,20]},
  {name:'The stolen morning',rooms:[7,3,15,18]},
  {name:'Her side of the story',rooms:[13,21,16,10]},
  {name:'A hundred and one',rooms:[19,4]}
]
export const order=chapters.flatMap(c=>c.rooms)
export const art={6:'lights',7:'dye',9:'dye',11:'mirror',12:'lights',13:'mirror'}
export const storyAt={2:'page',6:'thread',11:'mirror',12:'echo',7:'weaver',13:'rain',19:'keeper',4:'truth'}
export const roman=n=>['','I','II','III','IV','V','VI'][n]
export function roomLabel(index){
  const c=chapters.findIndex(c=>c.rooms.includes(index))
  return roman(c+1)+' · '+(chapters[c].rooms.indexOf(index)+1)
}
export function clue(g){
  if(g.index===4&&!g.enemies[0].hp)return 'Shift the umbrella over the Keeper. Walk next to him and use Strike to paint it.'
  if(g.r.help)return g.r.help(g)
  return ({
    0:'Turn on the ground. Jump from the edge and hold Jump until you land on the pink stone.',
    1:'Land on the pink stone first. Turn while standing on it to travel with it.',
    2:'Ring the bells in the order your sister shows you.',
    3:'Turn on each handprint. For the last gap, dash near the top of a running jump.',
    4:'Strike his shield three times or dash behind him and hit his back.',
    5:'Stand to the left of the pot. Ride the shelf to the far bank, then strike to the right.'
  })[g.index]||g.r.hint
}
export function lesson(g,button){
  const {p,index,view,r}=g
  const b=button
  if(g.duel?.hp&&g.tipTime<=0)return tactic(g,b)
  if(g.tipTime>0)return g.tip
  if(index===11)return mirrorGuide(g,b)
  if(g.prism&&g.prism.stage===0&&!g.prism.wait){
    if(p.x>12)return b('left')+'   Go back to the seals. Light the flowers before crossing.'
    return b('attack')+'   Strike a seal to turn its mirror. Light the flowers and reach the gold ring.'
  }
  if(index===0){
    if(!g.moved&&!g.turned)return b('left')+'  '+b('right')+'   Walk to the edge'
    if(!g.turned&&p.x<1.8)return b('right')+'   Follow her pink handprint'
    if(!view&&p.x<12)return b('turn')+'   Turn the mask to move the pink platform'
    if(p.x<2.1)return b('right')+'   Run towards the edge.'
    if(p.on===0||p.x<6)return 'Keep holding '+b('right')+' and press '+b('jump')+' to jump from the edge.'
    if(p.on===1&&p.x<9.6)return b('right')+'   Walk to the right edge of the pink platform.'
    if(p.x<14.4)return b('jump')+'   Jump right. Press '+b('dash')+' in the air for more distance.'
    return ''
  }
  if(index===1){
    if(p.on===0)return view?b('turn')+'   Bring the pink stone back first':'Run right and hold '+b('jump')+' to land on the pink stone.'
    if(p.on===1&&!view)return b('turn')+'   Turn while standing on the pink stone'
    if(p.on===2&&!view&&p.x>18)return b('turn')+'   Move the high platform towards the gap'
    if(p.on===1&&view&&p.x<15)return b('right')+'   Move towards the kite, then press '+b('attack')+' twice.'
    if(g.enemies[0].hp>0)return b('attack')+'   Strike twice to break a kite'
    if(p.x>26&&p.x<33)return 'Jump, then press '+b('dash')+' to dash in the air.'
  }
  if(index===2){
    const c=g.chime
    if(c.round===3){
      if(p.x<29&&view)return b('turn')+'   Bring the bridge back to this side'
      if(p.on===3&&!view)return b('turn')+'   Ride the bridge to the right'
      if(p.on===2&&!view)return 'Jump right onto the pink bridge.'
      if(p.on===3)return 'Jump right to the far bank.'
      return g.enemies[0].hp?'Watch the kite. Dash past its counterattack.':''
    }
    if(p.on===1)return view?'Jump right to the bells.':b('turn')+'   Ride the pink stone right'
    if(p.x<11)return view?b('turn')+'   Bring the pink stone back':'Jump onto the pink stone.'
    return bellGuide(g,b)
  }
  const threat=g.enemies.find(e=>!e.boss&&e.hp>0&&Math.abs(p.x-e.x)<5&&(e.wind||e.recover))
  if(threat?.style==='diver'||threat?.style==='hunter'){
    if(threat.recover)return b('attack')+'   Strike while it rests!'
    return threat.style==='diver'?b('dash')+'   Dash under the diving kite!':b('jump')+'   Jump over the red hunter!'
  }
  if(index===3&&g.time<10)return b('dash')+'   Dash in the air.   '+b('down')+' + '+b('attack')+'   Dive onto a kite to rebound.'
  if(index===4){
    if(g.rescued)return g.rescued<1?'The last pinch of pink.':'“Let it rain,” he said.'
    if(!g.enemies[0].hp){
      if(view)return b('turn')+'   Move the umbrella over the Keeper.'
      if(Math.abs(p.x-13)>3.2)return 'Go to the Keeper. You still have a little gulaal.'
      return b('attack')+'   Paint his umbrella with your last colour.'
    }
  }
  if(index===5&&!g.puzzle?.solved)return 'Knock the pink pot into the brass lotus.   '+b('turn')+' Turn    '+b('attack')+' Strike'
  if(r.solved?.(g))return ''
  return g.time<10?r.hint:''
}
