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
const cards=(x,y)=>g(x,y,p(gold,'M-12-5L-2-10 5 4 -5 9Z')+p(dark,'M-5-9L10-6 6 11 -8 8Z')+p(paper,'M-3-8L9-5 5 10 -6 7Z')+p('#2d6966','M-1-5L6-3 4 6 -3 4Z'))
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
const back=p('#392838','M0 11Q90 37 194 29T400 13V264H0Z')+p('#242332','M0 18Q140 47 400 20L400 264H0Z')+stroke('#734833',3,'M0 5Q181 33 400 4')+stroke('#eabd7e',1.2,'M0 4Q181 32 400 3')
const silk='#fff1cf', amber='#ffcd79', plum='#302533'
const path=(c,d)=>'<path fill="'+c+'" d="'+d+'"/>'
const bead=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const text=(x,y,s,c,face)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" style="font:'+face+'">'+s+'</text>'
const group=(tr,s)=>'<g transform="'+tr+'">'+s+'</g>'
const row=(n,render)=>Array.from({length:n},(_,i)=>render(i)).join('')
const cord=x=>stroke('#6c4135',3,'M'+x+' 45v16')+stroke('#ecb362',1,'M'+x+' 46v14')
const command=s=>'<g class="cmd">'+s+'</g>'

function swap(x,y,w,hand){
 const cloth='M2 0Q'+w/2+' 3 '+(w-1)+' 0L'+(w-4)+' 35Q'+w/2+' 40 4 35Z'
 return command(group('translate('+x+' '+y+')',
  group('translate(0 2)',path('#13222e',cloth))+path('#1d6162',cloth)+
  stroke('#82bca6',1,'M6 4L8 31Q'+w/2+' 36 '+(w-8)+' 31L'+(w-6)+' 4')+
  stroke('#82452c',4,'M0 0L'+w+' 1')+stroke(amber,1.4,'M0 -1L'+w+' 0')+
  stroke('#da9254',2,'M9 -4v8M13 -4v7M'+(w-11)+' -3v8M'+(w-15)+' -4v8')+
  cards(17,19)+text(w/2+12,24,hand,silk,'bold 13px Georgia')))
}
function turnDrum(round){
 const ticks=row(8,i=>group('rotate('+i*45+')',path(amber,'M0 -24L2 -21L0 -20L-2 -21Z')))
 return group('translate(84 75)',
  stroke('#62352b',3,'M-15 -28L-15 -12M14 -28L14 -12')+
  path('#91452e','M-30 -4Q-27 -2 -18 -8V6L-34 4L-28 1ZM30 -3L17 -7V5L33 4L28 1Z')+
  bead(0,0,25,'#662f2c')+bead(0,0,24,'#af472d')+ticks+bead(0,0,19.5,'#ffcf7e')+bead(0,0,18,plum)+
  text(0,-5,'TURN',amber,'10px Space')+text(0,13,round,silk,'20px Space'))
}

export function gatehouse({north,south,reserves,round,hand,ability,paid,energy,budget,cost,mode,thaw,cycle,selected,slip,confirm,human,used,basic,heist,locked}){
 const badge=paid?rival(354,70,reserves):reserves?rival(354,70,reserves).replace('RIVAL','CREW').replace('Reserves','Returns').replace('View reserves','Returning crew'):''
 const top=pennants(north,south)+cord(25)+eye(25,70)+turnDrum(round)+(badge?cord(335)+cord(374)+badge:'')
 const roof=path('#562d2d','M85 10Q122 24 199 1Q266 22 316 10L304 25L99 26Z')+
  path('#23525a','M83 8Q138 18 199 0Q264 17 317 8L302 21L97 21Z')+
  path('#50837a','M89 11Q142 19 196 3Q163 19 125 20L97 19Z')+
  stroke('#f4ba6e',1.7,'M85 8Q134 20 199 1Q265 17 315 8M95 19Q151 24 197 10M203 10Q249 22 305 19')
 const gate=command(path('#743327','M102 20H298L293 55Q242 51 201 59Q154 52 105 55Z')+
  path('#a4412a','M104 19H296L290 50Q239 49 201 55Q155 48 107 51Z')+
  stroke('#f6b963',1,'M110 23L112 47Q144 44 178 50M233 49Q250 46 287 47L289 23')+
  path(amber,'M118 26L129 22L141 27Q142 41 129 47Q118 41 118 26Z')+
  path('#183f48','M120 27L129 24L139 28Q139 39 129 45Q120 39 120 27Z')+
  path(silk,'M124 30L129 32L134 29L129 40Z')+
  text(201,41,ability?.name||'Pass core',silk,'bold '+Math.min(16,196/(ability?.name.length||9))+'px Georgia')+
  bead(273,35,11.5,'#77322a')+bead(273,35,10,amber)+text(273,40,used?'\u2713':ability?.energy||1,plum,'15px Space'))
 // Sources of truth are the current order, spendable energy and actual targeting rules.
 const seat=paid?swap(7,65,91,hand):scroll(7,65,91,36,'Rules',null)
 const controls=seat+
   mark(scroll(284,65,108,36,'End turn',null,true),'endTurn',human)
 const showGate=heist||ability
 const commandArt=showGate?mark(gate,heist?'handoff':'general',human&&!used&&!locked&&energy>=(ability?.energy||1))+roof:
   label(200,40,'Choose an order',16,paper,'Georgia')
 function mark(art,key,on){
   return '<g class="f-command '+key+(on?'':' unavailable')+(mode===key?' chosen':'')+'">'+art+'</g>'
 }
 const cycleTab=cycle&&!confirm?scroll(9,121,112,34,cycle,null,true):''
 const rightTab=!confirm&&((!slip&&selected)||thaw)?scroll(297,121,94,34,thaw?'Thaw':'Cancel',thaw?1:null):''
 const question=confirm?'<g class="f-choice">'+p(dark,'M0 15Q105 26 199 21T400 14V110H0Z')+
   text(85,46,confirm.title,gold,'bold '+Math.min(17,213/confirm.title.length)+'px Georgia')+
   (cost?dot(10.5,gold,162,40)+label(162,45,cost,15,plum):'')+
   text(290,confirm.extra?37:45,confirm.effect,paper,Math.min(14,322/confirm.effect.length)+'px Space')+
   text(290,52,confirm.extra,gold,'12px Space')+
   scroll(9,63,178,37,'Cancel',null)+scroll(199,63,192,37,'Confirm',null,true)+'</g>':''
 const slipInk=slip?p(dark,'M0 6Q97 1 195 3T400 6V63H0Z')+stroke('#e7b16b',1.5,'M0 6Q97 1 195 3T400 6')+scroll(7,17,82,36,'Cancel',null)+controls:''
 return {header:top+cycleTab+rightTab, dock:group('translate(0 18)',back)+(question||slipInk||group('translate(30 46) scale(.81 .96)',commandArt)+controls)+
   group(confirm||slip?'translate(0 0)':'translate(0 23)',energyMeter(energy,budget,cost,confirm,slip))}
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
 return (confirm||slip?group('translate(200 -7) scale(.56) translate(-200 -33)',
   stroke('#693c32',4,rails)+stroke(amber,1.5,rails)+lamps):group('translate(0 -13)',lamps))+counter
}
