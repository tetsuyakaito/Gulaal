import * as T from 'three'

// A foreground plane of waxy leaves and marigold ropes, generated once per
// room. It moves faster than the stonework as we look through the diorama.
export function canopy(seed){
  const canvas=document.createElement('canvas')
  const W=canvas.width=2112, H=canvas.height=400
  const c=canvas.getContext('2d')
  let a=7133+seed*133
  const rnd=()=>((a=Math.imul(a,1664525)+1013904223>>>0)/4294967296)
  function leaf(x,y,r,len,tone){
    c.save();c.translate(x,y);c.rotate(r)
    c.fillStyle=tone
    c.beginPath();c.moveTo(0,0)
    c.bezierCurveTo(-len*.28,len*.25,-len*.18,len*.61,0,len)
    c.bezierCurveTo(len*.055,len*.72,len*.37,len*.14,0,0)
    c.fill();c.restore()
  }
  function spray(x,y,s){
    for(let j=0;j<9;j++){
      const t=rnd()-.5
      leaf(x+t*30,y+18*rnd(),t*3,s*(.42+rnd()*.58),['#120e19','#182228','#20151d','#14131e'][j%4])
    }
  }
  function rope(x,y,span,drop){
    const count=Math.ceil(span/10)
    for(let i=0;i<count;i++){
      const t=i/count
      const u=x+t*span,v=y+drop*4*t*(1-t)
      if(i%12===0)leaf(u,v,(rnd()-.5)*1.3,30+25*rnd(),'#221d26')
      for(let j=0;j<9;j++){
        c.fillStyle=i%15<3?['#5e162a','#802735','#a43937'][j%3]:['#894020','#b85f20','#e58b38'][j%3]
        c.beginPath()
        c.arc(u-7+14*rnd(),v-8+16*rnd(),2+rnd()*4,0,Math.PI*2);c.fill()
      }
    }
  }
  rope(-15,-45,490,142);rope(446,-24,517,64)
  rope(1360,-32,395,108);rope(1731,-44,561,173)
  for(const [x,y] of [[120,-60],[1880,-25],[436,-83],[1610,-111],[2110,42],[34,74]]){
    for(let j=0;j<11;j++){
      const t=rnd()-.5
      spray(x+t*490,y+38*rnd()-160*Math.abs(t),65+123*rnd())
    }
  }
  for(let i=0;i<13;i++){
    const x=i%2===0?260*rnd():W-280*rnd()
    const len=90+rnd()*170
    c.strokeStyle='#1b141c';c.lineWidth=3;c.beginPath();c.moveTo(x,0);c.lineTo(x,len);c.stroke()
    for(let j=0;j<len;j+=17)leaf(x,j,(j%2?1:-1)*(.25+rnd()),rnd()*35+25,'#161621')
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  const layer=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.94,depthWrite:false}))
  layer.renderOrder=5
  return layer
}

export function gulal(){
  const c=document.createElement('canvas')
  c.width=512;c.height=128
  const ctx=c.getContext('2d')
  for(let i=0;i<6500;i++){
    const x=Math.random()*512, y=64+(Math.random()-.5)*(Math.random()+.16)*120
    ctx.fillStyle=['#b31549','#c41154','#f33968','#dd1547','#fc79a2'][i%5]
    ctx.beginPath();ctx.arc(x,y,Math.random()*4+.5,0,Math.PI*2);ctx.fill()
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide})
}
