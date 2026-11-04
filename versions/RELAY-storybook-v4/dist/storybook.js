// RELAY v4 "Storybook backyard" art kit.
// One painted style for every control: ink outlines (#1e1620), flat cel shading,
// painted wood, brass and enamel, ribbon labels and a hand-drawn wobble on SVG art.
// The kit only draws; app.js keeps every id, data hook and handler.

const INK='#1e1620';
const SPRITE=`<svg id="sb-sprite" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<filter id="sb-wob" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="1.8" xChannelSelector="R" yChannelSelector="G"/></filter>
<radialGradient id="sb-glow"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>
<radialGradient id="sb-vglow"><stop offset="0" stop-color="#c38cff" stop-opacity=".55"/><stop offset="1" stop-color="#c38cff" stop-opacity="0"/></radialGradient>
<linearGradient id="sb-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f1a31"/><stop offset=".7" stop-color="#1f3356"/><stop offset="1" stop-color="#2a4168"/></linearGradient>
<symbol id="sb-ribbon" viewBox="0 0 82 18" overflow="visible"><path stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" fill="#f7e8c8" d="M3 5L13 1H69L79 5L72 10L79 16L69 14H13L3 16L10 10Z"/><path fill="#e3cba0" d="M13 11H69V14H13Z"/></symbol>
<symbol id="sb-slot" viewBox="0 0 20 22"><path stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" fill="#6e4628" d="M3 9Q3 18 10 21Q17 18 17 9Z"/><path stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" fill="#5a3820" d="M1.5 9.5Q10-1 18.5 9.5Z"/></symbol>
<symbol id="sb-acorn" viewBox="0 0 24 24" overflow="visible"><g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"><path fill="#f2b25c" d="M5 11Q5 19.5 12 22Q19 19.5 19 11Z"/><path fill="#dca546" d="M3.4 11.6Q4.6 4.6 12 4.6Q19.4 4.6 20.6 11.6Z"/><path fill="none" d="M12 4.6L13.4 1.6"/></g><path fill="#fff1c4" d="M7.5 12.5Q8 17 11 19Q8 18.6 7 14Z"/></symbol>
</defs></svg>`;
export function installSprite(){if(typeof document==='undefined'||document.getElementById('sb-sprite'))return;document.body.insertAdjacentHTML('afterbegin',SPRITE);}

let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const W=s=>`<g filter="url(#sb-wob)">${s}</g>`;
const k=(w=3)=>`stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const arc=(cx,cy,R,r,a0,a1)=>{const p=(d,a)=>(cx+d*Math.cos(a*Math.PI/180)).toFixed(1)+' '+(cy+d*Math.sin(a*Math.PI/180)).toFixed(1);return `M${p(R,a0)}A${R} ${R} 0 0 1 ${p(R,a1)}L${p(r,a1)}A${r} ${r} 0 0 0 ${p(r,a0)}Z`;};
const brass=(cx,cy,r)=>`<circle ${k()} cx="${cx}" cy="${cy}" r="${r}" fill="#dca546"/><path fill="#f6d27a" d="${arc(cx,cy,r*.82,r*.6,195,285)}"/><path fill="#9e6f28" d="${arc(cx,cy,r*.82,r*.6,15,105)}"/>`;
const ribbon=(x,y,w,h)=>`<use href="#sb-ribbon" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;

