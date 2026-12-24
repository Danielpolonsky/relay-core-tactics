// Painterly semantic evolution illustrations. Selection is tied to the
// immutable authored branch's own hook/parameters/name/rule (not its base card).
// These are explanatory dioramas, not a claim of unique character models.
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
export const EVOLUTION_ART_NAMES=['move','split-move','damage','retaliate','guard','heal','cleanse','power','chill','thaw','spores','portal','push','pull','build','zone','delay','mark','link','royal'];
const explicit={
 'cmd_dash.1.a':['move','link'],'cmd_dash.1.b':['guard','zone'],
 'cmd_dash.2.a':['split-move','link'],'cmd_dash.2.b':['cleanse','move'],
 'cmd_dash.3.a':['link','split-move'],'cmd_dash.3.b':['move','split-move'],
 'patch.1.a':['heal','link'],'patch.1.b':['guard','heal'],
};
const patterns=[
 ['cleanse',/cleanse|remove one mark|shed mark|clear(?:ing|s)? (?:one |a |the )?(?:chill|mark|debuff|status)/i],
 ['split-move',/split.{0,32}(?:move|step)|movement budget|handoff|sharestep|allocate.{0,15}step|step budget/i],
 ['retaliate',/retaliat|counterfire|counterhit|hit back|counter attack/i],
 ['heal',/heal|mender|mending|wounded|triage|patient|repair/i],
 ['guard',/shield|guard|armor|absorb|protect|barrier/i],
 ['chill',/chill|freez|snow(?:ball|drift|storm|fall)|frost|icy|cold/i],
 ['thaw',/thaw|warm|melting/i],
 ['spores',/spore|infect|graft|fung|mycel/i],
 ['portal',/portal|blink|teleport|rift|phase gate/i],
 ['push',/push|repel|shove|forced move|knockback/i],
 ['pull',/pull|grapple|hook|reel|tug/i],
 ['build',/construction|build|summon|structure|deploy|seed|root/i],
 ['zone',/trap|field|zone|rune|empty hex|vacated hex|lily/i],
 ['delay',/delay|next turn|reserve|expiry|before next|turn end|one-use|waiting/i],
 ['damage',/damage|attack|jab|strike|hit|shot|bolt|pierc|blast/i],
 ['power',/energy|power|battery|charge|capacitor|volt|protocol/i],
 ['mark',/mark|aim|target|sight|vision|line of sight/i],
 ['link',/link|connect|adjacent|neighbor|pair|ally|allied/i],
 ['move',/movement|move|step|dash|path|travel|walk/i],
 ['royal',/royal|general|crown|order/i]
];
export function evolutionArtKinds(e){
 if(explicit[e.id])return explicit[e.id];
 const text=[e.name,e.summary,e.hook,JSON.stringify(e.params||{})].join(' ');
 const found=patterns.filter(([,re])=>re.test(text)).map(([kind])=>kind);
 if(!found.length)return ['mark'];
 return found;
}
export function evolutionArtHTML(e,faction='',side=0,peer=null){
 const types=evolutionArtKinds(e),samePrimary=side===1&&peer&&evolutionArtKinds(peer)[0]===types[0];
 const primary=samePrimary&&types[1]?types[1]:types[0],secondary=samePrimary&&types[1]?types[0]:types[1];
 const index=EVOLUTION_ART_NAMES.indexOf(primary),sub=secondary===undefined?null:EVOLUTION_ART_NAMES.indexOf(secondary);
 // Asset is one semantically authored diorama per primary effect, paired in a
 // compact emblem with the branch's real secondary mechanism. Left/right
 // border tint differentiates variants with the same type, not an invented effect.
 return '<span class="evo-illustration" data-evo-art="'+esc(primary)+'" data-evo-branch="'+esc(e.id)+'" data-evo-side="'+side+'" data-evo-faction="'+esc(faction)+'" aria-hidden="true"><img src="progression-card-assets/evolution-'+index+'.webp" alt="" draggable="false">'+(sub!=null?'<span class="evo-secondary"><img src="progression-card-assets/evolution-'+sub+'.webp" alt="" draggable="false"></span>':'')+'</span>';
}
