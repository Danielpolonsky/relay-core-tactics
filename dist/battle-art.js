// Atlas rectangles are [left, top, width, height] in the original illustration.
const atlas={"north":[3,3,591,122],"south":[599,3,562,113],"energy":[1166,3,166,102],"eye":[1337,3,94,94],"pause":[1436,3,94,97],"gear":[3,129,99,99],"hand":[107,129,99,100],"move":[211,129,202,106],"jab":[418,129,182,100],"end":[605,129,257,105],"shard":[867,129,98,131],"gem":[970,129,102,137],"heart":[1077,129,82,36],"price":[1164,129,70,45],"mechanarch":[1239,129,275,52],"wintermere":[3,270,292,52],"art0":[300,270,139,218],"art1":[444,270,135,218],"art2":[584,270,135,218],"art3":[724,270,136,218],"art4":[865,270,138,218],"rim":[1008,270,154,237],"kingbriar":[1167,270,316,72],"matriarch":[3,511,316,58],"confirm":[324,511,192,48],"cancel":[521,511,165,51],"w0":[691,511,52,64],"w1":[748,511,31,64],"w2":[784,511,46,64],"w3":[835,511,44,64],"w4":[884,511,52,64],"w5":[941,511,45,64],"w6":[991,511,48,64],"w7":[1044,511,43,64],"w8":[1092,511,48,64],"w9":[1145,511,46,64],"w10":[1196,511,39,64],"b0":[1240,511,50,64],"b1":[1295,511,30,64],"b2":[1330,511,45,64],"b3":[1380,511,43,64],"b4":[1428,511,52,64],"b5":[1485,511,45,64],"b6":[3,579,46,64],"b7":[54,579,44,64],"b8":[103,579,47,64],"b9":[155,579,45,64],"b10":[205,579,39,64],"tile":[249,579,204,284],"coral":[458,579,204,284],"aqua":[667,579,204,284],"gold":[876,579,204,284],"piecewintermere":[1085,579,144,166],"pieceflurry":[1234,579,144,149],"piecesleet":[1383,579,148,132],"piecesentinel":[3,867,144,150],"piecepatch":[152,867,133,123],"piecemechanarch":[290,867,162,165],"W":1536,"H":1034};
export function loadArt(defs){
 if(document.getElementById('carvings'))return;
 defs.insertAdjacentHTML('beforeend',`
 <linearGradient id="crystal-shine" x1="0" y1="0" x2=".35" y2="1">
 <stop stop-color="white" stop-opacity=".85"/><stop offset=".46" stop-color="white" stop-opacity=".15"/><stop offset=".66" stop-color="white" stop-opacity=".36"/><stop offset="1" stop-color="#05223e" stop-opacity=".36"/>
 </linearGradient>
 <linearGradient id="crystal-bevel" x2=".12" y2="1">
 <stop stop-color="#ffffff"/><stop offset=".5" stop-color="#fffde3" stop-opacity=".68"/><stop offset="1" stop-color="#1f1737" stop-opacity=".28"/>
 </linearGradient>`);
 defs.insertAdjacentHTML('beforeend',
  '<image id="carvings" width="'+atlas.W+'" height="'+atlas.H+'" href="lagoon/carving.webp"/>'+Object.keys(atlas).filter(k=>Array.isArray(atlas[k])).map(k=>'<clipPath id="cut-'+k+'"><rect width="'+atlas[k][2]+'" height="'+atlas[k][3]+'"/></clipPath>').join(''));
}
// Everything shares one texture, even when the controls are separate accessible buttons.
export function stamp(key,x,y,w,h,cls=''){
 const [l,t,a,b]=atlas[key];
 return `<g class="etch ${cls}" aria-hidden="true" pointer-events="none" transform="translate(${x} ${y}) scale(${w/a} ${h/b})"><g clip-path="url(#cut-${key})"><use x="${-l}" y="${-t}" href="#carvings"/></g></g>`;
}
function digits(value,cx,cy,height,ink='w'){
 const keys=String(value).split('').map(d=>ink+(d==='/'?10:d));
 const w=keys.map(k=>atlas[k][2]/64*height),gap=height*.035;
 let x=cx-(w.reduce((a,b)=>a+b,0)+(w.length-1)*gap)/2;
 return keys.map((key,i)=>{const s=stamp(key,x,cy-height/2,w[i],height);x+=w[i]+gap;return s}).join('');
}
export function tile(key,x,y,cls){
 // The painted face is 200 by 232, its centre (102,120). The side wall extends below.
 return stamp(key,x-38.93,y-45.3,77.86,107.21,cls);
}
export function figure(id,standard){
 const key='piece'+id,cut=atlas[key];
 if(!cut)return standard;
 const w={mechanarch:103,wintermere:94,patch:86,flurry:99,sleet:103,sentinel:95}[id];
 const h=w*cut[3]/cut[2];
 return stamp(key,-w/2+(id==='mechanarch'?5:0),15-h,w,h);
}
export function health(hp,shield,dots){
 const offset=shield?-6:0;
 return '<g pointer-events="none" class="toy-health" transform="translate('+offset+' 0)">'+stamp('heart',-26,-11,52,23)+digits(hp,9,0,17.5)+
 (shield?'<g transform="translate(30 -7)"><path d="M0 -11L10 -7Q11 7 0 12Q-11 7 -10 -7Z" fill="#2877ac" stroke="#c7fdff" stroke-width="2"/>'+digits(shield,0,0,12)+'</g>':'')+
 (dots?dots.map((on,i)=>on?'':'<circle cx="'+(i?10:-10)+'" cy="13" r="2.5" fill="#572d1d" stroke="#ffe5a0"/>').join(''):'')+'</g>';
}
function panel(w,h,body,cls=''){
 return `<svg class="enamel ${cls}" aria-hidden="true" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" width="100%" height="100%">${body}</svg>`;
}
export function plaqueArt(id,hp,max,own){
 const name=atlas[id],len=Math.min(292,49*name[2]/name[3]),height=len*name[3]/name[2];
 return stamp(own?'south':'north',0,0,580,118)+stamp(id,278-len/2,55-height/2,len,height)+
 digits(hp+'/'+max,own?499:500,55,31);
}
export function plaque(id,hp,max,own){return panel(580,118,plaqueArt(id,hp,max,own))}
export function energy(now,max){return panel(166,102,stamp('energy',0,0,166,102)+digits(now+'/'+max,108,46,34,'b'))}
export function control(key){
 const [,,w,h]=atlas[key];
 return panel(w,h,stamp(key,0,0,w,h));
}
export function artCard(d,cost){
 const index={cmd_guard:1,fac_rime_icebolt:2,cmd_repair:3,sig_patch_up:3,fac_reboot:4}[d.id];
 return panel(154,237,(index!=null?stamp('art'+index,7,7,140,219):'')+(d.id==='sig_patch_up'?stamp('piecepatch',80,151,69,64):'')+stamp('rim',0,0,154,237)+stamp('price',6,6,72,47)+digits(cost,52,28,26,'b'),'card-paint')
}





