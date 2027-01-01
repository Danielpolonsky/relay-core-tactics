// Rewards and Achievements pages. Presentation only: every status, amount and
// chest comes from the account server. This page sends a reward ID and nothing else.
import {mark,dockFace,moreButton} from '../ferry/harbor.js';
import {insignia} from '../ferry/insignia.js';
import {RARITY_META} from '../rarity.js';
import {ECONOMY} from './economy.js';
import {achievementCount} from './achievements.js';
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const num=n=>Number.isSafeInteger(n)?n.toLocaleString('en-US'):'0';
const many=(n,one,more=one+'s')=>num(n)+' '+(n===1?one:more);
const FACTION={robots:'Circuit',aliens:'Bloom',squirrels:'Bramblefolk',frost:'Rimebound'};
export const goldText=n=>'<span class="fp-gold">'+insignia('gold')+num(n)+'<span class="fp-sr"> Gold</span></span>';
export const goldPill=n=>'<span class="fp-purse" role="status" aria-label="'+num(n)+' Gold">'+insignia('gold')+'<b>'+num(n)+'</b></span>';
// Chests, Rewards and Achievements share one strip, so each is one tap from the others.
export function hubStrip(current,counts={},attribute='data-hub'){
 return '<nav class="fp-hub" aria-label="Chests and rewards">'+[['chests','Chests'],['rewards','Rewards'],['achievements','Achievements']].map(([id,label])=>{
  const n=counts[id]||0;
  return '<button type="button" '+attribute+'="'+(attribute==='data-hub'?'':'hub-')+id+'"'+(id===current?' aria-current="page"':'')+' aria-label="'+label+(n?', '+n+' ready':'')+'">'+label+(n?'<i aria-hidden="true">'+Math.min(n,99)+'</i>':'')+'</button>';
 }).join('')+'</nav>';
}
export const hubCounts=api=>{const r=api.rewards?.();return {chests:r?.chests||0,rewards:r?.ready||0,achievements:achievementCount(api.achievements?.())};};
export function timeLeft(ms){
 const minutes=Math.max(1,Math.ceil(ms/60000)),hours=Math.floor(minutes/60),days=Math.floor(hours/24);
 return days?days+'d'+(hours%24?' '+hours%24+'h':''):hours?hours+'h'+(minutes%60?' '+minutes%60+'m':''):minutes+'m';
}
const prize=x=>[x.rolls?many(x.rolls,'chest roll'):'',x.gold?goldText(x.gold):'',x.points?many(x.points,'Research Point'):''].filter(Boolean).join('<span aria-hidden="true"> · </span>');
const meter=(n,goal,label)=>'<span class="fp-track" role="progressbar" aria-label="'+esc(label)+'" aria-valuemin="0" aria-valuemax="'+goal+'" aria-valuenow="'+Math.min(n,goal)+'"><i style="width:'+Math.min(100,100*n/Math.max(1,goal))+'%"></i></span>';
function row(x,{icon,title,detail='',meterHTML=''},busy){
 const ready=x.status==='ready',done=x.status==='claimed';
 return '<li class="fp-row" data-state="'+(ready?'ready':done?'claimed':'open')+'">'+mark(icon)+'<div class="fp-row-copy"><b>'+esc(title)+'</b>'+(detail?'<small>'+esc(detail)+'</small>':'')+meterHTML+'<span class="fp-prize">'+prize(x)+'</span></div>'+
  (ready?'<button type="button" class="fp-claim" data-claim="'+esc(x.id)+'" aria-label="Claim '+esc(title)+'"'+(busy?' disabled':'')+'>Claim</button>':'<em>'+(done?'Claimed':'')+'</em>')+'</li>';
}
const section=(title,note,body,id='')=>'<section class="fp-block"'+(id?' data-block="'+id+'"':'')+'><header><h2>'+esc(title)+'</h2>'+(note?'<small>'+esc(note)+'</small>':'')+'</header>'+body+'</section>';
// Shows everything that can be claimed and the next goal. The rest is one tap away.
function track(t,title,note,key,open,busy){
 const next=t.steps.findIndex(s=>s.status==='locked'),target=next<0?t.goal:t.steps[next].at;
 const shown=open?t.steps:t.steps.filter((s,i)=>s.status==='ready'||i===next);
 const list=shown.map(s=>row(s,{icon:s.rolls?'chests':'ranked',title:s.at+' points'},busy)).join('');
 return section(title,note,'<div class="fp-progress"><b>'+num(Math.min(t.points,target))+' / '+num(target)+' points</b>'+meter(t.points,target,title)+'</div>'+
  (list?'<ul>'+list+'</ul>':'<p class="fp-hint">Every reward here is claimed.</p>')+
  '<button type="button" class="fp-more" data-more="'+key+'" aria-expanded="'+open+'">'+(open?'Show less':'See all '+t.steps.length+' rewards')+'</button>',key);
}
function oddsTable(odds){
 return '<table class="fp-odds"><thead><tr><th scope="col">Rarity</th><th scope="col">Chance</th><th scope="col">Copies</th><th scope="col">To unlock</th></tr></thead><tbody>'+odds.map(o=>{
  const m=RARITY_META[o.rarity],[lo,hi]=ECONOMY.copies[o.rarity];
  return '<tr><th scope="row"><i style="--tier:'+esc(m.color)+'"></i>'+esc(m.label)+'</th><td>'+o.percent+'%</td><td>'+lo+'–'+hi+'</td><td>'+ECONOMY.unlock[o.rarity]+'</td></tr>';
 }).join('')+'</tbody></table>';
}
function challenge(q,api){
 if(q.kind==='daily'){const task=ECONOMY.daily.find(x=>x.id===q.task);return {icon:'battle',title:task?.label||'Daily challenge'};}
 const card=api.catalog.byId[q.cardId];
 return {icon:'decks',title:(card?.kind==='crew'?'Deploy ':'Play ')+(card?.name||'the featured card')+' '+many(q.goal,'time'),detail:'Card challenge'};
}
function rewardsBody(api,state){
 const r=api.rewards();
 if(!r)return '<div class="fp-block"><h2>Choose your first crew</h2><p>Pick a starter faction in Campaign. Your daily gift and challenges begin right away.</p><button type="button" class="fp-primary" data-go="campaign">Campaign</button></div>';
 const {busy,open}=state,profile=api.snapshot(),pinned=profile.tracked&&api.catalog.byId[profile.tracked],unit=ECONOMY.exchange.unitsPerPoint;
 const daily=[row(r.gift,{icon:'chests',title:'Daily gift'},busy),...r.daily.map(q=>row(q,{...challenge(q,api),meterHTML:'<span class="fp-count">'+q.progress+' / '+q.goal+'</span>'+meter(q.progress,q.goal,'Challenge progress')},busy))].join('');
 const surplus=Object.keys(FACTION).concat('neutral').filter(f=>(profile.wildcards[f]||0)>=unit);
 const short=Math.max(0,r.pack.cost-r.gold);
 return section('Today','New in '+timeLeft(r.endsIn.day),'<ul>'+daily+'</ul>','today')+
  track(r.weekly,'This week',timeLeft(r.endsIn.week)+' left','week',open.has('week'),busy)+
  track(r.season,r.season.name,timeLeft(r.endsIn.season)+' left','season',open.has('season'),busy)+
  r.reputation.map(t=>track(t,FACTION[t.faction]+' reputation','Play '+FACTION[t.faction]+' to earn','rep-'+t.faction,open.has('rep-'+t.faction),busy)).join('')+
  section('Gold pack',many(r.pack.rolls,'chest roll'),'<p>Upgrades are the best use of Gold. A pack is a way to spend extra.</p>'+
   (state.confirm==='pack'?'<div class="fp-confirm" role="group" aria-label="Confirm Gold pack"><button type="button" class="fp-primary" data-pack'+(busy?' disabled':'')+'>Spend '+num(r.pack.cost)+' Gold</button><button type="button" data-cancel>Cancel</button></div>':
   '<button type="button" class="fp-wide" data-confirm="pack"'+(short||busy?' disabled':'')+'>'+(short?'Need '+num(short)+' more Gold':'Get a pack for '+num(r.pack.cost)+' Gold')+'</button>'),'pack')+
  (surplus.length?section('Surplus wildcards',pinned?'Researching '+pinned.name:'','<p>Turn '+unit+' wildcard units into 1 Research Point for your pinned card.</p><ul>'+surplus.map(f=>'<li class="fp-row" data-state="open">'+mark('factions')+'<div class="fp-row-copy"><b>'+esc(FACTION[f]||'Neutral')+'</b><small>'+num(profile.wildcards[f])+' units</small></div><button type="button" class="fp-claim" data-exchange="'+f+'"'+(pinned&&!busy?'':' disabled')+' aria-label="Exchange '+unit+' '+esc(FACTION[f]||'Neutral')+' wildcard units for 1 Research Point">Use '+unit+'</button></li>').join('')+'</ul>'+(pinned?'':'<p class="fp-hint">Pin a card in Research first.</p>'),'surplus'):'')+
  section('Drop odds','For your next chest',oddsTable(r.odds)+'<p class="fp-hint">Each roll is separate. A battle chest has '+many(ECONOMY.chestRolls,'roll')+'. Copies fill a new card’s bar until it unlocks. After that, they pay for upgrades.</p>','odds')+
  section('How points work','','<p>A win earns '+ECONOMY.battle.win+' points and '+goldText(ECONOMY.battle.winGold)+'. A loss earns '+ECONOMY.battle.loss+' point and '+goldText(ECONOMY.battle.lossGold)+'. The same points count toward your week, season and faction. Finished rewards move to your chests and purse if time runs out.</p>','help');
}
function achievementsBody(api,state){
 const list=api.achievements()||[],all=list.flatMap(f=>f.tiers),claimed=all.filter(t=>t.status==='claimed').length;
 const ready=list.flatMap(f=>f.tiers.filter(t=>t.status==='ready').map(t=>row(t,{icon:ICON[f.icon]||'ranked',title:t.text,detail:f.name},state.busy)));
 const families=list.map(f=>{
  const next=f.tiers.find(t=>t.status==='locked'),open=state.open.has(f.id),at=next||f.tiers.at(-1),done=f.tiers.filter(t=>t.status==='claimed').length;
  return '<li class="fp-goal" data-state="'+(next?'open':'claimed')+'"><button type="button" data-more="'+f.id+'" aria-expanded="'+open+'">'+mark(ICON[f.icon]||'ranked')+'<span class="fp-row-copy"><b>'+esc(f.name)+'</b><small>'+esc(next?at.text:'All goals reached')+'</small>'+
   (next?'<span class="fp-count">'+num(at.progress)+' / '+num(at.goal)+'</span>'+meter(at.progress,at.goal,at.text)+'<span class="fp-prize">'+prize(at)+'</span>':'')+'</span><em>'+done+' / '+f.tiers.length+'</em></button>'+
   (open?'<ol>'+f.tiers.map(t=>'<li data-state="'+t.status+'"><span>'+esc(t.text)+'</span><span>'+(t.status==='claimed'?'Claimed':t.status==='ready'?'Ready':prize(t))+'</span></li>').join('')+'</ol>':'')+'</li>';
 }).join('');
 return '<div class="fp-block fp-tallyline"><b>'+claimed+' of '+all.length+' claimed</b>'+meter(claimed,all.length,'Achievements claimed')+'</div>'+
  (ready.length?section('Ready to claim',many(ready.length,'reward'),'<ul>'+ready.join('')+'</ul>','ready'):'')+
  section('Goals','Tap a goal to see every step','<ul>'+families+'</ul>','goals');
}
const ICON={battle:'battle',crew:'friend',cards:'decks',training:'learn',evolution:'puzzles',level:'arenas',general:'factions',faction:'factions',rival:'campaign',arena:'arenas',trophy:'ranked'};
export function renderRewards(api,view,state){
 const r=api.rewards(),gold=api.snapshot().gold||0,title=view==='achievements'?'Achievements':'Rewards';
 return '<div class="fp-chest-body"><header class="fp-header"><button type="button" class="fp-back" data-back aria-label="Back">'+mark('next')+'</button><h1 tabindex="-1">'+title+'</h1>'+goldPill(gold)+'</header>'+
  hubStrip(view,hubCounts(api))+(state.notice?'<p class="fp-notice" role="status" data-kind="'+(state.failed?'error':'done')+'">'+esc(state.notice)+'</p>':'')+
  (view==='achievements'?achievementsBody(api,state):rewardsBody(api,state))+'</div>'+
  (state.won&&r?'<div class="ar-milestone-sheet fp-won" role="dialog" aria-modal="true" aria-labelledby="fp-won-title"><h2 id="fp-won-title">Chest ready</h2><p>'+prize(state.won)+'</p><button type="button" class="fp-primary" data-open="'+esc(state.won.chestId)+'">Open chest</button><button type="button" class="fp-later" data-later>Later</button></div>':'')+
  '<nav class="fp-dock port-dock garden-dock lr-dock" data-current="more" aria-label="Main menu"'+(state.won?' inert':'')+'>'+[['battle','Battle'],['decks','Decks'],['factions','Factions']].map(([id,label])=>'<button type="button" class="lr-place" data-home-tab="'+id+'" aria-label="'+label+'">'+dockFace(id,label)+'</button>').join('')+moreButton(true)+'</nav>';
}
export function mountRewards(host,api,{view='rewards',onBack=()=>{},onNavigate=()=>{},onChests=()=>{},onHub=()=>{},onChanged=()=>{},sound=()=>{}}={}){
 const root=host.ownerDocument.createElement('section'),state={busy:false,open:new Set(),notice:'',failed:false,won:null,confirm:null};
 root.className='fp-page fp-rewards';root.dataset.userText='';host.replaceChildren(root);let disposed=false;
 const find=s=>root.querySelector(s);
 function render(focus){
  if(disposed)return;
  const top=find('.fp-chest-body')?.scrollTop||0;
  // A background refresh redraws the page; the keyboard stays on the same control.
  const held=host.ownerDocument.activeElement;
  if(!focus&&held&&root.contains?.(held)){
   const data=[...held.attributes].find(a=>a.name.startsWith('data-'));
   focus=held.id?'#'+held.id:data?'['+data.name+'="'+data.value+'"]':held.tagName.toLowerCase();
  }
  root.innerHTML=renderRewards(api,view,state);
  const body=find('.fp-chest-body');body.scrollTop=top;if(state.won)body.inert=true;
  const target=state.won?find('[data-open]'):focus&&find(focus)||(focus?find('h1'):null);
  target?.focus({preventScroll:true});
 }
 async function run(work,done,focus){
  if(state.busy||disposed)return;
  Object.assign(state,{busy:true,notice:'',failed:false,confirm:null});render(focus);
  try{const result=await work();state.notice=done(result);sound('bank');try{onChanged();}catch{}}
  catch(e){state.failed=true;state.notice=e?.message||'That did not save. Try again.';}
  finally{
   state.busy=false;render(focus);
   if(!disposed&&!state.won)find('.fp-notice')?.scrollIntoView?.({block:'nearest'});
  }
 }
 const paid=x=>[x.gold>0?'+'+num(x.gold)+' Gold':'',x.points?'+'+many(x.points,'Research Point'):'',x.chestId?'1 chest ready':''].filter(Boolean).join(' · ')+'.';
 const granted=result=>{const receipt=result.receipt||{};if(receipt.chestId)state.won={chestId:receipt.chestId,rolls:receipt.rolls,gold:Math.max(0,receipt.gold||0)};return paid(receipt);};
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled||!root.contains(b))return;const d=b.dataset;
  if('back' in d)return onBack();
  if(d.homeTab)return onNavigate(d.homeTab);
  if(d.go)return onNavigate(d.go);
  if(d.hub){if(d.hub!==view)onHub(d.hub);return;}
  if(d.open)return onChests(d.open);
  if('later' in d){state.won=null;render('h1');return;}
  if(state.busy)return;
  if(d.more){state.open.has(d.more)?state.open.delete(d.more):state.open.add(d.more);render('[data-more="'+d.more+'"]');return;}
  if(d.confirm){state.confirm=d.confirm;render('[data-pack]');return;}
  if('cancel' in d){state.confirm=null;render('[data-confirm]');return;}
  if('pack' in d)return run(()=>api.buyPack(),granted,'h1');
  if(d.exchange)return run(()=>api.exchange(d.exchange,1),()=>'+1 Research Point.','[data-exchange="'+d.exchange+'"]');
  if(d.claim){
   if(view!=='achievements')return run(()=>api.claimReward(d.claim),granted,'h1');
   const tier=api.achievements().flatMap(f=>f.tiers).find(t=>t.id===d.claim);
   return run(()=>api.claimAchievement(d.claim),()=>paid(tier),'[data-claim],h1');
  }
 });
 root.addEventListener('keydown',e=>{if(e.key!=='Escape')return;e.preventDefault();e.stopPropagation();if(state.won){state.won=null;render('h1');}else onBack();});
 render('h1');
 // A page left open past midnight reads the new day from the server.
 api.refresh().then(()=>render()).catch(e=>{state.failed=true;state.notice=e?.message||'Could not refresh.';render();});
 return ()=>{disposed=true;root.remove();};
}
