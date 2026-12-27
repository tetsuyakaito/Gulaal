import assert from 'node:assert/strict'
import test from 'node:test'
import {radius} from '../src/keeper.js'
import { game, isOpen, step } from '../src/game.js'

const frameTime = 1 / 120

function playRoom(index) {
  const room = game(index)
  const player = room.p

  function describe() {
    const { x, y, vx, vy, on, hp } = player
    const enemies = room.enemies.map(enemy => enemy.hp).join(',')
    return `room ${index + 1}, x=${x.toFixed(2)}, y=${y.toFixed(2)}, vx=${vx.toFixed(2)}, vy=${vy.toFixed(2)}, ledge=${on}, health=${hp}, view=${room.view.toFixed(2)}, enemies=[${enemies}]`
  }

  function tick(input = {}) {
    step(room, input, frameTime)
    assert.equal(player.dead, 0, `The route must stay alive (${describe()})`)
  }

  function moveToward(x) {
    const brake = player.ground ? 74 : 43
    const stop = player.x + player.vx * Math.abs(player.vx) / (2 * brake)
    return Math.abs(x - stop) < .033 ? 0 : Math.sign(x - stop)
  }

  function canSlash() {
    return room.freeze <= 0 && player.attack <= frameTime && player.dash <= frameTime
  }

  function slashInReach() {
    return canSlash() && room.enemies.some(enemy => {
      const dx = enemy.x - player.x
      const dy = enemy.y - player.y - .75
      return enemy.hp > 0 && Math.abs(dx) < 2.15 && dx * player.face > -.62 && Math.abs(dy) < 1.25
    })
  }

  function walkTo(x) {
    for (let frame = 0; frame < 450; frame++) {
      if (frame >= 6 && player.ground && Math.abs(player.x - x) < .09 && Math.abs(player.vx) < 1) return
      tick({ move: moveToward(x) })
    }
    assert.fail(`Could not walk to ${x} (${describe()})`)
  }

  function turn() {
    while (room.freeze > 0) tick()
    assert.ok(player.ground, `Turn starts on a ledge (${describe()})`)
    const target = 1 - room.view
    tick({ turnPress: true })
    for (let frame = 0; frame < 55; frame++) tick()
    assert.equal(room.view, target, `Turn completes (${describe()})`)
  }

  function jumpTo(x, ledge, { dashAt, slashAt, diveAt, attack = false } = {}) {
    while (room.freeze > 0) tick()
    const firstEvent = room.events.length
    let rebounded = false

    tick({ move: moveToward(x), jump: true, jumpPress: true })
    for (let frame = 1; frame < 225; frame++) {
      if (frame > 2 && player.ground) {
        const events = room.events.slice(firstEvent).map(event => event.type)
        assert.equal(player.on, ledge, `Jump toward ${x} landed on the expected ledge (${describe()})`)
        assert.ok(events.includes('jump'))
        if (dashAt !== undefined) assert.ok(events.includes('dash'))
        if (diveAt !== undefined) assert.ok(rebounded, `Down-slash bounced off a kite (${describe()})`)
        return
      }
      const down = frame === diveAt
      tick({
        move: moveToward(x),
        jump: true,
        dashPress: frame === dashAt,
        attackPress: down || frame === slashAt || (attack && slashInReach()),
        down
      })
      if (diveAt !== undefined && frame >= diveAt && player.vy >= 10 && !player.dive) rebounded = true
    }
    assert.fail(`Could not land the jump toward ${x} (${describe()})`)
  }

  function fight(enemy, health = 0) {
    const reach = enemy.boss ? 2.75 : 2.25
    for (let frame = 0; frame < 650 && enemy.hp > health; frame++) {
      const dx = enemy.x - player.x
      const direction = Math.sign(dx)
      const facingEnemy = player.face === direction
      const move = Math.abs(dx) > reach - .28 || !facingEnemy ? direction : 0
      const wave=enemy.wave
      const hop=wave&&Array.from({length:wave.count},(_,i)=>Math.abs(dx)-radius(wave,i)).some(d=>d>0&&d<3.1)
      tick({ move, jumpPress:!!hop&&player.ground,jump:true, attackPress: canSlash() && facingEnemy && Math.abs(dx) < reach })
    }
    if(enemy.boss)for(let n=0;n<150&&!player.ground;n++)tick()
    assert.equal(enemy.hp, health, `Guardian should reach ${health} health (${describe()})`)
  }

  function leave() {
    assert.ok(isOpen(room), `The room's objectives are complete (${describe()})`)
    for (let frame = 0; frame < 300 && !room.won; frame++) tick({ move: moveToward(room.r.door) })
    assert.ok(room.won, `Could not reach the open arch (${describe()})`)
  }

  return { room, player, tick, walkTo, turn, jumpTo, fight, leave }
}

