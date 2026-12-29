import {copyRoom} from './collection.js';
// Presentation only: reads actual Research Points and verified receipts, never grants.
import {robot,inkIcon} from '../art.js';
import {ferrySheet,insignia} from '../ferry/insignia.js';
import {crewPortrait} from '../ferry/field.js';
const AS='progression/crew-art/',RA='progression/research-art/';
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const int=x=>Number.isSafeInteger(x)&&x>=0?x:0;
const img=(k,cls='')=>ferrySheet()?insignia(k):'<img class="cp-art '+cls+'" src="'+AS+k+'.webp" alt="" aria-hidden="true" draggable="false">';
const art=(k,cls='')=>'<img class="'+cls+'" src="'+RA+k+'.webp" alt="" aria-hidden="true" draggable="false">';
const noun=(n,s)=>n+' '+s+(n===1?'':'s'),point=n=>noun(n,'Research Point');
const button=(label,action,busy=false,extra='')=>'<button type="button" class="cp-button" data-cp-action="'+action+'"'+(busy?' disabled':'')+' '+extra+'>'+esc(label)+'</button>';
const bar=(n,g)=>'<span class="cp-progress" role="progressbar" aria-valuemin="0" aria-valuemax="'+Math.max(1,g)+'" aria-valuenow="'+Math.min(n,Math.max(1,g))+'"><i style="--fill:'+Math.min(100,100*n/Math.max(1,g))+'%"></i></span>';
const rewardRows=r=>Array.isArray(r?.rewards)?r.rewards.filter(x=>x&&['crew','spell'].includes(x.kind)&&typeof x.id==='string'&&int(x.count)>0&&x.id===r.tracked):[];
// Authenticated adapter can supply cached synchronous getResearch result;
// legacy local cabinet does not fabricate a new authority receipt.
export function researchState(api,p=api.snapshot(),cached=null){
 const rr=cached??(typeof api.researchSnapshot==='function'?api.researchSnapshot():null);
 const rules=api.catalog.rules,tracked=rr?rr.tracked??null:p.tracked??null,target=tracked&&api.catalog.byId[tracked];
 return {tracked,points:int(rr?.points??p.stamps),goal:int(rr?.goal??rules.stampCost),targetCopies:int(rr?.targetCopies??(target?rules.researchCopies?.[target.rarity]??rules.copiesPerDrop:0)),lastReward:rr?rr.lastReward??null:p.chestLedger?.lastResearch??null};
}
const researchCard=(api,id)=>api.content.characters.find(x=>x.id===id)||api.content.cards?.find(x=>x.id===id)||null;
function portrait(c,complete=false){
 if(c.kind&&c.energy!==undefined&&!c.maxHealth)return '<span class="fc-portrait rp-action-card" aria-hidden="true">'+inkIcon('card',56)+'</span>';
 if(ferrySheet())return '<span class="fc-portrait" aria-hidden="true">'+crewPortrait(c.id)+'</span>';
 if(c.id==='wisp')return complete?art('wisp-complete-stamp','rp-wisp-complete'):img('exact-wisp-stamp');
 return '<div class="'+(complete?'rp-complete-model':'cp-stamp-blank')+'" data-faction="'+esc(c.faction)+'">'+robot(c.id,'S',120)+'</div>';
}
function pointsIcons(n,g,cls=''){
 const slots=Math.min(g,5),filled=g?Math.floor(slots*Math.min(n,g)/g):0;
 return '<div class="'+cls+'" aria-hidden="true">'+Array.from({length:slots},(_,i)=>img(i<filled?'exact-research-stamp':'exact-research-empty')).join('')+'</div>';
}
function rewardLabel(c,r){
 const pieces=[];
 if(int(r.copiesAdded)>0)pieces.push(r.copiesAdded+' '+c.name+' '+(r.copiesAdded===1?'copy':'copies')+' added');
 if(r.recruited&&int(r.copiesAdded)===0)pieces.unshift(c.name+' unlocked');
 if(int(r.wildcardsAdded)>0){const converted=Math.max(0,int(r.count)-int(r.copiesAdded)-(r.recruited?1:0));pieces.push((converted?converted+' excess '+c.name+' '+(converted===1?'copy':'copies')+' converted to ':'')+noun(r.wildcardsAdded,'faction wildcard'));}
 return pieces.join(' · ')||'Research reward delivered';
}
function summaryText(c,r){
 if(!r.recruited&&int(r.copiesAdded)===int(r.count)&&!int(r.wildcardsAdded))return r.copiesAdded+' '+c.name+' '+(r.copiesAdded===1?'copy':'copies')+' added';
 if(r.recruited)return c.name+' unlocked';
 if(r.wildcardsAdded)return noun(r.wildcardsAdded,'faction wildcard')+' added';
 return c.name+' research complete';
}
function fan(c,count){
 let n=Math.min(6,Math.max(1,int(count)));
 if(ferrySheet())return '<div class="fc-earned-crew">'+portrait(c)+'<strong>×'+int(count)+'</strong></div>';
 if(c.id==='wisp'&&n===6)return art('wisp-fan-six','rp-fan-exact');
 return '<div class="rp-fan" aria-hidden="true">'+Array.from({length:n},(_,i)=>'<div style="--i:'+i+';--n:'+n+'" class="rp-fan-card">'+art('fan-card')+'<span>'+robot(c.id,'S',96)+'</span></div>').reverse().join('')+'</div>';
}
const shown=new Set(),dismissed=new Set();
const seen=(set,key,kind)=>{if(set.has(key))return true;try{return sessionStorage.getItem('relay-research-'+kind+':'+key)==='1';}catch{return false;}};
const mark=(set,key,kind)=>{set.add(key);try{sessionStorage.setItem('relay-research-'+kind+':'+key,'1');}catch{}};
function receiptKey(r,c,api){return String(api.scope??'cabinet')+'|'+String(r?.matchId??'')+'|'+c.id;}
function latestFor(c,s,api){
 const raw=s.lastReward;if(!raw?.alreadyAwarded||!raw.matchId||seen(dismissed,receiptKey(raw,c,api),'dismissed'))return null;
 return rewardRows(raw).find(x=>x.id===c.id)||null;
}
export function dismissResearchReceipt(api,c){const s=researchState(api);if(s.lastReward?.matchId)mark(dismissed,receiptKey(s.lastReward,c,api),'dismissed');}
// Display only. The server rechecks every pin. Trophy totals alone cannot
// unlock research. An owned crew member is always available, even after a
// change to its rarity. Keep the labels in sync with the release policy test.
export function researchUnlock(c,v,p,api){
 if(!api.authoritative||p.items?.[c.id])return null;
 const arena=api.getArenaView?.();
 if(!arena?.available||!arena.current)return null;
 const order=['lily-pool','mushroom-grotto','tool-shed','old-oak','beacon-sound'];
 const current=order.indexOf(arena.current.id);
 const needed=v.rarity==='legendary'?2:v.rarity==='epic'?1:0;
 if(current<0||current>=needed)return null;
 if(arena.next?.id===order[needed])return arena.next;
 return needed===2?{id:'tool-shed',name:'The Tool Shed',threshold:1200}:{id:'mushroom-grotto',name:'Mushroom Grotto',threshold:500};
}
export function renderResearchPanel(c,v,p,api,busy=false){
 const s=researchState(api,p),rules=api.catalog.rules,pinned=s.tracked===c.id,other=s.tracked&&!pinned,
 otherName=other?(api.catalog.byId[s.tracked]?.name||'another card'):'',
 reward=int(pinned?s.targetCopies:rules.researchCopies?.[v.rarity]??rules.copiesPerDrop),
 grant=Object.entries(p.pending||{}).filter(([id])=>id.startsWith('research:')).find(([,g])=>g.choices.some(o=>o.id===c.id)),offer=grant?.[1]?.choices.find(o=>o.id===c.id),receipt=latestFor(c,s,api);
 if(receipt)return '<section class="cp-research rp-research rp-receipt" aria-label="Research reward receipt"><div class="rp-receipt-plate"><h3>'+esc(summaryText(c,receipt))+'</h3>'+fan(c,receipt.count)+(summaryText(c,receipt)===rewardLabel(c,receipt)?'':'<span class="rp-receipt-detail">'+esc(rewardLabel(c,receipt))+'</span>')+'</div><div class="rp-receipt-actions">'+button('Continue research','research-continue',busy)+(pinned?button('Unpin '+c.name,'track',busy):button((other?'Switch to ':'Pin ')+c.name,'track',busy))+'</div></section>';
 const visiblePoints=other?0:s.points,gate=researchUnlock(c,v,p,api);
 if(!(v.level>0)&&!pinned&&!offer)return '<section class="cp-research rp-research" aria-label="Locked research">'+
  '<div class="cp-research-top"><div class="cp-research-portrait">'+portrait(c)+'</div><div class="cp-research-meter">'+
  '<b>'+int(v.discoveryCopies)+' / '+int(v.discoveryRequired)+' copies found</b>'+bar(int(v.discoveryCopies),int(v.discoveryRequired))+'<p class="cp-note" data-research-state="locked">Unlock '+esc(c.name)+' from chests first. Research trains cards you own.</p></div></div>'+
  (gate?'<p class="cp-note">'+esc(c.name)+' starts to drop after you enter '+esc(gate.name)+' ('+int(gate.threshold)+' trophies).</p>':'')+'</section>';
 if(gate&&!pinned&&!offer)return '<section class="cp-research rp-research" aria-label="Locked research">'+
  '<div class="cp-research-top"><div class="cp-research-portrait">'+portrait(c)+'</div><div class="cp-research-meter">'+
  '<b>Research locked</b><p class="cp-note" data-research-state="locked">Enter '+esc(gate.name)+' ('+int(gate.threshold)+' trophies) to research '+esc(c.name)+'.</p></div></div>'+
  '<p class="cp-note">'+(other?esc(otherName)+' stays pinned. You have '+point(s.points)+'.':'Pin an available crew member before battle to earn points.')+'</p></section>';
 const kept=Math.min(reward,copyRoom(api.catalog,p,c.id)),units=(reward-kept)*v.wildcardUnitsPerCopy;
 const payout=[kept&&kept+' '+esc(c.name)+' '+(kept===1?'copy':'copies'),units&&units+' wildcard units'].filter(Boolean).join(' + ');
 const note=gate?'Enter '+gate.name+' ('+gate.threshold+' trophies) to research '+c.name+'.':
   other?'Switching keeps your '+point(s.points)+'.':pinned?'Campaign awards points on the first qualifying win against each rival.':
   'Pinning is free and leaves your deck alone. It picks which card earns copies from battles. Only the first qualifying win against each Campaign rival counts.';
 return '<section class="cp-research rp-research" aria-label="Research Points">'+
 '<div class="cp-research-top"><div class="cp-research-portrait">'+portrait(c)+'</div><div class="cp-research-meter"><b>'+esc(other?'Pinned: '+otherName:c.name+' crew only')+'</b>'+
 '<div class="cp-research-progress">'+img('exact-research-stamp')+'<div><b class="rp-point-label">'+esc(other?'Switch target to research':visiblePoints+'/'+s.goal+' Research Points')+'</b>'+bar(visiblePoints,s.goal)+'</div></div>'+
 pointsIcons(visiblePoints,s.goal,'cp-stamps')+'</div></div>'+
 '<div class="cp-reward">'+img('exact-gift')+'<b>Reward: '+payout+'</b></div>'+
 '<div class="cp-results"><div>'+img('win')+'<span>Qualifying win<b>+'+point(int(rules.stampWin))+'</b></span></div><div>'+img('loss')+'<span>Qualifying loss or draw<b>+'+point(int(rules.stampLoss))+'</b></span></div></div>'+
 '<p class="cp-note" data-research-state="'+(gate?'locked':pinned?'active':other?'switch':'available')+'">'+esc(note)+'</p>'+
 '<div class="cp-action-line">'+(offer?button('Claim '+offer.count+' prior copies','claim',busy,'data-grant="'+esc(grant[0])+'"'):button(pinned?'Unpin '+c.name:other?'Switch to '+c.name:'Pin '+c.name,'track',busy))+'</div></section>';
}
export function validResearchCompletion(receipt){return !!receipt?.alreadyAwarded&&int(receipt.goal)>0&&rewardRows(receipt).length>0;}
export function renderResearchCompletion(api,receipt) {
 if(!validResearchCompletion(receipt))return '';
 const r=rewardRows(receipt)[0],c=researchCard(api,r.id);if(!c)return '';
 const goal=int(receipt.goal),earned=int(receipt.pointsEarned),factionIcon={robots:'charge',aliens:'spore',squirrels:'acorn',frost:'chill'}[c.faction]||'card';
 return '<section class="rp-complete-frame" data-rp-faction="'+esc(c.faction)+'" role="document"><h2 id="rp-complete-title" class="rp-sr">Research complete</h2>'+
 (c.faction==='aliens'?'':'<div class="rp-emblem">'+inkIcon(factionIcon,42)+'</div>')+
 '<div class="rp-complete-stamp">'+portrait(c,true)+'</div>'+(goal===3?art('complete-three','rp-three-points'):'<div class="rp-complete-points" aria-hidden="true">'+Array.from({length:Math.min(goal,5)},()=>art('point-token')).join('')+'</div>')+
 '<strong class="rp-earned">+'+esc(noun(earned,'Point'))+'</strong>'+
 '<b class="rp-threshold">'+goal+'/'+goal+' Research Points</b>'+
 '<div class="rp-reward-message"'+(r.recruited||int(r.wildcardsAdded)>0?' data-rp-detail':'')+'><b>'+esc(r.wildcardsAdded?noun(r.wildcardsAdded,'faction wildcard'):summaryText(c,r))+'</b>'+(r.recruited||int(r.wildcardsAdded)>0?'<small>'+esc(r.wildcardsAdded?noun(Math.max(0,int(r.count)-int(r.copiesAdded)-(r.recruited?1:0)),'excess copy').replace('copys','copies')+' converted':int(r.copiesAdded)>0?noun(r.copiesAdded,'copy').replace('copys','copies')+' added':'First copy recruited crew')+'</small>':'')+'</div>'+
 '<button type="button" class="rp-complete-continue" data-rp-close>View copies</button></section>';
}
export function presentResearchCompletion(api,receipt,{matchId=receipt?.matchId,onContinue}={}){
 if(!validResearchCompletion(receipt)||!matchId||typeof document==='undefined')return false;
 const r=rewardRows(receipt)[0],c=researchCard(api,r.id);
 if(!c||seen(shown,receiptKey({matchId},c,api),'shown')||document.querySelector('.rp-complete-overlay'))return false;
 const html=renderResearchCompletion(api,receipt);if(!html)return false;
 mark(shown,receiptKey({matchId},c,api),'shown');
 const prev=document.activeElement,root=document.createElement('div');root.className='rp-complete-overlay';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','rp-complete-title');
 root.innerHTML=html;document.body.append(root);
 const close=()=>{root.remove();document.removeEventListener('keydown',keys,true);if(typeof onContinue==='function')onContinue(c.id);else prev?.focus?.();};
 const keys=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}else if(e.key==='Tab'){e.preventDefault();root.querySelector('[data-rp-close]').focus();}};
 root.querySelector('[data-rp-close]').addEventListener('click',close,{once:true});document.addEventListener('keydown',keys,true);root.querySelector('[data-rp-close]').focus({preventScroll:true});return true;
}