// ---- the painted RELAY sign (∷ = four gold hex gems)
export function logoSign(){
 const letters=[[67,62,-10,'R'],[141,57,-2,'L'],[177,58,4,'A'],[213,62,10,'Y']],txt=fill=>letters.map(([x,y,a,c])=>`<text x="${x}" y="${y}" transform="rotate(${a} ${x} ${y})">${c}</text>`).join('');
 const gem=(x,y)=>`<path ${k(2.2)} fill="#f2b25c" d="M${x} ${y}l6 3.5v7l-6 3.5-6-3.5v-7z"/><path fill="#fff1c4" d="M${x-3} ${y+4}l3-1.6 3 1.6-3 1.6z"/>`;
 return `<svg class="sb-logo" viewBox="0 -60 280 160" aria-hidden="true">${W(`<path d="M92 15L92-60M188 15L188-60" stroke="#c9b48a" stroke-width="2.4"/><path ${k(3.4)} fill="#9c6a3e" d="M12 36Q140 4 268 36L264 84Q140 56 16 84Z"/><path fill="#b9824f" d="M19 40Q140 10 261 40L261 48Q140 20 19 48Z"/><path fill="#7a4f2c" d="M16 76Q140 49 264 76L264 84Q140 56 16 84Z"/><path d="M40 64Q90 50 128 52M160 52Q210 54 244 64" stroke="#6e4628" stroke-width="1.5" fill="none"/><circle ${k(2.2)} cx="30" cy="54" r="3.6" fill="#dca546"/><circle ${k(2.2)} cx="250" cy="54" r="3.6" fill="#dca546"/>`)}
 <g class="sb-t" font-size="48" stroke-width="7" text-anchor="middle"><g fill="${INK}" transform="translate(0 4)">${txt()}</g><g fill="#f7e8c8">${txt()}</g></g>${gem(101,28)+gem(115,28)+gem(101,43)+gem(115,43)}</svg>`;
}

