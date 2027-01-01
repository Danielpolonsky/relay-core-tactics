import {kiroChoices,notes,slots} from './guides-data.js';
import * as E from './engine.js';
import {passiveText} from './keywords.js';
import {crewPortrait} from './ferry/field.js';
import * as Focus from './focus.js';
import {titles,screens,factions,heist,tips,operationTips,handlerTips} from './guides-data.js';
export {titles};
const $=selector=>document.querySelector(selector);
const visible=el=>el&&!el.closest('[hidden],[inert],[aria-hidden="true"].overlay')&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden';
const first=selector=>selector&&[...document.querySelectorAll(selector)].find(visible);
const word=s=>s.replaceAll('Jab','Attack').replaceAll('Zip','Kiro');
const slug=id=>Object.hasOwn(factions,id)?'faction:'+id:id.startsWith('heist')?'heist:'+id.slice(-1):'screen:'+id;
let api,host,active,frame,delay,play=null,lastScreen='',lastMatch,controller,modalWatch;
const seen=k=>api.seen().includes(k);
const allowed=()=>api?.enabled()&&!api.suppress?.();
const isCampaign=()=>document.body.querySelector('script[src$="campaign.js"]');
const routes=[
 ['research','[data-cp-tab="research"][aria-selected="true"],[data-research-pin],[data-reward]'],
 ['evolution','[data-cp-tab="evolution"][aria-selected="true"],[data-sp-tab="evolution"][aria-selected="true"]'],
 ['cards','.cp-summary,[data-sp-tab="upgrade"],#def-back'],
 ['builder','.wb-view'],['custom','.setup-shell'],['friends','#online-objective'],
 ['ranked','#ranked-start'],['arenas','#arena-practice'],['chests','.relay-chest-ui'],
 ['account','#account-form,.account-progression'],['results','#rematch,.result-sheet #online-home'],
 ['campaign','[data-pick],.campaign-paths'],['decks','.relay-deck-catalog'],['home','[data-cohesive-home] #battle']
];
function detect(){
 if(first('.art-settings[open],.lr-more:not([hidden])'))return '';
 for(const [id,target] of routes)if(first(target))return id;
 return first('.realm-library[data-gallery]')?.dataset.gallery||'';
}
function watch(){
 cancelAnimationFrame(frame);
 frame=requestAnimationFrame(()=>{
  const route=detect();
  if(active?.type==='tip'&&first('#modal-root .modal'))close();
  if(active?.type==='heist'&&play?.won&&route){play=null;close()}
  if(active?.automatic&&(!allowed()||active.route!==route))close();
  if(active?.type==='page'&&!active.automatic&&active.route&&active.route!==route)close();
  if(active?.type==='page'&&active.id==='home'&&first('.art-settings[open]'))close();
  if(route===lastScreen){
   if(active?.automatic&&active.anchor&&!active.anchor.isConnected)paint();
   return;
  }
  lastScreen=route;
  clearTimeout(delay);
  if(!route||active||!allowed()||seen(slug(route)))return;
  delay=setTimeout(()=>{
   if(!active&&route===detect()&&allowed()&&!seen(slug(route))&&!seen('skip:'+slug(route)))guide(route,true);
  },420);
 });
}
function close(){
 active?.anchor?.classList.remove('ferry-bell');
 Focus.dark('guide');
 clearTimeout(active?.timer);
 host?.remove();
 host=null;active=null;
}
function finish(skipped=false){
 const a=active;if(!a)return;
 close();
 if(a.type==='page'||a.type==='faction'){
  if(skipped)api.mark('skip:'+slug(a.id));
  else api.mark(slug(a.id));
 }
 if(a.type==='heist'&&skipped){api.mark('skip:'+slug(a.id));if(play?.won){play=null;api.finishLesson?.();}}
 if(!skipped)a.done?.();
}
// The part of a target the player can see: a long list never counts, or lights,
// beyond the page it scrolls in.
const pane=el=>el?.closest('.dc-scroll,.wb-view,.dc-legacy,.setup-view,.gallery-list,.help-body,.account-page-scroll');
function inView(el){
 if(!el?.isConnected)return null;
 const r=el.getBoundingClientRect(),v=pane(el)?.getBoundingClientRect();
 if(!r.width)return r;
 const top=Math.max(r.top,v?.top??0),bottom=Math.max(top,Math.min(r.bottom,v?.bottom??innerHeight));
 return new DOMRect(r.left,top,r.width,bottom-top);
}
// A page that grows after the prompt is placed moves the prompt with it.
let placed='';
const spot=r=>r?Math.round(r.top)+','+Math.round(r.bottom):'';
function align(){
 if(!active||!host)return;
 const r=inView(active.anchor);placed=spot(r);
 const box=host.getBoundingClientRect(),margin=10;
 // A page guide can open after the rest of the screen has settled. Reserve
 // the live report control's lower edge, including any safe-area inset.
 const report=document.getElementById('bug-report')?.getBoundingClientRect();
 const top=Math.max(margin+(parseFloat(getComputedStyle(host).getPropertyValue('--safe-t'))||0),(report?.bottom||0)+5);
 const bottom=innerHeight-margin-(parseFloat(getComputedStyle(host).getPropertyValue('--safe-b'))||0);
 const mid=r?r.left+r.width/2:innerWidth/2;
 let y=r&&r.bottom+box.height+20<bottom?r.bottom+20:r&&r.top>top+box.height+18?r.top-box.height-18:
  active.type==='tip'?top:r&&r.height>innerHeight*.4?bottom-box.height:Math.max(top,(top+bottom-box.height)/2);
 // The first Decks tip names My decks, so it sits below those tabs.
 if(active.id==='decks'&&r&&active.n===0){
  const tabs=first('.dc-tabs')?.getBoundingClientRect();
  if(tabs&&tabs.bottom+box.height+20<bottom)y=tabs.bottom+20;
 }
 if(active.id==='home'&&first('[data-cohesive-home]')){
  const menu=first('#change-deck')?.getBoundingClientRect();
  const stop=menu?.top||innerHeight*.54;
  y=Math.min(stop-box.height-12,innerHeight*.31);
  y=Math.max(top+45,y);
 }
 let x=Math.max(margin,Math.min(innerWidth-margin-box.width,mid-box.width/2));
 if(r&&r.right+box.width+22<innerWidth&&r.height>innerHeight*.35)x=r.right+12;
 if(active.id==='home'||box.width>innerWidth*.9)x=(innerWidth-box.width)/2;
 if(active.id==='arenas'&&r){
  // Keep the choice being explained clear. Prefer leaving both paths visible.
  const practice=first('#arena-practice')?.getBoundingClientRect();
  const ranked=first('#arena-ladder')?.getBoundingClientRect();
  if(practice&&ranked){
   const above=practice.top-8-box.height,below=ranked.bottom+8;
   y=above>=top?above:below+box.height<=bottom?below:
     r.top-top>bottom-r.bottom?top:bottom-box.height;
  }
 }
 if(active.id==='friends'){
  // Leave the name, mode, create and join controls available together.
  const mode=first('#online-objective')?.getBoundingClientRect();
  const closeButton=first('#modal-root [data-close]')?.getBoundingClientRect();
  y=Math.max(top,Math.min((closeButton?.bottom||top)+6,(mode?.top||innerHeight*.42)-box.height-8));
 }
 if(active.id==='cards'&&first('#def-back'))y=top;
 // Rest over the page title, never on Sign in or the rivals to fight.
 if(['account','campaign'].includes(active.id)&&(!r||r.top>=top+box.height))y=top;
 // The compact form fills the top: rest below its buttons instead.
 else if(active.id==='account')y=bottom-box.height;
 if(active.id==='decks'&&!r)y=bottom-box.height;
 if(active.id==='results'){
  // Never hide the outcome or its buttons: hang above the sheet, or else over
  // the painting at its top.
  const sheet=first('#modal-root .modal')?.getBoundingClientRect(),scene=first('.rv-scene')?.getBoundingClientRect();
  y=sheet?Math.max(top,sheet.top-box.height-12):bottom-box.height;
  if(scene)x=Math.max(margin,scene.left+scene.width/2-box.width/2);
 }
 if(active.type==='tip'){
  // Only use open space. An unseen note can wait for the next safe opportunity.
  const occupied=[...document.querySelectorAll('#board [data-hex].available,#board [id^="unit-"],#board [id^="building-"],#app button,#hand [data-card],#energy,#action-caption,#match-turn-note')]
   .filter(visible).map(el=>el.getBoundingClientRect()).filter(b=>b.width&&b.height&&b.right>x-6&&b.left<x+box.width+6);
  if(r)occupied.push(r);
  const fits=t=>t>=top&&t+box.height<=bottom&&occupied.every(b=>t+box.height+8<=b.top||t>=b.bottom+8);
  y=[y,top,...occupied.map(b=>b.bottom+8)].find(fits);
  if(y===undefined){close();return;}
 }
 Object.assign(host.style,{left:Math.round(x)+'px',top:Math.round(Math.max(top,Math.min(bottom-box.height,y)))+'px'});
 Focus.relight('guide');
}
function show(config){
 close();active=config;
 host=document.createElement('aside');
 host.id='ferry-guide';
 host.dataset.kind=config.type;
 host.dataset.guide=config.id;
 host.setAttribute('role','region');
 host.setAttribute('aria-label',config.title);
 host.setAttribute('aria-live','polite');
 document.body.append(host);paint();
}
function paint(){
 const a=active;
 a.anchor?.classList.remove('ferry-bell');
 const [selector,message,action]=a.rows[a.n];
 const el=a.anchor=first(selector);
 if(el&&a.type!=='tip'){
  const r=el.getBoundingClientRect();
  if(el.closest('.dc-scroll,.wb-view,.dc-legacy,.setup-view,.account-page-scroll,.crew-progression-host')||r.top<0||r.bottom>innerHeight)el.scrollIntoView({block:'nearest',behavior:'instant'});
  el.classList.add('ferry-bell');
 }
 // The page goes grey around the one thing being explained, exactly as in a
 // lesson. Tips arrive during play, so they never grey the battle.
 if(a.type!=='tip')Focus.light('guide',()=>{
  // A result stays lit as a whole. The ring marks the part being explained.
  const r=inView(a.id==='results'&&first('.result-sheet')||a.anchor),p=4;
  if(host&&spot(inView(a.anchor))!==placed)requestAnimationFrame(align);
  return {hexes:[],figures:[],others:[],rects:r?.width&&r.height?[{x:r.left-p,y:r.top-p,w:r.width+2*p,h:r.height+2*p},...(a.anchor?Focus.seals(a.anchor,pane(a.anchor)):[])]:[]};
 });
 const last=a.n===a.rows.length-1;
 const hasTry=action==='evolution'||action==='crew'||action==='general'||action==='inspect'||action==='quiz'||action==='preview';
 const card=action==='card'&&el;
 const label=card?'Open card':last?(a.button||'Done'):'Next';
 host.innerHTML='<div class="fg-head"><strong></strong><button type="button" data-fg-close aria-label="Dismiss tip">×</button></div><p></p><div class="fg-show"></div><div class="fg-actions"></div>';
 host.querySelector('strong').textContent=a.title;
 host.querySelector('p').textContent=message;
 host.querySelector('[data-fg-close]').onclick=()=>finish(true);
 const footer=host.querySelector('.fg-actions'),demo=host.querySelector('.fg-show');
 // A short Next sits beside its sentence, as in battle. Choices and longer
 // labels take their own line so the sentence keeps its width.
 host.toggleAttribute('data-wide',hasTry||label.length>8);
 const button=(text,fn,where=footer)=>{
  const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;where.append(b);return b;
 };
 const next=()=>{if(a!==active)return;if(last)finish();else{a.n++;paint();}};
 if(a.type==='tip'){footer.remove();align();return;}
 if(a.n>0&&!hasTry&&a.type!=='faction'){button('Back',()=>{a.n--;paint()}).dataset.back='';host.classList.add('has-back');}else host.classList.remove('has-back');
 if(!hasTry){
  if(card)button('Open card',()=>{finish();if(el.isConnected)el.click()});
  else button(label,next);
 }
 if(action==='crew'||action==='evolution'){
  let swapped=false;
  const sample=()=>{
   const id=action==='crew'?(swapped?'ram':'volt'):'zip';
   const personal=E.CH[id].signatureCardIds;
   demo.innerHTML='<figure>'+crewPortrait(id,true)+'</figure><div class="fg-sample"></div>';
   demo.querySelector('div').textContent=action==='crew'
    ?word(E.CH[id].name)+(personal.length?' adds '+personal.map(key=>E.CA[key].name).join(' and '):' · no personal card in this practice deck')
    :kiroChoices[Number(swapped)].join(' · ');
   align();
  };
  const swapLabel=()=>action==='crew'?(swapped?'Swap in Volt':'Swap in Ram'):'Try '+kiroChoices[Number(!swapped)][0];
  sample();
  button(swapLabel(),e=>{
   swapped=!swapped;sample();e.currentTarget.textContent=swapLabel();
   if(!footer.querySelector('[data-tried]'))button('Next',next).dataset.tried='yes';
   align();
  });
 }
 if(action==='inspect'||action==='general'){
  const {leader,target}=a.demo;
  demo.innerHTML='<figure>'+crewPortrait(leader.characterId,true)+'</figure><span class="fg-flow">›</span><figure>'+crewPortrait(target.characterId,true)+'</figure><span class="fg-effect"></span>';
  const d=E.CH[leader.characterId],u=E.CH[target.characterId],line=demo.querySelector('.fg-effect');
  line.textContent=u.name+' · '+(target.chill?'1 Chill':target.basicMoveTurn?'Move spent':target.health+' HP');
  if(action==='inspect'){
   const inspect=button('Inspect '+d.name,()=>{
    host.querySelector('p').textContent=d.ability.name+' · '+d.ability.energy+' energy · Range '+d.ability.range+'. '+d.ability.text;
    inspect.remove();button('Try it',next);align();
   });
  }else{
   const use=button(d.ability.name,()=>{
    const after=commandDemo(a.demo);
    use.remove();line.textContent=after.status;demo.classList.add('fg-resolved');
    host.querySelector('p').textContent=factions[a.id][0];
    button('Next',next);align();
   });
  }
 }
 if(action==='preview'){
  const [label,initial,result]=samples[a.id];
  demo.textContent=initial;
  const run=button(label,()=>{
   demo.textContent=result;
   run.remove();
   button('Next',next);align();
  });
 }
 if(action==='quiz'){
  const [correct,wrong,why]=quiz(a.id);
  const respond=right=>{
   host.querySelector('p').textContent=right?'That works. '+why:'Try again. '+why;
   if(right){footer.replaceChildren();button('Done',next);}
   align();
  };
  for(const choice of (a.id==='aliens'||a.id==='squirrels'?[wrong,correct]:[correct,wrong]))button(choice,()=>respond(choice===correct));
 }
 align();
}
function quiz(id){
 return E.C.familyVersion===1?familyQuestions[id]:questions[id];
}
const familyQuestions={
 robots:['A copy','A barrier','Spark prints a copy. Crossbar spends it for the stronger shield.','What can Spark give Crossbar to turn 1 shield into 2?'],
 aliens:['A Spore','A shield','Oracle adds a Spore. Tick removes it and gains 1 shield.','What should Oracle put on Tick’s target?'],
 squirrels:['An Acorn','A tunnel','Oak stores an Acorn. Hazel spends it to heal 1 more.','What can Oak supply to strengthen Hazel’s heal?'],
 frost:['Beside it','Two hexes away','Flurry adds 1 Chill to neighboring enemies. At 3 Chill, crew freeze.','Sleet gave an enemy 2 Chill. Where should Flurry land to freeze it?']
}
const questions={
 robots:['Reconnect','Reload','A weapon needs a powered path.','Your turret went dark after a link broke. What restores it?'],
 aliens:['Cleanse','Heal','Cleanse removes Spores. Healing alone restores health.','How do you remove Spores from an ally?'],
 squirrels:['Beside target','Beside Scout','Team strike checks for an ally next to the enemy.','Where should Scout’s ally stand for Team strike?'],
 frost:['Health hit','Shield hit','Health damage breaks Frozen. Absorbed damage does not.','Which hit will release a Frozen enemy?']
};
// These are private, disposable matches. The guide never borrows an active
// battle, collection item, opponent hand, or deck draft.
export function demoMatch(id){
 const crews={robots:['patch','volt','ram','zip'],aliens:['oracle','tick','gulper','lichen'],
  squirrels:['pip','burrow','scout','oak'],frost:['sleet','flurry','icicle','cairn']};
 const deck=f=>E.C.familyVersion===1?{faction:f,characters:crews[f]}:E.C.assaultPresets.find(d=>d.id==='assault_'+f+'_easy');
 const s=E.createMatch({objective:'assault',mode:'lesson',deploymentMode:'paid',south:deck(id),north:deck('robots'),seed:41});
 const leader=E.general(s,'S');
 const target=s.units[id==='robots'?'S:patch':id==='squirrels'?'S:pip':'N:zip'];
 Object.assign(target,{position:{q:0,r:2},health:E.CH[target.characterId].maxHealth,deployments:1});
 if(id==='frost')target.chill=1;
 if(id==='squirrels')target.basicMoveTurn=s.globalTurn;
 return {s,leader,target};
}
export function commandDemo({s,leader,target}){
 const next=E.apply(s,{type:'general',actorId:leader.id,targetId:target.id});
 E.invariants(next);
 const u=next.units[target.id];
 return {next,status:[u.shield&&'+'+u.shield+' shield',u.power&&'+'+u.power+' Power',u.spores&&u.spores+' Spores',u.frozen&&'Frozen',u.extraMoveReadiedTurn&&'Move ready'].filter(Boolean).join(' · ')};
}
const samples={
 campaign:['Try a second win','Preview · 1 of 2 trail rivals defeated','2 of 2 · Deck unlocked. Mastery is optional.'],
 cards:['Preview level 2','Preview · Kiro at level 1 · 2 copies','Level 2 · 4 health. Kiro reaches 5 health at level 7.'],
 ranked:['Preview a loss','Preview · 505 trophies · Floor 500','500 trophies · The arena floor stops the loss at 5.'],
 research:['Preview a win','Preview · Kiro pinned · 1 of 3 points','3 of 3 · Kiro copies awarded automatically.'],
 chests:['Preview copies','Preview · Kiro owned · 1 copy','6 new copies + 1 saved = 7 copies. Ready to upgrade.'],
 results:['Preview first clear','Example · Qualifying Campaign victory','A first clear can earn a chest and general XP. Review the match in the journal.']
};
function guide(id,automatic=false){
 if(automatic&&id==='friends'&&first('#online-resume'))return;
 const base={id,title:titles[id],automatic,route:detect(),n:0};
 if(Object.hasOwn(factions,id)){
  const demo=demoMatch(id),d=E.CH[demo.leader.characterId];
  const groups=notes(E.C,id);
  const sel=groups.length?'.gallery[data-gallery="'+id+'"] .gallery-sign':'.realm-header[data-realm="'+id+'"]';
  const tips=groups.length?[...groups.map(g=>g.name+' · '+g.tip),slots,
   ...notes(E.C,'neutral').map(g=>'Neutral '+g.name+' · '+g.tip)]:factions[id].slice(1).map(t=>t.replace(
    'Start beside a Trail Cache for a longer Move, up to three hexes.',
    'Bramblefolk crew starting beside a ready Trail Cache may move one extra hex. Select Move to see your range.'));
  show({...base,demo,type:'faction',rows:[
   [sel,'Hold a unit during battle to inspect it. Try a preview of '+d.name+' here.','inspect'],
   [sel,'Test the command on '+(demo.target.team==='S'?'your ally':'the enemy')+'. No resources are spent.','general'],
   ...tips.map(t=>[sel,t]),[sel,quiz(id)[3],'quiz']
  ]});
 }else{
  const rows=screens[id].map(r=>[...r]);
  if(id==='account'&&first('.account-progression')){
   rows[0]=['.account-progression','Your trophies, unlocked factions and wins are here. Use Sync now to refresh your progress.'];
   rows[1]=['.account-recovery',$('#recovery-generate')?
    'Keep your recovery key private. You can set or replace it under Recovery key.':
    'Use your Google account to manage sign-in and recovery.'];
  }
  if(!automatic&&samples[id]&&base.route!==id)rows.unshift([null,'Practice with sample progress. Your account stays unchanged.','preview']);
  show({...base,type:'page',rows});
 }
}
export function replay(id){
 if(!Object.hasOwn(titles,id))return false;
 if(id==='heist1'||id==='heist2')begin(id);
 else{
  close();
  api.openScreen?.(id);
  guide(id);
 }
 return true;
}


