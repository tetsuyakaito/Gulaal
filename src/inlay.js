// Shared silhouettes for the switches, the mirrors and their clues.
export const emblems=['sun','lotus','leaf','moon','kite']
export const colours=['#ffbf4c','#ff7996','#70efbf','#a9ceff','#ed9aff']
const tau=Math.PI*2
export function motif(c,i,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r)
  c.fillStyle=c.strokeStyle=colours[i];c.lineWidth=.11;c.lineCap='round'
  if(i===0){
    for(let k=0;k<10;k++){
      c.rotate(tau/10);c.beginPath();c.moveTo(0,.68);c.lineTo(0,1);c.stroke()
    }
    c.beginPath();c.arc(0,0,.51,0,tau);c.fill()
  }else if(i===1){
    for(const angle of [-1.06,1.06,-.55,.55,0]){
      c.save();c.translate(0,.59);c.rotate(angle);c.scale(.87,angle===0?1.1:.91)
      c.lineWidth=.06;c.strokeStyle='#281728'
      const petal=new Path2D('M0 0Q-.62 -.52 0 -1.42Q.62 -.52 0 0')
      c.fill(petal);c.stroke(petal);c.restore()
    }
    c.fillRect(-.7,.73,1.4,.1)
  }else if(i===2){
    c.fill(new Path2D('M-.57 .61Q-1.13 -.61 .87 -.88Q.74 .86 -.57 .61'))
    c.strokeStyle='#143134';c.stroke(new Path2D('M-.89 .94L.45 -.4M-.14 .2L-.19 -.25M-.35 .41L.24 .37'))
  }else if(i===3){
    c.fill(new Path2D('M.21 -.93A.96 .96 0 1 0 .89 .43A.79 .79 0 0 1 .21 -.93'))
    c.fill(new Path2D('M.62 -.86L.69 -.56L.99 -.48L.69 -.39L.62 -.09L.55 -.39L.26 -.48L.55 -.56Z'))
  }else{
    c.fill(new Path2D('M0 -1L.84 -.28L0 .53L-.84 -.28ZM0 .45L.42 .99H-.42Z'))
    c.strokeStyle='#451635';c.stroke(new Path2D('M0 -1V.5M-.75 -.23Q0 -.6 .75 -.23'))
  }
  c.restore()
}
export function mirrorFrame(c){
  const fill=c.createRadialGradient(710,300,60,720,390,780)
  fill.addColorStop(0,'#204342');fill.addColorStop(.65,'#102b32');fill.addColorStop(1,'#0a1624')
  const arch=new Path2D('M22 664V123Q74 113 78 60Q193 66 239 35H587Q662 38 720 7Q773 38 853 35H1201Q1247 66 1362 60Q1366 113 1418 123V664L1380 696H60Z')
  c.fillStyle=fill;c.fill(arch)
  for(const [w,col] of [[28,'#401e21'],[22,'#f2bb66'],[16,'#825035'],[7,'#341d1a'],[2,'#ffe4a2']]){
    c.strokeStyle=col;c.lineWidth=w;c.stroke(arch)
  }
  c.save();c.clip(arch)
  for(let i=-14;i<38;i++)for(const d of [-1,1]){
    c.beginPath();c.moveTo(i*67,0);c.lineTo(i*67+d*620,720);c.strokeStyle='#9edfd912';c.lineWidth=2;c.stroke()
  }
  for(let x=60;x<1410;x+=30)for(const y of [68,666]){
    c.fillStyle=x%60?'#ad6737':'#f9c96b'
    c.beginPath();c.ellipse(x,y,10,4,Math.sin(x)*.68,0,tau);c.fill()
  }
  for(const x of [76,1364]){
    for(let y=100;y<640;y+=24){
      c.fillStyle='#bb884c';c.fill(new Path2D('M'+x+' '+y+'l6 9-6 9-6-9Z'))
    }
  }
  c.restore()
}