test('The Borrowed Bridge comes within jumping range after turning', () => {
  const { walkTo, turn, jumpTo, leave } = playRoom(0)

  walkTo(3.2)
  turn()
  jumpTo(9.55, 1)
  walkTo(11)
  jumpTo(15.7, 2)
  leave()
})

test('The Kite Court carries the player on a painted ledge and opens after both kites', () => {
  const { room, player, walkTo, turn, jumpTo, fight, leave } = playRoom(1)

  walkTo(3.3)
  jumpTo(7.4, 1)
  walkTo(7.6)
  const nearSide = player.x
  turn()
  assert.ok(player.x - nearSide > 6, 'Turning carries the player toward the opposite bank')
  assert.equal(player.on, 1)
  fight(room.enemies[0])
  assert.equal(isOpen(room), false)

  walkTo(19.9)
  jumpTo(25.1, 3)
  walkTo(26.55)
  jumpTo(29.6, 4)
  walkTo(30.15)
  jumpTo(34.2, 5, { attack: true })
  fight(room.enemies[1])
  leave()
})

test('Courtyards require three calls, mistake recovery and a bridge ride',()=>{
  const {room,walkTo,jumpTo,turn,tick,fight,leave}=playRoom(2)
  walkTo(3);jumpTo(7,1);turn();jumpTo(15,2)
  function strike(i){
    walkTo(15+2.7*i)
    tick({attackPress:true})
    for(let n=0;n<40;n++)tick()
    if(room.chime.wait>0)for(let n=0;n<106;n++)tick()
  }
  strike(0);strike(4)
  assert.equal(room.chime.beat,1)
  strike(2)
  assert.equal(room.chime.round,1)
  strike(2);strike(1);strike(3)
  assert.equal(room.chime.round,2)
  assert.ok(room.r.slabs[3][4])
  strike(3);strike(2);strike(0);strike(4)
  assert.equal(room.chime.round,3)
  assert.ok(!room.r.slabs[3][4])
  turn()
  walkTo(27);jumpTo(31,3);turn();jumpTo(40,4)
  fight(room.enemies[0]);leave()
})

test('The Falling Sky can be crossed using a kite rebound and an air dash', () => {
  const { room, walkTo, turn, jumpTo, fight, leave } = playRoom(3)

  walkTo(3.25)
  jumpTo(7.05, 1)
  walkTo(7.2)
  turn()
  jumpTo(15.4, 2, { diveAt: 46 })
  assert.equal(room.enemies[0].hp, 2)
  fight(room.enemies[0])

  turn()
  walkTo(17.6)
  jumpTo(22, 3, { attack: true })
  fight(room.enemies[1])
  walkTo(22.3)
  turn()
  walkTo(30.5)
  jumpTo(33.2, 4, { attack: true })
  fight(room.enemies[2])

  walkTo(35.55)
  jumpTo(40.85, 5, { dashAt: 22, attack: true })
  fight(room.enemies[3])
  leave()
})

test('Break the shield, evade the paint and paint the Keeper’s umbrella', () => {
  const { room, walkTo, turn, fight, tick } = playRoom(4)
  const [keeper] = room.enemies

  for(let i=0;i<9000&&keeper.hp;i++){
    const dx=keeper.x-room.p.x
    const move=Math.abs(dx)>1.6||dx*room.p.face<-.65?Math.sign(dx):0
    const wave=keeper.wave
    const hop=wave&&Array.from({length:wave.count},(_,j)=>Math.abs(dx)-radius(wave,j)).some(x=>x>0&&x<3)
    tick({move,attackPress:!room.p.attack,jump:true,jumpPress:room.p.ground&&(hop||keeper.y>2.7||keeper.mode==='warn'&&keeper.clock<.13)})
  }
  assert.equal(keeper.hp,0)
  while(!room.p.ground||room.freeze>0)tick()
  turn()
  walkTo(room.r.door)
  assert.equal(isOpen(room),false)
  tick({attackPress:true})
  assert.ok(!room.rescued)
  turn()
  tick({attackPress:true})
  assert.ok(!room.rescued,'The last colour waits until the player is close')
  walkTo(11.5)
  tick({attackPress:true})
  assert.ok(room.rescued)
  for(let n=0;n<430;n++)tick()
  assert.ok(isOpen(room)&&room.won)
})
