import {installBugReport} from './ferry/bug-report.js';
import * as Ice from './family/ice.js';
import {createUltimateUI} from './ultimate-ui.js';
import {createAudio} from './ferry/audio.js';
import {collectionFace,collectionPortrait,setCollectionLevels,collectionHeader,statGlyph} from './ferry/collection.js';
import {inspectionHarbor,insignia} from './ferry/insignia.js';
import {mark as harborMark,wireMore} from './ferry/harbor.js';
import {resultScene} from './ferry/results.js';
import {chestPicture} from './ferry/progression.js';
import {wireLanternHome} from './ferry/lantern-home.js';
import * as Field from './ferry/field.js';
import {savedPennants,deckCaseSlot} from './ferry/deck-house.js';
import {accountPage,accountLabel,fitAccountName} from './ferry/account.js';
import * as River from './ferry/river.js';
import * as Spells from './ferry/spells/index.js';
import * as Combat from './ferry/combat.js';
import * as Living from './ferry/crew/live.js';
import {crewCard,crewFace,orderCard,practiceTarget,painting} from './ferry/cards.js';
import {paintHUD,castCardBack,renderConstruction} from './ferry/hud.js';
import {ropePauseHTML,wireRopePause,warmRopePause} from './pause-rope.js';
import {themeDialog,dock,learnLanding,factionLanding} from './ferry/world.js';
import {guardedBotWorker,emergencyBotOrder,hasDecisionDeadline} from './progression/bot-worker-guard.js';
import {announceTurn,clearTurnNote,warmTurnArt} from './turn-announcement.js';
import {playEntry,entryActive,cancelEntry,newRoomEntry} from './battle-entry.js';
import {opponent as arenaOpponent} from './arena.js';
import {rememberMatch} from './match-history.js';
import {openMatchHistory} from './match-history-ui.js';
import {checkSavedBattle,encodeReplay,downloadFile} from './portable-replay.js';
import {localSaveId} from './local-save-id.js';
import * as Family from './ferry/family-picker.js';
import {menuPaintsReady,menuPaintURL,paintLanding,sharper} from './menu-paints.js';
import {createBoardTest} from './board-test.js';
import * as Action from './action-motion.js';
import {dragOrders} from './drag-orders.js';
import {carried} from './hand-motion.js';
import {waveCardIds} from './painted-wave.js';
import {paintedFactionLanding,paintedLearnLanding,wirePaintedSecondary} from './secondary/painted-secondary.js';
import {renderDecksCatalog,bindDecksCatalog,collectionPresentation,collectionStateLabel,mysteryCardURL} from './deck-catalog.js';
import {paintedPopup} from './painted-popup.js';
import {regalDetailAsset,renderRegalDetail,warmRegalDetail} from './regal-detail.js';
import * as Pond from './lily-pond.js';
import './scenery.js';
import * as Crew from './crew-motion.js';
import * as Paint from './battle-art.js';
import * as E from './engine.js';
import * as BE from './progression/battle-ui.js';
import * as FamilyHUD from './family/hud.js';
import {robot as fallbackPortrait,icon,icons,inkIcons,inkIcon,crewPortraitArt} from './art.js';

// Share the board's silhouettes in crew details, turn summaries, match entry,
// the workshop and drag previews. These portraits face the reader.
function robot(id,team='S',size=64){
 const portrait=Field.crewPortrait(id);
 return portrait?portrait.replace('<svg ',`<svg data-ferry-portrait="${id}" width="${size}" height="${size}" `):fallbackPortrait(id,team,size);
}
function buildingArt(id,team,size){return Field.buildingArt(id,team,size);}
import {cardIllustration,hasCardArt,quietOrderIllustration,quietOrderPalette} from './card-art.js';
import {getRarityMeta} from './rarity.js';
import {makeLesson,lessonCommand,lessonComplete} from './lessons.js';
import {chooseAction,DIFFICULTIES,difficultyProfile} from './bot.js';
import {attachPracticeBot,botAlias,botMatchOptions} from './bot-opponents.js';
import {botRosterEntryHTML,openBotOpponents,savePracticeResult} from './bot-opponent-ui.js';
import {tacticResult} from './practice-tactics.js';
import {openDaily,openRivalEditor,tacticMenu} from './practice-tactics-ui.js';
import * as Training from './training.js';
import * as School from './training-save.js';
import {firstTip} from './first-tips.js';
import {notes,slots} from './guides-data.js';
import * as Guides from './guides.js';
import {createKeywords,displayBuilding,installKeywordHelp} from './keywords.js';
import {Lantern,battles} from './training-view.js';
import * as Opening from './onboarding.js';
import {Tutor} from './ferry/tutor.js';
import {createArena} from './arena-ui.js';
import {friendChoices,friendDeckKey,refreshMessage} from './family/online-rules.js';
import {FriendRoom} from './online.js';
import {RankedRoom} from './ranked-online.js';
import {mountChestUI} from './chest-ui.js';
import {presentResearchCompletion,validResearchCompletion} from './progression/research-view.js';
import {applyArenaHomeTheme,applyArenaAmbientTheme,mountArenaRoute,preloadArenaUI} from './progression/arena-route-view.js';
import {Account,sameDeckRecipes} from './account.js';
import * as SB from './storybook.js';
import {createGarden} from './garden.js';
import * as X from './extras.js';
import {firstChallengeFaction,campaignWinNote} from './progression/campaign.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
SB.installSprite();document.documentElement.classList.add('sb');
let modalResizeObserver=null;
// The opening curtain covers the board. An unavailable catalog should
// never leave controls reachable behind it or write an empty guest save.
async function readOpening(response){
 if(!response.ok)throw Error('Game data unavailable');
 return response.json();
}
async function loadOpening(){
 try{
  const [cards,lessons]=await Promise.all([
   fetch('content.json').then(readOpening),
   fetch('lessons.json').then(readOpening)
  ]);
  if(!Array.isArray(cards?.characters)||!cards.characters.length||!Array.isArray(cards.cards)||
    !Array.isArray(cards.maps)||!Array.isArray(lessons?.scenes))throw Error('Incomplete game data');
  return [cards,E.configureClient(cards),lessons];
 }catch(error){
  const curtain=$('#relay-boot'),retry=document.createElement('button');
  retry.type='button';
  retry.textContent='Try again';
  retry.onclick=()=>location.reload();
  curtain.textContent='Relay couldn’t load. Check your connection.';
  curtain.setAttribute('role','alert');
  curtain.append(retry);
  retry.focus();
  console.warn('Opening Relay',error);
  return null;
 }
}
const opening=await loadOpening();
// Stop bootstrap before account, practice or storage initialization.
if(!opening)await new Promise(()=>{});
const [matchContent,content,lessonData]=opening;
// Live bindings follow the engine's synchronous lesson view.
import {C,CH,CA} from './engine.js';
if(!Field.enabled())void warmRopePause();
const SAVE='relay.match.v7',SETTINGS='relay.settings.v1',CUSTOM='relay.crew.v1';
const FIRST_VISIT_TUTORIAL='relay.first-visit-tutorial.v1';
let previousVisit=false,firstVisitChoice=null,firstTutorialReturn=null;
try{previousVisit=localStorage.getItem(SETTINGS)!==null;firstVisitChoice=localStorage.getItem(FIRST_VISIT_TUTORIAL);}catch{}
function rememberFirstVisit(choice){
 firstVisitChoice=choice
 if(account.signedIn)return
 try{localStorage.setItem(FIRST_VISIT_TUTORIAL,choice)}catch{}
}

let textOpen=false,firstBuildHex=null,cycleMode=false,endTurnFocus=false;
let settings={threat:false,coach:0,sound:false,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,contrast:false},custom=null;
try{settings={...settings,...JSON.parse(localStorage.getItem(SETTINGS)||'{}')};}catch{}
// Guest deck choices and other preferences can change in different tabs.
// Merge only the group being saved, without refreshing this tab's deck ownership.
function writeSettings(changes){
 try{
  const raw=localStorage.getItem(SETTINGS);
  let stored;
  try{stored=JSON.parse(raw);}catch{}
  localStorage.setItem(SETTINGS,JSON.stringify({...stored,...changes}));
 }catch{}
}
let savedDecks=[],selectedDecks,guestDecksUnreadable=false,guestDeckBytes;
const GUEST_LIST='relay.decks.v3',GUEST_CHOICE='relay.activeDeck.v1',GUEST_RECOVERY='relay.decks.recovery.v1';
// When an edit changes more than one key, the recipe list is the commit
// point. Until then, a fresh reader can reconstruct the previous selection
// and custom deck even if the device stopped accepting rollback writes.
function readGuestDeckBytes(){
 return Object.fromEntries([GUEST_LIST,GUEST_CHOICE,CUSTOM].map(key=>[key,localStorage.getItem(key)]));
}
function recoverGuestDecks(bytes){
 const marker=localStorage.getItem(GUEST_RECOVERY);
 if(marker===null)return;
 const {list,changes}=JSON.parse(marker);
 if((list!==null&&typeof list!=='string')||!Array.isArray(changes)||!changes.length||changes.length>2||
   changes.some(([key,prior,value])=>![GUEST_CHOICE,CUSTOM].includes(key)||
   (prior!==null&&typeof prior!=='string')||typeof value!=='string'))throw Error('Unreadable deck recovery record.');
 if(bytes[GUEST_LIST]===list){
  for(const [key,prior,value] of changes){
   if(bytes[key]!==value)continue;
   bytes[key]=prior;
   try{
    if(localStorage.getItem(GUEST_RECOVERY)!==marker||localStorage.getItem(key)!==value){guestDecksUnreadable=true;continue;}
    if(prior===null)localStorage.removeItem(key);
    else localStorage.setItem(key,prior);
   }catch{guestDecksUnreadable=true;}
  }
 }
 if(!guestDecksUnreadable&&localStorage.getItem(GUEST_RECOVERY)===marker)localStorage.removeItem(GUEST_RECOVERY);
}
function loadGuestDecks(){
 custom=null;
 guestDeckBytes={};
 guestDecksUnreadable=false;
 try{
  guestDeckBytes=readGuestDeckBytes();
  recoverGuestDecks(guestDeckBytes);
 }catch{guestDecksUnreadable=true;}
 try{
  const previous=JSON.parse(guestDeckBytes[CUSTOM]);
  if(previous){const d=E.completeDeck(previous);E.validateDeck(d);custom=d;}
 }catch{}
 savedDecks=[];
 try{
  const stored=JSON.parse(guestDeckBytes[GUEST_LIST]??'[]');
  savedDecks=validDecks(stored);
  guestDecksUnreadable||=!Array.isArray(stored)||savedDecks.length!==stored.length;
 }catch{guestDecksUnreadable=true;}
 selectedDecks=guestDeckChoices();
 settings.activeDeck=selectedDecks;
}
// Guest preferences predate per-owner storage. Prefer each valid guest
// choice over the shared settings copy left by older signed-in clients.
function guestDeckChoices(){
 let guest;
 try{guest=JSON.parse(guestDeckBytes[GUEST_CHOICE]);}catch{}
 const choices={};
 for(const [mode,size,presets] of [['assault',4,C.assaultPresets],['heist',3,C.presets]]){
  const id=[guest?.[mode],settings.activeDeck?.[mode]].find(id=>typeof id==='string'&&(
   presets.some(d=>d.id===id)||savedDecks.some(d=>d.id===id&&d.characters.length===size)||
   (custom?.characters.length===size&&(custom.id||'custom')===id)));
  if(id)choices[mode]=id;
 }
 return choices;
}
loadGuestDecks();
const faction=id=>id==='neutral'?{id,name:'Neutral',cap:0}:C.factions.find(f=>f.id===id),unitFaction=id=>faction(CH[id]?.faction),factionName=id=>faction(id)?.name||id;
let setupObjective='assault';
const allDecks=()=>{const size=setupObjective==='assault'?4:3,presets=setupObjective==='assault'?C.assaultPresets:C.presets;return [...presets,...savedDecks.filter(d=>d.characters.length===size),...(custom&&custom.characters.length===size&&!savedDecks.some(d=>d.id===custom.id)?[{...custom,id:custom.id||'custom',name:custom.name||'My crew'}]:[])];};
let collectionUI=null,collectionError=null,crewMount=null,spellMount=null,crewResume=null;let rewardsView=null;
const standalonePractice=!!window.RELAY_STANDALONE;
let authAccount=null;
const fixedStatOnly=()=>standalonePractice||!authAccount?.signedIn;
let policyMemo=null,levelOwner=null,levelProfile=null;
function levelInCollection(id){
 if(!collectionUI||fixedStatOnly())return 0;
 if(levelOwner!==collectionUI){
  levelProfile=collectionUI.snapshot();levelOwner=collectionUI;
 }
 return levelProfile.items?.[id]?.level||levelProfile.generals?.[id]?.level||0;
}
// Lessons are fixed at base level, including on accounts with upgraded cards.
setCollectionLevels(id=>tutorial||scene?0:levelInCollection(id));
const collectionPolicy=()=>collectionUI?(policyMemo??=collectionUI.policy()):(fixedStatOnly()?{canPlay:d=>!!d,canBuild:()=>true,canUseFaction:()=>true,filter:d=>d,defaultDeck:()=>null}:null);
const ownedCard=id=>!!collectionPolicy()?.canBuild(id),ownedFaction=id=>!!collectionPolicy()?.canUseFaction(id);
function collectionState(id,view=undefined){
 if(fixedStatOnly())return 'practice';
 const v=view===undefined?collectionUI?.view(id):view;
 return collectionPresentation(v,{canUseFaction:v?collectionPolicy()?.canUseFaction(v.faction):null});
}
const lockChip=s=>s==='locked'?'<span class="gallery-lock-chip gallery-mystery-lock" aria-hidden="true"><svg viewBox="0 0 58 62"><path d="M12 21V14a17 17 0 0 1 34 0v7" fill="none" stroke="#231c10" stroke-width="12"/><path d="M12 21V14a17 17 0 0 1 34 0v7" fill="none" stroke="#ffdb81" stroke-width="6"/><rect x="2" y="21" width="54" height="39" rx="11" fill="#edaa36" stroke="#3c2913" stroke-width="3"/><rect x="6" y="25" width="46" height="31" rx="8" fill="none" stroke="#ffeb9f" stroke-width="2"/><path d="M29 30a6 6 0 0 0-3 11l-2 8h10l-2-8a6 6 0 0 0-3-11z" fill="#452610"/></svg></span>':s==='faction-locked'?'<span class="gallery-lock-chip">Faction locked</span>':'';

const collectionDecks=()=>{const p=collectionPolicy();if(!p)return [];const base=p.filter(allDecks()),starter=pinnedDeck(p,setupObjective)||p.defaultDeck(setupObjective);return starter&&!base.some(d=>d.id===starter.id)?[starter,...base]:base;};
const canEarn=d=>!!collectionUI?.authoritative&&!!d&&!!collectionPolicy()?.canPlay(d)&&[...d.characters,...d.commonCards].every(id=>collectionUI.snapshot().items[id]);
const collectionReady=()=>fixedStatOnly()||!!collectionUI&&(!collectionUI.campaign().needsStarter||collectionDecks().some(canEarn));
function campaignLink(view=''){
 if(!collectionUI?.campaign?.()?.needsStarter&&view!=='rewards'&&blockedPage('campaign-trail'))return
 if(!account.signedIn){if(standalonePractice){toast('Open the hosted game to save Campaign progress.');return}location.href='./campaign/'+(view?'#'+view:'');return;}if(!collectionUI){toast(collectionError||'Collection is not ready. Retry when available.');return;}collectionUI.toCampaign(view);}
function requireCollection({starter=true}={}){if(fixedStatOnly())return true;if(!collectionUI){toast(collectionError||'Collection could not be opened. Reload to retry.');return false;}if(starter&&!collectionReady()){campaignLink();return false;}return true;}
function refreshCollection(){landingPages.clear();policyMemo=null;return collectionUI?.refresh();}
const scopedKey=k=>collectionUI?k+':'+collectionUI.scope:k;
function savedLocal(key,value){if(!collectionUI&&!fixedStatOnly())return false;try{localStorage.setItem(scopedKey(key),JSON.stringify(value));return true;}catch{return false;}}
function validDecks(ds){return (Array.isArray(ds)?ds:[]).flatMap(d=>{try{const x=E.completeDeck(d);E.validateDeck(x);return [x];}catch{return [];}});}
function scopeCollectionLocal(verified){
 if(!collectionUI)return;
 const owner='acct:'+account.name.toLowerCase(),snapshot=account.session;
 if(!account.isCurrent(snapshot)||collectionUI.scope!==owner||verified?.username?.toLowerCase()!==account.name.toLowerCase())
  throw Error('Account changed. Please reload.');
 // A pending full-list edit (including an intentional empty list) was based
 // on the stored revision. Preserve both until a successful conflict-aware save.
 if(snapshot.dirty){
  try{
   const pending=JSON.parse(localStorage.getItem(scopedKey('relay.decks.v3')));
   const decks=validDecks(pending);
   if(!Array.isArray(pending)||pending.length!==decks.length||
      decks.some(d=>typeof d.id!=='string'||!/^[-\w]{1,60}$/.test(d.id))||
      new Set(decks.map(d=>d.id)).size!==decks.length)throw Error('Invalid pending decks.');
   const active=localStorage.getItem(scopedKey('relay.activeDeck.v1'));
   selectedDecks=snapshot.pendingActive??(active?JSON.parse(active):verified.activeDeck||{});
   savedDecks=decks;
   syncState='saving';
  }catch{
   // Keep the original local bytes for recovery. Do not upload a partial list
   // or block access to unrelated account features.
   savedDecks=validDecks(verified.decks);
   selectedDecks=verified.activeDeck||{};
   syncState='blocked';
  }
 }else{
  if(!account.acceptProfile(verified,snapshot))throw Error('Account changed. Please reload.');
  savedDecks=validDecks(verified.decks);
  selectedDecks=verified.activeDeck||{};
  savedLocal('relay.decks.v3',savedDecks);
  savedLocal('relay.activeDeck.v1',selectedDecks);
 }
 bindPractice(scopedKey(SAVE));
 try{
  const priorScope=localStorage.getItem(scopedKey(CUSTOM));custom=priorScope?JSON.parse(priorScope):(collectionUI.scope==='guest'?custom:null);
  if(custom&&!savedDecks.some(x=>x.id===custom.id)&&collectionUI.scope!=='guest')custom=null;
 }catch(e){collectionError='Stored collection data could not be read safely.';}
}
let campaignCabinet=null,campaignRun=null,campaignPending=false,campaignOutcome=null,campaignBefore=null;
// A starter trial exists only for this page visit. It has no collection,
// server room, match settlement, autosave slot or practice record.
let starterTrial=null;
async function beginStarterTrial(id,ranked){
 const back=new URL('./campaign/',location.href);
 if(ranked)back.searchParams.set('play','ranked');
 starterTrial={back};
 try{
  const {starterTrialOptions}=await import('./campaign/starter-codex.js');
  const options=starterTrialOptions(C,id);
  if(!options)throw Error('Unknown starter');
  back.hash='starter:'+id;
  state=E.createMatch({...options,seed:crypto.getRandomValues(new Uint32Array(1))[0]});
  E.invariants(state);
  initial=structuredClone(state);log=[];restored=false;lastUndo=null;
  clearSelection();armingEntry=true;
  try{
   drawTiles();closeModal();
   $('#save-status').textContent='TRIAL · NO REWARDS';
   $('#footer-status').textContent='STARTER TRIAL · PAUSE TO RETURN';
   presentEntry(()=>{scheduleBot();banner('YOUR TURN · STARTER TRIAL');});
  }finally{armingEntry=false;}
 }catch{
  modal('<div class="eyebrow">STARTER TRIAL</div><h2>Trial unavailable</h2><p>Your starter has not been chosen. Go back to try another crew.</p><button class="primary" id="trial-back">Back to starters</button>');
  $('#trial-back').onclick=leaveStarterTrial;
 }
}
function leaveStarterTrial(){
 const back=starterTrial.back;
 // Reuse the selected page when possible, including its scroll position.
 const from=document.referrer&&new URL(document.referrer);
 if(history.length>1&&from&&from.origin===back.origin&&from.pathname===back.pathname&&from.search===back.search)history.back();
 else location.replace(back);
}
function starterTrialMenu(){
 if(state.phase!=='ended'){
  showRopePause({kind:'Starter trial',status:'Practice only',note:'No rewards or rank changes. Leaving ends this trial and returns you to the same crew.',resumeId:'trial-resume',resumeLabel:'Resume trial',menuId:'trial-back',menuLabel:'Back to starters',progressSaved:false,canConcede:false});
  $('#trial-resume').onclick=closeModal;
 }else{
  const outcome=state.winner==='S'?'win':state.winner===null?'draw':'loss';
  modal(resultPicture('S')+'<div class="eyebrow">Starter trial</div><h2 class="reward-title">'+outcomeTitle(outcome)+'</h2>'+
   '<p class="result-reason">'+esc(outcomeReason('S'))+'</p><div class="rs-side">'+healthHTML('S')+
   '<p class="result-note">This was practice. Your starter choice is still open.</p>'+
   '<div class="modal-actions"><button id="trial-back" class="primary">Back to starters</button><button id="trial-again" class="secondary">Try again</button></div></div>',
   resultSheet(outcome));
  $('#trial-again').onclick=()=>location.reload();
 }
 $('#trial-back').onclick=leaveStarterTrial;
}
let state=E.createMatch({objective:'assault'}),initial=structuredClone(state),log=[],selectedCard=null,mode='printed',actorId=null,selectedAction=null,available=[],focused=null,selectedBuilding=null,modalOpen=false,busy=false,ticket=0,botTimer,scene=null,sceneIndex=0,replay=null,restored=false,lastUndo=null;
let onlineEnabled=false,onlineView=null,onlineStatus='connected';
let friendFormat='baseline';
let canonicalRoom=null,canonicalActive=false,canonicalView=null,canonicalBusy=false,presentedReceipt=null,screenRelease=null;
let record=X.emptyRecord();try{record=X.normalizeRecord(JSON.parse(localStorage.getItem(X.RECORD_KEY)||'null'));}catch{}
const friendRoom=new FriendRoom({accountSession:()=>authAccount?.read()?.token??null,changed:receiveRoom,connection:status=>{
 if(canonicalActive)return;
 const previous=onlineStatus;onlineStatus=status;
 if(status==='stale')onlineError(Error(refreshMessage));
 if(!onlineEnabled||!onlineView?.state)return;
 // A room can expire while the menu or the concession prompt is still open.
 if(status==='expired'){
  clearSelection();
 }
 if(previous!==status&&($('#modal-root .rope-pause #online-return')||status==='expired'&&$('#confirm-concede')))onlineMenu();
 render();
}});
function roomLink(){return location.origin+location.pathname+'#room='+onlineView.id;}
function onlineError(error){if(error.requiredCollectionFormat){error=Error(error.message+' Choose the room’s friend-level format, then try again.');}const node=$('#online-error');if(node)node.textContent=error.message;else toast(error.message);}
async function roomAction(button,task){if(button)button.disabled=true;try{await task();}catch(error){if(!onlineView){onlineEnabled=false;friendRoom.stop();}onlineError(error);}finally{if(button?.isConnected)button.disabled=false;}}
const transport=()=>canonicalActive?canonicalRoom:friendRoom;
function friendDecks(format=friendFormat,room={objective:setupObjective,familyVersion:C.familyVersion}){
 const owned=format==='friend-collection';
 const list=owned?[...collectionDecks(),...allDecks()]:allDecks();
 return friendChoices(room,list,owned?canEarn:undefined);
}
function onlineIntro(invite=''){
 if(blockedPage('play-friend'))return
 if(canonicalActive){canonicalRoom?.stop();canonicalActive=false;canonicalView=null;}if(!collectionUI?.authoritative||!collectionDecks().some(canEarn))friendFormat='baseline';
 modal(`${closeButton()}<div class="eyebrow">PRIVATE FRIEND MATCH</div><h2>Play together.</h2><p>Share a code to play. No rewards. Card levels need both players signed in.</p>${friendRoom.saved()?'<button class="secondary" id="online-resume">Reconnect to my room →</button>':''}<div class="setup-grid"><label>YOUR NAME<input id="online-name" maxlength="24" placeholder="Your name" value="${esc(guestName())}"></label><label>GAME MODE<select id="online-objective"><option value="assault" ${setupObjective==='assault'?'selected':''}>General Assault</option><option value="heist" ${setupObjective==='heist'?'selected':''}>Core Heist</option></select></label><label>FRIEND LEVELS<select id="friend-format"><option value="baseline" ${friendFormat==='baseline'?'selected':''}>Equalized · printed stats</option><option value="friend-collection" ${friendFormat==='friend-collection'?'selected':''} ${!collectionUI?.authoritative||!collectionDecks().some(canEarn)?'disabled':''}>Owned levels &amp; evolutions</option></select></label><label>YOUR DECK<select id="online-deck">${friendDecks().map((d,i)=>'<option value="'+i+'" '+(d.id===activeDeck().id?'selected':'')+'>'+esc(d.name)+'</option>').join('')}</select></label><label>ARENA<select id="online-map">${C.maps.map(m=>'<option value="'+m.id+'">'+esc(m.name)+'</option>').join('')}</select></label></div><button class="primary" id="online-create">Create room →</button><div class="online-join"><label>INVITE LINK OR ROOM CODE<input id="online-code" value="${esc(invite)}" placeholder="Paste an invite link or room code"></label><button class="secondary" id="online-join">Join room →</button></div><p id="online-error" role="alert"></p><p class="corner-tip">Return in this browser within 7 days. First turn is random.</p>`);
 wireClose();$('[data-close]').onclick=()=>welcome('battle');$('#online-objective').onchange=()=>{const name=$('#online-name').value,map=$('#online-map').value;setupObjective=$('#online-objective').value;onlineIntro($('#online-code').value);$('#online-name').value=name;$('#online-map').value=map;};$('#friend-format').onchange=()=>{const name=$('#online-name').value,map=$('#online-map').value,code=$('#online-code').value;friendFormat=$('#friend-format').value;onlineIntro(code);$('#online-name').value=name;$('#online-map').value=map;};
 $('#online-create').onclick=e=>roomAction(e.currentTarget,async()=>{onlineEnabled=true;onlineView=null;await friendRoom.create({contentHash:E.CONTENT_HASH,objective:setupObjective,mapId:$('#online-map').value,name:$('#online-name').value,collectionFormat:friendFormat,deck:friendDecks()[Number($('#online-deck').value)]});});
 $('#online-join').onclick=e=>roomAction(e.currentTarget,async()=>{const raw=$('#online-code').value.trim();let code=raw;try{code=new URLSearchParams(new URL(raw).hash.slice(1)).get('room')||raw;}catch{}code=code.replace(/[\s·-]+/g,'').toUpperCase();if(!/^[A-F0-9]{16}$/.test(code))throw new Error('Enter an invite link or 16-character room code.');onlineEnabled=true;onlineView=null;await friendRoom.join(code,$('#online-name').value,friendFormat);});
 if($('#online-resume'))$('#online-resume').onclick=e=>roomAction(e.currentTarget,async()=>{onlineEnabled=true;onlineView=null;friendRoom.session=friendRoom.saved();try{await friendRoom.resume();}catch(error){if(error instanceof TypeError||error?.name==='AbortError')throw Error('Can’t reach the room. Check your connection, then tap Reconnect again.');throw error;}});
 fitRoomKeyboard($('#modal-root .modal'));
}
// On phones, the overlay starts below the report control. The visual
// viewport can also pan while the keyboard is up.
function visibleFormHeight(form,vv){
 const top=form.closest('.overlay')?.getBoundingClientRect().top||0;
 return Math.max(0,Math.round(vv.height-Math.max(0,top-vv.offsetTop)))+'px';
}
// Keep the friend room form inside the space left above an on-screen keyboard.
function fitRoomKeyboard(dialog){
 const vv=window.visualViewport;if(!vv||!dialog)return;
 const fit=()=>{
  if(!dialog.isConnected){vv.removeEventListener('resize',fit);return;}
  const field=document.activeElement,keyed=vv.height<innerHeight-90&&dialog.contains(field)&&field.matches('input,textarea');
  dialog.classList.toggle('room-keyboard',keyed);
  if(keyed){dialog.style.setProperty('--room-visible-height',visibleFormHeight(dialog,vv));field.scrollIntoView({block:'nearest'});}
  else dialog.style.removeProperty('--room-visible-height');
 };
 vv.addEventListener('resize',fit);dialog.addEventListener('focusin',()=>requestAnimationFrame(fit));
}
let lobbyDraft=null;
function onlineLobby(previous){
 const room=onlineView;
 setupObjective=room.objective;
 const decks=friendDecks(room.progression?.kind??'baseline',room);
 const own=room.players[room.you],other=room.players[E.other(room.you)];
 // Polls can replace this sheet between choosing a deck and locking it.
 // Keep only a draft for the same seat and clear it on acknowledgement.
 const locked=friendDeckKey(own.deck);
 if(previous?.id!==room.id||previous.you!==room.you||locked===lobbyDraft)lobbyDraft=null;
 let selected=lobbyDraft?decks.findIndex(d=>friendDeckKey(d)===lobbyDraft):-1;
 if(selected<0)selected=locked?decks.findIndex(d=>friendDeckKey(d)===locked):decks.findIndex(d=>d.id===activeDeck().id);
 const code=room.id.match(/.{4}/g).join('-');
 modal(`<button class="lobby-back secondary" id="online-back" aria-label="Leave the room and go back to the menu">← Menu</button><div class="eyebrow">FRIEND ROOM · ${room.objective==='assault'?'GENERAL ASSAULT':'CORE HEIST'}</div><h2>Your table</h2><div class="room-code-card"><small>ROOM CODE</small><b class="room-code" aria-label="Room code ${code.replaceAll('-','').split('').join(' ')}">${code.split('-').map(group=>'<span>'+group+'</span>').join('<i aria-hidden="true">·</i>')}</b><div class="room-code-actions"><button id="online-copy" class="secondary">Copy invite link</button><button id="online-copy-code" class="secondary">Copy code</button></div><label class="invite-label">INVITE LINK<input type="text" id="online-invite" readonly dir="ltr" spellcheck="false" value="${esc(roomLink())}"></label></div><div class="room-players"><div class="room-player"><small>You</small><strong>${esc(own.name)}</strong><span class="room-ready" id="own-deck-status"></span></div><div class="room-player"><small>Friend</small><strong>${other?esc(other.name):'Waiting for your friend…'}</strong><span class="room-ready ${other?.ready?'ready':''}">${other?(other.ready?'Deck ready ✓':'Choosing a deck…'):'Share your invite link'}</span></div></div><label class="room-deck-label">YOUR DECK<select id="online-lobby-deck">${decks.map((d,i)=>'<option value="'+i+'" '+(i===selected?'selected':'')+'>'+esc(d.name)+'</option>').join('')}</select></label><div class="modal-actions"><button id="online-ready"></button>${room.you==='S'?'<button class="primary" id="online-start" disabled aria-describedby="start-why">Start match →</button>':''}<p class="start-why" id="start-why" role="status"></p><button class="secondary" id="online-home">Back to menu</button></div><p id="online-error" role="alert"></p><p class="corner-tip">${room.progression?.kind==='friend-collection'?'Owned levels and selected evolutions.':'Equalized printed stats.'} Collection rewards and ranked play are unavailable. Private hands. Sent moves cannot be undone.</p>`,'match-sheet standard-sheet friend-room');
 $('#online-copy').onclick=async()=>{try{await navigator.clipboard.writeText(roomLink());$('#online-copy').textContent='Copied ✓';}catch{$('#online-invite').select();toast('Select and copy the invite link.');}};
 $('#online-copy-code').onclick=async()=>{try{await navigator.clipboard.writeText(code);$('#online-copy-code').textContent='Copied ✓';}catch{toast('Room code: '+code);}};$('#online-back').onclick=leaveOnline;
 const picker=$('#online-lobby-deck'),ready=$('#online-ready'),start=$('#online-start'),why=$('#start-why');
 function showSelection(){
  const choice=decks[picker.selectedIndex];
  const confirmed=!!choice&&own.ready&&friendDeckKey(choice)===locked;
  lobbyDraft=confirmed?null:friendDeckKey(choice);
  ready.dataset.ready=confirmed?'1':'0';
  ready.className=confirmed?'secondary':'primary';
  ready.textContent=confirmed?'Deck locked in ✓':'Lock in this deck';
  ready.disabled=!choice;
  const status=$('#own-deck-status');
  status.classList.toggle('ready',confirmed);
  status.textContent=confirmed?'Deck locked in ✓':own.ready?'Locked: '+own.deck.name:'Choose a deck, then lock it in';
  if(start)start.disabled=!confirmed||!other?.ready;
  why.textContent=!confirmed?(own.ready&&!start?'Your friend can still start with your locked deck.':'Lock in your deck.'):
   !other?'Waiting for friend.':!other.ready?'Waiting for friend’s deck.':start?'':'Both decks ready. Your friend starts the match.';
  why.hidden=!why.textContent;
 }
 picker.onchange=showSelection;
 showSelection();
 if(!decks.length)$('#online-error').textContent='No compatible decks available for this room.';
 ready.onclick=()=>roomAction(ready,()=>friendRoom.update('deck',{deck:decks[picker.selectedIndex]}));
 if(start)start.onclick=()=>roomAction(start,()=>friendRoom.update('start'));
 $('#online-home').onclick=leaveOnline;
}
let entryAfterBoot=null;
function receiveRoom(room,fresh=false){
 if(!onlineEnabled)return;const previous=onlineView;onlineView=room;
 if(!room.state){onlineLobby(previous);return;}
 if(previous?.state&&previous.id===room.id&&previous.revision===room.revision&&previous.phase===room.phase&&previous.state.activeTeam===room.state.activeTeam){renderOnline();return;}
 const first=!previous?.state||previous.id!==room.id;ticket++;busy=false;clearTimeout(botTimer);scene=null;replay=null;lastUndo=null;
 const sameTurn=!first&&previous.id===room.id&&previous.state.globalTurn===room.state.globalTurn&&room.you===room.state.activeTeam;
 state=room.state;setupObjective=room.objective;clearSelection(sameTurn?actorId:null);if(battleSheet&&$('#modal-root .battle-evo-sheet'))closeModal();
 // Matchmaking replaces its sheet directly, bypassing closeModal. Its Back
 // destination must not follow the player into a battle inspector.
 if(first){returnHome=false;homeOpener=null;homeReturn=null;modalReturn=null;
  log=[];recap=null;hideRecap();hideCaption();syncBattleAccess(false);$('#modal-root').innerHTML='';drawTiles();}
 if(first||previous.revision!==room.revision){for(const event of state.events){const text=eventText(event);if(text)log.push(text);}}
 render();
 if(newRoomEntry(previous,room)||(fresh===true&&first&&room.phase==='playing'&&room.revision===0)){
  const current=()=>onlineEnabled&&room.id===onlineView?.id&&onlineView.phase==='playing'&&!modalOpen;
  const begin=()=>{
   if(!current()||onlineView.revision!==room.revision)return;
   presentEntry(()=>{
    if(!current())return;
    banner((state.activeTeam===onlineView.you?'YOUR TURN':'RIVAL TURN')+' · OPENING TURN');
    // Give the first turn message its normal reading time after the fly-in.
    if(canonicalActive&&onlineView.aiAdvance)canonicalRoom?.pollLater();
   });
  };
  if($('#relay-boot'))entryAfterBoot=begin;else begin();
 }
 else if(!first&&previous.state.activeTeam!==state.activeTeam&&room.phase==='playing'&&!entryActive())banner(state.activeTeam===room.you?'YOUR TURN':'RIVAL TURN');
 if(room.phase==='ended')cancelEntry();
 if(!first&&previous.revision!==room.revision){
  const history=state.history,step=history?.length===previous.state.history?.length+1&&history.at(-1);
  // A remote seat may get a redacted snapshot without command history.
  const order=step||{type:'remote'},them=previous.state.activeTeam!==room.you;
  const at=animateCommand(order,previous.state,state,null);
  Ult?.played(previous.state,state);
  if(them){
   X.addRecap(recap??=X.newRecap(),order,previous.state,state,previous.state.activeTeam);
   actionCaption(order,previous.state,state);
   if(state.activeTeam===room.you&&room.phase==='playing')showRecap();
  }else{recap=null;hideRecap();hideCaption();}
  if(step?.type==='deploy')deployFx(step);
  effects(state.events,at||0);
 }
 if(room.phase==='ended'&&(first||previous.phase!=='ended'))result();
}
async function sendOnline(command){
 if(!onlineEnabled||onlineStatus==='stale'||onlineStatus==='expired'||transport()?.session?.pending)return;
 if(command.type==='concede'&&transport()?.advancing)toast('Conceding…');
 try{await transport().command(command);}catch(error){if(!(canonicalActive&&canonicalView?.room?.phase==='ended'&&(canonicalView?.rewardPending||canonicalView?.reward)))toast(error.message);}finally{if(onlineEnabled&&state.phase!=='ended')render();}
}
function renderOnline(){
 let bar=$('#online-bar');if(!bar){bar=document.createElement('div');bar.id='online-bar';bar.className='online-bar';$('#faction-status').before(bar);}
 bar.hidden=!onlineEnabled||!onlineView?.state;document.body.classList.toggle('relay-friend-battle',!bar.hidden);if(bar.hidden){document.body.classList.remove('online-trouble');return;}
 const room=onlineView,pending=!!transport()?.session?.pending;
 const rival=room.players[E.other(room.you)],foe=presentPlayerName(rival)+(rival?.isAI?' · AI':''),st={connected:'Connected',sending:'Sending move…',reconnecting:'Reconnecting…',expired:'Room expired',stale:'Refresh to reconnect'}[onlineStatus]||onlineStatus,trouble=onlineStatus==='reconnecting'||onlineStatus==='expired'||onlineStatus==='stale';
 bar.classList.toggle('trouble',trouble);bar.classList.toggle('quiet-connection',!pending&&onlineStatus==='connected');bar.classList.toggle('pending-connection',pending||onlineStatus==='sending');bar.setAttribute('role','status');bar.innerHTML='<span class="ob-who">vs <b data-user-text>'+esc(foe)+'</b></span><span class="ob-side">'+(room.you==='S'?'South':'North')+'</span><span class="ob-state">'+(room.kind==='ranked-ai'&&rival?.isAI?'AI rival'+(st==='Connected'?'':' · '+st):st)+'</span>';bar.setAttribute('aria-atomic','true');bar.title=onlineStatus==='reconnecting'?'Connection lost. Moves can be sent after reconnecting.':onlineStatus==='expired'?'Room closed. Leave from the match menu.':'';document.body.classList.toggle('online-trouble',trouble);
 $('#phase-title').textContent=state.phase==='ended'?'Match over':state.activeTeam===room.you?'Your turn':canonicalActive?'Rival’s turn':'Friend’s turn';renderTurnPill();
 const closed=onlineStatus==='expired';
 $('#save-status').textContent=closed?(canonicalActive?'● SIGN IN AGAIN':'● ROOM CLOSED'):pending?'● SYNCING':onlineStatus==='connected'?'● ONLINE SAVED':'● RECONNECTING';
 $('#south-name').textContent=(room.you==='S'?'YOU · ':'')+room.players.S.name;$('#north-name').textContent=(room.you==='N'?'YOU · ':'')+room.players.N.name;
 $('#undo').hidden=true;
 if(onlineStatus==='stale'){
  $('#save-status').textContent='● REFRESH GAME';
  $('#instruction').textContent=refreshMessage;
  return;
 }
 if(closed){
  $('#phase-title').textContent=canonicalActive?'Session expired':'Room closed';
  $('#turn-who').textContent='Read only';
  $('#instruction').textContent=canonicalActive?'Sign in again to resume this battle.':'Room closed. View the last board or return to the main menu.';
  return;
 }
 if(!hasSelection()&&!modalOpen)$('#instruction').textContent=pending?'Syncing your move.':state.activeTeam!==room.you?(canonicalActive?'Rival is playing. Hold a unit or card for info.':'Friend is playing. Hold a unit or card for info.'):state.deploymentMode==='paid'&&E.units(state).some(u=>u.team===state.activeTeam&&E.canDeploy(state,u))?'Tap glowing crew to deploy. Hearts: lives left.':'Choose unit or card.';
}
function showRopePause(options){modal(ropePauseHTML({...options,prefs:prefsHTML()}),'rope-pause');
 const pause=$('#modal-root .rope-pause');
 // A local pause preserves the exact board underneath. Re-render only if
 // preferences, the battle or the surrounding flow changed while paused.
 if(!tutorial&&!onlineView&&!campaignRun&&humanTurn()&&Field.enabled()){
  pause.savedBoard=state;
  pause.addEventListener('change',()=>{pause.savedBoard=null;},{once:true});
 }
 wireRopePause(pause);bindPrefs();
}
function onlineMenu(){
 if(canonicalActive)return canonicalMenu();
 if(onlineStatus==='expired'){
  showRopePause({kind:'Friend match',roomClosed:true,status:'Last board · read only',
   note:'This room has expired. You can still view the last position on this device.',
   resumeId:'online-home',resumeLabel:'Main menu',menuId:'online-return',menuLabel:'View board',
   canConcede:false,progressSaved:false});
 }else{
  const code=onlineView.id.match(/.{4}/g).join('-'),lost=onlineStatus==='reconnecting';
  const note=lost?'Connection lost. Reconnect in this browser to send moves.':'Moves saved online. Reconnect in this browser.';
  showRopePause({kind:'Friend match',status:lost?'Connection lost':'Room '+code,
   note:note+' Room code: '+code+'.',canConcede:state.phase==='actions'});
 }
 $('#online-return').onclick=closeModal;
 $('#online-home').onclick=leaveOnline;
 if($('#online-concede'))$('#online-concede').onclick=()=>confirmConcede(()=>sendOnline({type:'concede'}));
}
function leaveOnline(){if(canonicalActive)return closeCanonicalView();cancelEntry();document.body.classList.remove('online-trouble');onlineEnabled=false;onlineView=null;friendRoom.stop();scene=null;replay=null;busy=false;clearSelection();if(savedGame)({state,initial,log}=structuredClone(savedGame));else{state=E.createMatch({objective:'assault'});initial=structuredClone(state);log=[];}drawTiles();render();welcome();history.replaceState(null,'',location.pathname+location.search);}
function onlineResult(){
 archiveMatch(state,null,onlineView);
 if(!canonicalActive&&onlineView.id)countBattle(state,'friend:'+onlineView.id);
 if(canonicalActive)return canonicalResult();
 const you=onlineView.you,outcome=outcomeFor(you);
 modal(`${resultPicture(you)}<div class="eyebrow">Friend match</div><h2 class="reward-title">${outcomeTitle(outcome)}</h2>
  <p class="result-reason">${esc(outcomeReason(you))}</p><div class="rs-side">${healthHTML(you)}<p class="result-note">Final position saved in this room.</p>
  <div class="modal-actions">${you==='S'?'<button id="online-rematch" class="secondary">Create rematch room</button>':''}<button id="online-home" class="primary">Back to menu</button><button id="online-view-final" class="secondary">View final board</button></div></div>`,resultSheet(outcome));
 if($('#online-rematch'))$('#online-rematch').onclick=e=>roomAction(e.currentTarget,async()=>{
  const finished=onlineView;
  if(!friendChoices({objective:finished.objective,familyVersion:C.familyVersion},[finished.players.S.deck]).length){
   setupObjective=finished.objective;friendFormat=finished.progression?.kind??'baseline';
   friendRoom.stop();onlineView=null;onlineEnabled=false;onlineIntro();
   onlineError(Error('Choose a current deck for the rematch.'));return;
  }
  await friendRoom.rematch();
 });
 $('#online-view-final').onclick=closeModal;$('#online-home').onclick=leaveOnline;}

function openSignIn(create=false){if(standalonePractice){toast('Accounts are available in the hosted game.');return;}accountMode=create?'create':'signin';welcome('account');if(!matchMedia('(pointer:coarse)').matches)$('#acct-user')?.focus({preventScroll:true});}
// Guest names are local labels. Only Account can establish a signed-in identity.
const guestNameKey='relay.guest-name.v1'
const validUsername=name=>/^[A-Za-z0-9_-]{3,20}$/.test(name)
function guestName(){
 if(account.signedIn)return ''
 try{const name=localStorage.getItem(guestNameKey);if(name&&validUsername(name))return name}catch{}
 return ''
}
function openPlayEntry(){
 if(!account.signedIn)return openSignIn()
 toast(collectionError||'Reconnect to load your collection.')
}
// Only enroll new profiles. Existing profiles, replaying players and old saves
// retain their menus. The school record is the source of truth for wins.
const routePrefix='relay.first-route.v1:'
let enrolled=false,routeReady=false,onGraduation=null
function returnToHarbor(){
 if(onGraduation&&trainingProgress()===2){const go=onGraduation;onGraduation=null;return go()}
 welcome('battle')
}
function routeKey(){return routePrefix+(account.signedIn?account.name.toLowerCase():'guest:')}
function routeStored(){try{return localStorage.getItem(routeKey())==='on'}catch{return false}}
function enrollRoute(){
 enrolled=true
 try{localStorage.setItem(routeKey(),'on')}catch{}
}
function trainingProgress(){
 if(!enrolled||!routeReady||School.graduated())return 2
 return 0
}
const trailNames=['Campaign','Factions','Friend & Custom','Arenas','Ranked']
function trailHint(){
 if(standalonePractice)return ''
 const n=School.battlesPlayed()
 if(n===null||n>=5)return ''
 return n===0?'Finish a regular battle to open Campaign.':trailNames[n]+' · '+n+' of '+(n+1)+' battles completed.'
}
function countBattle(board,id){
 if(!School.finishBattle(board,id))return
 landingPages.clear()
 // Storage may confirm a recovered result after Home has already rendered.
 showRouteLocks($('#modal-root'))
}
function arenaReady(){
 if(!enrolled)return true
 if(!account.signedIn)return X.rank(record).index>=1
 return C.generals.some(g=>levelInCollection(g.id)>=2)
}
// Zero means after First Battle. Later milestones count regular battles.
const milestones={decks:0,customize:0,'change-deck':0,'deck-previous':0,'deck-next':0,
 'home-more':0,'home-chests':0,'home-rewards':0,'home-achievements':0,
 'campaign-trail':1,factions:2,'play-friend':3,'quick-play':3,'home-ai-opponents':3,
 'home-arenas':4,'home-ranked':5}
const aliases={'battle-campaign':'campaign-trail','battle-ranked':'home-ranked',
 'setup-campaign':'campaign-trail','setup-friend':'play-friend'}
function routeLock(dest){
 if(!routeReady||!enrolled)return ''
 dest=aliases[dest]||dest
 if(!Object.hasOwn(milestones,dest))return ''
 if(trainingProgress()<2)return 'Win First Battle to unlock.'
 const n=School.battlesPlayed(),after=milestones[dest]
 if(n!==null){
  if(dest==='play-friend'&&friendRoom.saved())return ''
  if(dest==='home-ranked'&&['queued','matched'].includes(collectionUI?.ranked?.()?.status))return ''
  if(n<after)return 'Finish '+(after-n)+' more regular '+(after-n===1?'battle':'battles')+' to unlock. Wins and losses count.'
  if(!n&&dest==='home-chests'&&!collectionUI?.hasRewards?.())return 'Opens with your first reward.'
 }
 if(dest==='home-arenas'&&!arenaReady())return account.signedIn?'Arenas · Best General level '+Math.max(1,...C.generals.map(g=>levelInCollection(g.id)))+' of 2.':'Arenas · 0 of 1 solo wins. Reach Sprout to unlock.'
 return ''
}
function blockedPage(dest){
 const reason=routeLock(dest)
 if(reason)toast(reason)
 return !!reason
}
function destinationOf(el){
 if(el.hasAttribute('data-open-arena')||el.hasAttribute('data-arena-route-entry'))return 'home-arenas'
 return el.dataset.homeTab||el.id
}
const routeControls='[data-home-tab],[data-open-arena],[data-arena-route-entry],'+Object.keys({...milestones,...aliases}).map(k=>'#'+k).join(',')
function showRouteLocks(root){
 if(!routeReady||!enrolled||!root)return
 for(const el of root.querySelectorAll(routeControls)){
  const why=routeLock(destinationOf(el))
  if(!why){
   if(el.hasAttribute('data-unlocks')){
    el.setAttribute('aria-label',el.dataset.routeName)
    el.removeAttribute('aria-disabled')
    el.removeAttribute('title')
    delete el.dataset.unlocks
    delete el.dataset.routeName
   }
   continue
  }
  if(!el.hasAttribute('data-unlocks'))el.dataset.routeName=el.getAttribute('aria-label')||el.innerText.trim()
  el.dataset.unlocks=why
  el.setAttribute('aria-disabled','true')
  el.setAttribute('aria-label',el.dataset.routeName+'. Locked. '+why)
  el.title=why
 }
 if(!root.querySelector('#battle'))return
 const n=trainingProgress()+1
 if(n>2)return
 const play=root.querySelector('#battle'),picker=root.querySelector('.lr-picker')
 if(!play||!picker)return
 const resume=!!readTutorial(n)
 play.setAttribute('aria-label',(resume?'Resume ':'Start ')+battles[n-1]+'. Training')
 const badge=document.createElement('div')
 badge.className='route-stage'
 badge.innerHTML='<span>'+(resume?'Resume training':'Training')+'</span><strong>'+esc(battles[n-1])+'</strong>'
 picker.replaceChildren(badge)
 picker.setAttribute('aria-label','Training progress')
}
document.addEventListener('click',e=>{
 if(!enrolled||!routeReady)return
 const el=e.target.closest?.(routeControls)
 if(!el||!routeLock(destinationOf(el)))return
 e.preventDefault();e.stopImmediatePropagation()
 const panel=el.closest('dialog')
 if(panel){
  let note=panel.querySelector('.route-reason')
  if(!note){note=document.createElement('div');note.className='route-reason';note.setAttribute('role','status');panel.append(note)}
  note.textContent=routeLock(destinationOf(el))
 }else blockedPage(destinationOf(el))
},true)
document.addEventListener('relay:places',e=>showRouteLocks(e.detail))
function startFromHarbor(){
 const n=trainingProgress()+1
 if(n>2)return false
 firstTutorialReturn=returnToHarbor
 rememberFirstVisit('tutorial')
 startTutorial(n,readTutorial(n))
 return true
}
function confirmSkipTraining(back){
 modal('<h2>Skip training?</h2><p>This saves your place without awarding a win. Resume in Help &amp; Tutorials.</p><div class="modal-actions"><button class="primary" id="keep-training" data-close>Keep training</button><button class="secondary" id="skip-training">Skip training</button></div>')
 $('#keep-training').onclick=back
 $('#skip-training').onclick=skipTraining
}
function skipTraining(){
 School.mark('skip:'+tutorial.n)
 rememberFirstVisit('skip')
 exitTutorial()
}
function returnFromFirstTutorial(){
 if(!firstTutorialReturn)return false;
 const resume=firstTutorialReturn;firstTutorialReturn=null;void resume();return true;
}
function openBattleChoices(){
 if(!requireCollection())return;
 const pending=collectionUI?.ranked?.()?.status||'idle';
 const curve=(x,y,w,h,k)=>`M${x} ${y+h-4}V${y+k}Q${x} ${y+k*.35} ${x+w*.18} ${y+k*.14}Q${x+w*.33} ${y} ${x+w/2} ${y}Q${x+w*.67} ${y} ${x+w*.82} ${y+k*.14}Q${x+w} ${y+k*.35} ${x+w} ${y+k}V${y+h-4}Q${x+w} ${y+h} ${x+w-4} ${y+h}H${x+4}Q${x} ${y+h} ${x} ${y+h-4}Z`;
 const clip=(id,w,h,k)=>`<clipPath id="${id}" clipPathUnits="objectBoundingBox"><path transform="scale(${1/w} ${1/h})" d="${curve(0,0,w,h,k)}"/></clipPath>`;
 const arch=(id,w,h,k,art)=>`<span class="bp-arch" aria-hidden="true"><span class="bp-art" style="clip-path:url(#${id})">${art}</span><svg class="bp-frame" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${curve(0,0,w,h,k)}"/><path d="${curve(0,0,w,h,k)}"/><path d="${curve(0,0,w,h,k)}"/></svg></span>`;
 const cloth=h=>`<svg class="bp-cloth" viewBox="0 0 284 ${h+8}" preserveAspectRatio="none" aria-hidden="true"><path class="bp-hem" d="M0 3.5Q142 6.5 284 3.5L275 ${h-.5}Q142 ${h+8.5} 9 ${h-.5}Z"/><path class="bp-silk" d="M0 0Q142 3 284 0L275 ${h-4}Q142 ${h+5} 9 ${h-4}Z"/><path class="bp-sheen" d="M0 0Q142 3 284 0L281 13Q142 18 3 13Z"/><path class="bp-rail" d="M0 1Q142 4 284 1"/><path class="bp-stitch" d="M6 6Q142 9 278 6L270 ${h-9}Q142 ${h-1} 14 ${h-9}Z"/></svg><i class="bp-grain" aria-hidden="true"></i>`;
 const banner=(id,kind,mark,name,hint)=>`<button type="button" class="bp-banner bp-${kind}" id="${id}">${cloth(kind==='resume'?72:84)}<i class="bp-mark bp-${mark}" aria-hidden="true">${mark==='play'?'<svg viewBox="0 0 18 22"><path fill="#fff1d0" d="M0 0L18 11 0 22Z"/><path fill="#e9b15c" d="M0 22L18 11H0Z"/></svg>':''}</i><span class="bp-copy"><b>${name}</b> <small>${hint}</small></span>${mark==='play'?'':'<svg class="bp-chevron" viewBox="0 0 14 26" aria-hidden="true"><path d="M2 2L12 13 2 24"/></svg>'}</button>`;
 const ticket=(id,name,hint,art)=>`<button type="button" class="bp-ticket" id="${id}">${arch('bp-small',78,82,30,art)}<span class="bp-copy"><b>${name}</b> <small>${hint}</small></span></button>`;
 const target=(practiceTarget(CA.cmd_strike).match(/<svg[^>]*ferry-card-scene[\s\S]*?<\/svg>/)||[''])[0].replace(/viewBox="[^"]*"/,'viewBox="-1 12 72 75" preserveAspectRatio="xMidYMid slice"');
 const practice=ticket('battle-practice','Practice','Fixed stats',`<i class="bp-target">${target}</i>`);
 const actions=(pending!=='idle'?banner('battle-resume','resume','play','Resume online battle',pending==='queued'?'Matchmaking in progress':'Saved to your account'):'')+banner('battle-ranked','ranked','crown','Ranked','Find an opponent');
 const tickets=ticket('battle-collection','Collection','Play a rival',`<i class="bp-sea"></i><i class="bp-leech">${Field.crewPortrait('leech')}</i><i class="bp-rook">${Field.crewPortrait('rook')}</i>`)+ticket('battle-campaign','Campaign','New factions','<i class="bp-map"></i>')+practice;
 // The hidden .fp-mural tells the older sheet dressing that this has its own art.
 modal(closeButton()+`<svg class="bp-defs" aria-hidden="true"><defs>${clip('bp-large',284,140,60)}${clip('bp-small',78,82,30)}</defs></svg><i class="fp-mural" hidden></i><div class="bp-body" data-user-text><div class="bp-scene" aria-hidden="true">${arch('bp-large',284,140,60,'<i class="bp-canal"></i><i class="bp-town"></i><i class="bp-foot"></i>')}<i class="bp-king"></i><i class="bp-rival">${Field.crewPortrait('matriarch')}</i></div><header class="bp-title"><small>RELAY · BATTLE</small><h2>Choose your battle</h2></header><div class="bp-main">${actions}</div><div class="bp-more"><p class="bp-divider"><span>More ways to play</span></p><div class="bp-tickets">${tickets}</div></div><p class="bp-tip" role="status"></p></div>`,'match-sheet battle-picker'+(pending!=='idle'?' bp-tall':''));
 showRouteLocks($('.battle-picker'))
 const tip=$('.battle-picker .bp-tip');
 const connection=()=>{
  if(!tip.isConnected){removeEventListener('online',connection);removeEventListener('offline',connection);return;}
  if(navigator.onLine!==false&&trailHint()){tip.textContent=trailHint();return}
  tip.textContent=navigator.onLine===false?'You’re offline. Practice still works. Other battles need a connection.':'Collection and ranked rewards are saved to your account. Practice is unranked.';
 };
 addEventListener('online',connection);addEventListener('offline',connection);connection();
 returnHome=true;wireClose();
 if($('#battle-resume'))$('#battle-resume').onclick=()=>resumeAuthoritativeBattle();$('#battle-ranked').onclick=openRanked;$('#battle-collection').onclick=quickBattle;$('#battle-campaign').onclick=()=>campaignLink();$('#battle-practice').onclick=()=>setup(activeDeck().id,{practice:true});
}
function canonicalTransport(){
 if(canonicalRoom)return canonicalRoom;
 canonicalRoom=new RankedRoom({account,changed:receiveCanonical,
  deferAI:()=>entryActive()||!!$('#relay-boot')||!!$('#match-turn-note[data-side="rival"]'),
  connection:status=>{const previous=onlineStatus;onlineStatus=status;if(status==='stale')onlineError(Error(refreshMessage));if(canonicalActive&&onlineView?.state){
   if(status==='expired')clearSelection();
   if(previous!==status&&($('#modal-root .rope-pause #online-return')||status==='expired'&&$('#confirm-concede')))canonicalMenu();
   if(canonicalView?.room?.phase==='ended'&&canonicalView.rewardPending)updateSettlementStatus();else render();}}});return canonicalRoom;
}
function canonicalLabel(room=onlineView){return room?.kind==='campaign'?'Campaign':room?.kind==='arena'?'Arena':room?.kind==='ranked'?'Ranked Battle':room?.kind==='ranked-ai'?'Ranked Battle · AI rival':'Collection Battle';}
let canonicalEntryMode=null;
const matchesEntry=(v,mode)=>!mode||(v.status==='queued'?mode==='ranked':v.status!=='matched'||(mode==='ranked'?['ranked','ranked-ai'].includes(v.room?.kind):v.room?.kind===mode));
function existingBattlePrompt(v){
 const requested=canonicalEntryMode, label=v.status==='queued'?'Ranked matchmaking':canonicalLabel(v.room);
 canonicalEntryMode=null;canonicalActive=false;onlineEnabled=false;stopRankedClock();canonicalTransport().stop();
 modal(closeButton()+'<div class="sheet-heading"><div class="eyebrow">SAVED BATTLE</div><h2>'+esc(label)+' is already open</h2><p>Continue your saved '+esc(label.toLowerCase())+' or return to the menu. Your progress will not be lost.</p></div><div class="modal-actions"><button class="primary" id="resume-existing">Resume '+esc(label)+'</button><button class="secondary" id="back-existing">Back to '+(requested==='campaign'?'Campaign':'Battle')+'</button></div>','match-sheet standard-sheet home-origin-sheet');
 const back=()=>requested==='campaign'?campaignLink():welcome('battle');$('#resume-existing').onclick=()=>resumeAuthoritativeBattle();$('#back-existing').onclick=back;$('[data-close]').onclick=back;
}
function receiveCanonical(v,fresh=false){
 if(v.room){const pending=pendingRoomDeck;pendingRoomDeck=null;if(fresh&&pending&&pending.scope===historyScope())bindDeckWin(pending.deckId,v.room.state,null,v.room);}
 const wasPending=canonicalView?.room?.phase==='ended'&&canonicalView.rewardPending===true;
 canonicalView=v;
 if(!canonicalActive)return;
 if(!matchesEntry(v,canonicalEntryMode)){existingBattlePrompt(v);return;}
 if(v.status==='queued'){if(!$('#ranked-queue'))showRankedQueue();updateRankedQueue(v);return;}
 stopRankedClock();
 if(v.status==='idle'){if($('#ranked-queue')){canonicalActive=false;welcome('battle');}return;}
 if(v.status==='abandoned'){modal('<h2>Battle expired</h2><p>This battle closed without awarding rewards.</p><button class="primary" id="online-home">Back to Relay</button>','match-sheet standard-sheet');$('#online-home').onclick=()=>closeCanonicalView({leave:true});return;}
 if(v.status==='matched'&&v.room?.state){
  if(!onlineView&&v.room.kind==='campaign'){
   try{
    const key='relay.campaign.intro';
    if(sessionStorage.getItem(key)===v.room.id)fresh=true;
    sessionStorage.removeItem(key);
   }catch{}
  }
  const prev=onlineView?.revision,priorReward=!!onlineView&&onlineView.phase==='ended'&&!presentedReceipt;
  onlineEnabled=true;canonicalEntryMode=null;if(!onlineView&&v.room.phase==='ended'&&(v.rewardPending||v.reward?.receipt?.chestId&&v.room.state.winner===v.room.you)){onlineView=v.room;state=v.room.state;clearSettledConnectionWarning();void canonicalResult();return;}receiveRoom(v.room,fresh);
  if(v.room.phase==='ended'&&!v.rewardPending){clearSettledConnectionWarning();if(wasPending||prev===v.room.revision&&priorReward&&v.reward&&!$('#modal-root .relay-chest-ui'))void canonicalResult();}
  else if(v.room.phase==='ended'&&v.rewardPending&&!$('#settlement-status'))void canonicalResult();
 }
}
let rankedClock=null,rankedQueueKey=null,rankedQueueDeadline=0;
function stopRankedClock(){if(rankedClock)clearInterval(rankedClock);rankedClock=null;rankedQueueKey=null;}
function updateRankedQueue(v){
 const root=$('#ranked-queue');if(!root||!Number.isFinite(v?.queuedAt)||!Number.isFinite(v?.fallbackAt))return;
 const key=v.queuedAt+'|'+v.fallbackAt,span=Math.max(1,v.fallbackAt-v.queuedAt);
 if(rankedQueueKey!==key){rankedQueueKey=key;const now=Date.now(),remaining=Math.abs(now-v.queuedAt)<3600000?Math.min(span,Math.max(0,v.fallbackAt-now)):span;rankedQueueDeadline=performance.now()+remaining;}
 const tick=()=>{if(!root.isConnected){stopRankedClock();return;}const remain=Math.max(0,rankedQueueDeadline-performance.now()),pct=Math.min(100,Math.max(0,100*(1-remain/span)));
  const n=root.querySelector('[data-rank-seconds]'),g=root.querySelector('[data-rank-fill]'),label=root.querySelector('[data-rank-caption]');if(!n||!g||!label)return;
  n.textContent=Math.ceil(remain/1000)+'s';g.style.width=pct+'%';label.textContent=remain>0?'Finding a player…':'Pairing you with a rival…';};
 tick();if(!rankedClock)rankedClock=setInterval(tick,200);
}
const rankedCrest=()=>'<img class="rk-crest" src="first-chapter-assets/crest.webp" alt="">';
function showRankedQueue(){
 stopRankedClock();
 modal(closeButton()+`<div class="rk-head">${rankedCrest()}<span class="rk-kicker">RANKED BATTLE</span><h2>Matchmaking</h2></div><section id="ranked-queue" class="rk-search" role="status"><div class="rk-orbit" aria-hidden="true"><img src="first-chapter-assets/crest.webp" alt=""></div><strong data-rank-caption>Connecting…</strong><div class="rk-clock"><b data-rank-seconds>25s</b><span>Time left</span></div><div class="rk-meter" aria-hidden="true"><i data-rank-fill></i></div><p>If no player joins before the timer ends, you’ll face an AI rival.</p></section><div class="modal-actions"><button class="secondary" id="ranked-cancel">Cancel matchmaking</button></div><p id="online-error" role="alert"></p>`,'match-sheet ranked-audit-sheet home-origin-sheet');
 const cancel=async()=>{if(canonicalBusy){toast('Connecting to matchmaking. Retry in a moment.');return;}const b=$('#ranked-cancel');if(b)b.disabled=true;try{const v=await canonicalTransport().cancel();if(v.status==='idle'){stopRankedClock();canonicalActive=false;welcome('battle');}else if(v.status==='queued'){if(b?.isConnected)b.disabled=false;} }catch(e){if(b?.isConnected)b.disabled=false;onlineError(e);}};$('#ranked-cancel').onclick=cancel;$('[data-close]').onclick=cancel;
}
function clearSettledConnectionWarning(){const n=$('#toast');if(n&&/Connection lost|settlement is pending|Reward service unavailable|Match service unavailable|Battle saved, but|could not (?:recover|finalize) rewards|Battle saved\. Reconnect and retry/i.test(n.textContent)){clearTimeout(toast.timer);n.classList.remove('show');n.textContent='';}const status=$('#online-error');if(status)status.textContent='';}
let settlementChecking=false,canonicalReleaseBusy=false;
function updateSettlementStatus(){const n=$('#settlement-status');if(!n)return;n.textContent=settlementChecking?'Checking the saved result…':onlineStatus==='expired'?'Your session expired. Sign in again to recover this saved battle.':onlineStatus==='reconnecting'||!navigator.onLine?'Connection interrupted. Your battle is saved. Retry when connected.':'Your battle is saved. Rewards are being verified automatically.';}
function showPendingSettlement(room,won){clearSettledConnectionWarning();if($('#settlement-status')){updateSettlementStatus();return;}const label=canonicalLabel(room),back=room.kind==='campaign'?'Back to Campaign':'Back to menu';
 modal('<div class="rk-head"><span class="rk-kicker">'+esc(label.toUpperCase())+' · COMPLETE</span><h2>'+(state.winner===null?'A draw':won?'Victory!':'Your rival wins')+'</h2></div><section class="rk-search settlement-wait"><div class="rk-orbit" aria-hidden="true">'+rankedCrest()+'</div><strong>Finalizing rewards…</strong><p id="settlement-status" role="status" aria-live="polite"></p><p>The menu unlocks once your rewards are confirmed.</p></section><div class="modal-actions"><button class="primary" id="recover-rewards">Check again</button><button class="secondary" id="online-home" disabled aria-describedby="settlement-status">'+back+'</button></div>','match-sheet ranked-audit-sheet home-origin-sheet');
 updateSettlementStatus();$('#recover-rewards').onclick=async()=>{if(settlementChecking)return;settlementChecking=true;const b=$('#recover-rewards');b.disabled=true;updateSettlementStatus();try{await canonicalTransport().resume();}catch{onlineStatus='reconnecting';}finally{settlementChecking=false;if(b.isConnected){b.disabled=false;updateSettlementStatus();}}};
}
function openRanked(){
 if(blockedPage('home-ranked'))return
 if(!account.signedIn){openPlayEntry();return;}
 if(collectionUI?.campaign().needsStarter&&new URLSearchParams(location.search).get('play')==='ranked'){location.assign('./campaign/?play=ranked');return;}
 if(!requireCollection())return;
 modal(closeButton()+`<div class="rk-head">${rankedCrest()}<span class="rk-kicker">RANKED BATTLE</span><h2>Find a ranked opponent</h2></div><section class="rk-info"><div class="rk-arena"><strong>${esc(collectionUI.getArenaView()?.current?.name||'Your arena')}</strong><small>Level cap ${collectionUI.getArenaView()?.current?.cap??'—'}</small></div><p>Earn cards and trophies. The second player starts with 1 shield on their general and 1 extra energy.</p><div class="rk-human"><b>Human first</b><small>After 25 seconds, you may face an AI rival.</small></div><p class="rk-deck">Deck: <b>${esc(shortDeckName(activeDeck()))}</b></p></section><div class="modal-actions"><button class="primary" id="ranked-start">Find opponent</button></div><p id="online-error" role="alert"></p>`,'match-sheet ranked-audit-sheet home-origin-sheet');
 returnHome=true;wireClose();$('[data-close]').id='ranked-back';$('[data-close]').setAttribute('aria-label','Back to Battle');$('[data-close]').onclick=()=>welcome('battle');$('#ranked-start').onclick=async()=>{if(canonicalBusy)return;canonicalBusy=true;try{setupObjective='assault';canonicalEntryMode='ranked';canonicalActive=false;onlineEnabled=false;onlineView=null;presentedReceipt=null;const existing=await canonicalTransport().status();canonicalActive=true;if(existing.status==='matched'||existing.status==='queued'){receiveCanonical(existing);if(canonicalActive)await canonicalTransport().resume();return;}showRankedQueue();const deckId=activeDeck().id;pendingRoomDeck={deckId,scope:historyScope()};await canonicalTransport().queue(deckId);}catch(e){onlineError(e);}finally{canonicalBusy=false;}};
}
async function startAuthoritativeBattle(mode,deckId,stageId){
 if(canonicalBusy)return;
 if(!account.signedIn||!collectionUI?.authoritative){openPlayEntry();return;}
 canonicalBusy=true;canonicalActive=true;onlineEnabled=false;onlineView=null;presentedReceipt=null;
 pendingRoomDeck=mode==='solo'&&deckId?{deckId,scope:historyScope()}:null;
 try{await canonicalTransport().start({mode,deckId,stageId});}catch(e){canonicalActive=false;canonicalTransport().stop();toast(e.message);welcome('battle');}finally{canonicalBusy=false;}
}
async function resumeAuthoritativeBattle(options={}){
 if(!collectionUI?.authoritative){openPlayEntry();return;}
 canonicalEntryMode=options.expected||null;canonicalActive=true;onlineEnabled=false;onlineView=null;presentedReceipt=null;
 try{const v=await canonicalTransport().resume();if(v.status==='idle'){canonicalActive=false;if(new URLSearchParams(location.search).get('campaign')==='battle')campaignLink();else welcome('battle');}}catch(e){canonicalActive=false;canonicalTransport().stop();toast(e.message);welcome('battle');}
}
function canonicalMenu(){
 const label=canonicalLabel();
 const expired=onlineStatus==='expired',lost=onlineStatus==='reconnecting';
 showRopePause({kind:label,status:expired?'Session expired':lost?'Reconnecting…':'Saved to your account',
  note:expired?'Sign in again to resume this battle.':'Your position is saved on the account. Reconnect on any signed-in device.',
  resumeLabel:state.phase==='ended'?'View final result':expired?'View board':'Resume battle',canConcede:!expired&&state.phase==='actions'});
 $('#online-return').onclick=()=>state.phase==='ended'?canonicalResult():closeModal();$('#online-home').onclick=()=>closeCanonicalView();if($('#online-concede'))$('#online-concede').onclick=()=>confirmConcede(()=>sendOnline({type:'concede'}));
}
async function closeCanonicalView({navigate=true,leave=state.phase==='ended',preserveScreen=false}={}){
 const room=canonicalTransport();
 // Only server-confirmed terminal assignments may be released. A paused battle remains resumable.
 if(leave&&canonicalReleaseBusy)return false;
 if(leave&&canonicalView?.room?.phase==='ended'&&canonicalView.rewardPending){void canonicalResult();return false;}
 if(leave){canonicalReleaseBusy=true;const controls=[...document.querySelectorAll('#online-home,#online-chest,#online-retry,#online-campaign,#online-view-final,[data-ch-action=done],[data-ch-action=later]')].filter(b=>!b.disabled);for(const b of controls)b.disabled=true;try{await room.leave();clearSettledConnectionWarning();}catch(e){for(const b of controls)if(b.isConnected)b.disabled=false;if(/settlement is pending/i.test(e.message)&&canonicalView?.room?.phase==='ended'){canonicalView={...canonicalView,rewardPending:true};presentedReceipt=null;void canonicalResult();void room.resume().catch(()=>updateSettlementStatus());}else toast('Battle saved. Reconnect and retry returning to the menu.');return false;}finally{canonicalReleaseBusy=false;}}
 room.stop();canonicalEntryMode=null;canonicalActive=false;canonicalView=null;onlineEnabled=false;onlineView=null;presentedReceipt=null;cancelEntry();try{await refreshCollection();}catch{}
 if(savedGame)({state,initial,log}=structuredClone(savedGame));else{state=E.createMatch({objective:'assault'});initial=structuredClone(state);log=[];}
 clearSelection();if(!preserveScreen){drawTiles();render();}if(navigate){welcome('battle');history.replaceState(null,'',location.pathname);}return true;
}
async function canonicalResult(){
 if(!canonicalActive||!canonicalView?.room||canonicalView.room.phase!=='ended')return;
 const room=canonicalView.room,won=state.winner===room.you,receipt=canonicalView.reward?.receipt,id=receipt?.chestId,label=canonicalLabel(room);
 archiveMatch(room.state,null,room);
 if(canonicalView.rewardPending===true){showPendingSettlement(room,won);return;}
 if(room.id)countBattle(state,'room:'+room.id);
 clearSettledConnectionWarning();
 const chest=receipt&&id&&won?canonicalView.reward.chest||{}:null;
 const openEarned=()=>showChests('victory',id,{receipt,openNow:chest.status!=='opened',
  battleContext:{rivalGeneralId:E.general(state,E.other(room.you))?.characterId||null,ownGeneralId:E.general(state,room.you)?.characterId||null,gold:receipt.credit?.gold||0},
  onFinish:()=>finishCanonicalResult(room,receipt)});
 const suggestion=earlyDeckSuggestion(room);
 const retry=room.kind==='campaign'&&!won&&(room.stageId||receipt?.stageId);
 const timedOut=state.winner&&room.timedOutSeat;
 const reason=timedOut?(timedOut===room.you?'Your':'Your rival’s')+' turn timer ran out.':won&&room.kind==='campaign'?campaignWinNote(receipt):'';
 const withheld=receipt?.eligible===false&&({
  'campaign-first-clear-only':'Campaign rewards count on your first qualifying win against each rival.',
  'insufficient-participation':'No rewards. The battle was too short or had too little combat.',
  'daily-match-cap':'Daily battle reward limit reached.',
  'ranked-opponent-cap':'Daily reward limit reached for this opponent.',
  'ranked-ai-cap':'Daily reward limit reached for ranked bot battles.',
  'solo-stage-cap':'Daily reward limit reached for this stage.',
  'unrewarded-mode':'This mode awards no collection rewards.',
  'locked-faction':'Unlock this faction to earn rewards.',
  'noncompetitive-finish':'This finish does not qualify for rewards.'
 })[receipt.reason]
 const record=receipt?'Match record saved to your account.':'Final match position saved.';
 const outcome=outcomeFor(room.you),leave=room.kind==='campaign'?'Back to Campaign':'Back to menu';
 modal(`${resultPicture(room.you)}<div class="eyebrow">${esc(label)}</div><h2 class="reward-title">${outcomeTitle(outcome)}</h2>
  <p class="result-reason">${esc(reason||outcomeReason(room.you))}</p><div class="rs-side">${healthHTML(room.you)}${receiptHTML(receipt)}${chest?earnedChestHTML(chest):''}
  <p class="result-note" data-user-text>${esc(withheld&&!reason?withheld:suggestion?.text||record)}</p>
  <div class="modal-actions">${chest?'<button class="primary" id="online-chest">'+(chest.status==='opened'?'View rewards':'Open chest')+'</button>':''}${retry?'<button class="primary" id="online-retry">Try again</button>':''}<button class="${retry||chest?'secondary':'primary'}" id="online-home">${chest&&chest.status!=='opened'?'Later':leave}</button><button class="secondary" id="online-view-final">View final board</button>${suggestion?'<button class="secondary" id="online-campaign">Explore Campaign</button>':''}</div></div>`,resultSheet(outcome));
 $('#online-view-final').onclick=closeModal;$('#online-home').onclick=()=>finishCanonicalResult(room,receipt);
 if(chest)$('#online-chest').onclick=openEarned;
 if(retry)$('#online-retry').onclick=async()=>{
  if(canonicalBusy||canonicalReleaseBusy||canonicalView?.room?.id!==room.id)return;
  // Leave only the settled assignment. If release fails the old controls stay usable.
  if(!await closeCanonicalView({navigate:false,leave:true,preserveScreen:true}))return;
  await startAuthoritativeBattle('campaign',undefined,retry);
 };
 if(suggestion)$('#online-campaign').onclick=()=>finishCanonicalResult(room,receipt,suggestion.faction);
 if(receipt)presentedReceipt=receipt;
}
function earlyDeckSuggestion(room){
 if(!['ranked','ranked-ai'].includes(room.kind)||!state.winner||state.winner===room.you||!collectionUI)return null;
 try{
  const v=collectionUI.campaign();
  if(!v.starterFaction||v.active||v.tracks.filter(t=>t.owned).length!==1||collectionUI.getArenaView()?.current?.threshold>0)return null;
  const first=firstChallengeFaction(v.starterFaction);
  const track=v.tracks.filter(t=>!t.owned&&t.opponents?.some(o=>o.status==='ready')).sort((a,b)=>b.cleared-a.cleared||Number(b.faction===first)-Number(a.faction===first))[0];
  if(!track)return null;
  const rivals=track.opponents.filter(o=>o.status!=='cleared'&&!o.mastery).map(o=>o.name).join(' and ');
  return {faction:track.faction,text:'Beat '+rivals+' in Campaign to earn '+track.name+'’s deck.'};
 }catch{return null;} // A stale collection must never block the result controls.
}
async function finishCanonicalResult(room,receipt,trailFaction=null){
 if(canonicalView?.room?.phase==='ended'&&canonicalView.rewardPending){void canonicalResult();return;}
 if(!await closeCanonicalView({navigate:false,leave:true,preserveScreen:!!trailFaction||room?.kind==='campaign'}))return;
 try{await refreshCollection();}catch(e){toast(e.message);}
 const go=()=>trailFaction?campaignLink('campaign:'+trailFaction):room?.kind==='campaign'?campaignLink(receipt?.campaign?.unlockedFaction?'unlock:'+receipt.campaign.unlockedFaction:'campaign'):welcome('battle');
 const target=receipt?.research?.tracked;
 const openReceipt=id=>{if(!CH[id]){go();return;}crewResume={crewId:id,initialTab:'research'};unitInfo(CH[id],'factions');
  if(trailFaction||room?.kind==='campaign'){const actions=$('.rp-receipt-actions'),bar=document.createElement('button');bar.className='cp-button research-return-button';bar.type='button';bar.textContent=trailFaction?'Explore Campaign':receipt?.campaign?.unlockedFaction?'View faction unlock':'Return to Campaign';bar.onclick=go;const proceed=actions?.querySelector('[data-cp-action="research-continue"]');if(proceed){proceed.textContent=bar.textContent;proceed.addEventListener('click',e=>{e.stopImmediatePropagation();go();},{once:true,capture:true});}else if(actions)actions.append(bar);const back=$('.gallery-back');if(back)back.onclick=go;}const panel=$('.rp-receipt');if(panel)requestAnimationFrame(()=>{if(panel.isConnected)panel.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});});};
 if(validResearchCompletion(receipt?.research)&&CH[target]){crewResume={crewId:target,initialTab:'research'};unitInfo(CH[target],'factions');if(presentResearchCompletion(collectionUI,receipt.research,{matchId:receipt.matchId,onContinue:openReceipt}))return;}
 if(receipt?.research&&presentResearchCompletion(collectionUI,receipt.research,{matchId:receipt.matchId,onContinue:openReceipt}))return;go();
}
// Rewards and Achievements use the same page frame as Chests.
function showRewards(view='rewards'){
 if(!collectionUI?.authoritative){if(!account.signedIn)openPlayEntry();else toast(collectionError||'Connect to your account to view rewards.');return;}
 modal('<div class="relay-chest-page-host"></div>','welcome home progression-chest-page');
 screenRelease=rewardsView.mountRewards($('.relay-chest-page-host'),collectionUI,{view,sound,onBack:()=>welcome('battle'),onNavigate:tab=>tab==='campaign'?campaignLink():welcome(tab),onHub:openHub,
  onChests:id=>showChests('gallery',id,{onFinish:()=>showRewards(view)}),onChanged:()=>refreshCollection()});
}
const openHub=view=>view==='chests'?showChests():showRewards(view);
function showChests(initialView='gallery',chestId=null,{receipt=null,battleContext=null,openNow=false,onFinish=null}={}){
 if(!collectionUI?.authoritative){if(!account.signedIn)openPlayEntry();else toast(collectionError||'Connect to your account to view chests.');return;}
 const finish=onFinish??(()=>welcome('battle'));
 modal('<div class="relay-chest-page-host"></div>','welcome home progression-chest-page');
 const navigate=tab=>tab==='campaign'?campaignLink():tab==='ranked'?openRanked():welcome(tab);
 const mounted=mountChestUI($('.relay-chest-page-host'),collectionUI,{sound,faceHTML:id=>collectionFace(CA[id]||CH[id]),initialView,chestId,battleContext,openNow,hub:onFinish?null:chests=>rewardsView.hubStrip('chests',{...rewardsView.hubCounts(collectionUI),chests},'data-ch-action'),onHub:openHub,onBack:finish,onLater:finish,onDone:finish,onNavigate:tab=>{if(canonicalActive){void closeCanonicalView({navigate:false,leave:true}).then(ok=>{if(ok)navigate(tab);});}else navigate(tab);},onChanged:()=>refreshCollection(),motion:settings.motion});
 screenRelease=typeof mounted==='function'?mounted:()=>mounted.destroy?.();
}
function openArenas(){
 if(blockedPage('home-arenas'))return
 const current=window.RELAY_ARENA?.summary?.();
 const place=current?.name||'Moonlit Garden';
 const practice=current?.complete?'All 15 rivals defeated':place+' · '+(current?.cleared??0)+' of 3 rivals';
 const ladder=account.signedIn?'Earn trophies and unlock rewards':'Sign in to earn trophies and unlock rewards';
 const scene=(map,key)=>Field.fieldVignette(map).replaceAll('trail-',key+'-');
 modal(closeButton()+'<div class="port-routes"><h2>Arenas</h2>'+
  '<button id="arena-practice" class="route-ticket">'+scene('causeway','practice')+'<span><b>Practice challenge</b><small>'+esc(practice)+'</small><small>5 arenas · 15 rivals · Fixed levels</small></span></button>'+
  (standalonePractice?'':'<button id="arena-ladder" class="route-ticket">'+scene('narrows','ladder')+'<span><b>Ranked arenas</b><small>'+ladder+'</small><small>5 arenas · 15 milestones · Level 15 cap</small></span></button>')+
  '</div>','match-sheet arena-choice');
 returnHome=true;wireClose();
 $('#arena-practice').onclick=()=>{arenaFromHome=true;window.RELAY_ARENA.open();};
 if($('#arena-ladder'))$('#arena-ladder').onclick=openArenaProgression;
}
async function openArenaProgression(){
 if(!account.signedIn){openPlayEntry();return;}if(!requireCollection({starter:false})||!collectionUI?.authoritative)return;
 try{await collectionUI.refresh();await preloadArenaUI({route:true,unlock:true});}catch(e){toast(e.message);return;}
 modal('<div class="relay-arena-page-host"></div>','welcome home progression-arena-page arena-route-page');
 const x=mountArenaRoute($('.relay-arena-page-host'),{getArenaView:collectionUI.getArenaView,onBack:()=>welcome('battle'),onNavigate:tab=>welcome(tab),onMilestone:async id=>{const m=collectionUI.getArenaView().milestones.find(v=>v.id===id);if(m?.status!=='claimable')throw Error(m?.status==='claimed'?'Already claimed.':'Earn more trophies to unlock this reward.');await collectionUI.claimMilestone(id);},onEnterArena:async id=>{await collectionUI.enterArena(id);return true;},onPractice:()=>{arenaFromHome=true;window.RELAY_ARENA?.open?.();},resolveCard:id=>CA[id]?{id,name:CA[id].name,face:new URL(paintedURL(CA[id]),document.baseURI).href}:{id,name:CH[id]?.name,kind:'crew',portrait:crewPortraitArt(id)}});
 screenRelease=()=>x.destroy();
}


let tutorial=null,tutorialReturn=null;
// The three opening battles play on the ordinary board. Until a tool opens it is
// hidden, its control does nothing and its order is refused.
const inOpening=()=>!!tutorial&&tutorial.version===Opening.VERSION
const shut=tool=>inOpening()&&!Opening.opened(tutorial.n)[tool]
const tutor=new Tutor({pause:()=>tutorialMenu()})
const spotlight=new Lantern({next:()=>lessonInput('next'),pause:tutorialMenu,hint:()=>{
 tutorial.hint=(tutorial.hint+1)%((stage()?.hints?.length||0)+1);tutorial.feedback='';renderTutorial()
}});
// Compare with the exact bytes loaded by this page. A frozen practice tab
// must never replace a later save, including a rematch or an undo.
let practiceKey=SAVE,practiceBytes,savedGame=null,protectedPractice;
function bindPractice(key){
 // Never carry the previous board or its write permission into another slot.
 // Only a genuinely missing record (null) permits a first save.
 practiceKey=key;practiceBytes=undefined;savedGame=null;restored=false;protectedPractice=undefined;
 if(!key)return;
 function read(bytes){
  try{
   const v=JSON.parse(bytes);
   if(v?.version!==1||!Array.isArray(v.log)||
      [v.initial,v.state].some(s=>s.cabinetOwner!=null&&s.cabinetOwner!==collectionUI?.scope))return false;
   checkSavedBattle(v.initial,v.state);
   savedGame=v;practiceBytes=bytes;
   return true;
  }catch{return false;}
 }
 try{
  const bytes=localStorage.getItem(key);
  if(bytes===null){practiceBytes=null;return;}
  if(read(bytes))return;
  // Leave damaged, incompatible and foreign slots untouched. A fresh board
  // may use a separate slot only after an explicit choice in the save dialog.
  const alternate=localStorage.getItem('relay.recovery.'+key);
  if(alternate===null||read(alternate))protectedPractice=bytes;
 }catch{if(collectionUI)collectionError='Stored collection data could not be read safely.';}
}
function practiceSlot(){
 if(protectedPractice===undefined)return practiceKey;
 if(localStorage.getItem(practiceKey)!==protectedPractice)return null;
 return 'relay.recovery.'+practiceKey;
}
bindPractice(SAVE);
const arena=createArena({engine:E,content,robot,modal,closeModal,leaveAfterSave,home:()=>welcome(),launch:options=>start(options),resume:resumeArenaMatch,watchReplay:startReplay,toast,activeDeck,onRecord:(res,board)=>{record=res.record;countBattle(board,'solo:'+board.arenaRun.runId);if(res.changed)renderProfileChip();},resultExtra:storyHTML,resultRecord:recordHTML,topExtra:()=>dailyHTML(),resultPicture:()=>resultPicture('S'),resultReason:()=>outcomeReason('S'),
 snapshot:()=>({state,initial,log,tutorial,scene,replay}),decks:()=>[...savedDecks,...(custom?[custom]:[])]});
function resumeArenaMatch(saved){ticket++;busy=false;clearTimeout(botTimer);scene=null;replay=null;lastUndo=null;({state,initial,log}=saved);restored=true;setupObjective='assault';clearSelection();drawTiles();closeModal();}
window.addEventListener('relay:arena-free-play',()=>{setupObjective='assault';setup();});
const worker=guardedBotWorker(()=>new Worker('bot-worker.js',{type:'module'}),{fallback:s=>emergencyBotOrder(s,E)});
let workerFailed=false;
// Planning runs in parallel with the ribbon. On a slow frame the first
// reply can arrive before the ribbon has painted its exit. Give the browser
// a frame to clear it before redrawing the whole battlefield. Skip calls
// play directly, and a pause or a replaced ticket invalidates both paths.
function queueBotMove(action,wait){
 let patience=8;
 const mine=ticket;
 const valid=()=>botGo===play&&mine===ticket&&!modalOpen&&!replay;
 function play(){
  if(!valid())return;
  // A stalled frame should not let the rival cut off an effect before contact.
  const left=botRush||document.hidden?0:Combat.unseen();
  if(left>0&&patience-->0){botTimer=setTimeout(play,Math.min(left+20,400));return;}
  clearTimeout(botTimer);
  botGo=null;
  action();
 }
 function ready(){
  if(!valid())return;
  const ribbon=botFresh&&!botRush&&!document.hidden&&
   $('#match-turn-note[data-side="rival"]')?.firstElementChild?.getAnimations?.()[0];
  if(!ribbon?.finished){play();return;}
  const release=()=>{
   if(!valid())return;
   clearTimeout(botTimer);
   botTimer=setTimeout(play,34);
  };
  ribbon.finished.then(release,release);
  // Even an interrupted animation or a missing finish event cannot stall play.
  botTimer=setTimeout(play,850);
 }
 clearTimeout(botTimer);
 botGo=play;
 if(wait>0)botTimer=setTimeout(ready,wait);else ready();
}
worker.onmessage=e=>{
 if(e.data.ticket!==ticket||modalOpen||replay)return;
 queueBotMove(()=>{
  busy=false;
  if(e.data.error)console.warn('Bot ended turn:',e.data.error);
  commit(e.data.action,true);
 },botRush?0:botReadyAt-Date.now());
};
worker.onerror=()=>{workerFailed=true;busy=false;if(state.mode==='solo'&&state.activeTeam==='N'&&!modalOpen)scheduleBot();};
try{worker.warm();}catch{workerFailed=true;}

// The frame is sized independently of the SVG's logical space. The board, hit
// paths and movement previews always use the engine's single projection.
const pocket=matchMedia('(max-width:700px) and (orientation:portrait)');
function arrangeBattle(){
 if(Field.arrange())return;
 const board=$('#board'), enabled=pocket.matches && document.body.classList.contains('illustrated')&&!document.body.classList.contains('board-focus');
 if(!board.dataset.normalBox)return;
 // Only the inline scoreplates require extra space around the board.
 const sidePlates=!pocket.matches&&board.dataset.roomy==='yes'&&document.body.matches('.illustrated:not(.puzzle-play,.replaying,.board-focus)');
 board.classList.toggle('side-plates',sidePlates);
 const rail=document.documentElement.classList.contains('landscape-ok')&&matchMedia('(orientation:landscape) and (max-height:520px) and (pointer:coarse)').matches&&document.body.matches('.illustrated:not(.board-focus,.puzzle-play,.replaying)');
 const free=rail||sidePlates||enabled||document.body.matches('.puzzle-play,.replaying,.board-focus');
 const [x,y,w,h]=board.dataset.normalBox.split(' ').map(Number);
 const heist=pocket.matches&&!free&&document.body.matches('.paid-deployment:not(.assault)');
 const ratio=Number(board.dataset.proportion);
 const compact=heist&&ratio>0;
 const fitWidth=Math.max(w,h*ratio/1.16),fitHeight=Math.max(h,w/(ratio||1)/1.13);
 const inline=compact?[x+(w-fitWidth)/2,y+(h-fitHeight)/2,fitWidth,fitHeight].join(' '):board.dataset.normalBox;
 board.setAttribute('viewBox',free?board.dataset.playBox:inline);
 board.setAttribute('preserveAspectRatio',compact||enabled?'none':'xMidYMid meet');
}
// When the gutters can accommodate both banners, spend the vertical space on
// the end rows. The margins allow for the faction chips above the banners.
const boardFit=new ResizeObserver(([{contentRect:{width,height}}])=>{
 const b=$('#board'),roomy=width>=720&&width>=1.63*height?'yes':'no';
 const proportion=height?(width/height).toFixed(4):'0';
 if(b.dataset.roomy!==roomy||b.dataset.proportion!==proportion){
  Object.assign(b.dataset,{roomy,proportion});arrangeBattle()
 }
});
boardFit.observe($('#board'));
pocket.addEventListener('change',()=>{arrangeBattle();if(state&&document.body.classList.contains('illustrated'))render();});
function dressBattle(){
 const illustrated=E.isAssault(state)&&state.deploymentMode==='paid'&&!scene;
 document.body.classList.toggle('puzzle-play',!!scene);
 document.body.classList.toggle('illustrated',illustrated);
 arrangeBattle();
 const connection=$('#online-bar');let networkNote=$('#battle-network-note');
 if(!networkNote){networkNote=document.createElement('div');networkNote.id='battle-network-note';networkNote.setAttribute('role','status');networkNote.hidden=true;$('#app').append(networkNote);}
 const paintConnection=document.body.classList.contains('ferry-ui')||(illustrated&&!document.body.classList.contains('board-focus'));
 if(connection){if(paintConnection)connection.style.setProperty('display','none','important');else connection.style.removeProperty('display');}
 const networkText=onlineStatus==='stale'?'Refresh to reconnect':onlineStatus==='expired'?(canonicalActive?'Sign in again':'Room closed'):onlineStatus==='reconnecting'?'Reconnecting…':transport()?.session?.pending||onlineStatus==='sending'?'Sending move…':'';
 networkNote.hidden=!paintConnection||!onlineEnabled||!onlineView?.state||!networkText;
 if(networkNote.textContent!==networkText)networkNote.textContent=networkText;
 const cf=$('#cycle-side');if(cf&&illustrated){if(cf.parentElement!==$('#app'))$('#app').append(cf);cf.style.setProperty('display',cf.hidden?'none':'flex','important');}else if(cf){cf.style.removeProperty('display');if(cf.parentElement===$('#app')){const destination=rowToolsMQ.matches?$('.action-row'):$('.hand-section');destination.append(cf);}}
 if(!illustrated){for(const side of ['north','south']){const note=$('#battle-seat-'+side);if(note)note.hidden=true;}}
 if(!illustrated&&!scene)return;
 if(illustrated){
 if(!$('#art-north')){
  $('#app').insertAdjacentHTML('beforeend','<button id="art-north" class="art-plaque"></button><button id="art-south" class="art-plaque"></button>');
  $('#art-north').onclick=()=>factionHelp(state.players[E.other(viewTeam())].faction,E.other(viewTeam()));
  $('#art-south').onclick=()=>factionHelp(state.players[viewTeam()].faction,viewTeam());
 }
 const view=viewTeam();
 for(const [side,t] of [['north',E.other(view)],['south',view]]){
   const g=E.general(state,t),el=$('#art-'+side),hp=Math.max(0,g.health),max=E.unitMaxHealth(g);
   el.dataset.entryTeam=t;
   const alias=matchAlias(t),active=state.phase==='actions'&&state.activeTeam===t;
   el.innerHTML=Paint.plaque(g.characterId,hp,max,t===view);
   let note=$('#battle-seat-'+side);if(!note){note=document.createElement('span');note.id='battle-seat-'+side;note.className='battle-seat-note';$('#app').append(note);}
   const firstDeploy=side==='south'&&document.body.classList.contains('first-deploy-nudge');
   note.hidden=!alias&&!active;note.innerHTML=(alias?'<span class="battle-seat-alias" data-user-text>'+esc(alias)+'</span>':'')+(active?'<strong class="battle-seat-turn">'+(firstDeploy?'Tap a crew portrait to deploy':(t===view?'Your turn':'Rival turn'))+'</strong>':'');
   el.setAttribute('aria-label',CH[g.characterId].name+(alias?', '+alias:'')+', '+hp+' of '+max+' health'+(active?', active turn':'')+'. Faction details');
   el.classList.toggle('their-turn',t!==view&&state.activeTeam===t);
 }
 }
 const basic=mode==='step'||mode==='jab';
 const details=!tutorial?.step&&!!((basic&&(!actorId||!available.length))||selectedBuilding||mode==='general'||mode==='thaw'||(selectedCard&&(!actorId||!available.length))||$('#action-options').childElementCount);
 document.body.classList.toggle('order-panel',details);
 document.body.classList.toggle('order-selected',!!selectedCard);
 document.body.classList.toggle('reading-crew',mode==='deploy');
 document.body.classList.toggle('needs-answer',!$('#confirm').hidden);
 const unit=state.units[actorId];
 const panel=$('#selected-details');
 if(illustrated&&pocket.matches&&selectedCard&&humanTurn()&&details){
  const needsCrew=unit?!unit.position:!E.alive(state,state.activeTeam).some(u=>!u.isGeneral);
  if(needsCrew){
   const btn=document.createElement('button');
   btn.className='open-reserves';
   if(unit&&E.canDeploy(state,unit)){
    const label='Deploy '+CH[unit.characterId].name,cost=E.deployCost(state,unit);
    btn.innerHTML=deployLabel(label,cost);
    btn.setAttribute('aria-label',label+' for '+cost+' energy')
   }else btn.textContent='View reserves';
   btn.onclick=()=>{
    clearSelection();
    if(unit&&E.canDeploy(state,unit))selectDeploy(unit.id);else render();
   };
   panel.querySelector('.actor-choices:empty')?.remove();panel.append(btn);
  }else if($('#instruction').classList.contains('warn')){
   const notice=document.createElement('p');notice.className='sel-warn';notice.textContent=$('#instruction').textContent;panel.prepend(notice);
  }
 }
 for(const [selector,key] of [['#threat-toggle','eye'],['#menu','pause'],['#general-command','command'],['[data-basic=step]','move'],['[data-basic=jab]','jab'],['#end-turn','end']]){
  const b=$(selector);
  if(!b)continue;
  if(selector==='#general-command'){
   const a=battleHudAbility(E.general(state,battleHudTeam()));
   if(a){b.title=a.name+' · '+a.energy+' energy. '+a.text;
    b.setAttribute('aria-description',a.text);
    b.insertAdjacentHTML('beforeend',Paint.command(a.name,a.energy))}
  }else if(!b.querySelector('.enamel'))b.insertAdjacentHTML('beforeend',Paint.control(key));
  if(b.dataset.basic)b.setAttribute('aria-label',b.querySelector('.b-label').textContent+' · '+b.title);
 }
 $('#energy').insertAdjacentHTML('beforeend',Paint.energy(state.players[battleHudTeam()].energy,turnBudget(battleHudTeam())));
 // Keep emergency Thaw in the clear header gutter in narrow portrait battles.
 const thaw=$('#thaw-command'),rivalCounter=$('#rival-chip'),thawGutter=illustrated&&!document.body.classList.contains('ferry-ui')&&rowToolsMQ.matches&&!thaw.hidden;
 for(const [el,props] of [[thaw,{'--x':'2.5%','--y':'8.8%','--w':'21.5%','--paint-height':'4%'}],[rivalCounter,{left:matchMedia('(max-width:340px)').matches?'-3%':'.6%',top:'13.65%','max-width':'13%'}]])if(el)for(const [key,val] of Object.entries(props)){if(thawGutter)el.style.setProperty(key,val,'important');else el.style.removeProperty(key);}
 const cycle=$('#cycle-selected');
 if(!cycle.querySelector('.enamel'))cycle.insertAdjacentHTML('beforeend',Paint.cycle());
 for(const id of ['cancel','confirm']){
   const b=$('#'+id);
   b.setAttribute('aria-label',b.textContent.trim());
   if(!b.querySelector('.enamel'))b.insertAdjacentHTML('beforeend',Paint.control(id))
 }
}


const KY=Math.sin(Math.PI/3); // Orthographic projection at 60 degrees.
// Online seats share canonical coordinates, but each player faces their own army.
// Project the North seat through a half-turn; keep artwork and labels upright.
const boardDirection=()=>onlineEnabled&&onlineView?.you==='N'?-1:1;
const frontView=u=>u.team===(boardDirection()===1?'N':'S');
const xy=p=>{const d=boardDirection();return {x:(E.isAssault(state)?370:300)+d*Math.sqrt(3)*44*(p.q+p.r/2),y:(E.isAssault(state)?350:267)+d*66*KY*p.r};};
const abilityDef=u=>u?.isGeneral?{...CH[u.characterId].ability,effect:CH[u.characterId].ability}:null;
const returnLabel=u=>{
 if(u.isGeneral)return 'GENERAL DEFEATED';
 if(state.deploymentMode==='paid'){
  if(u.deployments>=2)return 'Permanently out · no lives remaining';
  const cost=E.deployCost(state,u);
  return (u.deployments?(E.returnTurns(state,u)>0?'Redeploy next own turn':'Ready to redeploy'):'Ready to deploy')+' · '+cost+' energy';
 }
 const turns=E.returnTurns(state,u);return turns>0?'Returns in '+turns+' team turn'+(turns===1?'':'s'):'Waiting for a free home hex';
};
function returningCrew(){return E.units(state).filter(u=>!u.position&&!u.isGeneral).sort((a,b)=>(a.deployments>=2)-(b.deployments>=2)||E.returnTurns(state,a)-E.returnTurns(state,b)||CH[a.characterId].name.localeCompare(CH[b.characterId].name));}
// Lives left counts the current life on the board plus any paid return still available.
const livesLeft=u=>(u.position?1:0)+Math.max(0,2-(u.deployments||0));
function renderDeployTray(host,crew,view){
 // Each crew member keeps one place, in deck order: in reserve, on the board or out.
 const canAct=humanTurn()&&state.activeTeam===view;
 const token=id=>{const u=state.units[view+':'+id];if(!u||u.isGeneral)return '';
  const c=CH[id],board=!!u.position,out=!board&&u.deployments>=2,waiting=!board&&!out&&E.returnTurns(state,u)>0,ready=!board&&canAct&&E.canDeploy(state,u),poor=!board&&!out&&!waiting&&state.players[view].energy<E.deployCost(state,u);
  const kind=board?'on-board':out?'out':waiting?'waiting':ready?'ready':poor?'poor':'idle',picked=actorId===u.id&&(board||mode==='deploy'),label=c.name+' · '+(board?'On the board':returnLabel(u));
  const mark=out?'<b class="crew-flag">Out</b>':waiting?'<b class="crew-flag">Next</b>':board?'':'<b class="crew-cost">'+E.deployCost(state,u)+'</b>',last=!board&&!out&&u.deployments?'<i class="crew-last" title="Last life"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15 2.5 12 2.5 8A5 5 0 0 1 12 6A5 5 0 0 1 21.5 8C21.5 12 19 15 12 21Z" fill="#e2603f" stroke="#3b2430" stroke-width="3.4" paint-order="stroke"/></svg></i>':'';
  return `<button type="button" class="deploy-card crew-token ${c.faction} ${kind} ${picked?'picked':''}" ${board?'data-crew-token':'data-deploy-pick'}="${u.id}" data-return-id="${u.id}"${rarityAttrs('unit',c.id)} aria-pressed="${picked}" aria-label="${esc(label)}" title="${esc(label)}" aria-description="${board?'Tap to select.':'Tap to deploy.'} Hold or press I for unit info." aria-keyshortcuts="I"><span class="crew-face">${crewFace(c.id)||crewCard(c,null,rarityLabel('unit',c.id),null,BE.trainedLevel(u))}</span>${mark}${last}</button>`;};
 host.innerHTML=`<div class="crew-row" role="group" aria-label="Your crew">${state.players[view].characterIds.filter(id=>!inOpening()||Opening.permits(state,tutorial.n,{type:'deploy',unitId:view+':'+id})).map(token).join('')}</div>`;
 host.querySelectorAll('[data-crew-token]').forEach(el=>el.onclick=()=>pickUnit(el.dataset.crewToken));
 $$('[data-deploy-pick]').forEach(el=>el.onclick=e=>{selectDeploy(el.dataset.deployPick);if(e.detail===0)requestAnimationFrame(()=>requestAnimationFrame(()=>$('[data-hex].available')?.focus({preventScroll:true})));});
}
// Tap a reserve card, then a legal home hex to deploy.
function deployLabel(label,cost){
 return esc(label)+'<span class="deploy-price" aria-hidden="true">'+cost+'</span>'
}
function selectDeploy(id){return lessonView(pickDeployment,id)}
function pickDeployment(id){const u=state.units[id];if(!u)return;if(mode==='deploy'&&actorId===id){clearSelection();render();return;}
 if(hasSelection()&&humanTurn()&&(u.team!==state.activeTeam||!E.canDeploy(state,u)))dismissOrder();
 if(!humanTurn()||u.team!==state.activeTeam){toast(reserveReason(u,humanTurn()));return;}if(!E.canDeploy(state,u)){toast(CH[u.characterId].name+': '+reserveReason(u,true));return;}
 clearSelection();mode='deploy';actorId=id;recompute();const hexes=available.map(a=>a.hex);if(hexes.length===1&&!tutorial)selectedAction=available[0];render();}
function deployFx(command){if(Combat.tells(state.events))return;setTimeout(()=>sound('deploy'),settings.motion?330:0);if(!settings.motion||document.body.classList.contains('reduced-motion'))return;const u=state.units[command.unitId];if(!u?.position)return;const {x,y}=xy(u.position),el=document.getElementById('unit-'+u.id),again=u.deployments>1;
 Pond.deploy(E.key(u.position));Field.walk(el,[{x,y:y+(frontView(u)?-55:55)},{x,y}],0,430,false);
 el?.animate([{transform:`translate(${x}px,${y-90}px) scale(.55)`,opacity:0},{transform:`translate(${x}px,${y+6}px) scale(1.15,.82)`,opacity:1,offset:.62},{transform:`translate(${x}px,${y-4}px) scale(.96,1.05)`,offset:.8},{transform:`translate(${x}px,${y}px) scale(1)`}],{duration:620,easing:'cubic-bezier(.2,.9,.3,1.1)'});
 setTimeout(()=>{glints(u.position,'#f4c443',0,42);burst(u.position,again?'#df785e':'#f4c443',10,34,560);const text=svgEl('text',{x,y:y-44,class:'float-text deploy','text-anchor':'middle'});text.textContent=again?'BACK IN!':'DEPLOYED!';text.style.transformOrigin=`${x}px ${y-50}px`;$('#effects').append(text);setTimeout(()=>text.remove(),1100);},380);}
function renderReturns(){
 const host=$('#return-status'),crew=returningCrew(),view=viewTeam(),paid=state.deploymentMode==='paid',hand=$('#hand');
 document.body.classList.toggle('paid-deployment',paid);
 if(paid){if(host.parentElement!==$('.hand-section'))hand.before(host);}
 else if(host.parentElement!==$('.arena'))$('.board-wrap').before(host);
 const firstDeploy=paid&&!tutorial&&!scene&&!replay&&humanTurn()&&!hasSelection()&&E.alive(state,view).every(u=>u.isGeneral)&&crew.some(u=>u.team===view&&u.deployments===0&&E.canDeploy(state,u));
 document.body.classList.toggle('first-deploy-nudge',firstDeploy);
 $('.hand-section').setAttribute('aria-label',paid?'Your crew and cards':'Your command cards');
 host.hidden=!paid&&!crew.length;
 if(!paid&&!crew.length){host.innerHTML='';return;}
 if(paid){renderDeployTray(host,crew,view);return;}
 host.innerHTML=`<button class="return-summary" aria-haspopup="dialog" aria-label="${paid?'Reserves':'Returning crew'}: ${crew.filter(u=>u.team===view).length} yours, ${crew.filter(u=>u.team!==view).length} rival. ${paid?'View deployment costs and lives.':'View all return times.'}"><span class="return-legend">${paid?'Reserves':'Returning'} <span>${paid?'· ⚡ deploy cost · × out':'· numbers are team turns'}</span><b aria-hidden="true">${paid?'Deploy':'Details'} ↗</b></span><span class="return-groups">${[view,E.other(view)].map(t=>`<span class="return-group ${t===view?'yours':'rival'}" data-return-team="${t}"><span class="return-team">${t===view?'Yours':'Rival'}</span><span class="return-chips">${crew.filter(u=>u.team===t).map(u=>{
  const out=paid&&u.deployments>=2,waiting=paid&&E.returnTurns(state,u)>0,label=CH[u.characterId].name+' · '+returnLabel(u),badge=paid?(out?'×':E.deployCost(state,u)):(E.returnTurns(state,u)||'!');
  return `<span class="return-chip ${out?'permanent':waiting?'waiting':''}" data-return-id="${u.id}" role="img" aria-label="${esc(label)}" title="${esc(label)}"><span aria-hidden="true">${robot(u.characterId,t,28)}<b>${badge}</b></span></span>`;
 }).join('')||'<span class="return-none">All in play</span>'}</span></span>`).join('')}</span></button>`;
 host.querySelector('button').onclick=showReturns;
}
function reserveReason(u,canAct){
 if(u.deployments>=2)return 'This unit has used both lives.';
 if(u.team!==viewTeam())return 'Rival reserve';
 if(E.returnTurns(state,u)>0)return 'Available on your next turn';
 if(!canAct)return 'Wait for your turn';
 if(!E.deploymentHexes(state,u).length)return 'Free a home hex to deploy';
 const missing=E.deployCost(state,u)-state.players[u.team].energy;
 return missing>0?'Need '+missing+' more energy':'Deploys at full health into your home zone';
}
function showReturns(initialGroup='yours',returnTo=''){if(shut('more'))return;return lessonView(drawReturns,initialGroup,returnTo)}
function drawReturns(initialGroup,returnTo){
 const crew=returningCrew(),view=viewTeam(),paid=state.deploymentMode==='paid',canAct=humanTurn();
 const teams=['rival','yours'].map(key=>{
  const own=key==='yours',team=own?view:E.other(view);
  return {key,team,own,name:own?'Your crew':'Rival crew',members:crew.filter(u=>u.team===team)};
 });
 let active=initialGroup==='rival'?'rival':'yours';
 if(!paid&&!teams.find(t=>t.key===active).members.length)active=teams.find(t=>t.members.length)?.key||active;
 const energy=state.players[view].energy;
 const tab=({key,name,members})=>`<button type="button" class="rv-tab" role="tab" id="rv-tab-${key}" data-rv-tab="${key}" aria-controls="rv-list-${key}" aria-selected="${active===key}">${name}<b>${members.length}</b></button>`;
 const entry=(u,own)=>{
  const c=CH[u.characterId],out=paid&&u.deployments>=2,price=paid&&!out?E.deployCost(state,u):null;
  const life=!paid?returnLabel(u):out?'Permanently out':u.deployments?'Final life':'Two lives';
  const fullLabel=['Inspect '+c.name,life,price!=null&&price+' energy'].filter(Boolean).join(', ');
  const art=crewCard(c,price,rarityLabel('unit',c.id),null,u.training?.level||0);
  const inspectButton=`<button type="button" class="rv-inspect${paid?'':' return-row'}" data-return-inspect="${esc(u.id)}" aria-label="${esc(fullLabel)}">
    ${art}${paid?'':'<strong class="sr-only">'+esc(c.name)+'</strong>'}
    <small class="rv-lives" data-user-text>${paid&&!out?'<i aria-hidden="true"></i>':''}${esc(life)}</small>
   </button>`;
  let action='';
  if(out)action='<span class="reserve-reason sr-only">This unit has used both lives.</span>';
  else if(own&&paid){
   const ready=canAct&&E.canDeploy(state,u),verb=u.deployments?'Redeploy':'Deploy';
   const why=ready?'':reserveReason(u,canAct);
   const caption=why==='Available on your next turn'?'Ready next turn':why==='Free a home hex to deploy'?'Free a home hex':why==='Wait for your turn'?'Rival turn':why;
   action=`<button type="button" class="rv-deploy" data-deploy="${esc(u.id)}" ${ready?'':'disabled'} aria-label="${esc(verb+' '+c.name+' for '+price+' energy. '+(ready?'Choose a home hex':why))}">
     ${ready?verb+'<span class="sr-only"> '+price+'</span>':'<span class="reserve-reason">'+esc(caption)+'</span>'}
    </button>`;
  }
  return `<div class="rv-entry${paid?' return-row':''}${out?' rv-out':''}" ${paid?'data-reserve-id="'+esc(u.id)+'"':''}>${inspectButton}${action}</div>`;
 };
 const panel=({key,team,own,members})=>`<section class="rv-team return-roster-team ${key}" data-return-roster-team="${team}" id="rv-list-${key}" role="tabpanel" aria-labelledby="rv-tab-${key}" ${active===key?'':'hidden'}>
   <div class="rv-grid" data-count="${members.length}">${members.map(u=>entry(u,own)).join('')||'<p class="rv-empty" data-user-text>All crew are in play.</p>'}</div>
  </section>`;
 const harbor=`<svg class="rv-harbor" aria-hidden="true" viewBox="0 0 360 94" preserveAspectRatio="none">
  <path fill="#284958" d="M0 0H360V94H0Z"/>
  <path fill="#417075" d="M0 14L79 33 68 46 110 65 161 83H0ZM360 12L311 35 287 49 235 68 249 79H360Z"/>
  <circle fill="#e9b66f" opacity=".28" cx="46" cy="40" r="27"/><circle fill="#ffdc96" cx="46" cy="40" r="19"/>
  <path fill="#203644" d="M0 27L25 43 36 47 61 50 83 56 105 69H0ZM360 26L311 37 325 45 294 48 261 57 220 74H360Z"/>
  <path fill="#437876" d="M0 57L86 65 122 58 214 62 257 59 360 54V94H0Z"/>
  <path fill="#76a19a" d="M80 65L137 63 91 68 109 71 54 69ZM205 68L299 57 264 65 310 67 221 71ZM330 61L356 58 344 61Z"/>
  <path fill="#ffcf83" d="M29 60L63 61 43 64 58 65 42 66 29 64 45 63ZM32 69L62 68 41 71Z"/>
  <path fill="#122d37" d="M0 49L13 41 17 24 19 39 24 32 24 45 37 54 55 58H0ZM346 39L352 21 358 38 360 34V56L321 58 339 49ZM0 70L77 77 54 75 101 74 136 83 200 78 296 69 253 79 325 74 360 66V94H0Z"/>
  <path fill="#173541" d="M285 36H295V42L304 62 283 66 287 43Z M281 35L290 27 299 35Z"/>
  <path fill="#ffdf96" d="M287 36H293V41H287ZM269 65L307 62 294 65Z"/>
  <path fill="#d5633d" d="M293 44L299 54 287 56 288 50ZM52 59Q60 49 58 34Q76 44 79 60L70 57Z"/>
  <path fill="#ffe6ac" d="M44 59L56 39 51 58Z M72 20L74 17 75 20 78 21 75 22 74 25 73 22 69 21Z M262 24L263 21 264 24 266 25 264 26 263 28 262 26 260 25Z"/>
  <path fill="#162d37" d="M37 61L87 60 76 66 49 67ZM58 33L59 62H57Z"/>
  <path stroke="#cf9a5a" stroke-width="1.5" fill="none" d="M0 6Q95 15 180 6Q289 15 360 5"/>
 </svg>`;
 const caption=paid?`<span data-user-text class="rv-energy" aria-label="Your energy ${energy} of ${turnBudget(view)}">Energy <b>${energy} / ${turnBudget(view)}</b></span>`:'<span data-user-text>Return at full health</span>';
 modal(`${closeButton()}<div class="rv-mast">${harbor}<h2 data-user-text>${paid?'Reserves':'Recovery'}</h2>${caption}</div>
  <div class="rv-tabs" role="tablist" aria-label="Off-board crew">${teams.map(tab).join('')}</div>
  <div class="rv-manifest">${teams.sort((a,b)=>Number(b.key===active)-Number(a.key===active)).map(panel).join('')}</div>
  <p class="rv-hint" data-user-text>${paid?'Tap a card to inspect it.':'Crew return to a free home hex on your turn.'}</p>`,
  'returns-modal match-sheet standard-sheet page-sheet reserve-journal rv-sheet'+(paid?' rv-paid':' rv-recovery'));
 const root=$('.rv-sheet'),manifest=root.querySelector('.rv-manifest');
 wireClose();
 for(const tab of root.querySelectorAll('[data-rv-tab]'))tab.onclick=()=>{
  if(active===tab.dataset.rvTab)return;
  active=tab.dataset.rvTab;
  for(const el of root.querySelectorAll('[data-rv-tab]')){
   el.setAttribute('aria-selected',String(el===tab));el.tabIndex=el===tab?0:-1;
  }
  for(const list of manifest.children)list.hidden=list.id!=='rv-list-'+active;
  manifest.scrollTop=0;
 };
 for(const el of root.querySelectorAll('[data-deploy]'))el.onclick=()=>{
  const id=el.dataset.deploy,u=state.units[id];if(!u||u.team!==view||!canAct||!E.canDeploy(state,u))return;
  closeModal();selectDeploy(id);
 };
 for(const el of root.querySelectorAll('[data-return-inspect]')){
  const id=el.dataset.returnInspect;
  if(id===returnTo){el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});}
  el.onclick=()=>{
   inspect(id);
   const back=document.createElement('button');back.className='secondary reserve-back';back.textContent=paid?'← Back to reserves':'← Back to returning crew';
   back.onclick=()=>{closeModal();showReturns(active,id);};
   const scenic=$('.regal-detail-popup,.fc-detail');
   if(scenic){
    const close=scenic.querySelector('[data-close]');
    close.classList.add('reserve-back');close.textContent='←';close.setAttribute('aria-label',paid?'Back to reserves':'Back to returning crew');close.onclick=back.onclick;
   }else $('.modal').append(back);
  };
 }
}
const shownText=d=>E.isAssault(state)&&d.assaultText?d.assaultText:d.text;
const name=id=>CH[E.entity(state,id)?.characterId]?.name||id?.split(':')[1]||'';
const teamName=t=>t==='S'?'Your crew':'Rival crew';
const humanTurn=()=>!replay&&(onlineEnabled?onlineStatus!=='stale'&&onlineStatus!=='expired'&&onlineView?.phase==='playing'&&state.activeTeam===onlineView.you&&!transport()?.session?.pending&&!transport()?.sending:state.mode==='local'||state.activeTeam==='S')&&!busy&&!modalOpen&&state.phase==='actions'&&!tutorial?.waiting&&!tutorial?.intro;
const cardDef=id=>state.collectionRules?E.matchCardDefinition(state,id):CA[state.cardInstances[id]?.definitionId];
const hasSelection=()=>!!selectedCard||mode!=='printed';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svgIcon=(id,cls='')=>icon(id).replace('<svg ',`<svg class="${cls}" `);
const TEAM={S:{fill:'#3dafa5',dark:'#267e7d',light:'#cdeee6'},N:{fill:'#df785e',dark:'#ad4c3e',light:'#f9d9cd'}};
// Keyword help also runs in a MutationObserver after the draw has returned.
const activeTerms=createKeywords(content);
let lessonTerms;
function currentTerms(){
 if(!content.familyVersion||state?.familyVersion===1)return activeTerms;
 return lessonTerms??=E.withLegacy(()=>createKeywords(C));
}
const keywords={
 get glossary(){return currentTerms().glossary},
 parts:(...args)=>currentTerms().parts(...args),
 html:(...args)=>currentTerms().html(...args)
};
const linkify=text=>keywords.html(typeof text==='string'?text.replace(/\bBuild a Arc Turret\b/g,'Build an Arc Turret'):text);
const keywordHelp=installKeywordHelp(keywords);
const factionOfDef=d=>d.kind==='signature'?CH[d.actor]?.faction:d.faction||null;
const rarityShapes={
 circle:'<circle cx="12" cy="12" r="8.4"/>',
 shield:'<path d="M12 2.6 21 6v5.8c0 4.5-3.6 7.5-9 9.9-5.4-2.4-9-5.4-9-9.9V6Z"/>',
 diamond:'<path d="M12 1.9 22.2 12 12 22.1 1.8 12Z"/>',
 hex:'<path d="m12 1.9 9 5.1v10l-9 5.1-9-5.1V7Z"/>',
 crown:'<path d="m2 6 5.5 4L12 3.5l4.5 6.5L22 6l-2.1 12H4.1ZM5.2 21h13.6" stroke-linecap="round"/>'
};
function rarityAttrs(kind,id){const r=getRarityMeta(kind,id);return r?' data-relay-rarity="'+r.id+'" data-rarity-shape="'+r.shape+'"':'';}
function rarityLabel(kind,id){return getRarityMeta(kind,id)?.label||'';}
function rarityBadge(kind,id,compact=false){
 const r=getRarityMeta(kind,id);if(!r)return '';
 return `<span class="rarity-badge ${compact?'rarity-compact':''}" data-rarity="${r.id}" title="${r.label} rarity"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${rarityShapes[r.shape]}</svg><span${compact?' class="sr-only"':''}>${r.label}</span></span>`;
}
// Approved painted faces are limited to the ten neutral cards. Crew and other factions stay on their current art.
const paintedNeutralIds=new Set(['cmd_dash','cmd_strike','cmd_shove','cmd_swap','cmd_guard','cmd_mark','cmd_bolt','cmd_repair','cmd_cleanse','cmd_jam']);
const paintedFace=d=>paintedNeutralIds.has(d.id)||waveCardIds.has(d.id);
const paintedMark=d=>paintedFace(d)?' data-painted-neutral'+(waveCardIds.has(d.id)?' data-painted-faction-card':''):'';
const paintedURL=d=>paintedFace(d)?'foliage-atmosphere/'+d.id+'.svg':null;
const paintedCost=(d,cost)=>cost===d.energy?'':`<span class="painted-neutral-cost" aria-hidden="true">${inkIcon('energy',16)}${cost}</span>`;
const cardFaceStyle=(d)=>{const p=quietOrderPalette(factionOfDef(d)||'neutral');return '--roc-paper:'+p.background+';--roc-ink:'+p.ink+';';};
// Simple information hierarchy: one identity line per faction/unit, one defining rule per unit, exact rules on demand.
// Shared faction counters (Charge, Acorns) are shown only while the content still defines them.
const factionIdentity=f=>f?.identity||f?.tagline||'',factionRules=f=>f?.points?.length?f.points:f?.description?[f.description]:[],unitIdentity=c=>c?.identity||c?.role||'';
const sharedRes=fid=>{const f=faction(fid);return f?.resource&&f.cap>0?f.resource:null;};
const facKicker=f=>(f.species+(f.mechanic?' · '+f.mechanic:'')).toUpperCase();
const plateRule=c=>{const r=definingRule(c);return r?`<span class="plate-rule"><b>${esc(r.name)}</b> ${linkify(ruleLine(r))}</span>`:'';};
const definingRule=c=>c?.isGeneral?c.ability:c?.passive||null,ruleLine=r=>r?(r.short||tidyPoints(r.points||[]).find(p=>!/^once per turn:.*energy/i.test(p))||r.text||''):'';
function factionCounter(t){const acorns=FamilyHUD.acorns(state,t);if(acorns)return acorns;const p=state.players[t],fid=p.faction,foes=E.alive(state,E.other(t));
 if(fid==='frost'){const fz=foes.filter(u=>E.frozen(state,u)).length;return {ico:'frozen',n:fz,max:'',label:'Frozen enemy crew',long:foes.filter(u=>u.chill).length+' Chilled · '+fz+' Frozen'};}
 if(fid==='aliens'){const n=foes.reduce((s,u)=>s+(u.spores||0),0);return {ico:'spore',n,max:'',label:'Spores on enemy crew',long:n+' Spores seeded'};}
 const r=sharedRes(fid);if(r&&p.resource!=null){const f=faction(fid);return {ico:fid==='robots'?'charge':'acorn',n:p.resource,max:'/'+f.cap,label:r,long:p.resource+' / '+f.cap+' '+r};}
 return null;}
// What a card may target, read from its effect: the restriction a player needs before tapping it.
const REACH_BY_HANDLER={siphon:'enemy',heal:'ally',shield_self:'self',intercept:'ally',link_line:'ally',reel_in:'unit',mark_many:'enemy',pulse:'enemy',scatterburst:'hex',primer:'enemy',ricochet:'enemy',consume_signal:'enemy',move:'self',snatch:'self',grapple:'enemy',repulsor:'enemy',lunge:'enemy',backstep:'enemy',damage:'enemy',push:'enemy',swap:'ally',cleanse:'ally',emp:'hex',build:'hex'};
function cardReach(d){const e=d?.effect||{},kind=e.handler==='spell'?e.target:REACH_BY_HANDLER[e.handler];if(!kind)return null;
 const n=kind==='self'?(e.handler==='spell'&&e.range&&(e.ops||[]).some(o=>/^(team|area)|Each|All$/.test(o.type))?e.range:null):e.range||(['lunge','repulsor','backstep','damage','push'].includes(e.handler)?1:null);
 const word={enemy:'Enemy',ally:'Ally',allyOther:'Other ally',hex:'Hex',self:'Self',path:'Path',unit:'Any unit'}[kind]||'Target';
 return {kind,n,word,short:word+(n?' '+n:''),long:kind==='self'?(n?'Self · area within '+n:'Self'):word+(n?(n===1?' adjacent':' within '+n):'')};}
const reachHTML=d=>{const r=cardReach(d);return r?`<span class="card-reach r-${r.kind}" title="${esc(r.long)}"><i aria-hidden="true">${inkIcon(r.kind==='self'?'ready':r.kind==='hex'?'build':'range',11)}</i><span class="rw">${esc(r.word)}</span>${r.n?`<b>${r.n}</b>`:''}</span>`:'';};
const statChips=(hp,max,mv,atk,rng)=>`<span class="unit-stats"><span class="stat hp" data-kw="health" role="button" tabindex="0" aria-label="Explain health" title="Health">${svgIcon('heart')}${hp}${max!=null&&max!==hp?'/'+max:''}</span><span class="stat mv" data-kw="move" role="button" tabindex="0" aria-label="Explain Move" title="Move: hexes per basic Move">${svgIcon('move')}${mv}</span><span class="stat atk" data-kw="jab" role="button" tabindex="0" aria-label="Explain Attack" title="Attack damage">${svgIcon('jab')}${atk}</span><span class="stat rng" data-kw="range" role="button" tabindex="0" aria-label="Explain range" title="Attack range">${svgIcon('range')}${rng}</span></span>`;
const viewTeam=()=>onlineEnabled&&onlineView?onlineView.you:state.mode==='local'?state.activeTeam:'S';
// The command surface belongs to the viewer, even while the rival acts. Only replay follows the active team.
const battleHudTeam=()=>replay?state.activeTeam:viewTeam();
const battleHudAbility=g=>{const a=g&&CH[g.characterId]?.ability;if(!a)return null;return {...a,energy:g.training?.stats?.['ability.energy']??a.energy};};
function statusTags(u){const tags=[];if(state.deploymentMode==='paid'&&!u.isGeneral&&u.position)tags.push(['lives',u.deployments===2?'Final life':'1 paid return available','deploy']);if(u.chill)tags.push(['chill',u.chill+' / 3 Chill','chill']);if(E.frozen(state,u))tags.push(['frozen','Frozen','frozen']);if(E.warmed(state,u))tags.push(['warm','Warm','warm']);if(u.shield)tags.push(['shield','◇ '+u.shield+' shield','shield']);if(u.spores)tags.push(['spore',u.spores+' Spores','spores']);if(u.position&&E.rooted(state,u))tags.push(['root','Rooted','root']);if(u.mark)tags.push(['mark','Marked','mark']);if(u.power)tags.push(['power','Power +'+u.power,'power']);if(u.momentum)tags.push(['momentum','Momentum +1','momentum']);if(u.evolved)tags.push(['evolved','Evolved','evolve']);if(u.position&&E.surrounded(state,u,E.other(u.team)))tags.push(['surround','Surrounded','surround']);if(!u.position)tags.push(['out',returnLabel(u),state.deploymentMode==='paid'&&u.deployments===0?'deploy':'ko']);return '<span class="status-tags">'+tags.map(([c,l,k])=>`<span class="tag ${c}" data-kw="${k}" role="button" tabindex="0">${esc(l)}</span>`).join('')+'</span>';}
function unitPlate(u,withInfo=true){const c=CH[u.characterId],enemy=u.team!==viewTeam();return `<div class="unit-plate ${enemy?'enemy':''}"><span class="plate-art">${robot(c.id,u.team,58)}</span><div class="plate-main"><strong>${u.isGeneral?'♛ ':''}${c.name}</strong><span class="plate-role">${enemy?'Rival · ':''}${esc(unitIdentity(c))}</span>${statChips(!u.position&&state.deploymentMode==='paid'&&u.deployments<2?E.unitMaxHealth(u):u.health,E.unitMaxHealth(u),u.position?E.moveRange(state,u):E.speed(u),E.jabPower(u),E.jabRange(u))}${plateRule(c)}${statusTags(u)}</div>${withInfo?`<button class="plate-info" id="inspect-selected" title="All abilities and personal spells">${CH[u.characterId].name} · Info</button>`:''}</div>`;}
const COACH=[
 'Tap one of <b>your units</b> — they’re at the bottom of the board with <b>teal health badges</b>.',
 'Tap a <b>white hex</b> to move or a <b>red enemy</b> to attack. Hold a red enemy to preview damage.',
 'Now tap a <b>card</b> in your hand. Bold game terms explain themselves when tapped.',
 'Out of energy or ideas? Press <b>End turn</b>. Next turn you get +1 energy (up to 6) and draw back to 5 cards.',
 '<b>Enemy reach</b> estimates movement and basic attacks. Cards and obstacles can change the outcome.'
];
function saveSettings(){const {activeDeck,...prefs}=settings;if(typeof tutorialReturn!=='undefined'&&tutorialReturn)prefs.threat=tutorialReturn.threat;writeSettings(prefs);}
function coachStep(n){if(starterTrial||state.boardTest||state.practiceSession)return;if((settings.coach??0)===n){settings.coach=n+1;saveSettings();}}
function renderCoach(){if(state.practiceSession||tutorial||!School.enabled()||onlineEnabled||scene||replay){$('#coach').hidden=true;return;}const host=$('#coach'),i=settings.coach??0;const fits=[!hasSelection(),mode==='step'&&!!actorId,!hasSelection()||!!selectedCard,!hasSelection(),!hasSelection()][i];const show=!starterTrial&&!state.boardTest&&i<COACH.length&&fits&&!tutorial&&!scene&&!replay&&humanTurn()&&state.phase==='actions';host.hidden=!show;if(show){host.innerHTML='<b>Tip '+(i+1)+'/'+COACH.length+'</b> · '+COACH[i]+'<button aria-label="Hide tips" title="Hide tips">×</button>';host.querySelector('button').onclick=()=>{settings.coach=99;saveSettings();renderCoach();};}}
// Beginner tips share the one guidance line instead of opening another panel.
function renderInstructionTip(){const line=$('#instruction');line.title=line.textContent;const i=settings.coach??0;if($('#coach').hidden||selectedAction||line.classList.contains('warn')||!state.players[state.activeTeam].energy||onlineEnabled)return;if(i===0&&state.deploymentMode==='paid'&&E.units(state).some(u=>u.team===state.activeTeam&&E.canDeploy(state,u)))return;const tips=['Choose unit or card.','Tap a pale hex to move.','Hold a card to read its full effect.','Tap Enemy reach to check danger.','End turn refills energy and your hand.'];if(tips[i])line.textContent=tips[i];}
function threatCells(){const viewer=viewTeam(),map=C.maps.find(m=>m.id===state.mapId),cells=E.cells(state),crate=p=>E.blocked(state,p),out=new Set();for(const u of E.alive(state,E.other(viewer))){if(!u.position)continue;const mv=E.moveRange(state,u),stands=cells.filter(c=>E.dist(c,u.position)<=mv&&!crate(c)&&E.homeAllowed(state,u,c));for(const c of cells)if(!crate(c)&&stands.some(s=>E.dist(s,c)<=E.jabRange(u)))out.add(E.key(c));}return out;}
function toast(text,kind=''){$('#toast').classList.toggle('reach-note',kind==='threat');$('#toast').classList.toggle('undo-note',kind==='undo');$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('show'),3000);}
const audio=createAudio(()=>settings);
// ---- motion, reactions and voices ------------------------------------------------
const NS='http://www.w3.org/2000/svg';
const svgEl=(tag,attrs={},html='')=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(html)e.innerHTML=html;return e;};
const LINES={
 frost:{hurt:['Cracks in the ice!','Keep your cool.'],cheer:['A chilling finish.','Stay frosty.'],start:['Winter has arrived.','The freezer is open.'],turn:['Choose your cold front.','A little more frost.'],win:['The garden sleeps in snow.'],lose:['We will return with winter.']},
 robots:{hurt:['Armor breach!','Recalibrating…','That left a dent.','Shields! Shields!'],cheer:['Target offline.','Efficient.','Circuit holds.'],start:['Systems online.','Formation ready.'],turn:['Awaiting orders.','Your move, commander.','Power is up.'],win:['Victory protocol.'],lose:['Shutting… down…']},
 aliens:{hurt:['Sssss!','You will regret that.','The Bloom remembers.'],cheer:['Consumed.','Spread the bloom.','Delicious.'],start:['The Bloom awakens.','We hunger.'],turn:['Spread, children.','Your move, little one.'],win:['All will bloom.'],lose:['We… will… return…']},
 squirrels:{hurt:['Hey! My acorns!','Ow, ow, ow!','Not the tail!'],cheer:['Nuts to you!','Scurry home!','Ha! Gotcha.'],start:['Paws ready!','For the Oak!'],turn:['Your move, quick paws.','Let’s flank ’em.'],win:['The Oak stands!'],lose:['Retreat to the burrow!']}
};
const pick=a=>a[Math.floor(Math.random()*a.length)];
let lastSay=0;
function say(team,kind,force=false){const g=E.general(state,team);if(!g?.position||!settings.motion||REDUCE_MQ.matches)return;const now=Date.now();if(!force&&now-lastSay<2600)return;lastSay=now;const f=CH[g.characterId].faction,text=pick(LINES[f]?.[kind]||['…']),{x,y}=xy(g.position),top=boardDirection()*g.position.r<0,w=Math.max(70,text.length*7.4+26),by=top?y+65:y-109;const b=svgEl('g',{class:'bubble','pointer-events':'none',transform:`translate(${x} ${by})`},`<rect x="${-w/2}" y="-15" width="${w}" height="28" rx="14" fill="#fbf4e4" stroke="#102225" stroke-width="2.6"/><path d="${top?'M-7 -15l7 -10 7 10':'M-7 13l7 10 7-10'}" fill="#fbf4e4" stroke="#102225" stroke-width="2.6" stroke-linejoin="round"/><path d="${top?'M-6 -13h12':'M-6 11h12'}" stroke="#fbf4e4" stroke-width="4"/><text y="5" text-anchor="middle" font-size="12.5" fill="#273f43" class="disp">${esc(text.toUpperCase())}</text>`);$('#effects').append(b);b.animate([{opacity:0,transform:`translate(${x}px,${by+8}px) scale(.6)`},{opacity:1,transform:`translate(${x}px,${by}px) scale(1.05)`,offset:.12},{opacity:1,transform:`translate(${x}px,${by}px) scale(1)`,offset:.2},{opacity:1,offset:.85},{opacity:0,transform:`translate(${x}px,${by-6}px) scale(.95)`}],{duration:2400,easing:'ease-out'}).onfinish=()=>b.remove();}
function screenPoint(p){const svg=$('#board'),m=svg.getScreenCTM(),v=xy(p),pt=svg.createSVGPoint();pt.x=v.x;pt.y=v.y;const r=pt.matrixTransform(m);return {x:r.x,y:r.y};}
function burst(p,color,n=8,r=30,dur=520,delay=0){const {x,y}=xy(p),g=svgEl('g',{'pointer-events':'none'});for(let i=0;i<n;i++){const a=i/n*Math.PI*2+Math.random()*.4,d=r*(.75+Math.random()*.5),c=svgEl('circle',{cx:x,cy:y-6,r:3+Math.random()*2.5,fill:color,stroke:'#102225','stroke-width':1.5});g.append(c);c.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d}px) scale(.3)`,opacity:0}],{duration:dur,delay,easing:'cubic-bezier(.1,.7,.3,1)',fill:'both'});}$('#effects').append(g);setTimeout(()=>g.remove(),dur+delay+50);}
function glints(p,color,delay=0,size=38){
 const {x,y}=xy(p),c=svgEl('g',{'pointer-events':'none',fill:color},Array.from({length:8},(_,i)=>`<path transform="rotate(${45*i} ${x} ${y})" d="M${x} ${y-size-6}l2 8 -2 5 -2 -5Z"/>`).join(''));
 $('#effects').append(c);c.style.transformOrigin=`${x}px ${y}px`;
 c.animate([{opacity:.98,transform:'scale(.55)'},{opacity:0,transform:'scale(1.25)'}],{duration:520,delay,easing:'ease-out',fill:'both'});
 setTimeout(()=>c.remove(),600+delay)
}
function impact(p,delay){const {x,y}=xy(p),s=svgEl('g',{'pointer-events':'none',transform:`translate(${x} ${y-8})`},`<path d="m0-22 6 12 13-4-8 11 11 8-13 1 1 13-10-9-10 9 1-13-13-1 11-8-8-11 13 4z" fill="#fff4c2" stroke="#102225" stroke-width="2.4" stroke-linejoin="round"/>`);s.style.opacity=0;$('#effects').append(s);s.animate([{opacity:0,transform:`translate(${x}px,${y-8}px) scale(.2) rotate(-20deg)`},{opacity:.86,transform:`translate(${x}px,${y-8}px) scale(.8) rotate(0deg)`,offset:.3},{opacity:0,transform:`translate(${x}px,${y-8}px) scale(.8) rotate(10deg)`}],{duration:380,delay,easing:'ease-out',fill:'both'});setTimeout(()=>s.remove(),delay+420);}
// Attack telegraph: the attacker glows, a dashed aim line runs to the target, and a reticle locks on before the hit lands.
function aim(from,to,team,delay,hold){const a=xy(from),b=xy(to),mine=team===viewTeam(),c=mine?'#ffd34d':'#ff6b4a',dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,sx=a.x+ux*24,sy=a.y-10+uy*24,ex=b.x-ux*30,ey=b.y-10-uy*30,ang=Math.atan2(uy,ux)*180/Math.PI;
 const g=svgEl('g',{'pointer-events':'none',class:'aim'},`${len>60?`<path d="M${sx} ${sy}L${ex} ${ey}" stroke="#102225" stroke-width="8" stroke-linecap="round"/><path d="M${sx} ${sy}L${ex} ${ey}" stroke="${c}" stroke-width="4.5" stroke-dasharray="10 8" stroke-linecap="round" class="aim-line"/><path d="M0-8 12 0 0 8z" transform="translate(${ex} ${ey}) rotate(${ang})" fill="${c}" stroke="#102225" stroke-width="2.4" stroke-linejoin="round"/>`:''}<g transform="translate(${b.x} ${b.y-10})"><path d="M0-36v13M0 23v13M-36 0h13M23 0h13" stroke="#102225" stroke-width="7" stroke-linecap="round"/><path d="M0-36v13M0 23v13M-36 0h13M23 0h13" stroke="#ff5a3c" stroke-width="3.4" stroke-linecap="round"/></g>`);
 g.style.opacity=0;$('#effects').append(g);g.animate([{opacity:0},{opacity:.72,offset:.15},{opacity:.63,offset:.5},{opacity:0}],{duration:hold,delay,fill:'both'});const rt=g.lastElementChild;rt.animate([{transform:`translate(${b.x}px,${b.y-10}px) scale(1.6) rotate(-30deg)`},{transform:`translate(${b.x}px,${b.y-10}px) scale(1) rotate(0deg)`,offset:.35},{transform:`translate(${b.x}px,${b.y-10}px) scale(1)`}],{duration:hold,delay,fill:'both',easing:'ease-out'});setTimeout(()=>g.remove(),delay+hold+40);}
// Caption over the board naming who attacked whom and for how much. Shown for both sides, motion or not.
let captionTimer=0,animEndAt=0,animK=1,botRush=false,botFresh=true,botReadyAt=0,botGo=null,recap=null,recapTimer=0;
function actionCaption(command,prev,next){
 const ev=next.events||[],damage=ev.filter(e=>e.type==='damage'&&e.unitId!==e.sourceId&&e.amount>0);
 const el=$('#action-caption'),play=ev.find(e=>e.type==='play'),special=ev.find(e=>e.type==='general');
 // Stampede already reports each struck unit in the ultimate result.
 if(!el||(!damage.length&&!play&&!special)||ev.some(e=>e.type==='ultimateStampede'))return;
 const src=damage[0]?.sourceId||play?.actorId||special?.actorId||command.actorId;
 const unit=E.entity(next,src)||E.entity(prev,src);
 if(!unit)return;
 const mine=unit.team===viewTeam(),byTarget=new Map();
 for(const e of damage)byTarget.set(e.unitId,(byTarget.get(e.unitId)||0)+e.amount);
 const ko=new Set(ev.filter(e=>e.type==='ko'||e.type==='buildingDestroyed').map(e=>e.unitId));
 const card=CA[play?.cardId]||CA[prev.cardInstances?.[command.cardId]?.definitionId];
 const verb=card?.name||special&&CH[unit.characterId]?.ability?.name||
   (command.action==='jab'||ev.some(e=>e.type==='basic'&&e.mode==='jab')?'Attack':unit.isBuilding?'Fire':'Hit');
 const sorted=[...byTarget].sort(([a,x],[b,y])=>Number(ko.has(b))-Number(ko.has(a))||y-x);
 const [target,n]=sorted[0]||[];
 const outcome=target?esc(name(target))+' <strong>−'+n+(ko.has(target)?' KO':'')+'</strong>'+(sorted.length>1?' +'+(sorted.length-1)+' more':''):'';
 const portrait=unit.isBuilding?Field.boardBuilding(unit.characterId,unit.team,30):Field.crewPortrait(unit.characterId);
 el.innerHTML='<span class="fc-source" aria-hidden="true">'+portrait+'</span><span class="fc-summary"><b>'+esc(CH[unit.characterId]?.name||name(src))+' · '+esc(verb)+'</b>'+(outcome?'<span>'+outcome+'</span>':'')+'</span>';
 el.className='action-caption '+(mine?'mine':'theirs')+' show';
 el.hidden=false;
 clearTimeout(captionTimer);
 captionTimer=setTimeout(hideCaption,mine?1800:2750);
}
// Use the existing combat report slot. Keep the turn recap available after the notice.
function ultimateNotice(line,onShow){
 const snapshot=state, deadline=performance.now()+6000;
 // Leave room for the turn ribbon, the ability name and the preceding damage summary.
 function present(){
  if(snapshot!==state||modalOpen||document.hidden||performance.now()>deadline)return;
  if($('#ufx-air,.ufx-still,#match-turn-note,#action-caption.show:not([hidden])')){
   setTimeout(present,120);return;
  }
  const el=$('#action-caption');
  clearTimeout(captionTimer);
  el.textContent=line;
  el.className='action-caption mine ultimate-notice show';onShow?.();
  el.hidden=false;
  captionTimer=setTimeout(hideCaption,3000);
 }
 setTimeout(present,120);
}
// Shown on the player's own turn, when there is time to read it.
function showFirstTip(){
 if(tutorial||scene||replay||onlineEnabled||!School.enabled()||!state.ultimates||state.phase!=='actions'||state.mode!=='solo'||state.activeTeam!=='S')return
 const tip=firstTip(E,state,School.seen())
 if(tip)ultimateNotice(tip.text,()=>School.mark(tip.key))
}
function hideCaption(){
 clearTimeout(captionTimer);
 const el=$('#action-caption');
 if(el){el.hidden=true;el.classList.remove('show');}
}
function projectile(from,to,kind,delay,actor){const a=xy(from),b=xy(to),arrow=actor==='flint'||actor==='dart',art=arrow?'<path d="M-17 -3L-10 0L-17 3L-13 0Z" fill="#59deb0"/><path d="M-12 0H8" stroke="#643319" stroke-width="4"/><path d="M-12 -1H8" stroke="#ffd96c" stroke-width="2"/><path d="M4 -4L15 0L4 4Z" fill="#fff6c4" stroke="#805324"/>':kind==='frost'?'<path d="M0 -12V12M-10 -6L10 6M-10 6L10 -6" stroke="#277ca7" stroke-width="5"/><path d="M0 -12V12M-10 -6L10 6M-10 6L10 -6" stroke="#dfffff" stroke-width="3"/><path d="M0 -6L6 0L0 6L-6 0Z" fill="#79eaff" stroke="white"/>':kind==='aliens'?'<circle r="7" fill="#b6f0a2" stroke="#102225" stroke-width="2.2"/><circle r="3" cx="-2" cy="-2" fill="#fff" opacity=".7"/>':kind==='squirrels'?'<g transform="translate(-9 -9) scale(.75)">'+inkIcons.acorn+'</g>':'<path d="m3-10-9 11h6l-3 9 9-11h-6z" fill="#ffe27a" stroke="#102225" stroke-width="2" stroke-linejoin="round"/>',g=svgEl('g',{'pointer-events':'none'},art),mx=(a.x+b.x)/2,my=Math.min(a.y,b.y)-40-Math.hypot(b.x-a.x,b.y-a.y)*.15;g.style.opacity=0;$('#effects').append(g);const kf=[];for(let i=0;i<=10;i++){const t=i/10,x=(1-t)*(1-t)*a.x+2*(1-t)*t*mx+t*t*b.x,y=(1-t)*(1-t)*(a.y-20)+2*(1-t)*t*my+t*t*(b.y-10);kf.push({transform:`translate(${x}px,${y}px) rotate(${arrow?Math.atan2((1-t)*(my-a.y+20)+t*(b.y-10-my),(1-t)*(mx-a.x)+t*(b.x-mx))*180/Math.PI:t*540}deg)`,opacity:1});}g.animate(kf,{duration:300,delay,fill:'both',easing:'ease-in'});setTimeout(()=>g.remove(),delay+320);return 300;}
function ghostKO(id,prev,delay){const u=prev.units[id]||prev.buildings?.[id];if(!u?.position)return;const {x,y}=xy(u.position),g=svgEl('g',{'pointer-events':'none'},(prev.units[id]?Field.figure(u.characterId,frontView(u)):Field.boardBuilding(u.characterId,u.team,58).replace('<svg ','<svg x="-29" y="-33" ')));g.style.transform=`translate(${x}px,${y}px)`;$('#effects').append(g);g.animate([{transform:`translate(${x}px,${y}px)`,opacity:1,filter:'brightness(1)'},{transform:`translate(${x}px,${y-10}px) rotate(-8deg) scale(1.05)`,opacity:1,filter:'brightness(2.2)',offset:.25},{transform:`translate(${x}px,${y-40}px) rotate(14deg) scale(.4)`,opacity:0,filter:'brightness(3)'}],{duration:620,delay,fill:'both',easing:'ease-in'});setTimeout(()=>{g.remove();},delay+650);setTimeout(()=>{burst(u.position,'#e7e2d6',10,40,600);burst(u.position,'#f4c443',6,28,500);sound('ko');},delay+260);}
function hop(el,times=1,delay=0,h=16){if(!el)return;const kf=[{transform:'translate(0,0)'}];for(let i=0;i<times;i++){kf.push({transform:`translate(0,${-h}px)`,offset:(i+.5)/times});kf.push({transform:'translate(0,0)',offset:(i+1)/times});}el.animate(kf,{duration:260*times,delay,composite:'add',easing:'ease-in-out'});}
function flyCard(rect,to,fac){if(rect&&to)castCardBack(rect,screenPoint(to),fac);}
// Plays the whole command: card flight → movement → attacks → hits → knockouts → reactions.
// Derive animation endpoints from resolved orders, including secondary
// targets, intercepted hits, paired gates and units displaced by a card.
function orderMotion(command,prev,next,actor){
 const id=command.type==='play'?prev.cardInstances[command.cardId]?.definitionId:
  command.type==='general'?({mechanarch:'war',matriarch:'infection',kingbriar:'breakthrough',wintermere:'grasp'})[actor?.characterId]:
  command.type==='basic'?(command.action==='jab'?actor?.characterId:command.action):
  command.type==='structure'?(command.action==='fire'?'turret':command.action):command.type;
 const move=Action.moves.get(id);
 if(!move)return;
 const uid=command.actorId||command.unitId||command.buildingId||command.targetId;
 const old=E.entity(prev,uid)?.position,now=E.entity(next,uid)?.position;
 const origin=old||now;if(!origin)return;
 const targets=[],include=h=>{if(h&&!targets.some(t=>E.eq(t,h)))targets.push(h)};
 const ids=command.targetIds||[command.targetId];
 for(const p of command.hexes||[])include(p);
 include(command.hex);
 const before=['pull','push','swap','back','snatch'].includes(move.style);
 for(const tid of ids.filter(Boolean))include(E.entity(before?prev:next,tid)?.position||E.entity(prev,tid)?.position);
 if(['trail','portal','back'].includes(move.style))include(now);
 for(const e of next.events){
  if(!e.unitId||e.unitId===uid||!['damage','heal','shield','spore','mark','chill','root','thaw','power','freeze'].includes(e.type))continue;
  if(e.type==='damage'&&e.sourceId&&e.sourceId!==uid)continue;
  include(E.entity(before?prev:next,e.unitId)?.position||e.position||E.entity(prev,e.unitId)?.position)
 }
 if(!targets.length)include(now||origin);
 const path=[origin,...(command.path||[])];
 if(now&&!E.eq(path.at(-1),now))path.push(now);
 return {move,origin,now,uid,targets,path}
}
function showOrder(plan,start,span,finishing=false){
 const {move,uid,origin,now,targets,path}=plan,from=xy(finishing&&now?now:origin),to=targets.map(xy);
 const g=document.getElementById('unit-'+uid);
 if(g&&move.id!=='deploy'){
  const firesEarly=['shot','fan','blast','rain','arc','beam','chain','cross','bounce'].includes(move.style);
  Field.perform(g,from,to[0],start,span*(firesEarly?.46:.88),move.gesture)
 }
 Action.play(move,from,to,start,span,path.map(xy))
}
// The painted board has its own choreography. It reports when the last blow lands.
function ferryOrder(command,prev,next,cardRect,route){
 const actor=command.actorId&&(next.units[command.actorId]||prev.units[command.actorId]),plan=orderMotion(command,prev,next,actor);
 if(command.type==='play'){const d=CA[prev.cardInstances[command.cardId]?.definitionId];flyCard(cardRect,plan?.targets[0]||actor?.position,d&&factionOfDef(d));}
 const lead=next.events.find(e=>e.type==='damage'&&e.unitId!==e.sourceId),striker=lead&&(E.entity(next,lead.sourceId)||E.entity(prev,lead.sourceId));
 const end=Combat.play({drawActor:Field.unit,command,prev,next,plan,pace:animK,intent:!!striker&&striker.team!==viewTeam(),card:!!cardRect,E,xy,faction:id=>CH[id]?.faction,sound,hurt:(hits,at)=>juice(prev,next,at,hits),crew:Living.order,route,spells:Spells.forOrder({command,prev,next,E,xy})});
 if(actor&&next.units[actor.id]?.position&&next.events.some(e=>e.type==='ko'||e.type==='buildingDestroyed'))setTimeout(()=>say(actor.team,'cheer'),end+700);
 for(const tm of ['S','N']){const was=E.general(prev,tm),now=E.general(next,tm);if(was&&now&&now.health<was.health){setTimeout(()=>say(tm,'hurt',true),end+250);}}
 return end;
}
// Shared by practice, lessons, bots, campaign, rooms, ranked and replays. The
// last trail survives an end of turn or a cycled card, so a rival's final walk
// can still be read. Every other order replaces it.
function followWalk(command,prev,next){
 if(['end','cycle'].includes(command.type))return null;
 const path=Combat.walked({E,command,prev,next});
 if(path)return Field.depart(command.actorId,path);
 Field.clearRoute();return null;
}
function animateCommand(command,prev,next,cardRect){
 audio.order(command,prev,next,!settings.motion||document.body.classList.contains('reduced-motion'));
 River.order(command,prev,next,E,xy);const route=followWalk(command,prev,next);if(!settings.motion||document.body.classList.contains('reduced-motion')){route?.reach(Infinity);if(Combat.enabled())Combat.picture(Spells.forOrder({command,prev,next,E,xy}));return;}if(Combat.enabled()){try{return ferryOrder(command,prev,next,cardRect,route);}catch(err){console.warn(err);route?.reach(Infinity);Combat.reset();return 0;}}route?.reach(Infinity);const ev=next.events,actor=command.actorId&&(next.units[command.actorId]||prev.units[command.actorId]);let t=0;
 if(command.type==='play'){const d=CA[prev.cardInstances[command.cardId]?.definitionId],to=command.hex||command.targetIds?.map(id=>E.entity(next,id)?.position||E.entity(prev,id)?.position).find(Boolean)||(command.targetId&&(E.entity(next,command.targetId)?.position||E.entity(prev,command.targetId)?.position))||actor?.position;flyCard(cardRect,to,d&&factionOfDef(d));t=320*animK;sound('card');}
 const plan=orderMotion(command,prev,next,actor);
 const launch=t,style=plan?.move.style,early=['pull','push','back','snatch'].includes(style);
 if(early)t+=Math.round((style==='pull'?265:175)*animK);
 // movement (every unit that changed hex)
 let moveDur=0;for(const u of E.units(next)){const a=prev.units[u.id];if(!a?.position||!u.position||E.eq(a.position,u.position))continue;const g=document.getElementById('unit-'+u.id);if(!g)continue;let pts=[a.position];if(command.actorId===u.id&&command.path?.length&&command.type!=='travel')pts=[a.position,...command.path];if(!E.eq(pts.at(-1),u.position))pts.push(u.position);const steps=pts.length-1,forced=command.type!=='remote'&&command.actorId!==u.id,kf=[];pts.forEach((p,i)=>{const v=xy(p);if(i>0){const w=xy(pts[i-1]);kf.push({transform:`translate(${(v.x+w.x)/2}px,${(v.y+w.y)/2-(forced?5:4)}px)`,offset:(i-.5)/steps});}kf.push({transform:`translate(${v.x}px,${v.y}px)`,offset:i/steps});});kf[0].offset=0;const dur=(command.type==='travel'?420:Math.min(1250,(forced?235:345)*steps))*animK;Pond.walk(pts.map(p=>E.key(p)),t,dur,forced);Field.walk(g,pts.map(xy),t,dur,forced);g.style.transition='none';const an=g.animate(kf,{duration:dur,delay:t,easing:'ease-in-out',fill:'backwards'});an.onfinish=()=>g.style.transition='';
  if(command.type==='travel'){g.animate([{opacity:1},{opacity:0,offset:.4},{opacity:0,offset:.6},{opacity:1}],{duration:dur,delay:t});}moveDur=Math.max(moveDur,dur);for(let i=0;i<steps&&!forced;i++)setTimeout(()=>sound('step'),t+(i+.9)*dur/steps);}
 t+=moveDur;
 // attacks
 const dmg=ev.filter(e=>e.type==='damage'&&e.unitId!==e.sourceId),srcIds=[...new Set(dmg.map(e=>e.sourceId))];
 if(!plan&&!srcIds.length&&actor?.position&&['play','general'].includes(command.type)&&!moveDur){
   const target=command.hex||E.entity(next,command.targetId||command.targetIds?.[0])?.position||actor.position;
   Field.attack(document.getElementById('unit-'+actor.id),xy(actor.position),xy(target),t,140)
 }
 if(srcIds.length&&!plan){const AIM=command.type==='end'?0:340*animK;for(const sid of srcIds){const src=E.entity(next,sid)||E.entity(prev,sid),first=dmg.find(e=>e.sourceId===sid),tp=first.position||E.entity(prev,first.unitId)?.position;if(src?.position&&tp)aim(src.position,tp,src.team,t,Math.max(170,AIM+25));}t+=AIM;}
 let hitAt=t;
 if(plan){
  const travels=moveDur&&['trail','swap','portal','back','snatch','push','pull'].includes(style);
  const delay=travels?launch:t;
  const span=travels?t-launch:Math.round((plan.move.id==='deploy'?315:style==='build'?570:490)*animK);
  showOrder(plan,delay,span,!travels&&moveDur>0);
  hitAt=delay+span
 }
 for(const sid of srcIds){const src=E.entity(next,sid)||E.entity(prev,sid),first=dmg.find(e=>e.sourceId===sid),tp=first.position||E.entity(prev,first.unitId)?.position;if(!src?.position||!tp)continue;const sp=xy(src.position),tv=xy(tp),dist=E.dist(src.position,tp),el=document.getElementById((src.isBuilding?'building-':'unit-')+sid);const fac=CH[src.characterId]?.faction;const primary=plan&&sid===plan.uid;
  if(!primary&&!src.isBuilding){
   const counter=Action.moves.get(src.characterId);
   if(counter){const span=plan?hitAt-t:dist<=1?185:420,wind=Math.min(t,200);
    Field.perform(el,sp,tv,t-wind,wind+Math.max(120,span),counter.gesture);
    Action.play(counter,sp,[tv],t-wind,Math.max(130,wind+span))
   }else Field.attack(el,sp,tv,t,dist<=1?185:120)
  }
  if(plan){
   if(dist<=1&&!src.isBuilding&&!moveDur&&!['wave','mist','spread','ward','web','rally','rise','wall','portal','build','trap','plant'].includes(style)){
    const x=(tv.x-sp.x)*.34,y=(tv.y-sp.y)*.34;
    el?.animate([{transform:'translate(0,0)'},{transform:'translate('+(-x*.28)+'px,'+(-y*.28)+'px)',offset:.32},{transform:'translate('+x+'px,'+y+'px)',offset:.67},{transform:'translate(0,0)'}],{duration:Math.round(470*animK),delay:Math.max(0,hitAt-315*animK),composite:'add',easing:'ease-in-out'})
   }
   setTimeout(()=>sound(dist<=1?'jab':'shoot'),Math.max(0,hitAt-(dist<=1?20:220)));
   continue
  }
  if(dist<=1&&!src.isBuilding){const dx=(tv.x-sp.x)*.38,dy=(tv.y-sp.y)*.38;el?.animate([{transform:'translate(0,0)'},{transform:`translate(${-dx*.2}px,${-dy*.2}px)`,offset:.3},{transform:`translate(${dx}px,${dy}px)`,offset:.55},{transform:'translate(0,0)'}],{duration:340,delay:t,composite:'add',easing:'ease-in-out'});hitAt=Math.max(hitAt,t+185);setTimeout(()=>sound('jab'),t+170);}else{el?.animate([{transform:'translate(0,0) scale(1)'},{transform:'translate(0,4px) scale(1.06,.92)',offset:.4},{transform:'translate(0,0) scale(1)'}],{duration:240,delay:t,composite:'add'});const fl=projectile(src.position,tp,fac,t+120,src.characterId);hitAt=Math.max(hitAt,t+120+fl);setTimeout(()=>sound('shoot'),t+120);setTimeout(()=>sound('jab'),t+120+fl);}}
 // hits
 const hitIds=[...new Set(dmg.map(e=>e.unitId))];for(const id of hitIds){const e=dmg.find(x=>x.unitId===id),p=e.position||E.entity(prev,id)?.position;if(!p)continue;impact(p,hitAt);glints(p,'#ff5a3c',hitAt,46);burst(p,'#ff8f4a',9,40,520,hitAt);const el=document.getElementById((E.entity(prev,id)?.isBuilding?'building-':'unit-')+id);if(el){Field.flinch(el,hitAt);el.animate([{transform:'translate(0,0)'},{transform:'translate(-6px,0)',offset:.15},{transform:'translate(5px,0)',offset:.35},{transform:'translate(-3px,0)',offset:.6},{transform:'translate(0,0)'}],{duration:340,delay:hitAt,composite:'add'});setTimeout(()=>{el.classList.add('hit');setTimeout(()=>el.classList.remove('hit'),320);},hitAt);}}
 const selfDmg=ev.filter(e=>e.type==='damage'&&e.unitId===e.sourceId);for(const e of selfDmg){const p=e.position;if(p)impact(p,t);}
 // heals / shields / spores / evolve / build
 const fxSounds=new Set(ev.map(e=>e.type).filter(k=>['heal','shield','chill','freeze','thaw','shatter'].includes(k)));for(const k of fxSounds)setTimeout(()=>sound(k),hitAt+(k==='heal'?120:40));
 for(const e of ev){const p=E.entity(next,e.unitId)?.position;if(!p)continue;if(e.type==='heal'){burst(p,'#7fd6b3',7,26,600,hitAt);}else if(e.type==='shield'){glints(p,'#4a8fc9',hitAt);}else if(e.type==='spore'){burst(p,'#a57cc0',9,30,650,hitAt);}else if(e.type==='evolve'){glints(p,'#b98bd0',hitAt);glints(p,'#b6f0a2',hitAt+150,46);burst(p,'#b6f0a2',12,46,800,hitAt+100);setTimeout(()=>sound('evolve'),hitAt);}}
 if(ev.some(e=>e.type==='build'))setTimeout(()=>sound('build'),hitAt);
 // knockouts + cheers
 const kos=ev.filter(e=>e.type==='ko'||e.type==='buildingDestroyed');for(const e of kos)ghostKO(e.unitId,prev,hitAt+60);
 if(kos.length&&actor&&next.units[actor.id]?.position){setTimeout(()=>hop(document.getElementById('unit-'+actor.id),2,0,14),hitAt+500);setTimeout(()=>say(actor.team,'cheer'),hitAt+700);}
 // generals react
 for(const tm of ['S','N']){const g0=E.general(prev,tm),g1=E.general(next,tm);if(g0&&g1&&g1.health<g0.health){setTimeout(()=>say(tm,'hurt',true),hitAt+250);setTimeout(()=>sound('hurt'),hitAt+10);}}
 if(!dmg.length&&!kos.length&&command.type==='basic'&&command.action==='jab')sound('jab');
 return hitAt;}
function sound(kind='play',options){audio.cue(kind,options);}
function syncMusic(){audio.sync();}
for(const event of ['pointerdown','pointerup','keydown'])addEventListener(event,()=>audio.unlock(),{capture:true});
document.addEventListener('visibilitychange',()=>audio.hide(document.hidden));
addEventListener('pagehide',()=>audio.hide(true));
addEventListener('pageshow',()=>audio.hide(document.hidden));
// Keep the illustrated announcement out of the input layer. The nested
// line is reserved for the opening tip, so the title never has to shrink.
function banner(text){
 const el=$('#turn-banner'),parts=text.split(' · '),title=parts[0];
 const turn=/^(YOUR|SOUTH|RIVAL|NORTH) TURN$/.test(title);
 if(turn){
  clearTimeout(banner.t);el.classList.remove('show','garden-turn');el.replaceChildren();
  const own=/YOUR|SOUTH/.test(title),label=title[0]+title.slice(1,-5).toLowerCase()+' Turn';
  announceTurn({label,own,tip:E.openingReply(state)?'Second seat · +1 energy':parts[1]==='OPENING TURN'?'Opening turn':(parts[1]||''),reduce:!settings.motion||matchMedia('(prefers-reduced-motion: reduce)').matches,ready:()=>!modalOpen&&!entryActive()&&!document.hidden});
  sound(own?'turn':'rival');return;
 }
 el.classList.remove('rival-turn','garden-turn');el.textContent=text;
 el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
 clearTimeout(banner.t);banner.t=setTimeout(()=>el.classList.remove('show'),1500);
 if(/YOUR|SOUTH/.test(text))sound('turn');else if(/RIVAL|NORTH/.test(text))sound('rival')
}

function applySettings(){syncMusic();$('#help').innerHTML=icon('help');$('#menu').innerHTML=icon('menu');$('#threat-toggle').innerHTML=icon('eye')+'<span class="tt-label">Enemy reach</span>';$('#threat-toggle').setAttribute('aria-label','Enemy reach · estimated movement and basic attacks');$('#undo').innerHTML=icon('undo')+'Undo';$('#end-turn').innerHTML='End<i class="et-word"> turn</i> <span>'+icon('next')+'</span>';$('#end-turn').setAttribute('aria-label','End turn');document.body.classList.toggle('reduced-motion',!settings.motion||matchMedia('(prefers-reduced-motion: reduce)').matches);document.body.classList.toggle('high-contrast',settings.contrast);$('#sound').innerHTML=icon(settings.sound?'sound':'mute');$('#sound').style.opacity=settings.sound?'1':'.45';$('#sound').title=`Sound is ${settings.sound?'on':'off'}`;$('#sound').setAttribute('aria-pressed',String(settings.sound));saveSettings();}
// Only report a saved local battle after its current position reached storage.
const localSaveProblems={
 protected:{status:'Not saved',note:'This version cannot open the previous battle. Save this match separately to keep both.'},
 changed:{status:'Save changed',note:'The saved battle changed in another tab. This position has not been saved.'},
 unavailable:{status:'Not saved',note:'This position could not be saved. Free up space on this device and retry.'}
};
let lastSaveProblem;
function save(){
 if(state.practiceSession||state.mode==='lesson'||starterTrial||campaignRun||state.campaignRun||state.boardTest||onlineEnabled||tutorial||scene||replay||!restored)return;
 let failure;
 if(!arena.saveMatch({state,initial,log},reason=>{failure=reason;}))failure=savePractice();
 if(!failure&&state.phase==='ended')archiveMatch(state,initial);
 const problem=localSaveProblems[failure];
 if(problem&&problem!==lastSaveProblem&&!document.hidden&&!modalOpen)toast(problem.note);
 lastSaveProblem=problem;
 return problem;
}
function leaveAfterSave(leave){
 const problem=save();
 if(!problem){leave();return;}
 showSaveProblem(problem,()=>leaveAfterSave(leave));
}
function showSaveProblem(problem,retry,finished=false){
 const separate=problem===localSaveProblems.protected;
 modal(`<h2>${problem.status}</h2><p role="alert">${problem.note} Reloading will erase unsaved moves.</p>
  <div class="modal-actions"><button class="primary" id="retry-save">${separate?'Save separately':'Retry save'}</button>
  <button class="secondary" id="keep-playing">${finished?'View without saving':'Keep playing'}</button>
  <button class="danger" id="discard-and-reload">Reload without saving</button></div>`);
 const key=practiceKey,original=protectedPractice;
 $('#retry-save').onclick=()=>{
  if(separate){
   if(key!==practiceKey||key!==scopedKey(SAVE)||original!==protectedPractice||!restored)return;
   // The normal write guard checks both slots again, including stale tabs.
   if(practiceBytes===undefined)practiceBytes=null;
  }
  retry();
 };
 $('#keep-playing').onclick=finished?()=>{restored=false;result();}:closeModal;
 // Do not let pagehide revive the position the player chose to discard.
 $('#discard-and-reload').onclick=()=>{restored=false;location.reload();};
}
// The board is stored before the final animation. A reload can interrupt
// either the result timer or the pending record lock, so recover from that
// exact saved board. Never award account rewards or replay a command here.
async function recoverPractice(){
 const s=savedGame?.state,first=savedGame?.initial;
 if(!first||s?.phase!=='ended'||s.mode!=='solo'||s.boardTest||s.arenaRun||s.campaignRun)return true;
 if(first.cabinetOwner&&first.cabinetOwner!==collectionUI?.scope)return true;
 try{
  const slot=practiceSlot();
  if(!slot||!practiceBytes||localStorage.getItem(slot)!==practiceBytes)return true;
  const stored=JSON.parse(practiceBytes);
  if(stored?.version!==1||JSON.stringify(stored.state)!==JSON.stringify(s)||JSON.stringify(stored.initial)!==JSON.stringify(first)||
     first.familyVersion!==s.familyVersion||first.contentHash!==s.contentHash||!E.compatibleContent(first)||!E.compatibleContent(s))return true;
  if(s.botOpponentId){
   if(savePracticeResult(s,first,localStorage)==='failed')return false
   countBattle(s,'solo:'+X.soloRecordId(s,first))
   return true
  }
  const result=X.saveSoloRecord(localStorage,s,X.soloRecordId(s,first),slot);
  const saved=result?.pending?await result.pending:result;
  if(!saved)return false;
  record=saved.record;
  countBattle(s,'solo:'+X.soloRecordId(s,first));
  return true;
 }catch{return false;}
}
function savePractice(){
 const status=$('#save-status');
 try{
  if(practiceKey!==scopedKey(SAVE)||(!collectionUI&&!fixedStatOnly()))throw Error('Save unavailable');
  if(practiceBytes===undefined&&protectedPractice!==undefined){status.textContent='NOT SAVED';return 'protected';}
  if(practiceBytes===undefined)throw Error('Save unavailable');
  const slot=practiceSlot();
  if(!slot||localStorage.getItem(slot)!==practiceBytes){status.textContent='SAVE CHANGED · RELOAD';return 'changed';}
  const current=structuredClone({version:1,state,initial,log}),bytes=JSON.stringify(current);
  if(bytes!==practiceBytes)localStorage.setItem(slot,bytes);
  practiceBytes=bytes;savedGame=current;
  // Keep undo in memory, bound to this exact successful save. A rebinding
  // loads a different object even when two slots contain identical bytes.
  if(lastUndo?.after===state)lastUndo.saved=current;
  status.textContent='● SAVED';
 }catch{status.textContent='SAVE UNAVAILABLE';return 'unavailable';}
}
const hexPts=(x,y,r=41.5)=>Array.from({length:6},(_,i)=>{const t=(30+60*i)*Math.PI/180;return `${(x+r*Math.cos(t)).toFixed(1)},${(y+r*Math.sin(t)).toFixed(1)}`;}).join(' ');
const tileHash=p=>{let h=Math.imul(p.q+97,374761393)^Math.imul(p.r+31,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
const homeOf=p=>E.isAssault(state)?(p.r>=3?'S':p.r<=-3?'N':null):E.side('S',state).extraction.some(v=>E.eq(v,p))?'S':E.side('N',state).extraction.some(v=>E.eq(v,p))?'N':null;
const phoneMQ=matchMedia('(max-width:700px)');
// Ferry resizes the camera in place. Rebuilding the tiles at the phone
// breakpoint would discard keyboard focus and erase legal target highlights.
phoneMQ.addEventListener?.('change',()=>{if(!Field.arrange())drawTiles();});
// Phones in portrait: Cycle joins Move, Attack and the general in the order row, so the hand gets the full width.
const rowToolsMQ=matchMedia('(max-width:700px) and (orientation:portrait)');
function placeRowTools(){const row=$('.action-row'),hs=$('.hand-section'),c=$('#cycle-side');if(!row||!hs||!c)return;
 if(rowToolsMQ.matches){if(c.parentElement!==row)row.append(c);}else if(c.parentElement!==hs)$('#hand').before(c);}
placeRowTools();rowToolsMQ.addEventListener?.('change',()=>{placeRowTools();if(state)render();});
const rhex=(x,y,r=40,k=7)=>{const v=Array.from({length:6},(_,i)=>{const t=(30+60*i)*Math.PI/180;return [x+r*Math.cos(t),y+r*Math.sin(t)];}),f=n=>n.toFixed(1);let d='';v.forEach((p,i)=>{const a=v[(i+5)%6],b=v[(i+1)%6],la=Math.hypot(a[0]-p[0],a[1]-p[1]),s=[p[0]+(a[0]-p[0])*k/la,p[1]+(a[1]-p[1])*k/la],e=[p[0]+(b[0]-p[0])*k/la,p[1]+(b[1]-p[1])*k/la];d+=(i?'L':'M')+f(s[0])+' '+f(s[1])+'Q'+f(p[0])+' '+f(p[1])+' '+f(e[0])+' '+f(e[1]);});return d+'Z';};
// ---- night-garden board scene ------------------------------------------------
const rnd=(p,salt=0)=>tileHash({q:p.q*7+salt,r:p.r*13-salt});
const FACTION_TILE={frost:(x,y,c)=>`<g transform="translate(${x} ${y})" pointer-events="none" opacity=".5" stroke="${c}" stroke-width="2.2" stroke-linecap="round">${[0,60,120].map(v=>`<path d="M-19 0H19M-13-5l-5 5 5 5M13-5l5 5-5 5" transform="rotate(${v})" fill="none"/>`).join('')}</g>`,robots:(x,y,c)=>`<g pointer-events="none" opacity=".55"><path d="${rhex(x,y,27,5)}" fill="none" stroke="${c}" stroke-width="2.2"/>${[[-17,-11],[17,-11],[-17,11],[17,11]].map(([dx,dy])=>`<circle cx="${x+dx}" cy="${y+dy}" r="2.2" fill="${c}"/>`).join('')}</g>`,aliens:(x,y,c)=>`<g pointer-events="none" opacity=".5" fill="${c}"><ellipse cx="${x-9}" cy="${y-6}" rx="9" ry="6"/><ellipse cx="${x+11}" cy="${y+8}" rx="6" ry="4"/><circle cx="${x+12}" cy="${y-11}" r="2.6"/><circle cx="${x-14}" cy="${y+12}" r="2"/></g>`,squirrels:(x,y,c)=>`<g pointer-events="none" opacity=".55" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"><path d="M${x-14} ${y+10}c4-14 16-20 28-20-2 12-12 22-28 20z"/><path d="M${x-14} ${y+10}l16-12"/></g>`};
function propAt(x,y,kind,s){const g=(t)=>`<g transform="translate(${x} ${y}) scale(${s})" pointer-events="none">${t}</g>`;
 if(kind===0)return g(`<g class="sb-sway" style="animation-delay:-${((x*7+y*3)%40/10).toFixed(1)}s"><path d="M-9 4c-2-8 0-15 3-18M0 4c0-9 1-16 4-20M8 4c1-7 0-12-3-16" stroke="#173b2b" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M-9 4c-2-8 0-15 3-18M0 4c0-9 1-16 4-20M8 4c1-7 0-12-3-16" stroke="#4f9a5e" stroke-width="3" stroke-linecap="round" fill="none"/></g>`);
 if(kind===1)return g(`<path d="M0 8V-6" stroke="#102225" stroke-width="5"/><path d="M0 8V-6" stroke="#5a9b5e" stroke-width="2.4"/><g stroke="#102225" stroke-width="2">${[0,72,144,216,288].map(a=>`<ellipse cx="${(7*Math.cos(a*Math.PI/180)).toFixed(1)}" cy="${(-9+7*Math.sin(a*Math.PI/180)).toFixed(1)}" rx="5" ry="5" fill="#f6c1d6"/>`).join('')}</g><circle cy="-9" r="3.6" fill="#f4c443" stroke="#102225" stroke-width="2"/>`);
 if(kind===2)return g(`<path d="M-3 8v-9h6v9z" fill="#efe3c6" stroke="#102225" stroke-width="2"/><path d="M-13 0c0-10 6-15 13-15s13 5 13 15z" fill="#df785e" stroke="#102225" stroke-width="2.2"/><circle cx="-5" cy="-7" r="2.4" fill="#fbf4e4"/><circle cx="5" cy="-4" r="1.8" fill="#fbf4e4"/>`);
 if(kind===3)return g(`<ellipse cx="0" cy="4" rx="11" ry="6" fill="#8d9a95" stroke="#102225" stroke-width="2"/><ellipse cx="9" cy="7" rx="6" ry="3.6" fill="#a5b1ab" stroke="#102225" stroke-width="2"/>`);
 return g(`<circle r="16" fill="#ffe27a" opacity=".16" class="firefly-glow"/><path d="M0 12V-8" stroke="#102225" stroke-width="3"/><rect x="-6" y="-17" width="12" height="13" rx="3" fill="#ffe9a0" stroke="#102225" stroke-width="2"/><path d="M-8-17h16l-3-5h-10z" fill="#3a4f52" stroke="#102225" stroke-width="2" stroke-linejoin="round"/>`);}
// Ambient life around the island: two fireflies drift (CSS), and garden.js runs the bugs that eat the plants.
function critterNook(ring,minX,minY,maxY){const v=ring.map(p=>({p,...xy(p)})).filter(c=>c.x>=minX-6&&c.x<=minX+6&&c.y>(minY+maxY)/2&&c.y<maxY-20).sort((a,b)=>b.y-a.y)[0];return v?.p||null;}
function fireflies(minX,maxX,minY,maxY,padX){const fly=(x,y,d,k)=>`<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})" pointer-events="none"><g class="crit-fly${k?' alt':''}" style="animation-delay:${d}s"><circle r="8" fill="#ffe27a" opacity=".2"/><circle r="2.4" fill="#fff6c4"/></g></g>`;
 return '<g class="critters" aria-hidden="true">'+fly(minX-padX/2+6,(minY+maxY)/2-30,-2,0)+fly(maxX+padX/2-8,minY+60,-7,1)+'</g>';}
const REDUCE_MQ=matchMedia('(prefers-reduced-motion: reduce)');
REDUCE_MQ.addEventListener?.('change',()=>document.body.classList.toggle('reduced-motion',!settings.motion||REDUCE_MQ.matches));
const garden=createGarden({isActive:()=>!document.hidden&&!document.querySelector('#modal-root .overlay'),reduced:()=>document.body.classList.contains('reduced-motion')||REDUCE_MQ.matches});
// Individual pieces are clipped from two texture sheets shared by the board.
function relief(i,x,y,w,h=w,cls='',strip=false){
 const tw=strip?384:100,th=strip?164:100;
 const dx=strip?0:-i%4*100,dy=strip?-i*164:-Math.floor(i/4)*100;
 return '<g aria-hidden="true" pointer-events="none" class="relief '+cls+'" transform="translate('+(x-w/2)+' '+(y-h/2)+') scale('+w/tw+' '+h/th+')"><g clip-path="url(#'+(strip?'stripMask':'cellMask')+')"><use x="'+dx+'" y="'+dy+'" href="#'+(strip?'bands':'pieces')+'"/></g></g>';
}
function band(i,x,y,w,h){return relief(i,x,y,w,h,'',true)}
// One idle Tab stop for the whole field. While aiming, the normal highlight
// pass keeps every legal destination in the tab order. Screen coordinates
// account for a north player seeing the opposite end of the board.
function boardTileKey(e){
 const tile=e.target.closest('[data-hex]');
 if(!tile||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Enter'||e.key===' '){
  e.preventDefault();
  if(!e.repeat)tile.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  return;
 }
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();
 const aiming=!!$('#tiles [data-hex].available');
 const choices=$$(aiming?'#tiles [data-hex].available':'#tiles .hex-wrap:not(.blocked) [data-hex]');
 const direction=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1;
 const across=e.key==='ArrowLeft'||e.key==='ArrowRight';
 const point=el=>{const [q,r]=el.dataset.hex.split(',').map(Number);return xy({q,r});};
 const from=point(tile);
 let next,score=Infinity;
 for(const candidate of choices){
  const to=point(candidate),dx=to.x-from.x,dy=to.y-from.y;
  if(across?dy!==0||dx*direction<=0:dy*direction<=0)continue;
  const distance=across?Math.abs(dx):Math.hypot(dx,dy);
  if(distance<score){next=candidate;score=distance;}
 }
 if(!next)return;
 if(!aiming){
  // A mouse click can leave focus on a different, untabbable hex.
  for(const el of choices)if(el.tabIndex===0){el.dataset.tab='-1';el.tabIndex=-1;}
  next.dataset.tab='0';next.tabIndex=0;
 }
 next.focus({preventScroll:true});
}
let drawnTerrain='';
function drawTiles(){drawnTerrain=Ice.boardKey(state);Ult?.reset();Action.reset();Combat.reset();River.reset();const A=E.isAssault(state),ph=phoneMQ.matches||innerHeight<=500,map=C.maps.find(m=>m.id===state.mapId),cells=E.cells(state),P=cells.filter(p=>!Ice.ice(state,p)).map(xy),minX=Math.min(...P.map(p=>p.x)),maxX=Math.max(...P.map(p=>p.x)),minY=Math.min(...P.map(p=>p.y)),maxY=Math.max(...P.map(p=>p.y)),PL=PLAQUE_H,padX=ph?42:44,top=minY-83-PL,bottom=maxY+54+PL,deep=ph?42:62;
 $('#board').setAttribute('viewBox',`${(minX-padX).toFixed(0)} ${top.toFixed(0)} ${(maxX-minX+2*padX).toFixed(0)} ${(bottom-top).toFixed(0)}`);$('#board').dataset.normalBox=$('#board').getAttribute('viewBox');$('#board').dataset.playBox=[minX-40,minY-86,maxX-minX+80,maxY-minY+134].join(' ');arrangeBattle();Object.assign($('#board').dataset,{top,bottom,cx:(minX+maxX)/2,minY,maxY});
 if(Field.enabled()){
   Paint.loadArt($('#board defs'));
   Field.draw({state,cells,map:state.familyVersion?{...map,blocked:map.blocked.filter(p=>E.blocked(state,p))}:map,xy,viewTeam:viewTeam(),homeOf,assault:A});
 }
 else {
 const slab=(dy,r,fill,k=14)=>cells.map(p=>{const {x,y}=xy(p);return `<path d="${rhex(x,y+dy,r,k)}" fill="${fill}"/>`;}).join('');
 // ring of neighbouring off-board hexes → where props grow
 const ring=[];const seen=new Set(cells.map(E.key));for(const c of cells)for(const d of E.dirs){const n={q:c.q+d.q,r:c.r+d.r},k=E.key(n);if(!seen.has(k)){seen.add(k);ring.push(n);}}
 // grass, flowers and mushrooms belong to the garden (bugs eat them); rocks and lanterns are drawn here
 const nook=critterNook(ring,minX,minY,maxY),plants=[];
 if(nook){const {x,y}=xy(nook);plants.push({id:'nook',kind:'mushroom',x:x+8,y:y+4,s:1});}
 const props=ring.filter(p=>p!==nook&&rnd(p)>.45&&xy(p).y<maxY-10).map(p=>{const {x,y}=xy(p),h=rnd(p,3),kind=h<.42?0:h<.62?1:h<.78?3:h<.92?2:4,px=x+(rnd(p,5)-.5)*18,py=y+(rnd(p,7)-.5)*10+6,sc=.9+rnd(p,9)*.35;
  if(kind<=2){plants.push({id:E.key(p),kind:['grass','flower','mushroom'][kind],x:px,y:py,s:sc});return '';}return propAt(px,py,kind,sc);}).join('');
 // Diorama (Stormbound pass 3): the garden is a floating island — a moonlit glow behind it, a deep layered earth
 // cliff under every hex (each layer shows as one scalloped stratum) and rock tips hanging below the bottom edge.
 const icx=(minX+maxX)/2,icy=(minY+maxY)/2,iw=maxX-minX,ih=maxY-minY,below=p=>{const v=xy(p);return ring.some(n=>{const w=xy(n);return w.y>v.y+20&&Math.abs(w.x-v.x)<50;});};
 const drips=cells.filter(below).map(p=>{const {x,y}=xy(p),len=16+rnd(p,13)*22,off=(rnd(p,15)-.5)*14,root=rnd(p,17)>.55;return `<path d="M${x-24} ${y+70}L${x+22} ${y+70}L${x+off+6} ${y+70+len*.55}L${x+off} ${y+70+len}L${x+off-7} ${y+70+len*.5}Z" fill="#2b1d14"/>${root?`<path d="M${x+14} ${y+72}q5 10-2 18t2 16" stroke="#8a6440" stroke-width="2.4" fill="none" stroke-linecap="round"/>`:''}`;}).join('');
 $('#island').innerHTML=`<defs><radialGradient id="islandGlow"><stop offset="0" stop-color="#4d9a92" stop-opacity=".42"/><stop offset=".55" stop-color="#2a6466" stop-opacity=".16"/><stop offset="1" stop-color="#1b4248" stop-opacity="0"/></radialGradient><linearGradient id="boardLight" gradientUnits="userSpaceOnUse" x1="0" y1="${minY-41}" x2="0" y2="${maxY+41}"><stop offset="0" stop-color="#fffbe8" stop-opacity=".12"/><stop offset=".45" stop-color="#fffbe8" stop-opacity="0"/><stop offset=".8" stop-color="#0b1a1f" stop-opacity="0"/><stop offset="1" stop-color="#0b1a1f" stop-opacity=".07"/></linearGradient></defs><ellipse cx="${icx}" cy="${(top+bottom)/2}" rx="${iw/2+padX}" ry="${(bottom-top)/2}" fill="url(#islandGlow)"/>`+'<g opacity=".55">'+slab(26,52,'#0d1f1b',16)+'</g>'+slab(10,50,'#1d3a32')+'<g opacity=".35">'+cells.map(p=>{const {x,y}=xy(p);return rnd(p,11)>.5?`<path d="M${x-30} ${y+30}l3-7 3 7M${x+26} ${y-28}l3-6 3 6" stroke="#9ed39a" stroke-width="2" fill="none" stroke-linecap="round"/>`:'';}).join('')+'</g>'+props+fireflies(minX,maxX,minY,maxY,padX);
 // the garden: plants by match, bugs walk the ring of off-board hexes in loop order around the island
 const loop=ring.map(xy).sort((a,b)=>Math.atan2(a.y-icy,a.x-icx)-Math.atan2(b.y-icy,b.x-icx)),vb=$('#board').viewBox.baseVal;
 garden.mount($('#island'),{key:[initial?.rngByTeam?.S??0,state.mapId,state.objective,state.deploymentMode].join('|'),items:plants,ring:loop,view:{x0:vb.x,y0:vb.y,x1:vb.x+vb.width,y1:vb.y+vb.height}});
 

 const defs=$('#board defs');Paint.loadArt(defs);
 if(!$('#pieces'))defs.insertAdjacentHTML('beforeend','<clipPath id="stripMask"><rect width="384" height="164"/></clipPath><clipPath id="cellMask"><rect width="100" height="100"/></clipPath><image id="pieces" href="lagoon/kit.webp" width="400" height="400"/><image id="bands" href="lagoon/trim.webp" width="384" height="1968"/>');
 if(!$('#grassTop'))defs.insertAdjacentHTML('beforeend',[
  ['grassTop','#e2f09c','#c9e47a','#a6c956'], ['grassEdge','#fffcc1','#dae883','#82a73c'],
  ['mintBase','#a0f8e5','#48c6b6','#228b89'], ['redBase','#ffb29a','#f68e76','#c75242'],
  ['goldTop','#fffdb7','#ffe770','#f3b538'], ['creme','#fffdf1','#fff1d8','#e3c399']
 ].map(([id,a,b,c])=>`<linearGradient id="${id}" x2=".25" y2="1"><stop stop-color="${a}"/><stop offset=".68" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join(''));
 // The SVG atlas is also the reduced-motion and first-paint fallback.
 // Repaint just the cool enamel for North. Leave gold, daisies and leaves intact.
 if(!$('#rival-enamel'))defs.insertAdjacentHTML('beforeend',`<filter id="rival-enamel" color-interpolation-filters="sRGB">
  <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -5 -1 7 0 0" result="teal"/>
  <feColorMatrix in="SourceGraphic" values=".12 1.48 .33 0 .065  0 .72 0 0 -.058  0 0 .66 0 -.077  0 0 0 1 0"/>
  <feComposite in2="teal" operator="in"/>
  <feComposite in2="SourceGraphic" operator="over"/>
 </filter>`);
 if(!$('#pond-sheet'))defs.insertAdjacentHTML('beforeend','<image id="pond-sheet" href="lagoon/pond-leaves.webp" width="1008" height="868"/>'+Pond.filters());
 Pond.layout($('#board'),cells.map(p=>({...xy(p),key:E.key(p),seed:rnd(p,71),
  rock:E.blocked(state,p),base:!A&&!!homeOf(p)})));
 // Paint from the far bank forward, leaving the original SVG paths as hit areas.
 $('#tiles').innerHTML=cells.slice().sort((a,b)=>xy(a).y-xy(b).y).map(p=>{
  const {x,y}=xy(p),crate=E.blocked(state,p),pad=homeOf(p),topC="transparent";
  return `<g class="hex-wrap ${crate?'blocked':pad?'base-'+pad:''}" data-wrap="${E.key(p)}" data-lily-tone="${crate?(y<icy?'rose':'mint'):'leaf'}">
   ${Pond.tile(E.key(p))}
   ${!A&&pad?`<path d="M-16 -5L0 5 16 -5M-16 7L0 17 16 7" transform="translate(${x} ${y}) scale(1 ${pad===viewTeam()?1:-1})" fill="none" stroke="#fffbd8" stroke-linecap="round" stroke-linejoin="round" stroke-width="5" opacity=".8" pointer-events="none"/>`:''}
   <path class="hex" data-hex="${E.key(p)}" d="${rhex(x,y,43.4,9)}" stroke="rgba(0,0,0,0)" stroke-width="5" fill="${topC}" role="button" tabindex="${crate?-1:0}" data-home="${A&&pad?pad:''}" aria-label="${crate?'Crate':A&&pad?(pad===viewTeam()?'Your':'Rival')+' general home zone':pad?`${pad==='S'?'South':'North'} extraction pad`:'Hex'} ${p.q}, ${p.r}"/></g>`;}).join('');
 }
 // The board stays explorable without making the hand 51 Tab presses away.
 const openTiles=$$('#tiles .hex-wrap:not(.blocked) [data-hex]');
 const start=openTiles.find(el=>el.dataset.hex==='0,0')||openTiles[0];
 for(const tile of openTiles)tile.tabIndex=tile===start?0:-1;
 $('#board').setAttribute('aria-description','Use arrow keys to explore the board. Tab between legal targets. Press Enter or Space to select.');
 // Use the same legal path for hover, focus, touch and confirmed movement.
 let lifted;
 const preview=e=>{
  const tile=e.target.closest('[data-hex]');
  clearTimeout(lifted);if(tile)previewRoute(tile.dataset.hex);
 };
 const leave=()=>previewRoute(null);
 $('#tiles').onpointerover=e=>{if(e.pointerType!=='touch')preview(e);};
 $('#tiles').onpointerdown=e=>{if(e.pointerType==='touch')preview(e);};
 $('#tiles').onpointercancel=leave;
 // A lifted finger leaves the hex just before its tap arrives. Hold the route for it.
 $('#tiles').onpointerout=e=>{if(e.pointerType==='touch')lifted=setTimeout(leave,120);else leave();};
 const board=$('#board');
 if(!board.dataset.pondFocus){
  board.dataset.pondFocus='1';
  board.addEventListener('focusin',e=>{
   const el=e.target;
   if(!el.matches(':focus-visible'))return;
   const u=state.units[el.id.slice(5)]||state.buildings?.[el.dataset.buildingId];
   Pond.focusColor(el.dataset.hex||(u?.position?E.key(u.position):null));
   if(el.dataset.hex)preview(e)
  });
  board.addEventListener('focusout',e=>{Pond.focusColor(null);if(e.target.dataset.hex)leave()});
  board.addEventListener('pointerdown',()=>Pond.focusColor(null))
 }
 $('#tiles').onclick=e=>{const el=e.target.closest('[data-hex]');if(el){const [q,r]=el.dataset.hex.split(',').map(Number);pickHex({q,r});}};$('#tiles').onkeydown=boardTileKey;
 renderPlaques();
}
const PLAQUE_H=68;
// Each side's general/score plaque is a banner set into the edge of its home zone, on a faction base.
function factionBase(f,T,W){if(f==='frost')return `<g><path d="M${-W/2+20} -18l14-36 23 13 24-23 24 22 23-12 20 36Z" fill="#acdff2" stroke="#102225" stroke-width="3"/><path d="M-42-28l20-17 18 12 20-19 23 17" fill="none" stroke="#f4fbff" stroke-width="4"/><g transform="translate(-12 -58)">${inkIcons.chill}</g></g>`;if(f==='robots')return `<g><rect x="${-W/2+20}" y="-44" width="${W-40}" height="26" rx="6" fill="#55707a" stroke="#102225" stroke-width="3"/>${[-1,1].map(s=>`<path d="M${s*(W/2-34)} -44v-18" stroke="#102225" stroke-width="5" stroke-linecap="round"/><circle cx="${s*(W/2-34)}" cy="-64" r="6" fill="#f4c443" stroke="#102225" stroke-width="2.5" class="beacon"/>`).join('')}${[-.3,-.1,.1,.3].map(k=>`<circle cx="${k*W}" cy="-31" r="3" fill="#a9bec2"/>`).join('')}</g>`;
 if(f==='aliens')return `<g><path d="M${-W/2+18} -18c0-30 30-44 ${W/2-18} -44s${W/2-18} 14 ${W/2-18} 44z" fill="#6c4b86" stroke="#102225" stroke-width="3"/><path d="M${-W/2+40} -24c4-16 20-26 36-26" stroke="#c7a6e2" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>${[[-.28,-30,6],[.22,-40,8],[.34,-26,5]].map(([k,y,r])=>`<circle cx="${k*W}" cy="${y}" r="${r}" fill="#b6f0a2" stroke="#102225" stroke-width="2" class="beacon"/>`).join('')}</g>`;
 return `<g><path d="M${-W/2+26} -18l6-30h${W-64}l6 30z" fill="#8a5a33" stroke="#102225" stroke-width="3" stroke-linejoin="round"/><ellipse cx="0" cy="-48" rx="${W/2-32}" ry="9" fill="#c99a68" stroke="#102225" stroke-width="3"/><ellipse cx="0" cy="-48" rx="${W/4}" ry="4" fill="none" stroke="#8a5a33" stroke-width="2"/>${[-1,1].map(s=>`<path d="M${s*(W/2-20)} -40c${s*14} -10 ${s*20} -2 ${s*16} 10c${-s*8} 2 ${-s*16} -2 ${-s*16} -10z" fill="#5a9b5e" stroke="#102225" stroke-width="2.2"/>`).join('')}</g>`;}
function renderPlaques(){
 // Frame the board with the two general plaques and secondary resource chips.
 // Rival chip floats in the board's top corner; yours sits beside your energy. Tap for faction help.
 if(!$('#board').dataset.cx)return;const A=E.isAssault(state),view=viewTeam();
 // A chip appears only when it carries live information: a public faction counter, or cores banked in Heist.
 const chip=t=>{const own=t===view,p=state.players[t],f=faction(p.faction),g=A&&E.general(state,t),k=factionCounter(t),val=A?g.health:p.score,max=A?E.unitMaxHealth(g):2,active=state.activeTeam===t&&state.phase==='actions';if(A&&!k)return '';
  return `<button class="side-chip ${own?'bottom':'top'} ${active?'active':''} team-${t}" data-team="${t}" data-plaque="${p.faction}" aria-label="${own?'Your':'Rival'} ${A?'general':'crew'}: ${val} of ${max}${A?' health':' cores'}.${k?' '+k.n+' '+k.label+'.':''} Tap for faction help." title="${esc(f.name+(k?' · '+k.label:''))}">${A?'':`<span class="sc-score"><svg viewBox="-10 -10 20 20" width="14" height="14" aria-hidden="true"><path d="M0-8l7 4v8l-7 4-7-4v-8z" fill="#f4c443" stroke="#102225" stroke-width="2"/></svg>${val}<small>/${max}</small></span>`}${k?`${inkIcon(k.ico,18,'sc-ico')}<span class="sc-val">${k.n}<small>${k.max}</small></span>`:''}</button>`;};
 let rival=$('#rival-chip');if(!rival){rival=document.createElement('div');rival.id='rival-chip';rival.className='side-chip-host';$('.board-wrap').append(rival);}
 let own=$('#own-chip');if(!own){own=document.createElement('span');own.id='own-chip';own.className='side-chip-host';$('#energy').after(own);}
 rival.dataset.value=factionCounter(E.other(view))?.n??0;own.dataset.value=factionCounter(view)?.n??0;rival.innerHTML=chip(E.other(view));own.innerHTML=chip(view);
 $$('[data-plaque]').forEach(el=>{el.onclick=()=>factionHelp(el.dataset.plaque,el.dataset.team);});
 const host=$('#plaques'),board=$('#board').dataset;
 // The two scoreplates follow the viewing side in pass-and-play.
 host.innerHTML=[E.other(view),view].map((t,i)=>{
   const g=A&&E.general(state,t), p=state.players[t], team=i?'mintBase':'redBase';
   const label=A?CH[g.characterId].name:matchAlias(t)||faction(p.faction).name;
   const score=A?g.health+'/'+E.unitMaxHealth(g):p.score+'/2';
   const y=i?Number(board.maxY)+86:Number(board.minY)-110;
   if(A)return '<g transform="translate('+board.cx+' '+y+')"><g class="flank"><g class="scoreplate" pointer-events="none" transform="translate(-166 -34) scale(.573)"><rect data-entry-team="'+t+'" width="580" height="118" fill="none"/>'+Paint.plaqueArt(g.characterId,Math.max(0,g.health),E.unitMaxHealth(g),i)+'</g></g></g>';
   return `<g class="scoreplate" transform="translate(${board.cx} ${y})" pointer-events="none">
    <rect data-entry-team="${t}" x="-195" y="-36" width="390" height="74" fill="none"/>${band(0,0,1,380,63)}
    ${band(0,-150,1,90,73)}${relief(i?5:4,-150,-2,78)}
    ${band(i?4:5,139,-1,89,41)}
    <text x="-7" y="7" ${label.length>14?'textLength="203" lengthAdjust="spacingAndGlyphs"':''} font-size="${label.length>12?22:28}" fill="#432b1a">${esc(label)}</text>
    <text x="139" y="6" font-size="25" fill="#fff">${score}</text></g>`;
 }).join('');requestAnimationFrame(placeDock);}
// Energy and the primary action belong to the dock, clear of every board tile.
// Phone: energy (with your faction chip) and End turn float in the bottom corners of the board area; CSS owns the position.
function placeBoardTool(){const b=$('#board-zoom');if(!b)return;const target=phoneMQ.matches&&!document.body.classList.contains('board-focus')?$('.top-actions'):$('.board-tools');if(target&&b.parentElement!==target)target.prepend(b);
 const undo=$('#undo'),bar=matchMedia('(min-width:701px) and (min-height:521px)').matches&&!document.body.classList.contains('board-focus')?$('.top-actions'):$('.board-tools');
 if(undo&&bar&&undo.parentElement!==bar)bar.append(undo);
}
function installBoardPan(){const w=$('.board-wrap');if(!w||w.dataset.pan)return;w.dataset.pan='1';w.addEventListener('focusin',e=>{if(!document.body.classList.contains('board-focus'))return;const r=e.target.getBoundingClientRect(),v=w.getBoundingClientRect(),m=14;if(r.left<v.left+m)w.scrollLeft-=v.left+m-r.left;else if(r.right>v.right-m)w.scrollLeft+=r.right-(v.right-m);if(r.top<v.top+m)w.scrollTop-=v.top+m-r.top;else if(r.bottom>v.bottom-m)w.scrollTop+=r.bottom-(v.bottom-m);});let drag=null;w.addEventListener('pointerdown',e=>{if(!document.body.classList.contains('board-focus')||e.pointerType!=='mouse'||e.button!==0)return;drag={x:e.clientX,y:e.clientY,l:w.scrollLeft,t:w.scrollTop,moved:false,id:e.pointerId};});w.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<6)return;drag.moved=true;w.scrollLeft=drag.l-dx;w.scrollTop=drag.t-dy;w.classList.add('panning');});const end=e=>{if(!drag)return;const moved=drag.moved;drag=null;w.classList.remove('panning');if(moved){const stop=ev=>{ev.stopPropagation();ev.preventDefault();};w.addEventListener('click',stop,{capture:true,once:true});setTimeout(()=>w.removeEventListener('click',stop,{capture:true}),50);}};w.addEventListener('pointerup',end);w.addEventListener('pointercancel',end);w.addEventListener('pointerleave',end);}
function setBoardFocus(on){if(on)installBoardPan();document.body.classList.toggle('board-focus',!!on);arrangeBattle();{let h=$('.zoom-hint');if(on){if(!h){h=document.createElement('div');h.className='zoom-hint';h.setAttribute('role','status');document.body.append(h);}h.textContent=matchMedia('(pointer:coarse)').matches?'Drag to pan · Tap × to return':'Drag to pan · Click × to return';h.classList.remove('gone');clearTimeout(setBoardFocus.t);setBoardFocus.t=setTimeout(()=>h.classList.add('gone'),4500);}}placeBoardTool();const board=$('.board-wrap');if(board){if(on){board.setAttribute('role','dialog');board.setAttribute('aria-modal','true');board.setAttribute('aria-label','Enlarged battle board');}else{board.removeAttribute('role');board.removeAttribute('aria-modal');board.removeAttribute('aria-label');}}const b=$('#board-zoom');if(b){b.innerHTML=on?'×':'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="m15 15 6 6M7 10h6M10 7v6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg><span class="zoom-label">Enlarge</span>';b.setAttribute('aria-pressed',String(!!on));b.setAttribute('aria-label',on?'Return to full game':'Enlarge board for easier targeting');b.title=on?'Return to full game':'Enlarge board';}requestAnimationFrame(()=>{placeDock();if(on)$('#board-zoom')?.focus({preventScroll:true});});}
function placeDock(){placeBoardTool();{const B=$('#board'),vb=B?.viewBox?.baseVal;if(B&&vb&&vb.width&&B.clientWidth){const k=Math.min(B.clientWidth/vb.width,B.clientHeight/vb.height);B.style.setProperty('--uls',Math.max(1,Math.min(1.22,.68/k)).toFixed(2));B.classList.toggle('compact',k<.5);}}const d=$('.dock-head'),w=$('.board-wrap');if(!d)return;d.classList.remove('tight','above');if(!phoneMQ.matches||!w||document.body.classList.contains('board-focus')||document.body.classList.contains('illustrated')){d.style.removeProperty('top');d.style.removeProperty('bottom');return;}
 // Sit in the board's bottom lane (.board-wrap padding), under the last row of hexes and clear of the hand below.
 const r=w.getBoundingClientRect(),h=d.getBoundingClientRect().height,lane=parseFloat(getComputedStyle(w).paddingBottom)||h;if(!r.height)return;d.style.setProperty('top',Math.round(r.bottom-lane+(lane-h)/2)+'px','important');d.style.setProperty('bottom','auto','important');}
function hpPill(hp,shield,T,dots,gold){return Paint.health(Math.max(0,hp),shield,dots);}
function badge(x,y,fill,txt,col='#fff'){return `<g transform="translate(${x} ${y})" pointer-events="none"><circle r="8.5" fill="${fill}" stroke="#102225" stroke-width="2"/><text y="3.8" text-anchor="middle" font-size="10.5" font-weight="700" fill="${col}">${txt}</text></g>`;}
function renderUnits(){const host=$('#tokens'),human=humanTurn();const occupants=new Map(E.units(state).filter(u=>u.position).map(u=>[E.key(u.position),u]));
 const reserved=Object.values(state.buildings||{}).filter(b=>b.position).map(b=>E.key(b.position));
 if(state.core?.mode==='ground'&&state.core.position)reserved.push(E.key(state.core.position));
 Pond.occupy(occupants,reserved);
 for(const cell of $$('#tiles [data-wrap]:not(.blocked)')){const u=occupants.get(cell.dataset.wrap),tone=u?u.team===viewTeam()?'mint':'rose':'leaf';if(cell.dataset.lilyTone!==tone)cell.dataset.lilyTone=tone;}
let depth=0;for(const u of E.units(state).sort((a,b)=>(a.position?xy(a.position).y:0)-(b.position?xy(b.position).y:0))){let g=document.getElementById(`unit-${u.id}`);if(!u.position){g?.remove();continue;}if(!g){g=document.createElementNS('http://www.w3.org/2000/svg','g');g.id=`unit-${u.id}`;g.setAttribute('class','unit');g.setAttribute('role','button');g.setAttribute('tabindex','0');g.onclick=e=>{e.stopPropagation();pickUnit(u.id);};g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pickUnit(u.id);}};g.setAttribute('aria-keyshortcuts','I');g.setAttribute('aria-description','Press I for full details');host.append(g);}if(host.children[depth]!==g&&document.activeElement!==g)host.insertBefore(g,host.children[depth]||null);depth++;g.style.pointerEvents='';g.setAttribute('tabindex','0');g.style.opacity='1';const {x,y}=xy(u.position);g.style.transform=`translate(${x}px,${y}px)`;g.setAttribute('aria-label',`${u.team===viewTeam()?'Your':'Rival'} ${CH[u.characterId].name}. ${u.health} health, ${u.shield} shield${E.carries(state,u)?'. Carrying core':''}${u.mark?'. Marked':''}${u.spores?'. '+u.spores+' Spores':''}${E.rooted(state,u)?'. Rooted':''}${u.chill?'. '+u.chill+' Chill':''}${E.frozen(state,u)?'. Frozen':''}${E.warmed(state,u)?'. Warm':''}`);
 const targetable=actorId?available.some(a=>actionFocus(a).some(p=>E.eq(p,u.position))):dropChoice?dropChoice.actors.includes(u.id):available.some(a=>a.actorId===u.id),mine=u.team===state.activeTeam,showDots=human&&mine,mvReady=!E.frozen(state,u)&&!basicUsed(u,'step'),jbReady=!E.frozen(state,u)&&!basicUsed(u,'jab'),T=TEAM[u.team],c=CH[u.characterId],nm=c.name.toUpperCase(),w=nm.length*6.4+18;
 g.classList.toggle('frozen',E.frozen(state,u));g.classList.toggle('low',u.isGeneral?u.health<=4:u.health===1&&c.maxHealth>2);g.classList.toggle('selected',actorId===u.id);g.classList.toggle('surrounded',E.surrounded(state,u,E.other(u.team)));g.classList.toggle('targetable',targetable);g.classList.toggle('spent',human&&mine&&!mvReady&&!jbReady);g.classList.toggle('rival',u.team!==viewTeam());
 const left=[],right=[];if(E.frozen(state,u))left.push(['frozen']);else if(u.chill)left.push(['chill',u.chill]);else if(E.warmed(state,u))left.push(['warm']);if(u.spores)left.push(['spore',u.spores]);if(E.rooted(state,u))left.push(['root']);if(u.power)right.push(['power','+'+u.power]);if(u.mark)right.push(['mark']);if(u.momentum)right.push(['push','+1']);
 if(state.extraction?.carrierId===u.id)right.push(['clock']);
 if(u.evolved)right.push(['consume']);
 if(g.classList.contains('surrounded'))left.push(['range']);
 if(Field.unit(g,{u,front:frontView(u),left,right,showDots,mvReady,jbReady,carrier:E.carries(state,u),badgeIcon}))continue;
 g.innerHTML=`<path class="unit-hit" d="${rhex(0,0,43.7)}" fill="transparent" pointer-events="inherit"/><g pointer-events="none" fill="#211904" style="filter:blur(3px)"><ellipse cx="4" cy="7" rx="24" ry="15" opacity=".44"/><ellipse cy="17" rx="18" ry="5" opacity=".65"/></g><g class="unit-art" style="animation-delay:-${(Date.now()+u.id.length*397)%2600}ms">${Field.figure(u.characterId,frontView(u))}</g><g transform="translate(0 27) scale(${u.isGeneral?'.90':'.80'})">${hpPill(u.health,u.shield,T,showDots&&!u.isGeneral||showDots&&u.isGeneral?[mvReady,jbReady]:null,u.isGeneral)}</g>${left.map((b,i)=>badgeIcon(-25,-22+i*22,...b)).join('')}${right.map((b,i)=>badgeIcon(25,-22+i*22,...b)).join('')}${E.carries(state,u)?'<g class="core-small" transform="translate(0 -34)"><path d="M0-9l8 4.5v9L0 9l-8-4.5v-9z" fill="#f4c443" stroke="#102225" stroke-width="2"/></g>':''}<g class="unit-name" transform="translate(0 -40)"><rect x="${-w/2}" y="-9" width="${w}" height="17" rx="8.5" fill="#102225"/><text y="3.8" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fbf4e4" letter-spacing=".5">${u.isGeneral?'♛ ':''}${nm}</text></g>`;
 Crew.rig(g,u.characterId,frontView(u));
 }for(const g of [...host.children])if(!state.units[g.id.slice(5)])g.remove();
 $('#objective').innerHTML=state.core.mode==='ground'?(()=>{const {x,y}=xy(state.core.position);return `<g transform="translate(${x} ${y})"><g class="core-token"><circle r="22" fill="#f4c443" opacity=".2"/><path d="M0-17l14 8.5v17L0 17l-14-8.5v-17z" fill="#f4c443" stroke="#273f43" stroke-width="2.4" stroke-linejoin="round"/><path d="M0-8l7 4v8l-7 4-7-4v-8z" fill="#fff1bf"/></g></g>`;})():'';
}
function summary(d){return E.isAssault(state)&&d.assaultShortText?d.assaultShortText:d.shortText||d.text;}
// Effect icons for a card, read from its data (max 3).
function cardChips(d){const e=d.effect,chips=[],add=(id,n)=>{if(chips.length<3&&!chips.some(c=>c[0]===id))chips.push([id,n]);};const fac=factionOfDef(d),res=fac==='robots'?'charge':fac==='squirrels'?'acorn':'spore',hasRes=fac==='aliens'||!!sharedRes(fac);
 if(e.handler==='build'){const b=CH[e.buildingId];add('build',b.maxHealth);return chips;}
 const dmg=e.damage||e.centerDamage;if(dmg)add('jab',dmg);
 for(const o of e.ops||[]){const t=o.type;if(['hit','areaHit','detonate','drain'].includes(t))add('jab',o.amount);else if(['shield','teamShield','optionalShield','infectedShield','symbioticShield'].includes(t))add('shield',o.amount);else if(['heal','teamHeal'].includes(t))add('heal',o.amount);else if(['chill','areaChill','spreadChill'].includes(t))add('chill',o.amount);else if(t==='shatter')add('shatter',o.amount+'+');else if(t==='thaw')add('thaw');else if(['spore','spread','proliferate','adjacentSpores','sporeBounce'].includes(t))add('spore',o.amount);else if(t==='consume')add('consume');else if(['move','blink'].includes(t))add('move',o.amount);else if(['push','pull','pushAll','swap'].includes(t))add('push',o.amount);else if(['root','optionalRoot'].includes(t))add('root');else if(['power','teamPower'].includes(t))add('power',o.amount);else if(['readyMove','readyJab'].includes(t))add('ready');else if(['mark','splashMark'].includes(t))add('mark');else if(t==='draw')add('draw',o.amount);else if(['gain','formationGain','koGain'].includes(t)&&hasRes)add(res,'+'+(o.amount||1));}
 if(e.shield||e.shieldEach||e.retreatShield||e.pickupShield||(e.handler==='shield_self'&&e.amount))add('shield',e.shield||e.shieldEach||e.retreatShield||e.pickupShield||e.amount);
 if(e.handler==='heal')add('heal',e.amount);
 if(e.maxSteps||e.maxStepsAfter)add('move',e.maxSteps||e.maxStepsAfter);
 if(e.pull||e.push||e.handler==='swap')add('push',e.pull||e.push);
 if(['mark_many','primer'].includes(e.handler))add('mark');
 if(e.spend&&hasRes)add(res,'−'+(['all','upTo4'].includes(e.spend)?'X':e.spend));
 return chips;}
const chipHTML=chips=>chips.map(([id,n])=>`<span class="chip">${inkIcon(id,16)}${n!=null?`<b>${n}</b>`:''}</span>`).join('');
// For neutral buildings the paid cost can depend on which deployed crew casts
// it. Show the selected caster's cost, or the cheapest available legal caster's.
function handEnergyCost(d,t,id){
 const owner=d.actor==='anyFriendly'?null:state.units[t+':'+d.actor];
 if(owner)return E.cardCost(state,d,owner);
 const eligible=E.alive(state,t).filter(u=>!u.isGeneral&&!E.frozen(state,u));
 const chosen=selectedCard===id?eligible.find(u=>u.id===actorId):null;
 return chosen?E.cardCost(state,d,chosen):eligible.length?Math.min(...eligible.map(u=>E.cardCost(state,d,u))):E.cardCost(state,d,null);
}
let lastHand=[];
function renderHand(){const t=onlineEnabled&&onlineView?.state?onlineView.you:state.mode==='solo'&&!scene&&!replay?'S':state.activeTeam,p=state.players[t],hidden=!onlineEnabled&&((state.mode==='solo'&&t==='N')||modalOpen&&state.mode==='local');
 {const fc=document.activeElement?.closest?.('#hand [data-card]')?.dataset.card;if(fc)requestAnimationFrame(()=>{if(document.activeElement===document.body||!document.activeElement)$('#hand [data-card="'+fc+'"]')?.focus({preventScroll:true});});}$('#hand').innerHTML=hidden?'<div class="empty-hand">Opponent’s cards are private.<br>They are planning their next move…</div>':p.hand.length?p.hand.map((id,i)=>{const d=cardDef(id),owner=d.actor==='anyFriendly'?null:state.units[t+':'+d.actor],cost=handEnergyCost(d,t,id),fac=factionOfDef(d)||'neutral',build=d.effect.handler==='build'?CH[d.effect.buildingId]:null,sig=d.kind==='signature',family=sig?CH[d.actor].name+' only':build?(fac==='neutral'?'Neutral':faction(fac).species)+' building':d.faction?faction(d.faction).species+' spell':'Neutral spell',reach=cardReach(d),bottom=sig&&!owner?.position?CH[d.actor].name.toUpperCase()+' IS OUT':reach?.long||(build?'Builds · '+build.maxHealth+' HP':sig?'Personal card':'Any crew member'),isNew=settings.motion&&!lastHand.includes(id);
  return `<button class="command-card ${fac} ${selectedCard===id?'active':''} ${p.energy<cost?'unaffordable':''} ${owner&&!owner.position?'owner-out':''} ${isNew&&renderHand.ready?'dealt':''}" style="--i:${i};${cardFaceStyle(d)}" data-design="${d.id}" data-card="${id}"${paintedMark(d)}${rarityAttrs('card',d.id)} aria-pressed="${selectedCard===id}" aria-label="${esc(d.name)}${d.id==='cmd_swap'?' (exchange allied crew positions)':''}, ${esc(family)}. ${cost} energy${reach?'. Target: '+esc(reach.long):''}. ${esc(summary(d))}. ${rarityLabel('card',d.id)} rarity. Hold or press I for full card info." aria-keyshortcuts="I" ${replay||state.phase==='ended'?'disabled':''}>${orderCard(d,cost,rarityLabel('card',d.id),BE.trainedLevel(state.cardInstances[id]))}${sig&&!owner?.position?'<span class="roc-out">'+(owner?.deployments>=2?'Out':owner?.deployments?'Knocked out':'In reserve')+'</span>':''}${state.collectionRules?'<span class="battle-card-level" aria-label="Card level '+BE.trainedLevel(state.cardInstances[id])+'">Lv '+BE.trainedLevel(state.cardInstances[id])+'</span>':''}</button>`;}).join(''):'<div class="empty-hand">Hand empty. End your turn to draw back to five.</div>';
 if(!hidden){lastHand=[...p.hand];renderHand.ready=true;}requestAnimationFrame(fitCardNames);
 $('#deck-count').textContent=`${p.drawPile.length} in deck · ${p.discardPile.length} discarded · ${E.structures(state,t).length} built`;$$('[data-card]').forEach(el=>el.onclick=e=>{if(!humanTurn()&&!replay&&state.phase==='actions'){inspectCard(el.dataset.card);return;}const kb=e.detail===0&&!cycleMode;selectCard(el.dataset.card);if(kb)requestAnimationFrame(()=>($('[data-hex].available')||$('#tokens .unit.targetable')||$('#cancel:not([hidden])'))?.focus({preventScroll:true}));});
 // Stormbound-style cycle tab beside the hand: there while this turn's free cycle is unused, gone once it is.
 const cyc=$('#cycle-side');if(cyc){const can=!hidden&&!$('#hand').hidden&&canCycle(p);if(!can)cycleMode=false;cyc.hidden=!can;cyc.querySelector('span').textContent=cycleMode?'Cancel':selectedCard?'Cycle '+cardDef(selectedCard).name:'Free cycle';cyc.title=cycleLabel();cyc.setAttribute('aria-label',cyc.title);cyc.classList.toggle('armed',cycleMode);cyc.setAttribute('aria-pressed',String(cycleMode));document.body.classList.toggle('cycle-mode',cycleMode);}
}
// Phones: a long one-word card name shrinks until it fits its card (two-word names wrap first).
// Home Battle tab never scrolls: if the porch's controls would overflow (short landscape, a Resume card), scale them down to fit.
function fitHomePorch(){const p=$('.home-view.home-battle>.sb-porch');if(!p)return;const kids=[...p.children].filter(c=>c.getClientRects().length);kids.forEach(c=>c.style.removeProperty('zoom'));
 for(let i=0;i<3&&p.scrollHeight>p.clientHeight+1;i++){const cs=getComputedStyle(p),fixed=parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom)+(parseFloat(cs.rowGap)||0)*Math.max(0,kids.length-1),
  cur=parseFloat(kids[0]?.style.zoom||1),z=Math.max(.55,cur*(p.clientHeight-fixed)/(p.scrollHeight-fixed)-.005);kids.forEach(c=>c.style.zoom=z);}}
// Card names (deck tab and hand): every card shows its name at ONE size in an identical two-line ribbon.
// The size is the largest at which every card name in the game fits the ribbon's flat middle in two lines,
// measured once per ribbon width, so it never changes between hands or decks.
const NAME_FIT=new Map(),NAME_CANVAS=document.createElement('canvas').getContext('2d');let ALL_CARD_NAMES=null;
// Largest size at which a name wraps at spaces into two lines of width w. Text width is linear in size (letter spacing is
// in em), so words are measured once on a canvas at 100px and the answer is arithmetic: no layout passes.
// The first line may start after an indent (the cost hex covers the ribbon's top-left); the second line has the full width.
function twoLineSize(name,w,ls,ind=0){const words=name.split(/\s+/),sp=NAME_CANVAS.measureText(' ').width/100+ls,ws=words.map(x=>NAME_CANVAS.measureText(x).width/100+ls*x.length);
 const fits=s=>{let lines=1,cur=0;for(const x of ws){const add=(cur?sp:0)+x;if((cur+add)*s>(lines===1?w-ind:w)){if(!cur||x*s>w)return false;lines++;cur=x;}else cur+=add;}return lines<=2;};
 let lo=0,hi=40;for(let k=0;k<16;k++){const m=(lo+hi)/2;if(fits(m))lo=m;else hi=m;}return lo;}
// Every card name, one size per ribbon width, found on the canvas (1.5px safety margin) and cached. A single layout check of
// the names on screen steps it down if the browser ever disagrees; the corrected size is cached, so it stays fixed.
function uniformNames(group,sel,maxFs,minFs=6){const els=[...group.querySelectorAll(sel)].filter(e=>e.firstElementChild&&e.getClientRects().length);if(!els.length)return;
 const t=els[0].firstElementChild,w=t.clientWidth,cs=getComputedStyle(t),bf=getComputedStyle(t,'::before'),ind=bf.float!=='none'&&bf.content!=='none'?parseFloat(bf.width)||0:0,key=sel+'|'+w+'|'+ind+'|'+maxFs+'|'+cs.fontFamily;let fs=NAME_FIT.get(key);
 if(fs==null&&w>0){ALL_CARD_NAMES??=[...new Set(content.cards.map(d=>d.name))];const ls=(parseFloat(cs.letterSpacing)||0)/parseFloat(cs.fontSize);
  NAME_CANVAS.font=cs.fontWeight+' 100px '+cs.fontFamily;fs=maxFs;for(const n of ALL_CARD_NAMES)fs=Math.min(fs,twoLineSize(n,w-1.5,ls,ind));fs=Math.max(minFs,Math.floor(fs*4)/4);
  if(document.fonts?.status==='loaded')NAME_FIT.set(key,fs);}
 if(fs==null)return;group.style.setProperty('--nm-fs',fs+'px');
 for(let k=0;k<6&&fs>minFs&&els.some(e=>{const x=e.firstElementChild;return x.scrollWidth>x.clientWidth+.5||x.scrollHeight>x.clientHeight+.5;});k++){fs-=.25;group.style.setProperty('--nm-fs',fs+'px');NAME_FIT.set(key,fs);}}
function fitDeckNames(){for(const g of $$('.sb-card-grid'))uniformNames(g,'.sb-dc-name',phoneMQ.matches?11:12.5);}
function fitCardNames(){const h=$('#hand');if(h)uniformNames(h,'.card-name',phoneMQ.matches?10.5:12.5);}
function cycleLabel(){
 if(cycleMode)return 'Cancel Cycle and keep your hand.'
 return selectedCard?'Cycle '+cardDef(selectedCard).name+' now. Free once per turn. Cannot undo.':'Drag a card here to swap it for a new one. Free once per turn.'
}
function canCycle(p){return !!p&&humanTurn()&&(!tutorial?.step||stage()?.expect==='cycle')&&!shut('more')&&!scene&&!replay&&state.phase==='actions'&&p.cyclesUsed===0&&p.hand.length>0;}
// Explain the two actions without intercepting taps, changing targeting, or
// opening a second dialog. Native focus and short touch get the same copy.
const actionHelpTarget='[data-design="cmd_swap"], #cycle-side, #cycle-selected, #cycle';
let helpTimer;
function dismissActionHelp(){clearTimeout(helpTimer);const tip=document.getElementById('order-help');if(tip)tip.hidden=true;}
function showActionHelp(e){
 const el=e.target.closest?.(actionHelpTarget);
 if(tutorial?.step||cycleMode||!el || el.disabled || el.hidden || el.offsetWidth===0){dismissActionHelp();return;}
 const swap=el.dataset.design==='cmd_swap';
 const tip=document.getElementById('order-help');
 tip.textContent=swap&&!cycleMode?'Swap: exchange two allied crew positions.':cycleLabel();
 tip.hidden=false;
 const a=el.getBoundingClientRect(),t=tip.getBoundingClientRect(),v=document.documentElement.clientWidth;
 tip.style.left=Math.max(8,Math.min(v-t.width-8,a.left+(a.width-t.width)/2))+'px';
 tip.style.top=(a.top>=t.height+12?a.top-t.height-7:Math.min(innerHeight-t.height-8,a.bottom+7))+'px';
 clearTimeout(helpTimer);if(e.type==='pointerdown')helpTimer=setTimeout(dismissActionHelp,2300);
}
document.addEventListener('focusin',showActionHelp);
document.addEventListener('focusout',e=>{if(e.target.closest?.(actionHelpTarget))dismissActionHelp()});
document.addEventListener('pointerdown',showActionHelp,{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.getElementById('order-help').hidden){e.preventDefault();e.stopImmediatePropagation();dismissActionHelp();}},true);
window.addEventListener('resize',dismissActionHelp);
document.addEventListener('scroll',dismissActionHelp,true);
function cycleTap(){const p=state.players[state.activeTeam];if(!canCycle(p))return;if(selectedCard){const t=state.activeTeam,before=[...p.hand];cycleMode=false;commit({type:'cycle',cardId:selectedCard});focusDrawn(t,before);return;}if(!cycleMode&&hasSelection())clearSelection();cycleMode=!cycleMode;render();}
function renderCrew(){const t=viewTeam();$('#crew').innerHTML=E.units(state).filter(u=>u.team===t).map(u=>{const c=CH[u.characterId],mv=basicUsed(u,'step'),jb=basicUsed(u,'jab');return `<button class="crew-card ${actorId===u.id?'selected':''} ${u.isGeneral?'is-general':''} ${u.position?'':'knocked'} ${u.position&&mv&&jb?'spent':''}" data-crew="${u.id}"${rarityAttrs('unit',c.id)} title="${c.name}: ${c.role}"><span class="crew-portrait">${robot(u.characterId,t,50)}</span><div><strong class="crew-name">${c.name}${u.isGeneral?'<span class="crown">♛</span>':''}</strong>${!u.isGeneral&&!u.position&&state.deploymentMode==='paid'&&u.deployments<2?`<span class="crew-deploy-price">${u.deployments?'Redeploy':'Deploy'} ${E.deployCost(state,u)} energy</span>`:''}<span class="family-text">${rarityBadge('unit',c.id)} ${unitFaction(u.characterId).species} · ${u.isGeneral?'GENERAL':esc(c.passive?.name||'Crew')}${u.position?'':' · '+returnLabel(u)}${u.evolved&&c.evolution?' · '+c.evolution.name:''}</span>${statChips(!u.position&&state.deploymentMode==='paid'&&u.deployments<2?E.unitMaxHealth(u):u.health,E.unitMaxHealth(u),u.position?E.moveRange(state,u):E.speed(u),E.jabPower(u),E.jabRange(u))}${u.position?`<span class="crew-action-status"><span class="ready-tag ${mv?'used':''}" title="Basic Move ${mv?'used':'ready'}">Move</span><span class="ready-tag ${jb?'used':''}" title="Basic Attack ${jb?'used':'ready'}">Attack</span></span>`:''}<span class="health-pips">${Array.from({length:E.unitMaxHealth(u)},(_,i)=>`<i class="${i<(!u.position&&state.deploymentMode==='paid'&&u.deployments<2?E.unitMaxHealth(u):u.health)?'full':''}"></i>`).join('')}${u.shield?`<span class="shield-count">◇${u.shield}</span>`:''}</span></div></button>`;}).join('');$$('[data-crew]').forEach(el=>el.onclick=()=>{const u=state.units[el.dataset.crew];if(state.deploymentMode==='paid'&&!u.position&&!u.isGeneral){showReturns();return;}if((mode==='general'||actorId===el.dataset.crew)&&humanTurn()){pickUnit(el.dataset.crew);return;}if(hasSelection()&&humanTurn()){if(selectedCard&&cardDef(selectedCard).kind==='signature')pickUnit(el.dataset.crew);else chooseActor(el.dataset.crew);}else if(humanTurn())selectBasic('step',el.dataset.crew);else inspect(el.dataset.crew);});}
function actionFocus(a){
 // In a puzzle, let the player choose both halves of Siphon and Tag.
 // Reuse the two-tap order cursor so Cancel and changing cards reset it.
 if(scene&&firstBuildHex&&a.type==='play'){
  if(a.recipientId)return E.eq(state.units[a.targetId].position,firstBuildHex)?[state.units[a.recipientId].position]:[];
  if(a.targetIds){
   const targets=a.targetIds.map(id=>state.units[id].position);
   return targets.some(p=>E.eq(p,firstBuildHex))?targets.filter(p=>!E.eq(p,firstBuildHex)):[];
  }
 }
 const alt=(state.collectionRules||state.mantle)&&BE.alternativeFocus(state,a);if(alt?.length)return alt;if(a.hexes)return firstBuildHex?(a.hexes.some(p=>E.eq(p,firstBuildHex))?a.hexes.filter(p=>!E.eq(p,firstBuildHex)):[]):a.hexes;if(a.type==='thaw')return [state.units[a.targetId]?.position].filter(Boolean);if(a.hex)return [a.hex];const h=a.type==='basic'?a.action:a.type==='general'?'spell':cardDef(a.cardId)?.effect.handler;if(a.path?.length&&h!=='backstep')return [a.path.at(-1)];const ids=a.targetIds||[a.targetId||a.actorId];return ids.map(id=>E.entity(state,id)?.position).filter(Boolean);}

function describe(a){
 if(a.type==='construct'){
  const plan=C.buildings.find(b=>b.builderId===state.units[a.actorId]?.characterId);
  return name(a.actorId)+' builds '+plan.name+' · '+plan.energy+' energy';
 }
 const familyTitle=FamilyHUD.title(state,a,C);if(familyTitle)return familyTitle;if((state.collectionRules||state.mantle)&&BE.isVariant(a))return BE.orderTitle(state,a,C,battleCopy);if(a.type==='deploy')return (state.units[a.unitId].deployments?'Redeploy ':'Deploy ')+name(a.unitId)+' · '+E.deployCost(state,state.units[a.unitId])+' energy';if(a.type==='thaw')return 'Thaw '+name(a.targetId)+' · 1 energy';if(a.type==='travel')return name(a.actorId)+': travel through '+name(a.buildingId)+' → '+name(a.exitId);if(a.type==='structure')return ({fire:'Fire at ',repair:'Repair ',dismantle:'Dismantle '}[a.action])+name(a.targetId||a.buildingId);
 const actor=name(a.actorId),d=a.type==='general'?abilityDef(state.units[a.actorId]):a.type==='basic'?{name:{step:'Move',jab:'Attack',handoff:'Pass'}[a.action]}:cardDef(a.cardId),h=a.type==='basic'?a.action:a.type==='general'?'spell':d.effect.handler,targets=(a.targetIds||[a.targetId]).filter(Boolean).map(name).join(' + '),movement=a.path?.length?'Move '+a.path.length:'';
 if(h==='build')return actor+': construct '+(d.effect.count===2?'2 Phase Gates':CH[d.effect.buildingId].name);
 if(['move','step'].includes(h))return actor+': '+movement+' '+(a.path.length===1?'hex':'hexes');
 if(h==='handoff')return 'Pass core: '+actor+' → '+targets;
 if(h==='jab')return actor+' jabs '+targets;
 if(h==='lunge')return (movement?movement+' → ':'')+'Lunge at '+targets;
 if(h==='backstep')return 'Hit '+targets+(movement?' → retreat and shield':' → stay');
 if(h==='siphon')return 'Siphon '+targets+' → support '+name(a.recipientId);
 if(h==='snatch'&&E.isAssault(state))return (movement||'Move')+' → gain 1 shield';
 if(h==='snatch')return (movement||'Stay')+' → snatch core if adjacent';
 if(h==='shield_self')return d.name+': '+actor;
 if(h==='scatterburst')return 'Blast this hex + its 6 neighbors';
 if(h==='emp')return 'EMP: strip shields and Mark enemies in this area';
 return d.name+': '+(targets||actor);
}

function basicUsed(u,action){const field=action==='step'?'basicMoveTurn':action==='jab'?'basicJabTurn':null;return !!field&&!!u&&u[field]===state.globalTurn;}
function selectionBlockReason(){const u=state.units[actorId];if(!u)return null;const who=CH[u.characterId].name;if(!u.position)return state.deploymentMode==='paid'?who+(u.deployments>=2?' is permanently out. Cycle this personal card.':(u.deployments?' is knocked out. ':' is in reserve. ')+returnLabel(u)+'. Deploy from the tray'+(state.players[state.activeTeam].cyclesUsed?'.':', or Cycle this card.')) :who+' is out. '+returnLabel(u)+'. Knockouts miss 3 own turns.';if(E.frozen(state,u))return who+' is Frozen. Thaw: 1 energy; ally Cleanse; or wait until turn end.';if(basicUsed(u,mode)&&!available.length)return who+' already used its basic '+(mode==='step'?'Move':'Attack')+' this turn. Play '+(mode==='step'?'a movement':'an attack')+' card to '+(mode==='step'?'move':'attack')+' again.';const d=mode==='general'?abilityDef(u):mode==='printed'?cardDef(selectedCard):null;if(mode==='general'&&u.generalAbilityTurn===state.globalTurn)return who+' used its command this turn.';const h=d?.effect.handler||mode;if(h==='build'){const b=CH[d.effect.buildingId];if(E.structures(state,u.team).length+(d.effect.count||1)>C.rules.buildingLimits[b.faction])return d.effect.count===2?'Phase Gate needs 2 free slots. Dismantle first.': 'Faction limit: '+C.rules.buildingLimits[b.faction]+' buildings. Dismantle first.';if(!['gate','tunnel'].includes(b.kind)&&E.structures(state,u.team).some(v=>v.characterId===b.id))return b.name+' is in play. Rebuild after destruction/dismantling.';}if(E.rooted(state,u)&&(h==='step'||h==='move'||d?.effect.ops?.some(o=>['move','blink'].includes(o.type))))return who+' is Rooted through next own turn. Attacks/nonmoving spells and pushes/swaps still work.';if(d?.effect.spend&&sharedRes(state.players[u.team].faction)){const need=['all','upTo4'].includes(d.effect.spend)?1:d.effect.spend;if((state.players[u.team].resource||0)<need)return d.name+' needs '+need+' shared '+sharedRes(state.players[u.team].faction)+'. Gather with a teammate first.';}if(d?.effect.ops?.some(o=>o.type==='shatter')&&!E.alive(state,E.other(u.team)).some(v=>E.cold(state,v)))return 'Shatter needs a Chilled or Frozen enemy. Add Chill first.';if(d?.effect.ops?.some(o=>['consume','requireSpore'].includes(o.type))&&!E.alive(state,E.other(u.team)).some(v=>v.spores>0))return d.name+' needs a spored enemy. Seed Spores first.';if(E.carries(state,u)&&(['step','move','handoff','swap','intercept'].includes(h)||d?.effect.ops?.some(o=>['move','blink','swap'].includes(o.type)))&&!E.coreCanTravel(state))return 'Core travel spent. Pickup uses all travel; otherwise 2 hexes/turn.';if(mode==='handoff'&&!E.carries(state,u))return 'Only the carrier can Pass.';return null;}
function recompute(){
 if(tutorial?.step)tutorial.feedback=''
 available=hasSelection()?BE.battleOrders(E,state,{cardId:selectedCard,mode,actorId,buildingId:selectedBuilding}):[];// A unit tap offers both basic orders. The target chooses which one to send.
 if(mode==='step'&&actorId)available.push(...BE.battleOrders(E,state,{mode:'jab',actorId}),...FamilyHUD.extraOrders(E,state,actorId));
 if(tutorial)available=available.filter(guidedOrder);if(selectedAction&&!available.some(a=>JSON.stringify(a)===JSON.stringify(selectedAction)))selectedAction=null;}

function clearSelection(keepId=null){
 const unit=state.units[keepId];
 actorId=state.phase==='actions'&&unit?.position&&unit.team===state.activeTeam?unit.id:null;
 dropChoice=null;firstBuildHex=null;selectedBuilding=null;selectedCard=null;selectedAction=null;focused=null;available=[];mode='printed';}
function selfActionSelected(){if(!selectedAction||!['play','general','thaw'].includes(selectedAction.type)||selectedAction.hex||selectedAction.hexes||selectedAction.path?.length)return false;const actor=E.entity(state,actorId),targets=actionFocus(selectedAction);return !!actor?.position&&(!targets.length||targets.every(p=>E.eq(p,actor.position)));}
function finishSelection(targetTapped=false){if((state.collectionRules||state.mantle)&&!tutorial&&!scene&&!replay&&selectedAction&&BE.isVariant(selectedAction)&&humanTurn()&&(targetTapped||selfActionSelected())){showOrderSheet([selectedAction],'Choose evolution');return;}if(targetTapped&&typeof document!=='undefined'&&document.body.classList.contains('board-focus'))setBoardFocus(false);if(selectedAction&&!modalOpen&&!replay&&humanTurn()&&(targetTapped||selfActionSelected())){commit(selectedAction);return;}render();}
function prefsHTML(){const line=(k,label,help)=>`<div class="toggle-line"><label for="setting-${k}">${label}<small>${help}</small></label><input type="checkbox" id="setting-${k}" ${settings[k]?'checked':''}></div>`;return line('motion','Smooth animations','Bring the board to life.')+line('fastRival','Quick rival turns','Bots act twice as fast.')+line('contrast','Higher contrast','Stronger board lines, card labels and instructions.')+line('sound','Soft sound effects','Cards, chests and battle cues.')+line('music','Music','Harbor and battle music.');}
function bindPrefs(){for(const k of ['motion','fastRival','contrast','sound','music']){const el=$(`#setting-${k}`);if(el)el.onchange=e=>{settings[k]=e.target.checked;applySettings();if(k==='sound')sound();};}}
function confirmConcede(yes){modal(`<div class="sheet-heading"><h2>Concede this match?</h2></div><p>Your rival wins immediately. This ends the match.</p><div class="modal-actions"><button class="primary" id="keep-match">Keep playing</button><button class="danger" id="confirm-concede">Concede match</button></div>`,'match-sheet standard-sheet concede-sheet');$('#keep-match').onclick=closeModal;$('#confirm-concede').onclick=()=>{closeModal();yes();};}
// Where keyboard focus should land when an order is abandoned: the card, deploy slot or unit it began from.
function selectionHome(){return selectedCard?'#hand [data-card="'+selectedCard+'"]':mode==='deploy'&&actorId?'[data-deploy-pick="'+actorId+'"]':selectedBuilding?'[id="building-'+selectedBuilding+'"]':actorId?'[id="unit-'+actorId+'"]':null;}
function refocus(sel){requestAnimationFrame(()=>requestAnimationFrame(()=>{const now=document.activeElement;if(now&&now!==document.body)return;const t=sel&&$(sel);(t&&t.getClientRects().length?t:$('#end-turn'))?.focus({preventScroll:true});}));}
function focusDrawn(t,before){requestAnimationFrame(()=>requestAnimationFrame(()=>{if(modalOpen)return;const fresh=state.players[t].hand.find(x=>!before.includes(x));if(!fresh)return;$('#hand [data-card="'+fresh+'"]')?.focus({preventScroll:true});}));}
// A movement card on "Your call" has no order left to offer, so say why instead of selecting it.
function refuseMoveCard(id){if(tutorial?.step!=='finish')return false;const orders=BE.battleOrders(E,state,{cardId:id,mode:'printed',actorId:null});if(!orders.length||orders.some(guidedOrder))return false;clearSelection();tutorial.feedback=cardDef(id).name+' moves a unit. Win without moving: tap a unit, then the general.';render();return true;}
function selectCard(id){if(!humanTurn()||shut('cards'))return;if(selectedCard===id&&!cycleMode){dismissOrder();return;}dropChoice=null;if(cycleMode){cycleMode=false;document.body.classList.remove('cycle-mode');const t=state.activeTeam,before=[...state.players[t].hand];commit({type:'cycle',cardId:id});focusDrawn(t,before);return;}if(refuseMoveCard(id))return;firstBuildHex=null;selectedBuilding=null;sound('pick');selectedCard=id;mode='printed';selectedAction=null;focused=null;const d=cardDef(id);actorId=d.actor==='anyFriendly'?null:`${state.activeTeam}:${d.actor}`;if(!state.units[actorId])actorId=null;recompute();if((!tutorial||tutorialSelfOrder())&&available.length===1&&actorId&&!available[0].hexes)selectedAction=available[0];finishSelection();}
// Cancel the actor as well as the order, without spending energy.
function dismissOrder(){
 cycleMode=false
 clearSelection()
 dismissActionHelp()
 render()
}
// Reading a rule is part of choosing the order. Keep the live targets
// and the focus anchor intact, including words inside a disabled control.
const orderExplanation=target=>target.closest?.('#ferry-lesson,[data-kw],#kw-pop,#ferry-guide[data-kind="tip"]');
function outsideOrder(e){
 if(orderExplanation(e.target)||state?.familyVersion===1&&e.target.closest?.('#battle-evo-open'))return
 if(modalOpen||!humanTurn()||(!hasSelection()&&!cycleMode&&!actorId))return
 // These controls resolve the current order or select a new one themselves.
 if(e.target.closest?.('[data-hex],#tokens .unit,#building-tokens .building,[data-card],[data-deploy-pick],[data-basic],[data-actor],[data-option],#general-command,#thaw-command,#ferry-construct,#confirm,#cancel,#cycle,#cycle-side,#cycle-selected,#ferry-outcome,#action-options'))return
 dismissOrder()
}
document.addEventListener('click',outsideOrder,true)
// Disabled buttons do not dispatch clicks on mobile or desktop.
document.addEventListener('pointerup',e=>{
 if(e.isPrimary&&e.button===0&&!modalOpen&&(hasSelection()||cycleMode)&&humanTurn()&&!orderExplanation(e.target)&&e.target.closest?.('#app button:disabled'))dismissOrder()
},true)
function selectBasic(action,id=null){
 if(!humanTurn())return;
 const previous=id||actorId,u=state.units[previous];
 if(action!=='handoff'&&(!u?.position||u.team!==state.activeTeam))return;
 if(!id&&mode===action&&actorId){dismissOrder();return;}
 clearSelection(previous);mode=action;
 if(action==='handoff'&&state.core.mode==='carried'&&state.units[state.core.carrierId].team===state.activeTeam)actorId=state.core.carrierId;recompute();if(action!=='construct'&&(!tutorial||tutorialSelfOrder())&&available.length===1&&actorId&&!available[0].hexes)selectedAction=available[0];finishSelection();}
function selectThaw(){if(!humanTurn()||shut('more'))return;const chosen=state.units[actorId];clearSelection();mode='thaw';actorId=chosen&&chosen.team===state.activeTeam&&E.cold(state,chosen)?chosen.id:null;recompute();if(actorId&&available.length===1&&!available[0].hexes)selectedAction=available[0];finishSelection();}
function selectGeneral(){if(!humanTurn()||shut('more'))return;if(mode==='general'){dismissOrder();return;}const g=E.general(state,state.activeTeam);if(!g)return;clearSelection();mode='general';actorId=g.id;recompute();if(available.length===1)selectedAction=available[0];finishSelection();}
function chooseActor(id){
 if(dropChoice&&dropChoice.card===selectedCard){
  if(!dropChoice.actors.includes(id)){toast('Choose a highlighted crew member.');return}
  const p=dropChoice.p;dropChoice=null;actorId=id;selectedAction=null;recompute();pickHex(p);return
 }
 const u=state.units[id],d=selectedCard?cardDef(selectedCard):null;if(!u||u.team!==state.activeTeam)return;if(d&&d.actor!=='anyFriendly'&&d.actor!==u.characterId){toast(d.name+' belongs to '+CH[d.actor].name+' only.');return;}if(d&&u.isGeneral){toast('Generals use their own command ability and basic actions.');return;}actorId=id;firstBuildHex=null;focused=null;selectedAction=null;recompute();if((!tutorial||tutorialSelfOrder())&&available.length===1)selectedAction=available[0];finishSelection();}
function pickUnit(id){const u=state.units[id];
 // Let a learner recover from picking a card by following the highlighted unit.
 if(tutorial?.version===3&&tutorial.step&&selectedCard&&humanTurn()){
  const guide=stage()
  if(guide?.expect==='basic'&&guide.actorId===id){clearSelection();cycleMode=false;selectBasic('step',id);return}
 }
 // A second tap cancels the selection unless the unit is a legal self-target.
 if(hasSelection()&&u?.position&&actorId===id&&humanTurn()&&!available.some(a=>actionFocus(a).some(p=>E.eq(p,u.position)))){
  clearSelection();render();return
 }
 if(selectedBuilding&&['fire','travel','repair','dismantle','inspectStructure'].includes(mode)&&u?.team===state.activeTeam){if(['travel','repair'].includes(mode)&&!u.isGeneral)chooseActor(id);else selectBasic('step',id);return;}if(!u?.position)return;if(!humanTurn()){if(!busy)inspect(id);return;}if(!hasSelection()){if(cycleMode){cycleMode=false;if(u.team!==state.activeTeam){render();return}}if(u.team===state.activeTeam)selectBasic('step',id);else inspect(id);return;}if(!actorId&&u.team===state.activeTeam){chooseActor(id);return;}const targetActions=available.filter(a=>actionFocus(a).some(p=>E.eq(p,u.position)));if(targetActions.length){pickHex(u.position);return;}
 if(!tutorial&&!scene&&u.team===state.activeTeam&&
    (mode==='deploy'||mode==='general'||mode==='thaw'||selectedCard&&(u.isGeneral||cardDef(selectedCard).actor!=='anyFriendly'))){
  selectBasic('step',id);return
 }
 if(!tutorial&&!scene&&u.team!==state.activeTeam){dismissOrder();return}
 if(mode==='step'||mode==='jab'){
  if(u.team===state.activeTeam){selectBasic('step',id)}
  else dismissOrder()
  return
 }
 if(selectedCard&&cardDef(selectedCard).kind==='signature'&&u.team===state.activeTeam&&cardDef(selectedCard).actor!==u.characterId){toast(cardDef(selectedCard).name+' belongs to '+CH[cardDef(selectedCard).actor].name+' only.');return;}if(u.team===state.activeTeam&&(mode!=='printed'&&mode!=='general'||cardDef(selectedCard)?.actor==='anyFriendly'))chooseActor(id);else toast(mode==='printed'&&u.isGeneral&&u.team!==state.activeTeam&&actorId&&E.dist(state.units[actorId].position,u.position)>2?'Target the general from within 2 hexes.':mode==='printed'&&u.isGeneral&&cardDef(selectedCard)?.effect.handler==='heal'?'General damage is permanent. Healing restores crew.':selectionBlockReason()||(mode==='step'?'Hex occupied. Choose a highlighted free hex.':'Invalid target. Choose a highlighted target.'));}

function pickHex(p){if(cycleMode&&humanTurn()){dismissOrder();return}if(!humanTurn())return;if(!hasSelection()){if(actorId)dismissOrder();return}if(!actorId){const u=E.at(state,p);if(u?.team===state.activeTeam)chooseActor(u.id);else dismissOrder();return;}const actions=available.filter(a=>actionFocus(a).some(v=>E.eq(v,p)));if(!actions.length){dismissOrder();return}
 if(scene&&selectedCard&&!firstBuildHex&&actions.some(a=>a.recipientId||a.targetIds?.length>1)){
  firstBuildHex={...p};selectedAction=null;focused=null;render();
  $('#instruction').textContent=actions.some(a=>a.recipientId)?'Choose the ally who receives the shield.':'Choose the second enemy to mark.';
  return;
 }
 if(selectedCard&&cardDef(selectedCard).effect.count===2&&!firstBuildHex){firstBuildHex={...p};selectedAction=null;focused=null;render();return;}focused=p;if(!tutorial&&!scene&&!replay&&BE.needsOrderChoice(state,actions)){selectedAction=null;showOrderSheet(actions,actions.every(a=>a.action==='step')?'Choose your route':'Choose your order');return;}selectedAction=actions.sort((a,b)=>(a.path?.length||0)-(b.path?.length||0)||(b.targetIds?.length||0)-(a.targetIds?.length||0))[0];finishSelection(true);}
function previewHTML(a){let next;try{next=E.apply(state,a,{record:false});}catch{return '';}const changes=[];const wrench=BE.wrenchPreview(state,next,a,C,{view:viewTeam(),allowOwn:humanTurn(),replay:!!replay});if(wrench)changes.push('<span class="preview-change">'+esc(wrench)+'</span>');for(const u of E.combatants(state)){const v=E.entity(next,u.id)||{health:0,shield:0,position:null};if(v.health!==u.health||v.shield!==u.shield)changes.push(`<span class="preview-change ${u.team!==state.activeTeam?'preview-danger':''}">${CH[u.characterId].name}: ${v.health-u.health?`${v.health-u.health} health `:''}${v.shield-u.shield?`${v.shield-u.shield>0?'+':''}${v.shield-u.shield} shield`:''}${!v.position?(v.inside?' · SHELTERED':u.isBuilding?' · DESTROYED':' · KNOCKOUT'):''}</span>`);}for(const u of E.units(state)){const v=next.units[u.id];if((v.chill||0)!==(u.chill||0))changes.push('<span class="preview-change">'+CH[u.characterId].name+': '+(v.chill||0)+' / 3 Chill</span>');if(E.frozen(next,v)&&!E.frozen(state,u))changes.push('<span class="preview-change preview-danger">'+CH[u.characterId].name+' becomes Frozen · no actions until thawed.</span>');if(E.frozen(state,u)&&!E.frozen(next,v))changes.push('<span class="preview-change">'+CH[u.characterId].name+' Thaws · gains Warm.</span>');if(!E.warmed(state,u)&&E.warmed(next,v)&&!E.frozen(state,u))changes.push('<span class="preview-change">'+CH[u.characterId].name+' gains Warm · blocks Chill.</span>');if((v.spores||0)!==(u.spores||0))changes.push('<span class="preview-change">'+CH[u.characterId].name+': '+(v.spores||0)+' Spores</span>');if(v.root&&!u.root)changes.push('<span class="preview-change">'+CH[u.characterId].name+' becomes Rooted</span>');if(v.power&&!u.power)changes.push('<span class="preview-change">'+CH[u.characterId].name+' gains Power +'+v.power+'</span>');}const rp=next.players[state.activeTeam],before=state.players[state.activeTeam];if(rp.resource!==before.resource&&sharedRes(rp.faction))changes.push('<span class="preview-change">Shared '+faction(rp.faction).resource+': '+rp.resource+'</span>');if((next.zones||[]).length>(state.zones||[]).length)changes.push('<span class="preview-change">Field placed · triggers on the next entering enemy</span>');for(const e of next.events.filter(e=>e.type==='ready'))changes.push('<span class="preview-change">'+name(e.unitId)+': basic '+(e.action==='step'?'Move':'Attack')+' readied (one bonus per turn).</span>');for(const e of next.events.filter(e=>e.type==='build'))changes.push('<span class="preview-change">Build '+e.name+' · activates next own turn.</span>');for(const e of next.events.filter(e=>e.type==='evolve'))changes.push('<span class="preview-change">'+name(e.unitId)+' evolves into '+e.name+'.</span>');if(next.core.mode==='carried'&&JSON.stringify(next.core)!==JSON.stringify(state.core))changes.push(`<span class="preview-change">◆ ${name(next.core.carrierId)} takes the core.</span>`);if(state.extraction&&!next.extraction)changes.push('<span class="preview-change">Extraction interrupted.</span>');return `<strong>${describe(a)}</strong>${changes.join('')}`;}
function stepState(){if(!humanTurn())return 0;if(selectedAction)return 3;if(hasSelection()&&(actorId||selectedBuilding))return 2;return 1;}
const voiceCache={};function voiceFor(t){const g=E.isAssault(state)?E.general(state,t):null,id=g?.characterId||state.players[t].characterIds?.[0];if(!id)return '';const k=id+t;return voiceCache[k]??=`url("data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(robot(id,t,64).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '))))}")`;}
// Whose turn: a coloured pill in the top bar (gold = you, coral = opponent, teal/coral for pass & play) and a body class.
// Phones in portrait have no details panel during an order, so a selected unit's live stats and its one defining rule
// take the turn plaque's place (it is your turn while you select). Tap it for the full inspection. The board keeps its size.
function renderReadout(){const pill=$('#turn-pill');if(!pill)return;let ro=$('#sel-readout');if(!ro){ro=document.createElement('button');ro.id='sel-readout';ro.type='button';ro.className='sel-readout';ro.hidden=true;pill.after(ro);ro.onclick=()=>{if(ro.dataset.unit)inspect(ro.dataset.unit);};}
 const u=actorId&&state.units[actorId],show=rowToolsMQ.matches&&!!u?.position&&!u.isBuilding&&humanTurn()&&!tutorial?.step&&!scene&&!replay&&state.phase==='actions';
 ro.hidden=!show;document.body.classList.toggle('sel-readout-on',show);if(!show){ro.dataset.unit='';return;}
 const c=CH[u.characterId],r=definingRule(c),mv=E.moveRange(state,u),stat=(ic,v,k)=>`<span class="ro-stat ${k}">${inkIcon(ic,11)}${v}</span>`;
 ro.dataset.unit=u.id;ro.innerHTML=`<span class="ro-name"><b data-user-text>${u.isGeneral?'♛ ':''}${esc(c.name)}</b>${r?`<small data-user-text>${esc(r.name)}</small>`:''}</span><span class="ro-stats">${stat('heart',u.health,'hp')}${u.shield?stat('shield',u.shield,'sh'):''}${stat('move',mv,'mv')}${stat('jab',E.jabPower(u),'jb')}${stat('range',E.jabRange(u),'rg')}</span>`;
 ro.setAttribute('aria-label',`${c.name}: ${u.health} health${u.shield?', '+u.shield+' shield':''}, move ${mv}, jab ${E.jabPower(u)}, range ${E.jabRange(u)}.${r?' '+r.name+': '+ruleLine(r):''} Open full details`);
 return ()=>{const host=ro.offsetParent;if(host){const hr=host.getBoundingClientRect(),pr=pill.getBoundingClientRect(),acts=$('.topbar .top-actions')?.getBoundingClientRect(),room=Math.max(pr.width,(acts&&acts.left>pr.right?acts.left:pr.right)-pr.left-6);Object.assign(ro.style,{left:(pr.left-hr.left)+'px',top:(pr.top-hr.top)+'px',minWidth:pr.width+'px',maxWidth:room+'px',height:pr.height+'px'});}};}
function renderTurnPill(){const pill=$('#turn-pill'),who=$('#turn-who');if(!pill||!who)return;const ended=state.phase==='ended',local=state.mode==='local',online=onlineEnabled&&onlineView?.state,mine=!ended&&!replay&&(online?state.activeTeam===onlineView.you:local?true:state.activeTeam===viewTeam());
 who.textContent=$('#phase-title').textContent;pill.classList.toggle('mine',mine&&(!local||state.activeTeam==='S')&&!(online&&onlineView.you==='N'));pill.classList.toggle('north',!ended&&(local||online&&onlineView.you==='N'&&mine)&&state.activeTeam==='N');pill.classList.toggle('theirs',!ended&&!replay&&!mine);pill.classList.toggle('thinking',!ended&&!mine&&!!busy);pill.classList.toggle('over',ended);
 document.body.classList.toggle('rival-turn',!ended&&!replay&&!mine);}
function turnBudget(t){return state.boardTest&&t==='S'?C.rules.assault.maxEnergy:E.energyAllowance(state,t)}
function renderCommand(){const t=state.activeTeam,p=state.players[t],human=humanTurn(),hudTeam=battleHudTeam(),hud=state.players[hudTeam],budget=turnBudget(hudTeam);{const ins=$('#instruction'),v=voiceFor(viewTeam());ins.classList.toggle('has-voice',!!v&&!replay);if(v)ins.style.setProperty('--voice',v);}$('#phase-title').textContent=scene?'Lesson '+(sceneIndex+1):replay?'Replay':state.phase==='ended'?'Match over':t==='S'?(state.mode==='local'?'South’s turn':'Your turn'):state.mode==='local'?'North’s turn':'Opponent’s turn';renderTurnPill();$('#energy').innerHTML='<b class="energy-count"><span class="ec-now">'+hud.energy+'</span><span class="ec-max"> / '+budget+'</span></b>'+Array.from({length:C.rules.maxEnergy},(_,i)=>'<span class="'+(i>=hud.energy?'spent':'')+' '+(i>=budget?'locked':'')+'">'+icon('bolt')+'</span>').join('');
 const meter=$('#energy'),round=Math.max(1,Math.ceil(state.globalTurn/2));
 const remaining=hud.energy+' energy left of '+budget+(hudTeam===t?' this turn.':' from your turn. Refills when you act.');
 const refill='Next allowance '+Math.min(C.rules.maxEnergy,budget+1)+'. Maximum '+C.rules.maxEnergy+'.';
 meter.title=remaining+' '+refill;
 meter.setAttribute('role','img');
 meter.setAttribute('aria-label','Round '+round+'. '+remaining);
 meter.setAttribute('aria-description',refill);
 $('#end-turn').disabled=state.phase!=='actions'||replay||!human;$('#end-turn').classList.toggle('nudge',human&&!hasSelection()&&p.energy===0);if(endTurnFocus){if(state.phase!=='actions')endTurnFocus=false;else if(!$('#end-turn').disabled){endTurnFocus=false;refocus('#end-turn');}}$('#cycle').disabled=!selectedCard||p.cyclesUsed>0||!human;$('#cycle-hint').textContent=p.cyclesUsed?'used this turn':'1 free / turn';$('#confirm').hidden=true;$('#cancel').hidden=!hasSelection();{const cs=$('#cycle-selected');if(cs){
  cs.hidden=!(mode==='printed'&&selectedCard&&human&&!p.cyclesUsed&&!replay&&(!tutorial?.step||stage()?.expect==='cycle')&&!shut('more'));
  if(!cs.hidden){
   cs.title=cycleLabel();cs.setAttribute('aria-label',cs.title);
   $('#cycle').setAttribute('aria-label',cs.title);
  }
 }}$('#selected-details').innerHTML='';$('#action-options').innerHTML='';$('#preview').innerHTML='';$('#instruction').classList.remove('warn');
 const st=stepState();$('#steps').hidden=!human;$$('#steps li').forEach(li=>{const n=+li.dataset.step;li.classList.toggle('done',st>n);li.classList.toggle('now',st===n);});renderCoach();
 document.body.classList.toggle('placing-structure',!!(human&&!tutorial&&!replay&&actorId&&(mode==='construct'||(mode==='printed'&&selectedCard&&cardDef(selectedCard)?.effect?.handler==='build'))));
 document.body.classList.toggle('selecting',(hasSelection()||!!selectedBuilding)&&human);document.body.classList.toggle('card-mode',mode==='printed'&&!!selectedCard);document.body.classList.toggle('deploy-mode',mode==='deploy');document.body.classList.toggle('building-mode',!!selectedBuilding&&human);document.body.classList.toggle('basic-mode',['step','jab','handoff','thaw'].includes(mode)&&!selectedBuilding);{const key=[selectedCard,mode,actorId,selectedBuilding].join('|');if(key!==renderCommand.key){renderCommand.key=key;textOpen=false;renderCommand.resetScroll=true;}}
 const activeRobot=state.units[actorId];const tb=$('#thaw-command');tb.hidden=!E.alive(state,hudTeam).some(u=>E.cold(state,u));tb.disabled=!human||p.energy<1;tb.classList.toggle('active',mode==='thaw');tb.setAttribute('aria-label','Thaw · 1 energy');tb.setAttribute('aria-pressed',String(mode==='thaw'));const gb=$('#general-command'),g=E.general(state,hudTeam),ability=battleHudAbility(g);if(gb){gb.hidden=!E.isAssault(state);gb.disabled=!human||!g?.position;gb.innerHTML=ability?robot(g.characterId,hudTeam,30)+'<span>'+ability.name+'<small>General command · once per turn</small></span>'+(g.generalAbilityTurn===state.globalTurn?' <span class="used-badge">Used</span>':' <b>'+ability.energy+svgIcon('bolt')+'</b>'):'General ability';gb.setAttribute('aria-label',ability?ability.name+' · general command · '+ability.energy+' energy'+(g.generalAbilityTurn===state.globalTurn?' · used this turn':''):'General ability');gb.classList.toggle('active',mode==='general');}
 $$('[data-basic="handoff"]').forEach(el=>el.hidden=E.isAssault(state));
 {const fz=!!activeRobot&&E.frozen(state,activeRobot);document.body.classList.toggle('frozen-pick',fz);$$('[data-basic="step"],[data-basic="jab"]').forEach(el=>el.classList.toggle('frozen-off',fz));tb.classList.toggle('lead',fz);}
 $$('[data-basic]').forEach(el=>{const action=el.dataset.basic,label={step:'Move',jab:'Attack',handoff:'Pass'}[action],used=basicUsed(activeRobot,action);el.classList.toggle('active',mode===action);el.classList.toggle('used',used);el.innerHTML=svgIcon(action==='step'?'move':action==='jab'?'jab':'core','b-ico')+'<span class="b-label">'+label+'</span><small class="basic-value">'+(action==='step'?(activeRobot?'up to '+E.moveRange(state,activeRobot)+' hex'+(E.moveRange(state,activeRobot)>1?'es':''):'pick a unit'):action==='jab'?(activeRobot?E.jabPower(activeRobot)+' dmg · range '+E.jabRange(activeRobot):'basic attack'):'core')+'</small>'+(used?' <span class="used-badge">Used</span>':' <b>1'+svgIcon('bolt')+'</b>');el.title=used?CH[activeRobot.characterId].name+' already used its basic '+label+' this turn. Cards can grant extra actions.':action==='handoff'?'Pass the core to an adjacent ally for 1 energy.':label+' for 1 energy, once per unit per turn.';const basic=action==='step'||action==='jab';
  const canUse=!basic||!!activeRobot?.position&&activeRobot.team===t&&!used&&!E.frozen(state,activeRobot)&&
   BE.battleOrders(E,state,{mode:action,actorId}).length>0;
  el.disabled=!human||p.energy<1||!canUse;
  if(basic&&!activeRobot?.position)el.title='Select a unit first.';
  el.setAttribute('aria-pressed',String(mode===action));el.setAttribute('aria-label',used?el.title:'Basic '+label+' · 1 energy'+(basic?(activeRobot?.position?' · '+CH[activeRobot.characterId].name:' · Select a unit first'):''));});
 $('#basic-status').textContent=activeRobot?CH[activeRobot.characterId].name+': Move '+(basicUsed(activeRobot,'step')?'used':'ready')+' · Attack '+(basicUsed(activeRobot,'jab')?'used':'ready')+'. Reset effects can ready each basic once more per unit per turn.':'Per unit/turn: 1 basic Move + 1 basic Attack. Reset readies each once more.';
 if(selectedBuilding&&['fire','travel','repair','dismantle','inspectStructure'].includes(mode)&&!replay){renderBuildingCommand();return;}
 if(mode==='construct'&&!replay){renderConstruction(state,activeRobot,available,linkify);return;}
 if(mode==='thaw'&&!replay){$('#selected-details').innerHTML=(activeRobot?unitPlate(activeRobot):'')+'<div class="sel-card frost"><div class="sel-head"><strong>Thaw · 1 energy</strong></div><p class="selected-card-text open">'+linkify('Clear a friendly crew’s Chill/Frozen. Warm through next own turn end. No card/active caster needed.')+'</p></div>';$('#instruction').textContent=selectedAction?'Tap the cold teammate to Thaw it.':'Choose a cold teammate to Thaw.';if($('#inspect-selected'))$('#inspect-selected').onclick=()=>inspect(actorId);if(selectedAction)$('#preview').innerHTML=previewHTML(selectedAction);return;}
 if(mode==='deploy'&&!replay){const u=state.units[actorId];if(u){const c=CH[u.characterId],cost=E.deployCost(state,u),again=u.deployments>0;$('#selected-details').innerHTML=`<div class="sel-card deploy-sel ${c.faction}"><span class="deploy-sel-art">${robot(c.id,u.team,58)}<span class="dc-cost">${cost}</span></span><div><div class="sel-head"><strong>${again?'Redeploy':'Deploy'} ${c.name} · ${cost} energy</strong></div><p class="selected-card-text open">${linkify(again?'Final life: full health, statuses cleared. Next knockout is permanent.':'Full health on chosen home hex. Acts immediately with energy left.')}</p></div></div>`;$('#instruction').textContent=selectedAction?'Tap the highlighted lily to '+(again?'redeploy ':'deploy ')+c.name+' here.':'Tap a pale home hex to place '+c.name+'.';if(selectedAction)try{$('#preview').innerHTML=previewHTML(selectedAction);}catch{}}return;}
 if(replay){$('#instruction').textContent='Replay: step with the bar below. Command '+replay.index+' of '+replay.commands.length+'.';return;}
 if(state.practiceSession?.goal&&!hasSelection())$('#instruction').textContent=state.practiceSession.goal;else if(scene&&!hasSelection())$('#instruction').textContent=lessonTips[sceneIndex];else if(!human)$('#instruction').textContent=state.phase==='ended'?'Match complete. Open the menu to continue.':busy?'Opponent is planning…':'Opponent’s turn. Watch their moves.';else if(!hasSelection())$('#instruction').textContent=state.deploymentMode==='paid'&&E.units(state).some(u=>u.team===t&&E.canDeploy(state,u))?'Tap glowing crew to deploy. Hearts: lives left.':p.energy?'Choose unit or card.':'Out of energy. End your turn to refill.';
 if(hasSelection()){const basic=mode!=='printed'&&mode!=='general',d=mode==='general'?abilityDef(state.units[actorId]):basic?{name:{step:'Basic Move',jab:'Basic Attack',handoff:'Pass the core'}[mode],text:mode==='step'?'Move up to '+(activeRobot?E.moveRange(state,activeRobot)+(E.moveRange(state,activeRobot)===1?' hex':' hexes'):'your unit’s speed')+'. Costs 1 energy once per turn.':mode==='jab'?'Hit an enemy within '+(activeRobot?E.jabRange(activeRobot)+(E.jabRange(activeRobot)===1?' hex':' hexes'):'your unit’s range')+' for '+(activeRobot?E.jabPower(activeRobot):'your unit’s attack')+' damage. Needs line of sight. 1 energy, once per unit/turn; no card.':'Pass to adjacent ally: 1 energy, 1 of core’s 2 travel/turn.'}:cardDef(selectedCard);const cost=basic?1:E.cardCost(state,d,state.units[actorId]);
 const fac=basic||mode==='general'?(activeRobot?CH[activeRobot.characterId].faction:'neutral'):(factionOfDef(d)||'neutral'),owner=mode==='printed'&&d.kind==='signature'?CH[d.actor].name+' only':mode==='printed'&&d.effect?.handler==='build'?'Building':mode==='general'?'General command':basic?'Basic action · no card':'';
 $('#selected-details').innerHTML=(activeRobot?unitPlate(activeRobot,false):'')+'<div class="sel-card '+fac+'"'+(mode==='printed'&&selectedCard?' data-inspect-card="'+selectedCard+'"':'')+'>'+(mode==='printed'&&selectedCard?'<span class="order-art" aria-hidden="true">'+cardArt(d,t,68)+'</span>':'')+'<div class="sel-head">'+(activeRobot?'<span class="sel-actor '+(activeRobot.team===viewTeam()?'':'enemy')+'">'+robot(activeRobot.characterId,activeRobot.team,46)+'</span>':'')+'<div class="sel-title"><span class="sel-name">'+d.name+'</span>'+(mode==='printed'?rarityBadge('card',d.id):'')+'<small class="sel-meta">'+[activeRobot?CH[activeRobot.characterId].name:'',owner,'Costs '+cost+' energy'].filter(Boolean).join(' · ')+'</small></div><span class="order-energy" data-user-text title="'+cost+' energy" aria-label="'+cost+' energy"><i aria-hidden="true"></i>'+cost+'</span>'+(activeRobot?'<button class="plate-info" id="inspect-selected" title="All abilities and personal spells" aria-label="'+CH[activeRobot.characterId].name+' info">'+svgIcon('info')+'<span class="pi-label">'+CH[activeRobot.characterId].name+' · Info</span></button>':'')+'</div><p class="selected-card-text '+(textOpen?'open':'')+'">'+linkify(d.id==='cmd_swap'?'Exchange positions with an allied crew member.':shownText(d))+'</p></div>';requestAnimationFrame(()=>{const t=$('#selected-details .selected-card-text');if(t&&!t.classList.contains('open'))t.classList.toggle('fits',t.scrollHeight<=t.clientHeight+1);});$('#selected-details .selected-card-text').onclick=e=>{if(e.target.closest('[data-kw]'))return;textOpen=!textOpen;e.currentTarget.classList.toggle('open',textOpen);};
 const block=selectionBlockReason();$('#instruction').textContent=block||(p.energy<cost?(mode==='printed'&&selectedCard&&!p.cyclesUsed?'Low energy · Cycle to redraw.':'Not enough energy.'):!actorId?'Choose the unit that acts.':!available.length?'No targets. Choose another action.':selectedAction?'Tap a highlighted target to act.':d.effect?.count===2?(firstBuildHex?'Choose the second gate hex.':'Choose the first gate hex.'):(mode==='step'?'Tap a white hex to move or a red enemy to attack.':mode==='jab'?'Tap a highlighted enemy to attack.':'Tap a highlighted hex or unit.'));$('#instruction').classList.toggle('warn',!!block||p.energy<cost||(!!actorId&&!available.length));
 if(basic||d.actor==='anyFriendly'){const row=document.createElement('div');row.className='actor-choices';row.dataset.label='WHO ACTS?';row.innerHTML=E.alive(state,t).filter(u=>(basic||!u.isGeneral)&&(!dropChoice||dropChoice.actors.includes(u.id))).map(u=>'<button class="mode-btn '+(actorId===u.id?'active':'')+'" data-actor="'+u.id+'" title="'+(basicUsed(u,mode)?'Basic '+(mode==='step'?'Move':'Attack')+' used this turn':'Choose '+CH[u.characterId].name)+'">'+robot(u.characterId,t,22).replace('<svg ','<svg class="mini" ')+CH[u.characterId].name+(basicUsed(u,mode)?' <small class="actor-used">Used</small>':'')+'</button>').join('');$('#selected-details').append(row);$$('[data-actor]').forEach(el=>el.onclick=()=>chooseActor(el.dataset.actor));}
 if(focused){const choices=available.filter(a=>actionFocus(a).some(p=>E.eq(p,focused))),labels=new Set(),variants=choices.filter(a=>{const label=describe(a);if(labels.has(label))return false;labels.add(label);return true;});if(variants.length>1)$('#action-options').innerHTML=variants.map(a=>'<button class="option-btn '+(JSON.stringify(a)===JSON.stringify(selectedAction)?'active':'')+'" data-option="'+available.indexOf(a)+'">'+describe(a)+'</button>').join('');$$('[data-option]').forEach(el=>el.onclick=()=>{selectedAction=available[Number(el.dataset.option)];finishSelection(true);});}
 if(activeRobot&&$('#inspect-selected'))$('#inspect-selected').onclick=()=>inspect(activeRobot.id);if(selectedAction){$('#preview').innerHTML=previewHTML(selectedAction);const first=$('#preview .preview-change'),w=$('#confirm .confirm-what');if(first&&w)w.textContent+=' · '+first.textContent;}
 }
}
// Light the hexes a tap here would walk, using the same choice as pickHex. An
// order waiting for confirmation keeps its own route.
// A Move by Brume can relocate a forecast. Preview the authoritative result
// during the same hover or touch that already draws the route.
function previewForecast(action){
 const tile=$('#family-terrain [data-forecast-preview]')
 tile?.remove()
 if(state.familyVersion!==1||!action||action.action!=='step')return
 const actor=state.units[action.actorId],team=actor?.team
 if(actor?.characterId!=='brume')return
 const prior=state.family.rimebound?.marks?.[team]
 if(!prior)return
 let next
 try{next=E.apply(state,action,{record:false})}catch{return}
 const mark=next.family.rimebound?.marks?.[team]
 if(!mark||E.eq(prior.at,mark.at))return
 const old=$('#family-terrain [data-terrain="forecast"][data-site="'+E.key(prior.at)+'"]')
 if(!old)return
 const ghost=old.cloneNode(true),p=xy(mark.at)
 ghost.dataset.forecastPreview=team
 ghost.dataset.site=E.key(mark.at)
 ghost.setAttribute('transform','translate('+p.x+' '+p.y+')')
 ghost.setAttribute('opacity','.75')
 ghost.querySelector('title').textContent='Forecast moves to '+mark.at.q+', '+mark.at.r
 old.after(ghost)
}
function previewRoute(key){
 if(selectedAction||firstBuildHex)return;
 const action=key&&actorId&&available.filter(a=>actionFocus(a).some(p=>E.key(p)===key)).sort((a,b)=>(a.path?.length||0)-(b.path?.length||0)||(b.targetIds?.length||0)-(a.targetIds?.length||0))[0];
 previewForecast(action);Field.aim(Combat.pathOf(action));
}
function highlight(){
 const tiles=$('#tiles');
 const shelfSites=actorId?available.flatMap(a=>FamilyHUD.sites(E,state,a)||[]).filter(p=>!E.cells(state).some(h=>E.eq(h,p))):[];
 FamilyHUD.edgeTiles(state,tiles,shelfSites,xy);
 Field.previewShelf(shelfSites.length>0);
 const targets=new Set(actorId?available.flatMap(actionFocus).map(E.key):[]),occupied=new Set(E.combatants(state).filter(u=>u.position&&u.team!==state.activeTeam).map(u=>E.key(u.position))),actor=actorId&&E.entity(state,actorId),origin=actor?.position?E.key(actor.position):null,chosen=new Set(selectedAction?.hexes?selectedAction.hexes.map(E.key):selectedAction?actionFocus(selectedAction).map(E.key):firstBuildHex?[E.key(firstBuildHex)]:[]);$$('[data-wrap]').forEach(el=>{const k=el.dataset.wrap;el.classList.toggle('available',targets.has(k));el.classList.toggle('target-enemy',targets.has(k)&&occupied.has(k));el.classList.toggle('chosen',chosen.has(k));el.classList.toggle('origin',k===origin);});
 // The keyboard cursor can stay on a tile as a piece moves onto or off it.
 // Reuse the visible token's description, never a private match snapshot.
 const terrain=FamilyHUD.paint(state,tiles,xy,viewTeam(),targets,C);
 const choosing=targets.size>0,descriptions=new Map(),threatOn=settings.threat&&!replay;
 const danger=threatOn?new Set(threatCells()):null;
 const coreOnGround=state.core?.mode==='ground'&&state.core.position?E.key(state.core.position):null;
 for(const g of $$('#tokens .unit,#building-tokens .building')){
  const u=g.classList.contains('building')?state.buildings?.[g.dataset.buildingId]:state.units[g.id.slice(5)];
  if(!u?.position)continue;
  const k=E.key(u.position),base=(g.getAttribute('aria-label')||'').replace(/(, legal target|, chosen)+$/,'');
  descriptions.set(k,base);
  g.setAttribute('aria-description','Hex '+u.position.q+', '+u.position.r+'. Press I for full details');
  g.setAttribute('aria-label',base+(g.classList.contains('targetable')?', legal target':'')+(chosen.has(k)?', chosen':''));
 }
 for(const el of $$('[data-hex]')){
  const k=el.dataset.hex,legal=targets.has(k),ch=chosen.has(k);
  el.classList.toggle('available',legal);
  el.classList.toggle('chosen',ch);
  if(el.dataset.base===undefined){
   el.dataset.base=el.getAttribute('aria-label')||'';
   el.dataset.tab=el.getAttribute('tabindex')||'0';
  }
  const base=el.dataset.home?(el.dataset.home===viewTeam()?'Your':'Rival')+el.dataset.base.replace(/^(Your|Rival)/,''):el.dataset.base;
  const pieces=[base,terrain.get(k)?.join('. '),descriptions.get(k),k===coreOnGround&&'Core on ground',danger?.has(k)&&'Within estimated enemy reach'];
  el.setAttribute('aria-label',pieces.filter(Boolean).join('. ')+(legal?', legal target':'')+(ch?', chosen':''));
  const tab=choosing?(legal?'0':'-1'):el.dataset.tab;
  if(el.getAttribute('tabindex')!==tab)el.setAttribute('tabindex',tab);
 }
 $('#route').innerHTML=firstBuildHex? (selectedAction?.hexes||[firstBuildHex]).map((p,i)=>{const v=xy(p);return '<g transform="translate('+v.x+' '+v.y+')" pointer-events="none"><circle r="18" fill="#f4c443" stroke="#102225" stroke-width="2"/><text y="6" text-anchor="middle" fill="#102225" font-size="18" font-weight="700">'+(E.eq(p,firstBuildHex)?1:2)+'</text></g>';}).join(''):'';
 // Legal choices are never hidden under the last walk.
 if(targets.size)Field.clearRoute();
 Field.aim(Combat.pathOf(selectedAction));
 // The leaf itself is the signal. Keep legal targets above danger estimates.
 const reach=new Set();if(mode==='step')for(const a of available)if(a.action==='jab')for(const p of actionFocus(a))reach.add(E.key(p));
  $$('#tokens .unit').forEach(g=>{const u=state.units[g.id.slice(5)];g.classList.toggle('in-reach',!!u?.position&&u.team!==state.activeTeam&&reach.has(E.key(u.position)));});
 $('#threat-toggle').setAttribute('aria-pressed',String(!!threatOn));
 const marks=new Map();
 if(danger)for(const key of danger)marks.set(key,'violet');
 for(const key of reach)marks.set(key,'coral');
 if(!actorId){
  const actors=dropChoice?.actors||new Set(available.map(a=>a.actorId));
  for(const id of actors){
   const u=state.units[id];if(u?.position)marks.set(E.key(u.position),'aqua')
  }
 }
 if(origin)marks.set(origin,'amber');
 for(const key of targets)marks.set(key,occupied.has(key)?'coral':'aqua');
 // A sole legal action may already be preselected before the player taps.
 if(focused||firstBuildHex||available.length>1)for(const key of chosen)marks.set(key,'amber');
 if(Field.enabled()){Field.highlight(marks,state,xy);Living.sync(state,xy,entryActive);River.sync(state,xy);Combat.watch()}else Pond.signals(marks);
 showForecast();
}
// What the aimed order would do to the one unit or building under the pointer,
// a pressed finger, keyboard focus or a dragged order. Reading never selects,
// sends or changes anything. Every redraw asks again, so a cancelled, spent or
// refused order takes its forecast with it.
let aimed={by:'',key:null,orders:null};
function aimAt(by,key,orders=null){
 if(!key&&aimed.by!==by)return;
 aimed={by:key?by:'',key:key||null,orders};return showForecast();
}
function showForecast(){
 const {key,orders:dragged}=aimed;let next=null;
 if(key&&Field.enabled()&&humanTurn()&&!tutorial?.step){
  const target=E.combatants(state).find(u=>u.position&&E.key(u.position)===key),aiming=hasSelection()&&(actorId||selectedBuilding)&&!firstBuildHex;
  const orders=!target?[]:dragged||(aiming?available.filter(a=>actionFocus(a).some(p=>E.key(p)===key)):[]);
  // Two possible actors, an evolution or a puzzle's second target still need a choice.
  const open=a=>(state.collectionRules||state.mantle)&&BE.isVariant(a)||scene&&(a.recipientId||a.targetIds?.length>1);
  const row=orders.length&&new Set(orders.map(a=>a.actorId||a.buildingId)).size===1?Field.outcome({E,state,orders,target,skip:open}):null;
  const token=id=>(state.buildings?.[id]?'building-':'unit-')+id;
  if(row)next={id:token(target.id),actor:token(orders[0].actorId||orders[0].buildingId),row,rival:target.team!==viewTeam(),who:(target.team===viewTeam()?'Your ':'Rival ')+name(target.id),badge:badgeIcon,dragged:!!dragged};
 }
 Field.forecast(next);
 return next;
}
function installForecast(){
 const board=$('#board');let finger=null,lifted=0;
 const keyOf=el=>{
  const hex=el.closest?.('[data-hex]');if(hex)return hex.dataset.hex;
  const g=el.closest?.('#tokens .unit,#building-tokens .building'),p=g&&(g.dataset.buildingId?state.buildings?.[g.dataset.buildingId]:state.units[g.id.slice(5)])?.position;
  return p?E.key(p):null;
 };
 const point=key=>{clearTimeout(lifted);if(key!==aimed.key||aimed.by!=='point')aimAt('point',key);};
 const drop=()=>{finger=null;point(null);};
 board.addEventListener('pointerover',e=>{if(e.pointerType!=='touch')point(keyOf(e.target));});
 board.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')point(null);});
 window.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch')return;
  if(!e.isPrimary){drop();return;}
  finger={id:e.pointerId,x:e.clientX,y:e.clientY};point(e.target.closest?.('#board')?keyOf(e.target):null);
 },true);
 // The same ten pixels that stop a tap or a hold also end its forecast.
 window.addEventListener('pointermove',e=>{if(finger?.id===e.pointerId&&Math.hypot(e.clientX-finger.x,e.clientY-finger.y)>10)drop();},{capture:true,passive:true});
 // Keep it for the tap that arrives just after the finger lifts.
 window.addEventListener('pointerup',e=>{if(finger?.id===e.pointerId){finger=null;clearTimeout(lifted);lifted=setTimeout(()=>point(null),120);}},true);
 window.addEventListener('pointercancel',drop,true);
 window.addEventListener('blur',drop);window.addEventListener('pagehide',drop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)drop();});
 board.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))aimAt('keys',keyOf(e.target));});
 board.addEventListener('focusout',()=>aimAt('keys',null));
}
// Phones: the selected card/unit panel never scrolls. Shrink its text step by step until everything fits.
function fitSelected(){const el=$('#selected-details');if(!el)return;el.style.removeProperty('--sel-fs');el.classList.remove('squeeze');
 // Phone portrait: the details area has a fixed height (the board never moves), so the text steps down from 13px to 10px to fit.
 if(phoneMQ.matches&&innerHeight>innerWidth&&el.clientHeight){const over=()=>el.scrollHeight>el.clientHeight+1;let fs=13;el.style.setProperty('--sel-fs',fs+'px');while(over()&&fs>10){fs-=.5;el.style.setProperty('--sel-fs',fs+'px');}if(over())el.classList.add('squeeze');}
 el.classList.toggle('scrollable',el.scrollHeight>el.clientHeight+2);}
function render(){return lessonView(renderBattleView)}
function renderBattleView(){if(state&&drawnTerrain!==Ice.boardKey(state))drawTiles();queueMicrotask(()=>Ult?.sync());{const a=document.activeElement,rf=a&&a!==document.body&&a.closest?.('#app')?elKey(a):null;if(rf)requestAnimationFrame(()=>{const now=document.activeElement;if(!now||now===document.body||!now.isConnected){const t=document.querySelector(rf);t?.focus?.({preventScroll:true});}});}document.body.classList.toggle('learning-match',!!scene||!!tutorial);renderReplayBar();requestAnimationFrame(fitSelected);renderReturns();document.body.classList.toggle('assault',E.isAssault(state));if(!tutorial&&(settings.coach??0)===0&&actorId&&humanTurn())coachStep(0);if(!tutorial&&(settings.coach??0)===2&&selectedCard)coachStep(2);renderFactionStatus();renderBattleEvolution();renderPlaques();renderCrew();renderUnits();renderBuildings();renderHand();renderCommand();highlight();$('#undo').hidden=lastUndo?.after!==state||!humanTurn()||state.phase==='ended';
 const A=E.isAssault(state);for(const t of ['S','N']){const g=A&&E.general(state,t),side=t==='S'?'south':'north',max=g?E.unitMaxHealth(g):C.rules.assault.generalHealth;$('#'+side+'-score').innerHTML=A?g.health+' <i>/ '+max+'</i>'+(g.shield?' <i style="color:#4a8fc9">+'+g.shield+'◇</i>':''):state.players[t].score+' <i>/ 2</i>';$('#'+side+'-bar').innerHTML=A?Array.from({length:max},(_,i)=>'<i class="'+(i<g.health?'on':'')+'"></i>').join(''):Array.from({length:2},(_,i)=>'<i class="'+(i<state.players[t].score?'on':'')+'"></i>').join('');const portrait=A?g.characterId:state.players[t].characterIds?.[0];$('#'+side+'-portrait').innerHTML=portrait?robot(portrait,t,56):'';$('.score-side.'+(t==='S'?'you':'rival')).classList.toggle('active-team',state.activeTeam===t&&state.phase==='actions');}
 $$('.score-caption').forEach(el=>el.textContent=A?'GENERAL HEALTH':'CORES BANKED');$('#round-label').textContent='ROUND '+String(Math.ceil(state.globalTurn/2)).padStart(2,'0');$('#map-label').textContent=C.maps.find(m=>m.id===state.mapId).name.toUpperCase();const carrier=state.core.mode==='carried'&&state.units[state.core.carrierId];$('#objective-text').textContent=A?'Defeat rival general. Health never heals; target from within 2 hexes.':state.extraction?name(state.extraction.carrierId)+' is extracting. Keep adjacent enemies away!':carrier&&E.onPad(carrier)&&E.contested(state,carrier)?name(carrier.id)+' is contested. Clear nearby enemies to extract.':carrier?name(carrier.id)+' carries the core · Exposed (+1 damage) · '+(E.coreCanTravel(state)?E.coreTravelLeft(state)+' / 2 travel left':'Travel used'):state.core.mode==='pendingRespawn'?'Core banked. A new core arrives at turn end.':'Goal: take the core, escort it home, keep the pad clear.';$('#south-name').textContent=state.mode==='local'?'SOUTH':A?'YOUR GENERAL':'YOUR CREW';$('#north-name').textContent=state.mode==='local'?'NORTH':botAlias(state)||(A?'RIVAL GENERAL':'RIVAL CREW');renderOnline();renderInstructionTip();const positionReadout=renderReadout();
 // Phones, idle: nothing selected and no lesson/tip/warning to show → the guidance line and Move/Attack row step aside (CSS).
 if(cycleMode&&hasSelection())cycleMode=false;if(cycleMode){$('#instruction').textContent='Trade one card, or tap Cancel to keep your hand.';}
 // Phones: guidance stays out of normal matches; a warning still reaches the player inside the details area.
 {$('#selected-details .sel-warn')?.remove();const ins=$('#instruction');if(phoneMQ.matches&&!scene&&!tutorial&&ins.classList.contains('warn')&&ins.textContent&&(hasSelection()||selectedBuilding)&&!(mode==='printed'&&selectedCard)&&mode!=='deploy')$('#selected-details').insertAdjacentHTML('afterbegin','<p class="sel-warn">'+esc(ins.textContent)+'</p>');}
 document.body.classList.toggle('dock-hand',phoneMQ.matches&&!scene&&['step','jab','handoff','thaw','general'].includes(mode)&&!selectedBuilding);
 document.body.classList.toggle('quiet-dock',!cycleMode&&!tutorial&&!scene&&!replay&&!hasSelection()&&!selectedBuilding&&$('#coach').hidden&&!$('#instruction').classList.contains('warn'));document.body.classList.toggle('cycle-mode',cycleMode);dressBattle();
 const team=battleHudTeam(),ability=battleHudAbility(E.general(state,team));
 paintHUD({state,team,onConstruct:E.previousFamilyMatch(state)?null:id=>selectBasic('construct',id),human:humanTurn(),budget:turnBudget(team),mode,actorId,order:selectedAction,selected:hasSelection(),cardCost:selectedCard?handEnergyCost(cardDef(selectedCard),team,selectedCard):null,ability,describe,name,showReturns,cycleMode,scene,replay,tutorial:!!tutorial?.step,basic:shut('more'),view:viewTeam(),selectedBuilding,linkify,log,journal,inspect,portrait:Field.crewPortrait});
 // Batch geometry reads after the hand has measured the updated board.
 positionReadout?.();
 renderSkip();
 if(renderCommand.resetScroll){renderCommand.resetScroll=false;$('.command-panel').scrollTop=0;}
 renderTutorial();Guides.observeMatch(state,{disabled:!!(state.practiceSession||tutorial||scene||replay||onlineEnabled||busy||modalOpen),team:viewTeam()});}
// Per-turn allowances appear only while a unit in play still has the rule that spends them.
const liveRule=(t,name)=>E.alive(state,t).some(u=>[CH[u.characterId]?.passive?.name,CH[u.characterId]?.passive?.ruleId].includes(name));
// Private chosen-branch controls: real current engine commands, not authored replacements.
let battleCopy={},battleCopyPromise=null,battleSheet=null;
function preloadBattleCopy(){return battleCopyPromise??=fetch('campaign/catalog.private.json').then(r=>{if(!r.ok)throw Error('Evolution descriptions unavailable');return r.json();}).then(BE.displayCatalog).then(stage=>battleCopy=BE.indexCatalog(stage.rows)).catch(()=>{battleCopyPromise=null;return battleCopy;});}
function battleCapText(s){const rules=s.collectionRules;if(!rules)return 'Battle orders';if(rules?.kind==='friend-equalized'){const values=[...Object.values(s.units),...Object.values(s.cardInstances)].filter(x=>x.team||x.owner).map(BE.trainedLevel),level=Math.max(1,...values);return 'Equalized level '+level;}return rules?.kind==='ranked'?'Level cap '+rules.cap:'Collection battle';}
function chooseEndOrder(){if(!humanTurn())return;if(!(state.collectionRules||state.mantle)||tutorial||scene){commit({type:'end'});return;}const choices=BE.endOrders(E,state);if(choices.length>1){showOrderSheet(choices,'Finish your turn');return;}commit({type:'end'});}
function battleScope(){return {online:onlineEnabled,preview:onlineEnabled?onlineView?.drawPreview:null,replay:!!replay,legal:true};}
function openBattleMenu(){if(modalOpen||shut('more')||!(state.collectionRules||state.mantle)||entryActive())return;const snap=state,canOrder=humanTurn()&&!tutorial&&!scene&&!replay;const m={state:snap,seat:viewTeam(),canOrder,orders:null,scope:'all',title:'Battle orders',tab:canOrder?'orders':'markers',filter:'',page:0,selected:null};battleSheet=m;paintBattleSheet(m);
 const afterPaint=()=>{if(battleSheet!==m||state!==snap)return;m.orders=canOrder?BE.availableEvolutionOrders(E,snap):[];paintBattleSheet(m);};requestAnimationFrame(()=>setTimeout(afterPaint,0));preloadBattleCopy().then(()=>{if(battleSheet===m&&state===snap)paintBattleSheet(m);});}
function showOrderSheet(orders,title='Choose your order'){if(state.familyVersion===1&&title==='Choose evolution')title='Review order';if(!humanTurn()||!orders.length)return false;const m={state,seat:viewTeam(),canOrder:true,orders:BE.uniqueOrders(orders),scope:'context',title,tab:'orders',filter:'',page:0,selected:null};battleSheet=m;paintBattleSheet(m);preloadBattleCopy().then(()=>{if(battleSheet===m&&state===m.state)paintBattleSheet(m);});return true;}
function battleOrderTitle(c,s=state){return BE.orderTitle(s,c,C,battleCopy);}
function battleFaceHTML(cardId){const d=CA[cardId];return d?'<span class="battle-evo-face">'+orderCard(d,d.energy)+'</span>':'';}
function battleOrderMiniMap(s,c,targets){const cells=s.familyVersion===1?FamilyHUD.extend(E.cells(s),targets.hexes.map(h=>h.pos)):E.cells(s),positions=cells.map(p=>({...xy(p),p})),bounds={x:Math.min(...positions.map(v=>v.x))-42,y:Math.min(...positions.map(v=>v.y))-40,w:Math.max(...positions.map(v=>v.x))-Math.min(...positions.map(v=>v.x))+84,h:Math.max(...positions.map(v=>v.y))-Math.min(...positions.map(v=>v.y))+80};
 const shown=new Set(targets.hexes.map(v=>E.key(v.pos))),actors=new Set(targets.actors),main=E.entity(s,c.actorId||c.unitId),from=main?.position,marks=positions.map(({x,y,p})=>{const u=E.at(s,p),isTarget=shown.has(E.key(p))||u&&actors.has(u.id)&&u.id!==main?.id,base=u?u.team===s.activeTeam?'#63d6a5':'#e69475':'#88bc67';return '<g><ellipse cx="'+x+'" cy="'+y+'" rx="27" ry="19" fill="'+(isTarget?'#ffe088':base)+'" stroke="'+(isTarget?'#ad551e':'#538b53')+'" stroke-width="2"/>'+(u?'<circle cx="'+x+'" cy="'+(y-2)+'" r="'+(u.id===main?.id?11:7)+'" fill="'+(u.team===s.activeTeam?'#146d70':'#a74538')+'" stroke="#fff2d0" stroke-width="1.6"/>':'')+'</g>';}).join('');
 return '<svg class="battle-evo-map" viewBox="'+[bounds.x,bounds.y,bounds.w,bounds.h].join(' ')+'" role="img" aria-label="Board preview with selected crew and target lilies">'+marks+(from?'<circle cx="'+xy(from).x+'" cy="'+(xy(from).y-2)+'" r="14" stroke="#ffe9a2" stroke-width="2.5" fill="none"/>':'')+'</svg>';}
function crewEndControls(s,orders,plan,indices){
 if(!plan)return '';
 const fields=plan.groups.map((group,i)=>{
  const actor=s.units[orders[group[0]].brambleOrders[0].actorId];
  const name=C.characters.find(x=>x.id===actor.characterId)?.name||'Crew';
  const options=group.map(index=>{
   const c=orders[index],target=BE.orderTargets(s,c,C).rows.filter(r=>r.label!=='Acts').map(r=>r.label+': '+r.text);
   return '<option value="'+index+'"'+(indices.includes(index)?' selected':'')+'>'+esc([battleOrderTitle(c,s),...target].join(' · '))+'</option>';
  });
  return '<label class="battle-evo-group" for="be-crew-'+i+'">'+esc(name)+'</label><select class="battle-evo-filter" id="be-crew-'+i+'"><option value="">No order</option>'+options.join('')+'</select>';
 });
 return '<p>Choose up to one order per crew member. Clear all to return to the list.</p>'+fields.join('');
}
function paintBattleSheet(m){if(battleSheet!==m||state!==m.state)return;const s=m.state,orders=m.orders||[],markers=BE.battleMarkers(s,m.seat,C,{allowOwn:m.canOrder||state.mode!=='local'&&!replay,copy:battleCopy,replay:!!replay});
 const heading=closeButton()+'<p class="battle-evo-eyebrow">'+esc(battleCapText(s))+'</p><h2 class="battle-evo-heading">'+esc(m.title)+'</h2>';
 const tabs=m.scope==='all'?'<div class="battle-evo-tabs">'+(m.canOrder?'<button id="be-orders-tab" class="'+(m.tab==='orders'?'active':'')+'">'+(s.familyVersion===1?'Crew orders':'Evolutions')+'</button>':'')+'<button id="be-markers-tab" class="'+(m.tab==='markers'?'active':'')+'">Field ledger'+(markers.length?' · '+markers.length:'')+'</button></div>':'';
 const indices=m.draft||[m.selected],plan=m.tab==='orders'&&m.selected!==null?BE.bramblePlan(orders,indices):null;
 const selected=plan?.command||orders[m.selected],current=()=>battleSheet===m&&m.state===state&&!m.consumed&&m.paint===current;
 m.paint=current;
 let body='';
 if(m.tab==='markers'){
  body=(s.familyVersion===1?'<p class="battle-evo-help">Terrain, crew effects and resources. Select a crew member on ice to reach them at the edge of the board.</p>'+markers.filter(v=>v.occupant).map(v=>'<button class="battle-evo-row" data-ice-crew="'+esc(v.occupant)+'">'+esc((s.units[v.occupant].team===m.seat?'Your ':'Rival ')+name(v.occupant)+' · '+BE.hexText(v.position))+'</button>').join(''):'<p class="battle-evo-help">Paid effects waiting to trigger. The battlefield shows public field seals. Your private reservations appear only to you.</p>')+(markers.length?markers.map(v=>'<div class="battle-evo-marker '+(v.team!==m.seat?'rival':v.scope==='own'?'own':'')+'"><span class="battle-evo-mark">'+BE.markerIcon+'</span><span>'+esc((v.scope==='own'?'Private · ':v.team===m.seat?'Your ':'Rival ')+v.title)+'<small>'+esc(v.detail)+'</small></span></div>').join(''):'<p class="battle-evo-empty">No active fields or reservations.</p>');
 }else if(m.selected!==null&&orders[m.selected]){
  const c=selected,targets=BE.orderTargets(s,c,C),rows=BE.choiceRows(s,c,battleCopy),preview=BE.publicOutcome(E,s,c,C,{view:m.seat,allowOwn:m.canOrder,replay:!!replay}),draw=BE.ownDrawFaces(s,c,m.seat,battleScope());
  body='<button class="battle-evo-back" id="be-back">Back to orders</button><div class="battle-evo-detail"><h3>'+esc(battleOrderTitle(c,s))+'</h3><p><b>'+esc(BE.orderGroup(s,c,C))+'</b></p>'+
   crewEndControls(s,orders,plan,indices)+
   (rows.length?rows.map(v=>'<p><b>'+esc(rows.length===1?'Evolution · unlocks at level '+v.level:v.name+' · Lv '+v.level)+'</b><br>'+esc(v.summary)+'</p>').join(''):'')+
   (targets.rows.length?'<ul>'+targets.rows.map(r=>'<li><b>'+esc(r.label)+':</b> '+esc(r.text)+'</li>').join('')+'</ul>':'')+
   (targets.hexes.length||targets.actors.length?battleOrderMiniMap(s,c,targets):'')+
   (draw?'<p><b>Your private top two</b> · only shown for this legal paid choice.</p><div class="battle-evo-pick">'+draw.faces.map(f=>'<div class="'+(f.index===draw.drawIndex?'draw':'')+'">'+battleFaceHTML(f.definitionId)+esc(CA[f.definitionId]?.name||'Card')+'<small>Card '+(f.index+1)+' · '+(f.index===draw.drawIndex?'Draw':'To bottom')+'</small></div>').join('')+'</div>':'')+
   (preview?'<p><b>'+(c.type==='end'?'Turn ends':preview.cost!==null?(preview.cost===0?'No energy spent':preview.cost+' energy'):'Legal order')+'</b></p>'+(preview.rows.length?'<ul>'+preview.rows.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':(draw?'':'<p>Legal order. Any new reservation appears in the field ledger.</p>')):'<p class="battle-evo-help">The position changed. Reselect the order.</p>')+
   '</div><button class="battle-evo-commit" id="be-execute" '+(!m.canOrder||!preview?'disabled':'')+'>'+esc(c.type!=='end'?'Execute this order':indices.length>1?'End turn with '+indices.length+' orders':'End turn with this order')+'</button>';
 }else if(m.orders===null){body='<p class="battle-evo-help" role="status">Finding legal orders…</p>';
 }else{
  const sorted=orders.map((c,i)=>({c,i,title:battleOrderTitle(c,s),group:BE.orderGroup(s,c,C),target:BE.orderTargets(s,c,C).rows.map(t=>t.label+': '+t.text).join(' · '),draw:BE.ownDrawFaces(s,c,m.seat,battleScope())})).sort((a,b)=>Number(BE.isVariant(a.c))-Number(BE.isVariant(b.c))||a.group.localeCompare(b.group)||a.title.localeCompare(b.title)||a.i-b.i);
  const groups=[...new Set(sorted.map(v=>v.group))],shown=sorted.filter(v=>!m.filter||v.group===m.filter),per=11,pages=Math.max(1,Math.ceil(shown.length/per));m.page=Math.min(m.page,pages-1);
  body='<p class="battle-evo-help">'+(s.familyVersion===1?FamilyHUD.help(s,orders,m.scope==='context'):m.title==='Choose your route'?'Choose a path to this hex. Nothing is spent until you confirm.':m.scope==='context'?'Choose the printed order or an available evolution. Nothing is spent until you execute it.':'These are the legal evolution variants and standing orders this turn, using your actual level, equipped choices and position.')+'</p>'+
   (groups.length>1?'<label class="battle-evo-group" for="be-filter">Filter by crew or action</label><select id="be-filter" class="battle-evo-filter"><option value="">All orders</option>'+groups.map(g=>'<option value="'+esc(g)+'" '+(m.filter===g?'selected':'')+'>'+esc(g)+'</option>').join('')+'</select>':'')+
   (shown.length?'<div class="battle-evo-list">'+shown.slice(m.page*per,(m.page+1)*per).map(v=>'<button class="battle-evo-row" data-be-option="'+v.i+'"><span>'+esc(v.title)+'</span>'+BE.markerIcon+'<small>'+esc(v.group+(v.target?' · '+v.target:'')+(v.draw?' · Draw '+(CA[v.draw.faces[v.draw.drawIndex]?.definitionId]?.name||'selected card'):'') )+'</small></button>').join('')+'</div>':'<p class="battle-evo-empty">No legal orders right now. Move, deploy or play an ordinary card to create an opportunity.</p>')+
   (pages>1?'<div class="battle-evo-nav"><button id="be-prev" '+(!m.page?'disabled':'')+'>Previous</button><span>Page '+(m.page+1)+' / '+pages+' · '+shown.length+' orders</span><button id="be-next" '+(m.page===pages-1?'disabled':'')+'>Next</button></div>':'');
 }
 modal(heading+tabs+body,'match-sheet standard-sheet battle-evo-sheet');wireClose();
 $$('[data-ice-crew]').forEach(el=>el.onclick=()=>{if(!current())return;const id=el.dataset.iceCrew;closeModal();if(state!==s)return;if(m.canOrder&&humanTurn()&&s.units[id].team===s.activeTeam)selectBasic('step',id);else inspect(id);});
 if($('#be-orders-tab'))$('#be-orders-tab').onclick=()=>{m.tab='orders';m.selected=null;paintBattleSheet(m);};
 if($('#be-markers-tab'))$('#be-markers-tab').onclick=()=>{m.tab='markers';m.selected=null;paintBattleSheet(m);};
 if($('#be-filter'))$('#be-filter').onchange=e=>{m.filter=e.target.value;m.page=0;paintBattleSheet(m);};
 if($('#be-prev'))$('#be-prev').onclick=()=>{m.page--;paintBattleSheet(m);};
 if($('#be-next'))$('#be-next').onclick=()=>{m.page++;paintBattleSheet(m);};
 plan?.groups.forEach((group,i)=>{
  const field=$('#be-crew-'+i);
  field.onchange=()=>{
   if(!current()||!m.canOrder)return;
   const next=indices.filter(index=>!group.includes(index));
   if(field.value!==''){
    const index=Number(field.value);
    if(!group.includes(index))return;
    next.push(index);
   }
   m.draft=next.length?next:null;m.selected=next[0]??null;
   paintBattleSheet(m);
  };
 });
 $$('[data-be-option]').forEach(b=>b.onclick=()=>{if(!current())return;m.draft=null;m.selected=Number(b.dataset.beOption);paintBattleSheet(m);});
 if($('#be-back'))$('#be-back').onclick=()=>{if(!current())return;m.draft=null;m.selected=null;paintBattleSheet(m);};
 if($('#be-execute'))$('#be-execute').onclick=e=>{if(!current()||!m.canOrder)return;const c=selected;if(!c)return;m.consumed=true;const same=m.state===state,back=e.detail===0&&c.type==='end';endTurnFocus=false;closeModal();if(!same||!humanTurn()){toast('The position has changed. Choose another order.');return;}try{E.apply(state,c,{record:false});endTurnFocus=back;commit(c);if(back&&$('#modal-root .handover'))modalReturn={el:$('#end-turn'),key:'#end-turn'};}catch(err){endTurnFocus=false;toast(err.message);render();}};
}
function renderBattleEvolution(){
 const on=!!(state.collectionRules||state.mantle),host=matchMedia('(min-width:701px)').matches&&!document.body.classList.contains('board-focus')?$('.top-actions'):$('.board-tools');let button=$('#battle-evo-open');
 if(!on){button?.remove();$('#battle-evo-markers')?.remove();return;}
 BE.installBattleUIStyle(document);preloadBattleCopy();
 const markers=BE.battleMarkers(state,viewTeam(),C,{allowOwn:false,copy:battleCopy,replay:!!replay}),activeEvos=!!state.mantle||Object.values(state.units).some(u=>u.team===viewTeam()&&u.training?.evolutions?.length)||state.players[viewTeam()]?.hand.some(id=>state.cardInstances[id]?.training?.evolutions?.length);
 if(!button&&host){button=document.createElement('button');button.id='battle-evo-open';button.type='button';button.innerHTML=BE.markerIcon+'<span>Orders &amp; fields</span>';button.setAttribute('aria-label','Evolution orders and pending fields');button.onclick=openBattleMenu;host.append(button);}
 if(button){if(host&&button.parentElement!==host)host.append(button);const privatePending=BE.battleMarkers(state,viewTeam(),C,{allowOwn:true,copy:battleCopy,replay:!!replay}).some(m=>m.scope==='own');button.hidden=(!markers.length&&!activeEvos&&!privatePending)||!!modalOpen||!!tutorial||!!scene||entryActive();button.title=markers.length?markers.length+' public field seals · open field ledger':'See legal evolution orders';}
 const offer=humanTurn()&&!tutorial&&!scene&&FamilyHUD.prompt(E,state,available,actionFocus);
 FamilyHUD.button(button,state,offer,openBattleMenu,showOrderSheet);
 $('#battle-evo-markers')?.remove();const by=new Map();for(const m of markers){if(!m.position||m.kind)continue;const k=E.key(m.position);if(by.has(k))by.get(k).push(m);else by.set(k,[m]);}
 if(!by.size)return;const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.id='battle-evo-markers';g.setAttribute('pointer-events','none');g.setAttribute('aria-hidden','true');g.innerHTML=[...by.values()].map(ms=>{const m=ms[0],p=xy(m.position),color=m.team===viewTeam()?'#188e87':'#ca674b';return '<g transform="translate('+(p.x+20)+' '+(p.y+17)+')"><title>'+esc(ms.map(v=>v.title).join(' · '))+'</title><circle r="12" fill="#ffe19b" stroke="#845121" stroke-width="2.5"/><path d="M0 -8 6 0 0 8 -6 0Z" fill="'+color+'" stroke="#684823" stroke-width="1.3"/>'+(ms.length>1?'<text x="0" y="3.5" text-anchor="middle" font-size="10" font-weight="700" fill="#fff5ce">'+ms.length+'</text>':'')+'</g>';}).join('');
 ($('#fields')||$('#tiles')).after(g);
}

function renderFactionStatus(){const host=$('#faction-status');if(host)host.innerHTML=['S','N'].map(t=>{const p=state.players[t],f=faction(p.faction),k=factionCounter(t),lim=C.rules.buildingLimits?.[p.faction];return '<button class="faction-meter '+p.faction+'" data-team="'+t+'" data-faction-help="'+p.faction+'" title="'+esc(factionIdentity(f))+'">'+svgIcon(p.faction==='frost'?'chill':p.faction==='robots'?'bolt':p.faction==='aliens'?'spore':'acorn','fm-icon').replace('<svg ','<svg style="color:'+(p.faction==='robots'?'#c48d16':p.faction==='aliens'?'#8861a1':p.faction==='frost'?'#3a8caf':'#a8702b')+'" ')+'<span>'+(t===viewTeam()?'Your ':'Rival ')+f.species+' · ?</span><strong>'+(k?k.long:esc(f.name))+'</strong>'+(lim?'<small class="faction-allowance">'+E.structures(state,t).length+' / '+lim+' buildings</small>':'')+(p.faction==='aliens'&&C.rules.symbiosisHealsPerTurn>0&&liveRule(t,'Symbiosis')?'<small class="faction-allowance">Symbiosis: '+Math.max(0,C.rules.symbiosisHealsPerTurn-(p.symbiosisTurn===state.globalTurn?(p.symbiosisUsed||0):0))+' / '+C.rules.symbiosisHealsPerTurn+' heals left</small>':p.faction==='squirrels'&&C.rules.forageUnitsPerTurn>0&&sharedRes('squirrels')?'<small class="faction-allowance">Forage: '+Math.max(0,C.rules.forageUnitsPerTurn-(p.forageTurn===state.globalTurn?(p.forageUsed||0):0))+' / '+C.rules.forageUnitsPerTurn+' gatherers left</small>':'')+'</button>';}).join('');$$('[data-faction-help]').forEach(el=>el.onclick=()=>factionHelp(el.dataset.factionHelp,el.dataset.team));$('#fields')?.remove();const layer=document.createElementNS('http://www.w3.org/2000/svg','g');layer.id='fields';layer.setAttribute('pointer-events','none');layer.innerHTML=(state.zones||[]).map(z=>{const p=xy(z.position),color=z.kind==='spore'?'#8861a1':'#b07932';return '<g transform="translate('+p.x+' '+p.y+')"><polygon points="'+hexPts(0,0,34)+'" fill="'+color+'" fill-opacity=".18" stroke="'+color+'" stroke-width="2.5" stroke-dasharray="5 4"/>'+(Field.enabled()&&Spells.field(z,E.key(z.position))||'<text y="6" text-anchor="middle" fill="'+color+'" font-size="20">'+(z.kind==='spore'?'✿':'✦')+'</text>')+'<text y="26" text-anchor="middle" fill="'+color+'" font-size="8" font-weight="700">'+(z.team===viewTeam()?'YOUR':'RIVAL')+' FIELD</text></g>';}).join('');$('#tiles').after(layer);}
const FACTION_KW={robots:['charge','circuit','building','link','pulse','momentum'],aliens:['spores','consume','evolve','symbiosis','root','building'],squirrels:['acorns','forage','surround','building']};
// Rules read as short rows, never paragraphs. Points that the copy split mid-thought are rejoined.
function tidyPoints(pts=[]){const out=[];for(const p of pts){const t=String(p||'').trim();if(!t)continue;const prev=out[out.length-1];if(prev!=null&&(/:$/.test(prev)||!/[.!?)…]$/.test(prev)))out[out.length-1]=prev+(/:$/.test(prev)?' ':' · ')+t.replace(/^./,c=>/:$/.test(prev)?c.toLowerCase():c);else out.push(t);}return out;}
// <p> keeps the keyword-help hooks (".signature-box p [data-kw]"); each point is its own row.
const ptsHTML=(pts,cls='')=>`<p class="sb-pts ${cls}">${tidyPoints(pts).map(p=>`<span class="sb-pt">${linkify(p)}</span>`).join('')}</p>`;
const sbHead=t=>`<h3 class="sb-head"><span>${t}</span></h3>`;
// A rule card that shows its one-line summary and unfolds to the full points.
const foldCard=(title,short,pts,{art='',cls='',attrs=''}={})=>{const rest=tidyPoints(pts).filter(p=>p.replace(/\W/g,'').toLowerCase()!==String(short||'').replace(/\W/g,'').toLowerCase());
 return `<div class="sb-fold ${cls}" ${attrs}>${art}<div class="sb-fold-main"><button type="button" class="sb-fold-head" aria-expanded="false"${rest.length?'':' disabled'}><strong>${title}</strong>${rest.length?'<i class="sb-chev" aria-hidden="true"></i>':''}</button>${short?`<p class="sb-short">${linkify(short)}</p>`:''}${rest.length?`<div class="sb-fold-body" hidden>${ptsHTML(rest)}</div>`:''}</div></div>`;};
function wireFolds(root=document){root.querySelectorAll('.sb-fold-head:not([disabled])').forEach(b=>{if(b.dataset.wired)return;b.dataset.wired=1;b.onclick=()=>{const body=b.parentElement.querySelector('.sb-fold-body'),open=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(open));b.closest('.sb-fold').classList.toggle('open',open);if(body)body.hidden=!open;};});}
// Key terms that the faction's current rules, units and cards actually use.
function factionTerms(id){const f=faction(id),mine=x=>x.faction===id,crew=[...C.generals,...C.characters].filter(mine),cards=C.cards.filter(d=>d.faction===id||d.kind==='signature'&&CH[d.actor]?.faction===id);
 const corpus=[factionIdentity(f),...factionRules(f),...crew.flatMap(c=>[c.passive?.text,c.ability?.text,c.evolution?.text]),...cards.map(d=>d.text),...(C.buildings||[]).filter(mine).map(b=>b.text)].filter(Boolean).join(' ').toLowerCase();
 return [...new Set(FACTION_KW[id]||['chill','frozen','thaw','warm','shatter'])].filter(k=>{const t=keywords.glossary[k]?.[0];return !!t&&corpus.includes(String(t).toLowerCase().slice(0,5));});}
// Faction sheet: one identity line; in a match, that side's units with their one defining rule (tap for everything);
// then the exact rules and key terms, folded.
function factionHelp(id,team=null){return lessonView(drawFactionHelp,id,team)}
function drawFactionHelp(id,team){const f=faction(id),g=C.generals.find(x=>x.faction===id),terms=factionTerms(id),units=team&&state.players?.[team]?.faction===id?E.units(state).filter(u=>u.team===team):[];
 const term=k=>{const [t,full,meta]=keywords.glossary[k];return foldCard(t,meta?.short||'',meta?.points||[full],{cls:'fx-term'});};
 const row=u=>{const c=CH[u.characterId],r=definingRule(c);return `<button type="button" class="fx-unit ${u.position?'':'off'}" data-fx-unit="${u.id}" aria-label="${esc(c.name)}: full details">${robot(c.id,u.team,40)}<span class="fx-unit-text"><b data-user-text>${u.isGeneral?'♛ ':''}${esc(c.name)}${u.position||u.isGeneral?'':` <em>${esc(returnLabel(u))}</em>`}</b>${r?`<small data-user-text><i>${esc(r.name)}</i> ${esc(ruleLine(r))}</small>`:''}</span></button>`;};
 modal(closeButton()+`<div class="crew-hero ${id}"><div class="inspect-row crew-info-hero"><span class="crew-hero-portrait">${robot(g.id,'S',112)}<span class="crew-hero-gem crown" aria-hidden="true">${inkIcon('crown',16)}</span></span><div class="crew-hero-text"><div class="crew-hero-kicker" data-user-text>${facKicker(f)}</div><h2>${f.name}</h2><p class="crew-info-role">${esc(factionIdentity(f))}</p></div></div></div>${units.length?`<section class="crew-info-section sb-sec">${sbHead(team===viewTeam()?'Your units':'Rival units')}<div class="fx-units">${units.map(row).join('')}</div></section>`:''}<section class="crew-info-section sb-sec">${sbHead('Rules')}<div class="sb-folds">${foldCard('How '+esc(f.name)+' plays','',factionRules(f),{cls:'fx-rules'})}${terms.map(term).join('')}</div></section><p class="sb-foot">Statuses and shields are public. Hold any unit for full details.</p>`,'match-sheet faction-sheet page-sheet sb-sheet');wireClose();wireFolds($('#modal-root'));$$('#modal-root [data-fx-unit]').forEach(el=>el.onclick=()=>inspect(el.dataset.fxUnit));}
function eventText(e){const note=state.familyVersion===1&&FamilyHUD.eventText(e,name);if(note)return note;const told=Ult?.text(e);if(told)return told;if(e.type==='cycle')return teamName(e.team)+' cycled a card.';if(e.type==='deploy')return name(e.unitId)+(e.redeployment?' redeployed':' deployed')+' for '+e.cost+' energy.';if(e.type==='freeze')return name(e.unitId)+' Frozen: until thawed or next own turn end.';if(e.type==='chill')return name(e.unitId)+' has '+e.amount+' / 3 Chill.';if(e.type==='chillDecay')return name(e.unitId)+' has '+e.amount+' Chill after turn-end decay.';if(e.type==='thaw')return name(e.unitId)+' Thaws and gains Warm.';if(e.type==='shatter')return name(e.unitId)+' Shattered.';if(e.type==='build')return name(e.actorId)+' builds '+e.name+'.';if(e.type==='buildingReady')return name(e.unitId)+' construction complete.';if(e.type==='buildingDestroyed')return e.name+' destroyed; card returns to discard.';if(e.type==='evolve')return name(e.unitId)+' evolved into '+e.name+'.';if(e.type==='surround')return name(e.unitId)+' took Surround bonus.';if(e.type==='fire')return name(e.unitId)+' fired at '+name(e.targetId)+'.';if(e.type==='travel')return name(e.unitId)+' used '+name(e.entryId)+'.';if(e.type==='repairBuilding')return name(e.unitId)+' repaired '+e.amount+' health.';if(e.type==='ready')return name(e.unitId)+' readied basic '+(e.action==='step'?'Move':'Attack')+'.';if(e.type==='general')return name(e.actorId)+' used '+CH[state.units[e.actorId].characterId].ability.name+'.';if(e.type==='resource')return teamName(e.team)+' '+(e.amount>0?'gained ':'spent ')+Math.abs(e.amount)+' '+(sharedRes(state.players[e.team].faction)||'resource')+'.';if(e.type==='spore')return name(e.unitId)+' gained '+e.amount+' Spores.';if(e.type==='consume')return name(e.unitId)+' had '+e.amount+' Spores consumed.';if(e.type==='root')return name(e.unitId)+' is Rooted through its next turn.';if(e.type==='power')return name(e.unitId)+' gains Power +'+e.amount+'.';if(e.type==='fieldTriggered')return name(e.unitId)+' triggered a '+e.kind+' field.';if(e.type==='basic')return (e.team==='S'?'South':'North')+' · '+name(e.actorId)+' used basic '+({step:'Move',jab:'Attack',handoff:'Pass'}[e.mode])+'.';if(e.type==='play')return `${e.team==='S'?'South':'North'} · ${name(e.actorId)} used ${e.mode==='printed'?CA[e.cardId].name:e.mode}.`;if(e.type==='damage')return `${name(e.unitId)} took ${e.amount} damage${e.absorbed?` (${e.absorbed} shielded)`:''}.`;if(e.type==='ko')return state.deploymentMode==='paid'?`${name(e.unitId)} ${e.permanent?'is permanently knocked out.':'knocked out; 1 paid redeploy available.'}`:`${name(e.unitId)} is returning.`;if(e.type==='bank')return `${teamName(e.team)} banked a core!`;if(e.type==='armed')return `${name(e.unitId)} began extraction.`;if(e.type==='pickup')return `${name(e.unitId)} took the core.`;if(e.type==='respawn')return `${name(e.unitId)} returned.`;if(e.type==='echo')return `Signal echoed to ${name(e.unitId)}.`;if(e.type==='disarmed')return 'Extraction interrupted.';if(e.type==='turn')return `—— ${teamName(e.team)} · turn ${Math.ceil(state.globalTurn/2)} ——`;return null;}
function effects(events,delay=0){if(Combat.enabled()){if(!Combat.tells(events)){Combat.reset(true);Combat.tally(events,e=>{const p=e.position||E.entity(state,e.unitId)?.position;return p&&xy(p);},delay);}}else setTimeout(()=>{for(const e of events.filter(e=>['damage','heal','shield'].includes(e.type))){const p=e.position||E.entity(state,e.unitId)?.position;if(!p)continue;const v=xy(p),text=document.createElementNS('http://www.w3.org/2000/svg','text');text.setAttribute('x',v.x);text.setAttribute('y',v.y-34);text.setAttribute('class',`float-text ${e.type}`);text.setAttribute('text-anchor','middle');text.textContent=e.type==='damage'?`−${e.amount}`:`+${e.amount}${e.type==='shield'?' ◆':''}`;text.style.transformOrigin=`${v.x}px ${v.y-40}px`;$('#effects').append(text);setTimeout(()=>text.remove(),1100);}},delay);if(events.some(e=>e.type==='bank')){sound('bank');banner('CORE BANKED');}}
async function commitCampaign(command,fromBot){
 if(campaignPending||(!fromBot&&!humanTurn())||(fromBot&&state.activeTeam!=='N'))return;
 campaignPending=true;busy=true;
 try{const before=campaignCabinet.snapshot(),out=await campaignCabinet.campaignTurn(campaignRun,fromBot?undefined:command,{expectedSequence:state.nextCommandSequence});
   campaignOutcome=out.result;if(out.result)campaignBefore=before;busy=false;commit(out.state.history.at(-1),fromBot,out.state);
 }catch(err){busy=false;toast(err.message);await campaignCabinet.refresh();const r=campaignCabinet.resumeCampaign();
   if(!r||r.runId!==campaignRun){location.replace('./campaign/');return;}if(r.state.nextCommandSequence!==state.nextCommandSequence){state=r.state;clearSelection();drawTiles();}render();}
 finally{campaignPending=false;}
}
async function resumeCampaignBattle(){
 try{const mod=await import('./campaign/session.js');const local=await mod.openCampaignSession();if(local.accountScope!=='guest')throw Error('Account changed. Reload Campaign.');campaignCabinet=local.cabinet;const saved=campaignCabinet.resumeCampaign();
 if(!saved){location.replace('./campaign/');return;}campaignRun=saved.runId;initial=saved.initial;state=saved.state;setupObjective='assault';restored=true;busy=false;log=[];clearSelection();armingEntry=true;
 try{drawTiles();closeModal();if(!state.history.length)presentEntry(()=>{scheduleBot();banner('YOUR TURN · OPENING TURN');});}finally{armingEntry=false;}
 render();if(state.history.length)scheduleBot();
 }catch(err){modal('<h2>Campaign could not open</h2><p>'+esc(err.message)+'</p><a href="./campaign/">Return to Campaign</a>','match-sheet');}
}
function campaignMenu(){if(campaignPending){toast('Finishing this turn…');return;}showRopePause({kind:'Campaign',status:'Saved on this device',note:'Your current battle is saved on this device.',resumeId:'return-game',menuId:'trail-back',menuLabel:'Return to Campaign',canConcede:false});$('#return-game').onclick=closeModal;$('#trail-back').onclick=()=>{location.href='./campaign/';};}
function commit(command,fromBot=false,resolved=null,recoverRival=true){if(replay)return;if(campaignRun&&!resolved){void commitCampaign(command,fromBot);return;}if(onlineEnabled){if(!fromBot&&humanTurn())sendOnline(command);return;}if(tutorial?.step){if(!fromBot)commitTutorial(command);return;}if(trainingPaused())return;if(inOpening()&&!fromBot&&!Opening.permits(state,tutorial.n,command)){clearSelection();render();return;}if(!resolved&&!fromBot&&!humanTurn())return;const heldState=state,heldTicket=ticket;try{const previous=state.activeTeam,prevState=state,cardRect=command.type==='play'?document.querySelector('[data-card="'+command.cardId+'"]')?.getBoundingClientRect():null,next=resolved||E.apply(state,command);
 if(state.boardTest){
  if(command.type==='deploy'&&previous==='S')next.players.S.energy=state.players.S.energy;
  if(previous==='N'&&next.activeTeam==='S')next.players.S.energy=C.rules.assault.maxEnergy;
 }
 E.invariants(next);lastUndo=!campaignRun&&!fromBot&&next.phase==='actions'&&
  (['play','basic','structure','travel','deploy','construct'].includes(command.type)||state.familyVersion===1&&command.type==='mantleOrder')&&
  !next.events.some(e=>e.type==='draw')?{state:structuredClone(state),log:[...log],after:next}:null;
 state=next;if(tutorial){tutorial.events.push(command);saveTutorial()}if(!scene&&!tutorial&&!state.practiceSession)restored=true;if(!fromBot&&!scene&&!tutorial){if(['basic','play','structure','travel'].includes(command.type))coachStep(1);if(command.type==='end'){coachStep(3);if((settings.coach??0)===4&&state.globalTurn>4)coachStep(4);}}state.events.forEach(e=>{const text=eventText(e);if(text)log.push(text);});const rival=fromBot&&state.mode==='solo'&&!scene&&previous==='N',rush=rival&&botRush;if(!fromBot){hideRecap();hideCaption();}if(rival)X.addRecap(recap??=X.newRecap(),command,prevState,state,previous);clearSelection(fromBot||command.type==='end'?null:command.unitId||command.actorId||actorId);render();let hitAt=0;animK=rival?(settings.fastRival?.5:.8):1;try{if(rush)followWalk(command,prevState,state)?.reach(Infinity);hitAt=rush?0:animateCommand(command,prevState,state,cardRect)||0;animEndAt=Date.now()+hitAt+(hitAt?(rival?(settings.fastRival?220:320):650):0);if(!rush){actionCaption(command,prevState,state);if(command.type==='deploy')deployFx(command);}juice(prevState,state,hitAt);}catch(err){console.warn(err);}animK=1;Ult?.played(prevState,state);effects(state.events,hitAt);save();showFirstTip();
 if(tacticResult(state)){
  const finalState=state;
  busy=true;
  setTimeout(()=>{if(state===finalState&&!modalOpen)practiceMenu();},Math.max(650,hitAt+500));
  return;
 }
 if(state.phase==='ended'){const finalState=state;setTimeout(()=>{if(state===finalState&&state.phase==='ended')result();},Living.on()&&hitAt?Math.max(700,hitAt+1700):700);return;}if(scene){if(lessonComplete(state,scene)){setTimeout(()=>{if(scene&&lessonComplete(state,scene))lessonWon();},600);return;}if(state.activeTeam==='N'){setTimeout(()=>commit({type:'end'},true),700);}return;}if(previous!==state.activeTeam){if(state.mode!=='local')banner(state.activeTeam==='S'?'YOUR TURN':'RIVAL TURN');if(Math.random()<.4)setTimeout(()=>say(state.activeTeam,'turn'),1300);if(state.mode==='local')handover();botRush=false;botFresh=true;if(rival)showRecap();else recap=null;renderSkip();}else if(fromBot)botFresh=false;scheduleBot();}catch(err){toast(err.message);busy=false;render();/* A rejected rival order must not strand the solo turn: once, on the untouched state and ticket, play a validated fallback. */if(recoverRival&&fromBot===true&&!resolved&&!onlineEnabled&&!campaignRun&&state===heldState&&ticket===heldTicket&&state.mode==='solo'&&state.phase==='actions'&&state.activeTeam==='N'){console.warn('Rival order rejected:',err.message);let safe={type:'end'};try{safe=emergencyBotOrder(state,E)||safe;}catch{}busy=true;commit(safe,true,null,false);}}}
function scheduleBot(){clearTimeout(botTimer);if(state.practiceSession?.kind==='daily-tactic'||armingEntry||entryActive()||onlineEnabled||modalOpen||replay||scene||tutorial?.step||state.phase!=='actions'||state.mode!=='solo'||state.activeTeam!=='N')return;busy=true;render();if(campaignRun){botTimer=setTimeout(()=>{if(!modalOpen)void commitCampaign(undefined,true);},botDelay());return;}if(inOpening()){ticket++;botGo=null;queueBotMove(()=>{busy=false;commit(Opening.rivalOrder(state,tutorial.n),true)},botDelay());return;}const mine=++ticket;botGo=null;botReadyAt=Date.now()+botDelay();if(workerFailed)queueBotMove(()=>{busy=false;commit(hasDecisionDeadline(state)?emergencyBotOrder(state,E):chooseAction(state,{difficulty:'easy'}),true);},botDelay());else worker.postMessage({content:matchContent,state:{...state,history:[]},ticket:mine});}
function botDelay(){if(!settings.motion)return 100;if(botRush)return 30;const fast=settings.fastRival;return Math.max(botFresh?700:fast?260:420,animEndAt-Date.now()+(fast?80:180));}
// Rival turns: a recap of what happened while you waited, and a button that hurries the rest of the turn along.
function hideRecap(){const el=$('#turn-recap');clearTimeout(recapTimer);if(el&&!el.hidden){el.classList.remove('show');el.hidden=true;}}
function showRecap(){
 const el=$('#turn-recap'),items=X.recapItems(recap).slice(0,4);
 const card=X.recapTitle(recap,CA);
 recap=null;
 if(!el||(!items.length&&!card)||state.phase!=='actions')return;
 const said=[],outcomes=items.map(i=>{
  const id=state.units[i.unitId]?.characterId,title=CH[id]?.name||i.name||'Crew';
  const change={ko:'KO',hit:'−'+i.amount,frozen:'Frozen',deploy:'In',build:'Built'}[i.kind];
  const explanation={ko:'knocked out',hit:'took '+i.amount+' damage',frozen:'frozen',deploy:'deployed',build:'built'}[i.kind];
  said.push(title+' '+explanation);
  const face=id?'<i aria-hidden="true">'+Field.crewPortrait(id)+'</i>':'';
  return '<span class="fc-event '+i.kind+'">'+face+(items.length===1?'<span>'+esc(title)+'</span>':'')+'<b>'+change+'</b></span>';
 }).join('');
 el.innerHTML='<span class="fc-log-label">Rival'+(card&&items.length<=2?'<small>'+esc(card)+'</small>':'')+'</span>'+outcomes+'<span class="fc-open" aria-hidden="true">›</span>';
 el.setAttribute('aria-label','Rival turn. '+(card?card+'. ':'')+said.join(', ')+'. Open the match journal.');
 hideCaption();
 el.hidden=false;el.classList.add('show');
 clearTimeout(recapTimer);recapTimer=setTimeout(hideRecap,9000);
}
// The button sits exactly over the disabled End turn button, so nothing in the layout moves.
function renderSkip(){const b=$('#rival-skip');if(!b)return;if(onlineEnabled||replay||scene||tutorial?.step||modalOpen||state.mode!=='solo'||state.activeTeam!=='N'||state.phase!=='actions'||!settings.motion||botRush){b.hidden=true;return;}
 const r=$('#end-turn').getBoundingClientRect(),on=r.width>40&&r.height>20;b.hidden=!on;if(on)Object.assign(b.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});}
addEventListener('resize',()=>requestAnimationFrame(renderSkip));
// Weight for big moments: the board jolts on heavy hits and knockouts, your screen edge flashes when your general is hurt, phones buzz.
function juice(prev,next,hitAt,hits=null){River.hit(prev,next,hitAt,hits,E,xy);if(!hits&&Combat.tells(next.events))return;const dmg=hits||next.events.filter(e=>e.type==='damage'&&e.unitId!==e.sourceId);if(!dmg.length||!settings.motion||REDUCE_MQ.matches)return;const me=viewTeam(),total=dmg.reduce((n,e)=>n+e.amount,0),ko=next.events.some(e=>e.type==='ko'&&(!hits||hits.some(h=>h.unitId===e.unitId))),gen=dmg.some(e=>prev.units[e.unitId]?.isGeneral),mine=dmg.some(e=>String(e.unitId).startsWith(me+':')),myGen=dmg.some(e=>prev.units[e.unitId]?.isGeneral&&prev.units[e.unitId].team===me),big=ko||gen||total>=3;
 if(big&&!Combat.enabled()&&!document.body.classList.contains('reduced-motion')){const a=ko||gen?7:4;$('#board').animate([{transform:'translate(0,0)'},{transform:`translate(${-a}px,${a*.5}px)`,offset:.2},{transform:`translate(${a*.8}px,${-a*.4}px)`,offset:.45},{transform:`translate(${-a*.4}px,${a*.2}px)`,offset:.7},{transform:'translate(0,0)'}],{duration:300,delay:hitAt,composite:'add',easing:'ease-out'});}
 if(myGen){const f=$('#hurt-flash');if(f)setTimeout(()=>{f.classList.remove('show');void f.offsetWidth;f.classList.add('show');},hitAt);}
 if(navigator.vibrate&&(big||mine))setTimeout(()=>{try{navigator.vibrate(ko?[30,40,60]:gen?45:mine?25:15);}catch{}},hitAt);}
let modalReturn=null;
const elKey=el=>{if(!el||el===document.body)return null;if(el.id)return '#'+CSS.escape(el.id);const d=[...el.attributes].filter(a=>a.name.startsWith('data-')&&a.name!=='data-user-text').map(a=>`[${a.name}="${CSS.escape(a.value)}"]`).join('');if(d)return el.tagName.toLowerCase()+d;const c=[...el.classList].map(x=>'.'+CSS.escape(x)).join('');return c?el.tagName.toLowerCase()+c:null;};
const focusKey=el=>{if(!el||el===document.body||!el.closest?.('#modal-root'))return null;if(el.id)return '#'+CSS.escape(el.id);const d=[...el.attributes].filter(a=>a.name.startsWith('data-')&&a.name!=='data-user-text').map(a=>`[${a.name}="${CSS.escape(a.value)}"]`).join('');if(d)return el.tagName.toLowerCase()+d;const l=el.getAttribute('aria-label');return l?el.tagName.toLowerCase()+'[aria-label="'+CSS.escape(l)+'"]':null;};
// The battle stays mounted beneath a menu. Keep its tile buttons, hand and
// live regions out of the accessibility tree until the player returns.
let rotationBlocksPlay=false;
function syncBattleAccess(open=modalOpen){
 modalOpen=open;
 if(!open)audio.scene(true,state);
 const blocked=open||rotationBlocksPlay;
 $('#app').inert=blocked||entryActive();
 $('#rival-skip').inert=blocked;
 // A sheet over the board ends the forecast. Closing it asks again.
 showForecast();
}
function modal(html,className=''){clearVictoryCamera();spotlight.hide();tutor.hide();const rushButton=$('#rival-skip');if(rushButton)rushButton.hidden=true;if(screenRelease){const release=screenRelease;screenRelease=null;try{release();}catch{}}clearTurnNote();if(/(?:regal-detail-popup|painted-popup)/.test(html)){clearTimeout(toast.timer);$('#toast').classList.remove('show');}if(entryActive())cancelEntry();if(!swappingLanding)landingPages.clear();const wasModal=modalOpen;const keepFocus=focusKey(document.activeElement);{const ae=document.activeElement;if(!/home/.test(className)&&ae?.closest?.('#modal-root .home-shell'))homeOpener=focusKey(ae);}{const ae=document.activeElement;if(ae&&ae!==document.body&&!ae.closest('#modal-root'))modalReturn={el:ae,key:elKey(ae)};}if(!wasModal||document.body.classList.contains('board-focus'))setBoardFocus(false);modalResizeObserver?.disconnect();syncBattleAccess(true);ticket++;busy=false;clearTimeout(botTimer);if(!className)className='match-sheet standard-sheet';else if(className==='handover')className+=' match-sheet standard-sheet';const fromHome=!!$('#modal-root .home-shell,#modal-root>.home-origin');$('#modal-root').innerHTML=`<div class="overlay${fromHome?' home-origin':''}"><section class="modal ${className}" role="dialog" aria-modal="true">${html}</section><span class="sheet-scroll-hint" hidden>Scroll for more ↓</span></div>`;if(!wasModal&&state.mode==='local')renderHand();const dialog=$('#modal-root .modal');
 themeDialog(dialog,dialog.querySelector('[data-cohesive-home]')?E.factionOf(activeDeck()):null);
 const framedScroll=dialog.matches('.arena-page,.pause-sheet,.quest-board,.friend-room,.reserve-journal,.home-preferences-sheet,.difficulty-sheet')||!!dialog.querySelector('#online-create,#rival-orders');
 let scrollHost=dialog;
 if(framedScroll){
  dialog.classList.add('has-inner-paper');scrollHost=document.createElement('div');scrollHost.className='inner-paper-scroll';
  for(const item of [...dialog.children])if(!item.matches('.close-modal,.lobby-back')||dialog.classList.contains('fp-friend'))scrollHost.append(item);
  dialog.append(scrollHost);
  if(dialog.classList.contains('pause-sheet')){const heading=scrollHost.querySelector('.sheet-heading');if(heading){heading.classList.add('battle-pause-heading');dialog.insertBefore(heading,scrollHost);}}
  if(dialog.classList.contains('friend-room')){
   const foot=scrollHost.querySelector('.modal-actions');if(foot){foot.classList.add('room-footer');if(!document.body.classList.contains('ferry-ui'))dialog.append(foot);}
  }
 }
 {const u=undoBar.pending;if(u&&/deck-builder/.test(className)&&Date.now()<u.until)undoBar(u.msg,u.undo,u.until,u.sig);else if(u&&!/deck-builder|crew-inspection/.test(className))undoBar.pending=null;}if(keepFocus&&!swappingLanding){const t=dialog.querySelector(keepFocus);if(t)t.focus({preventScroll:true});}dialog.querySelectorAll('[role=radiogroup],[role=tablist]').forEach(g=>{const rs=[...g.querySelectorAll('[role=radio],[role=tab]')],on=r=>r.getAttribute('aria-checked')==='true'||r.getAttribute('aria-selected')==='true';if(rs.some(on))rs.forEach(r=>r.tabIndex=on(r)?0:-1);});{const h=dialog.querySelector('h1,h2');if(h){h.id=h.id||'modal-title-'+ticket;dialog.setAttribute('aria-labelledby',h.id);}else dialog.setAttribute('aria-label',/home/.test(className)?'RELAY home':/deck-builder/.test(className)?'The deck workshop':/handover/.test(className)?'Pass and play':'RELAY');}const hint=$('#modal-root .sheet-scroll-hint'),syncScroll=()=>{if(!dialog.isConnected)return;const r=dialog.getBoundingClientRect();hint.hidden=dialog.classList.contains('painted-inspector')||scrollHost.scrollHeight<=scrollHost.clientHeight+2||scrollHost.scrollTop+scrollHost.clientHeight>=scrollHost.scrollHeight-2||r.bottom>innerHeight-12;hint.style.top=Math.round(r.bottom+1)+'px';hint.style.left=Math.round(r.left+r.width/2)+'px';};if(!className.includes('welcome home')){scrollHost.addEventListener('scroll',syncScroll,{passive:true});modalResizeObserver=new ResizeObserver(syncScroll);modalResizeObserver.observe(dialog);requestAnimationFrame(syncScroll);}if(dialog.querySelector('.crew-pager'))wireCrewPager(dialog);if(!preparingLanding)setTimeout(()=>{if(dialog.isConnected&&!dialog.contains(document.activeElement)&&$('#kw-pop').hidden){if(dialog.classList.contains('reward-page')){dialog.tabIndex=-1;dialog.focus({preventScroll:true});}else dialog.querySelector('button')?.focus({preventScroll:true});}},30);}
function closeModal(){clearVictoryCamera();const sameBoard=$('#modal-root .rope-pause')?.savedBoard===state&&!!state;if(screenRelease){const release=screenRelease;screenRelease=null;try{release();}catch{}}battleSheet=null;landingPages.clear();homeOpener=null;syncBattleAccess(false);returnHome=false;$('#modal-root').innerHTML='';if(!sameBoard)render();scheduleBot();const r=modalReturn;modalReturn=null;if(r)requestAnimationFrame(()=>{const t=r.el?.isConnected?r.el:r.key&&document.querySelector(r.key);t?.focus?.({preventScroll:true});});}
const closeButton=()=>'<button class="icon-btn close-modal" data-close aria-label="Close">×</button>';
function wireClose(){const b=$('[data-close]');if(b)b.onclick=()=>returnHome?navigateWelcome(homeTab,{realm:openFaction}):closeModal();}
let armingEntry=false;
function presentPlayerName(p){const n=p?.name||'rival';return p?.isAI?n.replace(/([a-z])([A-Z])/g,'$1 $2'):n;}
function matchAlias(t){
 if(onlineEnabled&&onlineView?.state){const player=onlineView.players?.[t];return player?presentPlayerName(player)+(player.isAI&&onlineView.kind==='ranked-ai'?' · AI':''):'';}
 if(t==='N'&&state.arenaRun)return arenaOpponent(state.arenaRun.stageId)?.name||'';
 if(t==='N'&&botAlias(state))return botAlias(state);
 if(t==='S'&&state.mode==='solo')return account.name||guestName();
 return '';
}
function presentEntry(onDone){
 clearTurnNote();warmTurnArt();
 const v=viewTeam(),assault=E.isAssault(state);
 const sides=[E.other(v),v].map((t,i)=>{
  const p=state.players[t],id=assault?E.general(state,t).characterId:p.characterIds[0],name=assault?CH[id].name:matchAlias(t)||faction(p.faction).name;
  const side=onlineEnabled?(i?'Your crew':canonicalActive?'Rival':'Friend'):state.mode==='local'?(t==='S'?'South':'North'):i?'Your crew':'Rival';
  return {team:t,characterId:id,name,caption:(assault&&matchAlias(t)?matchAlias(t):side)+' · '+faction(p.faction).name,portrait:robot(id,t,90)};
 });
 playEntry({sides,title:starterTrial?'Starter trial':assault?'General Assault':'Core Heist',place:C.maps.find(m=>m.id===state.mapId)?.name||'Relay',reduce:!settings.motion||matchMedia('(prefers-reduced-motion: reduce)').matches,onDone:()=>{
  onDone?.()
  if(state.ultimates&&!starterTrial&&!tutorial&&!replay&&School.enabled()&&!School.seen().includes('tip:ultimate')){
   ultimateNotice('Deal health damage to charge your ultimate. Tap the meter for details.',()=>School.mark('tip:ultimate'))
  }
 }});
}
let startingCollection=false;
async function start(options={}){if(startingCollection)return;startingCollection=true;let next;const winDeck=options.rematch?boundDeck(state,initial):options.south?.id;try{
 const {practiceOnly=false,localCollection=false,daily,arenaRun,rematch:again,...raw}=options,opts={objective:setupObjective,deploymentMode:'paid',...raw,seed:Number.isSafeInteger(raw.seed)?raw.seed:crypto.getRandomValues(new Uint32Array(1))[0]};
 const local=fixedStatOnly()||practiceOnly||daily||arenaRun||opts.mode==='local';
 if(local&&!arenaRun&&savedGame?.state?.phase==='ended'&&!await recoverPractice()){
  toast('Previous result not saved. Retry when storage is available.');return;
 }
 if(local){
  const create=()=>collectionUI?collectionUI.practice(opts,{useCollection:opts.mode==='local'&&localCollection}):E.createMatch(opts);
  next=opts.familyVersion===0&&E.C.familyVersion===1?E.withLegacy(create):create();
 }
 else{if(!requireCollection())return;if(!collectionUI?.authoritative)throw Error('Sign in to earn collection rewards, or select fixed-stat practice.');await startAuthoritativeBattle('solo',opts.south?.id);return;}
 }catch(e){toast(e.message);return;}finally{startingCollection=false;}
 botRush=false;botFresh=true;recap=null;hideRecap();hideCaption();ticket++;busy=false;scene=null;replay=null;lastUndo=null;const {daily:dailyKey}=options;state=next;if(X.isDayKey(dailyKey)){state.daily=dailyKey;state.dailyAttemptId=localSaveId();}arena.attachMatch(state,options.arenaRun);if(options.practiceOnly)attachPracticeBot(state,options.botOpponentId);initial=structuredClone(state);log=[];restored=true;bindDeckWin(winDeck,state,initial);clearSelection();armingEntry=true;try{drawTiles();closeModal();save();presentEntry(()=>{scheduleBot();setTimeout(()=>{say(state.activeTeam,'start',true);setTimeout(()=>say(E.other(state.activeTeam),'start',true),1500);},1700);banner(state.mode==='local'?(state.firstTeam==='S'?'SOUTH TURN':'NORTH TURN')+' · OPENING TURN':pocket.matches&&E.isAssault(state)&&state.firstTeam==='S'?'YOUR TURN · Tap the card stack to deploy':(state.firstTeam==='S'?'YOUR TURN':'RIVAL TURN')+' · OPENING TURN');});}finally{armingEntry=false;}}
// ---- installed-app behaviour (home-screen app on iPhone / Android) -------------------------
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isiOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
document.documentElement.classList.toggle('standalone',isStandalone()||/[?&]standalone=1/.test(location.search));
// The installed page can be taller than the usable window at launch.
// Keep dialogs inside that window until WebKit finishes resizing.
function fitApp(){
 const root=document.documentElement;
 const h=root.classList.contains('standalone')?Math.min(innerHeight,document.body.getBoundingClientRect().height):innerHeight;
 root.style.setProperty('--app-h',Math.round(h||innerHeight)+'px');
 placeDock();
}
function refitApp(){requestAnimationFrame(fitApp);}
fitApp();refitApp();setTimeout(fitApp,400);
addEventListener('resize',refitApp);
if(document.documentElement.classList.contains('standalone'))window.visualViewport?.addEventListener('resize',refitApp);
addEventListener('pageshow',refitApp);
if(document.documentElement.classList.contains('standalone')&&'ResizeObserver' in window)new ResizeObserver(refitApp).observe(document.body);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refitApp();});
addEventListener('resize',()=>{if($('.sb-dc-name'))fitDeckNames();fitHomePorch();fitCardNames();});addEventListener('orientationchange',()=>setTimeout(fitApp,250));
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&!window.RELAY_STANDALONE){
 let controlled=!!navigator.serviceWorker.controller,registration;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(controlled)$('#update-chip').hidden=false;controlled=true;});
 // Recognise the update notice from older installed versions during migration.
 navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='relay-update')$('#update-chip').hidden=false;});
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{registration=r;return r.update();}).catch(()=>{});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)registration?.update().catch(()=>{});});
}
$('#update-chip').onclick=()=>{
 if(tutorial&&!saveTutorial())return;
 leaveAfterSave(()=>location.reload());
};
// Persistence is optional. Restricted contexts may reject the promise or throw immediately.
try{navigator.storage?.persist?.()?.catch(()=>{});}catch{}
// no pinch/double-tap zoom or long-press callouts inside the game
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
document.addEventListener('dblclick',e=>{if(!e.target.closest('input,textarea,select'))e.preventDefault();},{passive:false});
function installHint(){if(!isiOS||isStandalone()||settings.installHint===false)return '';return `<div class="install-hint"><span class="ih-icon">${inkIcon('card',26)}</span><div><b>Play it like an app</b>Tap <span class="ih-share">Share</span> then <b class="ih-b">Add to Home Screen</b> — full screen, works offline.</div><button id="hide-install" aria-label="Hide">×</button></div>`;}

// ---- home screen: Battle · Decks · Factions · Learn, plus the account sheet ---------------------
// Rendered as a full-screen .modal.welcome.home so keyword help, focus handling and tests keep working.
let setupKeep=null,homeOpener=null,homeTab='battle',returnHome=false,arenaFromHome=false,builderFrom='setup',openFaction=null,syncState='synced',syncLimit=null,accountMode='signin',deleteArmed=null,lastDeletedDeck=null;
const account=new Account({changed:why=>{
 if(why==='expired'||why==='signed-out'){
  canonicalRoom?.stop();canonicalRoom=null;canonicalActive=false;collectionUI?.close?.();collectionUI=null;
  levelOwner=null;levelProfile=null;policyMemo=null;applyArenaAmbientTheme(document,null);
  savedDecks=[];custom=null;selectedDecks=settings.activeDeck;savedGame=null;lastDeletedDeck=null;syncLimit=null;landingPages.clear();
  if(why==='signed-out'){restored=false;return;}
  // The account marker and pending edit already belong to the signed-in
  // owner. Load the guest list before allowing a guest write in this tab.
  syncState='synced';deleteArmed=null;
  loadGuestDecks();
  collectionError='Session expired. Sign in again to sync your decks.';
  if($('.home-decks,.home-account,.setup-shell,#save-crew')){
   openSignIn();
   const warning=$('#account-error');
   if(warning){warning.textContent=collectionError;warning.hidden=false;}
  }else if(!trainingPaused())toast(collectionError);
 }
 renderProfileChip();
}});authAccount=account;
// Use the same account and progression gates on every page. Only these
// menu destinations are accepted from a Campaign return link.
function openPlace(id){
 if(blockedPage(id))return
 switch(id){
  case 'campaign-trail':return campaignLink();
  case 'home-ranked':return openRanked();
  case 'home-arenas':return openArenas();
  case 'home-chests':return showChests();
  case 'home-rewards':return showRewards();
  case 'home-achievements':return showRewards('achievements');
  case 'play-friend':return onlineIntro();
  case 'quick-play':returnHome=true;return setup(activeDeck().id);
  case 'home-help':return openHelpHub();
 }
}
wireMore(document,id=>{
 if(canonicalActive&&$('.relay-chest-page-host')){
  void closeCanonicalView({navigate:false,leave:true}).then(ok=>{if(ok)openPlace(id);});
 }else openPlace(id);
});
const HOME_TABS=[['battle','Battle','jab'],['decks','Decks','card'],['factions','Factions','crown']];
// Retain complete live pages (event handlers, accessibility and catalog scroll included).
// Only clean top-level landings are reusable. Any settings/deck/account/game action that
// rebuilds a modal invalidates this small cache, so stale data never replaces fresh state.
const landingPages=new Map();
let swappingLanding=false,preparingLanding=false;
function landingKey(){
 const shell=$('#modal-root .home-shell'),tab=shell?.querySelector('.garden-dock')?.dataset.current;
 return (tab==='battle'&&shell.querySelector('.art-battle')||tab==='decks'&&shell.querySelector('.relay-deck-catalog')||
  (tab==='factions'||tab==='learn')&&shell.querySelector('[data-approved-secondary="'+tab+'"]'))?tab:null;
}
function navigateWelcome(tab,{unit=null,restore=null,realm=null,keyboard=false,focus=null}={}){
 if(blockedPage(tab))return;
 const key=landingKey(),landing=HOME_TABS.some(([t])=>t===tab)&&!realm&&!unit&&!restore;
 if(landing&&key===tab)return;
 const root=$('#modal-root'),old=root.firstElementChild;
 if(landing&&key&&old){
  old.querySelectorAll('details[open]').forEach(d=>{d.open=false});
  landingPages.set(key,old);
 }
 const prepared=landing&&key&&landingPages.get(tab);
 if(tab==='factions'){
  // A home or Research shortcut can arrive without a gallery. Stay in
  // the open realm when possible. Never look up a fifth General.
  if(unit?.neutral&&!C.generals.some(g=>g.faction===realm)){
   const valid=f=>C.generals.some(g=>g.faction===f);
   const home=valid(openFaction)?openFaction:activeDeck()?.faction;
   realm=valid(home)?home:collectionUI?.catalog.byId[unit.id]?.faction;
   if(!valid(realm))realm=C.generals[0].faction;
  }
  if(realm&&realm!==openFaction)sound(realm);openFaction=realm;
 }
 swappingLanding=!!(key&&landing);
 try{
  if(prepared){
   // Atomic DOM replacement in the input event itself. No timer, network await,
   // transition snapshot, title/logo substitute or temporarily exposed game board.
   modalResizeObserver?.disconnect();syncBattleAccess(true);ticket++;busy=false;clearTimeout(botTimer);
   homeTab=tab;returnHome=false;arenaFromHome=false;deleteArmed=null;homeReturn=null;homeOpener=null;
   root.replaceChildren(prepared);landingPages.delete(tab);
   paintLandingUpgrade(prepared);
  }else welcome(tab,unit,restore);
 }finally{swappingLanding=false;}
 if(keyboard)($('[data-home-tab="'+tab+'"]')||$('#battle'))?.focus({preventScroll:true});
 if(focus)$(focus)?.focus({preventScroll:true});
 upgradeMenuDetail(tab);
}
function paintLandingUpgrade(host){
 const img=host.querySelector('.secondary-approved-bitmap'),id=host.querySelector('[data-approved-secondary]')?.dataset.approvedSecondary;
 if(!img||!id||img.getAttribute('src')?.startsWith('arena-environments/'))return;
 const src='garden/'+id+'.webp';sharper(src).then(item=>{if(!item||!img.isConnected||img===item.image)return;
 for(const a of img.attributes)if(a.name!=='src')item.image.setAttribute(a.name,a.value);img.replaceWith(item.image)});
}
const factionIcon=fid=>({robots:'charge',aliens:'spore',squirrels:'acorn',frost:'chill'})[fid]||'card';
// Starter names repeat the faction ("Circuit · Forward Foundry"); the label above already says it.
const shortDeckName=d=>savedDecks.some(v=>v.id===d.id)?d.name:d.name.replace(/^[^·]{2,20}·\s*/,'');
function defaultDeckName(f,id){
 const prefix=f.name.replace(/^The /i,'')+' deck #';
 const taken=new Set(savedDecks.filter(d=>d.id!==id).map(d=>d.name.trim().toLowerCase()));
 let n=1;
 while(taken.has(prefix.toLowerCase()+n))n++;
 return prefix+n;
}
// Moonlit Garden arena (arena-ui.js) opens itself from any [data-open-arena]; this row shows its progress.
function arenaRow(){const s=window.RELAY_ARENA?.summary?.();if(!s)return '';return `<button class="arena-row sb-arena" data-open-arena aria-label="Fixed-stat practice challenge ${s.arenaIndex+1}, ${esc(s.name)}: ${s.complete?'all practice rivals cleared':s.cleared+' of '+s.total+' cleared'}${s.hasSavedMatch?'. Resume match':''}">${SB.signpost(esc(s.name),s.cleared,s.total,s.arenaIndex+1)}<span class="arena-row-text"><b>Practice challenge</b><small>${esc(s.name)} · ${s.complete?'All cleared':s.cleared+'/'+s.total+' rivals'}</small></span>${s.complete?'<i class="sb-arena-tag">Champion</i>':s.hasSavedMatch?'<i class="sb-arena-tag">Resume</i>':''}</button>`;}
// The arena's × returns to the home screen when the arena was opened from it.
document.addEventListener('click',e=>{if(arenaFromHome&&e.target.closest?.('[data-arena-close]')){e.preventDefault();e.stopImmediatePropagation();arenaFromHome=false;welcome('battle');}},true);
const deckSize=()=>setupObjective==='assault'?4:3;
// Decks the arrows can step through: only lineups that are playable right now.
const deckRing=()=>[...savedDecks,...collectionDecks()].filter((d,i,all)=>d.characters.length===deckSize()&&all.findIndex(x=>x.id===d.id)===i&&collectionPolicy()?.canPlay(d)).map(d=>({id:d.id,name:shortDeckName(d)}));
// Owners can keep their practiced lineup and inspect a newly granted alternative
// without switching to it. Only a deliberate Use action changes the active deck.
function starterNews(deck,options){
 if(!collectionUI||deckSize()!==4)return '';
 const faction=E.factionOf(deck);
 const offer={
  frost:['assault_frost_hail','snowcap','Hail Guard','Hail can help Icicle freeze rivals.'],
  aliens:['assault_bloom_signal','cmd_swap','Spore Signal','Use Host Rupture on an infected rival for extra damage.']
 }[faction];
 if(!offer)return '';
 const [id,previous,title,tip]=offer;
 if(deck.id===id||!collectionUI.snapshot().items[previous])return '';
 const alternative=options.find(d=>d.id===id);
 if(!alternative||!collectionPolicy()?.canPlay(alternative))return '';
 try{if(localStorage.getItem(scopedKey('relay.seen.'+id)))return ''}catch{}
 return '<aside class="fc-new-lineup"><p><b>'+title+' is available.</b> '+tip+' Your deck is unchanged.</p>'+
  '<button type="button" data-review-lineup="'+id+'">View deck</button><button type="button" data-hide-lineup>Dismiss</button></aside>';
}
// A generated collection deck ("owned_<mode>_<faction>") has no stored recipe: the policy derives
// it again from whatever is owned now. Keep the recipe the player actually chose with Use so a
// later reward cannot swap its crew or cards. The pin is honoured only while that same ID is the
// selected deck and the exact recipe still passes ownership; it never grants or adds a card.
const DECK_PIN='relay.generatedDeck.v1',generatedDeckId=(id,mode)=>mode==='heist'&&typeof id==='string'&&id.startsWith('owned_heist_');
function readDeckPins(){try{const v=JSON.parse(localStorage.getItem(scopedKey(DECK_PIN)));return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch{return {};}}
function pinnedDeck(p,mode){
 const id=selectedDecks?.[mode];if(!collectionUI||!generatedDeckId(id,mode))return null;
 const pin=readDeckPins()[mode],ids=a=>Array.isArray(a)&&a.every(x=>typeof x==='string');
 if(pin?.id===id&&typeof pin.faction==='string'&&id==='owned_heist_'+pin.faction&&ids(pin.characters)&&ids(pin.commonCards)){
  const d={id,name:typeof pin.name==='string'?pin.name.slice(0,60):'Starter',faction:pin.faction,characters:[...pin.characters],commonCards:[...pin.commonCards]};
  try{return p.canPlay(d,{objective:mode})&&E.factionOf(d)===pin.faction?d:null;}catch{return null;}
 }
 // Chosen before recipes were kept (or on another device): keep the lineup shown now.
 const d=p.defaultDeck(mode);if(d?.id===id)pinGeneratedDeck(mode,d);
 return null;
}
function pinGeneratedDeck(mode,d){
 if(mode!=='heist'||!collectionUI||syncState==='blocked'||account.signedIn&&!account.isCurrent())return;
 const pins=readDeckPins();
 if(d)pins[mode]={id:d.id,name:d.name,faction:d.faction,characters:[...d.characters],commonCards:[...d.commonCards]};
 else if(pins[mode])delete pins[mode];else return;
 savedLocal(DECK_PIN,pins);
}
function activeDeck(exclude){const owned=collectionDecks(),list=(owned.length?owned:allDecks()).filter(d=>d.id!==exclude),id=selectedDecks?.[setupObjective];const starter=owned.length&&collectionPolicy()?.defaultDeck(setupObjective);return list.find(d=>d.id===id)||list.find(d=>d.id===starter?.id)||list.find(d=>d.recommended)||list.find(d=>d.id===(setupObjective==='assault'?'assault_circuit_foundry':'first_crew'))||list[0];}
function setActiveDeck(id){if(!currentDeckOwner())return;if(!collectionPolicy()?.canPlay(allDecks().find(d=>d.id===id)||collectionDecks().find(d=>d.id===id))){toast('Unlock this deck in Campaign before choosing it.');return false;}if(!storeDecks(savedDecks,setupObjective,id))return false;syncAccount();return true;}
// A stale guest tab must never replace another tab's newer recipes.
// Write the list last. If storage refuses a write, roll back only our
// own changes and keep the editor and its previous selection intact.
function storeGuestDecks(next,active,nextCustom){
 const writes=[];
 if(active!==selectedDecks)writes.push([GUEST_CHOICE,JSON.stringify(active)]);
 if(nextCustom!==custom)writes.push([CUSTOM,JSON.stringify(nextCustom)]);
 if(next!==savedDecks)writes.push([GUEST_LIST,JSON.stringify(next)]);
 const changed=writes.filter(([key,v])=>guestDeckBytes[key]!==v);
 const journal=changed.length>1&&changed.at(-1)[0]===GUEST_LIST;
 let marker;
 try{
  if(journal){
   const changes=changed.slice(0,-1).reverse().map(([key,v])=>[key,guestDeckBytes[key],v]);
   marker=JSON.stringify({list:guestDeckBytes[GUEST_LIST],changes});
   localStorage.setItem(GUEST_RECOVERY,marker);
  }
  for(const [key,value] of changed){
   if((journal&&localStorage.getItem(GUEST_RECOVERY)!==marker)||localStorage.getItem(key)!==guestDeckBytes[key])throw Error('Guest decks changed.');
   localStorage.setItem(key,value);
  }
 }catch{
  if(journal){
   try{
    if(localStorage.getItem(GUEST_RECOVERY)===marker)recoverGuestDecks(readGuestDeckBytes());
   }catch{guestDecksUnreadable=true;}
  }
  return false;
 }
 for(const [key,value] of changed)guestDeckBytes[key]=value;
 if(journal){
  try{if(localStorage.getItem(GUEST_RECOVERY)===marker)localStorage.removeItem(GUEST_RECOVERY);}
  catch{guestDecksUnreadable=true;}
 }
 return true;
}
function storeDecks(next,mode,id,restoreId,nextCustom=custom){
 const active=mode?{...selectedDecks,[mode]:id}:selectedDecks;
 // Resolve the chosen generated recipe before the selection changes.
 const generated=mode&&generatedDeckId(id,mode)&&mode===setupObjective&&!next.some(d=>d.id===id)?collectionDecks().find(d=>d.id===id):null;
 const saved=account.signedIn?
  account.storeLocalEdit(active,restoreId,()=>savedLocal('relay.decks.v3',next)):
  storeGuestDecks(next,active,nextCustom);
 if(!saved){toast('Deck could not be saved on this device.');return false;}
 savedDecks=next;
 if(nextCustom!==custom){
  custom=nextCustom;
  if(account.signedIn)savedLocal(CUSTOM,custom);
 }
 if(mode){
  if(lastDeletedDeck?.mode===mode)lastDeletedDeck.selected=false;
  selectedDecks=active;
  if(account.signedIn)savedLocal('relay.activeDeck.v1',selectedDecks);
  else{settings.activeDeck=selectedDecks;writeSettings({activeDeck:selectedDecks});}
  pinGeneratedDeck(mode,generated);
 }
 return true;
}
function deleteDeck(d){
 if(!d||!currentDeckOwner())return;
 const i=savedDecks.findIndex(v=>v.id===d.id);
 const mode=setupObjective,selected=selectedDecks?.[mode]===d.id,wasCustom=custom?.id===d.id;
 const replacement=selected?activeDeck(d.id)?.id??null:undefined;
 if(i<0||!storeDecks(savedDecks.filter(v=>v.id!==d.id),selected?mode:null,replacement,undefined,wasCustom?null:custom))return;
 lastDeletedDeck={d:structuredClone(d),i,mode,selected,wasCustom,replacement:selectedDecks?.[mode]};
 deleteArmed=null;
 syncAccount();welcome('decks');toast('Deck deleted.');
}
function undoDeckDeletion(){
 const rec=lastDeletedDeck;
 if(!rec||!currentDeckOwner())return;
 if(!savedDecks.some(d=>d.id===rec.d.id)){
  const next=savedDecks.slice();
  next.splice(Math.min(rec.i,next.length),0,rec.d);
  const select=rec.selected&&selectedDecks?.[rec.mode]===rec.replacement;
  if(!storeDecks(next,select?rec.mode:null,rec.d.id,rec.d.id,rec.wasCustom&&!custom?rec.d:custom))return;
  syncAccount();
 }
 lastDeletedDeck=null;
 welcome('decks');toast('Deck restored.');
}
function currentDeckOwner(){
 if(!account.signedIn&&guestDecksUnreadable){toast('Guest decks could not be read. Changes were not saved.');return false;}
 if(syncState==='blocked'){toast('Saved decks could not be read. Sync paused.');return false;}
 if(account.signedIn){
  if(account.isCurrent())return true;
 }else{
  try{
   if(localStorage.getItem(GUEST_RECOVERY)===null&&Object.entries(guestDeckBytes).every(([k,v])=>localStorage.getItem(k)===v))return true;
  }catch{toast('Guest decks could not be read. Changes were not saved.');return false;}
 }
 toast('Decks changed in another tab. Reload before editing.');
 return false;
}
function syncAccount(){
 if(!account.signedIn||collectionUI?.scope!=='acct:'+account.name.toLowerCase()||!currentDeckOwner())return;
 syncState='saving';renderProfileChip();
 const decks=savedDecks,token=account.session.token;
 account.push({decks,activeDeck:selectedDecks||{}}).then(profile=>{
  if(!profile||account.session?.token!==token||!account.isCurrent()||savedDecks!==decks)return;
  // Keep the server's conflict merge for the next sync, including remote additions.
  const refreshDecks=homeTab==='decks'&&$('.home-decks')&&(
   selectedDecks?.[setupObjective]!==profile.activeDeck?.[setupObjective]||!sameDeckRecipes(decks,profile.decks));
  savedDecks=profile.decks;
  savedLocal('relay.decks.v3',savedDecks);
  if(custom&&decks.some(d=>d.id===custom.id)){
   custom=savedDecks.find(d=>d.id===custom.id)??null;
   savedLocal(CUSTOM,custom);
  }
  selectedDecks=profile.activeDeck||{};
  savedLocal('relay.activeDeck.v1',selectedDecks);
  landingPages.clear();
  syncState='synced';
  // Remove stale controls only when the visible list changed during a merge.
  if(refreshDecks)welcome('decks');
 }).catch(error=>{
  if(account.session?.token!==token||!account.isCurrent()||savedDecks!==decks)return;
  syncLimit=error.deckLimit;
  syncState=syncLimit?'limit':'offline';
  if(syncLimit&&homeTab==='decks')toast(syncMessage());
 }).finally(renderProfileChip);
}
function profileChipHTML(){const fid=E.factionOf(activeDeck()),g=C.generals.find(x=>x.faction===fid),title=record.wins?esc(X.rank(record).name):'',status=!account.signedIn?(title?title+' · '+plural(record.wins,'win'):'<span class="st-long">Sign in to sync decks</span><span class="st-short">Sign in to sync</span>'):syncState==='saving'?'Saving…':syncState==='limit'?'Sync paused · '+syncLimit+' deck limit':syncState==='blocked'?'Sync paused':syncState==='offline'?'Offline · saved on this phone':title?title+' · synced':'Decks synced';
 return `<button id="profile" class="profile-chip" aria-label="Account: ${esc(account.name||guestName()||'Guest')}"><span class="avatar ${fid}">${robot(g.id,'S',46)}</span><span class="who"><b data-user-text>${esc(account.name||guestName()||'Guest')}</b><small>${status}</small></span></button>`;}
// Local record: wins against the bot, streaks and a cosmetic title. Kept on this device.
function recordCardHTML(){const r=X.rank(record),f=Object.entries(record.byFaction).filter(([id])=>faction(id)).sort((a,b)=>b[1].games-a[1].games);return `<div class="record-card" data-user-text><div class="record-top"><span class="record-rank">${esc(r.name)}</span><span class="record-next">${record.games?(r.next?plural(r.toNext,'win')+' to '+esc(r.next):'Top title reached'):'Win a battle against the bot to earn your first title.'}</span></div><div class="record-stats"><div><b>${record.wins}</b><small>Wins</small></div><div><b>${record.games}</b><small>Battles</small></div><div><b>${record.streak}</b><small>Streak</small></div><div><b>${record.bestStreak}</b><small>Best streak</small></div></div>${f.length?`<div class="record-factions">${f.map(([id,v])=>`<span class="${id}">${inkIcon(factionIcon(id),16)} ${esc(faction(id).species||faction(id).name)} <b>${v.wins}/${v.games}</b></span>`).join('')}</div>`:''}${record.daily.wins?`<p class="record-note">Daily battles won: ${record.daily.wins} · best streak ${plural(record.daily.best,'day')}.</p>`:''}${record.fastestWin?`<p class="record-note">Fastest General Assault win: ${plural(record.fastestWin,'round')}.</p>`:''}<p class="record-note">Battles against the bot. Kept on this device.</p></div>`;}
function syncMessage(){
 if(syncState==='blocked')return 'Saved decks could not be read. Sync paused.';
 if(!collectionUI)return 'Collection unavailable. Reload to retry sync.';
 if(syncState==='saving')return 'Saving your decks…';
 if(syncState==='limit')return 'Saved on this device. Remove a deck to sync within the '+syncLimit+'-deck limit.';
 if(syncState==='offline')return 'Server unreachable. Decks saved here. Sync later.';
 return savedDecks.length?plural(savedDecks.length,'deck')+' synced':'No saved decks yet';
}
function syncDot(){return !collectionUI?'offline':syncState==='limit'||syncState==='blocked'?'offline '+syncState:syncState;}
function renderProfileChip(){
 const status=$('.audit-sync-copy');
 if(status){
  status.textContent=syncMessage();
  status.previousElementSibling.className='sync-dot '+syncDot();
 }
 const el=$('#profile');if(!el)return;el.outerHTML=profileChipHTML();$('#profile').onclick=()=>welcome('account');}
const deckNotes={
 first_crew:'Hold the line with Rook while Kiro slips around the flank.',
 signal_chain:'Mark a pair of rivals and bounce attacks between them.',
 recovery_team:'Keep Coil close to Patch to share shields and repairs.',
 breach_crew:'Pull a rival out of cover with Hook and send in Fuse.',
 circuit_engine:'Build a power network behind Bastion’s shield.',
 bloom_colony:'Spread spores, then drain your infected targets.',
 bloom_rupture:'Plant spores with Oracle and let Maw finish the hunt.',
 bloom_rift:'Slip past the front line and surround isolated rivals.',
 bramble_pack:'Keep the pack close and let Hazel patch up the front line.',
 bramble_stash:'Gather acorns, then turn your stash into a volley.',
 bramble_ambush:'Tunnel past defenders to spring a surprise attack.',
 circuit_foundry:'Fortify the front with Architect and push ahead with Ram.',
 bloom_evolution:'Grow a stronger colony and send Stalker in to strike.',
 bramble_paths:'Take a shortcut with Burrow and line up a shot for Dart.',
 rime_control:'Slow the enemy advance with Chill and guard your owl.',
 rime_shatter:'Freeze a target, then close in with Hoarfang.',
 robots_easy:'Let Ram lead the charge. Keep Patch close for repairs.',
 frost_hail:'Set up Chill with Hail, then send Icicle to finish the attack.',
 frost_easy:'Guard the path with Rimeguard while Flurry races ahead.',
 squirrels_easy:'Lead with Oak and fire over his shoulder with Dart.',
 aliens_easy:'Send Carapace in first and strike from range with Vesper.'
};
function deckCard(d,act,mine){const fid=E.factionOf(d),f=faction(fid),allowed=!!collectionPolicy()?.canPlay(d),on=allowed&&d.id===act.id,personal=E.personalCards(d).length;
 return `<article data-deck-faction="${fid}" ${!mine&&starterFilter!=="all"&&starterFilter!==fid?"hidden":""} class="gd-entry">
 <button class="gd-use" data-use-deck="${esc(d.id)}" aria-pressed="${on}" aria-label="${allowed?'Use':'Locked: view Campaign for'} ${esc(shortDeckName(d))}">
 <span class="gd-title" data-user-text>${esc(shortDeckName(d))}${allowed?'':mine?' · Practice only':' · Locked'}</span>
 <span class="gd-crew" aria-hidden="true">${d.characters.map(collectionPortrait).join('')}</span>
 <span class="deck-note" data-user-text><span class="deck-counts"><b>${f.name}</b><span>${personal} personal</span><span>${14-personal} shared</span></span>
 ${!mine&&deckNotes[d.id.replace(/^assault_/,'')]?`<span class="deck-plan">${deckNotes[d.id.replace(/^assault_/,'')]}</span>`:d.description&&!mine?`<span class="deck-plan">${esc(d.description)}</span>`:''}</span>
 </button>
 <div class="gd-tools">
 ${mine?`<button data-edit-deck="${esc(d.id)}">Edit</button><button data-copy-deck="${esc(d.id)}">Copy</button><button data-delete-deck="${esc(d.id)}" aria-expanded="${deleteArmed===d.id}">Delete</button>`:`<button data-copy-deck="${esc(d.id)}">Copy &amp; edit</button>`}
 </div>
 ${mine&&deleteArmed===d.id?`<div class="gd-confirm">Delete “${esc(shortDeckName(d))}” from your decks?<div class="gd-tools"><button data-cancel-delete>Keep deck</button><button data-confirm-delete="${esc(d.id)}"><svg width="16" height="19" viewBox="0 0 16 19" aria-hidden="true"><path fill="currentColor" d="M5 2h6l1 2h3v2H1V4h3zm-2 5h10l-1 10H4z"/><path stroke="#fff0c9" stroke-width="1" d="M6 9v6m4-6v6"/></svg>Delete deck</button></div></div>`:''}</article>`;}
// Text remains available for screen readers under the painted signboards.
const paintedSign=(name,title)=>`<h2 class="guide-sign ${name}"><span class="sr-only">${title}</span></h2>`;
const gardenSettings=()=>`${paintedSign('options','Settings')}<div class="home-ill-menu-controls">${profileChipHTML()}<button id="home-sound" class="icon-btn" aria-label="${settings.sound?'Turn sound off':'Turn sound on'}">${icon(settings.sound?'sound':'mute')}</button><button id="learn" class="" aria-label="How to play">${icon('help')}</button></div><button type="button" id="secondary-settings-trigger">Game preferences</button>`;
const modeSwitch=()=>`<div class="mode-switch" role="radiogroup" aria-label="Game mode"><button role="radio" data-objective="assault" aria-checked="${setupObjective==='assault'}">General Assault</button><button role="radio" data-objective="heist" aria-checked="${setupObjective==='heist'}">Core Heist</button></div>`;
const canResumeGuestPractice=()=>!account.signedIn&&!standalonePractice&&!!savedGame?.state&&savedGame.state.phase!=='ended'&&(!savedGame.initial?.cabinetOwner||savedGame.initial.cabinetOwner===collectionUI?.scope);
const homeViews={
 battle(){
 const d=activeDeck(),f=faction(E.factionOf(d)),open=savedGame?.state.phase!=='ended'?savedGame?.state:null;
 const diff=difficultyProfile(settings.difficulty).name,A=setupObjective==='assault';
 const name=!account.signedIn?shortDeckName(d):collectionReady()&&collectionDecks().length?shortDeckName(d):'Choose a starter';
 const resumeGuest=canResumeGuestPractice(),nickname=guestName();
 const menuShort={battle:resumeGuest?'Resume practice':'Battle','home-ranked':'Ranked','campaign-trail':'Campaign','home-chests':'Chests','play-friend':'Friend','quick-play':'Custom','learn-tutorial':'Tutorial'};
 const menuPainted=menuPaintURL('home-menu-assets/panel.webp')!=='home-menu-assets/panel.webp';
 const hit=(klass,id,label)=>`<button type="button" class="art-hit ${klass}" id="${id}" aria-label="${esc(label)}"><span class="sr-only">${esc(label)}</span><span class="menu-fallback" aria-hidden="true">${esc(menuShort[id]||label)}</span></button>`;
 return `<div class="home-art-plane" data-cohesive-home>
 <h1 class="sr-only">RELAY Core Tactics</h1>
 <details class="art-settings"><summary class="art-hit" aria-label="Settings"><span class="sr-only">Settings</span></summary>
 <div class="home-ill-menu-panel">
 ${gardenSettings()}
 ${collectionUI?.ranked?.().status==='matched'||collectionUI?.ranked?.().status==='queued'?'<button id="resume-online"><span>Resume online battle</span><small>Saved to your account</small></button>':''}
 ${open?`<button id="resume"><span>Resume match</span><small>Round ${Math.ceil((open.globalTurn||1)/2)}</small></button>`:''}
 ${modeSwitch()}
 <button id="home-difficulty"><span>Bot difficulty</span><b>${diff}</b></button>
 <button id="home-ai-opponents"><span>AI opponents</span><small>20 rivals · fixed-stat practice</small></button>
 ${arenaRow()}
 <button id="customize">Build a deck</button><a class="home-privacy-link" href="./privacy/">Privacy Policy</a></div></details>
 <button type="button" id="home-account-entry" class="home-identity" data-signed="${account.signedIn?'yes':'no'}" aria-label="${account.signedIn?'Open your account':esc(nickname?nickname+' · Sign in or create your account':'Sign in or create your account')}">${account.signedIn?'Account':esc(nickname||'Sign in')}</button>
 <div class="home-menu-underlay" aria-hidden="true"></div><div class="arena-dry-hero" aria-hidden="true">${robot('mechanarch','S',178)}</div>
 <section class="home-command-menu" aria-label="Battle menu" ${menuPainted?'data-menu-painted':''}>

 <button type="button" id="change-deck" class="art-hit art-deck menu-deck" aria-label="Change deck. Current deck: ${esc(name)}, ${esc(f.name)}"><span class="home-menu-deck-name" aria-hidden="true">${esc(name)}</span></button>
 ${resumeGuest?`<button type="button" id="battle" class="art-hit art-battle menu-battle menu-resume" aria-label="Resume practice, round ${Math.ceil((open.globalTurn||1)/2)}"><span class="menu-resume-caption"><b>Resume</b><small>Round ${Math.ceil((open.globalTurn||1)/2)}</small></span></button>`:hit('art-battle menu-battle','battle',`Battle: ${A?'General Assault':'Core Heist'} against a ${diff} bot`)}
 ${hit('menu-ranked','home-ranked','Ranked Battle: human first, AI fallback')}
 <button type="button" class="art-hit menu-arenas" id="home-arenas" data-arena-route-entry aria-label="Open Arenas"><span class="sr-only">Arenas</span><span class="menu-fallback" aria-hidden="true">Arenas</span></button>
 ${hit('menu-campaign','campaign-trail','Campaign: unlock factions')}
 ${hit('menu-chests','home-chests','Chests: earned rewards')}
 ${hit('art-friend menu-friend','play-friend','Friend: play with a friend')}
 ${hit('art-custom menu-custom','quick-play','Custom match')}

 </section>

 </div>`;},
 decks(){const size=deckSize(),act=activeDeck(),mine=savedDecks.filter(d=>d.characters.length===size),presets=allDecks().filter(d=>!savedDecks.some(x=>x.id===d.id)).concat(collectionDecks().filter(d=>!allDecks().some(x=>x.id===d.id))),fid=E.factionOf(act),f=faction(fid),A=setupObjective==='assault',g=C.generals.find(x=>x.faction===fid),own=savedDecks.some(d=>d.id===act.id);
  const unlocked=!!collectionPolicy()?.canPlay(act);const counts=new Map();for(const id of unlocked?[...E.personalCards(act),...act.commonCards]:[])counts.set(id,(counts.get(id)||0)+1);const total=[...counts.values()].reduce((a,b)=>a+b,0);
  const unit=(id,gen)=>`<button class="sb-lu ${gen?'gen':''}" data-lineup-info="${id}"${rarityAttrs('unit',id)} aria-label="${esc(CH[id].name)}, ${rarityLabel('unit',id)} rarity${gen?', general':', deploy '+CH[id].deploymentCost+' energy'}. Open details">${collectionPortrait(id)}${gen?'':`<i aria-hidden="true">${CH[id].deploymentCost}</i>`}<b>${esc(CH[id].name)}</b>${rarityBadge('unit',id,true)}</button>`;
  const savedHTML=()=>`${savedPennants({decks:mine.map(d=>{const allowed=!!collectionPolicy()?.canPlay(d);return {id:d.id,name:d.name,characters:d.characters,faction:E.factionOf(d),allowed,active:allowed&&d.id===act.id,confirming:deleteArmed===d.id};}),winsOf:id=>deckWinCount(id)})}${lastDeletedDeck?'<button class="undo-local-deck" data-undo-deck>Undo deletion: '+esc(lastDeletedDeck.d.name)+'</button>':''}${account.signedIn?'':`<button class="gd-sync" id="nudge-signin">Sign in to sync decks</button>`}`;
  const myDecksHTML=(myCards,ledger=false)=>`${ledger&&unlocked?savedHTML()+deckCaseSlot:''}${!unlocked?'<section class="sb-deckshow"><h3>Choose your starter</h3><p>Unlock your first faction through Campaign. Browse all cards in Card Catalog.</p><button class="primary" data-open-campaign>Open Campaign</button></section>':''}<section ${unlocked?'':'hidden'} class="sb-deckshow ${fid}" aria-label="Deck in use: ${esc(shortDeckName(act))}">
   ${modeSwitch()}
   <div class="sb-deck-quick"><a class="secondary sb-jump" href="#my-decks" data-jump="my-decks">Switch deck ${ledger&&unlocked?'↑':'↓'}</a><button class="secondary" id="new-deck-top">+ New deck</button></div>
   ${unlocked?starterNews(act,presets):''}
   ${ledger?'':`<div class="sb-lineup" role="group" aria-label="Crew">${act.characters.slice(0,Math.ceil(act.characters.length/2)).map(id=>unit(id)).join('')}${A&&g?unit(g.id,true):''}${act.characters.slice(Math.ceil(act.characters.length/2)).map(id=>unit(id)).join('')}</div>
   <div class="sb-cards-head"><span class="sb-cards-label">${f.name} cards</span><span class="sb-cards-count">${total} / 14</span></div>
   <div class="dc-grid my-card-grid">${myCards}</div><p class="sb-cards-note" data-user-text>${total} cards · ${counts.size} different${total>counts.size?' · ×2 = 2 copies':''}. Tap cards for full rules.</p>`}
  </section>
  ${ledger?unlocked?'':savedHTML():`<h3 class="home-sub" id="my-decks" data-user-text>Your decks</h3>${lastDeletedDeck?'<button class="undo-local-deck" data-undo-deck>Undo deletion: '+esc(lastDeletedDeck.d.name)+'</button>':''}
  <div class="gd-list">${mine.map(d=>deckCard(d,act,true)).join('')}<button class="gd-new" id="new-deck" aria-label="New deck"></button></div>
  ${account.signedIn?'':`<button class="gd-sync" id="nudge-signin">Sign in to sync decks</button>`}`}
  <h3 class="home-sub" data-user-text>Starter decks</h3><div class="gd-filters" role="radiogroup" aria-label="Starter faction">${['all',...C.factions.map(f=>f.id)].map(id=>`<button role="radio" data-starter-filter="${id}" aria-checked="${starterFilter===id}">${id==='all'?'All':esc(faction(id).name.replace(/^The /,''))}</button>`).join('')}</div><div class="gd-list starters">${[...presets].sort((a,b)=>(b.id===act.id)-(a.id===act.id)||!!b.recommended-!!a.recommended).map(d=>deckCard(d,act,false)).join('')}</div>`;
  return renderDecksCatalog({cards:C.cards,counts,activeName:unlocked?shortDeckName(act):'Choose a starter',activeId:unlocked?act.id:'choose-starter',progressionView:id=>collectionUI?.view(id),collectionState,activeFaction:fid,factionOfDef,cardArt:(d,side,size)=>hasCardArt(d.id)?cardIllustration(d.id,size):cardArt(d,side,size),paintedCard:paintedURL,firstPaint:menuPaintURL,rarityMeta:id=>getRarityMeta('card',id),myDecksHTML,
   house:{families:C.families,crew:C.characters,team:unlocked?act.characters.map(id=>CH[id]):[],general:unlocked&&A&&g?g:null,ring:deckRing(),crewState:id=>collectionState(id),crewRarity:id=>rarityLabel('unit',id)}});
 },
 account(){
  if(!account.online()||!account.signedIn)return accountPage({online:account.online(),mode:accountMode});
  const own=collectionUI?.authoritative?collectionUI.snapshot():null,arenaView=collectionUI?.getArenaView?.()?.current;
  return accountPage({online:true,name:account.name,connecting:!!collectionUI,general:C.generals.find(x=>x.faction===E.factionOf(activeDeck())).id,
   progress:own&&{trophies:own.ranked?.trophies??0,wins:own.rankedRecord?.wins??0,losses:own.rankedRecord?.losses??0,draws:own.rankedRecord?.draws??0,verified:own.verifiedWins??0,
    factions:collectionUI.campaign?.()?.tracks?.filter(t=>t.owned).length??0,arena:arenaView?.name||'Lily Pool',cap:arenaView?.cap??'—'},
   sync:syncMessage(),dot:syncDot(),rank:X.rank(record).name,record:recordCardHTML(),googleOnly:account.session.googleOnly,recoveryEnabled:account.session.recoveryEnabled});
 }
};
let starterFilter='all',homeReturn=null;
function inspectorFace(c,team,cost){return collectionFace(c,cost);}
function defSheet(id,back){const c=CA[id];if(!c)return;
 if(collectionUI?.catalog.byId[id]?.collectible&&spellMount){return openProgressionCard(id,{onBack:()=>navigateWelcome(back,{realm:openFaction})});}const owner=c.kind==='signature'?CH[c.actor]:null,b=c.effect?.handler==='build'?CH[c.effect.buildingId]:null,fac=owner?owner.faction:c.faction||'neutral',size=deckSize(),text=size===4&&c.assaultText?c.assaultText:c.text;returnHome=true;homeReturn={tab:back,scroll:$('.home-view')?.scrollTop||0,focus:'[data-def-info="'+id+'"]'};
 const rule=linkify(text),target=cardReach(c)?.long??'';
 homeTab=back;
 // Card details from the collection sit above that live collection, never the battle.
 // Retain its rendered node (so filters, canvas, images and scroll are unchanged). It
 // is inert and ordered after the active dialog in the DOM, but behind it visually.
 const collection=back==='decks'&&document.querySelector('#modal-root > .overlay:has(.deck-catalog-home)')?menuBehind():null;
 modal(paintedPopup({id:c.id,title:c.name,frame:inspectorFace(c,'S',c.energy),rarity:rarityLabel('card',c.id),rarityBadge:rarityBadge('card',c.id),rule,cost:c.energy,printedCost:c.energy,owner:owner?owner.name+' only':'Any crew',target,closeMode:'deck',
 extra:b?`<p><strong>Builds ${esc(b.name)}</strong> · ${b.maxHealth} HP</p>`+(c.fort?'':`<p>${ciNums(linkify(displayBuilding(b).text))}</p>`):owner?`<p>Deploy first (${owner.deploymentCost} energy). Joins or leaves the deck with ${esc(owner.name)}.</p>`:'<p>Max 2 copies per deck.</p>'}),'painted-inspector');
 keepMenuBehind(collection);
 wireClose();$('#def-back').onclick=()=>{if(collection?.isConnected){
  // The underlying collection was deliberately retained behind this inspector.
  // Restore it atomically: navigateWelcome's same-tab short circuit must not
  // mistake that inert behind-node for a visible landing while detail is open.
  modalResizeObserver?.disconnect();collection.classList.remove('catalog-behind-inspector');collection.inert=false;collection.removeAttribute('aria-hidden');$('#modal-root').replaceChildren(collection);returnHome=false;homeReturn=null;homeOpener=null;homeTab=back;syncBattleAccess(true);ticket++;restoreMenuScroll(collection);
  const card=collection.querySelector('[data-def-info="'+CSS.escape(id)+'"]:not([hidden])');if(card&&!card.closest('[hidden]'))card.focus({preventScroll:true});upgradeMenuDetail(back);
 }else navigateWelcome(back,{realm:openFaction});};
}
function undoBar(msg,undo,until=Date.now()+10000,sig=null){undoBar.pending={msg,undo,until,sig};let b=$('#undo-bar');const host=$('#modal-root .modal')||document.body;if(!b||b.parentElement!==host){b?.remove();b=document.createElement('div');b.id='undo-bar';b.setAttribute('role','status');host.append(b);b.addEventListener('focusin',()=>clearTimeout(undoBar.t));b.addEventListener('focusout',()=>{clearTimeout(undoBar.t);undoBar.t=setTimeout(()=>{b.hidden=true;},6000);});}b.innerHTML=`<span>${esc(msg)}</span><button class="secondary" id="undo-bar-btn">Undo</button>`;b.hidden=false;clearTimeout(undoBar.t);undoBar.t=setTimeout(()=>{if(!b.contains(document.activeElement)){b.hidden=true;undoBar.pending=null;}},Math.max(0,until-Date.now()));$('#undo-bar-btn').onclick=()=>{b.hidden=true;clearTimeout(undoBar.t);undoBar.pending=null;undo();};}
let wbFolded=true,wbOrigin=null,wbSource='faction',wbSwapIn=null;
function chooseDifficulty(back){const cur=difficultyProfile(settings.difficulty).id;returnHome=true;modal(`<header class="guide-head">${closeButton()}<h2>Bot difficulty</h2></header><div class="help-body"><div class="diff-list" role="radiogroup" aria-label="Bot difficulty">${DIFFICULTIES.map(d=>`<button role="radio" class="diff-option ${d.id===cur?'active':''}" aria-checked="${d.id===cur}" data-diff="${d.id}"><b>${d.name}</b><small>${esc(d.description)}</small></button>`).join('')}</div></div>`,'match-sheet standard-sheet difficulty-sheet home-origin-sheet guidebook option-sheet');$('[data-close]').onclick=back;$$('[data-diff]').forEach(el=>el.onclick=()=>{settings.difficulty=el.dataset.diff;saveSettings();back();});}
// Keep the landing art and all four rosters inside the same garden shell.
function realmHeader(c,canSwitch,team='S'){
 const id=c.faction, index=C.factions.findIndex(f=>f.id===id);
 const arrow=step=>{
  const target=C.factions[(index+step+C.factions.length)%C.factions.length];
  return `<button type="button" class="realm-arrow ${step<0?'left':'right'}" data-open-faction="${target.id}" aria-label="${step<0?'Previous':'Next'} faction, ${esc(target.name)}"></button>`;
 };
 const figure=`${robot(c.id,team,120)}<span class="realm-name" data-user-text>${esc(c.name)}</span>`;
 return `<div class="realm-header" data-realm="${id}">
  ${id==='robots'?'<span class="foundry-title" data-user-text aria-hidden="true">The Circuit</span>':''}
  ${canSwitch?arrow(-1)+arrow(1)+`<button type="button" class="realm-model" data-unit-info="${c.id}" aria-label="${esc(c.name)}, general. View abilities">${figure}</button>`:
  `<button type="button" class="realm-arrow left" data-close aria-label="Back"></button><div class="realm-model">${figure}</div>`}
 </div>`;
}
// Keep the printed scene, portrait, cost, rarity and caption identical in every unit card.
function realmCard(c,cost=c.deploymentCost,team='S'){return collectionFace(c,cost);}
 // Atlas coordinates in the 887 × 1774 paintings. Reuse the second shelf for the entire crew.
 const galleryArt={
  robots:{head:220,side:19,rows:[[220,618,513,574],[618,911,807,869]],stage:[912,1764,1429,1634,1722]},
  aliens:{head:218,side:19,rows:[[218,593,481,547],[593,891,776,840]],stage:[893,1696,1278,1531,1644]},
  squirrels:{head:214,side:19.75,rows:[[214,610,462,537],[610,909,751,829]],stage:[910,1735,1264,1598,1692]},
  frost:{head:210,side:19,rows:[[210,578,453,519],[578,866,737,805]],stage:[868,1768,1330,1621,1716]}
 };
 function gallerySlice([start,end,feet,plate,role]){
  const at=y=>100*(y-start)/(end-start)+'%';
  return `--start:${start};--size:${end-start};--feet:${at(feet)};--plate:${at(plate)};${role?`--strip:${at(role)}`:''}`;
 }
 function galleryTitle(f,back){
  const arrow=step=>{
   const target=C.factions[(C.factions.findIndex(x=>x.id===f.id)+step+C.factions.length)%C.factions.length];
   return `<button class="gallery-switch ${step<0?'prev':'next'}" data-open-faction="${target.id}" aria-label="${step<0?'Previous':'Next'} faction, ${esc(target.name)}"></button>`;
  };
  return `<header class="gallery-sign gallery-slice" style="--start:0;--size:${galleryArt[f.id].head}">
   ${collectionHeader({lights:false})}<button class="gallery-back" data-faction-index aria-label="${esc(back)}"></button>
   ${arrow(-1)}<h1 data-user-text style="--title:${Math.min(7.55,78/f.name.length)}cqw">${esc(f.name)}</h1>${arrow(1)}
   <button class="gallery-help" aria-expanded="false" aria-controls="realm-rules" aria-label="Faction rules"></button>
  </header>`;
 }
 // The original high-resolution Bramble atlas is rendered directly in CSS.
 // Avoid nested SVG's low-resolution intermediate raster on the gallery stage.
 function galleryFigure(c,size){return collectionFace(c,c.isGeneral?null:c.deploymentCost);}
 function factionRoster(id,unit=null){
  const f=faction(id),general=C.generals.find(g=>g.faction===id),groups=notes(C,id),art=galleryArt[id];
  const roster=groups.length?groups.flatMap(group=>group.members.map(key=>CH[key])):C.characters.filter(c=>c.faction===id);
  const note=(title,text,group)=>`<section class="gallery-copy" style="background:#fff0cd!important;border:2px solid #dfa865!important;border-radius:5px!important" data-user-text ${group?'data-family="'+group.id+'"':''}>
   <h3>${esc(title)}</h3><p>${esc(text)}</p>
   ${group?.faction==='neutral'?'<div class="neutral-crew" role="group" aria-label="'+esc(group.name)+'" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin-top:8px">'+group.members.map(key=>'<button type="button" data-unit-info="'+esc(key)+'" style="min-width:0!important;min-height:44px!important;padding:4px 1px!important;border:1px solid #a66a36!important;border-radius:5px!important;background:#fff9e9!important;color:#262533!important;font:inherit;font-size:14px!important;text-shadow:none!important;box-shadow:none!important;overflow-wrap:anywhere">'+esc(CH[key].name)+'</button>').join('')+'</div>':''}
  </section>`;
  const shelves=()=>groups.length?
   groups.map((group,i)=>note(group.name,group.tip,group)+shelf(i*6)+shelf(i*6+3)).join('')+
   note('Neutral crew',slots)+notes(C,'neutral').map(group=>note(group.name,group.tip,group)).join(''):
   Array.from({length:Math.ceil(roster.length/3)},(_,i)=>shelf(3*i)).join('');
  const gems=[...new Set(roster.map(c=>getRarityMeta('unit',c.id).id))].map(tier=>
   `<linearGradient id="gem-${tier}" data-rarity="${tier}" x2="25%" y2="100%"><stop stop-color="white"/><stop offset=".37" stop-color="var(--rarity-light)"/><stop offset=".46" stop-color="var(--rarity)"/><stop offset="1" stop-color="var(--rarity-light)"/></linearGradient>`).join('');
  const gs=collectionState(general.id);
  const generalButton=`<button class="gallery-general" data-unit-info="${general.id}" data-collection-state="${gs}" aria-label="General ${esc(general.name)}, ${collectionStateLabel(gs)}. View abilities and stats">${galleryFigure(general,72)}<span data-user-text>General ${esc(general.name)}</span>${rarityBadge('unit',general.id,true)}${lockChip(gs)}</button>`;
  const shelf=(i)=>{
   const [start,end,feet,plate]=art.rows[1];
   return `<div class="gallery-slice gallery-shelf" style="${gallerySlice([start,end,feet,plate])}">${roster.slice(i,i+3).map((c,j)=>{const own=collectionState(c.id);return `<button type="button" class="gallery-pick" data-unit-info="${c.id}" data-collection-state="${own}" data-user-text style="left:${[art.side,50,100-art.side][j]}%;--label:${Math.min(3.85,32/(c.name.length+.5))}cqw;--fit:${c.name.length>7 ? .798 : c.name.length===7 ? .862 : 1}" aria-label="${esc(c.name)}, ${c.deploymentCost} energy, ${rarityLabel('unit',c.id)}, ${collectionStateLabel(own)}. View abilities and stats">
      ${galleryFigure(c,120)}${lockChip(own)}
      <span class="gallery-tag"><span class="gallery-price"><i class="gold-bolt"></i>${c.deploymentCost}</span><b>${esc(c.name)}</b>${rarityBadge('unit',c.id,true)}</span>
    </button>`}).join('')}</div>`;
  };
  const rules=`<section id="realm-rules" hidden><div class="gallery-rule-title" role="heading" aria-level="2" data-user-text>${esc(f.name)} rules</div><strong>${esc(factionIdentity(f))}</strong>${ptsHTML(factionRules(f))}${groups.length?'<p>'+esc(slots)+'</p>':''}<p>The seal below a unit shows its deployment cost.</p>${generalButton}</section>`;
  return `<section class="realm-library gallery" data-gallery="${id}" aria-label="${esc(f.name)}">
   <svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>${gems}</defs></svg>
   ${galleryTitle(f,unit?'Back to '+f.name:'Back to factions')}
   ${unit?'<div class="gallery-pinned-name" aria-hidden="true" hidden><b>'+esc(unit.name)+'</b></div>':''}
   <div class="gallery-world" aria-hidden="true"></div>
   <div class="gallery-list" role="region" aria-label="${esc(unit?unit.name+' details':f.name+' crew')}" tabindex="0">
    ${rules}${unit?galleryDetail(unit,unit.neutral?notes(C,'neutral').flatMap(g=>g.members.map(k=>CH[k])):[...roster,general]):shelves()+`<div class="gallery-end">${generalButton}</div>`}
   </div></section>`;
 }
 function galleryDetail(c,crew){
  const arrow=step=>{
   const target=crew[(crew.findIndex(x=>x.id===c.id)+step+crew.length)%crew.length];
   return `<button class="gallery-turn ${step<0?'prev':'next'}" data-unit-info="${target.id}" aria-label="${step<0?'Previous':'Next'} unit, ${esc(target.name)}"></button>`;
  };
  const role=c.isGeneral?'General':c.neutral?'Neutral · '+unitIdentity(c):unitIdentity(c),own=collectionState(c.id);
  return `<div class="gallery-slice gallery-stage" data-fd-land="${c.faction}" data-collection-state="${own}" aria-label="${esc(c.name)}, ${collectionStateLabel(own)}" style="${gallerySlice(galleryArt[c.neutral?openFaction:c.faction].stage)}" data-user-text>
    ${inspectionHarbor()}${galleryFigure(c,240)}${lockChip(own)}${arrow(-1)}${arrow(1)}
    <h2 style="--name:${Math.min(8.3,80/c.name.length)}cqw">${esc(c.name)}</h2>
    <div class="gallery-role" ${role===c.passive?.name?'data-repeated-role':''} style="--role:${Math.min(4.1,64/role.length)}cqw">${esc(role)}${c.isGeneral?'':`<span class="gallery-price" aria-label="${c.deploymentCost} energy"><i class="gold-bolt"></i>${c.deploymentCost}</span>`}</div>
   </div>
   <div class="gallery-copy ${collectionUI&&crewMount&&collectionUI.catalog.byId[c.id]?'crew-progression-host':''}" ${collectionUI&&crewMount&&collectionUI.catalog.byId[c.id]?'data-crew-progression':''}>${collectionUI&&crewMount&&collectionUI.catalog.byId[c.id]?'':crewInfoSections(c,null,x=>deckSize()===4&&x.assaultText?x.assaultText:x.text,true)}</div>`;
 }
 function wireGallery(unit,restore){
  const list=$('.gallery-list');
  if(!list)return;
  const rules=$('#realm-rules'),book=$('.gallery-help');
  if(unit){const panel=list.closest('.gallery'),title=list.querySelector('.gallery-stage h2'),label=panel.querySelector('.gallery-pinned-name');
   const syncName=()=>{const pin=rules.hidden&&title.getBoundingClientRect().top<list.getBoundingClientRect().top+9;panel.classList.toggle('pinned-crew-name',pin);label.hidden=!pin;};
   const observer=new ResizeObserver(syncName),frame=requestAnimationFrame(syncName);
   list.addEventListener('scroll',syncName,{passive:true});observer.observe(list);
   screenRelease=()=>{cancelAnimationFrame(frame);observer.disconnect();list.removeEventListener('scroll',syncName);};
  }
  const showRules=show=>{rules.hidden=!show;book.setAttribute('aria-expanded',String(show));};
  let beforeRules=0;
  book.onclick=()=>{if(rules.hidden)beforeRules=list.scrollTop;showRules(rules.hidden);list.scrollTop=rules.hidden?beforeRules:0;};
  const back=()=>{
   if(unit)navigateWelcome('factions',{realm:openFaction,restore});
   else navigateWelcome('factions');
  };
  $('[data-faction-index]').onclick=back;
  $('.gallery').onkeydown=e=>{
   if(!$('#kw-pop')?.hidden)return;
   if(e.key==='Escape'){e.stopPropagation();if(!rules.hidden)book.click();else back();}
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();$('.gallery '+(unit?'.gallery-turn':'.gallery-switch')+(e.key==='ArrowLeft'?'.prev':'.next')).click();}
  };
  if(!unit&&restore){
   showRules(restore.rules);list.scrollTop=restore.top;
   const scope=restore.rules?rules:list;
   const sel=`[data-unit-info="${restore.id}"]`;
   scope.querySelector(restore.rules?sel:`.gallery-pick${sel},.neutral-crew ${sel},.gallery-end ${sel}`)?.focus({preventScroll:true});
  }
  $$('.gallery [data-unit-info]').forEach(el=>el.onclick=()=>{
   const id=el.dataset.unitInfo;
   navigateWelcome('factions',{realm:openFaction,unit:CH[id],restore:unit?restore:{top:list.scrollTop,id,rules:!rules.hidden},focus:'.gallery-back'});
  });
 }

function rosterInspector(c,u=null){
 const status=u?crewStatus(c,u):null;
 const side=u?(u.team===viewTeam()?'Yours':'Rival')+' · ':'';
 const price=c.isGeneral?'General':(u?E.deployCost(state,u):c.deploymentCost)+' energy to deploy';
 return `<header class="log-crew" data-card-inspected="${esc(c.id)}" data-fd-land="${esc(c.faction)}">
   ${inspectionHarbor()}
   <button type="button" class="log-back" data-close aria-label="Back">${harborMark('next')}</button>
   <h2 class="sr-only" data-user-text>${esc(c.name)}</h2>
   <div class="log-portrait">${realmCard(c,c.isGeneral?null:u?E.deployCost(state,u):c.deploymentCost,u?.team||'S')}</div>
   <span class="sr-only" data-user-text>${esc(factionName(c.faction))} · ${esc(rarityLabel('unit',c.id))}</span>
  </header>
  <div class="log-traits" data-user-text><b>${side}${esc(price)}</b>${status?'<span>'+esc(status[1])+'</span>':''}</div>`;
}
function gardenDock(tab){return dock(tab,HOME_TABS);}
function welcome(tab=homeTab,unit=null,restore=null){
 if(routeLock(tab))tab='battle'
 audio.scene(false);const arenaTheme=applyArenaAmbientTheme(document,collectionUI?.getArenaView?.());if(tab!==homeTab){clearTimeout(toast.timer);$('#toast').classList.remove('show');}homeTab=tab;returnHome=false;arenaFromHome=false;if(tab!=='decks')deleteArmed=null;
 const illustrated=tab==='battle'||tab==='learn'||tab==='factions';
 const actions=`<button id="home-sound" class="icon-btn" aria-label="${settings.sound?'Turn sound off':'Turn sound on'}">${icon(settings.sound?'sound':'mute')}</button><button id="learn" class="icon-btn" aria-label="How to play">${icon('help')}</button>`;
 const scene=tab==='battle'?()=>homeViews.battle():tab==='factions'?()=>openFaction?factionRoster(openFaction,unit):factionLanding():()=>learnLanding({settingsHTML:gardenSettings()});
 modal(illustrated?`<div class="home-shell" data-illustrated-home data-exact-home>${scene()}${gardenDock(tab)}</div>`:
 `<div class="home-shell"${tab==='decks'?' data-catalog-shell':''}>${tab==='account'?'':`<header class="home-top">${profileChipHTML()}<div class="home-actions">${actions}</div></header>`}
 <div class="home-view home-${tab}">${homeViews[tab]()}</div>
 ${gardenDock(tab)}</div>`,'welcome home'+(illustrated?' illustrated-lobby exact-lobby':tab==='decks'?' deck-catalog-home':''));
 const homePaint=$('#modal-root .home-menu-paint');if(homePaint&&!homePaint.closest('[data-menu-painted]'))homePaint.decode().then(()=>{homePaint.closest('.home-command-menu')?.setAttribute('data-menu-painted','');}).catch(()=>{});
 const landingBitmap=$('#modal-root .secondary-approved-bitmap');if(landingBitmap&&!landingBitmap?.getAttribute('src')?.startsWith('arena-environments/'))paintLanding(landingBitmap,!preparingLanding);
 for(const im of $$('#modal-root .figurine image[href]')){
  const src=im.getAttribute('href'),onlyGeneral=!!im.closest('.foundry-landing')&&src==='lagoon/circuit.webp'&&menuPaintURL('garden/first-mechanarch.webp').startsWith('blob:'),instant=menuPaintURL(onlyGeneral?'garden/first-mechanarch.webp':src);if(instant!==src){im.setAttribute('href',instant);
   // Prefer full-size figures when ready; never wait on them to populate a gallery.
   if(!onlyGeneral)im.dataset.fullPaint=src;
  }
 }
 wirePaintedSecondary($('#modal-root'));
 const pref=$('#secondary-settings-trigger');if(pref)pref.onclick=()=>{const back=settingsReturn('#secondary-settings-trigger');returnHome=true;modal(`<header class="guide-head">${closeButton()}<h2>Game preferences</h2></header><div class="help-body">${prefsHTML()}</div>`,'match-sheet standard-sheet home-origin-sheet home-preferences-sheet guidebook option-sheet');bindPrefs();$$('.home-preferences-sheet .toggle-line').forEach(row=>{const input=row.querySelector('input');if(!input)return;const state=document.createElement('span');state.className='preference-state';state.setAttribute('aria-hidden','true');const sync=()=>state.textContent=input.checked?'ON':'OFF';sync();input.addEventListener('change',sync);row.append(state);});$('[data-close]').onclick=back;};

 if(!preparingLanding&&$('.sb-dc-name,.sb-porch')){fitDeckNames();fitHomePorch();document.fonts?.ready.then(()=>{fitDeckNames();fitHomePorch();});}
 const view=$('.home-view');if(view)view.scrollTop=0;setTimeout(()=>{if(document.activeElement?.matches('#profile,#sync-now,.ac-back')&&!welcome.kb)document.activeElement.blur();welcome.kb=false;},40); // no focus ring on arrival; Tab still starts at the top
 if($('#profile'))$('#profile').onclick=e=>{welcome.kb=e.detail===0;welcome('account');if(welcome.kb)$('#profile')?.focus({preventScroll:true});};
 if(homeOpener){const t=$(homeOpener);homeOpener=null;if(t&&(document.activeElement===document.body||!$('#modal-root').contains(document.activeElement)||document.activeElement?.id==='profile'))t.focus({preventScroll:tab==='decks'});}
 if($('#view-crew'))$('#view-crew').onclick=()=>navigateWelcome('decks');
 $$('[data-def-info]').forEach(el=>el.onclick=()=>defSheet(el.dataset.defInfo,homeTab));
 $$('[data-hero]').forEach(el=>el.onclick=()=>unitInfo(CH[el.dataset.hero],'battle'));
 $$('[data-lineup-info]').forEach(el=>el.onclick=()=>unitInfo(CH[el.dataset.lineupInfo],'decks'));
 if($('#new-deck-top'))$('#new-deck-top').onclick=()=>$('#new-deck')?.click();
 const clearDeckMessage=()=>{clearTimeout(toast.timer);$('#toast').classList.remove('show');};
 $$('[data-jump]').forEach(el=>el.onclick=e=>{
  e.preventDefault();
  clearDeckMessage();
  const target=$('#'+el.dataset.jump),panel=target.closest('.dc-legacy');
  panel.scrollTo({top:panel.scrollTop+target.getBoundingClientRect().top-panel.getBoundingClientRect().top,behavior:settings.motion&&!REDUCE_MQ.matches?'smooth':'auto'});
 });
 $$('[data-starter-filter]').forEach(el=>el.onclick=()=>{
  clearDeckMessage();
  starterFilter=el.dataset.starterFilter;
  $$('[data-starter-filter]').forEach(b=>{b.tabIndex=b===el?0:-1;b.setAttribute('aria-checked',String(b===el));});
  $$('.starters [data-deck-faction]').forEach(d=>d.hidden=starterFilter!=='all'&&d.dataset.deckFaction!==starterFilter);
 });
 if(homeReturn&&homeReturn.tab===tab){const r=homeReturn;homeReturn=null;const v=$('.home-view');if(v)v.scrollTop=r.scroll;const f=r.focus&&$(r.focus);if(f){f.focus({preventScroll:true});}}else homeReturn=null;
 const options=$('.art-settings,.secondary-settings');
 if(options){
  // The same painted gear and canopy appear in both pond scenes.
  options.insertAdjacentHTML('beforebegin','<i class="pond-leaves" aria-hidden="true"></i>');
  const shade=document.createElement('div');
  shade.className='menu-shade';
  shade.onclick=()=>{options.open=false;options.querySelector('summary').focus({preventScroll:true});};
  options.querySelector('summary').after(shade);
 }
 function settingsReturn(control){
  const scroll=options?.querySelector('.home-ill-menu-panel')?.scrollTop||0;
  return ()=>{
   welcome(tab);
   const menu=$('.art-settings,.secondary-settings');
   if(!menu)return;
   menu.open=true;
   const panel=menu.querySelector('.home-ill-menu-panel');
   if(panel)panel.scrollTop=scroll;
   menu.querySelector(control)?.focus({preventScroll:true});
  };
 }
 function refreshOptions(control){
  const panel=options?.querySelector('.home-ill-menu-panel'),open=options?.open,scroll=panel?.scrollTop;
  welcome(homeTab);
  if(!open)return;
  const menu=$('.art-settings,.secondary-settings');
  menu.open=true;
  menu.querySelector('.home-ill-menu-panel').scrollTop=scroll;
  menu.querySelector(control)?.focus({preventScroll:true});
 }
 if($('#home-difficulty'))$('#home-difficulty').onclick=()=>chooseDifficulty(settingsReturn('#home-difficulty'));
 $$('[data-home-tab]').forEach(el=>el.onclick=e=>navigateWelcome(el.dataset.homeTab,{keyboard:e.detail===0}));
 if($('#home-sound'))$('#home-sound').onclick=()=>{settings.sound=!settings.sound;applySettings();saveSettings();refreshOptions('#home-sound');};
 if($('#learn'))$('#learn').onclick=openHelpHub;
 $$('[data-objective]').forEach(el=>el.onclick=()=>{setupObjective=el.dataset.objective;refreshOptions('[data-objective='+setupObjective+']');});
 if($('#hide-install'))$('#hide-install').onclick=()=>{settings.installHint=false;saveSettings();$('.install-hint')?.remove();};
 if(tab==='battle'){
  const opts=$('.art-settings');
  if(opts){
   opts.addEventListener('keydown',e=>{if(e.key==='Escape'&&opts.open){e.stopPropagation();opts.open=false;opts.querySelector('summary').focus();}});
   $('.home-art-plane').addEventListener('pointerdown',e=>{if(opts.open&&!opts.contains(e.target))opts.open=false;});
  }
  if($('#resume'))$('#resume').onclick=resumeMatch;if($('#resume-online'))$('#resume-online').onclick=resumeAuthoritativeBattle;if($('#campaign-trail'))$('#campaign-trail').onclick=()=>campaignLink();
  if($('#home-account-entry'))$('#home-account-entry').onclick=()=>welcome('account');if($('#home-chests'))$('#home-chests').onclick=()=>showChests();if($('#home-ranked'))$('#home-ranked').onclick=openRanked;
  if(!standalonePractice&&$('.home-art-plane')){applyArenaHomeTheme($('.home-art-plane'),{getArenaView:()=>collectionUI?.getArenaView?.()??{available:false,reason:'Sign in for arena progression.',canPractice:true},onOpenArena:openArenas,deckName:()=>!account.signedIn||collectionReady()&&collectionDecks().length?shortDeckName(activeDeck()):'Choose a starter'});}else if($('#home-arenas'))$('#home-arenas').onclick=openArenas;
  $('#change-deck').onclick=()=>navigateWelcome('decks');
  wireLanternHome($('.home-shell'),{
   decks:()=>account.signedIn&&!collectionReady()?[]:collectionDecks().filter(d=>d.characters.length===deckSize()),
   active:activeDeck,choose:setActiveDeck,changed:()=>landingPages.clear(),help:openHelpHub,
   describe:d=>({name:shortDeckName(d),faction:E.factionOf(d),factionName:faction(E.factionOf(d)).name})
  });
  $('.arena-row')?.addEventListener('click',()=>{arenaFromHome=true;});
  $('#battle').onclick=()=>{if(startFromHarbor())return;if(canResumeGuestPractice()){resumeMatch();return;}if(account.signedIn&&collectionUI?.authoritative){openBattleChoices();return;}if(savedGame&&savedGame.state.phase!=='ended')confirmBattle();else quickBattle();};
  $('#play-friend').onclick=()=>onlineIntro();$('#quick-play').onclick=()=>{returnHome=true;setup(activeDeck().id);};$('#home-ai-opponents')?.addEventListener('click',()=>{const south=activeDeck();openBotOpponents({modal,robot,content,objective:setupObjective,onBack:()=>welcome('battle'),onLaunch:(p,opts)=>start(botMatchOptions(p,{south,...opts}))});});
  $('#customize').onclick=()=>{returnHome=true;builderFrom='home';crewBuilder();};
 }
 showRouteLocks($('#modal-root'))
 if(tab==='decks'){
  const news=$('.fc-new-lineup');
  if(news)news.onclick=e=>{
   const review=e.target.closest('[data-review-lineup]');
   if(!review&&!e.target.closest('[data-hide-lineup]'))return;
   const id=news.querySelector('[data-review-lineup]').dataset.reviewLineup;
   const target=$('[data-use-deck="'+id+'"]');
   try{localStorage.setItem(scopedKey('relay.seen.'+id),'1')}catch{}
   news.remove();
   if(review&&target){
    $('[data-starter-filter="all"]')?.click();
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'center',behavior:settings.motion&&!REDUCE_MQ.matches?'smooth':'auto'});
   }else $('#new-deck-top')?.focus({preventScroll:true});
  };
  const find=id=>[...allDecks(),...collectionDecks()].find(d=>d.id===id);$$('[data-open-campaign]').forEach(b=>b.onclick=()=>campaignLink());
  $$('[data-use-deck]').forEach(el=>el.onclick=()=>{if(!requireCollection())return;if(!collectionPolicy()?.canPlay(find(el.dataset.useDeck))){toast('This deck is not unlocked for collection play.');if(!savedDecks.some(d=>d.id===el.dataset.useDeck))campaignLink();return;}if(setActiveDeck(el.dataset.useDeck))welcome('decks');});
  $$('[data-turn-deck]').forEach(el=>el.onclick=()=>{
   if(!requireCollection()||!setActiveDeck(el.dataset.turnDeck))return;
   welcome('decks');$('[data-turn="'+el.dataset.turn+'"]')?.focus({preventScroll:true});
  });
  $$('[data-edit-deck]').forEach(el=>el.onclick=()=>{returnHome=true;builderFrom='home';crewBuilder(structuredClone(find(el.dataset.editDeck)));});
  $$('[data-copy-deck]').forEach(el=>el.onclick=()=>{const d=find(el.dataset.copyDeck);returnHome=true;builderFrom='home';crewBuilder({...structuredClone(d),id:null,name:(shortDeckName(d)+' copy').slice(0,32)});});
  if($('[data-undo-deck]'))$('[data-undo-deck]').onclick=undoDeckDeletion;
  $$('[data-delete-deck]').forEach(el=>el.onclick=()=>{
   clearDeckMessage();
   deleteArmed=el.dataset.deleteDeck;
   welcome('decks');
   $('.gd-confirm')?.scrollIntoView({block:'center'});
   $('[data-cancel-delete]')?.focus({preventScroll:true});
  });
  $$('[data-cancel-delete]').forEach(el=>el.onclick=()=>{deleteArmed=null;welcome('decks');});
  $$('[data-confirm-delete]').forEach(el=>el.onclick=()=>deleteDeck(find(el.dataset.confirmDelete)));
  $$('[data-sb-edit]').forEach(el=>el.onclick=()=>{const d=find(el.dataset.sbEdit);if(!d){if(el.dataset.sbEdit==='choose-starter')campaignLink();return;}returnHome=true;builderFrom='home';crewBuilder(savedDecks.some(v=>v.id===d.id)?structuredClone(d):{...structuredClone(d),id:null,name:(shortDeckName(d)+' copy').slice(0,32)});});
  if($('#new-deck'))$('#new-deck').onclick=()=>{returnHome=true;builderFrom='home';const f=faction(E.factionOf(activeDeck()));crewBuilder({id:null,name:'',faction:f.id,characters:[],commonCards:[]});};
  if($('#nudge-signin'))$('#nudge-signin').onclick=()=>welcome('account');
  bindDecksCatalog($('.relay-deck-catalog'),{onHome:()=>navigateWelcome('battle'),onCrew:realm=>navigateWelcome('factions',{realm})});if(!preparingLanding)upgradeMenuDetail('decks');
 }
 if(tab==='factions'&&openFaction&&!document.body.classList.contains('ferry-ui')){
  for(const src of ['garden/gallery-'+openFaction+'.webp','garden/scene-'+openFaction+'.webp'])sharper(src);
 }
 if(tab==='factions'){
  wireGallery(unit,restore);
  if(unit&&crewMount&&collectionUI&&$('[data-crew-progression]')){
    const resume=crewResume?.crewId===unit.id?crewResume:null;crewResume=null;
    const releaseGallery=screenRelease;
    const releaseCrew=crewMount($('[data-crew-progression]'),collectionUI,{crewId:unit.id,onChanged:id=>{const face=$('.gallery-stage .ferry-face');if(face?.querySelector('.ferry-card')?.dataset.id===id)face.outerHTML=galleryFigure(unit,240);},initialTab:resume?.initialTab,initialMilestone:resume?.initialMilestone,onBack:()=>navigateWelcome('factions',{realm:openFaction,restore}),onCard:(id,ctx)=>{crewResume=ctx;openProgressionCard(id,{onBack:()=>welcome('factions',unit,restore),onCrew:cid=>unitInfo(CH[cid],'factions')});}});
    screenRelease=()=>{releaseCrew?.();releaseGallery?.();};
  }
  $$('[data-open-faction]').forEach(el=>el.onclick=()=>navigateWelcome('factions',{realm:el.dataset.openFaction}));
  if(!$('.gallery'))$$('[data-unit-info]').forEach(el=>el.onclick=()=>unitInfo(CH[el.dataset.unitInfo]));
 }
 if(tab==='learn')$$('[data-learn]').forEach(el=>el.onclick=()=>{const k=el.dataset.learn;if(k==='tutorial'){tutorialIntro();return;}if(k==='factions'){navigateWelcome('factions');requestAnimationFrame(()=>{const plane=$('[data-approved-secondary="factions"]');if(!plane||plane.querySelector('.learn-origin-link'))return;const back=document.createElement('button');back.type='button';back.className='learn-origin-link';back.textContent='‹ Learn';back.setAttribute('aria-label','Back to Learn');back.onclick=()=>navigateWelcome('learn');plane.append(back);});return;}returnHome=true;if(k==='puzzles')lessonsMenu();else help(k==='rules'?'basics':k);});
 if(tab==='account')wireAccount();
}
function openProgressionCard(id,{onBack=()=>navigateWelcome('decks'),onCrew=cid=>unitInfo(CH[cid],'decks')}={}){
 const c=CA[id];if(!c||!collectionUI||!spellMount)return;
 landingPages.clear();modal('<div class="progression-spell-host"></div>','welcome home progression-spell-page');
 screenRelease=spellMount($('.progression-spell-host'),collectionUI,{id,onBack,onCrew,onNavigate:tab=>navigateWelcome(tab),faceHTML:()=>collectionFace(c,c.energy,collectionState(id)==='locked'),dockHTML:gardenDock('decks'),target:cardReach(c)?.long??'',onChanged:()=>{landingPages.clear();policyMemo=null;}});
}
// The classic manifest predates the family roster. Use the active card
// atlas for both opening an inspector and returning from its lore page.
const hasCrewDetail=c=>Field.enabled()?!!painting(c.id):!!regalDetailAsset(c.id)
function baseRegalCrew(c){return {id:c.id,title:c.name,rarity:rarityLabel('unit',c.id),rarityBadge:rarityBadge('unit',c.id),rule:esc(c.passive?.text||c.ability?.text||unitIdentity(c)),priceLabel:c.isGeneral?c.maxHealth+' / '+c.maxHealth+' HP':c.deploymentCost+' energy to deploy',cost:c.isGeneral?undefined:c.deploymentCost,owner:factionName(c.faction).replace(/^The /i,''),factsLabel:'Crew facts',detailStats:[['Move',c.moveSpeed],['Attack',c.basicAttack],['Range',c.jabRange],['Health',c.maxHealth]],extra:'<p>'+esc(c.isGeneral?'General':unitIdentity(c))+'</p>'};}
// Menu crew details keep the live screen they came from behind them, as spell
// cards do. With no menu to keep, a harbor backdrop covers the idle board.
function menuBehind(){
 const node=$('#modal-root > .overlay:has(> .modal.home)');if(!node)return null;
 if(!node.classList.contains('catalog-behind-inspector'))node.inspectionScroll=[...node.querySelectorAll('*')].filter(e=>e.scrollTop||e.scrollLeft).map(e=>[e,e.scrollTop,e.scrollLeft]);
 return node;
}
function restoreMenuScroll(node){for(const [e,y,x] of node.inspectionScroll||[]){e.scrollTop=y;e.scrollLeft=x;}}
function keepMenuBehind(node){
 if(!node){$('#modal-root > .overlay')?.classList.add('inspection-harbor');return;}
 node.classList.add('catalog-behind-inspector');node.inert=true;node.setAttribute('aria-hidden','true');$('#modal-root').append(node);restoreMenuScroll(node);
}
function returnToMenu(node,from,id){
 if(!node?.isConnected){navigateWelcome(from,{realm:openFaction});return;}
 modalResizeObserver?.disconnect();node.classList.remove('catalog-behind-inspector');node.inert=false;node.removeAttribute('aria-hidden');$('#modal-root').replaceChildren(node);restoreMenuScroll(node);
 returnHome=false;homeReturn=null;homeOpener=null;homeTab=from;syncBattleAccess(true);ticket++;
 const key=CSS.escape(id);[...node.querySelectorAll(`[data-hero="${key}"],[data-unit-info="${key}"],[data-lineup-info="${key}"]`)].find(e=>e.getClientRects().length)?.focus({preventScroll:true});
 upgradeMenuDetail(from);
}
function unitInfo(c,from='factions',full=false,origin=c?.id){
 if(!c)return;
 if(from!=='decks'&&!full&&collectionUI&&crewMount&&collectionUI.catalog.byId[c.id])return navigateWelcome('factions',{realm:c.faction,unit:c,focus:'.gallery-back'});
 const behind=menuBehind();
 const size=deckSize(),spellText=x=>size===4&&x.assaultText?x.assaultText:x.text;returnHome=true;homeTab=from;if($('.home-view')||!homeReturn)homeReturn={tab:from,scroll:$('.home-view')?.scrollTop||0,focus:'[data-hero="'+c.id+'"],[data-unit-info="'+c.id+'"],[data-lineup-info="'+c.id+'"]'};
 if(!full&&hasCrewDetail(c)){const a=baseRegalCrew(c),scenic=renderRegalDetail({...a,actions:'<button class="inspector-codex" data-roster-codex type="button">Abilities, stats &amp; lore</button>'});if(scenic){modal(scenic,'painted-inspector field-inspector');keepMenuBehind(behind);$('[data-close]').onclick=()=>returnToMenu(behind,from,origin);$('[data-roster-codex]').onclick=()=>unitInfo(c,from,true,origin);return;}}
 modal(`${rosterInspector(c)}${crewInfoSections(c,null,spellText)}<div class="modal-actions"><button id="back-factions" class="secondary">${full&&hasCrewDetail(c)?'Back to '+esc(c.name):'Back to '+(from==='battle'?'menu':from==='decks'?'your deck':'factions')}</button></div>`,'crew-inspection match-sheet page-sheet realm-inspector');keepMenuBehind(behind);const goBack=()=>full&&hasCrewDetail(c)?unitInfo(c,from,false,origin):returnToMenu(behind,from,origin);$('#back-factions').onclick=goBack;$('.log-back').setAttribute('aria-label',$('#back-factions').textContent);$('.log-back').onclick=goBack;$$('#modal-root [data-related-info]').forEach(el=>el.onclick=()=>unitInfo(CH[el.dataset.relatedInfo],from,false,origin));}
function quickBattle(){if(account.signedIn&&!standalonePractice){if(!requireCollection())return;if(collectionUI?.authoritative){if(setupObjective!=='assault'){toast('Earned progression uses General Assault. Core Heist is available in practice.');setupObjective='assault';}return startAuthoritativeBattle('solo',activeDeck().id);}}if(!requireCollection())return;const d=activeDeck();if(!fixedStatOnly()&&!canEarn(d)){toast('This mode needs an owned deck. Open Practice or Campaign.');return setup('',{practice:true});}const fid=E.factionOf(d),pool=(setupObjective==='assault'?C.assaultPresets:C.presets).filter(p=>E.factionOf(p)!==fid),rival=pool[Math.floor(Math.random()*pool.length)],map=C.maps[Math.floor(Math.random()*C.maps.length)];
 start({south:d,north:rival,mapId:map.id,objective:setupObjective,mode:'solo',difficulty:difficultyProfile(settings.difficulty).id,firstTeam:'S'});}
function resumeMatch(){
 if(!savedGame)return;
 if(savedGame?.initial?.cabinetOwner&&savedGame.initial.cabinetOwner!==collectionUI?.scope){toast('This match belongs to another collection.');return;}
 ({state,initial,log}=structuredClone(savedGame));
 if(lastUndo?.saved===savedGame)lastUndo.after=state;
 else lastUndo=null;
 restored=true;setupObjective=E.isAssault(state)?'assault':'heist';
 clearSelection();drawTiles();
 // A saved local turn may have been interrupted while the phone was changing hands.
 if(state.mode==='local'&&state.phase==='actions'){render();handover();return;}
 closeModal();if(state.phase==='ended')result();
}
function confirmBattle(){
 modal(`<div class="eyebrow">Saved on this device</div>
 <h2>Unfinished battle</h2>
 <p id="replace-match">Starting a new battle will replace your unfinished match.</p>
 <button id="resume-match" class="primary" type="button">Resume match</button>
 <button id="go-battle" type="button" aria-describedby="replace-match">Start new battle</button>
 <button id="keep-saved" type="button">Back to menu</button>`,'saved-match-sheet garden-confirm');
 $('#resume-match').onclick=resumeMatch;
 $('#go-battle').onclick=quickBattle;
 $('#keep-saved').onclick=()=>welcome('battle');
 $('.garden-confirm').onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();$('#keep-saved').click();}};
}
async function signOutAccount(){
 const finish=()=>location.replace(location.pathname+'?tab=account');
 const checking=()=>modal('<h2>Signed out on this device</h2><p role="status">Checking server sign-out…</p>','account-out');
 const warning='<h2>Signed out on this device</h2><p role="alert">Relay could not confirm sign-out on the server. Your previous session may still be active.</p>';
 const next='<button class="ac-cloth" data-cloth="sand" id="logout-continue">Continue</button>';
 let dismissed=false;
 function retry(){
  return new Promise(resolve=>{
   modal(warning+'<p>Reconnect and retry within one minute.</p><div class="modal-actions">'+next+'<button class="ac-cloth" data-cloth="red" id="logout-retry" aria-label="Retry sign-out">Retry</button></div>','account-out');
   const timer=setTimeout(()=>answer(false),60000);
   const leave=()=>answer(false);
   function answer(value){
    clearTimeout(timer);removeEventListener('pagehide',leave);
    if(value)checking();
    resolve(value);
   }
   addEventListener('pagehide',leave,{once:true});
   $('#logout-retry').onclick=()=>answer(true);
   $('#logout-continue').onclick=()=>{dismissed=true;answer(false);};
  });
 }
 const request=account.signOut({retry});
 checking();
 const {confirmed}=await request;
 if(confirmed||dismissed){finish();return;}
 modal(warning+'<div class="modal-actions">'+next+'</div>','account-out');
 $('#logout-continue').onclick=finish;
}
function historyScope(){
 if(!account.signedIn)return account.read()?null:'guest';
 return account.isCurrent()&&account.name?'acct:'+account.name.toLowerCase():null;
}
// Device-only wins per saved deck, counted from this version on. Each launch
// binds one match to one deck ID; the win and its settled mark share one write.
const DECK_WINS='relay.deck-wins.v1',DECK_WIN_MATCHES=60;
let pendingRoomDeck=null;
const deckWinID=id=>typeof id==='string'&&/^[-\w]{1,60}$/.test(id)&&id!=='__proto__';
function readDeckWins(scope){
 const text=localStorage.getItem(DECK_WINS+':'+scope);
 if(text===null)return {wins:{},matches:[]};
 const v=JSON.parse(text);
 if(!v?.wins||typeof v.wins!=='object'||Array.isArray(v.wins)||!Object.values(v.wins).every(n=>Number.isSafeInteger(n)&&n>0)||
  !Array.isArray(v.matches)||!v.matches.every(m=>typeof m?.id==='string'&&deckWinID(m.deck)&&typeof m.done==='boolean'))throw Error('Unreadable deck wins');
 return v;
}
const writeDeckWins=(scope,v)=>localStorage.setItem(DECK_WINS+':'+scope,JSON.stringify(v));
function deckWinCount(id){
 try{const scope=historyScope();return scope&&deckWinID(id)?Object.entries(readDeckWins(scope).wins).find(([k])=>k===id)?.[1]||0:0;}catch{return 0;}
}
const deckWinMatch=(board,first,room)=>room?'room:'+room.id+':'+room.you:'solo:'+X.soloRecordId(board,first);
function bindDeckWin(deckId,board,first,room=null){
 const scope=historyScope(),deck=savedDecks.find(d=>d.id===deckId),crew=board.players[room?room.you:'S']?.characterIds;
 if(!scope||!deck||!deckWinID(deckId)||board.mode==='lesson'||board.practiceSession||board.boardTest||board.campaignRun||board.arenaRun||
  !room&&(board.mode!=='solo'||board.daily)||room&&!['solo','ranked','ranked-ai'].includes(room.kind)||
  crew?.length!==deck.characters.length||!deck.characters.every(id=>crew.includes(id)))return;
 try{
  const v=readDeckWins(scope),id=deckWinMatch(board,first,room);
  if(v.matches.some(m=>m.id===id))return;
  v.matches=[{id,deck:deckId,done:false},...v.matches].slice(0,DECK_WIN_MATCHES);writeDeckWins(scope,v);
 }catch{/* Unavailable storage leaves this match uncounted. */}
}
function boundDeck(board,first){
 try{const scope=historyScope(),id=deckWinMatch(board,first);return scope?readDeckWins(scope).matches.find(m=>m.id===id)?.deck:undefined;}catch{}
}
// False means a write failed and the finished board may try again.
function settleDeckWin(scope,board,first,room){
 if(board.phase!=='ended'||tutorial||scene||starterTrial||board.mode==='lesson'||!room&&!first||room&&room.phase!=='ended')return true;
 try{
  const v=readDeckWins(scope),id=deckWinMatch(board,first,room),match=v.matches.find(m=>m.id===id);
  if(!match||match.done)return true;
  match.done=true;
  if(board.winner===(room?room.you:'S'))v.wins[match.deck]=(Object.hasOwn(v.wins,match.deck)?v.wins[match.deck]:0)+1;
  writeDeckWins(scope,v);return true;
 }catch{return false;}
}
const archivedBoards=new WeakSet();
function archiveMatch(board,first,room=null){
 if(replay||board.practiceSession||first?.practiceSession||archivedBoards.has(board))return;
 const scope=historyScope();
 if(!scope||!room&&practiceKey!==scopedKey(SAVE))return;
 archivedBoards.add(board);
 if(!settleDeckWin(scope,board,first,room))archivedBoards.delete(board);
 void rememberMatch(scope,board,first,room).catch(()=>archivedBoards.delete(board));
}
function wireAccount(){
 const historyButton=$('#match-history');
 if(historyButton)historyButton.onclick=()=>{
  const scope=historyScope(),same=()=>scope===historyScope()&&!onlineEnabled&&!canonicalActive&&!replay&&!tutorial&&!starterTrial&&!campaignRun;
  if(!scope||!same())return toast('Account changed. Reload to open history.');
  const home=()=>welcome('battle');
  const historyModal=(...args)=>{
   modal(...args);
   const changed=()=>{if(scope!==historyScope())home();};
   window.addEventListener('storage',changed);
   screenRelease=()=>window.removeEventListener('storage',changed);
  };
  void openMatchHistory({scope,current:()=>historyButton.isConnected&&same(),modal:historyModal,closeButton,home,
   watch:(file,back)=>{if(!same())return home();watchHistory(file,()=>same()?back():home());}});
 };
 const page=$('.home-account'),scroll=page?.querySelector('.account-page-scroll'),vv=window.visualViewport;
 if(page&&scroll){
  let raf=0;
  const revealFocus=()=>{const active=document.activeElement;if(!active||!scroll.contains(active)||!active.matches('input,textarea,select'))return;
   const a=active.getBoundingClientRect(),r=scroll.getBoundingClientRect();
   // From the last field, keep the main button in view too when both fit.
   const end=active.id==='acct-pass'?$('#account-submit').getBoundingClientRect().bottom:0,bottom=end-a.top<r.height-20?Math.max(a.bottom,end):a.bottom;
   if(bottom>r.bottom-8)scroll.scrollTop+=bottom-r.bottom+12;
   else if(a.top<r.top+8)scroll.scrollTop-=r.top+8-a.top;
  };
  const sync=()=>{if(!page.isConnected)return;
   const keyed=!!vv&&vv.height<innerHeight-90&&page.contains(document.activeElement)&&document.activeElement.matches('input,textarea,select');
   if(keyed){page.dataset.softKeyboard='1';page.closest('.modal')?.style.setProperty('--account-visible-height',visibleFormHeight(page,vv));}
   else{delete page.dataset.softKeyboard;page.closest('.modal')?.style.removeProperty('--account-visible-height');}
  };
  const changed=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{sync();revealFocus();});};
  page.addEventListener('focusin',changed);page.addEventListener('focusout',changed);vv?.addEventListener('resize',changed);window.addEventListener('resize',changed);
  fitAccountName(page);document.fonts?.ready.then(()=>fitAccountName(page));
  const ro=new ResizeObserver(()=>{sync();fitAccountName(page);});ro.observe(scroll);
  const prev=screenRelease;screenRelease=()=>{cancelAnimationFrame(raf);ro.disconnect();vv?.removeEventListener('resize',changed);window.removeEventListener('resize',changed);prev?.();};requestAnimationFrame(sync);
 }
 if($('#acct-google'))void import('./google-account.js').then(({wireGoogleAccount})=>wireGoogleAccount($('#acct-google'),{entry:new URLSearchParams(location.search).get('play')==='ranked'?'ranked':new URLSearchParams(location.search).get('entry')==='campaign'?'campaign':'default',onError:m=>{const e=$('#account-error');if(e){e.textContent=m;e.hidden=false;}}})).catch(()=>{const b=$('#acct-google');if(b){b.disabled=true;b.title=b.textContent='Google sign-in unavailable';}});
 if($('[data-keep-local]'))$('[data-keep-local]').onclick=()=>{welcome('decks');$('[data-catalog-tab="my"]')?.click();};
 if($('[data-start-new]'))$('[data-start-new]').onclick=()=>{accountMode='create';welcome('account');$('#acct-user')?.focus();};
 $$('[data-account-mode]').forEach(el=>el.onclick=()=>{accountMode=el.dataset.accountMode;welcome('account');});
 if($('#pw-toggle'))$('#pw-toggle').onclick=()=>{const i=$('#acct-pass'),on=i.type==='password';i.type=on?'text':'password';const b=$('#pw-toggle');b.textContent=on?'Hide':'Show';b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'Hide password':'Show password');i.focus();};
 if(accountMode==='create'&&$('#acct-user')&&!$('#acct-user').value)$('#acct-user').value=guestName()
 if($('#account-form'))$('#account-form').onsubmit=async e=>{e.preventDefault();const err=$('#account-error'),btn=$('#account-submit'),username=$('#acct-user').value.trim(),password=$('#acct-pass').value,create=accountMode==='create',recover=accountMode==='recover';
  const show=m=>{err.textContent=m;err.hidden=false;err.scrollIntoView({block:'nearest'});};err.hidden=true;
  const field=(id,m)=>{for(const k of ['acct-user','acct-pass']){const i=$('#'+k),f=$('#'+k+'-err');i.removeAttribute('aria-invalid');f.hidden=true;}if(!id)return false;const i=$('#'+id),f=$('#'+id+'-err');i.setAttribute('aria-invalid','true');f.textContent=m;f.hidden=false;i.focus({preventScroll:true});f.scrollIntoView({block:'nearest'});return true;};field();
  if(!validUsername(username))return field('acct-user','Usernames are 3–20 letters, numbers, - or _.');
  if((create||recover)&&password.length<8)return field('acct-pass','Passwords need at least 8 characters.');if(!password)return field('acct-pass','Enter your password.');
  btn.disabled=true;btn.textContent=recover?'Recovering…':create?'Creating…':'Signing in…';
  try{const local={decks:[],activeDeck:{}},p=recover?await account.recoverPassword({username,recoveryKey:$('#acct-recovery')?.value,password}):create?await account.signUp({username,password},local):await account.signIn({username,password},local);School.attach(account,create);if(create&&enrolled)enrollRoute();location.assign(location.pathname+'?onboarding=1'+(new URLSearchParams(location.search).get('play')==='ranked'?'&play=ranked':new URLSearchParams(location.search).get('entry')==='campaign'?'&entry=campaign':''));}
  catch(x){btn.disabled=false;btn.textContent=accountLabel(accountMode);show(x.message);}};
 if($('#recovery-generate'))$('#recovery-generate').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button'),status=$('#recovery-status'),reveal=$('#recovery-reveal'),out=$('#recovery-key');b.disabled=true;status.hidden=true;out.textContent='';reveal.hidden=true;try{const key=await account.generateRecovery($('#recovery-current').value);if(!f.isConnected)return;out.textContent=key;reveal.hidden=false;reveal.scrollIntoView({block:'nearest'});}catch(x){if(f.isConnected){status.textContent=x.message;status.hidden=false;}}finally{if(f.isConnected){$('#recovery-current').value='';b.disabled=false;}}};
 if($('#recovery-hide'))$('#recovery-hide').onclick=()=>{$('#recovery-key').textContent='';$('#recovery-reveal').hidden=true;welcome('account');};
 if($('#sync-now'))$('#sync-now').onclick=syncAccount;
 if($('#sign-out'))$('#sign-out').onclick=signOutAccount;
}
// A temporary board has no save slot. Restore the underlying board and its
// undo/hand state on exit, even when the player opened setup from a pause.
let practiceBack=null;
function beginPracticeSession(board,back){
 const prior={state,initial,log,scene,replay,restored,lastUndo,returnHome,cycleMode,recap,botFresh,botRush,saveStatus:$('#save-status').textContent};
 practiceBack=()=>{
  ticket++;clearTimeout(botTimer);busy=false;hideRecap();hideCaption();practiceBack=null;
  ({state,initial,log,scene,replay,restored,lastUndo,returnHome,cycleMode,recap,botFresh,botRush}=prior);
  Combat.reset();$('#save-status').textContent=prior.saveStatus;
  clearSelection();drawTiles();back();
 };
 initial=structuredClone(board);
 restartPracticeSession();
}
function restartPracticeSession(){
 ticket++;clearTimeout(botTimer);busy=false;botRush=false;botFresh=true;recap=null;hideRecap();hideCaption();
 Combat.reset();state=structuredClone(initial);log=[];restored=false;scene=null;replay=null;lastUndo=null;cycleMode=false;
 const puzzle=state.practiceSession.kind==='daily-tactic';
 clearSelection();armingEntry=true;
 try{
  drawTiles();closeModal();
  $('#save-status').textContent=puzzle?'DAILY PUZZLE':'PRACTICE ONLY';
  if(puzzle)banner(state.practiceSession.goal);
  else presentEntry(()=>{scheduleBot();banner(state.firstTeam==='S'?'YOUR TURN':'RIVAL TURN');});
 }finally{armingEntry=false;}
}
function practiceMenu(){
 if(state.practiceSession.kind==='daily-tactic'){
  tacticMenu({modal,state,resume:closeModal,retry:restartPracticeSession,back:practiceBack});
  return;
 }
 if(state.phase==='ended'){
  const outcome=outcomeFor('S');
  modal(resultPicture('S')+'<div class="eyebrow">Custom rival</div><h2 class="reward-title">'+outcomeTitle(outcome)+'</h2>'+
   '<p class="result-reason">'+esc(outcomeReason('S'))+'</p><div class="rs-side">'+healthHTML('S')+
   '<p class="result-note">Practice only. No records or rewards.</p><div class="modal-actions"><button id="practice-retry" class="primary">Play again</button><button id="practice-back" class="secondary">Edit rival</button></div></div>',resultSheet(outcome));
  $('#practice-retry').onclick=restartPracticeSession;
 }else{
  showRopePause({kind:'Custom rival',status:'Practice only · Unsaved',resumeId:'resume-rival',menuId:'practice-back',menuLabel:'Edit rival',progressSaved:false,concedeId:'concede'});
  $('#resume-rival').onclick=closeModal;
  $('#concede').onclick=()=>confirmConcede(()=>commit({type:'concede',team:'S'},true));
 }
 $('#practice-back').onclick=practiceBack;
}
// ---- Custom match: a full-screen matchup page (your deck VS rival deck + chunky choices) ----------
// The native <select>s stay as the source of truth (tests, keyboard, iOS wheel pickers); the deck
// cards overlay their select invisibly, and the segmented buttons drive visually hidden selects.
function setup(selected='',keep={}){
 const earned=collectionDecks().filter(canEarn),practice=!!keep.practice||!earned.length||setupObjective!=='assault';
 const presets=allDecks().concat(collectionDecks().filter(d=>!allDecks().some(x=>x.id===d.id))),A=setupObjective==='assault';if(!selected||!presets.some(p=>p.id===selected))selected=activeDeck().id;
 const mine=presets.filter(p=>savedDecks.some(d=>d.id===p.id)||p.id==='custom'),starters=presets.filter(p=>!mine.includes(p)),rivalDefault=A?'assault_bloom_colony':'bloom_colony';
 const opts=(sel,allowed=presets)=>{const mine=allowed.filter(p=>savedDecks.some(d=>d.id===p.id)||p.id==='custom'),starters=allowed.filter(p=>!mine.includes(p));return `${mine.length?`<optgroup label="Your decks">${mine.map(p=>`<option value="${esc(p.id)}" ${p.id===sel?'selected':''}>${esc(shortDeckName(p))}</option>`).join('')}</optgroup>`:''}<optgroup label="Starter decks">${starters.map(p=>`<option value="${esc(p.id)}" ${p.id===sel?'selected':''}>${esc(shortDeckName(p))}</option>`).join('')}</optgroup>`;};
 // The keyboard handler uses data attributes to restore focus. Distinguish
 // the "local" choice in Play rules from the one in Opponent.
 const seg=(select,items,cls='')=>`<div class="seg ${cls}" role="radiogroup" data-seg="${select}">${items.map(([v,label,sub])=>`<button type="button" role="radio" data-choice-group="${select}" data-val="${v}">${label}${sub?`<small>${sub}</small>`:''}</button>`).join('')}</div>`;
 const diff=difficultyProfile(settings.difficulty).id,entry=keep.entry||(keep.quick?'practice':'custom'),onlyPractice=!earned.length;
 modal(`<div class="setup-shell"><header class="setup-top"><div class="setup-scene" aria-hidden="true"></div><button class="icon-btn back-btn" data-close aria-label="Back">‹</button><div class="setup-title"><small>${entry==='practice'?'PRACTICE':'CUSTOM MATCH'}</small><h2 data-user-text>Set up a battle</h2></div><button id="setup-friend" class="slot-edit" aria-label="Friend room: play with a friend">Friend room</button></header>
 <div class="setup-view"><div class="setup-row setup-rules-choice${onlyPractice?' only-practice':''}"><span class="setup-label">PLAY RULES</span><select id="collection-mode" class="sr-select" aria-label="Play rules"><option value="owned" ${practice?'':'selected'} ${A&&earned.length?'':'disabled'}>Collection battle · server-chosen rival</option><option value="practice" ${practice?'selected':''}>Fixed-stat practice · no collection rewards</option><option value="local" ${earned.length?'':'disabled'}>Pass &amp; play · fixed stats, no rewards</option></select>${seg('collection-mode',[['owned','Collection'],['practice','Practice'],['local','Local decks']],'rules-choice')}</div><p class="setup-hint" id="collection-mode-note" aria-live="polite"></p>
  <select id="objective-select" class="sr-select" aria-label="Game mode"><option value="assault" ${A?'selected':''}>General Assault · 4 + general</option><option value="heist" ${A?'':'selected'}>Core Heist · 3 same-faction crew · Practice only</option></select>
  ${seg('objective-select',[['assault','General Assault','Defeat the general'],['heist','Core Heist',A?'Bank two cores':'Practice · No rewards']],'big')}
  <section class="matchup">
   <div class="deck-slot you" id="you-slot"><div class="slot-face" data-user-text></div><select id="squad-select" class="slot-select" aria-label="Your deck">${opts(selected,practice?presets:earned)}</select></div>
   <div class="vs-row"><button id="edit-crew" class="slot-edit">${inkIcon('build',16)}<span>Edit deck</span></button><span class="vs-badge" aria-hidden="true">VS</span><button id="swap-decks" class="slot-edit"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M6 16V4M3 7l3-3 3 3M14 4v12M11 13l3 3 3-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Swap</span></button></div>
   <div class="deck-slot rival" id="rival-slot"><div class="slot-face" data-user-text></div><select id="rival-select" class="slot-select" aria-label="Rival deck">${opts(rivalDefault)}</select></div>
  </section>
  <div id="practice-tools" class="seg"><button id="daily-tactic" type="button">Daily puzzle</button><button id="custom-rival" type="button">Custom rival</button></div>
  <div class="setup-options"><details class="setup-fold" ${keep.quick?'':'open'}><summary><span>Match options</span><small>Opponent, first turn, difficulty and arena</small></summary>
  <section class="setup-card">
   <div class="setup-row"><span class="setup-label">OPPONENT</span><select id="mode-select" class="sr-select" aria-label="Play mode"><option value="solo">Solo vs bot</option><option value="local">Pass & play</option></select>${seg('mode-select',[['solo','Bot'],['local','Pass &amp; play']])}</div>
   <div class="setup-row"><span class="setup-label">FIRST TURN</span><select id="first-select" class="sr-select" aria-label="First turn"><option value="S">South / You</option><option value="N">North / Rival</option></select>${seg('first-select',[['S','You'],['N','Rival']])}</div>
   <div class="setup-row" id="bot-row"><span class="setup-label">BOT LEVEL</span><select id="difficulty-select" class="sr-select" aria-label="Bot difficulty">${DIFFICULTIES.map(d=>`<option value="${d.id}" ${d.id===diff?'selected':''}>${d.name}</option>`).join('')}</select>${seg('difficulty-select',DIFFICULTIES.map(d=>[d.id,d.name.replace('Very Easy','Very easy')]),'levels')}<p id="difficulty-description" class="setup-hint"></p></div>
   <div class="setup-row"><span class="setup-label">ARENA</span><select id="map-select" class="sr-select" aria-label="Arena">${C.maps.map(m=>`<option value="${m.id}">${m.name}</option>`).join('')}</select>${seg('map-select',C.maps.map(m=>[m.id,m.name]))}</div>
  </section>
  <div class="setup-links"><button id="setup-campaign" type="button" class="secondary"><b>Campaign</b><small>Unlock faction decks</small></button>${botRosterEntryHTML()}</div>
  <p class="setup-rules">${A?'4 crew + general':'3 crew'} · 14 cards · Each crew member can return once</p></details>
  </div>
 </div>
 <div class="setup-foot"><button class="battle-btn" id="start-match"><span>Start match</span><small id="start-sub"></small></button></div></div>`,'match-setup');
 wireClose();
 // Practice opens on decks, mode and Start. Players who opened Custom
 // explicitly get all the controls immediately. Only a tap moves the page.
 const fold=$('.setup-fold');let tapped=false;
 fold.querySelector('summary').onclick=()=>{tapped=true;};
 fold.ontoggle=()=>{if(tapped&&fold.open)fold.scrollIntoView({block:'nearest',behavior:'instant'});};
 // Both Snowcap and Hail have explicit, stable IDs. Never rewrite a saved deck.
 const deckOf=id=>presets.find(p=>p.id===id);
 const slot=(d,team)=>{const fid=E.factionOf(d),f=faction(fid),g=C.generals.find(x=>x.faction===fid);
  return `<span class="slot-label">${team==='S'?'YOU':'RIVAL'} · ${f.name.toUpperCase()}</span><span class="slot-crew">${d.characters.map((id,i)=>`<span class="slot-unit" style="--i:${i}">${Field.crewPortrait(id)}<i class="slot-cost" aria-hidden="true"><i class="gold-bolt"></i>${CH[id].deploymentCost}</i></span>`).join('')}${A?`<span class="slot-general">${Field.crewPortrait(g.id)}</span>`:''}</span><span class="slot-name"><b data-user-text>${esc(shortDeckName(d))}</b><small>${f.mechanic||f.species}</small></span><span class="slot-change" aria-hidden="true">Change ▾</span>`;};
 const syncSeg=()=>$$('[data-seg]').forEach(g=>{const sel=$('#'+g.dataset.seg);sel.tabIndex=-1;sel.setAttribute('aria-hidden','true');if(!g.hasAttribute('aria-label')){const lab=(sel.labels?.[0]?.childNodes[0]?.textContent||sel.getAttribute('aria-label')||'').trim();if(lab)g.setAttribute('aria-label',lab.charAt(0)+lab.slice(1).toLowerCase());}g.classList.toggle('off',sel.disabled);const bs=[...g.querySelectorAll('button')],any=bs.some(b=>b.dataset.val===sel.value);bs.forEach((b,i)=>{const on=b.dataset.val===sel.value;b.setAttribute('aria-checked',String(on));b.disabled=sel.disabled||!![...sel.options].find(o=>o.value===b.dataset.val)?.disabled;b.tabIndex=!b.disabled&&(on||(!any&&i===0))?0:-1;});});
 const refresh=()=>{
  const rule=$('#collection-mode').value,assigned=rule==='owned',owned=rule!=='practice',ours=owned?earned:presets,theirs=rule==='local'?earned:presets;
  const update=(id,ds)=>{const q=$('#'+id),old=q.value;if(q.dataset.decks!==ds.map(d=>d.id).join(',')){q.innerHTML=opts(old,ds);q.dataset.decks=ds.map(d=>d.id).join(',');if(ds.some(d=>d.id===old))q.value=old;}};
  update('squad-select',ours);update('rival-select',theirs);
  if(rule==='local')$('#mode-select').value='local';else if(rule==='owned')$('#mode-select').value='solo';
  $('#mode-select').disabled=rule!=='practice';
  $('#swap-decks').disabled=assigned||!ours.some(d=>d.id===$('#rival-select').value);
  for(const id of ['map-select','first-select','rival-select'])$('#'+id).disabled=assigned;
  $('.setup-view .setup-card').hidden=assigned;
  fold.hidden=assigned;
  $('#practice-tools').hidden=rule!=='practice';
  $('#setup-ai-opponents').hidden=assigned;
  $('#collection-mode-note').textContent=assigned
   ?'Earn rewards against a rival chosen by Relay.'
   :rule==='local'?'Pass & play with unlocked decks at fixed levels. No rewards.'
   :!A?'Core Heist uses 3 crew from one faction. Fixed levels, no rewards.'
   :!earned.length?'Fixed levels, no rewards. Unlock decks in Campaign.'
   :'Choose a rival and arena. Fixed levels, no rewards.';
  for(const [id,team] of [['squad-select','S'],['rival-select','N']]){
   const d=deckOf($('#'+id).value),box=$('#'+id).closest('.deck-slot');
   const assignedRival=assigned&&team==='N';
   box.className='deck-slot '+(team==='S'?'you ':'rival ')+(assignedRival?'assigned':E.factionOf(d));
   box.querySelector('.slot-face').innerHTML=assignedRival
    ?'<span class="slot-label">RIVAL</span><span class="slot-name"><b>Assigned at match start</b><small>Normal bot · Random arena</small></span>'
    :slot(d,team);
  }
  const solo=$('#mode-select').value==='solo',dsel=$('#difficulty-select');dsel.disabled=assigned||!solo;$('#difficulty-description').textContent=difficultyProfile(dsel.value).description;$('#difficulty-description').hidden=!solo;$('#bot-row').classList.toggle('off',!solo);
  $('#start-sub').textContent=assigned?'Collection battle · Normal bot':`${solo?difficultyProfile(dsel.value).name+' bot':'Pass & play'} · ${C.maps.find(m=>m.id===$('#map-select').value).name} · ${$('#first-select').value==='S'?'you start':'rival starts'}`;
  // Use the chosen board's painting without sharing SVG IDs with the live field.
  const scene=$('.setup-scene'),place=assigned?'atrium':$('#map-select').value;
  if(scene.dataset.map!==place){
   scene.dataset.map=place;
   scene.innerHTML=Field.fieldVignette(place).replaceAll('trail-','setup-');
  }
  syncSeg();};
 if(keep.rival&&$('#rival-select')&&[...$('#rival-select').options].some(o=>o.value===keep.rival))$('#rival-select').value=keep.rival;if(keep.difficulty&&$('#difficulty-select'))$('#difficulty-select').value=keep.difficulty;
 $$('[data-seg] button').forEach(b=>b.onclick=()=>{const sel=$('#'+b.closest('[data-seg]').dataset.seg);if(sel.disabled||b.disabled||sel.value===b.dataset.val)return;sel.value=b.dataset.val;sel.dispatchEvent(new Event('change',{bubbles:true}));});
 // Keep the play rules separate from the opponent. Practice can also use pass & play.
 const setupChoices=()=>({entry,quick:!fold.open,practice:$('#collection-mode').value==='practice',
  collectionMode:$('#collection-mode').value,mode:$('#mode-select').value,map:$('#map-select').value,first:$('#first-select').value,
  rival:$('#rival-select').value,difficulty:$('#difficulty-select').value,squad:$('#squad-select').value});
 $('#objective-select').onchange=()=>{setupObjective=$('#objective-select').value;setup('',{...setupChoices(),rival:null});};
 $('#collection-mode').onchange=refresh;$('#difficulty-select').onchange=()=>{settings.difficulty=$('#difficulty-select').value;saveSettings();refresh();};
 for(const id of ['squad-select','rival-select','mode-select','map-select','first-select'])$('#'+id).onchange=refresh;
 $('#swap-decks').onclick=()=>{const a=$('#squad-select').value;$('#squad-select').value=$('#rival-select').value;$('#rival-select').value=a;refresh();};
 for(const [id,v] of [['mode-select',keep.mode],['map-select',keep.map],['first-select',keep.first]])if(v)$('#'+id).value=v;
 const rules=$('#collection-mode');
 if(keep.collectionMode&&[...rules.options].some(o=>o.value===keep.collectionMode&&!o.disabled))rules.value=keep.collectionMode;
 refresh();
 const practiceOptions=()=>{
  const saved=setupChoices();
  return {modal,back:()=>setup(saved.squad,saved),launch:beginPracticeSession,objective:setupObjective,
   south:deckOf(saved.squad),north:deckOf(saved.rival),mapId:saved.map,firstTeam:saved.first,difficulty:saved.difficulty};
 };
 $('#daily-tactic').onclick=()=>openDaily(practiceOptions());
 $('#custom-rival').onclick=()=>openRivalEditor(practiceOptions());
 $('#setup-ai-opponents').onclick=()=>{const saved=setupChoices(),south=deckOf(saved.squad);openBotOpponents({modal,robot,content,objective:setupObjective,mapId:saved.map,firstTeam:saved.first,onBack:()=>setup(south.id,saved),onLaunch:(p,opts)=>start(botMatchOptions(p,{south,...opts}))});};
 $('#start-match').onclick=()=>start({practiceOnly:$('#collection-mode').value==='practice',localCollection:$('#collection-mode').value==='local',south:deckOf($('#squad-select').value),north:deckOf($('#rival-select').value),mapId:$('#map-select').value,objective:setupObjective,mode:$('#mode-select').value,difficulty:$('#difficulty-select').value,firstTeam:$('#first-select').value});
 $('#setup-campaign').onclick=()=>campaignLink();$('#setup-friend').onclick=()=>onlineIntro();$('#edit-crew').onclick=()=>{setupKeep=setupChoices();builderFrom='setup';crewBuilder(structuredClone(deckOf($('#squad-select').value)));};
}
// ---- Deck workshop: Clash Royale-style — your deck on top, the collection as a card grid below -----
// Personal spells (gold) arrive with their crew member; shared cards (teal) are your picks, ≤2 copies.
// Hooks kept for tests/keyboard: [data-faction] [data-robot] [data-peek] [data-plus] [data-minus]
// [data-slot] [data-tab] #deck-name #save-crew .builder-footer .deck-warning #back-setup.
const cardKind=c=>c.kind==='signature'?'personal':c.effect.handler==='build'?'building':'spell';
// Card art: the card's own illustration (card-art.js) with a small owner portrait on personal cards;
// cards not yet illustrated fall back to the building, the owner portrait, or the effect icon.
const ownerBadge=(d,team)=>d.kind==='signature'&&CH[d.actor]?`<span class="card-owner-badge" aria-hidden="true">${robot(d.actor,team,40)}</span>`:'';
// Give neutral actions a full scene and personal cards their own actor.
function lagoonArt(d,team,size){
 const common=['cmd_dash','cmd_strike','cmd_shove','cmd_swap','cmd_guard','cmd_mark','cmd_bolt','cmd_repair','cmd_cleanse','cmd_jam'];
 const fac={robots:10,frost:11,aliens:12,squirrels:13};
 let i=common.indexOf(d.id);
 if(i<0 && d.kind==='signature' && CH[d.actor])return robot(d.actor,team,size);
 if(i<0)i=d.effect.handler==='build'?15:fac[d.faction];
 if(i==null)return '';
 const emblem=common.includes(d.id)?'':`<span class="spell-emblem">${hasCardArt(d.id)?cardIllustration(d.id,32):buildingArt(d.effect.buildingId,team,32)}</span>`;
 return `<svg class="card-illo scene-art" preserveAspectRatio="none" viewBox="${i%4*100+1} ${Math.floor(i/4)*150+1} 98 148" width="${size}" height="${size}" style="overflow:hidden" aria-hidden="true"><image width="400" height="600" href="lagoon/cards.webp"/></svg>`+emblem;
}
function cardArt(d,team='S',size=48){return `<span class="roc-art ferry-mini" style="--mini-height:${size}px">${orderCard(d,d.energy,undefined,levelInCollection(d.id))}</span>`;}
const artKind=d=>hasCardArt(d.id)?'illo':d.effect.handler==='build'?'building':d.kind==='signature'?'personal':'spell';
function workshopArt(c,size){return cardArt(c,'S',size);}
function crewBuilder(draft=structuredClone(activeDeck()),tab='faction',drafts=new Map()){
 if(!requireCollection())return;
 const size=setupObjective==='assault'?4:3;
 const {C,CH,CA}=size===3&&E.withLegacy?E.withLegacy(()=>({C:E.C,CH:E.CH,CA:E.CA})):E;
 const family=C.familyVersion===1,objective=size===3?'heist':'assault';
 const ownedCard=id=>Family.canPick(collectionPolicy(),id,size===3&&CH[id]);
 if(draft.characters.some(id=>!CH[id]||family&&!CH[id].active)||draft.commonCards.some(id=>CA[id]?.kind!=='common')){toast('This preserved deck contains unavailable cards. Choose a different deck to edit.');return;}
 if(!ownedFaction(Family.deckFaction(draft,CH,'robots'))){toast('Unlock this faction in Campaign to build a collection deck.');return;}
 if(draft.characters.some(id=>!ownedCard(id))||draft.commonCards.some(id=>!ownedCard(id))){toast('This preserved deck can be played in Practice. Unlock its cards before editing a collection deck.');return;}
 const fid=Family.deckFaction(draft,CH,'robots'),f=faction(fid),gen=C.generals.find(g=>g.faction===fid),signatures=draft.characters.flatMap(id=>CH[id].signatureCardIds),slots=family?10:14-signatures.length,remaining=slots-draft.commonCards.length;draft.faction=fid;
 if(!$('.wb-shell')&&!drafts.size&&!$('.realm-inspector')){
  wbFolded=true;wbSource='faction';wbSwapIn=null;
  if(draft.id&&[...C.presets,...C.assaultPresets].some(p=>p.id===draft.id&&p.name===draft.name))draft.name=shortDeckName(draft);
 }
 const scroll=$('.wb-shell')?.dataset.realm===fid?$('.wb-view').scrollTop:0,spellText=c=>size===4&&c.assaultText?c.assaultText:c.text;
 const all=[...signatures,...draft.commonCards],avg=all.length?(all.reduce((n,id)=>n+CA[id].energy,0)/all.length).toFixed(1):'–';
 const shared=C.cards.filter(c=>c.kind==='common'&&(family||!c.fort)&&(Family.isNeutral(c)||c.faction===fid)&&ownedCard(c.id));
 const libraries={faction:shared.filter(c=>c.faction===fid),neutral:shared.filter(Family.isNeutral)};
 const library=libraries[tab].sort((a,b)=>a.energy-b.energy||a.name.localeCompare(b.name));
   const mini=(c,extra='')=>collectionFace(c,c.energy)+extra;
 const count=id=>draft.commonCards.filter(x=>x===id).length;
 const folded=wbFolded&&remaining>=0;
 const problems=Family.deckProblems(draft,{units:CH,cards:CA,size,slots,faction:fid,owned:ownedCard});
 if(!problems.length){
  try{E.validateDeck(draft,{size});}catch(error){problems.push(error.message);}
  if(!problems.length&&!collectionPolicy()?.canPlay(draft,{objective}))problems.push('Unlock the required cards and general');
 }
 const available=C.characters.filter(c=>!family||c.active&&!c.legacy),factionCrew=available.filter(c=>c.faction===fid&&ownedCard(c.id)),neutralCrew=available.filter(c=>Family.isNeutral(c)&&ownedCard(c.id)),neutrals=Family.neutralCount(draft.characters,CH);
 const source=neutralCrew.length?wbSource:'faction';
 if(wbSwapIn&&(!CH[wbSwapIn]||draft.characters.includes(wbSwapIn)||!ownedCard(wbSwapIn)||(!Family.isNeutral(CH[wbSwapIn])&&CH[wbSwapIn].faction!==fid)))wbSwapIn=null;
 let swap=wbSwapIn?Family.pickPlan(draft.characters,wbSwapIn,CH,size):null;if(swap?.type!=='swap'){swap=null;wbSwapIn=null;}
 if(swap)problems.unshift('Finish or cancel the swap');
 const status=problems.length?problems[0]+(problems.length>1?' · +'+(problems.length-1)+' more':''):'Ready for battle';
 const unitCard=c=>{const picked=draft.characters.includes(c.id),plan=picked?null:Family.pickPlan(draft.characters,c.id,CH,size),note=picked?'In deck':c.id===wbSwapIn?'Choosing':plan.type==='swap'?'Swap in':'Add to deck';return `<article class="wb-unit ${picked?'active':''}"><button class="unit-select" aria-label="${esc(c.name)}, ${c.deploymentCost} energy, ${rarityLabel('unit',c.id)}${plan?.type==='swap'?'. '+plan.reason:''}" data-robot="${c.id}"${rarityAttrs('unit',c.id)} aria-pressed="${picked}">${picked?`<span class="pick-number" aria-label="In your crew">✓</span>`:''}${realmCard(c)}<span class="wb-status" data-user-text>${note}</span></button><button class="wb-info" data-peek="${c.id}" aria-label="Details: ${c.name}, abilities and spells">${inkIcon('info',16)}<span>Details</span></button></article>`;};
 const crewList=Family.familyGroups(source==='neutral'?neutralCrew:factionCrew).map(g=>{const n=g.members.filter(c=>draft.characters.includes(c.id)).length;return `${family&&g.name?`<h4 class="wb-family" data-user-text><span>${esc(g.name)}</span><small>${n?n+' in crew':g.members.length+' units'}</small></h4>`:''}<div class="wb-crew-grid">${g.members.map(unitCard).join('')}</div>`;}).join('');
 const crewSlot=id=>{const target=swap?.targets.includes(id),blocked=swap&&!target;return `<button class="wb-crew-slot filled${target?' swap-target':''}" data-crew-slot="${id}"${rarityAttrs('unit',id)}${blocked?' aria-disabled="true"':''} aria-label="${swap?(target?'Replace '+CH[id].name+' with '+CH[wbSwapIn].name:CH[id].name+' cannot be replaced. '+swap.reason):'Remove '+CH[id].name+' (deploys for '+CH[id].deploymentCost+' energy)'}">${realmCard(CH[id])}</button>`;};
 const stats=c=>[['hp','Health',c.maxHealth],['move','Move',c.moveSpeed],['jab','Attack',c.basicAttack],['range','Range',c.jabRange]].map(([key,label,value])=>`<span class="book-stat ${key}" title="${label}" aria-label="${label} ${value}">${value}</span>`).join('');
 modal(`<div class="wb-shell" data-realm="${fid}"><header class="workshop-banner"><h2 data-user-text class="sr-only">Deck Workshop</h2><button id="back-setup" data-close aria-label="${builderFrom==='home'?'Back to your decks':'Back to match setup'}"></button><input id="deck-name" maxlength="32" value="${esc(draft.name??'')}" placeholder="${esc(defaultDeckName(f,draft.id))}" aria-label="Deck name"></header>
 <div class="wb-factions" role="tablist" aria-label="Faction">${C.factions.filter(v=>ownedFaction(v.id)).map(v=>`<button data-faction="${v.id}" role="tab" aria-selected="${v.id===fid}" class="${v.id} ${v.id===fid?'active':''}">${collectionPortrait(C.generals.find(g=>g.faction===v.id).id)}<span>${esc(v.name.replace(/^The /,''))}</span></button>`).join('')}</div>
 <div class="wb-view">
  <section class="wb-deck ${fid}"><button class="wb-collapse" id="wb-collapse" aria-controls="wb-spells" aria-expanded="${!folded}"><span>Crew ${draft.characters.length}/${size}</span><span>Cards ${all.length}/14</span><b>${folded?'View ▾':'Hide ▴'}</b></button>
   <div class="wb-crew-row" style="--n:${size+(size===4?1:0)}">${Array.from({length:size},(_,i)=>{const id=draft.characters[i];return id?crewSlot(id):`<button class="wb-crew-slot empty" data-jump-crew aria-label="Choose unit ${i+1}"></button>`;}).join('')}${size===4?`<button class="wb-crew-slot general general-preview" data-general-info aria-label="General: ${gen.name}">${realmCard(gen,null)}</button>`:''}</div>
   ${neutralCrew.length||neutrals?`<p class="wb-limit" data-user-text>Neutral crew <b>${neutrals}/${Family.NEUTRAL_LIMIT}</b></p>`:''}
   ${swap?`<div class="wb-swap" data-user-text><span role="status">Swapping in <b>${esc(CH[wbSwapIn].name)}</b>. ${swap.reason}</span><button class="secondary" data-swap-cancel>Cancel</button></div>`:''}
   <div id="wb-spells" ${folded?'hidden':''}>
   <p class="wb-faction-line" data-user-text><b>${esc(f.mechanic||f.name)}</b> · ${esc(factionIdentity(f))}</p>
   <div class="wb-head" data-user-text><span>Deploy <i class="gold-bolt"></i>${draft.characters.reduce((n,id)=>n+CH[id].deploymentCost,0)}</span><span>Avg. card <i class="gold-bolt"></i>${avg}</span></div>
   <div class="deck-slots wb-slots">${signatures.map(id=>{const c=CA[id];return `<span class="wb-slot personal ${CA[id].faction||fid}" role="button" tabindex="0" data-card-info="${id}"${rarityAttrs('card',id)} aria-label="${esc(c.name)}, personal spell of ${CH[c.actor].name}">${mini(c)}</span>`;}).join('')}${draft.commonCards.map((id,i)=>`<button class="wb-slot shared ${CA[id].faction||'neutral'}" data-slot="${i}" data-slot-card="${id}"${rarityAttrs('card',id)} title="${esc(CA[id].name)}" aria-label="${esc(CA[id].name)}, shared card. Open to read or remove">${mini(CA[id])}<span class="slot-name" aria-hidden="true">${esc(CA[id].name)}</span></button>`).join('')}${Array.from({length:Math.max(0,14-all.length)},()=>'<span class="wb-slot empty" aria-hidden="true"></span>').join('')}</div>
   <div class="wb-legend" data-user-text><span><i class="sw personal"></i>Personal spells belong to their unit.</span><span><i class="sw shared"></i>Any unit can use shared cards. Max 2 of each.</span></div>
   </div>
   ${problems.length?`<ul class="wb-problems" id="wb-why" data-user-text aria-label="Before you can save">${problems.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
  </section>
  <section class="wb-collection">
   <div class="wb-sub" data-user-text><h3>${source==='neutral'?'Neutral crew':esc(f.name)}</h3><small>Tap a unit to add or remove it</small><button class="wb-jump" data-jump-shared>Shared cards ↓</button></div>
   ${neutralCrew.length?`<div class="wb-source" role="group" aria-label="Crew source"><button data-crew-source="faction" aria-pressed="${source==='faction'}">${esc(f.name.replace(/^The /,''))} · ${factionCrew.length}</button><button data-crew-source="neutral" aria-pressed="${source==='neutral'}">Neutral · ${neutralCrew.length}</button></div>`:''}
   ${crewList}
   <div class="wb-sub" data-user-text><h3>Shared cards <b>${draft.commonCards.length}/${slots}</b></h3><small>Tap a card to read it</small></div>
   <div class="seg wb-tabs" role="tablist" aria-label="Shared cards" id="wb-shared"><button data-tab="faction" role="tab" aria-checked="${tab==='faction'}" aria-selected="${tab==='faction'}">${f.species} · ${libraries.faction.length}</button><button data-tab="neutral" role="tab" aria-checked="${tab==='neutral'}" aria-selected="${tab==='neutral'}">Neutral · ${libraries.neutral.length}</button></div>
   <div class="spell-library wb-lib">${library.map(c=>{const n=count(c.id),k=cardKind(c);return `<article class="wb-card ${k} ${c.faction||'neutral'} ${n?'in-deck':''}"><button class="wb-face"${paintedMark(c)} data-card-info="${c.id}"${rarityAttrs('card',c.id)} aria-label="${esc(c.name)}: read card, ${rarityLabel('card',c.id)} rarity">${collectionFace(c,c.energy)}</button><div class="wb-count"><button data-minus="${c.id}" aria-label="Remove ${esc(c.name)}${!n?'. None in this deck':''}" ${!n?'disabled':''}>−</button><span class="pips" aria-label="${n} of 2 in deck"><i class="${n>0?'on':''}"></i><i class="${n>1?'on':''}"></i></span><button data-plus="${c.id}" aria-label="Add ${esc(c.name)}${n>=2?'. Two copies already, the most a deck can hold':remaining<=0?'. Shared slots full. Remove one first':''}" ${n>=2||remaining<=0?`aria-disabled="true" data-block="${n>=2?'Max 2 copies/deck.':'Shared slots full. Remove 1 first.'}"`:''}>+</button></div></article>`;}).join('')}</div>
  </section>
 </div>
 <div class="builder-footer"><span data-user-text aria-live="polite"><b>${esc(status)}</b><small>${signatures.length} personal · ${draft.commonCards.length} shared</small></span><button id="save-crew" class="primary" ${problems.length?'aria-disabled="true" aria-describedby="wb-why"':''}>${harborMark('decks')}Save deck</button></div>
 <div class="wb-sheet" id="wb-sheet" hidden></div></div>`,'deck-builder');
 wireClose();$('.wb-view').scrollTop=scroll;
 const rememberName=()=>{draft.name=$('#deck-name').value.trim().slice(0,32);},rerender=()=>{rememberName();crewBuilder(draft,tab,drafts);};
 $('#back-setup').onclick=()=>builderFrom==='home'?welcome(homeTab):setup(setupKeep?.squad||'',setupKeep||{});
 $$('.wb-factions [data-faction]').forEach(el=>el.onclick=()=>{if(el.dataset.faction===fid)return;rememberName();wbSource='faction';wbSwapIn=null;drafts.set(fid,draft);
  const f=faction(el.dataset.faction);
  undoBar.pending=null;$('#undo-bar')?.remove();
  crewBuilder(drafts.get(f.id)||{id:null,name:'',faction:f.id,characters:[],commonCards:[]},'faction',drafts);});
 // A removal can outlive the current tab. Restore only deck contents, keeping the current name and shared-card view.
 const offerUndo=(before,message)=>undoBar(message,()=>{
  const activeTab=$('.wb-tabs [aria-selected="true"]')?.dataset.tab||tab;
  wbSwapIn=null;draft=before;rememberName();wbOrigin=null;
  crewBuilder(draft,activeTab,drafts);
 },undefined,JSON.stringify([draft.characters,draft.commonCards]));
 const crewMessage=(lead,before)=>lead+' '+Family.signatureChange(before.characters,draft.characters,CH,CA);
 const startSwap=(id,render)=>{
  wbSwapIn=id;$('#toast')?.classList.remove('show');render();
  const slot=$('.wb-crew-slot.swap-target');slot?.scrollIntoView({block:'center'});slot?.focus({preventScroll:true});
 };
 const redraw=focus=>{rerender();if(focus)$(focus)?.focus({preventScroll:true});};
 const toggleUnit=id=>{
  if(draft.characters.includes(id)){wbSwapIn=null;const before=structuredClone(draft);draft.characters=draft.characters.filter(x=>x!==id);redraw('[data-robot="'+id+'"]');offerUndo(before,crewMessage('Removed '+CH[id].name+'.',before));return;}
  if(!ownedCard(id)){toast('Unlock this crew first.');return;}
  if(wbSwapIn===id){wbSwapIn=null;redraw('[data-robot="'+id+'"]');return;}
  if(Family.pickPlan(draft.characters,id,CH,size).type==='swap'){startSwap(id,redraw);return;}
  const before=structuredClone(draft);wbSwapIn=null;draft.characters.push(id);redraw('[data-robot="'+id+'"]');toast(crewMessage('Added '+CH[id].name+'.',before));};
 $$('[data-robot]').forEach(el=>el.onclick=()=>toggleUnit(el.dataset.robot));
 $$('[data-crew-slot]').forEach(el=>el.onclick=()=>{const out=el.dataset.crewSlot;if(!swap){toggleUnit(out);return;}if(!swap.targets.includes(out)){toast(swap.reason);return;}const before=structuredClone(draft),id=wbSwapIn;$('#toast')?.classList.remove('show');wbSwapIn=null;draft.characters=Family.swapUnit(draft.characters,out,id);redraw('[data-crew-slot="'+id+'"]');offerUndo(before,crewMessage(CH[id].name+' replaced '+CH[out].name+'.',before));});
 $('[data-swap-cancel]')?.addEventListener('click',()=>{const id=wbSwapIn;wbSwapIn=null;redraw('[data-robot="'+id+'"]');});
 $$('[data-crew-source]').forEach(el=>el.onclick=()=>{wbSource=el.dataset.crewSource;redraw('[data-crew-source="'+wbSource+'"]');});
 $$('[data-peek]').forEach(el=>el.onclick=()=>{rememberName();const c=CH[el.dataset.peek],selected=draft.characters.includes(c.id),wy=$('.wb-view')?.scrollTop||0,peekBack=()=>{crewBuilder(draft,tab,drafts);const v=$('.wb-view');if(v)v.scrollTop=wy;$('[data-peek="'+c.id+'"]')?.focus({preventScroll:true});};const plan=selected?null:Family.pickPlan(draft.characters,c.id,CH,size),actions=`${plan?.type==='swap'?`<p class="wb-sheet-why" id="pick-why">${plan.reason}</p>`:''}<button id="pick-detail" class="primary"${plan?.type==='swap'?' aria-describedby="pick-why"':''}>${selected?'Remove from team':plan.type==='swap'?'Swap in':'Add to team'}</button><button id="back-builder" class="secondary">Back to deck</button>`;const workshop=$('#modal-root > .overlay:has(.deck-builder)');const showPeek=(full=false)=>{const scenic=!full&&hasCrewDetail(c)?renderRegalDetail({...baseRegalCrew(c),actions:'<button class="inspector-codex" data-roster-codex type="button">Abilities, stats &amp; lore</button>'}):null;modal(scenic?scenic+`<div class="regal-workshop-actions">${actions}</div>`:`${rosterInspector(c)}${crewInfoSections(c,null,spellText,Family.isNeutral(c))}<div class="modal-actions">${actions}</div>`,scenic?'painted-inspector field-inspector regal-workshop-modal':'crew-inspection match-sheet page-sheet realm-inspector regal-workshop-codex');if(workshop){workshop.classList.add('catalog-behind-inspector','workshop-behind-inspector');workshop.inert=true;workshop.setAttribute('aria-hidden','true');$('#modal-root').append(workshop);const scroll=workshop.querySelector('.wb-view');if(scroll)scroll.scrollTop=wy;}$('[data-close]').onclick=full&&hasCrewDetail(c)?()=>showPeek(false):peekBack;$('#back-builder').onclick=peekBack;$('#pick-detail').onclick=()=>{if(!selected&&!ownedCard(c.id)){toast('Unlock this crew first.');return;}if(plan?.type==='swap'){startSwap(c.id,peekBack);return;}wbSwapIn=null;const before=structuredClone(draft);draft.characters=selected?draft.characters.filter(id=>id!==c.id):[...draft.characters,c.id];peekBack();const message=crewMessage((selected?'Removed ':'Added ')+c.name+'.',before);if(selected)offerUndo(before,message);else toast(message);};if(scenic)$('[data-roster-codex]').onclick=()=>showPeek(true);};showPeek();});
 $$('[data-minus]').forEach(el=>el.onclick=()=>{const before=structuredClone(draft);draft.commonCards.splice(draft.commonCards.indexOf(el.dataset.minus),1);rerender();offerUndo(before,'Removed '+CA[el.dataset.minus].name+'.');});
 $$('[data-jump-shared]').forEach(el=>el.onclick=()=>{const view=$('.wb-view'),tabs=$('#wb-shared'),head=tabs?.previousElementSibling;if(view&&tabs){const target=head||tabs;view.scrollTop+=target.getBoundingClientRect().top-view.getBoundingClientRect().top-6;}tabs?.querySelector('[aria-selected=true]')?.focus({preventScroll:true});});
if(undoBar.pending?.sig&&undoBar.pending.sig!==JSON.stringify([draft.characters,draft.commonCards])){undoBar.pending=null;$('#undo-bar')?.remove();}
$$('[data-jump-crew]').forEach(el=>el.onclick=()=>{ $('.wb-collection').scrollIntoView({block:'start'});$('.unit-select[aria-pressed=false]')?.focus({preventScroll:true}); });
$('.wb-collapse').onclick=()=>{wbFolded=!$('#wb-spells').hidden;$('#wb-spells').hidden=wbFolded;$('.wb-collapse').setAttribute('aria-expanded',String(!wbFolded));$('.wb-collapse b').textContent=wbFolded?'View ▾':'Hide ▴';};
$$('[data-plus]').forEach(el=>el.onclick=()=>{if(el.dataset.block){toast(el.dataset.block);return;}if(!ownedCard(el.dataset.plus)){toast('Unlock this card first.');return;}draft.commonCards.push(el.dataset.plus);rerender();});
 $$('[data-slot]').forEach(el=>el.onclick=()=>{wbOrigin='[data-slot="'+el.dataset.slot+'"]';openCard(el.dataset.slotCard);});
 $$('.wb-tabs [data-tab]').forEach(el=>el.onclick=()=>{rememberName();crewBuilder(draft,el.dataset.tab,drafts);});
 // Card sheet: the whole card, what kind it is, and Add/Remove right there.
 const sheet=$('#wb-sheet'),closeSheet=()=>{const back=sheet.dataset.from;wbOrigin=null;sheet.hidden=true;sheet.innerHTML='';$('.wb-view')?.removeAttribute('inert');$('.workshop-banner')?.removeAttribute('inert');$('.wb-factions')?.removeAttribute('inert');$('.builder-footer')?.removeAttribute('inert');syncBattleAccess();const t=back&&$(back);if(t&&t.getClientRects().length)t.focus({preventScroll:false});else($('.wb-collapse')||$('#deck-name'))?.focus({preventScroll:true});};
 const openCard=id=>{sheet.dataset.from=wbOrigin||'[data-slot-card="'+id+'"],[data-card-info="'+id+'"]';const c=CA[id],k=cardKind(c),b=k==='building'?CH[c.effect.buildingId]:null,n=count(id),owner=c.kind==='signature'?CH[c.actor]:null;
  const kindLine=owner?`<span class="kind personal">PERSONAL SPELL · ${owner.name.toUpperCase()} ONLY</span><p class="kind-note" data-user-text>${owner.name} card: ${owner.name} only, after deployment (deploy ${owner.deploymentCost} energy; cast ${c.energy}). Leaves with ${owner.name}.</p>`:k==='building'?`<span class="kind building">${c.faction?faction(c.faction).species.toUpperCase():'NEUTRAL'} BUILDING · ${b.maxHealth} HP</span><p class="kind-note" data-user-text>Shared: any crew can build it. Up to 2 copies.</p>`:`<span class="kind spell">${c.faction?faction(c.faction).species.toUpperCase():'NEUTRAL'} SPELL</span><p class="kind-note" data-user-text>Shared: any crew can cast it. Up to 2 copies.</p>`;
  const sheetActions=`${owner?'':`<div class="wb-sheet-actions"><button class="secondary" data-sheet-minus="${id}" aria-label="Remove ${esc(c.name)}${!n?'. None in this deck':''}" ${!n?'disabled':''}>− Remove</button><span class="pips big" aria-label="${n} of 2 in deck"><i class="${n>0?'on':''}"></i><i class="${n>1?'on':''}"></i></span><button class="primary" data-sheet-plus="${id}" ${n>=2||remaining<=0?'disabled aria-describedby="wb-add-why"':''}>+ Add</button>${n>=2||remaining<=0?`<p class="wb-sheet-why" id="wb-add-why">${n>=2?'Max 2 copies/deck.':'Shared slots full. Remove 1 first.'}</p>`:''}</div>`}`;const note=(kindLine.match(/<p class="kind-note"[\s\S]*<\/p>/)||[''])[0],scenic=renderRegalDetail({id:c.id,title:c.name,rarity:rarityLabel('card',c.id),rarityBadge:rarityBadge('card',c.id),rule:linkify(spellText(c)),cost:c.energy,printedCost:c.energy,owner:owner?owner.name+' only':'Any crew',target:cardReach(c)?.long??'',extra:note,closeMode:'builder'});
  if(scenic)sheet.innerHTML=`<section role="dialog" aria-label="${esc(c.name)}" class="regal-builder-shell${owner?'':' with-actions'}">${scenic}${owner?'':`<div class="regal-builder-actions">${sheetActions}</div>`}</section>`;else sheet.innerHTML=`<div class="wb-sheet-card ${k}" role="dialog" aria-label="${esc(c.name)}"><button class="icon-btn wb-sheet-close" aria-label="Close card">×</button><div class="wb-sheet-top"><span class="wb-big ${k} ${c.kind==='signature'?CH[c.actor].faction:c.faction||'neutral'}"${paintedMark(c)}><span class="wb-cost">${c.energy}</span><span class="wb-art ${hasCardArt(c.id)?'illo ':''}${k}">${workshopArt(c,64)}</span></span><div><h3 data-user-text>${c.name}</h3>${rarityBadge('card',c.id)}${kindLine.replace(/<p class="kind-note"[\s\S]*<\/p>/,'')}</div></div><p class="wb-sheet-text">${linkify(spellText(c))}</p>${(kindLine.match(/<p class="kind-note"[\s\S]*<\/p>/)||[''])[0]}${sheetActions}</div>`;
  sheet.dataset.from=sheet.dataset.from||'';for(const el of [$('.wb-view'),$('.workshop-banner'),$('.wb-factions'),$('.builder-footer'),$('#app')])el?.setAttribute('inert','');sheet.onkeydown=e=>{if(e.key!=='Tab')return;const f=[...sheet.querySelectorAll('button:not([disabled]),[href],input,summary,[tabindex]:not([tabindex="-1"]),[data-kw]')].filter(x=>x.offsetParent!==null&&x.tabIndex>=0);if(!f.length)return;const i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f.at(-1).focus();}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus();}};sheet.hidden=false;sheet.querySelector('.wb-sheet-close').onclick=closeSheet;sheet.querySelector('.wb-sheet-close').focus({preventScroll:true});sheet.onclick=e=>{if(e.target===sheet)closeSheet();};
  sheet.querySelector('[data-sheet-plus]')?.addEventListener('click',()=>{if(!ownedCard(id)){toast('Unlock this card first.');return;}draft.commonCards.push(id);openCardAfter=id;rerender();});
  sheet.querySelector('[data-sheet-minus]')?.addEventListener('click',()=>{const before=structuredClone(draft);draft.commonCards.splice(draft.commonCards.indexOf(id),1);openCardAfter=id;rerender();offerUndo(before,'Removed '+c.name+'.');});
  sheet.querySelector('.wb-sheet-close').focus({preventScroll:true});};
 $$('[data-card-info]').forEach(el=>{const from=(el.closest('.wb-slots')?'.wb-slots ':'.wb-lib ')+'[data-card-info="'+el.dataset.cardInfo+'"]',open=()=>{wbOrigin=from;openCard(el.dataset.cardInfo);};el.onclick=open;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}};});
 if($('[data-general-info]'))$('[data-general-info]').onclick=()=>{wbOrigin='[data-general-info]';sheet.dataset.from=wbOrigin;const scenic=renderRegalDetail({...baseRegalCrew(gen),extra:'<p>Always in your deck. Generals use their own command.</p>',closeMode:'builder'});sheet.innerHTML=scenic?`<section role="dialog" aria-label="${esc(gen.name)}" class="regal-builder-shell">${scenic}</section>`:`<div class="wb-sheet-card general" role="dialog" aria-label="${gen.name}"><button class="icon-btn wb-sheet-close" aria-label="Close">×</button><div class="wb-sheet-top"><span class="wb-big general">${robot(gen.id,'S',80)}</span><div><h3 data-user-text>${gen.name}</h3><span class="kind general">${f.name.toUpperCase()} GENERAL · ALWAYS IN YOUR DECK</span><p class="kind-note" data-user-text>12 HP · Move 1 · Attack ${gen.basicAttack} · cannot heal. Generals use own command.</p></div></div><p class="wb-sheet-text">${linkify(gen.ability.text)}</p></div>`;sheet.dataset.from=sheet.dataset.from||'';for(const el of [$('.wb-view'),$('.workshop-banner'),$('.wb-factions'),$('.builder-footer'),$('#app')])el?.setAttribute('inert','');sheet.onkeydown=e=>{if(e.key!=='Tab')return;const f=[...sheet.querySelectorAll('button:not([disabled]),[href],input,summary,[tabindex]:not([tabindex="-1"]),[data-kw]')].filter(x=>x.offsetParent!==null&&x.tabIndex>=0);if(!f.length)return;const i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f.at(-1).focus();}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus();}};sheet.hidden=false;sheet.querySelector('.wb-sheet-close').onclick=closeSheet;sheet.querySelector('.wb-sheet-close').focus({preventScroll:true});sheet.onclick=e=>{if(e.target===sheet)closeSheet();};};
 if(openCardAfter){const id=openCardAfter;openCardAfter=null;openCard(id);}
 $('#save-crew').onclick=()=>{if(!currentDeckOwner())return;rememberName();if(problems.length){toast(problems[0]+'.');return;}if(!draft.name)draft.name=defaultDeckName(f,draft.id);if(!collectionPolicy()?.canPlay(draft,{objective})){toast('This deck contains a locked card or faction.');return;}try{E.validateDeck(draft,{size});}catch(error){toast(error.message);return;}const existing=savedDecks.find(d=>d.id===draft.id),d={...structuredClone(draft),id:existing?existing.id:'deck-'+localSaveId(),updatedAt:Date.now()};if(!storeDecks(existing?savedDecks.map(v=>v.id===d.id?d:v):[...savedDecks,d],d.characters.length===4?'assault':'heist',d.id,undefined,d))return;syncAccount();if(builderFrom==='home'){toast('Deck saved.');welcome('decks');}else setup(d.id,setupKeep||{});};
}
let openCardAfter=null;
function unitAbilities(c,u=null){return (c.passive?'<div class="signature-box"><strong>'+c.passive.name+' · Passive</strong><p>'+linkify(c.passive.text)+'</p></div>':'')+(c.evolution?'<div class="signature-box evolution-box"><strong>'+c.evolution.name+(u?.evolved?' · EVOLVED':' · Evolution')+'</strong><p>'+linkify('Consume 3 Spores together to Evolve until knockout. '+c.evolution.text)+'</p></div>':'');}


// Shared, scannable unit reference for the faction library and match inspection.
// Compact icon stats for crew tiles (health, move, jab, range) instead of a sentence of numbers.
function miniStats(c){return `<span class="mini-stats" aria-label="${c.maxHealth} health, move ${c.moveSpeed}, jab ${c.basicAttack}, range ${c.jabRange}"><span class="ms hp">${inkIcon('heart',12)}${c.maxHealth}<small>HP</small></span><span class="ms mv">${inkIcon('move',12)}${c.moveSpeed}<small>Move</small></span><span class="ms jb">${inkIcon('jab',12)}${c.basicAttack}<small>Attack</small></span><span class="ms rg">${inkIcon('range',12)}${c.jabRange}<small>Range</small></span></span>`;}
function crewStatus(c,u){const paid=state.deploymentMode==='paid';return !u||c.isGeneral?'':paid?(u.position?(livesLeft(u)>1?['live','In play · 1 return left']:['last','In play · final life']):u.deployments>=2?['out','Permanently out']:u.deployments?['ko','Knocked out · 1 paid return left']:['reserve','In reserve · 2 lives']):(u.position?['live','In play']:['ko',returnLabel(u)]);}
// All character entry points share the same art and navigation. A live unit
// supplies its current values and team, while the collection shows base stats.
const CREW_PAGES=[['abilities','Abilities'],['stats','Stats'],['about','About']];
function crewInfoSections(c,u=null,text=shownText,inline=false){
 const reserve=u&&!u.position&&!c.isGeneral,paid=!u||state.deploymentMode==='paid',F=unitFaction(c.id);
 const coin=key=>`<i class="book-coin ${key}" aria-hidden="true"></i>`;
 const entry=(icon,title,kind,body)=>`<article class="book-entry">${coin(icon)}<div><h4 data-user-text>${esc(title)}</h4><small data-user-text>${kind}</small>${body}</div></article>`;
 const ability=(a,icon,label,prefix='')=>a?entry(icon,a.name,label,`<p>${linkify(prefix+a.text)}</p>`):'';
 const command=c.isGeneral?ability(c.ability,'crown','Command · '+c.ability.energy+' energy'):'';
 const passive=ability(c.passive,c.passive?.type==='mender'?'heal':'star','Always active');
 const evolution=ability(c.evolution,'spore',u?.evolved?'Evolved':'Evolution','Consume 3 Spores together to Evolve until knockout. ');
 const spell=id=>{
  const card=CA[id],cost=u?E.cardCost(state,card,u):card.energy,build=card.effect.handler==='build';
  const label=build?'Personal building':'Personal spell';
  const face=collectionFace(card,cost);
  return `<article class="book-entry book-spell"><div class="book-card">${face}</div><div>
   <h4 data-user-text>${esc(card.name)}</h4>
   <small data-user-text>${label} · ${cost} energy${cost!==card.energy?' (normally '+card.energy+')':''}</small>
   <p>${linkify(text(card))}</p>
   <div class="book-foot" data-user-text>${rarityBadge('card',id)} ${esc(c.name)} only</div>
  </div></article>`;
 };
 const personal=c.isGeneral?'':c.signatureCardIds.length?c.signatureCardIds.map(spell).join(''):'<p class="book-note">No personal spells. All slots are available for shared cards.</p>';
 const abilities=command+passive+evolution+personal+(c.isGeneral?`<div class="book-facts"><h4>General rules</h4>${ptsHTML(C.crewInfo.general.points)}</div>`:'');
 const statsList=[
  ['health','Health',u&&!reserve?u.health+' / '+c.maxHealth:c.maxHealth],
  ['move','Move',u&&u.position?E.moveRange(state,u):u?E.speed(u):c.moveSpeed],
  ['jab','Attack',u?E.jabPower(u):c.basicAttack],
  ['range','Range',u?E.jabRange(u):c.jabRange],
  ...(u&&!reserve?[['shield','Shield',u.shield+' / '+(u.isGeneral?2:3)]]:[]),
  ...(u&&!reserve&&!c.isGeneral&&paid?[['energy','Deploy',c.deploymentCost]]:[])
 ];
 const plaques=statsList.map(([key,label,value])=>`<div class="book-stat ${key}" role="button" tabindex="0" data-kw="${key}" aria-label="${label}: ${value}. Explain ${key}"><span>${label}</span><b>${statGlyph(key)}${value}</b></div>`).join('');
 const status=u&&!reserve?[statusTags(u),u.extraMoveReadiedTurn===state.globalTurn?'Bonus Move ready':'',u.extraJabReadiedTurn===state.globalTurn?'Bonus Attack ready':''].filter(Boolean).join(' '):'';
 const facts=c.isGeneral?`<h4>General rules</h4>${ptsHTML(C.crewInfo.general.points)}`:paid?
  `<h4>Two lives · ${c.deploymentCost} energy per deploy</h4><p>Deploy at full health on a free home hex. Pay again to return from your next turn. A second knockout is permanent.</p>`:
  '<h4>Recovery</h4><p>After a knockout, miss three of your turns and return on the fourth.</p>';
 const stats=`<div class="book-stats">${plaques}</div>${status?`<div class="book-state">${status}</div>`:''}<div class="book-facts">${facts}</div>`;
 if(inline)return `<div class="gallery-summary" data-user-text>${rarityBadge('unit',c.id)}<div class="gallery-stats">${plaques}</div></div>${abilities}${c.isGeneral?'':`<div class="book-facts">${facts}</div>`}`;
 const companions=(c.isGeneral?C.characters:C.generals).filter(x=>x.faction===F.id).slice(0,3);
 const about=`<div class="book-banner" data-user-text>${esc(c.isGeneral?'General':unitIdentity(c)||'Crew')}</div>
  <div class="book-family">${companions.map(x=>robot(x.id,u?.team||'S',72)).join('')}<div><h4 data-user-text>${esc(F.name)}</h4><p>${esc(factionIdentity(F))}</p></div></div>
  <div class="book-facts"><h4>Faction rules</h4>${ptsHTML(factionRules(F))}</div>`;
 const pages={abilities,stats,about};
 return `<div class="crew-pager-tabs" role="tablist" aria-label="Unit details">${CREW_PAGES.map(([id,label],i)=>`<button type="button" role="tab" id="crew-tab-${id}" data-crew-page="${i}" aria-controls="crew-page-${id}" aria-selected="${!i}" tabindex="${i?-1:0}" class="${i?'':'active'}"><i aria-hidden="true"></i><span>${label}</span></button>`).join('')}</div><div class="crew-pager">${CREW_PAGES.map(([id,label])=>`<section class="crew-page crew-page-${id}" id="crew-page-${id}" role="tabpanel" aria-labelledby="crew-tab-${id}">${pages[id]}</section>`).join('')}</div>`;
}
// Swipe (touch scroll-snap), drag (mouse), tap a dot, or use the arrow keys to change page.
function wireCrewPager(root){const pager=root.querySelector('.crew-pager'),tabs=[...root.querySelectorAll('[data-crew-page]')];if(!pager||!tabs.length)return;let current=0;
 const pages=[...pager.querySelectorAll('.crew-page')];
 pages.forEach((p,j)=>p.inert=j!==current);
 const mark=i=>{if(i===current)return;current=i;pages.forEach((p,j)=>p.inert=j!==i);tabs.forEach((t,j)=>{const on=j===i;t.classList.toggle('active',on);t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;});};
 const go=(i,smooth=true)=>{i=Math.max(0,Math.min(tabs.length-1,i));pager.scrollTo({left:i*pager.clientWidth,behavior:smooth&&!document.body.classList.contains('reduced-motion')?'smooth':'auto'});mark(i);};
 pager.addEventListener('scroll',()=>mark(Math.round(pager.scrollLeft/Math.max(1,pager.clientWidth))),{passive:true});
 tabs.forEach((t,i)=>{t.onclick=()=>go(i);t.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'||e.key==='Home'||e.key==='End'){e.preventDefault();const k=e.key==='Home'?0:e.key==='End'?tabs.length-1:current+(e.key==='ArrowRight'?1:-1);go(k);tabs[Math.max(0,Math.min(tabs.length-1,k))].focus({preventScroll:true});}};});
 root.addEventListener('keydown',e=>{if((e.key==='ArrowRight'||e.key==='ArrowLeft')&&!e.target.closest('input,select,textarea,[role=tab]')&&$('#kw-pop').hidden){e.preventDefault();go(current+(e.key==='ArrowRight'?1:-1));}});
 // Mouse drag: phones swipe natively; desktop mice get the same gesture. A real drag swallows the click that follows it.
 let drag=null,quietUntil=0;
 pager.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button)return;drag={x:e.clientX,left:pager.scrollLeft,moved:false,id:e.pointerId};});
 pager.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;if(!drag.moved&&Math.abs(dx)>6){drag.moved=true;pager.classList.add('dragging');try{pager.setPointerCapture(drag.id);}catch{}}if(drag.moved)pager.scrollLeft=drag.left-dx;});
 const end=e=>{if(!drag)return;const d=drag;drag=null;pager.classList.remove('dragging');if(!d.moved)return;quietUntil=performance.now()+250;const dx=e.clientX-d.x,from=Math.round(d.left/Math.max(1,pager.clientWidth));go(Math.abs(dx)>40?from+(dx<0?1:-1):from);};
 pager.addEventListener('pointerup',end);pager.addEventListener('pointercancel',end);pager.addEventListener('lostpointercapture',end);
 pager.addEventListener('click',e=>{if(performance.now()<quietUntil){e.stopPropagation();e.preventDefault();}},true);
}


// Board legend: each picture with a short label and its facts as rows.
function boardLegend(legendHex){const B=C.help.board,row=(k,pic)=>B[k]?`<div class="legend-row">${pic}<span><b>${B[k].title||''}</b>${ptsHTML(B[k].points)}</span></div>`:'';
 return row('move',legendHex('#00ceff'))+row('target',legendHex('#ff5258'))+row('chosen',legendHex('#ffad04'))+row('readiness','<svg width="34" height="34" viewBox="-17 -17 34 34"><circle cx="-7" r="7" fill="#3dafa5" stroke="#102225" stroke-width="1.8"/><circle cx="8" r="7" fill="#df785e" stroke="#102225" stroke-width="1.8"/></svg>')+row('badges','<svg width="34" height="34" viewBox="-17 -17 34 34"><circle r="12" fill="#3dafa5" stroke="#102225" stroke-width="2.2"/><text y="4.5" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">5</text></svg>')+row('reach',legendHex('#ac82d6'))+row('circuit','<svg width="34" height="34" viewBox="-17 -17 34 34"><line x1="-14" y1="0" x2="14" y2="0" stroke="#f4c443" stroke-width="4"/></svg>')+(B.inspection?`<p class="sb-foot">${linkify(tidyPoints(B.inspection.points).join(' '))}</p>`:'');}
const guideMedallion=(i,n='')=>`<span aria-hidden="true" class="guide-medal harbor-medal">${Field.crewPortrait(['patch','coil','hook','ram','zip','spark'][i%6])}${n?'<b>'+esc(n)+'</b>':''}</span>`;
function help(tab='basics',back=null){if(typeof tab!=='string')tab='basics';const atHome=!tutorial&&(back===openHelpHub||returnHome||!!$('#modal-root .home-shell')),paid=atHome||state.deploymentMode==='paid',A=atHome?setupObjective==='assault':E.isAssault(state),legendHex=fill=>{const glyph=fill==='#00ceff'?'M8 19l6 6 12-14':fill==='#ff5258'?'M11 11l14 14m0-14L11 25':fill==='#ac82d6'?'M7 23q5-12 20-11m-6-3 7 3-5 6':'M18 8l8 10-8 10-8-10Z';return `<svg class="living-legend-lily" width="44" height="42" viewBox="0 0 36 36" aria-hidden="true"><svg x="0" y="1" width="36" height="33" viewBox="144 0 144 124" overflow="hidden"><image href="lagoon/pond-leaves.webp" width="1008" height="868"/></svg><path d="${glyph}" stroke="#273a20" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="${glyph}" stroke="${fill}" stroke-width="2.7" fill="none" stroke-linejoin="round" stroke-linecap="round"/></svg>`;};
 const tabs={basics:'Basics',board:'Board',factions:'Factions',keywords:'Keywords'};
 const body={
  basics:(()=>{const HB=C.help?.basics||{},step=(k,extra=[])=>HB[k]?{title:HB[k].title,points:[...HB[k].points,...extra]}:null;
   const practiceDeck=tutorial&&state.familyVersion===undefined
   const essentials=[
    ...(practiceDeck?[{title:'Practice deck',points:['This older lesson uses earlier cards and abilities. Restart from Help & Tutorials for the current rules.','In regular Assault, each of your 4 crew adds a personal card. Add 10 shared cards. Up to 2 crew can be neutral.','Kiro needs at least 2 hexes on his first basic Move to gain shield. Slipstream moves up to 2 hexes. Volt’s Capacitor gives 2 shield to a connected ally and 1 otherwise.']}]:[]),
    ...(A?[{title:'Protect your general',points:['Your general normally starts at 12 health. Training rivals start lower.','Generals stay in their back two rows. They cannot be pushed or healed. Hostile effects must come from within 2 hexes.','After 64 combined turns or when both crews run out of lives, higher general health wins. Equal health is a draw.']},
    {title:'Ultimate meter',points:['In regular Assault, dealing health damage to enemy crew or generals charges your meter. Tap it for details.','Use your ultimate once per match. Your opponent gets a turn to respond.']}]:[]),
    {title:'Crew and action cards',points:['Your crew and cards are always in view. To deploy or bring back a teammate, tap their portrait, then a lit hex.','Hold a card to read it. Pick the card, the crew member using it and any target it needs.','Check cost, owner, range and line of sight. Once per turn, drag a card onto Cycle to put it on the bottom of your deck and draw another, even at zero energy.']},
    {title:'Reading the board',points:['Teal is yours. Red is hostile. Shield absorbs ordinary damage first. Piercing can bypass it. Crew can have 3 shield and generals 2.','In free play, hold a target to preview damage. Hold any unit to inspect it. The eye estimates enemy movement and basic attacks.','Open Rival Reserves to check costs and lives. Tap a highlighted word for its meaning.']},
    {title:'Abilities and status effects',points:['Each general has a special ability. Its cost comes from team energy.','At 3 Chill a unit freezes. Use Thaw for 1 energy to let it act again.','Root blocks movement. Mark makes a target vulnerable. Check Keywords for every effect and Factions for team abilities.']},
    {title:'Buildings',points:['Build on an empty hex within range. If it survives, the building activates next turn. Its card stays with it until removal.','Hold to inspect. Tap an active building for available orders. Enemies can destroy it.']},
    {title:'Other ways to play',points:['Practice against a bot. Build decks and use Campaign to earn rewards. Ranked and Friend let you play other opponents.','In Core Heist, pick up the core and carry it home. Pass to a neighbor for 1 energy. The core travels up to 2 spaces per turn.','End on your pad with no adjacent rival and survive their reply. Bank 2 cores to win. Carriers take 1 extra damage.']}
   ];
   return [step(A?'assault':'heist'),...essentials.filter(item=>A||!['Buildings','Abilities and status effects'].includes(item.title)),step('energy'),step('basicActions',HB.confirmationOff?.points||[]),step('cards',['Playing a card usually leaves Move and Attack ready. A personal card can arrive before its owner. Deployment never guarantees a draw.','Extra draws can take you above five cards. When the deck runs out, shuffle the discard pile to draw again.']),
    {title:'Controls and Undo',points:['Tap an empty unmarked hex to cancel. During a basic action, tap another ally to switch. A card may target that ally instead.','Undo can reverse some recent local orders. Drawing, cycling, ending a turn, using a general command or Thaw cannot be undone.','Use the recap and journal to review earlier turns.']},step(paid?'paidDeployment':'preparedDeployment'),step(paid?'paidKnockouts':'preparedKnockouts',A?HB.assaultEnd?.points||[]:[]),step('pace')].filter(Boolean).map((x,i)=>{const pts=tidyPoints(x.points),more=pts.slice(2);return `<div class="how-step sb-step">${guideMedallion(!A&&!i?7:i,i+1)}<div><strong>${x.title}</strong>${ptsHTML(pts.slice(0,2))}${more.length?`<details class="sb-more"><summary>Read more <small>(${more.length})</small></summary>${ptsHTML(more)}</details>`:''}</div></div>`;}).join('');})()||[[A?'Defeat the rival general':'Bank two cores',A?'4 crew + 12-health general per side. <b>Health damage is permanent</b>. Enemy effects: source <b>within 2 hexes</b>. Generals stay in shaded home zones.':'Carry core to own extraction pad; no adjacent enemies. Survive rival’s reply to bank. Core: max 2 travel/turn. Carrier: +1 damage taken.'],['Spend energy','Start with <b>2 energy</b>; gain <b>1 more each own turn</b>, max 6. All actions cost energy. Unspent energy expires.'],['Basic actions — no card needed','Each crew: <b>Move</b> up to Move stat; <b>Attack</b> for attack damage within Range. Each: <b>1 energy, once per turn</b>. Tap unit → Move/Attack → highlighted target.'],['Cards are stronger orders','Cards with a <b>portrait</b>: personal, owner only. Faction/neutral: any crew. Refill hand to 5 at turn end. Cycle 1 card free per turn.'+(A?' Generals use their command instead of cards.':'')],['Deploy your crew',paid?'Crew start in reserve. Tap glowing crew card → aqua home lily. Pay shown shared energy; enter at full health. Reserves ↗ also shows costs/lives and deploys crew. Act immediately with energy left.':'Prepared position: crew already deployed.'],['Knockouts',(paid?'First knockout: pay deploy cost from next own turn. Second: permanently out. No free returns. ':'0 health: miss 3 own turns; return on the 4th. ')+(A?'Generals never return. After 64 turns, higher general health wins.':'')],['Take your time','No timer. Tap a legal target to act immediately.']].map(([h,p],i)=>`<div class="how-step"><span class="num">${i+1}</span><div><strong>${h}</strong><p>${p}</p></div></div>`).join(''),
  board:Field.boardKey?.(ptsHTML) || boardLegend(legendHex),
  factions:'<div class="sb-folds">'+C.factions.map(f=>foldCard(f.name+' <small>'+f.species+'</small>',factionIdentity(f),factionRules(f),{cls:'fx-faction',art:`<span class="fx-crew" aria-hidden="true"><i>${Field.crewPortrait(C.generals.find(g=>g.faction===f.id).id)}</i></span>`})).join('')+'</div>'+(A&&C.help?.buildings?`<div class="how-step sb-step">${guideMedallion(4)}<div><strong>${C.help.buildings.title||'Buildings'}</strong>${ptsHTML(C.help.buildings.points)}</div></div>`:A?`<div class="how-step"><span class="num">⌂</span><div><strong>Buildings</strong><p>Build on a free hex within 2 of caster; finishes next own turn start. Tap: Fire, Travel, Repair, Dismantle. Hold unit/building 0.5 seconds for info. Guns need power; never target generals. Limits: robots 4, others 2. Rimebound use spells instead.</p></div></div>`:''),
  keywords:'<label class="glossary-search"><span>Find a term</span><input id="glossary-filter" type="search" placeholder="Search words and rules" autocomplete="off" aria-controls="glossary-list"></label><div class="glossary-empty" role="status" aria-live="polite"></div><section class="glossary-no-results" hidden><b>No matching entries</b><p>Try a shorter word, or return to every entry.</p><button type="button" id="clear-terms">Clear search</button></section><div class="glossary sb-folds" id="glossary-list">'+Object.values(keywords.glossary).sort((a,b)=>a[0].localeCompare(b[0])).map(([h,p,meta])=>{const parts=String(p).split(/(?<=[.;])\s+(?=[A-Z0-9])/);return foldCard(h,meta?.short||parts[0],meta?.points||parts.slice(1),{cls:'gl-term',attrs:'data-term="'+esc(String(h).toLowerCase())+'"'});}).join('')+'</div>'
 };
 const heading=tab==='keywords'?paintedSign('terms','Glossary'):paintedSign('rules','How to play');
 modal(`<header class="guide-head"><button id="back-game" class="close-modal" data-close aria-label="Back to ${back===finishTutorial?'lesson':back?'settings':atHome?'home':'game'}"></button>${heading}</header>
 <div class="guide-mode">${A?'General Assault':'Core Heist'}</div><div class="help-tabs">${Object.entries(tabs).map(([k,v])=>`<button data-help-tab="${k}" class="${k===tab?'active':''}" ${k===tab?'aria-current="true"':''}>${v}</button>`).join('')}</div><div class="help-body">${body[tab]}</div><div class="help-more"><button id="guided-tutorial" class="text-link" aria-label="Guided match: your first match, step by step">Guided match</button><button id="practice" class="text-link" aria-label="Core Heist puzzles">Puzzles</button><button id="reset-tips" class="text-link" aria-label="Reset tips: show beginner tips again">Reset tips</button></div>`,'match-sheet match-help page-sheet sb-sheet guide-board guidebook'+(atHome?' home-origin-sheet':''));wireClose();wireFolds($('#modal-root'));$$('[data-help-tab]').forEach(el=>el.onclick=()=>help(el.dataset.helpTab,back));$('#back-game').onclick=back||(()=>atHome?welcome(homeTab):closeModal());if(back===finishTutorial||tutorial){
  const footer=$('.guide-board .help-more');
  footer.innerHTML='<button type="button" id="lesson-back" class="primary">Back to lesson</button>';
  $('#lesson-back').onclick=back||closeModal;
 }else{
  // Training and puzzles both replace the live board. Reading the rules
  // remains available even when the device refuses to save.
  const leaveFor=next=>atHome?next():leaveAfterSave(next);
  $('#guided-tutorial').onclick=()=>leaveFor(tutorialIntro);
  $('#practice').onclick=()=>leaveFor(()=>lessonsMenu(back===openHelpHub?()=>help(tab,back):null));
  $('#reset-tips').onclick=()=>{School.setTips(true,true);settings.coach=0;saveSettings();if(!atHome)closeModal();toast('Beginner tips will show during your turns.');};}if($('#glossary-filter')){const f=$('#glossary-filter');$('#clear-terms').onclick=()=>{f.value='';f.oninput();f.focus();};f.oninput=()=>{const q=f.value.trim().toLowerCase();let n=0;$$('#glossary-list>.sb-fold').forEach(d=>{const hit=!q||d.textContent.toLowerCase().includes(q);d.hidden=!hit;if(hit)n++;});$('.glossary-no-results').hidden=!!n;$('.glossary-empty').classList.toggle('glossary-status-only',!n);$('.glossary-empty').textContent=n?(q?n+' term'+(n===1?'':'s')+' found.':''):'No results for '+f.value+'.';};}}
function inspect(id){return lessonView(drawInspect,id)}
function drawInspect(id){
 const u=state.units[id];if(!u)return;const c=CH[u.characterId],status=crewStatus(c,u);
 const effects=u.position?[E.frozen(state,u)?'Frozen':u.chill?u.chill+' / 3 Chill':E.warmed(state,u)?'Warm':'',u.spores&&u.spores+' Spores',E.rooted(state,u)&&'Rooted',u.mark&&'Marked',u.power&&'+'+u.power+' power',u.momentum&&'Momentum'].filter(Boolean):[];
 const frame=c.isGeneral?'<div class="field-portrait general">'+robot(c.id,u.team,144)+'</div>':realmCard(c,E.deployCost(state,u),u.team);
 modal(paintedPopup({guided:!!stage()?.inspectId,id:c.id,title:c.name,frame,rarity:rarityLabel('unit',c.id),rarityBadge:rarityBadge('unit',c.id),
  rule:esc(c.passive?.text||c.ability?.text||unitIdentity(c)),cost:c.isGeneral?battleHudAbility(u)?.energy:u.position?undefined:E.deployCost(state,u),priceLabel:u.position?(u.health+' / '+E.unitMaxHealth(u)+' HP'):(E.deployCost(state,u)+' energy to deploy'),
  owner:(u.team===viewTeam()?'Your ':'Rival ')+factionName(c.faction).replace(/^The /i,''),factsLabel:'Crew facts',detailStats:u.position?[['HP',u.health+' / '+E.unitMaxHealth(u)],['Shield',u.shield+' / '+(u.isGeneral?2:3)],['Move',E.moveRange(state,u)],['Attack',E.jabPower(u)],['Range',E.jabRange(u)]]:[['HP',c.maxHealth],['Move',E.moveRange(state,u)],['Attack',E.jabPower(u)],['Range',E.jabRange(u)]],extra:'<p>'+esc([...effects,status?.[1]||unitIdentity(c)].join(' · '))+'</p>',actions:'<button class="inspector-codex" data-field-codex type="button">Abilities, stats &amp; lore</button>'}),'painted-inspector field-inspector battle-peek');
 wireClose();$('[data-field-codex]').onclick=()=>inspectUnitJournal(id);
}
function inspectUnitJournal(id){return lessonView(drawInspectUnitJournal,id)}
function drawInspectUnitJournal(id){const u=state.units[id];if(!u)return;const c=CH[u.characterId];modal(`${rosterInspector(c,u)}${crewInfoSections(c,u,shownText)}<div class="modal-actions"><button class="secondary" id="back-to-match">Back to battle</button></div>`,'crew-inspection match-sheet page-sheet realm-inspector');wireClose();$('#back-to-match').textContent='Back to '+c.name;$('.log-back').setAttribute('aria-label','Back to '+c.name);$('.log-back').onclick=$('#back-to-match').onclick=()=>inspect(id);}
const lessonTips=['Dash onto the core. Pickup stops movement.','Siphon: choose Patch, Hook, then Coil.','Tag Coil and Patch. Pulse with Spark on Coil.','Use Grapple to pull Patch off the pad.','Pass to Coil. Formation on Coil. End turn.','Dash Kiro beside Spark, avoiding the core. Use Crossfire.'];
function lessonsMenu(back){
 const art=[7,8,9,10,3,11];
 const hints=['Dash to the core. Picking it up ends your move.', 'Move Hook’s shield to Coil and watch who gets protected.', 'Mark two targets so Pulse can hit both.', 'Pull Patch off the extraction pad with Grapple.', 'Pass the core from Kiro to Coil, then shield Coil.', 'Move Kiro next to Spark for a stronger strike.'];
 modal(`<header class="guide-head">${closeButton()}${paintedSign('puzzles','Tactical puzzles')}</header>
 <div class="guide-mode">Core Heist practice</div>
 <p class="lesson-mode-note">Bring the core home and bank it. Your match stays saved while you practice.</p>
 <div class="help-body">${lessonData.scenes.map((s,i)=>`<button class="lesson-row" data-lesson="${i}">${guideMedallion(art[i]??3,i+1)}<span><b>${s.name}</b><span class="lesson-tip">${hints[i]||lessonTips[i]}</span></span><i class="quest-arrow" aria-hidden="true"></i></button>`).join('')}</div>`,'match-sheet guide-board quest-board guidebook');
 if(typeof back==='function')$('[data-close]').onclick=back;else wireClose();$$('[data-lesson]').forEach(el=>el.onclick=()=>startLesson(Number(el.dataset.lesson)));
}
function startLesson(i){save();restored=false;Guides.lessonStarted(i);sceneIndex=i;scene=lessonData.scenes[i];state=makeLesson(scene);initial=structuredClone(state);log=[];replay=null;lastUndo=null;clearSelection();drawTiles();closeModal();banner(scene.name);}
function lessonWon(){if(Guides.lessonWon(sceneIndex))return;modal(`<div class="eyebrow">LESSON COMPLETE</div>${guideMedallion(sceneIndex)}<h2 class="reward-title">Nicely played.</h2><p>${lessonTips[sceneIndex]}</p><div class="start-row">${sceneIndex<5?'<button class="primary" id="next-lesson">Next puzzle →</button>':'<button class="primary" id="finish-lessons">Play a full match →</button>'}<button class="secondary" id="all-lessons">All puzzles</button></div>`,'result match-sheet standard-sheet reward-page training-finish');if($('#next-lesson'))$('#next-lesson').onclick=()=>startLesson(sceneIndex+1);if($('#finish-lessons'))$('#finish-lessons').onclick=setup;$('#all-lessons').onclick=lessonsMenu;}
function showHint(){const expected=scene.actions.filter(a=>a.team==='S')[Math.min(state.history.filter(a=>a.type!=='end').length,scene.actions.filter(a=>a.team==='S').length-1)];if(!expected||expected.command.kind==='endTurn'){closeModal();toast('End your turn to start extraction.');return;}const action=lessonCommand(expected.command);closeModal();selectedCard=action.cardId||null;mode=action.type==='basic'?action.action:'printed';actorId=action.actorId;recompute();selectedAction=available.find(a=>{if(a.actorId!==action.actorId)return false;if(action.targetIds)return JSON.stringify([...(a.targetIds||[])].sort())===JSON.stringify([...action.targetIds].sort());if(action.targetId)return a.targetId===action.targetId&&(!action.recipientId||a.recipientId===action.recipientId);if(action.path?.length)return a.path?.length&&E.eq(a.path.at(-1),sceneIndex===0?{q:0,r:0}:action.path.at(-1));return true;})||null;if(selectedAction)focused=actionFocus(selectedAction)[0];render();toast(selectedAction?'Tap the highlighted target to act.':'Restart puzzle for original setup.');}
function handover(){modal(`<div class="eyebrow" data-user-text>PASS &amp; PLAY</div><div class="big-core" style="color:${state.activeTeam==='S'?'var(--teal)':'var(--coral)'}">◆</div><h2>${state.activeTeam==='S'?'South':'North'}, you’re up.</h2><p data-user-text>Pass the phone before revealing your hand.</p><button class="primary" id="ready">Reveal my hand →</button>`,'handover');$('#ready').onclick=()=>{closeModal();banner(state.activeTeam==='S'?'SOUTH TURN':'NORTH TURN');};}
// Shared parts of every battle result: solo, Arena, trials, rooms, account
// battles and lessons. Layout and paint live in ferry/results.css.
const resultSheet=outcome=>'result match-sheet result-sheet standard-sheet reward-page outcome-'+outcome;
const outcomeFor=seat=>state.winner===null?'draw':state.winner===seat?'win':'loss';
const outcomeTitle=outcome=>({win:'Victory!',loss:'Defeat',draw:'A draw'})[outcome];
function resultPicture(seat,mood=outcomeFor(seat)){
 const lead=E.isAssault(state)?E.general(state,seat)?.characterId:null;
 return resultScene({mood,lead,crew:E.units(state).filter(u=>u.team===seat&&!u.isGeneral).map(u=>u.characterId)});
}
// Lessons call this with the winning side. The picture always shows the player.
function celebrate(team,won){
 audio.result(won);
 return resultPicture(won?team:E.other(team),won?'win':'loss');
}
// Why the match ended, said from one seat. Pass & play names the two sides.
function outcomeReason(seat){
 const rival=E.other(seat),local=state.mode==='local',won=state.winner===seat,draw=state.winner===null;
 const side=t=>t==='S'?'South':'North',fallen=CH[E.general(state,won?rival:seat)?.characterId]?.name;
 const health=draw?'Both generals had equal health.':local?side(state.winner)+'’s general had more health.':won?'Your general had more health.':'Your rival’s general had more health.';
 switch(state.resultReason){
  case 'generalDefeated':return (local&&fallen||(won?'Rival':'Your')+' general'+(fallen?' '+fallen:''))+' has fallen.';
  case 'generalTurnCap':return 'Turn limit reached. '+health;
  case 'crewExhausted':return 'Both crews ran out of reinforcements. '+health;
  case 'concession':return local?side(E.other(state.winner))+' conceded the match.':won?'Your rival conceded.':'You conceded the match.';
  case 'twoCores':return (local?side(state.winner):won?'You':'Your rival')+' banked two cores.';
  case 'crewEliminated':return (local?side(E.other(state.winner))+'’s':won?'Your rival’s':'Your')+' last crew member fell.';
  case 'turnCap':return 'Turn limit reached. '+(draw?'Both sides banked the same number of cores.':(local?side(state.winner):won?'You':'Your rival')+' banked more cores.');
  default:return '';
 }
}
// Rooms and account battles keep their move history on the server.
function healthHTML(seat){
 const [you,rival]=[seat,E.other(seat)].map(t=>E.isAssault(state)?E.general(state,t)?.health:state.players[t]?.score);
 return Number.isFinite(you)&&Number.isFinite(rival)?resultTable('You','Rival',resultRow(E.isAssault(state)?'General health':'Cores banked',you,rival,true)):'';
}
// Only totals named by the settled receipt are shown. Nothing is estimated.
function receiptHTML(receipt){
 const rank=receipt?.ranked,xp=receipt?.generalXP?.xpGranted,earned=[];
 const points=receipt?.research?.pointsEarned
 if(Number.isSafeInteger(points)&&points>0)earned.push(earnedHTML(insignia('star'),'+'+points,'Research Points'));
 if(Number.isInteger(rank?.trophiesAfter)&&Number.isInteger(rank.change))earned.push(earnedHTML(harborMark('ranked'),(rank.change>0?'+':rank.change<0?'−':'')+Math.abs(rank.change),'Trophies',rank.trophiesAfter+' total',rank.change<0?'down':''));
 if(Number.isSafeInteger(xp)&&xp>0)earned.push(earnedHTML(CH[receipt.generalXP.generalId]?Field.crewPortrait(receipt.generalXP.generalId):insignia('star'),'+'+xp,'General XP',CH[receipt.generalXP.generalId]?.name));
 if(Number.isSafeInteger(receipt?.credit?.gold)&&receipt.credit.gold>0)earned.push(earnedHTML(insignia('gold'),'+'+receipt.credit.gold,'Gold'));
 return earned.length?`<div class="rs-earned" role="group" aria-label="Earned">${earned.join('')}</div>`:'';
}
const earnedHTML=(art,amount,label,detail='',cls='')=>`<span class="${cls}" data-user-text><i aria-hidden="true">${art}</i><b>${amount}</b> <em>${label}</em>${detail?` <small>${esc(detail)}</small>`:''}</span>`;
// The same chest the next page opens. Its contents stay sealed until then.
const earnedChestHTML=chest=>`<div class="rs-chest" data-user-text>${chestPicture(chest.faction)}<span><small>Chest ${chest.status==='opened'?'opened':'earned'}</small><b>${esc(chest.name||'Battle chest')}</b></span></div>`;
// Guest Campaign: the match is already saved on this device. Show what that
// save actually changed, then hand over to the same map or unlock page.
function campaignResult(){
 countBattle(state,'campaign:'+campaignRun)
 const last=campaignOutcome,won=!!last?.won,after=campaignCabinet.snapshot(),general=E.general(state,'S')?.characterId;
 // Only a first clear pays, and settling it moves the save by exactly two
 // revisions. Anything else means another tab wrote too, so claim no totals.
 const before=campaignBefore,exact=last?.firstClear&&before&&after.revision-before.revision===2&&Object.hasOwn(after.receipts,last.runId);
 const gained=k=>exact?Math.max(0,(k(after)||0)-(k(before)||0)):0;
 const receipt={generalXP:{generalId:general,xpGranted:gained(s=>s.generals[general]?.xp)},credit:{gold:gained(s=>s.gold)}};
 const unlocked=last?.unlockedFaction,track=campaignCabinet.campaign().tracks.find(t=>t.opponents.some(o=>o.id===last?.opponentId));
 const next=won&&!unlocked&&track?.opponents.find(o=>o.status==='ready');
 const note=!won?'Progress saved. Only the first win against each rival earns rewards.':unlocked?'Deck unlocked. Saved on this device.':
  last.firstClear?'Rival cleared.'+(next?' Next: '+next.name+'.':' Saved on this device.'):'You already earned this rival’s rewards.';
 const outcome=outcomeFor('S'),go=()=>location.replace('./campaign/#'+(unlocked?'unlock:'+unlocked:'campaign'));
 if(state.winner!==null)audio.result(won);
 modal(resultPicture('S')+'<div class="eyebrow">Campaign <span class="result-rounds">'+plural(Math.ceil(state.globalTurn/2),'round')+'</span></div><h2 class="reward-title">'+outcomeTitle(outcome)+'</h2><p class="result-reason">'+esc(outcomeReason('S'))+'</p><div class="rs-side">'+storyHTML(null)+receiptHTML(receipt)+'<p class="result-note" data-user-text>'+esc(note)+'</p><div class="modal-actions">'+(won?'':'<button class="primary" id="campaign-retry">Try again</button>')+'<button class="'+(won?'primary':'secondary')+'" id="campaign-continue">'+(unlocked?'View faction unlock':won?'Continue Campaign':'Back to Campaign')+'</button></div></div>',resultSheet(outcome));
 const back=$('#campaign-continue'),retry=!won&&$('#campaign-retry');
 const lock=value=>{back.disabled=value;if(retry)retry.disabled=value;};
 back.onclick=()=>{lock(true);go();};
 if(retry)retry.onclick=async()=>{
  lock(true);
  try{await campaignCabinet.startCampaign(last.opponentId);location.href='./?campaign=battle';}
  catch(err){lock(false);toast(err.message);}
 };
}
async function settleCollectionResult(){
 if(!collectionUI||collectionUI.authoritative||!initial?.cabinetRun||!state?.cabinetRun||initial.cabinetOwner!==collectionUI.scope)return;
 const id=initial.cabinetRun.runId,host=$('#collection-result');if(!host)return;
 try{host.textContent='Saving collection rewards…';const before=collectionUI.snapshot();await collectionUI.finish(initial,state);landingPages.clear();policyMemo=null;
 if(!host.isConnected||state.cabinetRun?.runId!==id)return;const after=collectionUI.snapshot(),gen=Object.values(initial.units).find(u=>u.team==='S'&&u.isGeneral),xp=gen?(after.generals[gen.characterId]?.xp||0)-(before.generals[gen.characterId]?.xp||0):0;
 host.replaceChildren();const info=document.createElement('p');info.textContent=(xp?('General XP +'+xp+' · '):'')+'Research Points '+after.stamps+' / '+collectionUI.catalog.rules.stampCost;host.append(info);
 if(Object.keys(after.pending).length){const button=document.createElement('button');button.className='primary';button.textContent='Claim earned copies';button.onclick=()=>campaignLink('rewards');host.append(button);}
 }catch(err){if(host.isConnected)host.textContent='Collection reward not saved: '+err.message+' Reopen the result to retry.';}
}
function result(){if(replay)return;if(state.practiceSession)return practiceMenu();if(tutorial)return finishTutorial();if(starterTrial)return starterTrialMenu();if(campaignRun){if(campaignOutcome)campaignResult();else location.replace('./campaign/#campaign');return;}if(state.boardTest)return testMenu(true);if(onlineEnabled){onlineResult();return;}
 // A stale tab or rejected final checkpoint still has a playable predecessor.
 // Never settle a result against that board. An explicit unsaved view also
 // opts out of pagehide writes, so opening a replay cannot resurrect it.
 const practice=restored&&!state.arenaRun&&!canonicalActive&&!scene&&!replay;
 if(practice){
  const problem=save();
  if(problem)return showSaveProblem(problem,result,true);
 }
 if(arena.showResult())return;
 const local=state.mode==='local',seat=local&&state.winner||viewTeam(),outcome=outcomeFor(seat),rounds=Math.ceil(state.globalTurn/2);
 const title=local&&state.winner?(seat==='S'?'South':'North')+' wins!':outcomeTitle(outcome),settled=settleMatchRecord();
 const showRecord=practice&&state.mode==='solo';
 if(state.winner!==null)audio.result(outcome==='win');
 if(outcome==='win'&&!local&&!state.cabinetRun&&fallenGeneralHex()){
  if(showRecord&&state.botOpponentId&&savePracticeResult(state,initial)!=='failed')countBattle(state,'solo:'+X.soloRecordId(state,initial))
  showFinalTile('General Assault',outcomeReason(seat),rematch,()=>welcome('battle'),true)
  return
 }
 modal(resultPicture(seat)+'<div class="eyebrow">'+(E.isAssault(state)?'General Assault':'Core Heist')+' <span class="result-rounds">'+plural(rounds,'round')+'</span></div><h2 class="reward-title">'+title+'</h2><p class="result-reason">'+esc(outcomeReason(seat))+'</p><div class="rs-side">'+storyHTML(showRecord?null:settled)+(showRecord?'<div id="practice-record" aria-live="polite"></div>':'')+(state.cabinetRun?'<div id="collection-result" aria-live="polite"></div>':'')+'<div class="start-row"><button class="primary" id="rematch">Rematch</button><button class="secondary" id="again">New match</button><button class="secondary" id="watch" aria-label="Watch replay">Replay</button><button class="secondary" id="result-home" aria-label="Main menu">Menu</button></div></div>',resultSheet(outcome));$('#rematch').onclick=rematch;$('#again').onclick=setup;$('#watch').onclick=startReplay;$('#result-home').onclick=()=>welcome('battle');if(showRecord)showPracticeRecord(settled);
 if(restored&&state.cabinetRun)void settleCollectionResult();
}
// A record may still be queued behind another tab. Only show confirmed totals.
// Keep the original slot so a late completion cannot change the next match.
function showPracticeRecord(settled){
 const slot=$('#practice-record'),checkpoint=practiceBytes;
 const failed=()=>{
  slot.innerHTML='<button class="secondary">Record not saved · Retry</button>';
  slot.firstElementChild.onclick=()=>{
   if(checkpoint!==practiceBytes||!practiceStillCurrent())return toast('Save changed. Reload to see the current battle.');
   showPracticeRecord(settleMatchRecord());
  };
 };
 if(state.botOpponentId){
  if(savePracticeResult(state,initial)==='failed')failed();
  else {countBattle(state,'solo:'+X.soloRecordId(state,initial));slot.replaceChildren();}
  return;
 }
 const show=saved=>{if(saved)slot.innerHTML=recordHTML(saved);else failed();};
 if(settled?.pending)settled.pending.then(show);else show(settled);
}
function practiceStillCurrent(){
 try{const slot=practiceSlot();return !!slot&&practiceKey===scopedKey(SAVE)&&!!practiceBytes&&localStorage.getItem(slot)===practiceBytes;}
 catch{return false;}
}
// A finished solo match against the bot counts once towards the local record (wins, streak, title). Lessons, pass & play and friend rooms do not.
function settleMatchRecord(){
 if(state.botOpponentId||state.boardTest||onlineEnabled||tutorial||scene||replay||!restored||state.phase!=='ended'||state.mode!=='solo')return null;
 if(state.arenaRun&&!arena.current(state))return null;
 // All solo modes share the device record, even if their board slots differ.
 const id=X.soloRecordId(state,initial);
 let res;
 try{res=X.saveSoloRecord(localStorage,state,id,state.arenaRun?undefined:practiceSlot());}catch{return null;}
 if(!res)return null;
 const board=state;
 const update=saved=>{if(saved){record=saved.record;countBattle(board,'solo:'+id);if(saved.changed)renderProfileChip();}};
 if(res.pending)res.pending.then(update);else update(res);
 return res;
}
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const resultRow=(label,a,b,main)=>`<div class="rs-row${main?' main':''}" role="row"><span role="rowheader">${label}</span><b role="cell" class="${a>b?'lead':''}">${a}</b><b role="cell" class="${b>a?'lead':''}">${b}</b></div>`;
const resultTable=(you,rival,rows)=>`<div class="rs-table" role="table" aria-label="Match summary"><div class="rs-head" role="row"><span role="columnheader"></span><span role="columnheader">${you}</span><span role="columnheader">${rival}</span></div>${rows}</div>`;
// Summary table (general health or cores first, then what each side did), the standout crew member, and the record line.
function storyHTML(settled){const A=E.isAssault(state),local=state.mode==='local',score=t=>A?E.general(state,t).health:state.players[t].score;let story=null;try{story=X.matchStory(E,initial,state.history);}catch{}
 const T=story?.teams,busyMatch=T&&(T.S.damage||T.N.damage||T.S.cards||T.N.cards);
 let html=resultTable(local?'South':'You',local?'North':'Rival',resultRow(A?'General health':'Cores banked',score('S'),score('N'),true)+(busyMatch?resultRow('Damage dealt',T.S.damage,T.N.damage)+resultRow('Knockouts',T.S.kos,T.N.kos)+resultRow('Cards played',T.S.cards,T.N.cards):''));
 const star=story?.mvp[local&&state.winner==='N'?'N':'S'],u=star&&state.units[star],s=star&&story.units[star];
 if(u&&s)html+=`<div class="rs-mvp"><i aria-hidden="true">${Field.crewPortrait(u.characterId)}</i><span><small>Standout crew</small><b>${esc(CH[u.characterId].name)}</b></span><em>${[s.damage?s.damage+' damage':'',s.kos?plural(s.kos,'KO'):'',s.healed?s.healed+' healed':''].filter(Boolean).map(t=>'<strong>'+t.replace(/^\d+/,'<var>$&</var>')+'</strong>').join(' ')}</em></div>`;
 return html+recordHTML(settled);}
function recordHTML(settled){
 let html='';
 const totals=settled?.record||record;
 if(settled?.dailyWin)html+=`<div class="rs-daily">Daily battle won${totals.daily.streak>1?` · ${totals.daily.streak}-day streak`:''}</div>`;
 if(settled){const r=X.rank(totals);html+=`<div class="rs-record${settled.rankUp?' up':''}" data-user-text><span class="rs-rank"><i class="rs-medal rank" aria-hidden="true"></i>${settled.rankUp?'New title: ':''}${esc(r.name)}</span><span class="rs-wins"><i class="rs-medal wins" aria-hidden="true"></i>${plural(totals.wins,'win')}</span>${totals.streak>1?`<span class="rs-streak"><i class="rs-medal streak" aria-hidden="true"></i>${totals.streak} in a row${settled.bestStreak?' · best yet':''}</span>`:r.next?`<span>${plural(r.toNext,'win')} to ${esc(r.next)}</span>`:''}</div>`;}
 return html;}
// Today's daily battle: fixed decks, map, bot level and dice for everyone.
function startDaily(){const d=X.daily(C,X.dayKey()),deck=id=>structuredClone(C.assaultPresets.find(p=>p.id===id));setupObjective='assault';start({south:deck(d.south),north:deck(d.north),mapId:d.mapId,objective:'assault',mode:'solo',difficulty:d.difficulty,firstTeam:'S',seed:d.seed,daily:d.key});}
function dailyHTML(){const key=X.dayKey(),d=X.daily(C,key),s=X.dailyStatus(record,key),you=C.assaultPresets.find(p=>p.id===d.south),rival=C.assaultPresets.find(p=>p.id===d.north),side=(p,t)=>`<span class="daily-side ${p.faction}">${inkIcon(factionIcon(p.faction),18)}<b>${esc(p.name.split('·').pop().trim())}</b><small>${t}</small></span>`;
 return `<section class="daily-card${s.won?' won':''}" aria-label="Daily battle"><div class="daily-top"><span class="daily-tag">Daily battle</span><span class="daily-streak">${s.won?'Won today':s.streak?s.streak+'-day streak':'New every day'}</span></div><div class="daily-vs">${side(you,'You')}<i aria-hidden="true">vs</i>${side(rival,d.difficulty==='hard'?'Hard bot':'Normal bot')}</div><button class="${s.won?'secondary':'primary'}" data-daily>${s.won?'Play again':'Play today’s battle'} →</button></section>`;}
document.addEventListener('click',e=>{if(e.target.closest?.('[data-daily]'))startDaily();});
// Same decks, arena, difficulty and first turn as the match that just ended, rebuilt from its opening position.
function rematch(){
 function options(){
  const deck=t=>{
   const d={id:t==='S'&&initial.localCollectionRun?.deckId||'rematch-'+t,name:'Rematch',
    characters:[...initial.players[t].characterIds],commonCards:Object.values(initial.cardInstances)
     .filter(c=>c.owner===t&&E.CA[c.definitionId]?.kind==='common').map(c=>c.definitionId)};
   E.validateDeck(d,{size:initial.objective==='assault'?4:3});
   if(E.factionOf(d)!==initial.players[t].faction)throw Error('Invalid rematch faction');
   return d;
  };
  return {rematch:true,familyVersion:initial.familyVersion??0,practiceOnly:!initial.cabinetRun,
   localCollection:initial.collectionRules?.kind==='friend-collection',south:deck('S'),north:deck('N'),
   mapId:initial.mapId,objective:initial.objective,mode:initial.mode,difficulty:initial.difficulty,firstTeam:initial.firstTeam,
   ...(initial.botOpponentId?{practiceOnly:true,botOpponentId:initial.botOpponentId}:{}),
   ...(state.daily===X.dayKey()?{daily:state.daily,seed:X.daily(C,state.daily).seed}:{})};
 }
 try{
  if(!E.compatibleContent(initial)||state.familyVersion!==initial.familyVersion||state.contentHash!==initial.contentHash)return setup();
  const o=initial.familyVersion===undefined&&E.C.familyVersion===1?E.withLegacy(options):options();
  setupObjective=o.objective;start(o);
 }catch{setup();}
}
function downloadReplay(){
 if(onlineEnabled||scene||tutorial||replay||starterTrial||campaignRun||state.boardTest)return toast('Replay export unavailable here.');
 try{downloadFile(encodeReplay(initial,state));}catch{toast('Only compatible fixed-stat matches can be exported.');}
}
function watchHistory(file,back){
 // Keep the live board and its undo cursor outside the imported timeline.
 // Returning to the library must not run closeModal's bot scheduler.
 const prior={state,initial,log,lastUndo,restored,scene,setupObjective,recap};
 ticket++;clearTimeout(botTimer);busy=false;hideRecap();hideCaption();
 scene=null;lastUndo=null;restored=false;log=[];recap=null;
 replay={...file,index:0};initial=file.initial;state=structuredClone(initial);setupObjective=state.objective;
 Object.defineProperty(replay,'returnToHistory',{value:()=>{
  ({state,initial,log,lastUndo,restored,scene,setupObjective,recap}=prior);
  replay=null;clearSelection();drawTiles();back();render();
 }});
 clearSelection();drawTiles();closeModal();
}
function startReplay(){if(onlineEnabled){toast("Online replay unavailable.");return;}const saved={state:structuredClone(state),initial:structuredClone(initial),log:[...log]};// Retain the existing outcome and its handlers without settling a second time.
 const outcome=state.phase==='ended'&&$('#modal-root .result')?$('#modal-root').firstElementChild:null;
 replay={...saved,commands:[...state.history],index:0,outcome};state=structuredClone(initial);clearSelection();drawTiles();closeModal();render();}
function replayStep(i){
 if(!replay||i<0||i>replay.commands.length)return;
 const previous=state,forward=i===replay.index+1;
 Action.reset();Combat.reset();Pond.clear();Crew.clear();$('#effects').replaceChildren();$('#route').replaceChildren();Field.clearRoute();
 // Tutorial return snapshots copy replay data, never its transient cursor.
 if(!replay.seek)Object.defineProperty(replay,'seek',{value:X.replayCursor(E,replay.initial,replay.commands)});
 state=replay.seek(i);
 const rb=document.activeElement?.id;
 replay.index=i;render();
 if(rb==='rb-prev'||rb==='rb-next'){
  const target=$('#'+rb);
  (target?.disabled?$(rb==='rb-prev'?'#rb-next':'#rb-prev'):target)?.focus({preventScroll:true});
 }
 if(forward){
  Ult?.played(previous,state);
  const a=replay.commands[i-1];animK=1;
  if(settings.motion&&!document.body.classList.contains('reduced-motion')){
   animateCommand(a,previous,state,null);if(a.type==='deploy')deployFx(a);
  }else{
   followWalk(a,previous,state)?.reach(Infinity);
   if(Combat.enabled())Combat.picture(Spells.forOrder({command:a,prev:previous,next:state,E,xy}));
   // Show static numbers without the live command's audio or bank announcement.
   if(Combat.enabled())Combat.tally(state.events,e=>{const p=e.position||E.entity(state,e.unitId)?.position;return p&&xy(p);});
  }
 }
}
function leaveReplay(){if(!replay)return;Action.reset();Combat.reset();Pond.clear();Crew.clear();$('#effects').replaceChildren();$('#route').replaceChildren();if(replay.returnToHistory)return replay.returnToHistory();const outcome=replay.outcome;
 ({state,initial,log}=replay);replay=null;drawTiles();closeModal();render();
 if(outcome){
  clearTimeout(botTimer);syncBattleAccess(true);$('#modal-root').replaceChildren(outcome);
  $('#watch')?.focus({preventScroll:true});
 }
}
function replayWhat(a){if(!a)return 'Start of match';if(a.type==='ultimateSignal')return Ult.describe(a);if(a.type==='deploy'&&replay){const before=replay.commands.slice(0,replay.index-1).filter(c=>c.type==='deploy'&&c.unitId===a.unitId).length,u=state.units[a.unitId];return (before?'Redeploy ':'Deploy ')+(u?CH[u.characterId].name:'crew');}if(a.type==='end'){
 // End orders don't store a team. Count prior switches, including when
 // the last end reaches the turn cap without switching the active seat.
 const turns=replay.commands.slice(0,replay.index-1).filter(c=>c.type==='end').length;
 const first=replay.initial.activeTeam;
 return ((turns%2?E.other(first):first)==='N'?'North':'South')+' ends the turn';
}if(a.type==='cycle')return 'Cycle a card';if(a.type==='concede')return 'Concede';try{return describe(a);}catch{return a.type==='deploy'?'Deploy':a.type==='play'?'Play a card':'Order';}}
function renderReplayBar(){let b=$('#replay-bar');document.body.classList.toggle('replaying',!!replay);arrangeBattle();if(!replay){b?.remove();return;}if(!b){b=document.createElement('div');b.id='replay-bar';b.setAttribute('role','toolbar');b.setAttribute('aria-label','Replay controls');$('#app').append(b);}const n=replay.commands.length,i=replay.index;b.innerHTML=`<button class="secondary" id="rb-prev" ${i===0?'disabled':''} aria-label="Previous command"><svg class="replay-carving" viewBox="0 0 36 32" aria-hidden="true"><g transform="translate(36 0) scale(-1 1)"><path d="M4 11.5H18V3l14 13-14 13v-8H4Z" stroke="#6c431a" stroke-width="2.7" fill="#f6ce79" stroke-linejoin="round"/><path d="M7 14h14V9l7 7" fill="none" stroke="#fff1bb" stroke-width="2.1" stroke-linecap="round"/></g></svg></button><span class="rb-text" aria-live="polite"><b>Command ${i} of ${n}</b><small>${esc(replayWhat(replay.commands[i-1]))}</small></span><button class="primary" id="rb-next" ${i===n?'disabled':''} aria-label="Next command"><svg class="replay-carving" viewBox="0 0 36 32" aria-hidden="true"><g><path d="M4 11.5H18V3l14 13-14 13v-8H4Z" stroke="#6c431a" stroke-width="2.7" fill="#f6ce79" stroke-linejoin="round"/><path d="M7 14h14V9l7 7" fill="none" stroke="#fff1bb" stroke-width="2.1" stroke-linecap="round"/></g></svg></button><button class="secondary" id="rb-leave" aria-label="Exit replay">Exit replay</button>`;$('#rb-prev').onclick=()=>replayStep(i-1);$('#rb-next').onclick=()=>replayStep(i+1);$('#rb-leave').onclick=leaveReplay;}
function replayMenu(){modal(`<div class="eyebrow">MATCH REPLAY</div><h2 style="margin-top:12px">Review orders</h2><p class="log-count">Command ${replay.index} of ${replay.commands.length}</p><progress class="log-progress" aria-label="Replay position" max="${Math.max(1,replay.commands.length)}" value="${replay.index}"></progress><div class="replay-controls"><button id="prev" class="secondary" ${replay.index===0?'disabled':''}>← Previous</button><button id="next" class="primary" ${replay.index===replay.commands.length?'disabled':''}>Next →</button></div><div class="modal-actions"><button id="view-replay" class="secondary">Back to the board</button><button id="leave-replay" class="secondary">Exit replay</button></div>`);$('#prev').onclick=()=>{replayStep(replay.index-1);replayMenu();};$('#next').onclick=()=>{replayStep(replay.index+1);replayMenu();};$('#view-replay').onclick=closeModal;$('#leave-replay').onclick=leaveReplay;}
// Saved journals store the south crew as "Your crew", including in pass-and-play.
// Interpret the old labels at display time without rewriting the player's save.
function journalSide(team){
 if(!onlineEnabled&&state.mode==='local')return team==='S'?'South crew':'North crew';
 return team===viewTeam()?'Your crew':'Rival crew';
}
function journal(){
 const turns=[];
 const marker=/^—— (Your crew|Rival crew) · turn (\d+) ——$/;
 const first=Math.max(0,log.length-100);
 let turn={team:onlineEnabled?null:initial.activeTeam,number:1,orders:[]};
 for(let i=0;i<log.length;i++){
  const line=String(log[i]),match=marker.exec(line);
  if(match){
   if(turn.orders.length)turns.push(turn);
   turn={team:match[1]==='Your crew'?'S':'N',number:match[2],orders:[]};
  }else if(i>=first){
   const order=line.replace(/^(North|South) · /,(_,side)=>side[0]===turn.team?'':journalSide(side[0])+' · ')
    .replace(/^(Your crew|Rival crew) /,(_,crew)=>journalSide(crew==='Your crew'?'S':'N')+' ');
   turn.orders.push(order);
  }
 }
 if(turn.orders.length||log.length)turns.push(turn);
 const entries=turns.reverse().map(({team,number,orders})=>{
  const heading=team?journalSide(team)+' · Turn '+number:'Earlier orders';
  return `<section class="journal-turn"><h3 data-user-text class="journal-band ${team===viewTeam()?'allied':''}">${heading}</h3>
   ${orders.length?orders.map(t=>`<div class="journal-entry" data-user-text>${esc(t)}</div>`).join(''):'<p class="journal-empty">No orders this turn yet.</p>'}</section>`;
 }).join('');
 modal(`${closeButton()}<h2 data-user-text class="book-banner">Match journal</h2>
  <div class="journal-list">${entries||'<p class="journal-empty">No orders recorded yet.</p>'}</div>`,'match-sheet journal-sheet');
 wireClose();
}
function startBoardTest(){
 clearTimeout(botTimer);ticket++;busy=false;botFresh=true;botRush=false;
 hideRecap();recap=null;lastUndo=null;setupObjective='assault';
 state=createBoardTest();initial=structuredClone(state);log=[];restored=false;
 clearSelection();drawTiles();closeModal();
 $('#save-status').textContent='Test battle';
 // The exhibition keeps the current command surface unobstructed.
}
function testMenu(ended=false){
 if(!ended&&Field.enabled()){
  showRopePause({kind:'Test battle',status:'Deployment energy refunded',resumeId:'resume-test',resumeLabel:'Back to game',menuId:'main-menu',canConcede:false});
  $('#resume-test').onclick=closeModal;
  $('#reset-test').onclick=()=>location.reload();
  $('#main-menu').onclick=()=>location.replace(location.pathname);
  return;
 }
 modal((ended?'':closeButton())+'<div class="sheet-heading panel-band"><h2>Test battle</h2></div>'+
  '<p class="panel-note" data-user-text>'+(ended?(state.winner==='S'?'Victory!':'Battle over'):'Deployment energy is refunded. Your saved match is safe.')+'</p>'+
  (ended?'':'<button id="resume-test" class="primary pause-resume">Back to game</button>')+
  '<div class="pause-links"><button id="reset-test" class="secondary">Restart test</button><button id="main-menu" class="secondary">Main menu</button></div>');
 if(!ended)$('#resume-test').onclick=closeModal;
 $('#reset-test').onclick=()=>location.reload();
 $('#main-menu').onclick=()=>location.replace(location.pathname);
}
function menu(){if(state.practiceSession)return practiceMenu();if(starterTrial)return starterTrialMenu();if(campaignRun)return campaignMenu();if(state.boardTest)return testMenu(state.phase==='ended');if(onlineEnabled&&onlineView?.state){onlineMenu();return;}if(tutorial){tutorialMenu();return;}if(replay){replayMenu();return;}const extra=`${pocket.matches?'<button id="fit-board" class="secondary">Enlarge board</button>':''}<button id="rules-menu" class="secondary" aria-label="How to play">Rules</button><button id="new-match" class="secondary">New match</button>${scene?'<button id="hint" class="secondary">Show hint</button><button id="reset-lesson" class="secondary">Restart puzzle</button>':'<button id="review" class="secondary" aria-label="Watch replay">Replay</button><button id="export" class="secondary">Export replay</button>'}${savedGame&&scene?'<button id="restore-match" class="secondary">Resume saved match</button>':''}`;const problem=save();
 showRopePause({kind:scene?'Puzzle':'Practice',status:scene?'Guided puzzle':problem?.status||'Saved on this device',note:scene?'Puzzle progress is separate from your saved battle.':problem?.note||'Match saves automatically on this device.',resumeId:'return-game',menuId:'main-menu',concedeId:'concede',canConcede:!scene&&state.phase!=='ended',progressSaved:!scene&&restored&&!problem,extra});
 $('#return-game').onclick=closeModal;if($('#fit-board'))$('#fit-board').onclick=()=>{closeModal();setBoardFocus(true)};$('#new-match').onclick=()=>leaveAfterSave(()=>{if(restored&&state.phase!=='ended'&&!scene)confirmNew();else setup();});$('#rules-menu').onclick=help;$('#main-menu').onclick=()=>leaveAfterSave(()=>welcome('battle'));if(scene){$('#hint').onclick=showHint;$('#reset-lesson').onclick=()=>startLesson(sceneIndex);if($('#restore-match'))$('#restore-match').onclick=()=>{scene=null;({state,initial,log}=structuredClone(savedGame));drawTiles();closeModal();};}else{$('#export').onclick=downloadReplay;$('#review').onclick=startReplay;if($('#concede'))$('#concede').onclick=()=>confirmConcede(()=>commit(state.mode==='solo'?{type:'concede',team:'S'}:{type:'concede'},true));}}
function confirmNew(){modal(`<h2>Start a fresh match?</h2><p>Your current match will be replaced when you start a new one.</p><div class="modal-actions"><button class="primary" id="continue-new">Choose a crew →</button><button class="secondary" id="keep-playing">Keep playing</button></div>`);$('#continue-new').onclick=setup;$('#keep-playing').onclick=closeModal;}
$$('[data-basic]').forEach(el=>el.onclick=()=>selectBasic(el.dataset.basic));
$('#thaw-command').onclick=selectThaw;$('#general-command').onclick=selectGeneral;{const ta=$('.top-actions'),tt=$('#threat-toggle');if(ta&&tt)ta.insertBefore(tt,$('#sound'));}$('#threat-toggle').onclick=()=>{if(shut('more'))return;settings.threat=!settings.threat;if(tutorial?.step)lessonInput('eye');else saveSettings();highlight();toast(settings.threat?'Estimated reach\nMove + Attack':'Reach hidden','threat');};
document.addEventListener('keydown',e=>{if(!document.body.classList.contains('board-focus'))return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();setBoardFocus(false);$('#board-zoom')?.focus({preventScroll:true});}else if(e.key==='Tab'){const items=[...$('.board-wrap').querySelectorAll('button:not([hidden]),[tabindex="0"]')].filter(x=>x.getBoundingClientRect().width&&getComputedStyle(x).display!=='none'),i=items.indexOf(document.activeElement);e.preventDefault();e.stopImmediatePropagation();items[(i+(e.shiftKey?-1:1)+items.length)%items.length]?.focus();}});
let boardPan=null,boardDragged=false;$('#board').addEventListener('pointerdown',e=>{boardPan=document.body.classList.contains('board-focus')?{x:e.clientX,y:e.clientY}:null;boardDragged=false;},true);$('#board').addEventListener('pointermove',e=>{if(boardPan&&Math.hypot(e.clientX-boardPan.x,e.clientY-boardPan.y)>8)boardDragged=true;},true);$('#board').addEventListener('click',e=>{if(boardDragged){e.preventDefault();e.stopImmediatePropagation();}boardPan=null;boardDragged=false;},true);
$('#board-zoom').onclick=()=>setBoardFocus(!document.body.classList.contains('board-focus'));$('#confirm').onclick=()=>{if(!selectedAction)return;if((state.collectionRules||state.mantle)&&BE.isVariant(selectedAction)&&humanTurn()){showOrderSheet([selectedAction],'Choose evolution');return;}const a=selectedAction.unitId||selectedAction.actorId;commit(selectedAction);requestAnimationFrame(()=>requestAnimationFrame(()=>{const now=document.activeElement;if(!now||now===document.body)($(a?'[id="unit-'+a+'"]':'#end-turn')||$('#end-turn'))?.focus({preventScroll:true});}));};if($('#cycle-side'))$('#cycle-side').onclick=cycleTap;$('#undo').onclick=()=>{if(onlineEnabled||shut('more')||lastUndo?.after!==state||!humanTurn())return;({state,log}=lastUndo);if(tutorial){tutorial.events.pop();saveTutorial()}lastUndo=null;Combat.reset();clearSelection();render();save();toast('Last command undone.','undo');};$('#cancel').onclick=()=>{const back=selectionHome();clearSelection();render();refocus(back);};$('#end-turn').onclick=e=>{endTurnFocus=e.detail===0&&document.activeElement===e.currentTarget;chooseEndOrder();};$('#rival-skip').onclick=()=>{botRush=true;renderSkip();if(botGo){clearTimeout(botTimer);botGo();}};$('#turn-recap').onclick=()=>{hideRecap();journal();};$('#cycle').onclick=cycleTap;if($('#cycle-selected'))$('#cycle-selected').onclick=()=>{if(!selectedCard)return;const t=state.activeTeam,before=[...state.players[t].hand];commit({type:'cycle',cardId:selectedCard});focusDrawn(t,before);};$('#help').onclick=help;$('#menu').onclick=menu;$('#home').onclick=menu;$('#sound').onclick=()=>{settings.sound=!settings.sound;applySettings();sound();};$('#journal-toggle').onclick=journal;
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const ws=$('.wb-sheet:not([hidden])');if(ws){ws.querySelector('.wb-sheet-close')?.click();return;}if(modalOpen&&$('[data-close]'))$('[data-close]').click();else if(!modalOpen){const back=cycleMode?'#cycle-side':selectionHome();cycleMode=false;clearSelection();render();refocus(back);}}if(e.key==='Enter'&&!modalOpen&&e.target===document.body&&selectedAction){if((state.collectionRules||state.mantle)&&BE.isVariant(selectedAction))showOrderSheet([selectedAction],'Choose evolution');else commit(selectedAction);}
 if(modalOpen&&e.key==='Tab'&&!$('.wb-sheet:not([hidden])')){
  // An open settings panel covers Home. Keep both tab directions inside
  // the panel so the hidden dock and sign-in controls cannot take focus.
  const panel=$('#modal-root :is(.art-settings,.secondary-settings)[open] .home-ill-menu-panel');
  const scope=panel||$('#modal-root');
  const focusable=[...scope.querySelectorAll('button,select,input,textarea,[href],summary,[tabindex]')]
   .filter(x=>!x.matches(':disabled')&&x.getClientRects().length&&x.tabIndex>=0&&!x.closest('[hidden],[inert]'));
  if(!focusable.length)return;
  const index=focusable.indexOf(document.activeElement);
  if(index<0||index===(e.shiftKey?0:focusable.length-1)){
   e.preventDefault();
   (e.shiftKey?focusable.at(-1):focusable[0]).focus();
  }
 }
});
window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save();});
const warmDetailIntent=e=>{const a=e.target.closest?.('[data-def-info],[data-card-info],[data-slot-card],[data-peek],[data-lineup-info],[data-hero],[data-unit-info],[data-return-inspect],[data-crew],#tokens .unit,#building-tokens .building');if(!a)return;const d=a.dataset,id=d.defInfo||d.cardInfo||d.slotCard||d.peek||d.lineupInfo||d.hero||d.unitInfo||state.units[d.returnInspect||d.crew||a.id.replace(/^unit-/,'')]?.characterId||state.buildings?.[d.buildingId]?.characterId;warmRegalDetail(id);};document.addEventListener('pointerdown',warmDetailIntent,true);document.addEventListener('focusin',warmDetailIntent,true);
// Card info, v2 (owner request: richer than plain lines). The card stands on a faction-lit stage with its cost hex and type
// ribbon; its rule is set large on paper with the numbers picked out; cost, target and caster are plaques, not sentences.
function inspectCard(id){return lessonView(drawInspectCard,id)}
function drawInspectCard(id){
 const instance=state.cardInstances[id],d=cardDef(id);if(!instance||!d||!state.players[instance.owner]?.hand.includes(id))return;
 const team=instance.owner,owner=d.kind==='signature'?state.units[team+':'+d.actor]:null,cost=handEnergyCost(d,team,id),fac=factionOfDef(d),building=d.effect.handler==='build'?CH[d.effect.buildingId]:null;
 const who=owner?esc(CH[d.actor].name):'',reach=cardReach(d),energy=state.players[team].energy,paid=state.deploymentMode==='paid',out=!!owner&&!owner.position,gone=out&&paid&&owner.deployments>=2,crew=E.units(state).filter(u=>u.team===team&&!u.isGeneral).slice(0,4);
 const notes=(gone?ciNote('bad',robot(d.actor,team,40),`<b>${who} is permanently out.</b> This card can only be cycled.`):out?ciNote('warn card-owner-price',robot(d.actor,team,40),paid?`<b>${who} is ${owner.deployments?'knocked out':'in reserve'}.</b> Deploy ${who}: <b>${E.deployCost(state,owner)} energy</b>, then cast this card.`:`<b>${who} is out.</b> ${esc(returnLabel(owner))}. Cast this once ${who} is back.`):'')
  +(energy<cost?ciNote('warn',inkIcon('energy',24),`<b>Not enough energy.</b> You have ${energy}; this card costs ${cost}.`):'');
 modal(paintedPopup({guided:!!stage()?.inspectId,id:d.id,title:d.name,frame:inspectorFace(d,team,cost),rarity:rarityLabel('card',d.id),rarityBadge:rarityBadge('card',d.id),rule:ciNums(linkify(shownText(d))),cost,printedCost:d.energy,owner:owner?CH[d.actor].name+' only':'Any crew',target:reach?.long??'',notes,
 extra:building?`<p><strong>Builds ${esc(building.name)}</strong> · ${instance.training?.stats?.['building.maxHealth']??building.maxHealth} HP</p>`+(building.fort?'':`<p>${ciNums(linkify(displayBuilding(building).text))}</p>`):''}),'painted-inspector battle-peek');wireClose();
}
// Numbers in a rule stand out; tags and entities from the keyword pass are left alone.
const ciNums=html=>html.replace(/(<[^>]+>|&[#\w]+;)|([+−]?\d+)/g,(m,keep,n)=>keep||`<b class="ci-n">${n}</b>`);
const ciFact=(cls,ico,label,value,note='')=>`<li class="ci-fact ${cls}"><i aria-hidden="true">${ico}</i><small>${label}</small><b>${value}</b>${note?`<em>${note}</em>`:''}</li>`;
const ciNote=(cls,ico,html)=>`<p class="ci-note ${cls}" data-user-text><i aria-hidden="true">${ico}</i><span>${html}</span></p>`;
// Delegate gestures so re-renders do not lose press-and-hold inspection.
// Radio groups follow the standard pattern: arrow keys move and select, focus follows the new choice after a redraw.
function installRadioKeys(){document.addEventListener('keydown',e=>{const r=e.target.closest?.('[role=radio],[role=tab]'),tab=r?.getAttribute('role')==='tab',g=r?.closest(tab?'[role=tablist]':'[role=radiogroup]');if(!g||g.matches('.crew-pager-tabs')||!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;const all=[...g.querySelectorAll(tab?'[role=tab]:not([disabled])':'[role=radio]:not([disabled])')],i=all.indexOf(r),n=e.key==='Home'?all[0]:e.key==='End'?all.at(-1):all[(i+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1)+all.length)%all.length];if(!n)return;e.preventDefault();const key=[...n.attributes].filter(a=>a.name.startsWith('data-')).map(a=>`[${a.name}="${CSS.escape(a.value)}"]`).join('');n.click();requestAnimationFrame(()=>(document.querySelector((tab?'[role=tab]':'[role=radio]')+key)||n).focus?.());},true);}
let dropChoice=null;
function dragPlan(el){
 if(el.dataset.deploy&&modalOpen)closeModal();
 if(!humanTurn())return;
 if(cycleMode){if(!el.dataset.card)return;cycleMode=false;render()}
 const before=state,side=state.activeTeam;
 let card=el.dataset.card||el.closest('[data-inspect-card]')?.dataset.inspectCard;
 const id=el.dataset.deployPick||el.dataset.deploy||el.dataset.actor||el.dataset.crew||(el.id.startsWith('unit-')?el.id.slice(5):null);
 const unit=state.units[id];
 if(id&&(!unit||unit.team!==side))return;
 const deploy=id&&!unit.position;
 if(!deploy&&id&&selectedCard&&(!actorId||actorId===id))card=selectedCard;
 const def=card&&cardDef(card);
 if(!id&&!def)return;
 const who=id||(card===selectedCard&&actorId)||null;
 const request=deploy?{mode:'deploy',actorId:id}:def?{mode:'printed',cardId:card,actorId:who}:{mode:'step',actorId:id};
 const orders=req=>BE.battleOrders(E,state,req).filter(guidedOrder);
 const legal=orders(request);
 if(!deploy&&!def)legal.push(...orders({mode:'jab',actorId:id}),...FamilyHUD.extraOrders(E,state,id));
 const at=p=>legal.filter(a=>actionFocus(a).some(v=>E.eq(v,p)));
 const owner=p=>def&&!who&&legal.some(a=>a.actorId===E.at(state,p)?.id);
 const rivals=new Set(E.combatants(state).filter(u=>u.position&&u.team!==side).map(u=>E.key(u.position)));
 const art=def?orderCard(def,handEnergyCost(def,side,card),rarityLabel('card',def.id),BE.trainedLevel(state.cardInstances[card])):robot(unit.characterId,unit.team,66);
 const edges=legal.flatMap(a=>FamilyHUD.sites(E,state,a)||[]).filter(p=>!E.cells(state).some(h=>E.eq(h,p)));
 const cells=FamilyHUD.extend(E.cells(state),edges),sites=new Map();
 if(edges.length){FamilyHUD.edgeTiles(state,$('#tiles'),edges,xy);Field.previewShelf(true);}
 for(const p of cells)if(at(p).length||owner(p)){
  const key=E.key(p);sites.set(key,rivals.has(key)?'coral':'aqua')
 }
 // Any card in the hand can go into Cycle, playable or not.
 const pool=()=>$('#cycle-side').getBoundingClientRect();let on=false,away=false;
 const tray=el.dataset.card&&canCycle(state.players[side])?{
  center(){const r=pool(),u=r.width/30;return {x:r.right-44*u,y:r.top+58*u}},
  // Only the strip itself. Opening never widens it, so every slot, the last one
  // included, can take its card back. Picking a card up by its edge is not a trade.
  over(x,y,from){
   const r=pool(),u=r.width/30,edge=r.right-36*u;
   if(x<edge-4*u)away=true;
   return on=y>=r.top&&x>(on?edge-4*u:away?edge:Math.max(edge,Math.min(from+22*u,r.right-10*u)))
  },
  drop(){
   if(!humanTurn()||state!==before||!canCycle(state.players[side]))return;
   const hand=[...state.players[side].hand];carried(card);
   commit({type:'cycle',cardId:card});focusDrawn(side,hand)
  }}:null;
 return {art,cells,tray,allowed:p=>sites.has(E.key(p)),preview:key=>{Field.dragColors(sites,key);aimAt('drag',key,key&&sites.has(key)&&!deploy?legal.filter(a=>actionFocus(a).some(v=>E.key(v)===key)):null)},
  clearPreview:()=>{Field.dragColors(null,null);aimAt('drag',null);if(edges.length)highlight()},drop(p){
  if(!humanTurn()||state!==before||state.activeTeam!==side)return;
  if(def&&refuseMoveCard(card))return;
  const options=at(p);
  if(!options.length&&!owner(p)){
   toast(!legal.length?(def?'No available play for '+def.name+'.':'This unit cannot act here.'):'Drop on a highlighted tile.');return
  }
  const gate=selectedCard===card?firstBuildHex:null;
  clearSelection();
  if(deploy){mode='deploy';actorId=id}
  else if(def){
   mode='printed';selectedCard=card;firstBuildHex=gate;
   if(owner(p)&&(!options.length||def.actor==='anyFriendly'&&options.every(a=>a.actorId!==E.at(state,p)?.id))){
    chooseActor(E.at(state,p).id);return
   }
   const actors=[...new Set(options.map(a=>a.actorId))];
   if(actors.length>1){
    dropChoice={card,p,actors};recompute();render();toast('Choose who plays '+def.name+'.');return
   }
   actorId=actors[0]||who
  }else{actorId=id;mode=['ownedBrambleMove','mantleOrder'].includes(options[0].type)?'step':options[0].action}
  recompute();pickHex(p)
 }}
}

function installHoldInspection(){
 let pending=null,consumed=null;
 const resolve=(target,point)=>{let el=target?.closest?.('#tokens .unit,#building-tokens .building,[data-crew],#hand [data-card],#selected-details [data-inspect-card],[data-return-id]');if(!el&&target?.closest?.('[data-lesson-card]'))el=spotlight.current?.choices?.[Number(target.closest('[data-lesson-card]').dataset.lessonCard)];
 if(!el&&target?.closest?.('#spotlight-action'))el=spotlight.current?.target?.closest?.('#tokens .unit,#building-tokens .building,#hand [data-card],#selected-details [data-inspect-card],[data-return-id]');if(!el&&tutorial&&point&&target?.closest?.('#tutorial-guide')&&!target.closest('.spotlight-card')){const hit=Array.from(document.querySelectorAll('#board .unit-hit,#board .building-hit')).find(hit=>{const matrix=hit.getScreenCTM();return matrix&&hit.isPointInFill(new DOMPoint(point.clientX,point.clientY).matrixTransform(matrix.inverse()));});el=hit?.parentElement;}if(!el)return null;return {el,id:el.dataset.card||el.dataset.inspectCard||el.dataset.crew||el.dataset.returnId||el.id.replace(/^(unit|building)-/,''),card:!!(el.dataset.card||el.dataset.inspectCard),reserve:!!el.dataset.returnId};};
 const inspectable=target=>target.card?state.players[state.cardInstances[target.id]?.owner]?.hand.includes(target.id):!!state.units[target.id]||!!E.entity(state,target.id)?.position;
 // Only deliberate input advances a checkpoint. Repainting a saved detail
 // calls the draw functions directly and must never record another inspection.
 function openDetails(target){
  if(!target||modalOpen||!inspectable(target))return
  const {id,card}=target
  if(card)inspectCard(id)
  else if(state.units[id])inspect(id)
  else inspectBuilding(id)
  lessonInput('inspect',id)
 }
 spotlight.inspect=id=>openDetails({id,card:!!state.cardInstances[id]})
 window.addEventListener('keydown',e=>{
  if(modalOpen||e.defaultPrevented||e.repeat||e.altKey||e.ctrlKey||e.metaKey||!['i','I'].includes(e.key))return
  const target=resolve(e.target)
  if(!target||target.el.matches('.building'))return
  e.preventDefault()
  cancel(true)
  openDetails(target)
 },true)
 const cancel=(block=false)=>{if(!pending)return;if(block)consumed={pointerId:pending.pointerId,active:true,until:Infinity};clearTimeout(pending.timer);pending=null;};
 window.addEventListener('pointerdown',e=>{if(consumed&&!consumed.active)consumed=null;if(e.isPrimary===false){cancel(true);return;}if(e.button!==0)return;cancel();if(modalOpen)return;const target=resolve(e.target,e);if(!target||e.target.closest?.('[data-kw]')&&!target.card||!inspectable(target))return;warmRegalDetail(target.card?cardDef(target.id)?.id:state.units[target.id]?.characterId||state.buildings?.[target.id]?.characterId);const stamp=()=>[state.history?.length,state.globalTurn,state.activeTeam,state.phase].join('|'),press={...target,pointerId:e.pointerId,x:e.clientX,y:e.clientY,stamp:stamp()};pending=press;press.timer=setTimeout(()=>{if(pending!==press)return;pending=null;/* online polling may redraw the same state mid-hold: find the same card or unit again */if(!press.el.isConnected)press.el=document.querySelector(press.card?'#hand [data-card="'+press.id+'"]':press.reserve?'[data-return-id="'+press.id+'"]':'[id="unit-'+press.id+'"],[id="building-'+press.id+'"],[data-crew="'+press.id+'"]')||press.el;if(modalOpen||stamp()!==press.stamp||!press.el.isConnected||!inspectable(press))return;consumed={pointerId:press.pointerId,active:true,until:Infinity};// A forecast owns a hold on a legal rival. Consume release just like inspection.
 if(!press.card&&!press.reserve&&press.el.closest('#board')&&actorId&&humanTurn()){
  const rival=E.entity(state,press.id)
  if(rival?.position&&rival.team!==state.activeTeam){
   if(aimAt('point',E.key(rival.position))?.rival)return
  }
 }
 openDetails(press);},500);},true);
 window.addEventListener('pointermove',e=>{if(pending?.pointerId===e.pointerId&&Math.hypot(e.clientX-pending.x,e.clientY-pending.y)>10)cancel(true);},{capture:true,passive:true});
 window.addEventListener('pointerup',e=>{if(pending?.pointerId===e.pointerId)cancel();if(consumed?.pointerId===e.pointerId){consumed.active=false;consumed.until=performance.now()+800;e.preventDefault();e.stopImmediatePropagation();}},true);
 window.addEventListener('pointercancel',e=>{if(pending?.pointerId===e.pointerId)cancel();if(consumed?.pointerId===e.pointerId){consumed.active=false;consumed.until=performance.now()+800;}},true);
 window.addEventListener('click',e=>{if(consumed&&e.detail!==0&&performance.now()<consumed.until){e.preventDefault();e.stopImmediatePropagation();consumed=null;}},true);
 window.addEventListener('contextmenu',e=>{if(resolve(e.target,e)&&(pending||consumed))e.preventDefault();},true);
 window.addEventListener('scroll',e=>{if(pending&&(e.target===document||e.target===window||e.target.contains?.(pending.el)))cancel(true);},{capture:true,passive:true});
 const leave=()=>{cancel();consumed=null;};window.addEventListener('blur',leave);document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();});
}

// A hold, a resume and a normal repaint can each open an inspection.
// Keep the legacy view local to the draw. Home and Campaign use the active catalog.
function lessonView(draw,...args){
 return state?.familyVersion===undefined&&C.familyVersion===1?E.withLegacy(()=>draw(...args)):draw(...args)
}
function stage(){return tutorial?.step?Training.current(state,tutorial.step,tutorial.version):null}
function guidedOrder(a){if(inOpening())return Opening.permits(state,tutorial.n,a);return !tutorial?.step||Training.allowed(state,tutorial.step,a,tutorial.version)}
function tutorialSelfOrder(){return !tutorial?.step||['any','play','thaw'].includes(stage()?.expect)}
function readTutorial(n){
 const p=School.checkpoint(n)
 return Number.isInteger(p?.n)&&Training.scripted[p.v]?.includes(p.n)&&Array.isArray(p.events)?p:null
}
// Only the tab still playing a manual replay should resume it on reload.
const trainingTab='relay.training.active:'+(account.signedIn?account.name.toLowerCase():'guest:')
function setTrainingTab(n){
 try{if(n)sessionStorage.setItem(trainingTab,String(n));else sessionStorage.removeItem(trainingTab)}catch{}
}
function saveTutorial(){
 if(!tutorial||tutorial.completed||tutorial.settled)return true
 if(trainingPaused(false))return false
 // A win is final before its animation. A reload must not ask for it again.
 if(state.phase==='ended')return state.winner!=='S'||settleTutorial()
 const {n,seed,events}=tutorial,data={v:tutorial.version,n,seed,events,threat:settings.threat}
 const saved=School.saveRun(n,data,tutorial.saved)
 if(saved===true)tutorial.saved=School.progress(data)
 if(saved===false||saved===null)return pauseSave(saved)
 return true
}
function pauseSave(saved){
 tutorial.saveError=saved===null?'conflict':'storage'
 trainingPaused()
 return false
}
function settleTutorial(){
 if(tutorial.settled)return true
 const {n}=tutorial,won=state.winner==='S',first=won&&!School.graduated()
 // The result timer can retry a refused write. A changed checkpoint must
 // never be cleared by an old result callback.
 const saved=School.saveRun(n,null,tutorial.saved,won,won)
 if(!saved)return pauseSave(saved)
 tutorial.saveError=null
 tutorial.settled=true;setTrainingTab(null)
 if(won)landingPages.clear()
 // Graduation is separate from regular battle milestones.
 if(first){if(!account.signedIn){settings.tutorialComplete=true;saveSettings()}rememberFirstVisit('completed')}
 return true
}
function trainingPaused(checkRun=true){
 if(!tutorial||tutorial.completed||tutorial.settled)return false
 const changed=School.ownerChanged()
 // Block input on an already cleared battle. View-only saves and exits
 // can still discard an untouched stale view without opening a dialog.
 if(checkRun&&!changed&&!tutorial.saveError&&tutorial.saved&&School.checkpoint(tutorial.n)===null)tutorial.saveError='conflict'
 const error=tutorial.saveError
 if(!changed&&!error)return false
 const signedOut=changed&&!account.signedIn&&!account.read()
 tutorial.paused=true
 const retry=!changed&&error==='storage'
 const message=changed?(signedOut?'Your session expired. Sign in again to continue this lesson.':'Your login changed in another tab. Reload to continue.'):
  retry?'Could not save on this device. Free up storage and retry.':'This lesson changed elsewhere. Reload to use the latest checkpoint.'
 const warning=error?' Leaving or reloading will erase unsaved changes.':''
 modal('<h2>Training paused</h2><p>'+message+warning+'</p><div class="modal-actions"><button class="primary" id="training-reconnect">'+(retry?'Retry save':signedOut?'Sign in':'Reload')+'</button><button class="secondary" id="training-leave">Leave lesson</button></div>')
 const leave=()=>{tutorial.completed=true;firstTutorialReturn=null;exitTutorial()}
 $('#training-reconnect').onclick=()=>{
  if(retry){
   if(School.ownerChanged()){trainingPaused();return}
   tutorial.saveError=null;tutorial.paused=false
   if(state.phase==='ended'){finishTutorial();return}
   if(saveTutorial())closeModal()
   return
  }
  if(!signedOut||account.signedIn||account.read()){location.reload();return}
  // Keep this tab's lesson marker so signing in resumes the checkpoint.
  const {n}=tutorial
  leave();setTrainingTab(n);openSignIn()
 }
 $('#training-leave').onclick=leave
 return true
}
function firstUnfinishedBattle(){return Training.LESSONS.find(n=>!School.completed(n))||1}
function nextTrainingBattle(){
 return readTutorial()?.n||firstUnfinishedBattle()
}
function tutorialIntro(n){
 if(!Number.isInteger(n))n=undefined
 const progress=readTutorial(n)
 if(!progress){startTutorial(n||nextTrainingBattle());return}
 modal(closeButton()+'<div class="eyebrow">TRAINING</div><h2 class="reward-title">'+battles[progress.n-1]+'</h2><p>Your regular battle is saved separately.</p><div class="modal-actions"><button id="continue-tutorial" class="primary">Resume battle</button><button id="start-tutorial" class="secondary">Restart this battle</button><button class="secondary" id="review-training">All lessons</button></div>')
 $('[data-close]').onclick=()=>tutorial?exitTutorial():welcome('battle')
 $('#continue-tutorial').onclick=()=>{
  const latest=readTutorial(progress.n)
  if(!latest){location.reload();return}
  startTutorial(progress.n,latest)
 }
 $('#start-tutorial').onclick=()=>confirmRestart(progress.n,$('#continue-tutorial').onclick)
 $('#review-training').onclick=()=>{if(tutorial){firstTutorialReturn=null;exitTutorial()}openHelpHub()}
}
function startTutorial(n=1,progress=null){
 if(n==='core')n=1
 // After the first win nothing is required, so a reload resumes this lesson.
 if(School.graduated())firstTutorialReturn=null
 if(trainingProgress()<2&&!firstTutorialReturn){
  if(n>1&&!readTutorial(n)){toast(trainingGoal());return}
  firstTutorialReturn=returnToHarbor
  rememberFirstVisit('tutorial')
 }
 const version=progress?.v??Training.lessonVersion(n)
 let run=Training.createTraining(n,progress?.seed,version)
 const opening=structuredClone(run.s)
 let history=[],messages=[]
 const previous=state
 if(progress)try{
  // Rebuild from a deterministic origin. A synced training record can never
  // supply a match state, HTML or inventory.
  for(const event of progress.events){
   if(run.s.phase!=='actions')throw Error()
   run=run.step?Training.advance(run.s,run.step,event,version):{s:E.apply(run.s,event),step:null}
   // The log names units and buildings from the board they stand on.
   state=run.s
   if(!['inspect','eye','next','actions','crew'].includes(event.type))messages.push(...run.s.events.map(eventText).filter(Boolean))
   history.push(event)
  }
  E.invariants(run.s)
  state=previous
 }catch{
  state=previous
  modal('<h2>Lesson changed</h2><p>This checkpoint uses different rules. Your other battles are safe.</p><div class="modal-actions"><button class="primary" id="retry-training">Restart this battle</button><button class="secondary" id="training-home">Back home</button></div>')
  $('#retry-training').onclick=()=>startTutorial(n)
  if(firstTutorialReturn){
   $('#training-home').textContent='Back to Home'
   $('#training-home').onclick=()=>{if(tutorial)exitTutorial('invalid-checkpoint');else returnFromFirstTutorial()}
  }else $('#training-home').onclick=()=>tutorial?exitTutorial('invalid-checkpoint'):welcome('battle')
  return
 }
 if(!tutorial){
  save()
  tutorialReturn=structuredClone({state,initial,log,scene,sceneIndex,replay,restored,setupObjective,threat:settings.threat,lastUndo})
 }
 ticket++;clearTimeout(botTimer);busy=false;lastUndo=null;scene=null;replay=null;setupObjective='assault';cycleMode=false
 Combat.reset();hideCaption();hideRecap();recap=null
 // Do not carry a locked Home tab notice across the lesson transition.
 clearTimeout(toast.timer);
 $('#toast').classList.remove('show');
 setTrainingTab(firstTutorialReturn?null:n)
 tutorial={n,version,firstWin:!School.completed(n),step:run.step,seed:progress?.seed??run.seed,events:history,hint:0,saved:School.baseOf(progress||School.checkpoint(n))}
 state=run.s;initial=opening;log=messages;skipHandSwitch()
 settings.threat=version===Opening.VERSION?false:progress?.threat??(n===3?run.step==='threats':tutorialReturn.threat)
 tutor.leave()
 clearSelection(['strike','engage','forward','hit'].includes(run.step)?stage()?.actorId:null);drawTiles();closeModal();saveTutorial()
}
function exitTutorial(reason){

 // A failed replay must not replace the stored checkpoint with the previous lesson.
 if(reason!=='invalid-checkpoint'&&!saveTutorial())return
 setTrainingTab(null)
 spotlight.hide();tutor.leave();tutorial=null;cycleMode=false;ticket++;clearTimeout(botTimer);busy=false;lastUndo=null
 if(tutorialReturn){
  settings.threat=tutorialReturn.threat
  ;({state,initial,log,scene,sceneIndex,replay,restored,setupObjective,lastUndo}=tutorialReturn)
  tutorialReturn=null
 }
 Combat.reset();hideCaption();hideRecap();clearSelection();drawTiles()
 syncBattleAccess(false)
 // A friend invite or Campaign link that waited for training opens now.
 if(!returnFromFirstTutorial())returnToHarbor()
}
function confirmRestart(n,back){
 modal('<h2>Restart this battle?</h2><p>Your current attempt will be replaced. Other battles and unlocks are safe.</p><div class="modal-actions"><button class="primary" id="keep-attempt">Keep playing</button><button class="secondary" id="replace-attempt">Restart this battle</button></div>')
 $('#keep-attempt').onclick=back
 $('#replace-attempt').onclick=()=>startTutorial(n)
}
function tutorialMenu(){
 spotlight.hide();tutor.hide()
 showRopePause({kind:'Lesson',status:battles[tutorial.n-1],resumeId:'return-tutorial',resumeLabel:'Resume battle',menuId:'exit-tutorial',menuLabel:'Save & exit',canConcede:false,
 extra:'<button class="secondary" id="training-rules">Battle rules</button>'+(firstTutorialReturn?'':'<button class="secondary" id="skip-training">Skip training</button>')+(tutorial.step?'':'<button class="secondary" id="training-concede">Concede battle</button>')})
 $('#return-tutorial').onclick=closeModal
 $('#restart-tutorial').onclick=()=>tutorial.events.length?confirmRestart(tutorial.n,closeModal):startTutorial(tutorial.n)
 $('#exit-tutorial').onclick=exitTutorial
 $('#training-rules').onclick=()=>help('basics',tutorialMenu)
 if($('#skip-training'))$('#skip-training').onclick=()=>confirmSkipTraining(tutorialMenu)
 if($('#training-concede'))$('#training-concede').onclick=()=>confirmConcede(()=>{closeModal();commit({type:'concede',team:'S'},true)})
}
// Older lessons had steps for switching between crew and cards. Both now stay in view.
function skipHandSwitch(){const type=stage()?.expect;if(['crew','actions'].includes(type))stepEvent({type})}
function stepEvent(event){
 const before=tutorial.step
 const run=Training.advance(state,before,event,tutorial.version)
 state=run.s;tutorial.step=run.step
 if(run.step!==before||!['inspect','crew','actions','eye'].includes(event.type))tutorial.events.push(event)
 if(run.step!==before||before==='optional'&&event.type==='basic'||tutorial.version===3&&['win','victory'].includes(before)&&event.type!=='inspect'){
  tutorial.hint=0;tutorial.feedback=''
  if(before==='threats'||before==='command'&&tutorial.version===2)settings.threat=false
  skipHandSwitch()
 }
}
function lessonInput(type,id){
 if(!tutorial?.step||trainingPaused())return
 const old=stage()
 try{
  stepEvent({type,id})
  const now=stage()
  if(old?.expect==='next'){clearSelection();cycleMode=false}
  if(!saveTutorial())return
  if(modalOpen&&$('.painted-inspector')&&!now?.inspectId&&(old?.inspectId||tutorial.version===1&&old?.expect==='inspect'&&old?.id===id))closeModal()
  else if(modalOpen)renderTutorial()
  else render()
 }catch(e){tutorial.feedback=e.message;renderTutorial()}
}
function commitTutorial(command){
 if(modalOpen||!humanTurn()||trainingPaused())return
 const before=state,rect=command.cardId?$('[data-card="'+command.cardId+'"]')?.getBoundingClientRect():null
 try{stepEvent(command)}catch(err){
  tutorial.feedback=err.message;clearSelection();cycleMode=false;render();return
 }
 lastUndo=null;cycleMode=false
 state.events.forEach(e=>{const msg=eventText(e);if(msg)log.push(msg)})
 clearSelection(command.type==='end'?null:command.unitId||command.actorId)
 render()
 const hit=animateCommand(command,before,state,rect)||0
 if(command.type==='deploy')deployFx(command)
 juice(before,state,hit);Ult?.played(before,state);effects(state.events,hit)
 if(!saveTutorial())return
 if(!tutorial.step&&state.phase==='actions'){
  if(tutorial.version===3)toast('You can still win. Keep playing until you defeat the red general.')
  else{
  if(command.type==='cycle')toast('New card drawn. Redeploy Kiro or use your other crew to defeat the general.')
  if(command.type==='basic'&&command.actorId==='S:ram')toast('Clear shot. Try Overload on Snowcap, then defeat Wintermere.')
  }
 }
 if(state.phase==='ended'){const end=state;setTimeout(()=>{if(tutorial&&!tutorial.completed&&state===end)finishTutorial()},settings.motion?780:100)}
 else if(!tutorial.step)scheduleBot()
}
// Draws the guide for the current position. It is handed no way to give an order.
function showTutor(){
 if(!inOpening()||state.phase==='ended'&&!modalOpen){tutor.hide();return}
 if(modalOpen||entryActive()){tutor.hide();return}
 $('#coach').hidden=true;if(shut('more'))$('#undo').hidden=true
 const shown=tutorial
 tutor.show({state,n:tutorial.n,events:tutorial.events,free:humanTurn(),paused:()=>modalOpen||rotationBlocksPlay||tutorial!==shown||document.hidden,turned:()=>rotationBlocksPlay,
  ui:()=>({actor:actorId,card:selectedCard,mode,busy:hasSelection()||cycleMode,aiming:!!$('#ult-aim'),aimed:Ult?.aimed()})})
}
function renderTutorial(){
 if(inOpening()){spotlight.hide();showTutor();return}
 const spec=stage()
 if(!spec||state.phase==='ended'){spotlight.hide();return}
 if(spec.inspectId&&!modalOpen){
  if(state.cardInstances[spec.inspectId])inspectCard(spec.inspectId)
  else inspect(spec.inspectId)
 }
 if(modalOpen&&(!spec.inspectId||!$('.painted-inspector'))){spotlight.hide();return}
 $('#coach').hidden=true;$('#undo').hidden=true
 spotlight.show(spec,{...tutorial,actor:actorId,card:selectedCard,mode,cycling:cycleMode,aiming:!!$('#ult-aim'),aimed:Ult?.aimed(),units:state.units,cards:state.cardInstances})
}
import {crewStill as fallenStill} from './ferry/crew/rigs.js'
// King Briar, permanently defeated. Returns an SVG fragment for a 0 0 100 100 tile, feet near y 95.
// He drops to his knees, then sags onto the sword he has driven into the ground.
// Every attribute holds the final pose, so reduced motion or missing SMIL still shows it.
// Timing starts at 0s of the owning <svg>: mount a fresh <svg> to play it.
function fallen_kingbriar(art, reduce) {
  const n = fallen_kingbriar.count = (fallen_kingbriar.count || 0) + 1
  const id = 'fallen-kingbriar-' + n
  const ink = '#173a35'
  const move = (type, values, times, dur, begin) => {
    if (reduce) return ''
    const ease = Array(times.split(';').length - 1).fill('.35 0 .3 1').join(';')
    return `<animateTransform attributeName="transform" type="${type}" values="${values}" keyTimes="${times}" calcMode="spline" keySplines="${ease}" begin="${begin || 0}s" dur="${dur}s" fill="freeze"/>`
  }
  const show = begin => reduce ? '' :
    `<animate attributeName="opacity" values="0;0;1" keyTimes="0;.8;1" begin="0s" dur="${begin}s" fill="freeze"/>`
  const oak = fill => `<path d="M-6 0C-5-3-3-2-3-3C-2-5 0-4 0-3C1-5 4-4 3-2C5-3 6-1 6 0C6 1 5 3 3 2C4 4 1 5 0 3C0 4-2 5-3 3C-3 2-5 3-6 0Z" fill="${fill}" stroke="${ink}" stroke-width=".8" stroke-linejoin="round"/><path d="M-8 0H4" fill="none" stroke="${ink}" stroke-width=".7" stroke-linecap="round"/>`

  // Loose leaves: start x y, landing x y, resting angle, size, colour, delay
  const loose = [
    [38, 48, 11, 91, -24, .8, '#7f9a4c', .42],
    [60, 44, 90, 93, 28, .85, '#c98a3a', .46],
    [46, 38, 22, 97, 14, .7, '#d9ab55', .56],
    [66, 56, 81, 98, -16, .75, '#5f8248', .6],
    [52, 30, 93, 84, 40, .6, '#7f9a4c', .72],
    [34, 60, 6, 83, 32, .6, '#b8682f', .78],
    [56, 26, 62, 99, -8, .65, '#c98a3a', 1]
  ].map(([sx, sy, x, y, turn, size, fill, begin]) => {
    const side = x < sx ? -1 : 1, my = (sy + y) / 2
    const path = `${sx} ${sy};${sx + (x - sx) * .7} ${my - 9};${x - side * 5} ${my + 10};${x} ${y}`
    return `<g transform="translate(${x} ${y})">${move('translate', path, '0;.32;.68;1', 1.3, begin)}${show(begin + .12)}<g transform="rotate(${turn})">${move('rotate', `${turn - side * 250};${turn - side * 120};${turn + side * 35};${turn}`, '0;.32;.68;1', 1.3, begin)}<g transform="scale(${size} ${size * .72})">${oak(fill)}</g></g></g>`
  }).join('')

  // A low drift hides where the legs fold beneath him.
  const drift = [
    [27, 94, 18, '#5f8248'], [37, 95, -14, '#b8682f'], [47, 96, 10, '#7f9a4c'],
    [57, 95, -20, '#c98a3a'], [67, 96, 12, '#5f8248'], [76, 94.5, -12, '#7f9a4c']
  ].map(([x, y, turn, fill]) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(1.05 .7)">${oak(fill)}</g>`).join('')

  return `<g class="fallen fallen-kingbriar">
<defs><clipPath id="${id}" clipPathUnits="userSpaceOnUse"><path d="M-60-60H160V95H-60Z"/></clipPath></defs>
<ellipse cx="49" cy="95" rx="36" ry="4.5" fill="${ink}" opacity=".3"/>
<g clip-path="url(#${id})"><g transform="translate(-7 17)">${move('translate', '0 0;1 -3;-3 18;-3 15.5;-3 17;-7 17', '0;.14;.36;.46;.58;1', 1.6)}<g transform="rotate(13 50 78)">${move('rotate', '0 50 78;-7 50 78;-3 50 78;1 50 78;16 50 78;13 50 78', '0;.14;.36;.55;.86;1', 1.6)}${art}</g></g></g>
<g>${show(.55)}${drift}</g>
${loose}
</g>`
}

// Fallen Matriarch: the bloom wilts. Her skirt slumps, the head and collar fold over the
// waist, petals drop and the last spores settle around her. She stays on the tile.
// art: unit inner markup in 0 0 100 100. Returns a fragment for the same box (overflow visible).
// Markup always holds the final pose; motion only plays toward it and freezes there.
// Times are relative to the owning <svg>, so insert it in a fresh <svg> (or setCurrentTime(0)).
function fallen_matriarch(art, reduce) {
  const n = fallen_matriarch.n = (fallen_matriarch.n || 0) + 1, id = 'fm' + n + '-';
  const ink = '#2b2024', wine = '#6b2a35', scarlet = '#a8452f', rust = '#b9674a', husk = '#8b6a4c',
    straw = '#c9a878', glow = '#e9f2bd';
  // A delay is folded into the keyframes, so delayed parts hold their start pose, not their final one.
  const timing = (v, t, begin, dur) => {
    if (begin) {
      const total = begin + dur;
      v = [v[0], ...v]; t = [0, ...t.map(k => k === 1 ? 1 : +((begin + k * dur) / total).toFixed(4))];
      dur = +total.toFixed(3);
    }
    return `values="${v.join(';')}" keyTimes="${t.join(';')}" begin="0s" dur="${dur}s" ` +
    `calcMode="spline" keySplines="${t.slice(1).map(() => '.4 0 .3 1').join(';')}" fill="freeze"`;
  };
  // Group resting at the last value; animates there unless reduced.
  const move = (type, v, t, dur, inner, begin = 0) => `<g transform="${type}(${v[v.length - 1]})">` +
    (reduce ? '' : `<animateTransform attributeName="transform" type="${type}" ${timing(v, t, begin, dur)}/>`) + inner + '</g>';
  const fade = (v, t, dur, begin = 0, attr = 'opacity') => reduce ? '' :
    `<animate attributeName="${attr}" ${timing(v, t, begin, dur)}/>`;
  const shape = (fill, d, extra = '') => `<path d="${d}" fill="${fill}" stroke="${ink}" stroke-width="1.3" stroke-linejoin="round" ${extra}/>`;

  const defs = `<defs>
<clipPath id="${id}top"><path d="M-40-50H140V50L78 51Q70 58 62 53Q56 59 49 54Q42 59 36 53Q28 57 22 51L-40 50Z"/></clipPath>
<clipPath id="${id}low"><path d="M-40 46H140V150H-40Z"/></clipPath>
<filter id="${id}dry" filterUnits="userSpaceOnUse" x="-35" y="-35" width="170" height="170" color-interpolation-filters="sRGB">
<feColorMatrix type="saturate" values=".42">${fade([1, .9, .42], [0, .35, 1], 1.9, 0, 'values')}</feColorMatrix>
<feComponentTransfer><feFuncR type="linear" slope=".86"/><feFuncG type="linear" slope=".78"/><feFuncB type="linear" slope=".74"/></feComponentTransfer>
</filter></defs>`;

  const ground = `<g opacity="1">${fade([0, 0, 1], [0, .4, 1], 1.7)}
<ellipse cx="54" cy="92" rx="43" ry="9" fill="${ink}" opacity=".34"/>
<path d="M30 91Q17 88 8 93M34 94Q22 99 13 98M72 94Q86 98 95 94" fill="none" stroke="${wine}" stroke-width="2.2" stroke-linecap="round" opacity=".75"/></g>`;

  // Two spore stalks bow outward behind her.
  const stalk = (x, y, side, begin) => `<g transform="translate(${x} ${y}) scale(${side} 1)">` +
    move('rotate', [-34, -40, 9, 0], [0, .25, .78, 1], 1.7,
      `<path d="M0 0Q-3-22-14-24Q-23-24-23-13" fill="none" stroke="${ink}" stroke-width="4.4" stroke-linecap="round"/>
<path d="M0 0Q-3-22-14-24Q-23-24-23-13" fill="none" stroke="${husk}" stroke-width="2.2" stroke-linecap="round"/>` +
      shape(husk, 'M-28-13Q-23-18-18-13Q-17-5-21-2L-23-5-26-2Q-30-6-28-13Z') +
      `<path d="M-25-10Q-23-7-21-10" fill="none" stroke="${glow}" stroke-width="1.4" opacity=".6"/>`, begin) + '</g>';
  const stalks = `<g>${fade([0, 1, 1], [0, .3, 1], 1.2)}${stalk(31, 90, 1, .15)}${stalk(77, 91, -.62, .3)}</g>`;

  const T = [0, .16, .3, .72, .86, 1], D = 1.9;
  const low = move('translate', ['50 92', '50 92', '50 92', '46 92', '46 92', '46 92'], T, D,
    move('rotate', [0, -3, 2, 8, 5, 6], T, D,
      move('scale', ['1 1', '.97 1.03', '1.02 .92', '1.12 .56', '1.08 .64', '1.09 .61'], T, D,
        `<g transform="translate(-50 -92)"><g clip-path="url(#${id}low)">${art}</g></g>`)));
  // Waist pivot follows the slumping skirt, then the head folds over it.
  const upperArt = art.replace(/\s+id=(["'])[^"']*\1/g,'')
  const top = move('translate', ['50 50', '50 48', '51 55', '51 70', '50 66', '50 67'], T, D,
    move('rotate', [0, -7, 9, 76, 63, 68], T, D,
      move('scale', ['1 1', '1 1.03', '1 .97', '.84 .86', '.86 .82', '.85 .83'], T, D,
        `<g transform="translate(-50 -50)"><g clip-path="url(#${id}top)">${upperArt}</g></g>`)));
  const body = `<g filter="url(#${id}dry)">${low}${top}</g>`;

  // Shrivelled petals cover the fold at her waist.
  const wrap = `<g transform="translate(48 69)">` + move('scale', ['0 0', '0 0', '1.12 1.12', '1 1'], [0, .4, .82, 1], 1.9,
    shape(wine, 'M4-5Q-9-13-19-3Q-25 6-20 15Q-15 7-7 8Q2 6 4-5Z') +
    shape(scarlet, 'M3-6Q-8-7-11 3Q-13 13-6 19Q-4 10 3 7Q8 0 3-6Z') +
    shape(rust, 'M1-6Q9-4 9 5Q9 14 3 18Q2 10-2 6Q-4-2 1-6Z') +
    `<path d="M-16 6Q-10-2-1-2M-6 13Q-6 4 1-1M4 12Q5 4 2-2" fill="none" stroke="${straw}" stroke-width="1" stroke-linecap="round" opacity=".7"/>`) + '</g>';

  // [rest x, rest y, rest angle, start x, start y, scale, colour, delay]
  const petals = [[13, 88, -24, 30, 36, .9, scarlet, .45], [25, 98, 14, 38, 30, .75, rust, .7],
    [91, 87, 38, 72, 34, .85, rust, .6], [68, 99, -12, 60, 24, .95, scarlet, .85], [45, 101, 190, 49, 40, .65, wine, 1]]
    .map(([x, y, a, sx, sy, s, c, b]) => {
      const mid = `${(x + sx) / 2 + (x < 50 ? -9 : 9)} ${(y + sy) / 2}`;
      return `<g opacity="1">${fade([0, 1, 1], [0, .1, 1], 1.3, b)}` +
        move('translate', [`${sx} ${sy}`, mid, `${x} ${y}`], [0, .5, 1], 1.3,
          move('rotate', [a - 150, a + 45, a], [0, .55, 1], 1.3,
            `<g transform="scale(${s})">${shape(c, 'M-8 1Q-4-6 4-4Q9-3 8 1Q3-1 0 3Q-4 5-8 1Z')}<path d="M-5 0Q0-3 5-1" fill="none" stroke="${straw}" stroke-width="1"/></g>`, b), b) + '</g>';
    }).join('');

  // Spores puff out as she folds. Most settle dim; three stay faintly lit above her.
  const spores = [[7, 82, 1.5], [18, 93, 1.1], [35, 97, 1.4], [57, 97, 1.1], [80, 97, 1.5], [96, 91, 1.2], [88, 98, .9], [4, 95, 1],
    [27, 51, 1.7], [39, 38, 1.2], [73, 32, 1.5]].map(([x, y, r], i) => {
      const b = .75 + i * .06, air = i > 7, a = air ? .8 : .62;
      const up = `${50 + (x - 50) * .75} ${air ? y + 9 : 24 + i % 4 * 8}`;
      return `<g opacity="${a}">${fade([0, 1, a], [0, .15, 1], 1.9, b)}` +
        move('translate', ['54 48', up, `${x} ${y}`], [0, .4, 1], 1.9,
          (air ? `<circle r="${r * 2.4}" fill="${glow}" opacity=".22"/>` : '') +
          `<circle r="${r}" fill="${air ? glow : straw}" stroke="${ink}" stroke-width=".5"/>`, b) + '</g>';
    }).join('');

  return `<g class="fallen-matriarch" aria-hidden="true" pointer-events="none">${defs}${ground}${stalks}${body}${wrap}${petals}${spores}</g>`;
}

// Permanent defeated Mechanarch. Returns an SVG fragment for a 0 0 100 100 box.
// Base attributes hold the final pose, so it stays fallen without animation.
function fallen_mechanarch(art, reduce) {
  var n = fallen_mechanarch.n = (fallen_mechanarch.n || 0) + 1, id = 'fmech' + n + '-';
  var copy = art.replace(/\sid=(["'])[^"']*\1/g, ''); // second copy keeps ids unique
  var T = '0;.16;.3;.56;.68;.8;1', D = '1.5s';
  function move(type, v) {
    return reduce ? '' : '<animateTransform attributeName="transform" type="' + type + '" values="' + v +
      '" keyTimes="' + T + '" dur="' + D + '" begin="0s" fill="freeze"/>';
  }
  function fade(v, k, dur, begin) {
    return reduce ? '' : '<animate attributeName="opacity" values="' + v + '" keyTimes="' + k +
      '" dur="' + dur + '" begin="' + begin + '" fill="freeze"/>';
  }
  function part(clip, src, x, y, pos, rot, size, P, R, S, extra) {
    return '<g transform="translate(' + pos + ')">' + move('translate', P) +
      '<g transform="rotate(' + rot + ')">' + move('rotate', R) +
      '<g transform="scale(' + size + ')">' + move('scale', S) +
      '<g transform="translate(' + -x + ' ' + -y + ')"><g clip-path="url(#' + id + clip + ')">' + src + '</g>' +
      extra + '</g></g></g></g>';
  }
  // Torn neck socket, revealed when the head unit drops out.
  var neck = '<g><path d="M33 32L57 32L55 41L45 44L35 41Z" fill="#111820"/><path d="M37 34L53 34L51 39L45 41L39 39Z" fill="#53616a"/>' +
    '<path d="M41 36L39 27M46 36L48 25M50 36L54 29" fill="none" stroke="#b98638" stroke-width="2"/>' +
    fade('0;0;1;1', '0;.3;.34;1', D, '0s') + '</g>';
  // Dead visor over the lit eyes, flickering before it goes dark.
  var visor = '<g><path d="M35 25.5L55 25.5L54 33L45 36L36 33Z" fill="#10171d"/>' +
    '<path d="M38 30L43 31M47 31L52 30" stroke="#45545b" stroke-width="1.4"/>' +
    fade('0;1;.2;1;.4;1;1', '0;.08;.13;.2;.25;.32;1', D, '0s') + '</g>';
  function spark(x, y, d, begin) {
    return reduce ? '' : '<path d="' + d + '" transform="translate(' + x + ' ' + y +
      ')" fill="none" stroke="#ffd888" stroke-width="1.3" stroke-linecap="round" opacity="0">' +
      fade('0;1;.2;.9;0', '0;.15;.4;.55;1', '.32s', begin) + '</path>';
  }
  return '<g><defs><clipPath id="' + id + 'b"><path d="M-6 33H61V9H82V101H-6Z"/></clipPath>' +
    '<clipPath id="' + id + 'h"><path d="M20-8H61V23H67V35L45 41L24 35Z"/></clipPath></defs>' +
    '<ellipse cx="50" cy="93" rx="46" ry="5" fill="#091016" opacity=".38"/>' +
    part('b', art, 40, 65, '35 75', 82, '.5 .9',
      '40 65;40 68;39 70;34 73;35 72;35 75;35 75', '0;-3;5;86;78;83;82',
      '1 1;1 .92;1 .84;.5 .92;.52 .9;.49 .9;.5 .9', neck) +
    part('h', copy, 45, 17, '78 78', 116, '.84 .84',
      '45 17;45 23;48 27;75 77;80 69;78 78;78 78', '0;-5;12;92;108;120;116',
      '1 1;1 1;1 1;.84 .84;.84 .84;.84 .84;.84 .84', visor) +
    spark(61, 70, 'M0 0L4-6M1 1L8-1M-1-1L-3-7', '.5s') +
    spark(63, 74, 'M0 0L5-4M0-1L1-7', '1.15s') + '</g>';
}

// Wintermere, defeated: the ice cracks underfoot and through the robe, then a slow sideways fall.
// Returns an SVG fragment for a 0 0 100 100 tile. Base attributes hold the final pose.
function fallen_wintermere(art, reduce) {
  const D = 2.2, still = !!reduce;
  // All tracks share one clock and freeze on the value already in the markup.
  const turn = (type, values, times, splines) => still ? '' :
    `<animateTransform attributeName="transform" type="${type}" values="${values}" keyTimes="${times}" calcMode="spline" keySplines="${splines}" begin="0s" dur="${D}s" fill="freeze"/>`;
  const track = (name, values, times) => still ? '' :
    `<animate attributeName="${name}" values="${values}" keyTimes="${times}" begin="0s" dur="${D}s" fill="freeze"/>`;
  const E = '.4 0 .6 1', FALL = '.5 0 .75 .6', REST = '.2 .6 .3 1';
  // A crack is drawn from its origin outward between two points on the clock.
  const crack = (d, w, color, a, b) =>
    `<path d="${d}" pathLength="1" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="miter" stroke-dasharray="1 1" stroke-dashoffset="0">${track('stroke-dashoffset', '1;1;0;0', `0;${a};${b};1`)}</path>`;
  const both = (d, w, a, b) => crack(d, w + 1.1, '#16323e', a, b) + crack(d, w, '#e6f6ee', a, b);

  const ice =
    `<g><path d="M7 86L19 78 36 80 52 75 71 79 88 78 95 87 83 95 62 93 47 98 27 94 14 95z" fill="#6ba3ae" fill-opacity=".72" stroke="#234d5e" stroke-width=".8"/>` +
    `<path d="M7 86L19 78 36 80 31 86 14 95zM52 75L71 79 63 85 47 87zM95 87L83 95 74 89 88 78z" fill="#bfe3de" fill-opacity=".7"/>` +
    track('opacity', '0;1;1', '0;.12;1') + `</g>` +
    crack('M50 88L39 86 31 90 18 87 9 89', .7, '#16323e', .02, .24) +
    crack('M50 88L61 85 70 90 82 86 93 88', .7, '#16323e', .02, .24) +
    crack('M50 88L46 93 49 97', .6, '#16323e', .06, .2);

  const wound =
    both('M54 27L49 35 55 42 47 50 53 58 46 67 50 76', 1, .06, .26) +
    both('M55 42L63 46 66 53', .6, .16, .28) +
    both('M47 50L38 53 35 60', .6, .18, .3) +
    both('M53 58L60 64 61 71', .5, .2, .32);

  // Shards leave the crack as the body lands and stay on the ice.
  const shard = (x, y, dx, dy, r, d) =>
    `<g transform="translate(${x} ${y})">${turn('translate', `50 66;50 66;${x - dx} ${y - dy};${x} ${y}`, '0;.62;.76;1', `${E};${REST};${E}`)}` +
    `<path transform="rotate(${r})" d="${d}" fill="#bfe3de" stroke="#234d5e" stroke-width=".6"/>${track('opacity', '0;0;1;1', '0;.61;.64;1')}</g>`;
  const shards =
    shard(16, 91, 5, 14, 20, 'M-3 1L0-3 3 1 0 2z') +
    shard(34, 95, 3, 11, -30, 'M-2 1L1-3 2 1z') +
    shard(67, 95, -3, 12, 40, 'M-3 1L-1-2 3 0 1 2z') +
    shard(86, 91, -5, 15, -15, 'M-2 2L0-3 2 2z');

  // Shudder, tip, land, a small give, rest. The turn sits inside an uneven scale,
  // so the wide wings foreshorten onto the ground and the whole figure stays in the tile.
  const T = '0;.24;.42;.7;.82;1', S = [E, E, FALL, REST, E].join(';');
  const body =
    `<g transform="translate(55 70)">${turn('translate', '50 55;50 55;50 58;55 71;55 69;55 70', T, S)}` +
    `<g transform="scale(.78 .48)">${turn('scale', '1 1;1 1;.96 .92;.78 .46;.78 .5;.78 .48', T, S)}` +
    `<g transform="rotate(-79)">${turn('rotate', '0;3;-10;-82;-77;-79', T, S)}` +
    `<g transform="translate(-50 -55)"><g opacity=".86">${track('opacity', '1;1;.86', '0;.6;1')}${art}</g>${wound}</g></g></g></g>`;

  return `<g class="fallen fallen-wintermere">${ice}${body}${shards}</g>`;
}

// Victory camera. Plain functions for dist/app.js module scope.
// Uses existing globals: $, E, state, xy, svgEl, rhex, settings, REDUCE_MQ.
var victoryCamera; // var: modal() can run before this line during startup
var VICTORY_CAMERA={ms:700,portrait:{x:.5,y:.34,tile:.27},landscape:{x:.5,y:.32,tile:.24},min:1.2,max:2.8};

// The engine records the exact hex on every damage event, before knockout
// clears the unit's position. No recorded hex means no camera, never a guess.
function fallenGeneralHex(s=state){
 if(!E.isAssault(s)||s.phase!=='ended'||!s.winner||s.resultReason!=='generalDefeated')return null;
 const g=E.general(s,E.other(s.winner));if(!g||g.health!==0)return null;
 const events=s.events||[],ko=events.findLastIndex(e=>e.type==='ko'&&e.unitId===g.id);
 if(ko<0)return null;
 const hit=events.slice(0,ko).findLast(e=>e.type==='damage'&&e.unitId===g.id&&e.position);
 return hit?{q:hit.position.q,r:hit.position.r}:null;
}
function victoryCrown(p){
 const {x,y}=xy(p),g=E.general(state,E.other(state.winner))
 const poses={mechanarch:fallen_mechanarch,matriarch:fallen_matriarch,kingbriar:fallen_kingbriar,wintermere:fallen_wintermere}
 const id=g.characterId,art=fallenStill(id,true)
 const still=!settings.motion||REDUCE_MQ.matches||document.body.classList.contains('reduced-motion')
 const figure=svgEl('svg',{id:'victory-fallen',x:x-50,y:y-56,width:100,height:100,viewBox:'0 0 100 100',overflow:'visible','data-general':id,'pointer-events':'none','aria-hidden':'true'},poses[id]?poses[id](art,still):art)
 return figure
}
function coverVictoryScene(cam,tile,tilePx,view,animate){
 const {island,p,board}=cam,vb=board.viewBox?.baseVal;if(!island?.querySelector('.ff-land')||!vb?.width)return;
 const u=tilePx/tile.getBBox().width,c=xy(p),W=innerWidth/u,H=innerHeight/u,s=Math.max(1,W/vb.width,H/vb.height);
 const slide=(c,goal,size,from,span)=>{const v=c-goal*size;return Math.min(v-s*from,Math.max(v+size-s*(from+span),c*(1-s)));};
 island.style.transition=animate?`transform ${VICTORY_CAMERA.ms}ms cubic-bezier(.22,.8,.24,1)`:'none';
 island.setAttribute('transform',`translate(${slide(c.x,view.x,W,vb.x,vb.width)} ${slide(c.y,view.y,H,vb.y,vb.height)}) scale(${s})`);
}
function aimVictoryCamera(animate){
 const cam=victoryCamera;if(!cam)return false;
 const {board}=cam,tile=$(cam.at);if(!tile)return false;
 const set=(k,v)=>{for(const l of cam.layers)l.el.style.setProperty(k,v,'important');};
 const center=()=>{const r=tile.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width};};
 const from=animate?getComputedStyle(board).transform:null;
 set('transition','none');set('transform',cam.base);
 const w=center().w,view={...(innerWidth>innerHeight?VICTORY_CAMERA.landscape:VICTORY_CAMERA.portrait)};
 // The panel rises from below. Measure its resting position after the
 // tutorial has added its extra action, independent of the animation.
 const panel=$('.win-scene .ws-panel'),rule=$('.win-scene .ws-rule');
 if(panel&&rule&&innerHeight>=innerWidth){
  const top=rule.getBoundingClientRect().bottom;
  const space=panel.offsetParent.getBoundingClientRect().top+panel.offsetTop-top;
  if(space>0){
   view.y=(top+space*.39)/innerHeight;
   view.tile=Math.min(view.tile,space*.67/innerWidth);
  }
 }
 if(!w)return false;
 const k=Math.max(VICTORY_CAMERA.min,Math.min(VICTORY_CAMERA.max,view.tile*Math.min(innerWidth,innerHeight)/w));
 const pose=(x,y)=>`translate(${x}px,${y}px) scale(${k}) ${cam.base==='none'?'':cam.base}`.trim();
 // Probe both axes so parent scaling, letterboxing and board offsets are all measured.
 set('transform',pose(0,0));const o=center();
 set('transform',pose(100,0));const a=center();
 set('transform',pose(0,100));const b=center();
 const ax=(a.x-o.x)/100,ay=(a.y-o.y)/100,bx=(b.x-o.x)/100,by=(b.y-o.y)/100,det=ax*by-ay*bx;
 if(!det)return false;
 const dx=innerWidth*view.x-o.x,dy=innerHeight*view.y-o.y,to=pose((dx*by-dy*bx)/det,(dy*ax-dx*ay)/det);
 if(animate){
  set('transform',from);board.getBoundingClientRect();
  set('transition',`transform ${VICTORY_CAMERA.ms}ms cubic-bezier(.22,.8,.24,1)`);
 }
 set('transform',to);coverVictoryScene(cam,tile,w*k,view,animate);return true;
}
function focusFallenGeneral(){
 clearVictoryCamera();
 const p=fallenGeneralHex(),board=$('#board'),at=p&&`#tiles [data-hex="${E.key(p)}"]`;
 if(!board||!at||!$(at))return false;
 // The crew's glass rides whole: figures, marks and numbers move with the board.
 const layers=[board,document.getElementById('crew-stage')].filter(Boolean).map(el=>({el,old:['transform','transition'].map(k=>[k,el.style.getPropertyValue(k),el.style.getPropertyPriority(k)])}));
 const island=$('#island'),scene=island&&[island.getAttribute('transform'),island.style.transition];
 const refit=()=>aimVictoryCamera(false);
 victoryCamera={board,at,p,layers,island,scene,refit,base:getComputedStyle(board).transform||'none',crown:victoryCrown(p)};
 $('#tokens').after(victoryCamera.crown);
 document.body.classList.add('victory-camera');
 if(!aimVictoryCamera(settings.motion&&!REDUCE_MQ.matches&&!document.body.classList.contains('reduced-motion'))){clearVictoryCamera();return false;}
 addEventListener('resize',refit);
 return true;
}
function clearVictoryCamera(){
 const cam=victoryCamera;if(!cam)return;victoryCamera=null;
 removeEventListener('resize',cam.refit);cam.crown.remove();document.body.classList.remove('victory-camera');
 for(const {el,old} of cam.layers)for(const [k,v,priority] of old){if(v)el.style.setProperty(k,v,priority);else el.style.removeProperty(k);}
 if(cam.island){const [t,transition]=cam.scene;cam.island.style.transition=transition;if(t===null)cam.island.removeAttribute('transform');else cam.island.setAttribute('transform',t);}
}

// First Battle victory (V2). Transparent overlay above the live board.
// eyebrow and reason must already be HTML-escaped by the caller.
function winSceneHTML(eyebrow,reason){
 return `<div class="ws-top"><p class="ws-eyebrow">${eyebrow}</p>
 <svg class="ws-rule" viewBox="0 0 270 10" aria-hidden="true" focusable="false"><path d="M0 5L121 3.5 126 5 121 6.5ZM270 5L149 3.5 144 5 149 6.5ZM135 0L142 5 135 10 128 5Z"/></svg></div>
 <div class="ws-panel"><div class="ws-banner">
 <svg class="ws-cloth" viewBox="0 418 390 139" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="ws-edge" d="M0 439L195 420 390 439V535L195 555 0 535Z"/><path class="ws-red" d="M9 446L195 429 381 446V525L195 544 9 525Z"/><path class="ws-glow" d="M9 524V447L195 430 381 447 207 459Z"/></svg>
 <h2 class="ws-title">Victory</h2></div>
 <p class="ws-reason">${reason}</p>
 <div class="ws-actions"><button type="button" class="ws-play" id="retry-training"><img class="ws-play-art" src="ferry/playbill-skip.webp" alt="" draggable="false"><span class="ws-play-label">Play again</span></button>
 <button type="button" class="ws-home" id="training-home">Back to Home</button></div></div>`
}

function showFinalTile(name,reason,again,home,normal=false){
 const html=winSceneHTML(esc(name),esc(reason))
 modal(normal?html.replace('id="retry-training"','id="rematch"').replace('id="training-home"','id="result-home"'):html,'win-scene')
 $(normal?'#rematch':'#retry-training').onclick=again
 $(normal?'#result-home':'#training-home').onclick=home
 if(normal)focusFallenGeneral()
}

function offerGuestName(){
 const form=document.createElement('form')
 form.id='first-name'
 form.innerHTML=`<label for="guest-name">Choose your username</label>
 <input id="guest-name" maxlength="20" autocapitalize="none" autocomplete="off" spellcheck="false" enterkeyhint="go" aria-describedby="name-note" placeholder="Username">
 <small id="name-note" aria-live="polite">Optional · Saved on this device</small>`
 $('.win-scene .ws-reason').replaceWith(form)
 const input=$('#guest-name'),note=$('#name-note'),hint=note.textContent
 function error(message){
  note.textContent=message
  input.setAttribute('aria-invalid','true')
  input.focus()
 }
 input.oninput=()=>{input.removeAttribute('aria-invalid');note.textContent=hint}
 form.onsubmit=e=>{e.preventDefault();$('.win-scene .ws-actions button').click()}
 for(const button of $$('.win-scene .ws-actions button')){
  const go=button.onclick
  button.onclick=()=>{
   const name=input.value.trim()
   if(name){
    if(!validUsername(name))return error('Use 3–20 letters, numbers, _ or -')
    if(School.ownerChanged())return error('Account changed. Reload to continue.')
    try{localStorage.setItem(guestNameKey,name)}
    catch{return error('Couldn’t save. Clear the name to skip.')}
   }
   go()
  }
 }
}
function finishTutorial(){
 const {n,firstWin}=tutorial,win=state.winner==='S'
 if(!settleTutorial())return
 tutorial.completed=true;spotlight.hide();tutor.hide()
 const gated=!!firstTutorialReturn&&!School.graduated(),next=win?Training.nextLesson(n):null
 // First Battle still unlocks everything and asks a guest for a name. The next
 // battle follows straight on, and the last one leads to the new Decks.
 const fresh=firstWin&&School.battlesPlayed()===0,askName=fresh&&n===1&&!account.signedIn&&!guestName()
 const openDecks=fresh&&!next
 const reason=openDecks?'Decks unlocked! Try your deck in a regular battle to open Campaign.':next?'Next · '+battles[next-1]:outcomeReason('S')
 if(win&&(fresh||fallenGeneralHex())){
  showFinalTile(battles[n-1],reason,()=>startTutorial(n),()=>exitTutorial())
  const primary=$('#retry-training')
  if(openDecks){
   primary.id='next-training'
   primary.querySelector('.ws-play-label').textContent='Decks'
   primary.onclick=()=>{onGraduation=null;exitTutorial();if(!tutorial)navigateWelcome('decks')}
  }else if(next&&!onGraduation){
   primary.id='next-training'
   primary.querySelector('.ws-play-label').textContent=battles[next-1]
   primary.onclick=()=>startTutorial(next,readTutorial(next))
   $('#training-home').insertAdjacentHTML('beforebegin','<button class="ws-home ws-replay" id="retry-training">Replay</button>')
   $('#retry-training').onclick=()=>startTutorial(n)
  }else{
   primary.querySelector('.ws-play-label').textContent='Continue'
   primary.id='training-done'
   primary.onclick=()=>exitTutorial()
   $('#training-home').id='retry-training'
   $('#retry-training').textContent='Replay'
   $('#retry-training').onclick=()=>startTutorial(n)
  }
  if(askName)offerGuestName()
  focusFallenGeneral()
  return
 }
 const title=win?'Victory!':state.winner?'Defeat':'Draw'
 modal(`<div class="eyebrow">${battles[n-1]}</div><h2 class="reward-title">${title}</h2>
 <p class="result-reason">${esc(outcomeReason('S'))}</p>
 ${state.winner?celebrate(state.winner,win):''}<div class="rs-side"><div class="modal-actions">
 ${next?'<button id="next-training" class="primary">'+battles[next-1]+' →</button>':''}
 ${!win?'<button id="retry-training" class="primary">Retry '+battles[n-1]+'</button>':''}
 ${gated?'<button id="training-home" class="'+(win&&!next?'primary':'secondary')+'">Back to Home</button>':
 '<button id="tutorial-done" class="'+(win&&!next?'primary':'secondary')+'">Continue to game</button><button id="review-training" class="secondary">Review a lesson</button>'}</div></div>`,
 'result match-sheet result-sheet standard-sheet reward-page outcome-'+(win?'win':'loss'))
 if($('#next-training'))$('#next-training').onclick=()=>startTutorial(next,readTutorial(next))
 if($('#retry-training'))$('#retry-training').onclick=()=>startTutorial(n)
 if(gated){
  $('#training-home').onclick=exitTutorial
  return
 }
 $('#tutorial-done').onclick=exitTutorial
 $('#review-training').onclick=()=>{firstTutorialReturn=null;exitTutorial();openHelpHub()}
}
function openHelpHub(){
 const list=Object.entries(Guides.titles)
 const general=id=>C.generals.find(g=>g.faction===id)
 const choices=(items)=>items.map(([id,label])=>`<button class="secondary${general(id)?' gb-crew':''}" data-guide="${esc(id)}">${general(id)?`<span class="guide-medal" aria-hidden="true">${Field.crewPortrait(general(id).id)}</span>`:''}<span>${esc(label)}</span></button>`).join('')
 const heist=([id])=>id.startsWith('heist'),faction=([id])=>!!general(id)
 // Retired lessons stay listed only while one is in progress.
 const lessons=[1,2,3,4].filter(n=>Training.LESSONS.includes(n)||readTutorial(n))
 const battle=(n,i)=>{
  const name=battles[n-1],status=readTutorial(n)?'Resume':School.completed(n)?'Complete':''
  return `<button class="secondary gb-battle" data-training="${n}" aria-label="Battle ${i+1}: ${name}${status?', '+status.toLowerCase():''}"><b class="gb-number">${i+1}</b><span>${name}${status?`<small>${status}</small>`:''}</span></button>`
 }
 modal(`<header class="guide-head">${closeButton()}<h2>Help &amp; Tutorials</h2></header><div class="guide-mode" data-user-text>Field guide</div>
 <div class="help-body school-list" data-user-text><button class="primary" id="all-training"><span>${readTutorial()||nextTrainingBattle()>1?`Continue training &middot; ${battles[nextTrainingBattle()-1]}`:'Start First Battle'}</span></button>
 <div class="gb-pairs">${lessons.map(battle).join('')}</div>
 <h3>Rules &amp; practice</h3>
 <div class="gb-tiles"><button class="secondary" id="training-rules">${guideMedallion(0)}<span>Battle controls &amp; rules</span></button>
 <button class="secondary" id="training-glossary">${guideMedallion(1)}<span>Search the glossary</span></button>
 <button class="secondary" id="training-puzzles">${guideMedallion(3)}<span>Tactical puzzles</span></button></div>
 <h3>Meet the factions</h3><div class="gb-pairs">${choices(list.filter(faction))}</div>
 <h3>Core Heist</h3><div class="gb-pairs">${choices(list.filter(heist))}</div>
 <h3>Replay a screen guide</h3><div class="gb-pairs">${choices(list.filter(x=>!faction(x)&&!heist(x)))}</div>
 <h3>Beginner tips</h3>
 <div class="gb-pairs gb-tips"><button class="secondary" id="toggle-guides">Tips · ${School.enabled()?'On':'Off'}</button>
 <button class="secondary" id="reset-guides">Reset beginner tips</button></div></div>`,'school-hub match-sheet guidebook')
 $('[data-close]').onclick=()=>welcome('battle')
 $('#all-training').onclick=()=>tutorialIntro()
 $$('[data-training]').forEach(b=>b.onclick=()=>tutorialIntro(+b.dataset.training))
 $('#training-rules').onclick=()=>help('basics',openHelpHub)
 $('#training-glossary').onclick=()=>help('keywords',openHelpHub)
 $('#training-puzzles').onclick=()=>lessonsMenu(openHelpHub)
 $('#toggle-guides').onclick=e=>{School.setTips(!School.enabled());e.currentTarget.textContent='Tips · '+(School.enabled()?'On':'Off')}
 $('#reset-guides').onclick=()=>{School.setTips(true,true);openHelpHub();toast('Beginner tips reset.')}
 $$('[data-guide]').forEach(b=>b.onclick=()=>Guides.replay(b.dataset.guide))
}


installBugReport(()=>({
 tab:homeTab,lesson:tutorial?.n,step:tutorial?.step,
 page:replay?'Replay':campaignRun?'Campaign battle':onlineEnabled?'Online battle':'Battle',
 mode:state?.mode,phase:state?.phase,action:mode,unit:state?.units[actorId]?.characterId
}));
$('#footer-status').textContent='RELAY · COLLECTION PLAY';installForecast();dragOrders(dragPlan,$('#board'),xy);installHoldInspection();installRadioKeys();{const hint=$('#rotate-hint');if(sessionStorage.getItem('relay.landscape')==='1')document.documentElement.classList.add('landscape-ok');const sync=()=>{const vis=!!hint&&getComputedStyle(hint).display!=='none';if(vis===rotationBlocksPlay)return;rotationBlocksPlay=vis;$('#modal-root').inert=vis;syncBattleAccess();if(vis)$('#rotate-continue')?.focus({preventScroll:true});};setTimeout(sync,600);matchMedia('(orientation:landscape)').addEventListener?.('change',sync);$('#rotate-continue')?.addEventListener('click',()=>{document.documentElement.classList.add('landscape-ok');try{sessionStorage.setItem('relay.landscape','1');}catch{}sync();});addEventListener('resize',sync);sync();}{const bw=$('.board-wrap');if(bw&&'ResizeObserver' in window)new ResizeObserver(()=>requestAnimationFrame(placeDock)).observe(bw);}applySettings();
const inviteCode=new URLSearchParams(location.hash.slice(1)).get('room');
// Browsers may reuse the open Battle menu when only the invite fragment changes.
// Prefill the join form there, never displace a battle, lesson or editor.
window.addEventListener('hashchange',()=>{
 const code=new URLSearchParams(location.hash.slice(1)).get('room');
 if(/^[A-F0-9]{16}$/i.test(code||'')&&$('.modal.home #battle')&&!$('.route-stage,#bug-form[open]')&&!tutorial)onlineIntro(code);
});
await Promise.all([menuPaintsReady,document.fonts?.load(Field.enabled()?'16px Space':'700 16px RelayDeckHand').catch(()=>{})]);
const gameQuery=new URLSearchParams(location.search);
const trialRequested=!inviteCode&&gameQuery.has('starter-trial');
 try{if(!trialRequested&&!standalonePractice&&account.signedIn){const [session,crew,spell,rewards]=await Promise.all([import('./progression/account-ui-session.js'),import('./progression/crew-view.js'),import('./progression/catalog-view.js'),import('./progression/rewards-view.js')]);
 const {data:verified}=await account.request();
 const api=await session.openAccountCollectionUI({account});
 document.head.append(Object.assign(document.createElement('link'),{rel:'stylesheet',href:'ferry/rewards.css'}));
 collectionUI=api;collectionUI.subscribe(()=>{policyMemo=null;levelOwner=null;levelProfile=null;landingPages.clear();applyArenaAmbientTheme(document,collectionUI?.getArenaView?.());});applyArenaAmbientTheme(document,collectionUI?.getArenaView?.());rewardsView=rewards;crewMount=crew.mountCrew;spellMount=spell.mountSpellDetail;scopeCollectionLocal(verified);$('#footer-status').textContent='COLLECTION · SYNCED TO ACCOUNT';
 }else $('#footer-status').textContent='GUEST · CAMPAIGN SAVED ON THIS DEVICE';
 }catch(err){collectionUI=null;if(account.signedIn){savedDecks=[];custom=null;bindPractice(null);}collectionError=err.message;$('#footer-status').textContent='COLLECTION UNAVAILABLE · FIXED-STAT PRACTICE';}
 if(collectionUI){const reconcile=()=>{const rev=collectionUI?.snapshot().revision;if($('.modal.home')&&landingKey())refreshCollection()?.then(after=>{if(after.revision!==rev&&landingKey())welcome(homeTab);}).catch(e=>toast(e.message));};addEventListener('pageshow',reconcile);addEventListener('focus',reconcile);}

const trainingReady=School.attach(account)
Guides.install({enabled:School.enabled,seen:School.seen,mark:School.mark,startLesson,openHelp:openHelpHub,
 openScreen:id=>{if(['robots','aliens','squirrels','frost'].includes(id))return navigateWelcome('factions',{realm:id});const open={home:()=>welcome('battle'),decks:()=>welcome('decks'),custom:()=>{if(!blockedPage('quick-play')){returnHome=true;setup(activeDeck().id)}},arenas:openArenas,friends:()=>onlineIntro(),account:()=>welcome('account'),builder:()=>{returnHome=true;builderFrom='home';crewBuilder()}};open[id]?.()},
 finishLesson:()=>{scene=null;welcome('battle')},suppress:()=>!!(tutorial||replay||onlineEnabled||trainingProgress()<2)})
void recoverPractice();
if(savedGame?.state.phase==='ended')archiveMatch(savedGame.state,savedGame.initial);
// A settings write or a checkpoint is not permission to leave onboarding.
// Grandfather players of the retired tutorial who have no current training run.
let legacyVisit=false
try{legacyVisit=firstVisitChoice==='tutorial'&&!!localStorage.getItem('relay.tutorial.v2')&&!readTutorial()&&!School.completed(1)}catch{}
const firstGuest=!account.signedIn&&!settings.tutorialComplete&&!School.graduated()&&(
 firstVisitChoice==='pending'||firstVisitChoice==='tutorial'&&!legacyVisit||
 !firstVisitChoice&&!savedGame&&!custom&&!savedDecks.length&&!readTutorial()&&!School.completed(1)&&!legacyVisit)
if(account.signedIn)await trainingReady
enrolled=routeStored()||firstGuest||School.battlesPlayed()!==null
routeReady=true
const onboarding=enrolled&&trainingProgress()<2
if(onboarding){
 School.beginPath()
 enrollRoute()
 if(firstVisitChoice!=='tutorial'||account.signedIn)rememberFirstVisit('pending')
}
// Campaign also gates direct entry. Mark established profiles that predate the invitation.
if(!account.signedIn&&!onboarding&&(!firstVisitChoice||['pending','tutorial'].includes(firstVisitChoice)))rememberFirstVisit('existing')
if(!onboarding&&trialRequested)await beginStarterTrial(gameQuery.get('starter-trial'),gameQuery.get('play')==='ranked');
else if(!onboarding&&!inviteCode&&gameQuery.get('onboarding')==='1'&&collectionUI&&(collectionUI.campaign().needsStarter||gameQuery.get('entry')==='campaign')){location.replace('./campaign/'+(gameQuery.get('play')==='ranked'?'?play=ranked':''));}
else if(!onboarding&&!inviteCode&&gameQuery.get('campaign')==='battle')await (account.signedIn?resumeAuthoritativeBattle({expected:'campaign'}):resumeCampaignBattle());
else if(!onboarding&&!inviteCode&&gameQuery.get('board-test')==='1')startBoardTest();
else{
 drawTiles();render();
 if(!onboarding&&!inviteCode){
  // Prepare and bind every first tab in one non-yielding startup pass. The host
  // cannot be seen, tapped or measured as an active screen during preparation.
  // No simulated clicks, game actions or asynchronous route commits are involved.
  const root=$('#modal-root');root.hidden=true;root.style.display='none';
  swappingLanding=preparingLanding=true;
  try{for(const tab of ['decks','factions']){
   welcome(tab);landingPages.set(tab,root.firstElementChild);root.replaceChildren();
  }}finally{preparingLanding=false;root.hidden=false;root.style.removeProperty('display');}
  try{const dest=gameQuery.get('tab');welcome(['decks','factions','account'].includes(dest)?dest:'battle')}finally{swappingLanding=false;}
 }else if(!onboarding)welcome();
 // Fresh visitors decide once, before any requested ranked or friend entry.
 // A pending decision survives reloads; established players retain their normal route.
 const initialTab=['decks','factions','account'].includes(gameQuery.get('tab'))?gameQuery.get('tab'):'battle';
 const enterRequestedRoute=async()=>{if(!$('.modal.home'))welcome(initialTab);
  if(inviteCode)onlineIntro(inviteCode);
  else if(gameQuery.get('entry')==='campaign'&&gameQuery.get('play')!=='ranked'){campaignLink();}
  else if(gameQuery.get('play')==='ranked'&&!standalonePractice){if(collectionUI?.ranked()?.status==='matched'||collectionUI?.ranked()?.status==='queued')await resumeAuthoritativeBattle({expected:'ranked'});else openRanked();}
  else if(gameQuery.has('place'))openPlace(gameQuery.get('place'));
 };
 const direct=gameQuery.get('entry')==='tutorial'&&!inviteCode&&!gameQuery.has('play')
 let activeLesson
 try{activeLesson=Number(sessionStorage.getItem(trainingTab))}catch{}
 if(onboarding){
  // The home menu owns the first lesson and any resume. Never bypass a lock
  // with a deep link, or drop the guest into a blank board on reload.
  if(inviteCode||gameQuery.get('entry')==='campaign'||gameQuery.get('play')==='ranked'||gameQuery.has('place'))onGraduation=enterRequestedRoute
  const dest=gameQuery.get('tab')
  welcome(['account','factions','decks'].includes(dest)&&!routeLock(dest)?dest:'battle')
 }else if(direct||activeLesson&&!inviteCode&&!gameQuery.has('play')&&!gameQuery.has('entry')){
  if(account.signedIn)await trainingReady
  const progress=activeLesson&&readTutorial(activeLesson)
  if(progress)startTutorial(progress.n,progress)
  else if(direct)tutorialIntro()
  else await enterRequestedRoute()
 }
 else await enterRequestedRoute();
}
// Do not expose a partial raw board on a route reload: wait briefly for the actual played atlases.
if(gameQuery.get('campaign')==='battle'&&canonicalView?.room?.phase==='playing'&&!modalOpen){const assets=[...new Set(Array.from(document.querySelectorAll('#board image[href]')).map(e=>e.getAttribute('href')).filter(v=>v&&!v.startsWith('#')))];await Promise.race([Promise.allSettled(assets.map(src=>{const i=new Image();i.src=src;return i.decode?.()??Promise.resolve();})),new Promise(ok=>setTimeout(ok,2800))]);}
// Another tab can advance the same guest battle while this page is frozen.
function refreshOnboarding(){
 if(document.hidden)return
 if(enrolled&&!tutorial&&$('.modal.home')&&document.querySelector('.route-stage')){
  const badge=$('.route-stage strong')
  if(badge&&trainingProgress()===2){landingPages.clear();welcome('battle')}
 }
 if(tutorial){
  if(tutorial?.saveError){trainingPaused();return}
  if(School.ownerChanged()){
   // Keep the sign-in prompt unless another player has signed in.
   if(!tutorial?.paused||account.read())location.reload()
   return
  }
  let choice
  try{choice=localStorage.getItem(FIRST_VISIT_TUTORIAL)}catch{}
  if(!account.signedIn&&firstTutorialReturn&&choice!==firstVisitChoice&&(choice==='skip'||choice==='completed')){
   // Discard the stale view without saving its older lesson over the other tab.
   firstVisitChoice=choice
   if(tutorial)tutorial.completed=true
   exitTutorial()
   return
  }
 }
 if(!firstTutorialReturn||!tutorial||tutorial.completed||state.phase==='ended')return
 const latest=readTutorial(tutorial.n)
 if(School.graduated()&&tutorial.n===1){tutorial.completed=true;exitTutorial();return}
 if(School.completed(tutorial.n)){
  if(!School.graduated()){const n=firstUnfinishedBattle();startTutorial(n,readTutorial(n))}
  else {rememberFirstVisit('completed');exitTutorial()}
 }else if(latest&&(latest.v!==tutorial.version||latest.seed!==tutorial.seed||JSON.stringify(latest.events)!==JSON.stringify(tutorial.events))){
  startTutorial(latest.n,latest)
 }
}
document.addEventListener('visibilitychange',refreshOnboarding)
window.addEventListener('pageshow',refreshOnboarding)
window.addEventListener('focus',refreshOnboarding)
$('#app').inert=modalOpen||rotationBlocksPlay||entryActive();
$('#relay-boot')?.remove();
entryAfterBoot?.();entryAfterBoot=null;
// These are background detail upgrades, not prerequisites for a tap.
// Catalog thumbnails are already decoded. Request only the visible detailed
// faces when the player actually stays in Decks, not 143 requests during a tap.
let detailObserver;
function watchCatalogDetail(){
 detailObserver?.disconnect();const host=$('#modal-root .relay-deck-catalog');if(!host)return;
 const upgrade=im=>sharper(im.dataset.fullFace).then(item=>{if(item){im.src=item.url;delete im.dataset.fullFace}});
 if(!('IntersectionObserver' in window)){for(const im of host.querySelectorAll('img[data-full-face]')){im.src=im.dataset.fullFace;delete im.dataset.fullFace}return}
 detailObserver??=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){detailObserver.unobserve(e.target);if(e.target.dataset.fullFace)upgrade(e.target)}},{rootMargin:'80px'});
 for(const im of host.querySelectorAll('img[data-full-face]'))detailObserver.observe(im);
}
function upgradeMenuDetail(tab){
 if(Field.enabled())return;
 const srcs=({battle:['lagoon/home-wide.webp','lagoon/home-garden.webp','garden/dock.webp','lagoon/home-canopy.webp'],
  decks:['deck-catalog-assets/decks-approved.webp','garden/deck-kit.webp','lagoon/decks-canopy.webp'],
  factions:['garden/factions.webp','garden/foundry.webp','garden/deck-kit.webp','lagoon/factions-canopy.webp'],learn:['garden/learn.webp']})[tab]||[];
 clearTimeout(upgradeMenuDetail.timer);upgradeMenuDetail.timer=setTimeout(()=>{
  for(const src of srcs)sharper(src);
  for(const im of $$('#modal-root image[data-full-paint]'))sharper(im.dataset.fullPaint).then(item=>{if(item&&im.parentNode)im.setAttribute('href',item.url)});
  watchCatalogDetail();
 },130);
}
upgradeMenuDetail(homeTab);
if(collectionUI&&syncState==='saving')syncAccount();
function inspectBuilding(id){return lessonView(drawInspectBuilding,id)}
function drawInspectBuilding(id){
 const b=state.buildings?.[id];if(!b)return;const d=displayBuilding(CH[b.characterId]),card=!b.builderId&&C.cards.find(c=>c.effect?.buildingId===d.id);
 const frame=card?inspectorFace(card,b.team,card.energy):'<div class="field-portrait">'+Field.boardBuilding(d.id,b.team,130)+'</div>';
 modal(paintedPopup({id:d.id,title:d.name,frame,rarity:card?rarityLabel('card',card.id):'Built by '+name(b.builderId),
 rarityBadge:card?rarityBadge('card',card.id):'',rule:linkify(d.text),priceLabel:b.health+' / '+E.unitMaxHealth(b)+' HP',factsLabel:'Structure facts',
 owner:b.team===viewTeam()?'Your structure':'Rival structure',extra:'<p>'+(!E.buildingActive(state,b)?'Under construction · activates next own turn':d.faction==='robots'?(E.powered(state,b)?'Active · powered':'Active · disconnected'):'Active')+'</p>',actions:'<button class="inspector-codex" data-field-codex type="button">Structure rules</button>'}),'painted-inspector field-inspector');wireClose();$('[data-field-codex]').onclick=()=>inspectStructureJournal(id);
}
function inspectStructureJournal(id){return lessonView(drawInspectStructureJournal,id)}
function drawInspectStructureJournal(id){const b=state.buildings?.[id];if(!b)return;const d=displayBuilding(CH[b.characterId]),active=E.buildingActive(state,b),power=d.faction==='robots'&&active?(E.powered(state,b)?'Powered Circuit':'Disconnected'):'';modal(closeButton()+'<div class="eyebrow">'+(b.team===viewTeam()?'YOURS':'RIVAL')+' · '+factionName(d.faction)+' · BUILDING</div><div class="inspect-row">'+Field.boardBuilding(b.characterId,b.team,100)+'<div><h2>'+d.name+'</h2>'+(b.builderId?'Built by '+name(b.builderId):rarityBadge('unit',d.id))+'<p>'+linkify(active?'Active':'Under construction · activates next own turn')+'</p></div></div><div class="building-info-meta"><div class="book-stat health"><span>Health</span><b>'+b.health+' / '+E.unitMaxHealth(b)+'</b></div><div class="book-stat '+(d.faction==='robots'?'energy':'shield')+'"><span>'+ (d.faction==='robots'?'Power':'Status')+'</span><b>'+linkify(power||(active?'Active':'Under construction'))+'</b></div></div><div class="signature-box sb-card"><strong>Building ability</strong>'+(d.points?ptsHTML(d.points):'<p>'+linkify(d.text)+'</p>')+'</div><div class="building-rules sb-rules">'+sbHead('All buildings')+ptsHTML(b.builderId?['Built once per deployment. No card is attached.','Occupies one hex. Attack it or dismantle it for 1 energy.','Survives the builder. No discard or refund.']:C.crewInfo?.buildingRules?.points||["Buildings occupy hexes; attackable; no ranged sight blocking.","Destroy/dismantle: card returns to owner’s discard.","Phase Gate card stays until both gates removed."])+'</div>','match-sheet building-inspection page-sheet sb-sheet');wireClose();$('[data-close]').onclick=()=>inspectBuilding(id);}
function pickBuilding(id){const b=state.buildings?.[id];if(!b)return;if(hasSelection()&&available.some(a=>actionFocus(a).some(p=>E.eq(p,b.position)))){pickHex(b.position);return;}if(!humanTurn()||b.team!==state.activeTeam){if(humanTurn()&&hasSelection()){dismissOrder();return}inspectBuilding(id);return;}clearSelection();selectedBuilding=id;mode=['turret','cannon'].includes(b.kind)?'fire':['gate','tunnel'].includes(b.kind)?'travel':CH[b.characterId].faction==='robots'?'repair':'inspectStructure';actorId=mode==='fire'?b.id:null;recompute();render();}
function renderBuildings(){let layer=$('#building-tokens');if(!layer){layer=document.createElementNS('http://www.w3.org/2000/svg','g');layer.id='building-tokens';$('#tokens').before(layer);}const list=E.structures(state),ids=new Set(list.map(b=>'building-'+b.id));for(const el of [...layer.children])if(!ids.has(el.id))el.remove();
 for(const b of list){const d=CH[b.characterId],p=xy(b.position),active=E.buildingActive(state,b),on=active&&d.faction==='robots'&&E.powered(state,b),target=available.some(a=>actionFocus(a).some(v=>E.eq(v,b.position))),T=TEAM[b.team],w=d.name.length*6.4+18;let g=document.getElementById('building-'+b.id),fresh=false;if(!g){fresh=true;g=document.createElementNS('http://www.w3.org/2000/svg','g');g.id='building-'+b.id;g.dataset.buildingId=b.id;g.setAttribute('role','button');g.setAttribute('tabindex','0');g.onclick=e=>{e.stopPropagation();pickBuilding(b.id);};g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pickBuilding(b.id);}else if(e.key==='i'||e.key==='I'){e.preventDefault();inspectBuilding(b.id);}};g.setAttribute('aria-keyshortcuts','I');g.setAttribute('aria-description','Press I for full details');layer.append(g);}
  g.dataset.power=d.faction!=='robots'||on?1:0;g.setAttribute('class',`building ${active?'':'constructing'} ${target?'targetable':''}`);g.style.transform=`translate(${p.x}px,${p.y}px)`;g.setAttribute('aria-label',`${b.team===viewTeam()?'Your':'Rival'} ${d.name}, ${b.health} health, ${active?'active':'under construction'}`);
  if(!Field.building(g,{b,active,on,rival:b.team!==viewTeam(),badgeIcon}))g.innerHTML=`<path class="building-hit" d="${rhex(0,0,40)}" fill="transparent"/><g class="building-art">${Field.boardBuilding(b.characterId,b.team,58).replace('<svg ','<svg x="-29" y="-33" ')}</g><g transform="translate(0 ${target||actorId===b.id?12:28})">${hpPill(b.health,0,T,null,false)}</g>${!active?`<g transform="translate(0 -36)" pointer-events="none"><rect x="-32" y="-8" width="64" height="16" rx="8" fill="#f4c443" stroke="#102225" stroke-width="1.8"/><text y="4" text-anchor="middle" font-size="9" fill="#273f43" class="disp">BUILDING<title>CONSTRUCTING</title></text></g>`:on?badgeIcon(24,-20,'charge'):''}<g class="unit-name" transform="translate(0 -40)"><rect x="${-w/2}" y="-9" width="${w}" height="17" rx="8.5" fill="#102225"/><text y="4" text-anchor="middle" font-size="10" fill="#fbf4e4" class="disp">${d.name.toUpperCase()}</text></g>`;
  if(fresh&&renderBuildings.ready&&settings.motion&&!REDUCE_MQ.matches)g.animate([{transform:`translate(${p.x}px,${p.y+18}px) scale(.2,.05)`,opacity:0},{transform:`translate(${p.x}px,${p.y-8}px) scale(1.12,.9)`,opacity:1,offset:.6},{transform:`translate(${p.x}px,${p.y}px) scale(1)`}],{duration:520,easing:'cubic-bezier(.2,.9,.3,1.2)'});}
 renderBuildings.ready=true;
 let lines=$('#circuit-lines');if(!lines){lines=document.createElementNS('http://www.w3.org/2000/svg','g');lines.id='circuit-lines';lines.setAttribute('pointer-events','none');layer.before(lines);}const nodes=[...E.alive(state).filter(u=>CH[u.characterId].faction==='robots'),...E.structures(state).filter(b=>CH[b.characterId].faction==='robots'&&E.buildingActive(state,b))];const links=nodes.flatMap((u,i)=>nodes.slice(i+1).filter(v=>v.team===u.team&&E.dist(u.position,v.position)===1).map(v=>[u,v]));
 lines.innerHTML=links.map(([u,v])=>{const p=xy(u.position),q=xy(v.position),on=E.powered(state,u),pts=`x1="${p.x}" y1="${p.y+6}" x2="${q.x}" y2="${q.y+6}"`;return `<line ${pts} stroke="#102225" stroke-width="13" stroke-linecap="round" opacity=".9"/><line ${pts} stroke="${on?'#ffd23f':'#8fa3a0'}" stroke-width="7" stroke-linecap="round"/>${on?`<line class="circuit-flow" ${pts} stroke="#fff6c2" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="3 9"/>`:''}`;}).join('')+links.flatMap(l=>l).filter((n,i,a)=>a.indexOf(n)===i).map(n=>{const p=xy(n.position),on=E.powered(state,n);return `<circle cx="${p.x}" cy="${p.y+6}" r="9" fill="${on?'#ffd23f':'#8fa3a0'}" stroke="#102225" stroke-width="3"/>`;}).join('');}
function badgeIcon(x,y,id,count){return `<g transform="translate(${x} ${y})" pointer-events="none"><circle r="10.5" fill="#fbf4e4" stroke="#102225" stroke-width="2"/><g transform="translate(-8.4 -8.4) scale(.7)">${inkIcons[id]}</g>${count!=null?`<g transform="translate(8 7)"><circle r="6.5" fill="#102225"/><text y="3.4" text-anchor="middle" font-size="9" fill="#fff" class="disp">${count}</text></g>`:''}</g>`;}
function wireSelectedText(){const text=$('#selected-details .selected-card-text');if(!text)return;requestAnimationFrame(()=>{if(!text.classList.contains('open'))text.classList.toggle('fits',text.scrollHeight<=text.clientHeight+1);});text.onclick=e=>{if(e.target.closest('[data-kw]'))return;textOpen=!textOpen;text.classList.toggle('open',textOpen);};}
function renderBuildingCommand(){const b=state.buildings?.[selectedBuilding];if(!b){clearSelection();return;}const d=displayBuilding(CH[b.characterId]),active=E.buildingActive(state,b),isGun=['turret','cannon'].includes(b.kind),isGate=['tunnel','gate'].includes(b.kind),human=humanTurn(),ops=[...(isGun?[['fire','Fire · 1⚡'+(sharedRes(state.players[b.team]?.faction)?' + 1 '+sharedRes(state.players[b.team].faction):'')]]:[]),...(isGate?[['travel','Travel · 1⚡ + Move']]:[]),...(d.faction==='robots'?[['repair','Repair · 1⚡']]:[]),['dismantle','Dismantle · 1⚡']];$('#selected-details').innerHTML='<div class="sel-card '+d.faction+'"><div class="sel-head"><span class="sel-actor bld '+(b.team===viewTeam()?'':'enemy')+'">'+buildingArt(b.characterId,b.team,40)+'</span><div class="sel-title"><span class="sel-name">'+d.name+'</span><small class="sel-meta">'+b.health+' / '+E.unitMaxHealth(b)+' HP · <span class="building-state">'+(!active?'Under construction · activates next turn':d.faction==='robots'?(E.powered(state,b)?'Powered Circuit':'Disconnected: link to general, Volt or Generator'):'Active')+'</span></small></div></div><p class="selected-card-text '+(textOpen?'open':'')+'">'+linkify(d.text)+'</p></div><div class="building-actions">'+ops.map(([key,label])=>'<button data-building-mode="'+key+'" class="mode-btn '+(mode===key?'active':'')+'" '+(!human?'disabled':'')+'>'+label+'</button>').join('')+'</div>';wireSelectedText();
 $$('[data-building-mode]').forEach(el=>el.onclick=()=>{mode=el.dataset.buildingMode;actorId=['fire','dismantle'].includes(mode)?b.id:null;selectedAction=null;focused=null;recompute();if(mode==='dismantle')selectedAction=available[0]||null;finishSelection(mode==='dismantle');});
 if(['repair','travel'].includes(mode)){const crew=E.alive(state,b.team).filter(u=>!u.isGeneral&&E.dist(u.position,b.position)===1);$('#selected-details').insertAdjacentHTML('beforeend','<div class="actor-choices" data-label="'+(crew.length?'WHO USES IT?':'NO CREW BESIDE THIS BUILDING')+'">'+crew.map(u=>'<button data-actor="'+u.id+'" class="mode-btn '+(actorId===u.id?'active':'')+'">'+robot(u.characterId,b.team,22).replace('<svg ','<svg class="mini" ')+CH[u.characterId].name+'</button>').join('')+'</div>');$$('[data-actor]').forEach(el=>el.onclick=()=>chooseActor(el.dataset.actor));}
 let instruction=selectedAction?'Tap a highlighted target to act.':mode==='dismantle'?'Tap Dismantle to remove this building.':!active&&mode!=='repair'?'Still under construction.':mode==='fire'?b.fireUsedTurn===state.globalTurn?'This building already fired this turn.':!E.powered(state,b)?'Reconnect this building to power.':sharedRes(state.players[b.team].faction)&&state.players[b.team].resource<1?'Firing needs 1 shared '+sharedRes(state.players[b.team].faction)+'.':available.length?'Choose a highlighted enemy.':'No crew or buildings in range.':mode==='travel'?'Choose a crew member beside this entrance.':mode==='inspectStructure'?'Passive structure. Tap Dismantle to remove it.':'Choose an adjacent robot to repair.';
 if(mode==='travel'&&actorId){const u=state.units[actorId];instruction=E.rooted(state,u)?'This unit is Rooted; travel is blocked.':E.carries(state,u)?'Core carriers cannot use tunnels or gates.':basicUsed(u,'step')?'This unit already used its basic Move this turn.':!available.length?'Pair the entrances and clear an exit.':'Choose a highlighted exit hex.';}
 if(state.players[b.team].energy<1)instruction='Not enough energy.';$('#instruction').textContent=instruction;if(selectedAction)$('#preview').innerHTML=previewHTML(selectedAction);}

var Ult=createUltimateUI({card:u=>crewCard(CH[u.characterId],null,rarityLabel('unit',u.characterId)),E,state:()=>state,view:viewTeam,human:humanTurn,xy,esc,name,icon:inkIcon,crew:Living.order,modal,closeModal,commit,toast,ultimateNotice,render,clearSelection:()=>clearSelection(),onAim:()=>{if(tutorial?.step)renderTutorial()}});
Ult.sync();
