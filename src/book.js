import {tale,headings} from './tale.js'
import {audio} from './audio.js'
import './book.css'

const ink = '#100e10'
const paper = '#f4e5c8'
const pink = '#f04b78'
const repeat = (count, render) => Array.from({ length: count }, (_, i) => render(i)).join('')
const place = (shape, x, y, scale = 1, mirror = false) =>
  `<g transform="translate(${x} ${y}) scale(${mirror ? -scale : scale} ${scale})">${shape}</g>`

// Each child is a cut-paper puppet with feet at (0, 0), looking right.
const bird = `<path fill="${paper}" stroke="${ink}" stroke-width="2" d="M-42-17 Q-20-18-32-31 Q-4-16-16-34 Q2-29 15-13 Q24-11 26-1 L67 13 20 9 Q3 32-25 14 L-15 12 Q-33 7-36-4 L-19 0Z"/>
<path fill="${ink}" d="M-8-8 Q5-3 18-8 Q13 12 0 8 Q-5 6-8-8M22 3L57 11 24 6Z"/>
<circle cx="9" cy="-1" r="2.3" fill="${paper}"/>
<path stroke="${ink}" stroke-width="1.5" fill="none" d="M-30-14Q-10-12-1 1M-16-19Q-7-18 0-9M-14 5Q-9 15 5 14M-8 10L-20 5M-5-24L7-14"/> `
function child(sister = false, masked = false, standing = false) {
  const hair = sister
    ? `<path d="M12-185 Q9-216-14-200 C-42-191-26-162-60-163 Q-80-165-74-181 Q-96-161-66-147 Q-29-133-23-174 L-9-176Z"/>
      <path d="M-66-148 Q-82-134-89-145 L-79-146-91-153 Q-68-147-75-160Z"/><circle cx="-27" cy="-186" r="6" fill="${pink}"/>`
    : `<path d="M24-184Q16-209-4-206L4-213Q-18-212-21-199L-33-203L-28-191L-43-191Q-27-183-34-169L-37-161L-29-165L-23-149L-15-157Z"/>`
  const legs = standing
    ? 'M-22-77L-4-75L-16-9Q-6-8-4 0H-30ZM3-79L23-73L31-9Q45-6 45 0H18Z'
    : 'M-15-78L-29-48Q-32-42-37-41L-71-53Q-76-54-79-63Q-84-68-86-57L-86-38Q-85-34-80-36Q-63-30-44-24Q-25-17-14-33L9-60ZM5-83L46-61Q62-53 58-41L52-9Q52-6 64-5Q73-3 66 0H40Q35 0 38-10L39-43L-3-56Z'
  const clothes = sister
    ? `<path d="M-13-152 Q-37-134-17-113Q-51-89-82-84Q-58-38-36-40Q-12-45 2-36 Q36-40 52-65 Q26-88 15-115L24-130Q14-149-13-152"/>
    <g fill="none" stroke="${paper}"><path d="M-73-79Q-19-22 43-69M-67-79Q-13-32 41-72M-18-114L15-113"/><path d="M-17-106L-49-72 M-12-106L-29-61 M-5-102L-9-65M5-105L9-65M12-105L24-71" opacity=".6"/></g>`
    : `<path d="M-18-143Q-30-129-21-94 L-39-79 Q-56-69-43-41 Q-18-49 1-63 Q23-41 39-41L53-60 Q38-77 23-85 Q17-107 24-135 Q17-153-18-143Z"/>
    <path stroke="${paper}" fill="none" d="M-43-51Q-17-62-8-79M46-57Q36-67 21-69M-22-95L21-99M-23-91L21-95 M-18-126L8-102"/>
    <circle cx="-16" cy="-90" r="10" fill="${ink}" stroke="${paper}"/>`
  return `<g fill="${ink}"><path d="${legs}"/>${clothes}
  <path d="M13-132 Q22-140 41-143 L61-161L61-170 Q65-174 66-164L76-173Q79-173 73-164Q84-171 78-162L69-154Q51-131 44-129L19-117Z"/>
  <path d="M-14-142 Q-26-141-36-124L-65-119L-78-125L-72-118L-83-115L-76-109L-33-110L-11-127Z"/>
  <path d="M-14-142L-16-156Q-40-173-23-193Q-9-206 12-196Q24-189 24-177L29-168L25-166Q25-151 15-152L9-152L11-140Z"/>
  ${hair}${masked ? place(bird, 6, -175, .84) : ''}
  <path fill="${pink}" d="M-18-153Q-44-160-69-144 T-131-152 Q-107-124-74-134T-18-145 Q-32-135-64-136T-106-108 Q-82-131-59-126 T-11-144 Q5-137 18-143 L16-151 Q3-146-18-153Z"/>
  <path stroke="${paper}" opacity=".8" fill="none" stroke-width="1.4" d="M49-148L57-141M-61-119L-61-110M5-122L11-127L15-121L10-116Z M-8-125L-3-129L1-122L-4-118Z"/>
  <path stroke="${paper}" fill="none" stroke-width="2" d="M51-151L60-143 M48-148L57-140 M-56-119L-56-110"/>
  </g>`
}
export const sisterInk=()=>'<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="-132 -220 235 235">'+child(true,false,true)+'</svg>'
const palm = `<g fill="${pink}" transform="rotate(-19)">
  <path d="M-19 12Q-28 3-33-14Q-32-21-26-14L-18-5Q-19-27-7-18Q12-19 19-12Q24 3 10 18Q-8 28-19 12Z"/>
  ${repeat(4,i=>`<ellipse cx="${i*12-16}" cy="${[-34,-41,-37,-27][i]}" rx="4" ry="13" transform="rotate(${i*7-10} ${i*12-16} -10)"/>`)}
</g>`

