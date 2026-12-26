const {directions,header,foot,cells,blocked,units}=await fetch('/data.json').then(r=>r.json())
const $=s=>document.querySelector(s), grid=$('section'),dialog=$('dialog')
const faces={patch:0,vesper:1,pip:2,rimeguard:3,matriarch:4,mechanarch:9}
const backs={patch:5,vesper:6,pip:7,rimeguard:8,mechanarch:9}
let faves=JSON.parse(localStorage.relayReviewLikes||'[]'),only=false,angle=50,shown=0
const xy=({q,r})=>[50+13.73*(q+r/2),50+13.73*r*Math.sqrt(3)/2*Math.sin(angle*Math.PI/180)]
const position=p=>{const [x,y]=xy(p);return 'left:'+x+'%;top:'+y+'%'}
const at=(a,b)=>a.q===b.q&&a.r===b.r
function board(i){
 const d=directions[i], sc=Math.sin(angle*Math.PI/180), h=13.73*2/Math.sqrt(3)*sc
 const style=['base','tile','ink','light','accent','edge'].map(k=>'--'+k+':'+d[k]).join(';')
 const pattern=i%4, pack=[0,1,2,2,3,0,1,0][i]
 const hexes=cells.map(p=>{
   const rock=blocked.some(b=>at(p,b)),unit=units.find(u=>at(p,u)),selected=unit?.id==='patch'&&unit.team==='S',hint=p.r===1&&p.q===1||p.r===0&&p.q===3
   return '<div class="hex '+(selected?'active':hint?'hint':rock?'rock':'')+'" style="'+position(p)+';height:'+h+'%;--k:'+((p.r+6+p.q*3+12)%5)+'"><b></b></div>'
 }).join('')
 const figures=units.map(u=>{
   const n=u.team==='N'?faces[u.id]:backs[u.id]
   const label=(u.team==='N'?'Enemy ':'Allied ')+u.id+' '+u.health+' HP'
   return '<div data-sprite="'+n+'" data-team="'+u.team+'" role="img" aria-label="'+label+'" class="pawn '+u.team+([4,9].includes(n)?' leader':'')+'" style="'+position(u)+';z-index:'+(u.r+8)+'"><i></i><span style="background-position:'+n%4*100/3+'% '+Math.floor(n/4)*100/3+'%"></span><b>'+u.health+'</b></div>'
 }).join('')
 const base='--units:url(/roster'+pack+'.png);--frame:url(/cast'+i+'.png);--env:url(/env'+Math.floor(i/4)+'.png);--h:'+header[i]+'%;--end:'+foot[i]+'%;--ox:'+(pattern%2*100)+'%;--oy:'+Math.floor(pattern/2)*100+'%;'
 return '<div class="screen s'+i+'" style="'+base+style+'"><div class="world"><div class="board"><div class="platform">'+hexes+'</div>'+figures+'</div></div><div class="top"></div><div class="bottom"></div></div>'
}
function render(){
 grid.innerHTML=directions.map((d,i)=>only&&!faves.includes(i)?'':'<div class="item"><button class="open" data-n="'+i+'" aria-label="Inspect '+d.name+'">'+board(i)+'</button><div class="caption"><span>'+d.id+'</span><h2>'+d.name+'</h2><button data-star="'+i+'" aria-label="Shortlist '+d.name+'" aria-pressed="'+faves.includes(i)+'">'+(faves.includes(i)?'★':'☆')+'</button></div><small>'+d.style+'</small></div>').join('')
 $('#empty').hidden=!!grid.children.length
 $('#filter').innerText=only?'All studies':'Shortlist ('+faves.length+')'
 $('output').innerText=angle+'°'
}
function open(i){shown=(i+8)%8;$('strong').textContent=directions[shown].name;$('article').innerHTML=board(shown);if(!dialog.open)dialog.showModal()}
grid.onclick=e=>{const button=e.target.closest('button');if(!button)return
 if(button.dataset.star!==undefined){let i=+button.dataset.star;faves=faves.includes(i)?faves.filter(x=>x!==i):[...faves,i];localStorage.relayReviewLikes=JSON.stringify(faves);render()}
 else open(+button.dataset.n)}
$('#filter').onclick=()=>{only=!only;render()}
$('input').oninput=e=>{angle=+e.target.value;render()}
$('#close').onclick=()=>dialog.close()
$('#prev').onclick=()=>open(shown-1)
$('#next').onclick=()=>open(shown+1)
dialog.onkeydown=e=>{if(e.key==='ArrowLeft')open(shown-1);if(e.key==='ArrowRight')open(shown+1)}
render()
$('#original').onclick=e=>{
 const current=document.body.classList.toggle('original')
 e.target.setAttribute('aria-pressed',current)
 e.target.textContent=current?'Show refreshed units':'Show original units'
}
window.readyForReview=true
