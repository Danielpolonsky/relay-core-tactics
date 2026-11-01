// Original vector scenery for RELAY's floating citadel. Presentation only.
const fmt=n=>Number(n.toFixed(2));
const poly=points=>points.map(([x,y])=>`${fmt(x)},${fmt(y)}`).join(' ');
function hull(points){
 const p=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
 const lower=[],upper=[];for(const q of p){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),q)<=0)lower.pop();lower.push(q);}
 for(const q of p.reverse()){while(upper.length>1&&cross(upper.at(-2),upper.at(-1),q)<=0)upper.pop();upper.push(q);}
 return lower.slice(0,-1).concat(upper.slice(0,-1));
}
function tree(x,y,s=1){return `<g transform="translate(${fmt(x)} ${fmt(y)}) scale(${s})"><path d="M-3 0v-34h6V0Z" fill="#4b6351"/><path d="m0-19-16-10v-27l16 9 16-9v27Z" fill="#336b58"/><path d="m0-66 16 10-16 11-16-11Z" fill="#a3d993"/><path d="M0-45v26l16-10v-27Z" fill="#579369"/><path d="m-16-56 16 11v26l-16-10Z" fill="#75ad79"/></g>`;}
function tower(x,y,color,s=1){return `<g class="citadel-tower" transform="translate(${fmt(x)} ${fmt(y)}) scale(${s})">
 <path d="m-26 0 26 13L26 0V-42L0-56l-26 14Z" fill="#48717a"/><path d="M0-56 26-42V0L0 13Z" fill="#31535f"/>
 <path d="m-29-43 29 15 29-15v-9L0-68l-29 16Z" fill="#193e4c"/><path d="m-29-52 29 15 29-15L0-68Z" fill="#b9c8bc"/>
 <path d="m-29-43 29 15 29-15v-5L0-33l-29-15Z" fill="${color}"/><path d="m-20-52 20-11 20 11L0-41Z" fill="#708a88"/>
 <path d="m-30-53 8 4v-10l-8-4Zm14-8 8 4v-10l-8-4Zm14-8 8 4v-10l-8-4Zm14 8 8 4v-10l-8-4Zm14 8 8 4v-10l-8-4Z" fill="#d3ddce"/>
 <path d="m-30-63 8 4 7-4-8-4Zm14-8 8 4 7-4-8-4Zm14-8 8 4 7-4-8-4Zm14 8 8 4 7-4-8-4Zm14 8 8 4 7-4-8-4Z" fill="#f1efdb"/>
 <path d="M-17-30v17l7 4v-17Z" fill="#183d4a"/><path d="M9-23v17l7-4v-17Z" fill="#102e3e"/>
 <path d="m-23-42 7 4v33l-4-7-4 3Z" fill="${color}"/><path d="m-21-40 2 1v28l-2-3Z" fill="#fff7ce" opacity=".4"/>
 </g>`;}

