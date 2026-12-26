// A second, moving layer of the painted field, in the landscape's 100-unit
// coordinates. The renderer places this below the buttons, tiles and figures.
const many=(n,make)=>Array.from({length:n},(_,j)=>make(j)).join('')
const place=(x,y,size,body)=>`<g transform="translate(${x} ${y}) scale(${size})">${body}</g>`
const rhythm=(duration,offset)=>`style="--period:${duration}s;--phase:-${offset}s"`
function swallows(night){
 const ink=night?'#182739':'#203d43'
 return `<g class="skimming" fill="${ink}">${many(3,j=>place(-j*4.3,1.4*j+(j===1?1.8:0),1-j*.14,
  `<g class="flight" ${rhythm(.81+j*.09,j*.3)}>
  <path d="M-2.6-.9Q-.7-1.2.1-.14Q1.4-1.7 2.7-1.36L1.29-.74.18.36-.25.36-1.34-.59Z"/>
  </g><path d="M-.8.45L.1-.34.72-.2.04.3-.5.62-.36.33Z"/>`))}</g>`
}
function rings(x,y,t,delay,light){
 return place(x,y,1,`<g class="surface" ${rhythm(t,delay)} fill="none" stroke="${light}" stroke-width=".24">
  <path d="M-5 0C-4.1-1.4 4.2-1.7 5-.1M4.7.4Q2.4 1.6-3.8.7M-3.2-.1Q-2.2-1.1 2.9-.45M2.3.26Q1.8.7-.9.55"/>
  </g>`)
}
function glints(color){
 return many(3,j=>place([6,17,74][j],[22,24,22][j],.78+(j%4)*.17,
  `<path class="river-silver" fill="${color}" ${rhythm(3.4+j%3,j*1.7)} d="M-1 0L4.1-.2 3.7.22 11 .46 5 .53 3 .29 1 .33ZM7 .93L11 .84 9.5 1.15Z"/>`))
}
function river(){
 return glints('#fff2cb')+rings(67,22,4.2,1.3,'#ffdf90')+
  place(65,23,1,'<path class="wick" fill="#ffd489" d="M-1-.1Q0-.22 1.45.06L0 .28ZM-.6.8L1.25.65.15 1Z"/>')
}
function breeze(cold){
 const colors=cold?['#f3ffff','#c5e1e9']:['#e79643','#ffe687','#c45631']
 return `<g fill="none" stroke="${cold?'#f8fdff':'#fff5bd'}" stroke-width=".28" stroke-linecap="round">
  <path class="gust" d="M-6 32Q12 24 19 30T32 31C37 27 28 26 28 30S46 38 62 25S86 15 110 22"/>
  <path class="gust" style="animation-delay:-4s" d="M-6 84Q16 87 22 96T47 99C67 92 62 88 59 93S82 114 110 92"/></g>`+
  many(6,j=>place((j*38)%91,15+(j*17)%92,1,`<g class="windfall" ${rhythm(5+j%3,j*1.67)}>
  <path fill="${colors[j%colors.length]}" class="tumble" d="${cold?'M0-1 .25-.23 1 0 .26.18 0 1-.22.23-1 0-.2-.24Z':'M-1.6-.8Q1.6-1.4 1.4.9Q-.8.9-1.6-.8Z'}"/></g>`))
}
function evening(){
 return many(5,j=>place([4,12,80,95,93][j],[43,23,21,62,104][j],.65+(j%3)*.2,`
  <g class="ember" ${rhythm(9+j%4,j*2.4)}>
   <circle r="4.5" fill="url(#ff-glow)" opacity=".6"/>
   <path fill="#c96433" d="M-1.4-1.7Q0-2.33 1.4-1.81L1.15.4.49 1.3-.5 1.33-1.16.59Z"/>
   <path fill="#fee796" d="M-.8-1.3L1-1.4.8.7-.64.65Z"/>
   <path fill="#5c4141" d="M-.64 1.22H.68V1.6H-.68Z"/>
  </g>`))
}
export function livingBoard(i){
 const layers=[river,()=>breeze(true),evening,()=>breeze(false),()=>glints('#ffeabd')+
 rings(53,23,4.8,1,'#ffe7c5')+
 '<path class="meteor" d="M-9-4L.25-.24 1 .4-.3.31Z" fill="#ffe7b9"/>']
 return `<g class="lively" aria-hidden="true" pointer-events="none">${layers[i]()}${i!==2&&i!==4?swallows(i===4):''}</g>`
}