// ---- the night yard behind the home crew (faction eyes peek from the hedges)
export function yardScene(){
 seed=11;let stars='';for(let i=0;i<30;i++)stars+=`<circle cx="${(rnd()*390).toFixed(1)}" cy="${(rnd()*250).toFixed(1)}" r="${(.6+rnd()*.9).toFixed(2)}" fill="#e9e2cc" opacity="${(.4+rnd()*.5).toFixed(2)}"/>`;
 [[30,110],[200,160],[120,80],[372,110]].forEach(([x,y])=>stars+=`<path fill="#f7e8c8" d="M${x} ${y-5}L${x+1.2} ${y-1.2}L${x+5} ${y}L${x+1.2} ${y+1.2}L${x} ${y+5}L${x-1.2} ${y+1.2}L${x-5} ${y}L${x-1.2} ${y-1.2}Z"/>`);
 let fence='';for(let x=-8;x<394;x+=24){const t=260+rnd()*4;fence+=`<path ${k(2.2)} fill="#2c3f60" d="M${x} 312V${t+8}L${x+10.5} ${t}L${x+21} ${t+8}V312Z"/><rect x="${x+3}" y="${t+10}" width="3.5" height="38" fill="#3b527a"/>`;}
 const grass=[[96,402],[118,400],[260,402],[300,400],[20,402],[360,402],[180,404]].map(([x,y])=>`<path ${k(1.6)} fill="#2f5a4c" d="M${x} ${y}L${x+3} ${y-11}L${x+5} ${y-3}L${x+8} ${y-14}L${x+10} ${y-2}L${x+13} ${y-9}L${x+15} ${y}Z"/>`).join('');
 const fly=(x,y,d,r=7)=>`<g class="sb-fly" style="--d:${d}s"><circle cx="${x}" cy="${y}" r="${r}" fill="url(#sb-glow)"/><circle cx="${x}" cy="${y}" r="${r/4}" fill="#fff6c8"/></g>`;
 return `<svg class="sb-yard" viewBox="0 0 390 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect y="-400" width="390" height="720" fill="url(#sb-sky)"/>${stars}${W(`
 <circle ${k()} cx="334" cy="172" r="28" fill="#f4e6c0"/><path fill="#dcc994" d="M356 156A26 26 0 0 1 330 198A30 30 0 0 0 356 156Z"/><circle ${k(2.2)} cx="326" cy="164" r="4.5" fill="#e6d4a4"/><circle ${k(2.2)} cx="340" cy="182" r="3" fill="#e6d4a4"/>
 <path ${k(2.2)} fill="#2d4470" d="M276 192C278 184 290 182 296 188C302 180 316 182 318 192C328 192 332 200 326 204H280C272 204 270 196 276 192Z"/>
 <path ${k()} fill="#1a2a47" d="M-4 266Q60 228 130 248Q200 216 270 242Q330 222 394 236V280H-4Z"/>${fence}
 <rect ${k(2.2)} x="-4" y="276" width="398" height="5" fill="#24354f"/><rect ${k(2.2)} x="-4" y="296" width="398" height="5" fill="#24354f"/>
 <rect ${k(2.2)} x="-4" y="310" width="398" height="140" fill="#24453a"/><ellipse cx="195" cy="356" rx="150" ry="22" fill="#2b5245"/>
 <path ${k()} fill="#1f3b34" d="M-14 356C-14 324 4 306 24 312C32 296 56 296 64 312C76 312 82 324 78 338C80 348 74 356 68 356Z"/>
 <path d="M2 320C8 314 18 314 22 320M38 306C44 302 52 302 56 308" stroke="#2f5a4c" stroke-width="3" fill="none" stroke-linecap="round"/>
 <g class="sb-eyes" style="--d:.3s" fill="#6FF0D8"><rect x="8" y="330" width="8" height="3" rx="1.4"/><rect x="20" y="330" width="8" height="3" rx="1.4"/></g>
 <ellipse cx="114" cy="316" rx="22" ry="10" fill="url(#sb-vglow)"/><rect ${k(2.2)} x="106" y="308" width="5" height="10" fill="#e9dcc0"/><path ${k(2.2)} fill="#7a4c9a" d="M98 310Q108 294 120 310Z"/><rect ${k(2.2)} x="122" y="312" width="4" height="7" fill="#e9dcc0"/><path ${k(2.2)} fill="#9a62bd" d="M116 314Q124 303 132 314Z"/>
 <g class="sb-eyes" style="--d:1.6s" fill="#d6a8ff"><circle cx="102" cy="322" r="1.6"/><circle cx="107" cy="320" r="1.4"/><circle cx="111" cy="323" r="1.7"/></g>
 <path ${k()} fill="#1f3b34" d="M306 358C300 334 316 314 338 318C348 302 376 304 384 320C398 322 402 342 396 358Z"/><path d="M330 326C336 320 346 320 350 326" stroke="#2f5a4c" stroke-width="3" fill="none" stroke-linecap="round"/>
 <g class="sb-eyes" style="--d:2.4s" fill="#BFEFFF"><ellipse cx="358" cy="336" rx="2.6" ry="2.2"/><ellipse cx="368" cy="336" rx="2.6" ry="2.2"/></g>
 <path ${k()} fill="#6e4628" d="M117 360L145 376H245L273 360V394L245 410H145L117 394Z"/><path fill="#8a5a33" d="M118.5 362L145 377.5V408.5L118.5 393Z"/><path fill="#5a3820" d="M271.5 362L245 377.5V408.5L271.5 393Z"/>
 <path ${k(2.2)} fill="none" d="M145 376V410M245 376V410M128 372l2 14M262 372l-2 16"/>
 <path ${k()} fill="#e0b37a" d="M117 360L145 344H245L273 360L245 376H145Z"/><path fill="none" stroke="#b07d47" stroke-width="1.6" d="M142 360L156 352H234L248 360L234 368H156ZM164 360L172 356H218L226 360L218 364H172Z"/>${grass}`)}
 ${fly(66,240,0)+fly(250,290,-1.4)+fly(296,236,-2.6,6)+fly(40,196,-.8,6)}</svg>`;
}

