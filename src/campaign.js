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
  if(g.r.help)return g.r.help(g)
  return ({
    0:'Turn on the ground. Jump from the edge and hold Jump until you land on the pink stone.',
    1:'Land on the pink stone first. Turn while standing on it to travel with it.',
    2:'Stand on each pink stone, then Turn to bring it under a bell. Jump and strike near the top.',
    3:'Turn on each handprint. For the last gap, dash near the top of a running jump.',
    4:'When his eyes fade, change your view. Strike twice, then dash past his charge.',
    5:'Stand to the left of the pot. Ride the shelf to the far bank, then strike to the right.'
  })[g.index]||g.r.hint
}
export function lesson(g,button){
  const {p,index,view,r}=g
  const b=button
  if(g.tipTime>0)return g.tip
  if(index===0){
    if(!g.moved)return b('left')+'  '+b('right')+'   Walk to the edge'
    if(!g.turned&&p.x<1.8)return b('right')+'   Follow her pink handprint'
    if(!view&&p.x<12)return b('turn')+'   Turn the mask to bring the bridge across'
    if(p.x<6)return 'Hold '+b('jump')+' to jump from the edge'
    if(p.x<13)return 'Jump across to the glowing arch'
    return ''
  }
  if(index===1){
    if(p.x<5&&!g.turned)return 'Jump onto the handprint before turning.'
    if(p.on===1&&!view)return b('turn')+'   Turn while standing on the pink stone'
    if(g.enemies[0].hp>0)return b('attack')+'   Strike twice to break a kite'
    if(p.x>26&&p.x<33)return 'Jump, then press '+b('dash')+' to dash in the air.'
  }
  if(index===2&&g.bells.includes(false))return 'Jump and strike each bell with '+b('attack')+'.'
  if(index===3&&g.time<10)return b('dash')+'   Dash in the air.   '+b('down')+' + '+b('attack')+'   Dive onto a kite to rebound.'
  if(index===4){
    if(!g.enemies[0].hp)return '“Over here! I’m still counting.”'
    if(g.view!==g.enemies[0].phase)return b('turn')+'   Turn the mask to reach the Keeper.'
  }
  if(index===5&&!g.puzzle?.solved)return 'Knock the pink pot into the brass lotus.   '+b('turn')+' Turn    '+b('attack')+' Strike'
  if(r.solved?.(g))return ''
  return g.time<10?r.hint:''
}