// Hard-edged onion domes, pierced screens, hanging strings of marigolds.
function pavilion(color) {
  return `<g fill="${color}"><path d="M-50 0V-113H50V0H33V-81Q32-89 25-86Q26-94 19-93Q15-97 0-105Q-15-97-19-93Q-26-94-25-86Q-32-89-33-81V0Z"/>
  <path d="M-64-111L-43-124Q-48-155-8-177L0-204L8-177Q48-155 43-124L64-111Z"/>
  <path fill="none" stroke="url(#folioHatch)" stroke-width="1.5" d="M-37-128 Q-41-151-4-175M-26-126Q-27-153-2-174M-10-127Q-11-148 0-174M5-125Q15-143 0-175M-53-117H53"/>
  <path fill="none" stroke="${color}" stroke-width="4" d="M-63-106H62M-11-180H11M-6-186H6"/><circle cy="-193" r="4"/></g>`
}
function balcony(color) {
  return `<g fill="${color}">${place(pavilion(color),5,0,1.25)}${place(pavilion(color),-95,0,.63)}${place(pavilion(color),105,0,.63)}
  <path d="M-139-12H139V38H-139Z M-155 25H155L129 48H-129Z M-111 40H111V360H-111Z"/>
  ${repeat(12,i=>`<path fill="url(#folioHatch)" d="M${i*22-131}-7h13v24h-13Z"/>`)}</g>`
}
function gate() {
  const contour = 'M94 678V358Q75 298 133 282Q113 227 191 224Q185 168 273 176Q276 135 351 130L430 60L509 130Q584 135 587 176Q675 168 669 224Q747 227 727 282Q785 298 766 358V678Z'
  const chain = `<path d="M95 260Q216 363 384 97" stroke="${ink}" stroke-width="2" fill="none"/>
  ${repeat(45, i => {
    const u=i/44, x=95+242*u+47*u*u, y=260+206*u-369*u*u
    return `<circle cx="${x}" cy="${y}" r="${i%4?4:7}" fill="${ink}"/>`+
      (i%10===0?`<path fill="${ink}" stroke="${ink}" d="M${x} ${y}v52l-6 14h12l-6-14"/>`:'')
  })}`
  return `<defs>
    <radialGradient id="folioLight" cy=".59" r=".54"><stop stop-color="#fff4d8"/><stop offset=".66" stop-color="#e3cdac"/><stop offset="1" stop-color="#867664"/></radialGradient>
    <pattern id="folioHatch" width="5" height="9" patternUnits="userSpaceOnUse"><path d="M0 9L5 0M0 5L3 0M2 9L5 5" stroke="${paper}" stroke-width=".8"/></pattern>
    <clipPath id="folioArch"><path d="${contour}"/></clipPath>
    <filter id="folioGrain"><feTurbulence type="fractalNoise" baseFrequency=".58" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
    </defs>
    <path id="folioBorder" d="${contour}" fill="none" stroke="url(#folioHatch)" stroke-width="23"/>
    <path d="${contour}" fill="none" stroke="${ink}" stroke-width="12"/>
    <path d="${contour}" fill="url(#folioLight)" stroke="${paper}" stroke-width="3"/>
    <g clip-path="url(#folioArch)">
    ${place(balcony('#b6a083'),400,450,.85)}
    ${place(balcony('#927c66'),585,458,.7)}
    ${place(balcony('#614f45'),102,522,1.4)}
    ${place(balcony('#756354'),740,480,1.15)}
    <path fill="#c1a98b" d="M90 448H306V475H340V502H374V529H405V558H455V529H490V502H524V475H555V448H772V688H90Z"/>
    ${repeat(7,i=>`<path d="M90 ${660-i*24}h${339-i*34}m${2+i*68} 0h${340-i*34}" stroke="#88715a" stroke-width="4"/>`)}
    <path d="M76 633H789V701H76Z" fill="${ink}"/>
    <path d="M76 639H789V658H76Z" fill="url(#folioHatch)"/>
    <rect width="860" height="676" filter="url(#folioGrain)" opacity=".28" />
    <path d="M94 358V621 M765 358V621" stroke="${ink}" stroke-width="11"/>
    ${repeat(26,i=>place('<path fill="none" d="M-4 0Q3 4-1 8Q-3 9 2 13" stroke="'+paper+'"/>',i<13?94:765,354+(i%13)*18,1.2))}
    ${chain}${place(chain,860,0,1,true)}
    </g>
    ${repeat(2,i=>place(`<path d="M85 337H104V636H85Z" fill="url(#folioHatch)"/><path d="M72 321H121L102 348H83Z M82 595H105L124 636H63Z" fill="${ink}" stroke="${paper}"/><path d="M71 327H115M70 620H118M65 629H122" stroke="${paper}"/>`,i*860,0,1,i))}
    <path stroke="${paper}" d="M27 635H831M135 665H718 M269 673H608" opacity=".7"/>`
}

