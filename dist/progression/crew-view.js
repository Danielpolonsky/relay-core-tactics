// Crew showroom cabinet: presentation only. All ownership, costs and decisions come
// from the actual collection controller and immutable authored catalog.
import {robot} from '../art.js';
import {builderNote} from '../ferry/field.js';
import {ferrySheet,insignia,levelFrameHint,inspectionHarbor,evolutionPrint} from '../ferry/insignia.js';
import {RARITY_META} from '../rarity.js';
import {evolutionArtHTML,evolutionArtKinds} from './evolution-art.js';
import {renderResearchPanel,dismissResearchReceipt} from './research-view.js';
import {upgradeGold} from './economy.js';
const AS='progression/crew-art/',TABS=['upgrade','evolution','research'];
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const cap=s=>s?String(s)[0].toUpperCase()+String(s).slice(1):'';
const img=(k,cls='')=>ferrySheet()?insignia(k):'<img class="cp-art '+cls+'" src="'+AS+k+'.webp" alt="" aria-hidden="true" draggable="false">';
// Reference ink is individual letterforms, not a captured profile or preset values.
// All numbers still come from viewItem/snapshot; unknown glyphs use the matching body face.
const INK = {"stat-3":[2,2,10,11],"level-word":[32,2,38,16],"level-5":[74,2,9,15],"copies-word":[87,2,40,11],"copies-6":[131,2,8,12],"slash":[143,2,7,12],"passive-prefix":[154,2,141,14],"passive-1":[299,2,7,11],"passive-suffix":[310,2,39,12],"lv-word":[353,2,17,14],"digit-5":[374,2,12,17],"digit-6":[390,2,11,17],"shield-word":[405,2,44,14],"digit-1":[453,2,9,16],"digit-2":[466,2,12,17],"digit-3":[482,2,7,12],"digit-8":[493,2,10,13],"digit-4":[2,23,8,10],"prompt-prefix":[14,23,152,11],"colon":[170,23,4,8],"stamps-word":[245,23,45,14],"reward-word":[294,23,54,13],"wisp-copies":[352,23,81,16],"win-word":[2,43,82,13]};
const ink=(key,text,height)=>{const a=INK[key];if(!a)return '<span class="cp-ink-fallback">'+esc(text)+'</span>';const [x,y,w,h]=a,hh=height||h,ww=w*hh/h;return '<span class="cp-ink" style="--ink-w:'+ww.toFixed(3)+';--ink-h:'+hh.toFixed(3)+';--ink-bw:'+(512/w*100).toFixed(4)+'%;--ink-bh:'+(256/h*100).toFixed(4)+'%;--ink-x:'+(x/(512-w)*100).toFixed(4)+'%;--ink-y:'+(y/(256-h)*100).toFixed(4)+'%">'+esc(text)+'</span>';};
const gap=(w=3)=>'<span class="cp-ink-gap" style="--ink-w:'+w+'"> </span>';
function numerals(value,height,style=''){
 return [...String(value)].map(d=>ink(d==='/'?'slash':style==='stat'&&d==='3'?'stat-3':style==='level'&&d==='5'?'level-5':style==='copy'&&d==='6'?'copies-6':'digit-'+d,d,height)).join('');
}
const levelInk=(value,short=false)=>ink(short?'lv-word':'level-word',short?'Lv':'Level',short?14:16)+gap(short?4:4)+numerals(value,short?16:15,short?'':'level');
function passiveInk(c,v){const actual=crewPassiveText(c,v),m=/^After a basic Move, gain (\d+) shield\.$/.exec(actual);return m?ink('passive-prefix','After a basic Move, gain',14)+gap(3.5)+numerals(m[1],11.5)+gap(3.5)+ink('passive-suffix','shield.',12):esc(actual);}
const disabled=x=>x?' disabled':'';
const bar=(value,max)=>`<span class="cp-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${Math.max(1,max||1)}" aria-valuenow="${Math.max(0,Math.min(value,max||1))}"><i style="--fill:${Math.min(100,Math.max(0,100*value/Math.max(1,max||1)))}%"></i></span>`;
const button=(name,act,off,extra='')=>`<button type="button" class="cp-button" data-cp-action="${act}"${name==='Upgrade'?' data-cp-art="upgrade"':name==='Choose'?' data-cp-art="choose"':name==='Pin Wisp'?' data-cp-art="pin-wisp"':''}${disabled(off)} ${extra}>${esc(name)}</button>`;
export function crewPassiveText(c,v){
 const t=c.passive?.short||c.passive?.text||'';
 const val=k=>v.currentStats?.find(s=>s.path==='passive.'+k)?.value??1;
 // Only changing the actual magnitude field. Trigger distances/readiness words are unchanged.
 switch(c.passive?.type){
  case 'runnerShield':return 'After a basic Move, gain '+val('shield')+' shield.';
  case 'shieldStart':return 'At your turn start, gain '+val('shield')+' shield.';
  case 'mender':return 'At your turn start, heal the most wounded adjacent crew ally by '+val('heal')+'.';
  case 'frostMender':return 'When your cards Thaw crew, heal that crew by '+val('heal')+'.';
  case 'shieldShare':return t.replace(/1 shield\b/,val('sharedShield')+' shield');
  case 'counterfire':return t.replace(/hit back for 1\b/,'hit back for '+val('counterDamage'));
  case 'armor':return t.replace(/by 1\b/,'by '+val('reduction'));
  case 'infectious':case 'contagion':return t.replace(/1 Spore\b/,val('spores')+' '+(val('spores')===1?'Spore':'Spores'));
  case 'frostTouch':return t.replace(/1 Chill\b/,val('chill')+' Chill');
  case 'icebreaker':case 'flankStrike':case 'demolition':return t.replace(/\+1 damage\b/,'+'+val('bonusDamage')+' damage');
  case 'poweredArmor':case 'colonyArmor':case 'safePassage':case 'thawShield':return t.replace(/1 shield\b/,val('shield')+' shield');
  case 'runningShot':return t.replace(/1 shield\b/,val('pierce')+' shield');
  default:return t;
 }
}
function readStat(c,v,key){return v.currentStats?.find(s=>s.path===key)?.value??c[key]??0;}
function rarity(v){const m=RARITY_META[v.rarity]||RARITY_META.common;return `<span class="cp-rarity" data-crew-tier="${m.id}" style="--tier:${m.color};--seal:${m.light}"><i aria-hidden="true"></i>${esc(m.label)}</span>`;}
function stats(c,v){return rarity(v)+[['heart','Health','maxHealth'],['move','Movement','moveSpeed'],['attack','Basic attack','basicAttack'],['range','Attack range','jabRange']].map(([k,label,path])=>`<span class="cp-stat" aria-label="${label}: ${readStat(c,v,path)}">${img(k)}<b class="cp-ink-line" aria-label="${readStat(c,v,path)}">${numerals(readStat(c,v,path),11,'stat')}</b></span>`).join('');}
function generalRule(c,v){
 const b=c.ability;if(!b)return '';
 const x=i=>v.currentStats?.find(s=>s.path==='ability.ops.'+i+'.amount')?.value??b.ops?.[i]?.amount;
 if(c.id==='mechanarch')return 'Give the target '+x(0)+' shield and +'+x(1)+' damage on its next hit this turn. Once per turn.';
 if(c.id==='matriarch')return 'Add '+x(0)+' Spores. Once per turn.';
 if(c.id==='kingbriar')return 'Ready the target’s spent basic Move. Give the target '+x(1)+' shield. Once per turn.';
 if(c.id==='wintermere')return 'Add '+x(0)+' Chill. Once per turn.';
 return b.text;
}
function generalHeader(c,v,api,busy){
 const thresholds=api.catalog.rules.generalXPThresholds,prev=thresholds[v.level-1]??0,next=thresholds[v.level]??prev,max=v.status==='max';
 const earned=v.xp??0,need=max?0:next-earned,track=api.campaign()?.tracks?.find(t=>t.faction===c.faction),owned=v.level>0&&track?.owned!==false;
 return `<section class="cp-summary cp-general-summary" aria-label="${esc(c.name)} General details">
 <div class="cp-statline">${stats(c,v)}</div><div class="cp-general-xp"><span class="cp-levelchip">${img('star')}<b>${owned?'Level '+v.level:'Locked'}</b></span><div class="cp-general-meter"><b>${!owned?'Not unlocked':max?'Mastered':esc(earned-prev)+' / '+esc(next-prev)+' XP'}</b>${bar(max?1:Math.max(0,earned-prev),max?1:next-prev||1)}<small>${!owned?'Unlock in Campaign':max?'Maximum level':need+' XP to Lv '+(v.level+1)}</small></div></div>
 <button type="button" class="cp-passive" data-cp-action="passive-details" aria-label="Read ${esc(c.ability?.name)} royal ability" ${disabled(busy)}>${img('star')}<div class="cp-passive-copy"><strong>${esc(c.ability?.name)}</strong><div class="cp-passive-meta"><small>Royal order · ${c.ability?.energy} energy</small></div><p>${esc(generalRule(c,v))}</p></div></button>
 ${track&&!track.owned?'<p class="cp-note">Unlock this faction in Campaign to train its General.</p>':''}</section>`;
}
function generalTraining(c,row,v,api){
 if(v.level<=0||api.campaign()?.tracks?.find(t=>t.faction===c.faction)?.owned===false)return '<section class="cp-general-training"><h3>General training</h3><p>Win its Campaign rivals to unlock this General and earn individual General XP. You can still inspect its evolution choices.</p><div class="cp-action-line">'+button('Campaign','campaign',false)+'</div></section>';
 const m=v.milestones.find(x=>!x.selectedId),levels=v.level>=v.maxLevel?'Mastered':'Level '+v.level;
 return `<section class="cp-general-training"><h3>General training</h3><p>Earn General XP in qualifying battles. Levels increase automatically.</p>${levelFrameHint(v.level)}<div class="cp-general-level">${img('star')}<b>${levels}</b><span>${v.xp} total XP</span></div>${v.growth.map(g=>`<div class="cp-general-stat">${img(growthIcon(g))}<span>${esc(g.label)}</span><b>${g.current}</b>${g.next!=null&&g.next!==g.current?img('exact-arrow')+'<b>'+g.next+'</b>':''}</div>`).join('')}${m?`<p class="cp-note">${v.level>=m.level?'Evolution available':'Next evolution at Lv '+m.level} · Choose in Evolution.</p>`:'<p class="cp-note">All evolution milestones selected.</p>'}</section>`;
}
function header(c,v,api,busy){
 const owned=v.status!=='locked',found=!owned&&v.discoveryRequired?'Unlock: '+v.discoveryCopies+' / '+v.discoveryRequired+' copies':'',copies=v.copiesRequired==null?(owned?'Max level':found||'Not owned'):'Copies: '+v.copiesOwned+'/'+v.copiesRequired;
 return `<section class="cp-summary" aria-label="${esc(c.name)} crew details">
 <div class="cp-statline">${stats(c,v)}</div>
 <div class="cp-levelrow"><span class="cp-levelchip">${img('star')}<b class="cp-ink-line" aria-label="${owned?'Level '+v.level:'Locked'}">${owned?levelInk(v.level):'Locked'}</b></span><div class="cp-balance">${img('copies')}<div><b class="cp-ink-line" aria-label="${esc(copies)}">${v.copiesRequired==null?esc(copies):ink('copies-word','Copies:',11.5)+gap(3)+numerals(v.copiesOwned,12,'copy')+numerals('/',12)+numerals(v.copiesRequired,12,'copy')}</b>${bar(v.status==='max'?1:found?v.discoveryCopies:v.copiesOwned,v.status==='max'?1:found?v.discoveryRequired:v.copiesRequired||1)}</div></div></div>
 <button type="button" class="cp-passive" data-cp-action="passive-details" aria-label="Read ${esc(c.passive?.name||c.role)} details and associated crew spells"${disabled(busy)}>${img('passive')}<div class="cp-passive-copy"><strong>${esc(c.passive?.name||c.role)}</strong><div class="cp-passive-meta"><small>Always active</small></div><p class="cp-body-ink">${passiveInk(c,v)}</p></div></button>
 ${owned?builderNote(api.content.buildings?.find(b=>b.builderId===c.id)):''}
 </section>`;
}
function tabs(tab,busy,general=false){if(general)return `<div class="cp-tabs cp-general-tabs" role="tablist" aria-label="General progression">${['upgrade','evolution'].map(k=>`<button type="button" class="cp-tab" role="tab" data-cp-tab="${k}" aria-selected="${k===tab}" aria-controls="crew-panel-${k}" ${disabled(busy)}>${k==='upgrade'?'Training':'Evolution'}</button>`).join('')}</div>`;return `<div class="cp-tabs" role="tablist" aria-label="Crew progression" data-current="${tab}">${TABS.map(k=>`<button class="cp-tab" role="tab" type="button" data-cp-tab="${k}" aria-selected="${k===tab}" aria-controls="crew-panel-${k}" tabindex="${k===tab?0:-1}"${disabled(busy)}><span class="cp-sr">${cap(k)}</span></button>`).join('')}</div>`;}
function nextCrewBenefit(row,v){
 // As on spell cards, prefer the evolution if both benefits arrive together.
 const milestone=v.milestones.find(m=>m.level>v.level&&!m.selectedId);
 let stat=Infinity;
 for(const g of row.grows){
  const index=g.values.findIndex((value,i)=>i>=v.level&&value!==g.values[v.level-1]);
  if(index>=0)stat=Math.min(stat,index+1);
 }
 if(milestone&&milestone.level<=stat)return 'Next evolution at Lv '+milestone.level+'.';
 return Number.isFinite(stat)?'Next stat increase at Lv '+stat+'.':'';
}
function growthIcon(g){if(g.path==='maxHealth')return 'heart';if(g.path.includes('shield')||g.path.includes('reduction'))return 'exact-shield';if(g.path==='basicAttack'||g.path.includes('Damage'))return 'attack';return 'star';}
function growthLabel(g){return g.path==='passive.shield'?'Shield':g.label||g.path;}
export function upgradeState(v){
 const cost=v.copiesRequired,missing=Math.max(0,(cost||0)-v.copiesOwned),wild=missing>0&&v.wildcardsAvailable>=missing?missing:0;
 const gold=v.goldRequired??0,goldShort=Math.max(0,gold-(v.goldOwned??0));
 const ready=cost!==null&&cost!==undefined&&v.level>0&&!v.requirements?.length&&(missing===0||wild===missing)&&!goldShort;
 return {cost,missing,wild,gold,goldShort,ready};
}
const plural=(n,one,many)=>n+' '+(n===1?one:many);
export function upgradeLabel(v){
 const u=upgradeState(v),copies=u.missing>0&&!u.wild;
 if(u.cost==null)return 'Unavailable';
 if(v.requirements?.length)return 'Linked level needed';
 if(copies&&u.goldShort)return 'Need copies and Gold';
 if(copies)return 'Need '+plural(u.missing,'more copy','more copies');
 if(u.goldShort)return 'Need '+u.goldShort+' more Gold';
 return 'Upgrade'+(u.wild?' · '+plural(u.wild,'wildcard','wildcards'):'')+' · '+u.gold+' Gold';
}
// What it takes to reach the first evolution choice. Null once it is reached.
export function evolutionPath(v,api){
 const m=v.milestones?.[0],costs=api.catalog.rules?.costs?.[v.rarity];
 if(!m||!costs||v.copiesRequired==null||v.level<1||v.level>=m.level)return null;
 let copies=0,gold=0;for(let L=v.level;L<m.level;L++){copies+=costs[L-1];gold+=upgradeGold(L);}
 return {level:m.level,steps:m.level-v.level,copies,gold};
}
const wildcardFactions={robots:'Circuit',aliens:'Bloom',squirrels:'Bramblefolk',frost:'Rimebound'};
function costRows(v){
 const u=upgradeState(v),own=Math.min(v.copiesOwned,u.cost);
 const wild=u.wild?`<p class="cp-note">Use ${u.wild} ${esc(wildcardFactions[v.wildcardFaction]||'faction')} wildcard ${u.wild===1?'copy':'copies'} with ${own} owned ${own===1?'copy':'copies'}.</p>`:'';
 const line=(icon,label,value,short,state)=>`<div class="cp-cost" data-short="${short}">${img(icon)}<span>${label}</span><b>${value}</b><em>${state}</em></div>`;
 return `<div class="cp-costs" role="group" aria-label="Cost of level ${v.level+1}">${
  line('copies','Copies',v.copiesOwned+' / '+u.cost,u.missing>0&&!u.wild,u.wild?'+'+u.wild+' from wildcards':u.missing?u.missing+' short':'Ready')}${
  line('gold','Gold',(v.goldOwned??0)+' / '+u.gold,u.goldShort>0,u.goldShort?u.goldShort+' short':'Ready')}${wild}</div>`;
}
const linkRow=(attrs,title,detail,busy,cls='')=>`<button type="button" class="cp-linked${cls}" ${attrs}${disabled(busy)}><b>${title}</b><small>${detail}</small></button>`;
function linkedActions(c,api,busy,locked){
 return (c.signatureCardIds||[]).map(id=>{
  const d=api.content.cards?.find(x=>x.id===id);if(!d)return '';
  const level=locked?0:api.view(id)?.level||0;
  return linkRow(`data-cp-card="${esc(id)}"`,`${esc(d.name)}${level?' · Lv '+level:''}`,locked?'Action card. Unlocks with '+esc(c.name)+', then levels on its own.':'Action card. Levels on its own, not with '+esc(c.name)+'.',busy);
 }).join('');
}
function evolutionLine(v,api,busy){
 const path=evolutionPath(v,api);
 return path?linkRow('data-cp-open="evolution"',`First evolution at Lv ${path.level}`,`${plural(path.steps,'upgrade','upgrades')} away: ${plural(path.copies,'copy','copies')} and ${path.gold} Gold in total. The choice itself is free.`,busy):'';
}
function upgradePanel(c,row,v,api,busy){
 const u=upgradeState(v),owned=v.level>0,atMax=v.status==='max',title=atMax?'Max Level':owned?'Level '+v.level:'Unlock '+c.name;
 const changes=(v.growth||[]).filter(g=>g.next!=null&&g.current!==g.next);
 const lv=owned&&!atMax?`<div class="cp-level-preview"><b class="cp-ink-line" aria-label="Lv ${v.level}">${levelInk(v.level,true)}</b>${img('exact-arrow')}<b class="cp-ink-line" aria-label="Lv ${v.level+1}">${levelInk(v.level+1,true)}</b>${v.copiesRequired!=null?'<span class="cp-costs-both">costs both</span>':''}</div>`:`<div class="cp-level-preview"><b>${esc(title)}</b></div>`;
 const values=owned?(atMax?(v.growth||[]).map(g=>`<div class="cp-growrow">${img(growthIcon(g))}<span${String(growthLabel(g)).length>14?' data-long-label':''}>${growthLabel(g)==='Shield'?ink('shield-word','Shield',14):esc(growthLabel(g))}</span><b class="cp-ink-line">${numerals(g.current,16)}</b></div>`).join(''):changes.map(g=>{
  return `<div class="cp-growrow">${img(growthIcon(g))}<span${String(growthLabel(g)).length>14?' data-long-label':''}>${growthLabel(g)==='Shield'?ink('shield-word','Shield',14):esc(growthLabel(g))}</span><b class="cp-ink-line">${numerals(g.current,16)}</b>${img('exact-arrow')}<b class="cp-ink-line">${numerals(g.next,16)}</b></div>`;
 }).join('')):`<div class="cp-unlock"><p class="cp-note"><b>First, unlock.</b> Find ${v.discoveryRequired} ${esc(c.name)} copies in chests. You have ${v.discoveryCopies}. No Gold needed.</p><p class="cp-note"><b>Then, level up.</b> Each level costs more copies plus Gold.</p></div>`;
 const campaign=api.campaign()?.tracks?.find(t=>t.faction===c.faction);
 const gate=v.requirements?.length?`<p class="cp-note">${v.requirements.map(g=>esc(api.catalog.byId[g.id]?.name||g.id)+' Lv '+g.level).join(' · ')} needed.</p>`:'';
 const costs=v.copiesRequired!=null?costRows(v):'';
 const available=owned&&v.milestones.some(m=>!m.selectedId&&m.ready);
 const cue=available?linkRow('data-cp-open="evolution"','Evolution available now.','Choose one free. It uses no copies or Gold.',busy,' cp-evo-ready'):'';
 const ownMsg=owned&&campaign&&!campaign.owned?`<p class="cp-note">Faction starter deck is still locked in Campaign.</p>`:'';
 return `<div class="cp-upgrade">${lv}<div class="cp-growlist">${cue}${costs}${values||(atMax?'':'<p class="cp-note" data-user-text>No stat change. '+esc(nextCrewBenefit(row,v))+'</p>')}${linkedActions(c,api,busy,!owned)}${evolutionLine(v,api,busy)}${levelFrameHint(v.level)}</div>${gate||ownMsg}
 <div class="cp-action-line">${owned?button(atMax?'Max Level':upgradeLabel(v),'upgrade',busy||!u.ready):button('Find copies','campaign',busy)}</div></div>`;
}
const artSig=new Set('build_acorn_cache build_arc_turret build_charge_generator build_mycel_root build_phase_gate build_relay_pylon build_spore_organ build_tunnel_entrance cmd_bolt cmd_cleanse cmd_dash cmd_guard cmd_jam cmd_mark cmd_repair cmd_shove cmd_strike cmd_swap fac_barrage fac_bloom fac_cache fac_discharge fac_exchange fac_forage fac_grid fac_miasma fac_overcharge fac_picnic fac_pincer fac_rail fac_rally fac_reboot fac_rime_flashfreeze fac_rime_frostbite fac_rime_icebolt fac_rime_shatter fac_rime_shelter fac_rime_slide fac_rime_snowdrift fac_rime_whiteout fac_rupture fac_seed fac_tendrils fac_vent sig_architect_siege sig_backstep sig_bastion_battery sig_bastion_siege sig_brace sig_bramble_stampede sig_bramble_wall sig_brood_chorus sig_brood_pool sig_burrow_trap sig_burrow_tunnel sig_consume_signal sig_drift_froststep sig_drift_skate sig_eclipse_dark sig_eclipse_nova sig_flint_bomb sig_flint_slingshot sig_flurry_pounce sig_flurry_snowball sig_glaze_compress sig_glaze_polish sig_grafter_husk sig_grapple sig_hail_hailstone sig_hail_storm sig_hazel_feast sig_hazel_harvest sig_hoarfang_fang sig_hoarfang_howl sig_icicle_cut sig_icicle_pierce sig_intercept sig_kingnut_crown sig_kingnut_decree sig_leech_drain sig_leech_harvest sig_link_line sig_lunge sig_maple_pantry sig_maple_trade sig_maw_bite sig_maw_tug sig_meltwick_glow sig_meltwick_trail sig_molt_adapt sig_molt_shed sig_mycel_grow sig_mycel_web sig_nexus_awakening sig_nexus_fold sig_nib_cache sig_nib_volley sig_oak_ram sig_oak_shelter sig_oracle_doom sig_oracle_vision sig_patch_up sig_permafrost_avalanche sig_permafrost_fist sig_pip_pocket sig_pip_scamper sig_primer sig_prism_ray sig_prism_shell sig_pulse sig_reel_in sig_relay_gate sig_relay_orders sig_repulsor sig_ricochet sig_rimeguard_shell sig_rimeguard_shelter sig_scatterburst sig_scout_ambush sig_scout_signal sig_siphon sig_sleet_feather sig_sleet_read sig_slipstream sig_snatch sig_snowcap_blanket sig_snowcap_cocoa sig_tag sig_thorn_barb sig_thorn_snare sig_tuck_ransom sig_tuck_rob sig_vesper_bloom sig_vesper_seed sig_volt_arc sig_volt_capacitor sig_waykeeper_decoy sig_whiteout_deepfreeze sig_whiteout_veil sig_willow_rally sig_willow_trail sig_wisp_rift sig_wisp_veil tricks war'.split(' '));
const paintedSig=new Set('sig_brace sig_burrow_tunnel sig_drift_skate sig_eclipse_nova sig_flurry_pounce sig_grapple sig_maple_trade sig_oracle_vision sig_patch_up sig_rimeguard_shell sig_slipstream sig_snowcap_cocoa sig_thorn_snare sig_tuck_rob sig_willow_trail sig_wisp_rift'.split(' '));
function illustration(c,e,i,peer){
 if(ferrySheet())return evolutionPrint(e,evolutionArtKinds(e),i);
 if(e.id==='wisp.1.a'||e.id==='wisp.1.b')return `<img src="${AS+(e.id.endsWith('.a')?'exact-rift-shadow':'exact-veil-walk')}.webp" alt="" aria-hidden="true">`;
 return evolutionArtHTML(e,c.faction,i,peer);
}
function brief(e){
 if(e.id==='wisp.1.a')return 'Move granting shield marks return hex.'
 if(e.id==='wisp.1.b')return 'Move: may cleanse instead of shield.'
 if(e.id==='patch.1.a')return 'Cast Patch Up from the ally Mender healed.'
 if(e.id==='patch.1.b')return 'Mender gives its first patient 1 shield each turn.'
 const t=String(e.summary||'')
 return t.match(/^.{10,96}?[.!?](?=\s|$)/)?.[0]||t
}
function gateLinks(e,busy){return (e.linkedRequirements||[]).map(g=>`<button type="button" class="cp-branch-gate ${g.met?'met':'unmet'}" data-cp-card="${esc(g.id)}" aria-label="View ${esc(g.itemName)}: need level ${g.level}, current level ${g.currentLevel}"${disabled(busy)}><i aria-hidden="true"></i>${esc(g.itemName)} Lv ${g.level}${g.met?'':'<span aria-label="not met"> · '+g.currentLevel+'</span>'}</button>`).join('');}
function evoPanel(c,v,selectedMilestone,selected,busy,expanded=false,flow=false){
 let m=v.milestones.find(m=>m.id===selectedMilestone)||v.milestones[0];
 if(!m)return '<p class="cp-note">No evolution milestones available.</p>';
 const e=m.choices.find(e=>e.id===selected);
 const choose=e?.ready&&selected!==m.selectedId;
 const msg=v.level<m.level?'Unlocks at Lv '+m.level:e?.disabled?'Not implemented yet':e?.requirements?.length?'Linked level required':m.selectedId&&m.selectedId===selected?'Equipped':m.selectedId?'Change evolution':'Choose';
 if(expanded&&e)return `<section class="cp-evolution cp-rule-open"><div class="cp-expanded" role="region" aria-label="${esc(e.name)} full ability text"><b>${esc(e.name)}</b><p>${esc(e.summary)}</p>${button('Back to choices','close-details',busy)}</div></section>`;
 return `<section class="cp-evolution">
  <nav class="cp-milestones" aria-label="Evolution milestones">${v.milestones.map(x=>`<button type="button" data-cp-milestone="${esc(x.id)}" class="${x.id===m.id?'active':''}" aria-pressed="${x.id===m.id}" aria-label="Level ${x.level} milestone${v.level<x.level?', locked':''}"${disabled(busy)}><span class="cp-ink-line">${ink('lv-word','Lv',12)}${gap(4)}${numerals(x.level,13)}</span></button>`).join('')}</nav>
  ${m.needsReselection?'<p class="cp-note" role="status">Your level is saved. Choose a new family evolution.</p>':''}<p class="cp-evo-prompt cp-ink-line" aria-label="Choose an evolution at Lv ${m.level}:">${ink('prompt-prefix','Choose an evolution at Lv',11)}${gap(3)}${numerals(m.level,11)}${ink('colon',':',8)}</p>
  <div class="cp-branches" aria-label="Evolution choices">${m.choices.map((ch,i)=>`<article class="cp-branch ${ch.id===selected?'selected':''} ${ch.active?'equipped':''}">
    <button type="button" data-cp-choice="${esc(ch.id)}" aria-pressed="${ch.id===selected}" aria-label="${esc(ch.name)}, ${esc(ch.summary)}"${disabled(busy)}>
      <span class="cp-branch-art">${illustration(c,ch,i,m.choices[0])}</span><b>${esc(ch.id==='wisp.1.a'?'Rift Shadow':ch.id==='wisp.1.b'?'Veil Walk':ch.name)}</b>
    </button>${gateLinks(ch,busy)}
    <button type="button" class="cp-branch-text" data-cp-detail="${esc(ch.id)}" aria-label="Read full ${esc(ch.name)} description" title="${esc(ch.summary)}">${esc(brief(ch))}<span class="cp-detail-label">Read full rule</span></button>
    ${ch.active?'<small class="cp-evo-state">Equipped</small>':ch.disabled?'<small class="cp-evo-state">Unavailable</small>':''}
  </article>`).join('')}</div>
  ${v.level<=0||v.level<m.level?`<p class="cp-note cp-evo-cost" data-user-text>${v.level>0?'Upgrade '+esc(c.name)+' to Lv '+m.level+' first. ':'Unlock '+esc(c.name)+' first. '}Choosing costs no copies or Gold.</p>`:choose?`<p class="cp-note cp-evo-cost" data-user-text>${m.selectedId?'Switching is free.':'Free to choose. You can switch later.'}</p>`:''}
  <div class="cp-evoactions">${button(choose?(m.selectedId?'Switch':'Choose'):msg,'evolve',busy||!choose)}</div>
 </section>`;
}
// The header already explains the live rule and its current level. The detail
// panel adds a decision the player can make without repeating those numbers.
const tactics={
 mender:'End your turn beside the ally you want to heal. A more wounded neighbor takes priority.',
 shieldShare:'Stand beside a vulnerable ally before you play a shield card. Watch for neighbors with less shield.',
 counterfire:'Stay close enough to return fire, and keep enough health to survive the first hit.',
 runnerShield:'Move before trading hits. Even a short basic Move can protect you.',
 followThrough:'Check the hex behind your target before a finishing blow. Advancing may expose you to another attacker.',
 shieldStart:'Hold a contested hex through the rival’s turn to gain protection before your next attack.',
 armor:'Take the hardest hit first. A small hit can use up your protection for the turn.',
 infectious:'Use your first attack to infect the enemy you plan to focus on this turn.',
 lifesteal:'Aim for an unshielded enemy. Damage absorbed by a shield cannot heal you.',
 contagion:'Attack an infected enemy in the middle of a group to reach more neighbors.',
 flankStrike:'Move an ally beside the enemy before attacking it. The ally can keep its own attack.',
 demolition:'Prioritize buildings with your basic attack. Save other attackers for enemy crew.',
 poweredArmor:'Check that your Circuit will stay powered through the rival’s turn before you commit to a fight.',
 builderDiscount:'Spend the discount on a costly building. A one-energy card cannot get cheaper.',
 colonyArmor:'Protect the living building beside you so it stays active until your next turn.',
 runningShot:'Plan a longer Move before firing at a shielded target. Leave enough energy for an Attack.',
 safePassage:'Take a tunnel into a contested area so you arrive with protection.',
 frostTouch:'Hit a healthy enemy first, then follow up with a crew member that benefits from Chill.',
 icebreaker:'Have an ally apply Chill before you attack. Strike before the target can Thaw.',
 frostMender:'When several allies need to Thaw, prioritize one that has also lost health.',
 thawShield:'Thaw before moving into danger so the shield is ready for the next hit.',
 mechanarch:'Choose a nearby ally that can still attack this turn. Use the order before its hit.',
 matriarch:'Seed an enemy near other targets so a spreading attack can reach the group.',
 kingbriar:'Move an ally first, then give it another Move. Keep enough energy for the second step.',
 wintermere:'Chill an enemy within reach of your attackers, then strike before it can Thaw.'
};
function abilityDetails(c,api,busy){
 const tip=tactics[c.passive?.type||c.id]
 const spells=(c.signatureCardIds||[]).map(id=>{
  const d=api.content.cards.find(x=>x.id===id)
  return d?`<button class="cp-signature" type="button" data-cp-card="${esc(id)}">View ${esc(d.name)}</button>`:''
 }).join('')
 return `<div class="cp-expanded" role="region" aria-label="Crew ability details"><b>How to play ${esc(c.name)}</b>
  ${tip?`<p>${esc(tip)}</p>`:''}${spells}${button('Close','close-passive',busy)}</div>`
}
export function renderCrewProgression(api,{crewId,tab='upgrade',selectedMilestone,selected,busy=false,expanded=false,passiveOpen=false,notice=''}={}){
 const c=[...(api.content.characters||[]),...(api.content.generals||[])].find(c=>c.id===crewId),r=api.catalog.byId[crewId];
 if(!c||!['crew','general'].includes(r?.kind))throw Error('Progression crew or General only');
 const general=r.kind==='general',v=api.view(crewId),p=api.snapshot();if(!TABS.includes(tab)||general&&tab==='research')tab='upgrade';
 const flow=ferrySheet()||general||expanded||passiveOpen||c.active===true||c.id!=='wisp'||typeof matchMedia==='function'&&matchMedia('(max-height:650px)').matches;
 return `<div class="cp-content" data-crew-view="${esc(c.id)}" data-tab="${tab}" data-layout="${flow?'flow':'exact'}" data-kind="${general?'general':'crew'}">
  ${general?generalHeader(c,v,api,busy):header(c,v,api,busy)}${tabs(tab,busy,general)}
  <div class="cp-panel" id="crew-panel-${tab}" role="tabpanel" aria-label="${cap(tab)}">
  ${tab==='upgrade'?(general?generalTraining(c,r,v,api):upgradePanel(c,r,v,api,busy)):tab==='evolution'?evoPanel(c,v,selectedMilestone,selected,busy,expanded,flow):renderResearchPanel(c,v,p,api,busy)}
  ${passiveOpen?abilityDetails(c,api,busy):''}</div>${notice?`<div class="cp-notice" role="status">${esc(notice)}</div>`:''}
 </div>`;
}
export function mountCrew(host,api,{crewId,onBack,onCard,onChanged,initialTab='overview',initialMilestone}={}){
 if(!host||!api.catalog?.byId[crewId]||!['crew','general'].includes(api.catalog.byId[crewId].kind))return;
 host.classList.add('crew-progression-host');
 const catalog=api.catalog.byId[crewId],get=()=>api.view(crewId);let tab=TABS.includes(initialTab)?initialTab:'upgrade',m=get().milestones.find(x=>x.id===initialMilestone)||get().milestones.find(x=>!x.selectedId)||get().milestones[0],
 milestone=m?.id,selected=m?.selectedId||m?.choices.find(x=>x.ready)?.id||null,expanded=false,passiveOpen=false,busy=false,notice='',disposed=false;
 if(ferrySheet()){
  const stage=host.closest('.gallery')?.querySelector('.gallery-stage');
  if(stage){
   stage.dataset.fdLand=catalog?.access??catalog?.faction??'neutral';
   if(!stage.querySelector('.fd-harbor'))stage.insertAdjacentHTML('afterbegin',inspectionHarbor());
  }
 }
 const render=(focusSel=null)=>{
 if(disposed||!host.isConnected)return;
 const old=host.querySelector('.cp-panel-scroll'),scroll=old?.scrollTop||0;
 host.innerHTML=renderCrewProgression(api,{crewId,tab,selectedMilestone:milestone,selected,busy,expanded,passiveOpen,notice});
 const content=host.querySelector('.cp-content'),panel=content.querySelector('.cp-panel');
  // The entire preview button opens the rule. Keep glossary links inside
  // the expanded copy so tapping a word cannot steal that first action.
  if(ferrySheet())content.querySelectorAll('.cp-passive,.cp-branch button').forEach(b=>b.setAttribute('data-user-text',''));
 if(content.dataset.layout==='flow'){
  // The actual panel scrolls between its fixed tabs and painted footer. Move
  // only the existing real action node, preserving event bubbling to host.
  const action=panel.querySelector('.cp-evoactions,.cp-action-line,.rp-receipt-actions');
  const body=document.createElement('div');body.className='cp-panel-scroll';body.tabIndex=0;body.setAttribute('aria-label',cap(tab)+' details');
  if(action)action.remove();while(panel.firstChild)body.append(panel.firstChild);panel.append(body);
  if(action){const footer=document.createElement('div');footer.className='cp-panel-footer';footer.append(action);panel.append(footer);}
  const status=content.querySelector('.cp-notice');if(status&&panel.querySelector('.cp-panel-footer'))panel.querySelector('.cp-panel-footer').append(status);
  body.scrollTop=expanded||passiveOpen||focusSel?.includes('cp-tab')?0:scroll;const syncOverflow=()=>{if(body.isConnected)panel.dataset.more=String(body.scrollHeight>body.clientHeight+2&&body.scrollTop+body.clientHeight<body.scrollHeight-2)};body.addEventListener('scroll',syncOverflow,{passive:true});requestAnimationFrame(syncOverflow);
 }
   if(focusSel){
    const target=host.querySelector(focusSel);target?.focus({preventScroll:true});
    if(ferrySheet())target?.scrollIntoView({block:target.dataset.cpTab?'start':'nearest'});
   }
 };
 const run=async(fn,focusSelector)=>{
  if(busy)return;
  busy=true;notice='';render();
  try{
   await fn();await api.refresh();
   notice=tab==='upgrade'?'Upgraded.':tab==='evolution'?'Evolution updated.':'Research updated.';
   if(!disposed&&tab==='upgrade'){
    // The parent renders the card above the upgrade panel.
    try{onChanged?.(crewId);}catch{}
   }
  }catch(err){notice=String(err?.message||'Could not save. Try again.');}
  finally{
   // The busy render removed the activating button. Leave new focus elsewhere alone.
   const doc=host.ownerDocument,restore=focusSelector&&doc.activeElement===doc.body;
   busy=false;render();
   if(!disposed&&host.isConnected){
    const status=host.querySelector('.cp-notice');
    if(restore&&doc.activeElement===doc.body){
     const retry=host.querySelector(focusSelector);
     if(!retry&&status)status.tabIndex=-1;
     (retry||status)?.focus({preventScroll:true});
    }
    if(ferrySheet())status?.scrollIntoView({block:'nearest'});
   }
  }
 };
 const listener=e=>{const b=e.target.closest('button');if(!b||!host.contains(b)||b.disabled||busy)return;
 // Keep app's gallery navigation keyboard from treating this as a unit arrow.
 if(b.dataset.cpOpen==='evolution'){
  const ms=get().milestones,target=ms.find(x=>!x.selectedId&&x.ready)||ms[0];
  milestone=target?.id;selected=target?.choices.find(x=>x.ready)?.id||null;
 }
 if(b.dataset.cpTab||b.dataset.cpOpen){tab=b.dataset.cpTab||b.dataset.cpOpen;notice='';expanded=false;passiveOpen=false;render('[data-cp-tab="'+tab+'"]');return;}
 if(b.dataset.cpMilestone){const chosen=get().milestones.find(x=>x.id===b.dataset.cpMilestone);if(!chosen)return;milestone=chosen.id;selected=chosen.selectedId||chosen.choices.find(x=>x.ready)?.id||null;expanded=false;notice='';render('[data-cp-milestone="'+milestone+'"]');return;}
 if(b.dataset.cpChoice){selected=b.dataset.cpChoice;expanded=false;notice='';render('[data-cp-choice="'+selected+'"]');return;}
 if(b.dataset.cpDetail){selected=b.dataset.cpDetail;expanded=true;render('[data-cp-action="close-details"]');return;}
 if(b.dataset.cpCard){onCard?.(b.dataset.cpCard,{crewId,initialTab:tab,initialMilestone:milestone});return;}
 const v=get(),a=b.dataset.cpAction;
 if(a==='passive-details'||a==='close-passive'){passiveOpen=a==='passive-details';render(passiveOpen?'[data-cp-action="close-passive"]':'[data-cp-action="passive-details"]');return;}
 if(a==='details'||a==='close-details'){expanded=a==='details';render(expanded?'[data-cp-action="close-details"]':'[data-cp-detail="'+selected+'"]');return;}
 if(a==='campaign'){api.toCampaign();return;}
 const submit=fn=>{
  const keyboard=e.detail===0&&host.ownerDocument.activeElement===b;
  const grant=b.dataset.grant?'[data-grant="'+CSS.escape(b.dataset.grant)+'"]':'';
  run(fn,keyboard?'[data-cp-action="'+a+'"]'+grant+':enabled':null);
 };
 if(a==='upgrade'&&v.itemKind!=='general'){const u=upgradeState(v);if(u.ready)submit(()=>api.upgrade(crewId,u.wild));return;}
 if(a==='evolve'){if(v.evolutions.find(x=>x.id===selected)?.ready)submit(()=>api.evolve(crewId,selected));return;}
 if(a==='research-continue'){dismissResearchReceipt(api,api.content.characters.find(c=>c.id===crewId));render('[data-cp-action=track]');return;}
 if(a==='track'){submit(()=>api.track(api.snapshot().tracked===crewId?null:crewId));return;}
 if(a==='claim'&&b.dataset.grant){const g=api.snapshot().pending?.[b.dataset.grant];if(g?.choices.some(c=>c.id===crewId))submit(()=>api.claim(b.dataset.grant,crewId));}
 };
 const keys=e=>{if(!e.target.closest('.cp-content')||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  // Gallery's parent has its own arrow-key navigation; inside tab/branch controls use local nav instead.
  e.stopPropagation();const group=e.target.closest('[role=tablist],.cp-milestones,.cp-branches');if(!group)return;
  const items=[...group.querySelectorAll('button:not(:disabled)')],i=items.indexOf(e.target);if(i<0)return;e.preventDefault();items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowLeft'?-1:1)+items.length)%items.length]?.click();
 };
 const compact=typeof matchMedia==='function'?matchMedia('(max-height:650px)'):null;const resize=()=>render();compact?.addEventListener?.('change',resize);host.addEventListener('click',listener);host.addEventListener('keydown',keys);render();
 return ()=>{disposed=true;compact?.removeEventListener?.('change',resize);host.removeEventListener('click',listener);host.removeEventListener('keydown',keys);};
}
