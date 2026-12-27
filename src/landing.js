// Distances in world units. Test a foot span, not just the actor's origin.
// An entrant gets a little help at the lip. Walking off still starts coyote time.
export const sole=.32
const lipDepth=.22
export function land(g,oldOn,x0,y0){
  const {p,r,view}=g
  if(p.vy>0)return -1
  let top=-Infinity, support=-1, best=-Infinity
  for(let i=0;i<r.slabs.length;i++){
    const s=r.slabs[i]
    const [base,y,w,shift=0,hidden]=s
    if(hidden||y<top||p.y>y+.00001)continue
    const x=base+shift*view
    const distance=Math.abs(p.x-x)
    const overlap=w/2-distance
    const oldTop=oldOn===i?y:g.previousY[i]
    const oldCenter=oldOn===i?x:g.previousX[i]+shift*view
    const from=y0-oldTop,to=p.y-y
    const t=from>0?Math.min(1,from/Math.max(.000001,from-to)):0
    const atCrossing=Math.abs((x0-oldCenter)*(1-t)+(p.x-x)*t)
    const approaching=distance<Math.abs(x0-oldCenter)
    const catchEdge=oldOn<0&&!p.dive&&approaching&&from>=-lipDepth&&
      Math.abs(x0-oldCenter)>w/2+sole&&overlap>=-sole
    if(from<-.0001&&!catchEdge)continue
    if(overlap < -sole && (oldOn>=0||atCrossing>w/2+sole))continue
    if(y===top&&(support===oldOn||i!==oldOn&&overlap<=best))continue
    support=i;top=y;best=overlap
  }
  if(support>=0&&oldOn<0&&best<0){
    const s=r.slabs[support],cx=s[0]+(s[3]||0)*view
    // Seat the landing just inside the usable edge instead of leaving a
    // character hovering off the front of the stone after the next tick.
    p.x=cx+Math.sign(p.x-cx)*(s[2]/2-.025)
  }
  return support
}