// ---- controls
export function brassCoin(inner,{size=46}={}){const r=size/2-3;return `<svg class="sb-coin" viewBox="0 0 ${size} ${size}" aria-hidden="true">${W(brass(size/2,size/2,r))}${inner||''}</svg>`;}
export function plank(label,{sub='',fs=35}={}){
 return `<svg class="sb-plank" viewBox="0 0 216 100" aria-hidden="true">${W(`
 <path ${k()} fill="#a8702e" d="M10 14Q108 8 206 14Q214 15 214 24L212 66Q211 74 202 74Q108 78 16 74Q8 73 7 64L6 24Q6 15 10 14Z"/>
 <path ${k()} fill="#f2b25c" d="M10 8Q108 2 206 8Q214 9 214 18L212 58Q211 66 202 66Q108 70 16 66Q8 65 7 56L6 18Q6 9 10 8Z"/>
 <path fill="#fad690" d="M24 13Q108 7 192 13L191 22Q108 17 25 23Z"/><path fill="#d9913e" d="M8 50Q108 56 212 50L212 58Q211 66 202 66Q108 70 16 66Q8 65 7 56Z"/>
 <path ${k(2.2)} fill="#dca546" d="M4 13L23 11L24 63L5 65Q2 40 4 13Z"/><path ${k(2.2)} fill="#dca546" d="M193 11L212 13Q214 40 211 65L192 63Z"/>
 <path fill="#f6d27a" d="M7 16L21 15V22L7 23Z"/><path fill="#f6d27a" d="M195 15L209 16V23L195 22Z"/>
 <g fill="#9e6f28"><circle cx="14" cy="26" r="2.4"/><circle cx="14" cy="52" r="2.4"/><circle cx="202" cy="26" r="2.4"/><circle cx="202" cy="52" r="2.4"/></g>
 ${sub?`<path d="M150 70L160 81" stroke="#c9b48a" stroke-width="2"/><path ${k(2.2)} fill="#f7e8c8" d="M136 80H198Q202 80 202 84V94Q202 98 198 98H136Q132 98 132 94V84Q132 80 136 80Z"/>`:''}`)}
 <g class="sb-t" font-size="${fs}" stroke-width="7" text-anchor="middle" letter-spacing="1.5"><text x="109" y="52" fill="${INK}">${label}</text><text x="108" y="48" fill="#fff6e0">${label}</text></g>
 ${sub?`<text x="167" y="93" text-anchor="middle" class="sb-p" font-size="10.5" fill="${INK}">${sub}</text>`:''}</svg>`;
}
export function medal(kind,label){
 const assault=kind==='assault';
 return `<svg class="sb-medal" viewBox="0 0 66 84" aria-hidden="true">${W(`<circle class="sb-ring" cx="33" cy="33" r="32" fill="none" stroke="#ffe2a6" stroke-width="3" opacity=".8"/>${brass(33,33,29)}
 <circle ${k(2.2)} cx="33" cy="33" r="21" fill="${assault?'#c8432f':'#2e8f86'}"/><path d="M17 28A17 17 0 0 1 29 16" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>
 ${assault?`<path ${k(2.2)} fill="#f2b25c" d="M21 40L19 24L27 31L33 20L39 31L47 24L45 40Z"/><path ${k(2.2)} fill="#dca546" d="M21 38H45V43H21Z"/><circle ${k(2.2)} cx="33" cy="20" r="2.2" fill="#f6d27a"/>`:`<path ${k(2.2)} fill="#f2b25c" d="M33 19L45 26V40L33 47L21 40V26Z"/><path fill="#fff1c4" d="M33 19L45 26L33 33L21 26Z"/><path fill="#d48f3c" d="M33 33L45 40L33 47Z"/>`}
 <g fill="#9e6f28"><circle cx="33" cy="7.5" r="1.8"/><circle cx="58.5" cy="33" r="1.8"/><circle cx="33" cy="58.5" r="1.8"/><circle cx="7.5" cy="33" r="1.8"/></g>${ribbon(-8,64,82,18)}`)}
 <text x="33" y="75" text-anchor="middle" class="sb-p" font-size="11" fill="${INK}">${label}</text></svg>`;
}
const COASTER_ART={
 friend:`<path d="M26 30Q41 11 56 30" stroke="${INK}" stroke-width="1.6" fill="none"/><path ${k(2.2)} fill="#c9d3d9" d="M19 32L33 30L35 54L21 56Z"/><ellipse ${k(2.2)} fill="#eef2f4" cx="26" cy="31" rx="7" ry="2.6" transform="rotate(-8 26 31)"/><path d="M20 43L34 41" stroke="#8a99a3" stroke-width="2"/><path ${k(2.2)} fill="#c9d3d9" d="M49 30L63 32L61 56L47 54Z"/><ellipse ${k(2.2)} fill="#eef2f4" cx="56" cy="31" rx="7" ry="2.6" transform="rotate(8 56 31)"/><path d="M48 41L62 43" stroke="#8a99a3" stroke-width="2"/><path ${k(2.2)} fill="#e0533c" d="M41 22C37 16 31 20 35 25L41 30L47 25C51 20 45 16 41 22Z"/>`,
 learn:`<path ${k(2.2)} fill="#c8432f" d="M13 33V58Q27 53 41 58Q55 53 69 58V33Z"/><path ${k(2.2)} fill="#f7e8c8" d="M15 30Q28 25 41 31V55Q28 50 15 55Z"/><path ${k(2.2)} fill="#f7e8c8" d="M41 31Q54 25 67 30V55Q54 50 41 55Z"/><path d="M20 37Q28 34 36 37M20 43Q28 40 36 43M46 37Q54 34 62 37M46 43Q54 40 62 43" stroke="#c9b48a" stroke-width="1.5" fill="none"/><path ${k(2.2)} fill="#4b7a32" d="M52 29L58 28V48L55 45L52 48Z"/>`,
 custom:`<path ${k(2.2)} fill="#4b7a32" d="M18 44L30 52H52L64 44V51L52 59H30L18 51Z"/><path ${k(2.2)} fill="#6fa14a" d="M18 44L30 36H52L64 44L52 52H30Z"/><path d="M28 44l2-4 2 4M50 46l2-4 2 4" stroke="#4b7a32" stroke-width="1.6" fill="none"/><path ${k(2.6)} d="M42 44V15"/><path ${k(2.2)} fill="#f2b25c" d="M43 16L59 21L43 27Z"/>`,
 deck:`<rect ${k(2.2)} x="28" y="20" width="26" height="36" rx="3" fill="#2e8f86" transform="rotate(-16 41 58)"/><rect ${k(2.2)} x="28" y="18" width="26" height="36" rx="3" fill="#c8432f"/><g transform="rotate(16 41 58)"><rect ${k(2.2)} x="28" y="20" width="26" height="36" rx="3" fill="#f7e8c8"/><path ${k(2.2)} fill="#d08a3c" d="M36 36Q36 45 41 47Q46 45 46 36Z"/><path ${k(2.2)} fill="#7a4a26" d="M34.5 36.5Q41 28 47.5 36.5Z"/></g>`,
 resume:`<circle ${k(2.2)} cx="41" cy="38" r="17" fill="#f7e8c8"/><path d="M41 38V27M41 38L49 43" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path ${k(2.2)} fill="none" d="M20 30A22 22 0 0 1 32 18"/><path fill="${INK}" d="M17 23L21 34L27 27Z"/>`
};
export function coaster(art,label){
 return `<svg class="sb-coaster" viewBox="0 0 82 100" aria-hidden="true">${W(`<circle ${k()} cx="41" cy="40" r="34" fill="#c48a55"/><circle cx="41" cy="40" r="27" fill="#d39b62" stroke="#a87244" stroke-width="1.6"/><path fill="#e3b07a" d="M16 34A26 26 0 0 1 36 14L37 18A22 22 0 0 0 20 35Z"/>${COASTER_ART[art]||art}${ribbon(0,78,82,18)}`)}<text x="41" y="90" text-anchor="middle" class="sb-p" font-size="11.5" fill="${INK}">${label}</text></svg>`;
}
export function bubble(a,b){
 return `<svg class="sb-bubble" viewBox="0 0 176 88" aria-hidden="true">${W(`<path ${k()} fill="#f7e8c8" d="M14 8Q88 0 162 8Q174 10 172 24L170 50Q168 62 156 62L120 64L128 84L100 64Q50 66 16 62Q4 60 4 48L4 20Q4 10 14 8Z"/><path fill="#e3cba0" d="M8 52Q50 58 100 57L116 57Q150 56 166 50L165 54Q160 61 150 61Q90 64 16 61Q8 59 8 52Z"/>`)}<g class="sb-p" font-size="15.5" fill="${INK}" text-anchor="middle"><text x="88" y="30">${a}</text><text x="88" y="50">${b}</text></g></svg>`;
}
export function deckPlate(name){
 return `<svg class="sb-plate" viewBox="0 0 150 30" aria-hidden="true">${W(`<path ${k(2.2)} fill="#dca546" d="M5 3H145Q148 3 148 6V24Q148 27 145 27H5Q2 27 2 24V6Q2 3 5 3Z"/><path fill="#f6d27a" d="M5 5H145V9H5Z"/><path fill="#9e6f28" d="M5 22H145V25H5Z"/><circle cx="8" cy="15" r="1.6" fill="#9e6f28"/><circle ${k(2)} cx="133" cy="15" r="9" fill="#f7e8c8"/><path d="M128 13.5A5 5 0 0 1 137 13M137 17A5 5 0 0 1 128 17.5" stroke="${INK}" stroke-width="1.9" fill="none" stroke-linecap="round"/><path fill="${INK}" d="M138 10.5L138.4 14.6L134.6 13.6ZM127 20L126.6 15.9L130.4 16.9Z"/>`)}</svg>`;
}
export function signpost(name,cleared,total){
 const slots=Array.from({length:total},(_,i)=>i<cleared?`<use href="#sb-acorn" x="${226+i*26}" y="20" width="22" height="24"/>`:`<use href="#sb-slot" x="${226+i*26}" y="21" width="20" height="22"/>`).join('');
 return `<svg class="sb-sign" viewBox="0 0 350 64" aria-hidden="true">${W(`<path ${k()} fill="#9c6a3e" d="M8 10Q150 4 300 7L340 32L300 57Q150 60 8 54Q2 53 3 47L4 17Q4 10 8 10Z"/><path fill="#b9824f" d="M10 14Q150 8 298 11L305 16Q150 14 10 20Z"/><path fill="#7a4f2c" d="M8 48Q150 54 304 52L300 57Q150 60 8 54Z"/><path d="M64 46Q120 42 170 46M196 22Q240 20 284 24" stroke="#6e4628" stroke-width="1.5" fill="none"/><circle ${k(2.2)} cx="321" cy="32" r="3" fill="#dca546"/><circle ${k(2.2)} cx="36" cy="32" r="18" fill="#1f3356"/><path ${k(2.2)} fill="#f4e6c0" d="M40 20A13 13 0 1 0 46 42A10 10 0 1 1 40 20Z"/><g fill="#fff6c8"><circle cx="44" cy="25" r="1.2"/><circle cx="26" cy="22" r="1"/></g><path ${k(2.2)} fill="#c8432f" d="M44 44H56V54L50 51L44 54Z"/>${slots}`)}<text x="50" y="52" text-anchor="middle" class="sb-p" font-size="8.5" fill="#f7e8c8">1</text></svg>`;
}
export function guestTag(){
 return `<svg class="sb-tag" viewBox="0 0 128 52" aria-hidden="true">${W(`<path d="M12 0L21 26" stroke="#c9b48a" stroke-width="2.2"/><path ${k()} fill="#c48a55" d="M22 12H122Q126 12 126 18V42Q126 48 120 48H22L10 30Z"/><path fill="#d9a46b" d="M24 15H122V21H24Z"/><path fill="#a87244" d="M24 41H123V45H24Z"/><circle cx="21" cy="30" r="3" fill="${INK}"/><circle ${k(2.2)} cx="41" cy="30" r="13" fill="#2a4168"/>`)}</svg>`;
}
export function banner(text){
 const n=text.length,step=Math.min(34,250/n),x0=195-step*(n-1)/2;
 const letters=text.split('').map((ch,i)=>{const x=x0+i*step,t=(x-195)/160,y=74-15*(1-t*t),a=(t*9).toFixed(1);return [x.toFixed(1),y.toFixed(1),a,ch];});
 const draw=(fill,dy)=>letters.map(([x,y,a,ch])=>`<text x="${x}" y="${(+y+dy).toFixed(1)}" transform="rotate(${a} ${x} ${y})" fill="${fill}">${ch==='&'?'&amp;':ch}</text>`).join('');
 return `<svg class="sb-banner" viewBox="0 20 390 100" aria-hidden="true">${W(`<path ${k()} fill="#97301f" d="M46 44L6 50L22 68L4 88L50 82Z"/><path ${k()} fill="#97301f" d="M344 44L384 50L368 68L386 88L340 82Z"/><path ${k()} fill="#c8432f" d="M36 34Q195 10 354 34L350 88Q195 66 40 88Z"/><path fill="#e0634a" d="M42 40Q195 17 348 40V48Q195 25 42 48Z"/><path fill="#97301f" d="M41 78Q195 56 349 78L350 88Q195 66 40 88Z"/>`)}<g class="sb-t" font-size="${Math.min(44,step*1.35).toFixed(0)}" stroke-width="7" text-anchor="middle">${draw(INK,3.5)}${draw('#fff6e0',0)}</g></svg>`;
}
// what the general says on the home stump
export const GENERAL_LINES={
 robots:{assault:['Target located:','their general.'],heist:['Core detected.','Retrieve it.']},
 aliens:{assault:['Their general','will bloom.'],heist:['The core hums.','Take it.']},
 squirrels:{assault:['Their general’s','by the fence!'],heist:['Their core’s','unguarded!']},
 frost:{assault:['Their general','looks warm.'],heist:['Chill them all.','Take the core.']}
};
// nav board icons, each on a gold hex plate when its tab is open
const NAV={
 battle:`<g transform="translate(26 6)"><path ${k(2.2)} fill="#e8eef2" d="M7 5L10 4L26 22L23 25Z"/><path ${k(2.2)} fill="#dca546" d="M20 26L27 19L29.5 21.5L22.5 28.5Z"/><path ${k(2.2)} fill="#7a4a26" d="M25 27L28 24L32 28L29 31Z"/><g transform="translate(36 0) scale(-1 1)"><path ${k(2.2)} fill="#e8eef2" d="M7 5L10 4L26 22L23 25Z"/><path ${k(2.2)} fill="#dca546" d="M20 26L27 19L29.5 21.5L22.5 28.5Z"/><path ${k(2.2)} fill="#7a4a26" d="M25 27L28 24L32 28L29 31Z"/></g></g>`,
 decks:`<rect ${k(2.2)} x="34" y="10" width="17" height="24" rx="2.5" fill="#2e8f86" transform="rotate(-14 42 34)"/><rect ${k(2.2)} x="36" y="9" width="17" height="24" rx="2.5" fill="#f7e8c8" transform="rotate(10 44 34)"/><circle ${k(2.2)} cx="46" cy="21" r="3.6" fill="#f2b25c"/>`,
 factions:`<path ${k(2.6)} d="M33 9V42"/><path fill="#f7e8c8" d="M34 11H56L52 19L56 27H34Z"/><rect x="35" y="12" width="8" height="7" fill="#2e8f86"/><rect x="43" y="12" width="9" height="7" fill="#8861a1"/><rect x="35" y="19" width="8" height="7" fill="#b07932"/><rect x="43" y="19" width="8" height="7" fill="#68bfe8"/><path ${k(2.2)} fill="none" d="M34 11H56L52 19L56 27H34Z"/><circle ${k(2.2)} cx="33" cy="8" r="2.4" fill="#dca546"/>`,
 learn:`<path ${k(2.2)} fill="#c8432f" d="M27 14V36Q36 32 44 36Q52 32 61 36V14Z"/><path ${k(2.2)} fill="#f7e8c8" d="M29 12Q37 9 44 13V33Q37 30 29 33Z"/><path ${k(2.2)} fill="#f7e8c8" d="M44 13Q51 9 59 12V33Q51 30 44 33Z"/><path ${k(2.2)} fill="#4b7a32" d="M51 11L55 10.5V24L53 22L51 24Z"/>`
};
export function navIcon(id){return `<svg class="sb-nav" viewBox="0 0 88 48" aria-hidden="true">${W(`<path class="sb-plate-hex" ${k(2.2)} fill="#f2b25c" d="M44 2L64 13V35L44 46L24 35V13Z"/><path class="sb-plate-hex" fill="#fad690" d="M44 5L61 14.5V19L44 9.5L27 19V14.5Z"/>${NAV[id]||''}`)}</svg>`;}
