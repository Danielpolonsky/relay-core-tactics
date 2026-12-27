// The harbor has no simulation to advance while it's offscreen. Each frame
// samples the same wall clock, including the first frame after a suspension.
const hour=3600000
export function lanternTime(now=Date.now()){
 const cycle=Math.floor(now/hour)
 const elapsed=now-cycle*hour
 const phase=elapsed/hour
 // Sun crosses the horizon at :15 and :45. Smooth the twilight at each end.
 const light=Math.min(1,Math.max(0,.5-Math.cos(2*Math.PI*phase)*1.45))
 return {phase,daylight:light*light*(3-2*light),cycle,seconds:elapsed/1000}
}

// Appearance varies between visits. Never consume a match or replay RNG.
let visit=Math.floor(Math.random()*0x100000000)
export function lanternVisit(){
 visit=(visit+0x9e3779b9)>>>0
 let n=visit
 n=Math.imul(n^(n>>>16),0x7feb352d)
 n=Math.imul(n^(n>>>15),0x846ca68b)
 return (n^(n>>>16))>>>0
}
