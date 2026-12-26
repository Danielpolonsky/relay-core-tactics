// Knotted silk, health cuts and the six inset lanterns from the Gatehouse print.
const milk='#fff1ce', gold='#ffd68a', deep='#113337'
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const p=(fill,d,opacity=1)=>'<path fill="'+fill+'" opacity="'+opacity+'" d="'+d+'"/>'
const line=(color,w,d,opacity=1)=>'<path stroke-linecap="round" fill="none" stroke="'+color+'" stroke-width="'+w+'" opacity="'+opacity+'" d="'+d+'"/>'
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const txt=(x,y,s,size=17,c=milk,font='bold '+size+'px Georgia',anc='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anc+'" fill="'+c+'" style="font:'+font+';letter-spacing:-.25px">'+s+'</text>'
const number=(x,y,s,size,c=milk)=>txt(x,y,s,size,c,size+'px Space, sans-serif')
const at=(x,y,s,transform='')=>'<g transform="translate('+x+' '+y+') '+transform+'">'+s+'</g>'
const pause=(x,y,c)=>at(x,y,line(c,2.3,'M-8 -5.8 Q-1 -6.4 8 -6 M-8 0 L8 0 M-8 6.4 Q1 6 8 6'))
export function lantern(x,y,i){
 const scale=.9+Math.sin(i*3)*.04
 return at(x,y,
 dot(0,0,21,'#ffd3800b')+dot(0,0,15,'#ffd38012')+
 p('#af482d','M-6 -10Q-18 0 -6 10L6 10Q18 1 6 -10Z')+
 p('#fb9951','M-5 -10Q-14 0 -6 10L6 10Q14 0 5 -10Z')+
 p('#ffe28c','M-3 -10Q-10 0 -3 10L3 10Q10 -2 3 -10Z')+
 p('#fff8ba','M0 -9Q-4 1 0 9Q4 -1 0 -9')+
 line('#682f2c',3,'M-5 -11H5M-5 11H5')+line('#f4b163',1,'M-5 -12H4M-4 10H3')+
 p('#d36b33','M-1 12L-3 18L0 17L2 19L1 12Z'),'scale('+scale+')')
}
function banner(right,{name,hp,max,shield,team}){
 const red=!right, shade=red?'#802f24':'#13424a',mid=red?'#a4442e':'#1e6064',light=red?'#f99964':'#90d5bd'
 const tab=p(shade,'M4 0H177L173 49L161 42Q74 55 4 46Z')+
 p(mid,'M8 0H176L170 42Q134 40 73 46Q40 49 8 42Z')+
 line(gold,1,'M10 0L12 38Q34 43 54 41 M129 39L167 36L171 0',.75)+
 p(shade,'M9 0H17L12 38L16 44L5 43 M159 0H174L166 39L165 5')
 const life=repeat(max,i=>at(48+118*i/max,27-Math.cos(i*.43+1)*1.4,p(i<hp?(i%3===0?milk:light):shade,'M0 0L8 -.4L6 6L2 7Z'),'scale('+Math.min(1,12/max)+' 1)'))
 return at(right?218:0,0,tab+life+`<rect data-entry-team="${team}" x="0" y="0" width="180" height="44" fill="none" pointer-events="none"/>`+
 p('#44262b','M15 4L44 6L46 32L31 42L16 34Z')+p('#302431','M17 6L43 8L42 30L31 38L18 33Z')+
 line('#e9b160',1.5,'M16 4L44 6L45 32L31 41L16 34Z')+
 number(30,27,hp,19)+txt(104,21,name,Math.min(17,171/Math.max(1,name.length)))+(shield?number(44,40,'+'+shield,11,'#b9edff'):''))
}
export function pennants(north,south){
 const top=p('#242332','M0 0H400V46L321 48L204 44L87 51L0 46Z')+banner(false,north)+banner(true,south)+
 line('#d79554',1.2,'M181 0Q198 19 219 0M200 25L200 53')+
 dot(200,22,18,'#bf7843')+dot(200,22,16.6,'#362936')+pause(200,22,milk)+
 p('#b0402c','M200 42L194 57L198 55L200 60L203 56L206 58Z')+dot(200,43,2.5,gold)
 return top
}