// A single heist lesson can visit more than one verified puzzle position.
// Keep direct visits to the six standalone puzzles independent.
function begin(id,part=id){
 const index=part==='relay'?4:id==='heist1'?0:3;
 show({id,type:'heist',title:titles[id],n:0,rows:heist[part].map(t=>[null,t]),button:'Play',
  done:()=>{play={id,index};api.startLesson(index)}});
}
export function lessonStarted(i){
 close();
 if(play?.index!==i||play?.won)play=null;
}
export function lessonWon(i){
 if(play?.index!==i)return false;
 if(play.won)return true;
 play.won=true;
 const {id}=play;
 if(i===0){begin(id,'relay');return true}
 api.mark(slug(id));
 show({id,type:'heist',title:i===4?'Core banked':'Pad cleared',n:0,
  rows:heist[i===4?'bank':'win'].map(t=>[null,t]),button:i===4?'Intercept and Win':'Return home',
  done:()=>{if(i===4)begin('heist2');else{play=null;api.finishLesson?.()}}});
 return true;
}
function offer(){
 if(!allowed()||seen('heist:offer')||seen('heist:1')||seen('skip:heist:1'))return;
 api.mark('heist:offer');
 show({id:'heist1',type:'heist',title:'Core Heist',n:0,rows:[[null,'Try two short missions to capture a core and stop a rival. Dismiss to keep setting up your match.']],
  button:'Try both',done:()=>begin('heist1')});
}
export function cardTipKeys(c,assault){
 const e=c.effect,keys=[];
 if(e.mayCrossAllies)keys.push('cross');
 if(e.maxTargets>1)keys.push('multiple');
 if(e.handler==='snatch'&&assault)return ['move'];
 keys.push(handlerTips[e.handler]);
 for(const o of e.ops||[]){
  if(o.ifSpored||o.ifChilled||o.ifFrozen||o.perSpore||o.flank)keys.push('conditional');
  keys.push(operationTips[o.type]||o.type);
 }
 return [...new Set(keys.filter(k=>tips[k]))];
}
// Reuse the existing once-per-rule tip and dismissal for a concrete card example.
export function cardTipText(card,key){
 if(card.id==='cmd_guard'&&key==='shield')return tips.formation;
 if(card.id==='cmd_shove'&&key==='push')return tips.shove;
 if(card.id==='fac_reboot'&&key==='ready')return tips.recalibrate;
 return tips[key];
}
function tip(key,selector,heading='Field note',message=tips[key]){
 if(!message||!key||seen('tip:'+key)||active||first('#modal-root .modal')||!allowed())return false;
 if(!first(selector)||first('#coach:not([hidden])'))return false;
 show({id:key,type:'tip',title:heading,n:0,rows:[[selector,word(message)]]});
 if(!active)return true; // Stop this pass. Leave the note unseen until there is room.
 api.mark('tip:'+key);
 active.timer=setTimeout(close,6500);
 return true;
}
const byId=(id,prefix='unit-')=>'[id="'+CSS.escape(prefix+id)+'"]';
const eventNames={
 fieldTriggered:'field',chillDecay:'timer',shieldBroken:'shield',shieldRemoved:'steal',menderHeal:'heal',
 jam:'mark',passiveOrderSet:'evolution',passiveOrderSpent:'evolution',slowedStep:'timer'
};
function matchNotes(s,team){
 const p=s.players[team],assault=E.isAssault(s);
 if(s.completedPlayerTurns>=(assault?58:42)&&tip(assault?'cap':'heistCap','#end-turn'))return;
 for(const b of Object.values(s.buildings||{})){
  if(b.team!==team||!b.position||!E.buildingActive(s,b))continue;
  if(['turret','cannon'].includes(b.kind)&&!E.powered(s,b)&&tip('disconnected',byId(b.id,'building-')))return;
 }
 const order=first('#hand [data-card][aria-pressed="true"]');
 if(order&&p.hand.includes(order.dataset.card)){
  const c=E.CA[s.cardInstances[order.dataset.card]?.definitionId];
  if(c)for(const key of cardTipKeys(c,assault))if(tip(key,'#hand [data-card][aria-pressed="true"]',c.name,cardTipText(c,key)))return;
 }
 for(const id of p.hand){
  const card=E.CA[s.cardInstances[id]?.definitionId];
  if(card?.kind!=='signature')continue;
  const owner=s.units[team+':'+card.actor];
  if(owner&&!owner.position&&tip(owner.deployments>=2?'permanent':'missing','#hand [data-card="'+CSS.escape(id)+'"]',E.CH[card.actor].name+' only'))return;
 }
 for(const e of s.events||[]){
  const key=e.type==='ko'&&e.permanent?'eliminated':eventNames[e.type]||e.type;
  const target=e.unitId||e.targetId||e.actorId||e.buildingId;
  const focus=target&&first(byId(target))?byId(target):target&&first(byId(target,'building-'))?byId(target,'building-'):'#end-turn';
  if(key==='damage'&&s.events.some(v=>['freeze','chill','ko','pierce','shatter','spore'].includes(v.type)))continue;
  if(Object.hasOwn(tips,key)&&tip(key,focus))return;
 }
 const selected=first('#tokens .unit.selected,#tokens .unit[aria-pressed="true"]');
 const u=s.units[selected?.id?.slice(5)];
 if(u){
  const c=E.CH[u.characterId];
  if(c?.passive&&tip('passive-'+c.passive.type,byId(u.id),c.passive.name,passiveText(c)))return;
 }
 if(first('.battle-evo-sheet')||first('#battle-orders'))tip('evolution','#battle-orders');
}
let pendingNote;
export function observeMatch(s,{disabled,team}){
 clearTimeout(pendingNote);
 const available=!disabled&&s?.phase==='actions'&&team===s.activeTeam&&s.players[team]&&s.mode!=='local'&&allowed();
 if(lastMatch!==s||!available){if(active?.type==='tip')close();lastMatch=s;}
 if(!available||active||s.boardTest||s.events?.some(e=>e.type.startsWith('ultimate')))return;
 pendingNote=setTimeout(()=>{if(s===lastMatch&&!active&&!$('#ult-aim,#ufx-air,.ufx-still,#match-turn-note')&&!first('#modal-root .modal'))matchNotes(s,team)},700);
}
export function install(options){
 controller?.abort();modalWatch?.disconnect();close();lastScreen='';
 api=options;controller=new AbortController();
 const {signal}=controller;
 const root=$('#modal-root')||$('#app');
 modalWatch=new MutationObserver(watch);
 modalWatch.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-selected','data-gallery','open','aria-expanded']});
 window.addEventListener('resize',align,{signal});
 document.addEventListener('scroll',align,{capture:true,passive:true,signal});
 document.addEventListener('keydown',event=>{
  if(active&&event.key==='Escape'){event.stopImmediatePropagation();event.preventDefault();finish(true);}
 },{capture:true,signal});
 document.addEventListener('click',event=>{
  if(host?.contains(event.target))return;
  if(event.target.closest('[data-lesson],#training-puzzles'))play=null;
  if(event.target.closest('.art-settings summary,#home-more')&&active?.id==='home'){api.mark('skip:screen:home');close()}
  if(active&&!active.automatic&&active.type!=='tip'&&!play?.won&&!event.target.closest('.ferry-bell'))close();
  if(active?.type==='tip')close();
  if(active?.type==='page'&&active.rows[active.n][2]==='card'&&event.target.closest('.dc-card,.dl-order'))finish();
  if(event.target.closest('[data-objective="heist"]'))queueMicrotask(offer);
 },{capture:true,signal});
 document.addEventListener('change',event=>{
  if(event.target.matches('#objective-select,#online-objective')&&event.target.value==='heist')queueMicrotask(offer);
 },{capture:true,signal});
 watch();
}
if(typeof document!=='undefined'&&isCampaign()){
 Promise.all([import('./training-save.js'),import('./account.js')]).then(([store,{Account}])=>{
  // Campaign is its own document. Attach the current account here too so
  // completing its walkthrough is included in the next signed-in sync.
  store.attach(new Account());
  install(store);
 });
}