/** SVG markup beneath the existing, playable hexes. No rule or input geometry. */
export function citadelIsland({cells,xy,minX,maxX,minY,maxY}){
 const points=cells.flatMap(cell=>{const p=xy(cell);return Array.from({length:6},(_,i)=>{const a=(30+i*60)*Math.PI/180;return [p.x+Math.cos(a)*51,p.y+Math.sin(a)*51];});});
 const edge=hull(points),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
 const lower=edge.map(([x,y])=>[cx+(x-cx)*.86,y+53]);
 const facets=edge.map((a,i)=>{const b=edge[(i+1)%edge.length],c=lower[(i+1)%edge.length],d=lower[i];return `<polygon points="${poly([a,b,c,d])}" fill="${['#235566','#1c485a','#326977','#173c51','#3b7880'][i%5]}"/><path d="M${poly([a]).replace(',',' ')} ${poly([d]).replace(',',' ')}" stroke="#67b7ae" stroke-opacity=".13"/>`;}).join('');
 const foot=edge.map(([x,y])=>[x,y+12]),rim=edge.map(([x,y])=>[x,y+5]);
 const upper=cells.map(xy).filter(p=>Math.abs(p.y-minY)<1).sort((a,b)=>a.x-b.x),bottom=cells.map(xy).filter(p=>Math.abs(p.y-maxY)<1).sort((a,b)=>a.x-b.x);
 const upperL=upper[0],upperR=upper.at(-1),bottomL=bottom[0],bottomR=bottom.at(-1);
 const peak=(x,y)=>`<path d="m${fmt(x-14)} ${fmt(y+46)} 14 45 18-44Z" fill="#1b4e61"/><path d="m${fmt(x)} ${fmt(y+46)} 0 45 18-44Z" fill="#285e70"/>`;
 const flankTrees=[-1,1].map(side=>{const p=cells.map(xy).sort((a,b)=>side*(b.x-a.x))[0];return tree(p.x+side*25,p.y+12,.43)+tree(p.x+side*18,p.y+67,.29);}).join('');
 return `<g class="citadel-island" pointer-events="none">
 <polygon points="${poly(edge.map(([x,y])=>[x,y+64]))}" fill="#0c334a" opacity=".22"/>
 ${peak(cx-130,maxY)}${peak(cx+85,maxY+4)}
 ${facets}<polygon points="${poly(foot)}" fill="#315c69"/><polygon points="${poly(rim)}" fill="#d3d9b1"/>
 <polygon points="${poly(edge)}" fill="#81ae76"/><polygon points="${poly(edge)}" fill="none" stroke="#bedc9b" stroke-width="3"/>
 <path d="M${fmt(minX+20)} ${fmt(cy+30)} ${fmt(cx)} ${fmt(maxY+38)} ${fmt(maxX-20)} ${fmt(cy+30)}" fill="none" stroke="#c7deab" stroke-width="2" opacity=".35"/>
 ${flankTrees}
 ${tower(upperL.x-33,minY-20,'#ed6876',.71)}${tower(upperR.x+33,minY-20,'#ed6876',.71)}
 ${tower(bottomL.x-33,maxY+65,'#31bce3',.72)}${tower(bottomR.x+33,maxY+65,'#31bce3',.72)}
 <g fill="#e4e4bd" opacity=".8"><path d="m${fmt(minX+4)} ${fmt(cy-90)} 4-6 4 6-4 6Z"/><path d="m${fmt(maxX-2)} ${fmt(cy+100)} 3-5 3 5-3 5Z"/></g>
 </g>`;
}