function vignette(scene,dust){
  const boy=(x=294,y=633,s=1,flip=false)=>place(child(false,true,true),x,y,s,flip)
  const girl=(x=537,y=633,s=1,flip=true)=>place(child(true,false,true),x,y,s,flip)
  const path=(d,fill=ink,stroke='none',width=2)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'
  const thread=(d,col=pink,w=4)=>path(d,'none',col,w)
  const shadow=path('M75 0H788V690H75Z',ink)
  const orb=(x,y,r,color)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>'
  const jar=path('M-49 0 Q-118-79-66-118L-35-137V-164H35V-137L66-118Q118-79 49 0Z')+thread('M-81-100H81M-89-74H89M-29-145H29',paper,4)+repeat(10,i=>place(path('M0 0l4 6-4 6-4-6Z',pink),-70+15*i,-93))
  const light=path('M0-132V-35','none',ink,3)+path('M-25-42H25L36 0L19 36H-19L-36 0Z',pink,ink,5)+path('M-23-40H22V-55H-23ZM-16 34H16V44H-16Z')+thread('M0-38V31M-14-36Q-30 0-9 31M14-36Q30 0 9 31',paper,2)
  const crown=path('M-90-62L-103-141L-60-113L-57-162L-30-135L0-202L30-135L57-162L60-113L103-141L90-62Z',ink,paper,3)+orb(0,-108,17,pink)+thread('M-80-77L-24-84L0-65L24-84L80-77',paper,3)
  const face=path('M-88-72L-65 15L0 72L65 15L88-72Z')+path('M-66-45Q-52-6-15-24ZM66-45Q52-6 15-24Z',paper)+thread('M0-24L-8 6H4M-19 24H19',paper,3)
  const king=path('M-230 290L-173 79L-64 18H64L173 79L230 290Z')+face+crown+repeat(6,i=>thread('M-125 '+(60+i*11)+' Q0 '+(170+i*21)+' 125 '+(60+i*11),'url(#folioHatch)',5))
  const sky=repeat(12,i=>thread('M'+(122+i*50)+' 94l-45 310',ink,2))
  const flame=path('M-54 0 Q-8 40 54 0Z')+path('M0-5Q-36-15 4-78Q4-47 17-31Q29-14 0-5Z',pink)+thread('M-43 6H43',paper)
  const mirror=path('M427 114H433V634H427Z',pink)+repeat(5,i=>thread('M350 '+(320+i*43)+'l135-145',paper,6))
  const cord=thread('M96 346Q294 541 453 342T770 353',pink,6)
  const decor=()=>{
    switch(scene){
      case 'hide':return girl(580,634,1.04,true)+place(child(),243,631,.85)+place(jar,219,637,1.44)+place(jar,399,633,.8)
      case 'print':return shadow+place(palm,458,424,4.2)+place(dust,410,420,1.31)+place(child(false,false,true),250,633,1.35)
      case 'bell':return boy()+thread('M477 106V321',ink,8)+path('M352 476Q382 474 403 392Q404 320 477 303Q550 320 551 392Q572 474 602 476Z')+orb(477,482,22,ink)+thread('M382 450H572',pink,6)+thread('M605 389l38-12M605 418l57 12',pink,6)
      case 'lamps':return repeat(7,i=>place(light,142+96*i,364+42*Math.sin(i*2),.86))+boy(329,631,.85)
      case 'tusker':return path('M110 349Q219 170 416 274L493 326Q624 279 667 378L675 518Q698 569 740 508Q751 609 677 609Q606 609 613 472L507 484L490 634H415L387 494H270L232 634H159L169 465Z')+orb(590,372,10,paper)+thread('M239 284L248 408Q335 462 440 417L460 300',paper,10)+thread('M428 629Q580 599 666 638',pink,11)+place(dust,472,611,.34)
      case 'cloth':return boy(302)+path('M333 524L415 391L389 338L514 306L703 133L572 329L438 375L499 438Z',ink)+cord
      case 'reflection':return mirror+boy(342,633,1.22)+girl(520,633,1.22)
      case 'mirror':return mirror+boy(277,633,.98,true)+girl(579,633,.98,false)+place(palm,413,397,.8)+place(palm,455,397,.8,true)
      case 'steps':return shadow+repeat(3,i=>place(palm,268+i*160,483-i*78,1.53,i%2))+girl(620,633,.72)
      case 'dance':return place(child(false,true),241,631,1.06)+place(child(true),594,631,1.1)+repeat(3,i=>orb(385+46*i,424,10,pink))
      case 'sun':return orb(430,361,182,ink)+repeat(30,i=>'<g transform="rotate('+12*i+' 430 361)">'+thread('M430 182V151',ink,5)+'</g>')+place(bird,386,360,2.66)+place(dust,572,371,.6)
      case 'keeper':return place(king,431,418,1.12)+boy(181,633,.74)+girl(685,633,.76)
      case 'trapped':return place(king,429,345,.71)+place(child(),306,631,.8,true)+place(child(true),553,631,.8,true)+place(dust,403,528,.42)
      case 'sister':return girl(457,633,1.72)+thread('M316 406Q228 250 421 285L632 154',pink,7)+place(palm,304,404,.85)
      case 'hands':return shadow+repeat(6,i=>place(palm,176+i*98,555-51*i,1.13,i%2))+place(dust,433,412,1.23)
      case 'flame':return sky+girl(571,633,1.12)+boy(281,633,1.12)+place(flame,430,471,1.1)
      case 'strings':case 'line':return repeat(4,i=>thread('M'+(196+i*154)+' 120v354',i===1||i===2?pink:ink,4))+place(child(),261,578,1.2)+place(child(true),589,578,1.2,true)+place(crown,430,334,.7)
      case 'wall':return boy(320)+path('M399 0H654L685 206L497 283L541 377L423 495L435 310L378 278L449 202Z')+place(dust,465,341,.47)
      case 'release':return sky+place(bird,388,371,3.38)+place(dust,471,388,1.72)+repeat(9,i=>orb(151+i*66,568+Math.sin(i)*32,i%3+4,pink))
      case 'home':return girl(496)+place(jar,228,632,1.03)+place(king,594,501,.44)+thread('M625 336V522',ink,5)+path('M438 392Q466 295 587 280Q709 295 744 392 Q710 364 670 392 Q631 364 587 392 Q544 364 508 392 Q477 364 438 392',pink,ink,4)+thread('M508 387Q523 293 587 280Q648 292 670 387M587 280V387',paper,3)+orb(587,273,8,pink)
    }
  }
  return '<g clip-path="url(#folioArch)">'+decor()+'</g>'
}

