// The native buttons retain all input and focus. Their painted surfaces use a 400-unit grid.
import {lantern, pennants} from './trimmings.js'
const gold='#ffcb77',paper='#fff0cd',dark='#2d2331'
const g=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>'
const p=(c,d)=>'<path fill="'+c+'" d="'+d+'"/>'
const stroke=(c,w,d)=>'<path stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" fill="none" d="'+d+'"/>'
const dot=(r,c,x=0,y=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const label=(x,y,t,size=16,c=paper,font='Space')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" style="font:'+size+'px '+font+'">'+t+'</text>'
const eye=(x,y)=>g(x,y,'<title>Enemy reach</title>'+dot(18,'#88492f')+dot(17,gold)+dot(15.5,dark)+p(paper,'M-12 0Q-1 -15 12 0Q0 14-12 0')+dot(5,'#327479')+dot(2.8,dark)+dot(1.3,'white',2,-2)+stroke(gold,1.2,'M0-12v2M-8-10l2 2M8-10l-2 2'))
const rival=(x,y,count)=>g(x,y,'<title>View reserves</title>'+p('#502a2e','M-38-16H38L36 14L0 18L-36 15Z')+p('#942f25','M-37-17H37L34 12L0 15L-34 12Z')+stroke(gold,1,'M-36-15L-33 11L0 15L33 11L36-15')+label(-9,-3,'RIVAL',10,gold)+label(17,-2,count,14)+label(0,10,'Reserves',12,paper,'Georgia'))
function scroll(x,y,w,k,name,cost,red=false){
 const c=red?'#b4472b':'#ffe4af',edge=red?'#813327':'#c7975f',ink=red?paper:dark
 const size=name==='War Protocol'?w<150?14:16:w<95?14:w<120?15:17
 const base='M1 0L'+(w-1)+' 0L'+(w-4)+' '+(k-4)+'Q'+w*.61+' '+(k+2)+' 4 '+(k-2)+'Z'
 const rail='M6 6L'+(w-7)+' 5M8 '+(k-6)+'Q'+w/2+' '+(k-2)+' '+(w-9)+' '+(k-7)
 const seal=cost?g(w-18,k/2,dot(11,edge)+dot(10,'#392637')+label(0,5,cost,15,gold)):p(gold,'M-6-7L5 0 -6 7 -2 0Z')
 return '<g class="cmd">'+g(x,y,g(0,2,p(edge,base))+p(c,base)+stroke(edge,1,rail)+
 stroke('#754433',5,'M0 1L'+w+' 0')+stroke(gold,1.8,'M0 0L'+w+' -1')+
 [10,w-13].map(t=>stroke('#ca8349',2,'M'+t+' -4v8m4-8v7')).join('')+
 label(w/2-(cost?12:name==='End turn'?8:0),k/2+size*.32,name,size,ink,'Georgia').replace('font:','font:bold ')+
 (cost?seal:name==='End turn'?g(w-13,k/2,seal):''))+'</g>'
}
// The same hanging signs and counter cloth, for panels laid over the dock.
export const sign=(w,k,name,red)=>'<svg class="lit-shape" aria-hidden="true" viewBox="-1 -5 '+(w+2)+' '+(k+8)+'">'+scroll(0,0,w,k,name,null,red).replace(/<g transform="translate\([^"]*"><path fill="#ffcb77" d="M-6-7L5 0 -6 7 -2 0Z"\/><\/g>/,'')+'</svg>'
export const cloth=()=>'<svg class="ult-cloth" aria-hidden="true" viewBox="0 0 400 264" preserveAspectRatio="none">'+back+'</svg>'
const back=p('#392838','M0 11Q90 37 194 29T400 13V264H0Z')+p('#242332','M0 18Q140 47 400 20L400 264H0Z')+stroke('#734833',3,'M0 5Q181 33 400 4')+stroke('#eabd7e',1.2,'M0 4Q181 32 400 3')
const silk='#fff1cf', amber='#ffcd79', plum='#302533'
const path=(c,d)=>'<path fill="'+c+'" d="'+d+'"/>'
const bead=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const text=(x,y,s,c,face)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" style="font:'+face+'">'+s+'</text>'
const group=(tr,s)=>'<g transform="'+tr+'">'+s+'</g>'
const row=(n,render)=>Array.from({length:n},(_,i)=>render(i)).join('')
const cord=x=>stroke('#6c4135',3,'M'+x+' 45v16')+stroke('#ecb362',1,'M'+x+' 46v14')
const command=s=>'<g class="cmd">'+s+'</g>'

// The general's command. A long name takes two lines and the price hangs on the corner.
function order(x,y,w,name,seal){
 const cloth='M1 0H'+(w-1)+'L'+(w-4)+' 36Q'+w/2+' 40 4 36Z'
 // Sized for the iPhone's Georgia, which is wider than most stand-ins for it.
 const words=name.split(' '),two=words.length>1&&name.length*8.4>w-16
 const lines=two?[words.slice(0,-1).join(' '),words.at(-1)]:[name]
 const size=Math.min(two?13:15.5,(w-(two?24:16))/Math.max(...lines.map(t=>t.length))/.6)
 return command(group('translate('+x+' '+y+')',
  path('#13222e','M1 2H'+(w-1)+'L'+(w-4)+' 38Q'+w/2+' 42 4 38Z')+path('#a4412a',cloth)+
  stroke('#f6b96399',1,'M6 5L8 31Q'+w/2+' 35 '+(w-8)+' 31L'+(w-6)+' 5')+
  stroke('#82452c',4.5,'M0 0H'+w)+stroke(amber,1.5,'M0 -1H'+w)+
  lines.map((t,i)=>text(w/2,two?15.4+i*12.6:23,t,silk,'bold '+size.toFixed(1)+'px Georgia')).join('')+
  bead(w-6,0,11,'#4b2932')+bead(w-6,0,9.6,amber)+text(w-6,5,seal,plum,'14px Space')))
}
// Cycle hangs off the edge of the screen: the general's cloth, turned on its side.
// It is drawn open and hud.css slides it back until only a strip shows. The right
// end is never seen, so the cloth simply runs on.
function cycleArea(word){
 const cancel=word==='Cancel',hem='Q58 150 110 150H330V0Z'
 const turn=(x,y,k)=>'<g transform="translate('+x+' '+y+') scale('+k+')"><g class="cy-turn">'+(cancel?stroke(silk,3,'M-5.5 -5.5L5.5 5.5M5.5 -5.5L-5.5 5.5'):
   stroke(silk,2.5,'M-7.2 -1.6A7.6 7.6 0 0 1 5.7 -5.1M7.2 1.6A7.6 7.6 0 0 1 -5.7 5.1')+path(silk,'M8.2 -8.9V-1.7H1.2ZM-8.2 8.9V1.7H-1.2Z'))+'</g></g>'
 const name=cancel?word:'Cycle'
 return '<g class="cy-slide">'+command('<g transform="translate(308 109)">'+
  path('#13222e','M1 2H330V152H110Q58 152 3.5 148Z')+'<path class="cy-cloth" fill="'+(cancel?'#5b3040':'#a4412a')+'" d="M1 0L3.5 146'+hem+'"/>'+
  '<path class="cy-seam" fill="none" stroke="#f6b96399" stroke-width="1" d="M5 5L7 141.5Q60 145.5 110 145.5H330"/>'+
  stroke('#82452c',4.5,'M0 0H330')+stroke(amber,1.5,'M0 -1H330')+
  '<g class="cy-rest">'+turn(14.5,24,1)+'<g transform="translate(19.5 88) rotate(-90)">'+text(0,0,name,silk,'bold '+(cancel?14.5:16)+'px Georgia')+'</g></g>'+
  '<g class="cy-open">'+turn(47.5,46,2.4)+text(47.5,129,name,silk,'bold 21px Georgia')+'</g></g>')+'</g>'
}
function turnDrum(round){
 const ticks=row(8,i=>group('rotate('+i*45+')',path(amber,'M0 -24L2 -21L0 -20L-2 -21Z')))
 return group('translate(84 75)',
  stroke('#62352b',3,'M-15 -28L-15 -12M14 -28L14 -12')+
  path('#91452e','M-30 -4Q-27 -2 -18 -8V6L-34 4L-28 1ZM30 -3L17 -7V5L33 4L28 1Z')+
  bead(0,0,25,'#662f2c')+bead(0,0,24,'#af472d')+ticks+bead(0,0,19.5,'#ffcf7e')+bead(0,0,18,plum)+
  text(0,-5,'TURN',amber,'10px Space')+text(0,13,round,silk,'20px Space'))
}

export function gatehouse({north,south,reserves,round,ability,paid,energy,budget,cost,mode,thaw,build,cycle,cycled,selected,slip,confirm,human,used,heist,locked,basic}){
 const badge=paid?rival(354,70,reserves):reserves?rival(354,70,reserves).replace('RIVAL','CREW').replace('Reserves','Returns').replace('View reserves','Returning crew'):''
 const top=pennants(north,south)+(basic?'':cord(25)+eye(25,70))+turnDrum(round)+(badge&&!basic?cord(335)+cord(374)+badge:'')
 // Sources of truth are the current order, spendable energy and actual targeting rules.
 // The crew portraits are real buttons, laid over the left of this row by hud.css.
 const command=!basic&&(heist||ability)?mark(order(paid?180:106,64,paid?106:180,ability?.name||'Pass core',used?'\u2713':ability?.energy||1),heist?'handoff':'general',human&&!used&&!locked&&energy>=(ability?.energy||1)):''
 const tab=cycled||basic?'':mark(cycleArea(cycle||'Cycle'),'cycle',!!cycle)
 const controls=(paid?'':scroll(7,64,91,36,'Rules',null))+command+
   mark(scroll(294,64,99,37,'End turn',null,true),'endTurn',human)
 function mark(art,key,on){
   return '<g class="f-command '+key+(on?'':' unavailable')+(mode===key?' chosen':'')+'">'+art+'</g>'
 }
 const buildTab=build?mark(scroll(9,121,94,34,build.spent?'Built':'Build',build.spent?'✓':build.energy),'construct',!build.spent&&energy>=build.energy):''
 const rightTab=!confirm&&((!slip&&selected)||thaw)?scroll(297,121,94,34,thaw?'Thaw':'Cancel',thaw?1:null):''
 const question=confirm?'<g class="f-choice">'+p(dark,'M0 15Q105 26 199 21T400 14V110H0Z')+
   text(85,46,confirm.title,gold,'bold '+Math.min(17,213/confirm.title.length)+'px Georgia')+
   (cost?dot(10.5,gold,162,40)+label(162,45,cost,15,plum):'')+
   text(290,confirm.extra?37:45,confirm.effect,paper,Math.min(14,322/confirm.effect.length)+'px Space')+
   text(290,52,confirm.extra,gold,'12px Space')+
   scroll(9,63,178,37,'Cancel',null)+scroll(199,63,192,37,'Confirm',null,true)+'</g>':''
 const slipInk=slip?p(dark,'M0 6Q97 1 195 3T400 6V63H0Z')+stroke('#e7b16b',1.5,'M0 6Q97 1 195 3T400 6')+scroll(7,17,82,36,'Cancel',null)+controls:''
 const crewWord=paid?'<text x="8" y="58" fill="'+gold+'" style="font:bold 13px Georgia">Crew</text>':''
 return {header:top+buildTab+rightTab, dock:group('translate(0 18)',back)+(question||slipInk||crewWord+controls)+
   group(confirm||slip?'translate(0 0)':'translate(0 23)',energyMeter(energy,budget,cost,confirm,slip)),cycle:tab}
}

// A dark lamp has no flame or glow in its SVG, even with filters and animation disabled.
function unlit(x,y,sealed){
 const shell='M-5 -9Q-16 0 -5 9H5Q16 0 5 -9Z'
 return g(x,y,p('#172434',shell)+stroke(sealed?'#59505d':'#8b9096',1.4,shell)+
   stroke('#765047',2.8,'M-5 -10H5M-5 10H5')+
   (sealed?stroke('#524e5a',1.2,'M-4 -5L4 5M-4 5L4 -5'):
    stroke('#51616c',1.2,'M-3 -8Q-9 0 -3 8M3 -8Q9 0 3 8')+stroke('#b0bec1',1.8,'M-3 0H3'))+
   p('#765047','M-1 11L-3 16L0 15L2 17L1 11Z'))
}

function energyMeter(energy,budget,cost,confirm,slip){
 // Count actual energy until an order commits. Its cost is shown separately.
 const lamps=row(6,i=>{
   const k=i%3, x=i<3?19+k*29:381-k*29, y=30+k*3, order=[5,3,1,4,2,0][i]
   const lit=order<energy, sealed=order>=budget
   const state=lit?(order>=energy-cost?'marked':'burning'):(sealed?'sealed':'spent')
   return stroke('#693c32',2,'M'+x+' '+(7+k*3)+'v17')+
    '<g class="f-lamp '+state+'">'+(lit?lantern(x,y,i):unlit(x,y,sealed))+'</g>'
 })
 const edge='M-37 0L-30 -11Q0 -15 30 -11L37 0L30 11Q0 15 -30 11Z'
 // Sitting over Cancel leaves the general's health clear on short phones.
 const counter=g(slip?48:200,slip?0:5,p('#18343a',edge)+stroke('#723e2e',4,edge)+stroke(amber,1.6,edge)+
   '<g class="f-energy-glint" opacity="0">'+stroke('#fffad2',3,edge)+'</g>'+
   p(energy?amber:'#a6babb','M-19 -8H-12L-18 -1H-13L-24 9L-20 2H-25Z')+
   '<text class="f-energy-count" x="7" y="6" text-anchor="middle" fill="'+silk+'" style="font:17px Space">'+energy+'/'+budget+'</text>')
 const rails='M6 5Q49 10 91 14M309 14Q351 10 394 5'
 // At rest the number says it all. The lanterns come out to show what an order will use.
 return (confirm||slip?group('translate(200 -7) scale(.56) translate(-200 -33)',
   stroke('#693c32',4,rails)+stroke(amber,1.5,rails)+lamps):'')+counter
}