/** A self-contained original lobby illustration, kept as vectors for offline play. */
export function citadelHero(){return `<svg class="citadel-hero-art" viewBox="0 0 700 500" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
 <defs>
  <linearGradient id="citadel-aura" x1="350" y1="22" x2="350" y2="488" gradientUnits="userSpaceOnUse"><stop stop-color="#9af2db" stop-opacity=".22"/><stop offset="1" stop-color="#9af2db" stop-opacity="0"/></linearGradient>
  <linearGradient id="citadel-stone" x1="242" y1="130" x2="440" y2="280" gradientUnits="userSpaceOnUse"><stop stop-color="#f5f0d9"/><stop offset="1" stop-color="#a9c8bb"/></linearGradient>
  <linearGradient id="citadel-crystal" x1="327" y1="35" x2="374" y2="141" gradientUnits="userSpaceOnUse"><stop stop-color="#fff7bd"/><stop offset=".5" stop-color="#f0d58c"/><stop offset="1" stop-color="#ca9755"/></linearGradient>
 </defs>
 <path d="M350 0 590 350 350 500 110 350Z" fill="url(#citadel-aura)"/>
 <g stroke="#b9e5c8" stroke-opacity=".3"><ellipse cx="350" cy="297" rx="287" ry="89" transform="rotate(-12 350 297)"/><ellipse cx="350" cy="297" rx="266" ry="76" transform="rotate(-12 350 297)"/></g>
 <path d="m76 324 23-12 18 9-18 29-19 20Z" fill="#356d79"/><path d="m76 324 23 7 18-10-18-9Z" fill="#9dc6a1"/><path d="m583 175 28-11 24 12-14 36-17 20Z" fill="#376e7b"/><path d="m583 175 21 11 31-10-24-12Z" fill="#99c79b"/>
 <path d="m140 297 211-112 210 111-12 55-197 126-192-121Z" fill="#22596d"/>
 <path d="m140 297 211 77 1 103-192-121Z" fill="#275c6c"/><path d="m351 374 210-78-12 55-197 126Z" fill="#1a455f"/>
 <path d="m179 327 60 19 11 88-24-29-12-40Z" fill="#3d7c7e"/><path d="m283 359 69 15v103l-22-30-8-38Z" fill="#39817f"/><path d="m394 362 37-13-8 79-24 21Z" fill="#316f77"/><path d="m493 326 51-22-10 43-42 59Z" fill="#133c58"/>
 <path d="m140 281 211-112 210 111v17L351 409 140 298Z" fill="#315e6a"/><path d="m140 281 211-112 210 111-210 112Z" fill="#a6cc94"/>
 <path d="m163 279 188-99 187 99-187 100Z" fill="#79ac89"/><path d="m193 278 158-83 157 83-157 83Z" fill="#c9dcc0"/>
 <path d="m208 278 143-74 142 74-142 75Z" fill="#a2beb2"/><path d="m235 276 116-60 114 61-114 60Z" fill="#e1e4ce"/>
 <g stroke="#99b4a8" stroke-width="2" opacity=".8"><path d="m265 260 113 60M293 245l113 60M322 230l112 59M264 292l113-60M293 308l113-60M322 323l113-60"/></g>
 <path d="m180 233 54-30 117 62 118-63 53 31-171 90Z" fill="#7a9d94"/><path d="m180 225 54-30 117 62 118-63 53 31-171 90Z" fill="#e4e7cf"/>
 <path d="m180 225 171 90v13l-171-89ZM351 315l171-90v13l-171 90Z" fill="#658c89"/>
 <path d="m232 225 18 9v20l-18-9ZM269 244l18 9v20l-18-9ZM308 264l18 9v20l-18-9Z" fill="#d5dfc8"/>
 <path d="m376 277 18-10v20l-18 10ZM415 256l18-10v20l-18 10ZM453 236l18-10v20l-18 10Z" fill="#d5dfc8"/>
 <g class="hero-side-towers">
  <path d="m184 244 47 25 47-25V146l-47-25-47 25Z" fill="#dce6cc"/><path d="m231 121 47 25v98l-47 25Z" fill="#8eb5a7"/>
  <path d="m174 140 57 30 57-30-57-62Z" fill="#2c6f76"/><path d="m231 78 57 62-57 30Z" fill="#164856"/><path d="m174 140 57 30v8l-57-30Z" fill="#86c6a7"/><path d="m231 170 57-30v8l-57 30Z" fill="#427e7e"/>
  <path d="m207 182 12 7v32l-12-7Z" fill="#e9d697"/><path d="m248 188 12-7v32l-12 7Z" fill="#466d68"/>
  <path d="m197 165 9 5v82l-5-10-4 6Z" fill="#ef6e7e"/><path d="m200 168 3 2v70l-3-6Z" fill="#f8a196"/>
  <path d="m424 244 47 25 47-25V146l-47-25-47 25Z" fill="#dce6cc"/><path d="m471 121 47 25v98l-47 25Z" fill="#8eb5a7"/>
  <path d="m414 140 57 30 57-30-57-62Z" fill="#2c6f76"/><path d="m471 78 57 62-57 30Z" fill="#164856"/><path d="m414 140 57 30v8l-57-30Z" fill="#86c6a7"/><path d="m471 170 57-30v8l-57 30Z" fill="#427e7e"/>
  <path d="m447 182 12 7v32l-12-7Z" fill="#e9d697"/><path d="m488 188 12-7v32l-12 7Z" fill="#466d68"/>
  <path d="m496 165 9-5v82l-5-7-4 11Z" fill="#42bfe2"/><path d="m499 166 3-2v70l-3 6Z" fill="#a3e8e2"/>
 </g>
 <path d="m279 224 72 37 72-37V113l-72-39-72 39Z" fill="url(#citadel-stone)"/><path d="m351 74 72 39v111l-72 37Z" fill="#8fb6ab"/>
 <path d="m293 122 14 8v58l-14-8ZM323 137l14 8v58l-14-8Z" fill="#f5dfa4"/><path d="m367 145 14-8v58l-14 8ZM397 130l14-8v58l-14 8Z" fill="#537e7c"/>
 <path d="m265 104 86 45 86-45-86-82Z" fill="#397f80"/><path d="m351 22 86 82-86 45Z" fill="#1c5968"/><path d="m265 104 86 45v12l-86-45Z" fill="#b8d7ba"/><path d="m351 149 86-45v12l-86 45Z" fill="#568e88"/>
 <path d="m274 96 77 40 76-40 10 8-86 45-86-45Z" fill="#e7ce89"/>
 <path d="m316 203 35 19 35-19v53l-35 19-35-19Z" fill="#245365"/><path d="m328 223 23 12 23-12v28l-23 12-23-12Z" fill="#183b50"/>
 <path d="m309 200 42 22 42-22-42-30Z" fill="#eee6c9"/><path d="m351 170 42 30-42 22Z" fill="#a6c5b1"/>
 <path d="m343 111 8 6 8-6V52l-8-20-8 20Z" fill="url(#citadel-crystal)"/><path d="m351 32 8 20v59l-8 6Z" fill="#f9e7a5"/><path d="m334 71 17-14 17 14-17 29Z" fill="#fff3bc"/><path d="m351 57 17 14-17 29Z" fill="#e8b95e"/>
 <path d="M351 2v12M325 21l-9-9M377 21l9-9" stroke="#f1d997" stroke-width="2"/>
 ${tree(174,281,.72)}${tree(524,283,.8)}${tree(156,293,.43)}${tree(540,302,.4)}
 <path d="m290 330 61 32 61-32v8l-61 33-61-33Z" fill="#628b84"/><path d="m305 329 46 24 45-24-45-24Z" fill="#eee9cd"/><path d="m319 329 32 17 31-17-31-17Z" fill="#a9c7b2"/>
 <g fill="#e6d7a2"><path d="m106 217 4-8 4 8-4 8ZM591 297l4-8 4 8-4 8ZM266 68l3-6 3 6-3 6Z"/><path d="m447 365 4-8 4 8-4 8Z"/></g>
 <g stroke="#e5dfba" stroke-opacity=".5"><path d="M72 255h16M80 247v16M614 116h12M620 110v12"/></g>
 </svg>`;}