function illustration(scene) {
  const dust = `<g fill="${pink}">${repeat(110,i=>{
    const a=i*2.4, r=10+Math.pow(i/110,1.55)*146
    return `<circle cx="${r*Math.cos(a)}" cy="${.69*r*Math.sin(a)}" r="${1+7*(1-i/110)}" opacity="${.55+.45*Math.sin(i)}"/>`
  })}</g>`
  const sunken = scene === 'taken' || scene === 'door'
  let foreground = ''
  if (scene === 'play') {
    foreground = place(child(),300,633,1.12,true) + place(child(true),587,633,1.2,true) + place(`<g class="fb-gulal">${dust}</g>`,451,411,.87)
  } else if (scene === 'taken') {
    foreground = `<g clip-path="url(#folioArch)">
    <path fill="${ink}" class="fb-hand" d="M794 75Q660 173 578 312Q517 338 497 389Q491 406 505 395L535 372Q483 440 502 450Q513 456 538 410Q507 471 529 474Q558 429 565 423Q551 469 568 465Q582 442 602 410Q603 399 621 382Q622 406 640 420Q655 424 650 402L655 362Q654 342 641 324L801 229Z"/>
    <g class="fb-taken">${place(child(true),547,610,1.13,true)}</g>
    ${place(palm,534,454,1.3)}${place(dust,528,438,.52)}</g>
    ${place(child(false,false,true),255,633,1.05)}`
  } else if (scene === 'mask') {
    foreground = `<g clip-path="url(#folioArch)"><path fill="${ink}" opacity=".93" d="M76 0H772V700H76Z"/>
      <path d="M91 600L210 489Q289 370 395 430Q409 512 270 553L326 551Q269 610 91 625Z" fill="url(#folioHatch)"/>
      <path d="M169 601Q379 591 482 437Q449 457 395 427" fill="none" stroke="${paper}" stroke-width="3"/>
      <path fill="${pink}" d="M340 349Q213 351 218 452C180 576 43 475 184 365Q97 441 152 472Q178 482 198 434Q216 327 340 349Z"/>
      ${place(bird,386,366,4.33)}</g>`
  } else if (scene === 'door') {
    foreground = `<path d="M434 633V427Q423 382 471 378Q490 341 536 316Q582 341 601 378Q649 382 638 427V633Z" fill="${ink}" stroke="${paper}" stroke-width="4"/>
    <g class="fb-light">${place(palm,557,470,1.05)}${place(dust,536,485,.56)}</g>
    <g class="fb-enter">${place(child(false,true),325,633,1.16)}</g>`
  } else if(scene!=='found'){
    foreground=vignette(scene,dust)
  } else {
    foreground = place(child(false,false,true),363,633,1.12) + place(child(true,false,true),533,633,1.19,true) +
    place(`<g class="fb-gulal">${dust}</g>`,445,445,.58)+place(bird,248,605,.87,true)
  }
  return `<svg class="fb-scene" aria-hidden="true" viewBox="0 0 860 730">${gate()}
    ${sunken?'<rect width="860" height="679" clip-path="url(#folioArch)" fill="#210f2b" opacity=".37"/>':''}
    ${foreground}</svg>`
}

