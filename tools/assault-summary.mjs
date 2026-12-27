import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const rows=readFileSync(process.argv[2],'utf8').trim().split('\n').map(JSON.parse);
const factions=['robots','aliens','squirrels','frost'];
const sum=a=>a.reduce((x,y)=>x+y,0);
const avg=a=>sum(a)/a.length;
const pct=n=>+(100*n).toFixed(1);
const quant=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*p)];
const tally=a=>Object.fromEntries(Object.entries(Object.groupBy(a,x=>x)).map(([k,g])=>[k,g.length]).sort((a,b)=>b[1]-a[1]));
const win=(r,f)=>r.winner&&r.seats[r.winner==='S'?0:1]===f?1:0;
function rate(set,fn){
 const groups=Object.values(Object.groupBy(set,r=>r.seed));
 const mu=avg(set.map(fn));
 const se=Math.sqrt(sum(groups.map(g=>sum(g.map(r=>fn(r)-mu))**2))*groups.length/(groups.length-1))/set.length;
 const z=groups.length===10?2.262:2;
 return [set.length,sum(set.map(fn)),pct(mu),pct(Math.max(0,mu-z*se)),pct(Math.min(1,mu+z*se))];
}
const first=r=>+(r.winner===r.firstTeam);
for(const ranked of [false,true]){
 const a=rows.filter(r=>r.rankedOpening===ranked);
 const report={ranked,first:rate(a,first),south:rate(a,r=>+(r.winner==='S')),draws:a.filter(r=>!r.winner).length,reasons:tally(a.map(r=>r.reason))};
 for(const k of ['damage','general','turns']){
  const v=a.map(r=>r[k]).filter(Number.isFinite);
  report[k]=[v.length,...[.1,.5,.9,1].map(p=>quant(v,p))];
 }
 for(const side of ['firstHand','replyHand']){
  const h=a.map(r=>r.opens[side==='firstHand'?r.firstTeam:r.firstTeam==='S'?'N':'S']);
  assert(h.every(o=>o.checked));
  report[side]={dead:h.filter(o=>!o.plays.length).length,single:h.filter(o=>o.plays.length===1).length,
   deploy:tally(h.map(o=>o.line[0])),next:tally(h.map(o=>o.line[1])),cast:h.filter(o=>o.line.some(x=>x.startsWith('play/'))).length};
 }
 const mixed=a.filter(r=>r.seats[0]!==r.seats[1]);
 for(const [i,f] of factions.entries()){
  report[f]=rate(mixed.filter(r=>r.seats.includes(f)),r=>win(r,f));
  for(const g of factions.slice(i+1)) report[f+'-'+g]=rate(mixed.filter(r=>r.seats.includes(f)&&r.seats.includes(g)),r=>win(r,f));
 }
 console.log(JSON.stringify(report,null,2));
}
const deltas=[];
for(let i=0;i<rows.length;i+=2){
 const r=rows[i],s=rows[i+1];
 if(r.seats[0]===r.seats[1])deltas.push({...r,d:first(s)-first(r)});
 else{
  for(let j=i;j<i+2;j++)deltas.push({...rows[j],d:first(rows[j+2])-first(rows[j])});
  i+=2;
 }
}
const d=avg(deltas.map(r=>r.d)),groups=Object.values(Object.groupBy(deltas,r=>r.seed));
const error=2*Math.sqrt(sum(groups.map(g=>sum(g.map(r=>r.d-d))**2))*groups.length/(groups.length-1))/deltas.length;
console.log('Paired ranked change (pp)',pct(d),pct(d-error),pct(d+error));
console.log('Latest first hit',rows.sort((a,b)=>b.damage-a.damage)[0]);