/** A decorative result emblem. The result's accessible text stays in its heading. */
export function citadelMedal(won=true){
 const gold=won?'#eac96f':'#abbac0',light=won?'#fff1b4':'#e5e9df',shadow=won?'#ac8146':'#6e8591',gem=won?'#217e9b':'#396174',deep=won?'#185274':'#284452';
 const points=(r,start=0)=>Array.from({length:12},(_,i)=>{const t=(start+i*30)*Math.PI/180;return [180+r*Math.cos(t),119+r*Math.sin(t)];});
 const wedges=Array.from({length:12},(_,i)=>{const a=(i*30-90)*Math.PI/180,b=((i+1)*30-90)*Math.PI/180;return `<polygon points="${poly([[180+78*Math.cos(a),119+78*Math.sin(a)],[180+78*Math.cos(b),119+78*Math.sin(b)],[180+64*Math.cos(b),119+64*Math.sin(b)],[180+64*Math.cos(a),119+64*Math.sin(a)]])}" fill="${i%3===0?light:i%3===1?gold:shadow}"/>`;}).join('');
 return `<svg class="citadel-medal" viewBox="0 0 360 220" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
 <ellipse cx="180" cy="204" rx="70" ry="8" fill="#071d30" opacity=".24"/>
 <g class="medal-swords"><path d="m117 38 125 138-7 21-20-8L97 50l-4-21Z" fill="#b9caca"/><path d="m93 29 142 168 7-21L117 38Z" fill="#f0eedb"/><path d="m110 55-10 9 18 19 10-9Z" fill="${gold}"/><path d="m101 63-9 9 20 21 9-9Z" fill="${shadow}"/><path d="m102 49-15-16-5 7 16 16Z" fill="${shadow}"/>
 <path d="m243 38-125 138 7 21 20-8L263 50l4-21Z" fill="#b9caca"/><path d="M267 29 125 197l-7-21L243 38Z" fill="#f0eedb"/><path d="m250 55 10 9-18 19-10-9Z" fill="${gold}"/><path d="m259 63 9 9-20 21-9-9Z" fill="${shadow}"/><path d="m258 49 15-16 5 7-16 16Z" fill="${shadow}"/></g>
 <g fill="#f2f0df"><path d="m13 75 122 28-16 21-99-24Z"/><path d="m24 106 98 20-12 18-81-18Z"/><path d="m37 133 77 14-11 15-60-13Z"/><path d="m54 156 51 8-7 16-36-9Z"/>
 <path d="m347 75-122 28 16 21 99-24Z"/><path d="m336 106-98 20 12 18 81-18Z"/><path d="m323 133-77 14 11 15 60-13Z"/><path d="m306 156-51 8 7 16 36-9Z"/></g>
 <g fill="#9eb5b6"><path d="m20 100 99 24-4 6-93-23Z"/><path d="m29 126 81 18-4 6-76-18Z"/><path d="m43 149 60 13-3 7-55-14Z"/><path d="m340 100-99 24 4 6 93-23Z"/><path d="m331 126-81 18 4 6 76-18Z"/><path d="m317 149-60 13 3 7 55-14Z"/></g>
 <polygon points="${poly(points(83,-90))}" fill="${light}"/><polygon points="${poly(points(79,-90))}" fill="${shadow}"/>${wedges}
 <polygon points="${poly(points(64,-90))}" fill="${deep}"/><polygon points="${poly(points(59,-90))}" fill="${gem}"/>
 <path d="m180 59 50 31 10 29-10 30-50 30-50-30-10-30 10-29Z" fill="${gem}"/><path d="m130 90 100 59-50 30-50-30-10-30Z" fill="${deep}" opacity=".7"/>
 <path d="m180 83 28 35-28 39-28-39Z" fill="${light}"/><path d="m180 83 28 35-28 10Z" fill="${gold}"/><path d="m180 128 28-10-28 39Z" fill="${shadow}"/>
 <g fill="${gold}"><path d="m180 28 8 17-8 17-8-17ZM180 176l8 17-8 17-8-17ZM88 119l17-8 17 8-17 8ZM238 119l17-8 17 8-17 8Z"/></g>
 ${won?`<g class="medal-crown"><path d="m157 26 3-17 13 11 7-18 7 18 13-11 3 17Z" fill="${gold}"/><path d="m180 2 7 18 13-11 3 17h-23Z" fill="${light}"/><path d="M158 27h44v5h-44Z" fill="${shadow}"/><circle cx="158" cy="6" r="3" fill="${gold}"/><circle cx="180" cy="1" r="3" fill="${gold}"/><circle cx="202" cy="6" r="3" fill="${gold}"/></g>`:''}
 <g stroke="${light}" stroke-width="1.5"><path d="M91 72h12M97 66v12M260 161h14M267 154v14"/></g>
 </svg>`;
}