const arrow = '<svg viewBox="0 0 54 14" width="54" height="14" aria-hidden="true"><path stroke="currentColor" fill="none" d="M1 7H52M42 1L52 7L42 13"/></svg>'
const smallText = (text) => `<div class="fb-label">${text}</div>`
const turn = (text) => `<button class="fb-turn" type="button">${text}${arrow}</button>`

// Distances in the sentence are fractions of its laid-out width. This stays
// playable when a font loads, the window resizes or aspect ratio changes.
function wordPuzzle(book, onDone, signal, controls) {
  const palace = `<svg viewBox="0 0 355 345" aria-hidden="true">
  <defs><pattern id="folioHatch" width="4" height="9" patternUnits="userSpaceOnUse"><path d="M0 9L4 0" stroke="${paper}" stroke-width=".9"/></pattern></defs>
  ${place(balcony('#564c40'),218,278,.5)}${place(balcony('#c0b39a'),106,252,.8)}
  <path fill="url(#folioHatch)" d="M218 345V298H252V310H284V322H316V334H355V345Z"/>
  </svg>`
  book.innerHTML = `<section class="fb-puzzle">
    ${smallText('An unfinished page')}
    <div class="fb-line">
      <div class="fb-parapet">${palace}${palace.replace(/<defs>.*?<\/defs>/s,'')}</div>
      <div class="fb-words"><span>The two courtyards</span> <button type="button" class="fb-never">never</button> <span>touched.</span>
      <svg class="fb-player" aria-hidden="true" viewBox="-135 -227 225 229">${place(child(false,true),0,0)}</svg></div>
    </div>
    <p class="fb-hint" aria-live="polite">Move with ${controls.name("left")} / ${controls.name("right")}. Jump onto <em>never</em> with ${controls.name("jump")}, or tap the word.</p>
    <div class="fb-answer" hidden>${turn('Step through')}</div>
  </section>`
  const word = book.querySelector('.fb-never')
  const words = book.querySelector('.fb-words')
  const player = book.querySelector('.fb-player')
  const root = book.querySelector('.fb-puzzle')
  let x=.06, y=0, velocity=0, face=1, target=false, solved=false, frame, t0=performance.now()
  const held = new Set()
  const center = () => (word.offsetLeft+word.offsetWidth/2)/words.offsetWidth
  const jump = () => { if(y===0 && !velocity) velocity=.8 }
  const solve = () => {
    solved=true
    const em = Number.parseFloat(getComputedStyle(word).fontSize)
    words.style.setProperty('--fb-shift', (word.offsetWidth/em + .20)/2 + 'em')
    root.classList.add('fb-solved')
    word.disabled = true
    word.setAttribute('aria-hidden', 'true')
    book.querySelector('.fb-hint').textContent = 'Two bells rang across the gap. My sister was calling. I had to ring them back in the same order.'
    book.querySelector('.fb-answer').hidden = false
    book.querySelector('.fb-turn').focus({preventScroll:true})
  }
  book.querySelector('.fb-turn').onclick = onDone
  word.onclick = () => { target=true; held.clear() }
  const key = (event) => {
    const k=['left','right','jump'].map((a,i)=>controls.matches(a,event.code)?['ArrowLeft','ArrowRight','Space'][i]:'').find(Boolean)||(['Escape','Enter'].includes(event.code)?event.code:'')
    if (k==='Escape' && event.type==='keydown' && !event.repeat) { event.preventDefault(); onDone(); return }
    if (solved) {
      if (event.type==='keydown' && ['Space','Enter','ArrowRight'].includes(k)) {
        event.preventDefault()
        if(!event.repeat) onDone()
      }
      return
    }
    if (!['Space','Enter','ArrowLeft','ArrowRight'].includes(k)) return
    event.preventDefault()
    if (event.type==='keyup') { held.delete(k); return }
    if(event.repeat) return
    if(k==='Enter') { target=true; return }
    if(!target) {
      if (k==='Space') jump()
      else held.add(k)
    }
  }
  window.addEventListener('keydown', key, {capture:true, signal})
  window.addEventListener('keyup', key, {capture:true, signal})
  window.addEventListener('blur', ()=>held.clear(),{signal})
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const tick = now => {
    const dt = Math.min(.04, (now-t0)/1000)
    t0=now
    const distance = center()-x
    let dir = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'))
    if (target) {
      dir=Math.sign(distance)
      if(Math.abs(distance)<.16) jump()
    }
    if(dir) face=dir
    const travel = dt*.42
    x=Math.max(.02,Math.min(.98,x+dir*(target?Math.min(travel,Math.abs(distance)):travel)))
    const airborne = velocity!==0 || y>0
    velocity-=dt*3.2
    y=Math.max(0,y+velocity*dt)
    if(!y) velocity=0
    player.style.left = x*100+'%'
    player.style.bottom = (words.offsetHeight*.83+y*words.offsetWidth)+'px'
    player.style.transform = `translateX(-60%) scaleX(${face}) rotate(${dir && y===0 && !reduceMotion.matches? Math.sin(now*.025)*6:0}deg)`
    if(airborne && !y && Math.abs(center()-x)<word.offsetWidth/(2*words.offsetWidth)+.01) solve()
    if(!solved) frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
  signal.addEventListener('abort',()=>cancelAnimationFrame(frame))
}

let closeBook
export function showBook(kind, onDone, controls) {
  closeBook?.()
  const book = document.querySelector('#book')
  const controller = new AbortController()
  const {signal} = controller
  book.classList.add('folio-open')
  book.hidden=false
  closeBook = () => {
    controller.abort()
    book.style.removeProperty('opacity');book.style.removeProperty('--opening')
    book.replaceChildren()
    book.classList.remove('folio-open')
    closeBook = undefined
  }
  const finish = (cinematic=false) => {
    if(signal.aborted) return
    // Keep the actual page in front while the first playable frame loads.
    const sheet=book.querySelector('.binding')
    const push=cinematic===true&&sheet&&!matchMedia('(prefers-reduced-motion: reduce)').matches
    if(!push){closeBook();onDone();return}
    controller.abort()
    const art=sheet.querySelector('.fb-sheet>.fb-art .fb-scene')
    const rect=art.getBoundingClientRect()
    const intro=kind==='intro'
    const focusX=rect.left+rect.width*(intro?.625:.5)
    const focusY=rect.top+rect.height*(intro?.655:.54)
    const distance=Math.max(innerWidth/rect.width,innerHeight/rect.height)
    const camera=document.createElement('div')
    camera.className='folio-camera'
    book.prepend(camera);camera.append(sheet)
    sheet.querySelector('.leaf')?.remove()
    book.classList.add('entering')
    const duration=intro?2120:1380
    camera.style.transformOrigin=focusX+'px '+focusY+'px'
    const frame=(z,f)=>'translate('+((innerWidth/2-focusX)*f)+'px,'+((innerHeight/2-focusY)*f)+'px) scale('+z+')'
    const finishEntry=onDone(duration)
    if(!finishEntry){closeBook();book.classList.remove('entering');return}
    const start=performance.now()
    audio.play('page')
    const cancel=new AbortController()
    const leave=()=>{
      if(cancel.signal.aborted)return
      cancel.abort()
      book.classList.remove('entering')
      closeBook()
      finishEntry()
    }
    window.addEventListener('keydown',e=>{
      if(['Escape','Enter','Space'].includes(e.code)){
        e.preventDefault()
        if(!e.repeat)leave()
      }
    },{signal:cancel.signal,capture:true})
    book.addEventListener('pointerdown',leave,{signal:cancel.signal})
    function travel(now){
      if(cancel.signal.aborted)return
      const u=Math.min(1,Math.max(0,(now-start)/duration))
      const ease=x=>x*x*(3-2*x)
      const approach=ease(Math.min(1,u/.65))
      const through=ease(Math.max(0,(u-.44)/.56))
      camera.style.transform=frame(1+(distance-1)*approach+distance*through*(intro?2.3:.8),approach)
      const reveal=ease(Math.max(0,(u-.53)/.47))
      book.style.setProperty('--opening',reveal*82+'vmax')
      book.style.opacity=String(Math.min(1,(1-u)*6))
      if(u<1)requestAnimationFrame(travel)
      else leave()
    }
    requestAnimationFrame(travel)
  }
  if (kind==='page') {
    wordPuzzle(book,finish,signal,controls)
    return
  }
  const pages=tale[kind]
  const end=kind==='ending'
  const smallEnd=end?'Close the book':kind==='intro'?'Enter the painting':'Step inside'
  let index=0, lastTurn=0
  function show(direction=0){
    const [scene,title,body]=pages[index]
    const action=index===pages.length-1?smallEnd:'Turn the page'
    const last=book.querySelector('.fb-sheet')
    const leaf=last?.querySelector(direction>0?'.fb-art':'.fb-copy')?.outerHTML
    book.innerHTML=`<div class="binding ${direction?'':'opening'}">
      <section class="fb-sheet" data-scene="${scene}">
        <div class="fb-copy" aria-live="polite">${smallText(headings[kind])}
        <h2>${title}</h2><p>${body}</p>${turn(action)}</div>
        <div class="fb-art">${illustration(scene)}</div>
        ${kind==='intro'&&!direction?'<div class="fb-cover" aria-hidden="true"><svg viewBox="-70 -58 140 116">'+bird+'</svg><strong>Gulaal</strong></div>':''}
        ${leaf?'<div aria-hidden="true" inert class="leaf '+(direction<0?'prev':'')+'">'+leaf+'</div>':''}
      </section>
      </div>
      <div class="fb-foot"><button class="fb-prev" ${index?'':'disabled'}>←</button>
        ${pages.map((_,i)=>'<i class="'+(i<=index?'pink':'')+'"></i>').join('')}
        <button class="fb-next">→</button>
      </div>
      ${end?'':'<button class="fb-skip" type="button">Skip story &nbsp; ↗</button>'}`
    book.querySelector('.fb-turn').onclick=()=>advance(1)
    book.querySelector('.fb-next').onclick=()=>advance(1)
    book.querySelector('.fb-prev').onclick=()=>advance(-1)
    book.querySelector('.fb-art').onclick=()=>advance(1)
    book.querySelector('.fb-next').setAttribute('aria-label',action)
    book.querySelector('.fb-prev').setAttribute('aria-label','Previous page')
    if(!end)book.querySelector('.fb-skip').onclick=finish
  }
  function advance(d){
    if(signal.aborted||index+d<0)return
    if(index+d>=pages.length){finish(!end);return}
    index+=d
    lastTurn=performance.now()
    audio.play('page')
    show(d)
  }
  show()
  let sum=0
  window.addEventListener('wheel',ev=>{
    if(performance.now()-lastTurn<820)return
    sum+=ev.deltaY*(ev.deltaMode?24:1)
    if(Math.abs(sum)>55){advance(Math.sign(sum));sum=0}
  },{signal,passive:true})
  let finger
  book.addEventListener('touchstart',ev=>{finger=ev.touches[0].clientX},{signal,passive:true})
  book.addEventListener('touchend',ev=>{
    const dx=finger-ev.changedTouches[0].clientX
    if(Math.abs(dx)>60)advance(Math.sign(dx))
  },{signal,passive:true})
  window.addEventListener('keydown',event=>{
    const k=event.code
    if(!['ArrowRight','ArrowLeft','PageUp','PageDown','Space','Escape','Enter'].includes(k))return
    event.preventDefault()
    if(event.repeat)return
    if(k==='Escape')finish()
    else if(['Enter','Space'].includes(k)&&book.contains(document.activeElement)&&document.activeElement.matches('button'))document.activeElement.click()
    else advance(['ArrowLeft','PageUp'].includes(k)?-1:1)
  },{capture:true,signal})
}