// The pedestal is the board hex itself. Only the polished stones project above it.
export function crystal(x,y,rose){
 const [light,mid,shade,dark,tip]=rose?
 ['#ffeadd','#ffabac','#ec717d','#a93353','#ffc8c8']:
 ['#defeff','#7ae9d9','#26bfb5','#057d83','#b3fff9'];
 function prism(dx,dy,angle,scale){
  return `<g transform="translate(${dx} ${dy}) rotate(${angle}) scale(${scale})">
   <path d="M-15 -41L0 -63 15 -41 14 -6 0 1 -14 -6Z" stroke="url(#crystal-bevel)" stroke-width="2.25" stroke-linejoin="round" fill="${mid}"/>
   <path fill="${shade}" d="M0 -32L15 -41 14 -6 0 1Z"/>
   <path fill="${dark}" d="M0 1L14 -22 14 -6Z"/>
   <path fill="${light}" d="M-15 -41L0 -63 0 -32Z"/>
   <path fill="${tip}" d="M0 -63L15 -41 0 -32Z"/>
   <path fill="white" opacity=".96" d="M-15 -41L0 -63 -8 -43 0 -32Z"/>
   <path fill="${light}" opacity=".62" d="M-15 -41L0 -32 -14 -13Z"/>
   <path fill="white" opacity=".4" d="M0 -32L15 -41 1 -18Z"/>
   <path fill="url(#crystal-shine)" d="M-15 -41L0 -63 15 -41 14 -6 0 1 -14 -6Z"/>
   <path fill="white" opacity=".35" d="M-14 -24L14 -39 14 -34 -14 -21Z"/>
   <path stroke="white" stroke-width="1.1" stroke-linejoin="round" opacity=".84" fill="none" d="M-14 -8L-15 -41 0 -63 15 -41 0 -32 -15 -41M0 -32V-2"/>
  </g>`;
 }
 return `<g class="tile-crate" pointer-events="none" transform="translate(${x} ${y}) scale(.92 1)">
  <ellipse cy="12" rx="33" ry="16" fill="#342240" opacity=".46" style="filter:blur(3px)"/>
  ${prism(0,9,0,1.2)}${prism(-13,13,-25,.74)}${prism(12,15,27,.75)}${prism(0,25,0,.55)}
  <path fill="white" d="M-16 -49Q-16 -41 -23 -40Q-17 -39 -16 -31Q-15 -39 -9 -40Q-16 -41 -16 -49Z"/>
 </g>`;
}
// Rounded, hand-lettered Cycle wordmark. Accessible name remains on the button.
export function cycle(){
 return panel(174,88,`<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="#532a12">
 <path stroke-width="6.5" d="M36 37A14 14 0 1 0 36 48M37 26V37H26"/><path fill="#532a12" stroke="none" d="M39 38L37 25 24 38Z"/>
 <path stroke-width="8.6" d="M76 29C53 14 44 64 76 51M88 34Q88 61 105 48M106 34V52Q106 69 91 64M131 35C112 28 111 62 132 53M143 24V53M154 44L169 43C169 27 150 31 154 48Q156 59 169 53" transform="translate(6 0) scale(.902 1)"/>
 </g>`);
}
