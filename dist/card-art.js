// RELAY card illustrations. One hand-drawn SVG per card id, in the same ink style as the crew and buildings:
// flat fills, a single ink outline (#273f43, round joins), one highlight per shape, no gradients or text.
// Drawn in a 64×64 box centred on 0,0 (keep everything inside ±29). See CARD_ART.md for the rules and checklist.
// Cards without an entry fall back to the old effect icon (or the owner portrait), so factions can be added in batches.
const I='#273f43',CR='#f7eee0',T='#3dafa5',TD='#267e7d',TL='#a8e6dc',G='#f4c443',GD='#d39a24',GL='#fff1b0',M='#c6cfbc',MD='#8fa39b',
 B='#4a8fc9',BL='#8cc7f5',O='#ff8f4a',OL='#ffd9a8',R='#ef7a63',RL='#ffc9bc',P='#b79be0',PD='#8861a1',W='#ffffff';
const at=(x,y,s,body,r=0)=>`<g transform="translate(${x} ${y})${r?` rotate(${r})`:''}${s!==1?` scale(${s})`:''}">${body}</g>`;
// Shared parts
const shield=(fill=B,hi=BL)=>`<path d="M0-12 10-8v6C10 6 0 12 0 12S-10 6-10-2v-6z" fill="${fill}"/><path d="M0-8.5V8" stroke="${hi}" stroke-width="2.2" fill="none"/>`;
const bolt=(fill=G)=>`<path d="M3-12-7 2h6l-3 10L8-3H2z" fill="${fill}"/>`;
const heart=(fill=R)=>`<path d="M0 10S-11 3.5-11-3.5a5.5 5.5 0 0 1 11-2.2 5.5 5.5 0 0 1 11 2.2C11 3.5 0 10 0 10z" fill="${fill}"/><path d="M-6.5-5.5a2.5 2.5 0 0 1 2.8-1.6" stroke="${RL}" stroke-width="2" fill="none"/>`;
const burst=(fill=O,core=OL)=>`<path d="m0-13 3 6.5 7-1.6-4.2 5.8 5.8 3.8-7 .9.4 7.1L0 3.2l-5 5.3.4-7.1-7-.9 5.8-3.8L-10-8.1l7 1.6z" fill="${fill}"/><circle r="3" fill="${core}" stroke="none"/>`;
const mark=(fill=P)=>`<circle r="9" fill="${fill}"/><circle r="4.5" fill="${W}"/><circle r="1.6" fill="${I}" stroke="none"/><path d="M0-14v4M0 10v4M-14 0h4M10 0h4" fill="none"/>`;
const sparks=(fill=G)=>`<path d="M0-6v-5M5 3l4 3M-5 3l-4 3" stroke="${fill}" stroke-width="2.6" fill="none"/>`;
const gear=(fill=M,r=9)=>{let d='';for(let i=0;i<8;i++){const a=i*Math.PI/4;d+=`M${(Math.cos(a)*r).toFixed(1)} ${(Math.sin(a)*r).toFixed(1)}L${(Math.cos(a)*(r+4)).toFixed(1)} ${(Math.sin(a)*(r+4)).toFixed(1)}`;}return `<path d="${d}" stroke="${I}" stroke-width="5.5" fill="none"/><path d="${d}" stroke="${fill}" stroke-width="2.6" fill="none"/><circle r="${r}" fill="${fill}"/><circle r="${(r*.4).toFixed(1)}" fill="${CR}"/>`;};
const arrowHead=(x,y,a,fill=CR)=>at(x,y,1,`<path d="M-5-5 5 0-5 5z" fill="${fill}"/>`,a);
const battery=(fill=T,level=1)=>`<rect x="-9" y="-13" width="18" height="26" rx="4" fill="${CR}"/><rect x="-4" y="-17" width="8" height="5" rx="1.5" fill="${MD}"/><rect x="-6" y="${(10-19*level).toFixed(1)}" width="12" height="${(19*level).toFixed(1)}" rx="2" fill="${fill}" stroke="none"/>`;
const hexTile=(fill=TL)=>`<path d="M0-9 8-4.5v9L0 9-8 4.5v-9z" fill="${fill}"/>`;
const bot=(fill=T)=>`<rect x="-7" y="-7" width="14" height="12" rx="3" fill="${fill}"/><rect x="-4.5" y="-4" width="9" height="4" rx="1.5" fill="${CR}"/><path d="M-5 5v4M5 5v4"/>`;
const speed=(x,y,c=CR)=>at(x,y,1,`<path d="M0-6h-10M2 0h-14M0 6h-10" stroke="${c}" stroke-width="2.6" fill="none"/>`);
// Curved arrow (quadratic) with its head aimed along the end tangent.
const qArrow=(x1,y1,cx,cy,x2,y2,c=T,w=3.6)=>{const a=Math.atan2(y2-cy,x2-cx)*180/Math.PI,h=w*1.55;return `<path d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}" fill="none" stroke="${I}" stroke-width="${w+2.6}"/><path d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}" fill="none" stroke="${c}" stroke-width="${w}"/>${at(x2,y2,1,`<path d="M${(h*.4).toFixed(1)} 0 ${(-h).toFixed(1)} ${(-h).toFixed(1)} ${(-h).toFixed(1)} ${h.toFixed(1)}z" fill="${c}"/>`,Math.round(a))}`;};
const puff=(x,y,s=1)=>at(x,y,s,`<path d="M-7 3a4 4 0 0 1 0-7 5 5 0 0 1 9-2 4 4 0 0 1 6 3 3.5 3.5 0 0 1-1 6z" fill="${W}"/>`);

export const CARD_ART={
 // ── The Circuit · personal cards ──────────────────────────────
 // Patch
 sig_siphon:`${at(-12,-4,1.05,shield(B,BL))}<path d="M-15-8l6 5-3 3 4 4" fill="none" stroke="${I}" stroke-width="1.8"/>${qArrow(-4,-13,14,-22,15,0,TL,3.4)}${at(14,13,.75,shield(BL,W))}${at(-15,15,.55,burst())}`,
 sig_patch_up:`${at(0,1,1.45,heart())}<rect x="-14" y="-3" width="28" height="9" rx="3" fill="${CR}" transform="rotate(-24)"/><path d="M-6-1v4M0-3v4M6-5v4" stroke="${MD}" stroke-width="2" transform="rotate(-24)"/>${at(17,-16,.7,`<path d="M-6 0h12M0-6v12" stroke="${T}" stroke-width="5"/>`)}`,
 // Coil
 sig_brace:`<rect x="-12" y="-17" width="24" height="32" rx="5" fill="${B}"/><rect x="-7" y="-12" width="14" height="22" rx="3" fill="${BL}" stroke="none"/><circle cx="-8" cy="-13" r="1.4" fill="${I}" stroke="none"/><circle cx="8" cy="-13" r="1.4" fill="${I}" stroke="none"/><circle cx="-8" cy="11" r="1.4" fill="${I}" stroke="none"/><circle cx="8" cy="11" r="1.4" fill="${I}" stroke="none"/><path d="M-19-6l-7 6 7 6M19-6l7 6-7 6" fill="none" stroke="${O}" stroke-width="3.4"/>`,
 sig_intercept:`${qArrow(-18,-6,-2,-28,16,-10,T,3.6)}${qArrow(18,6,2,28,-16,10,T,3.6)}${at(0,0,.95,shield())}`,
 // Loom
 sig_link_line:`<path d="M-20 10-2-6 18 8" fill="none" stroke="${G}" stroke-width="4"/><circle cx="-2" cy="-6" r="6" fill="${G}"/><circle cx="-2" cy="-6" r="2" fill="${GL}" stroke="none"/>${at(-20,12,.72,shield())}${at(19,10,.72,shield())}<path d="M-2-15v-6M-9-13l-3-4M5-13l3-4" stroke="${G}" stroke-width="2.4"/>`,
 sig_reel_in:`${at(17,0,1,`<path d="M8-12H-2a12 12 0 0 0 0 24H8V5H-2a5 5 0 0 1 0-10H8z" fill="${R}"/><path d="M3-12h5v7H3zM3 5h5v7H3z" fill="${M}"/>`)}${at(-17,0,.9,bot(TL))}<path d="M-6-6h7M-6 6h7" stroke="${O}" stroke-width="2.6" stroke-dasharray="2 3"/>${at(3,-6,1,`<path d="M-2-3 3 0-2 3z" fill="${O}"/>`)}${at(3,6,1,`<path d="M-2-3 3 0-2 3z" fill="${O}"/>`)}<path d="M6-18l3-4M2-20v-5" stroke="${G}" stroke-width="2.4"/>`,
 // Spark
 sig_tag:`${at(-6,4,1.1,mark())}<path d="M9-20v20" stroke="${I}" stroke-width="2.6"/><path d="M9-20h14l-4 5 4 5H9z" fill="${R}"/>${at(17,15,.55,mark())}`,
 sig_pulse:`<circle r="25" fill="none" stroke="${TL}" stroke-width="3" opacity=".7"/><circle r="17" fill="none" stroke="${T}" stroke-width="3.5"/><circle r="10" fill="${TD}"/>${at(0,0,.85,bolt())}`,
 // Fuse
 sig_scatterburst:`${at(0,0,1.25,burst())}${at(-20,-16,.45,burst(O,OL))}${at(20,-14,.42,burst(O,OL))}${at(-19,17,.4,burst(O,OL))}${at(20,17,.45,burst(O,OL))}`,
 sig_primer:`<rect x="-14" y="-2" width="20" height="18" rx="4" fill="${R}"/><rect x="-9" y="-6" width="10" height="5" rx="1.5" fill="${MD}"/><path d="M-4-6q2-12 13-12" fill="none" stroke="${I}" stroke-width="2.4"/>${at(12,-18,.7,sparks(G))}<circle cx="11" cy="-18" r="2.6" fill="${G}"/>${at(14,10,.75,mark())}`,
 // Glint
 sig_ricochet:`<rect x="16" y="-24" width="8" height="48" rx="3" fill="${M}"/><path d="M-26 14 4-6 16-14" fill="none" stroke="${G}" stroke-width="5"/><path d="M16-14 2-24" fill="none" stroke="${G}" stroke-width="3.4" stroke-dasharray="4 4"/>${at(16,-14,.55,burst(G,GL))}${at(-20,18,.6,burst())}`,
 sig_consume_signal:`<path d="M-17-17a24 24 0 0 1 34 0M-11-11a15 15 0 0 1 22 0" fill="none" stroke="${P}" stroke-width="3.6" opacity=".85"/><path d="M-6-4 0 2l6-6" fill="none" stroke="${CR}" stroke-width="3.4"/>${at(0,12,1.05,burst())}`,
 // Zip
 sig_slipstream:`<path d="M-26-10q18-10 38 0M-24 2q18-10 40 0M-20 14q16-8 34 0" fill="none" stroke="${TL}" stroke-width="4"/>${at(16,0,1,`<circle r="9" fill="${T}"/><circle r="3.5" fill="${CR}"/><path d="M-6-6 6 6M6-6-6 6" stroke="${TD}" stroke-width="1.6"/>`)}`,
 sig_snatch:`<path d="M-26 6q2-16 16-16" fill="none" stroke="${TL}" stroke-width="3.2"/><path d="M-15-2l-5-12M-6-4v-14M3-2l4-12" stroke="${I}" stroke-width="5.6"/><path d="M-15-2l-5-12M-6-4v-14M3-2l4-12" stroke="${M}" stroke-width="2.4"/><path d="M-17-2h22v11a7 7 0 0 1-7 7h-8a7 7 0 0 1-7-7z" fill="${T}"/><path d="M-12 4h12" stroke="${TL}" stroke-width="2"/>${at(17,-4,.85,shield())}`,
 // Hook
 sig_grapple:`<path d="M4-10 26-26" stroke="${MD}" stroke-width="2.6" stroke-dasharray="2 4"/><path d="M0-8V14M0 14q-14 0-15-13M0 14q14 0 15-13M-9-2h18" fill="none" stroke="${I}" stroke-width="7"/><path d="M0-8V14M0 14q-14 0-15-13M0 14q14 0 15-13M-9-2h18" fill="none" stroke="${M}" stroke-width="3.4"/><path d="M-19 3l4-7 4 6M11 2l4-6 4 7" fill="${M}"/><circle cy="-12" r="4.5" fill="${TD}"/><circle cy="-12" r="1.6" fill="${CR}" stroke="none"/>`,
 sig_repulsor:`<rect x="-24" y="-9" width="16" height="18" rx="5" fill="${T}"/><circle cx="-11" cy="0" r="5" fill="${GL}"/><path d="M-1-12q7 12 0 24M7-17q10 17 0 34M16-21q12 21 0 42" fill="none" stroke="${G}" stroke-width="3.2"/>`,
 // Rook
 sig_lunge:`${speed(-12,0)}<rect x="-14" y="-6" width="18" height="12" rx="2" fill="${M}"/><path d="M4-11h12a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H4z" fill="${T}"/><path d="M10-11v22M16-11v22" stroke="${TD}" stroke-width="1.6"/>${at(24,-13,.5,burst())}`,
 sig_backstep:`${qArrow(16,-10,-2,-24,-18,-4,TL,3.6)}${at(10,8,1.25,`<path d="M-4 0c-.6-4 .4-9 3.6-9.4S3.6-5 3 0z" fill="${T}"/><path d="M-3.4 2.5h6l-.4 3a2.8 2.8 0 0 1-5.3 0z" fill="${T}"/>`)}${at(-14,12,.7,shield())}`,
 // Volt (general? no — crew Volt)
 sig_volt_capacitor:`${at(-6,2,1,battery(T,.7))}${at(-6,4,.55,bolt(GL))}${at(15,-8,.7,shield())}<path d="M6-14l4-4M8-6h5" stroke="${G}" stroke-width="2.6"/>`,
 sig_volt_arc:`<path d="M-18-12l5 9-6 4 5 9M18-12l-5 9 6 4-5 9M-14-16l8 5 6-5 8 5" fill="none" stroke="${G}" stroke-width="3"/><circle cx="-18" cy="-14" r="5.5" fill="${T}"/><circle cx="18" cy="-14" r="5.5" fill="${T}"/>${at(-2,14,.75,burst())}<circle cx="-14" cy="16" r="4" fill="${T}"/><circle cx="16" cy="16" r="4" fill="${T}"/>`,
 // Relay
 sig_relay_orders:`<rect x="-14" y="-18" width="26" height="34" rx="4" fill="${CR}"/><rect x="-7" y="-21" width="12" height="7" rx="2" fill="${MD}"/><path d="M-8-6h12M-8 1h8" stroke="${MD}" stroke-width="2.4"/><path d="M-8 9l4 4 8-9" fill="none" stroke="${T}" stroke-width="3.4"/>${at(16,-2,.75,shield())}${at(17,15,.55,bolt())}`,
 sig_relay_gate:`<ellipse cx="9" rx="12" ry="20" fill="${TD}"/><ellipse cx="9" rx="6" ry="13" fill="${TL}" stroke="none"/><path d="M-26 14q6-14 18-14" fill="none" stroke="${TL}" stroke-width="3" stroke-dasharray="1 5"/><path d="M-6-14l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="${GL}"/>${at(-20,-12,.5,shield())}`,
 // Bastion
 sig_bastion_battery:`${at(-6,2,1.1,battery(T,.55))}${at(-6,5,.5,heart(RL))}${at(16,-13,.6,shield())}${qArrow(14,-3,20,4,14,12,G,2.6)}`,
 sig_bastion_siege:`<path d="M-18 6q8-30 30-22" fill="none" stroke="${MD}" stroke-width="2.6" stroke-dasharray="2 5"/><circle cx="14" cy="-17" r="6" fill="${I}"/><circle cx="12" cy="-19" r="1.8" fill="${M}" stroke="none"/>${at(-18,14,.6,shield())}${at(-4,16,.6,shield())}${at(10,14,.6,shield())}`,
 // ── The Circuit · shared cards ────────────────────────────────
 fac_overcharge:`${at(0,2,1.1,battery(T,1))}${at(0,4,.6,bolt(GL))}${at(-17,-14,.55,bolt())}${at(17,-12,.55,bolt())}<path d="M-6-22l-3-4M6-22l3-4" stroke="${G}" stroke-width="2.6"/>`,
 fac_discharge:`${at(-12,-12,.75,battery(T,.4))}<path d="M-4-10 6-2 0 2l10 8" fill="none" stroke="${G}" stroke-width="4"/>${at(10,12,.8,burst())}${at(-15,16,.42,mark())}${at(23,-6,.42,mark())}`,
 fac_grid:`${at(-9,-6,.95,hexTile(TL))}${at(9,-6,.95,hexTile(TL))}${at(0,9,.95,hexTile(TL))}${at(-9,-6,.6,shield())}${at(9,-6,.6,shield())}${at(0,9,.6,shield())}`,
 fac_vent:`<rect x="-9" y="-6" width="18" height="18" rx="4" fill="${M}"/><circle cy="3" r="4.5" fill="${R}"/><path d="M-3 3h6" stroke="${CR}" stroke-width="2"/>${puff(-19,0,1.05)}${puff(-21,12,.8)}${puff(20,0,1.05)}${puff(21,12,.8)}<path d="M-4-6v-6q0-5 5-5" fill="none" stroke="${I}" stroke-width="3"/>${at(12,-17,.55,bolt())}`,
 fac_reboot:`${at(0,0,1,gear(M,10))}${qArrow(-20,-4,-6,-28,16,-12,T,3.4)}${qArrow(20,4,6,28,-16,12,T,3.4)}`,
 fac_rail:`<path d="M-24 10 20-12" stroke="${G}" stroke-width="7"/><path d="M-24 10 20-12" stroke="${GL}" stroke-width="2.4"/><rect x="-28" y="4" width="18" height="10" rx="3" fill="${TD}" transform="rotate(-26 -19 9)"/>${at(22,-13,.5,burst(G,GL))}<path d="M-16 0l4-9M-6-4l4-9M4-9l4-9" stroke="${T}" stroke-width="2.4"/>`,
 // ── Neutral cards (every faction) ──────────────────────────────
 cmd_dash:`${speed(-6,0)}${at(10,-2,1.1,`<path d="M-9 4V-6q0-5 5-5h3q4 0 4 5v4l7 3q3 1 3 5v2H-9z" fill="${T}"/><path d="M-9 6h22" stroke="${I}" stroke-width="3"/><path d="M-3-6h4M-3-2h5" stroke="${TL}" stroke-width="1.8"/>`)}`,
 cmd_strike:`<path d="M-22-14 20 12M-22 14 20-12" stroke="${M}" stroke-width="5.5"/><path d="M-22-14 20 12M-22 14 20-12" stroke="${I}" stroke-width="1.2"/>${arrowHead(20,12,32,O)}${arrowHead(20,-12,-32,O)}${at(0,0,.7,burst())}`,
 cmd_shove:`<rect x="4" y="-10" width="20" height="20" rx="4" fill="${R}"/><path d="M9-10v20M19-10v20" stroke="${I}" stroke-width="1.4" opacity=".5"/><path d="M-20-8h12a5 5 0 0 1 5 5v6a5 5 0 0 1-5 5h-12z" fill="${T}"/><path d="M-3-4h5M-3 1h6M-3 6h5" stroke="${I}" stroke-width="2.4"/><path d="M-26 0h-3" stroke="${CR}" stroke-width="2.6"/>`,
 cmd_swap:`<circle cx="-13" cy="2" r="8" fill="${T}"/><circle cx="13" cy="2" r="8" fill="${TL}"/>${qArrow(-14,-10,0,-24,12,-12,G,3.2)}${qArrow(14,14,0,28,-12,16,G,3.2)}`,
 cmd_guard:`${at(-12,8,.82,shield())}${at(12,8,.82,shield())}${at(0,-8,.95,shield(T,TL))}`,
 cmd_mark:`${at(-9,-5,1,`<path d="M0-12 10-8v6C10 6 0 12 0 12S-10 6-10-2v-6z" fill="${BL}"/><path d="M-3-12 2-3-3 2l4 6" fill="none" stroke="${I}" stroke-width="2"/>`)}<path d="M-20 8l-5 3M-16 12l-2 6" stroke="${BL}" stroke-width="2.6"/>${at(12,8,.9,mark())}`,
 cmd_bolt:`${at(10,10,.85,mark())}<path d="M-8-24-20-4h9l-5 14L4-12h-9l4-12z" fill="${G}"/>${at(-2,4,.55,sparks(O))}`,
 cmd_repair:`<rect x="-20" y="-4" width="40" height="22" rx="4" fill="${R}"/><path d="M-8-4v-5q0-3 3-3h10q3 0 3 3v5" fill="none" stroke="${I}" stroke-width="3"/><rect x="-20" y="2" width="40" height="5" fill="${RL}" stroke="none"/><path d="M-4 12h8M0 8v8" stroke="${CR}" stroke-width="3.4"/>${at(14,-16,.55,`<path d="M-6 0h12M0-6v12" stroke="${T}" stroke-width="5"/>`)}`,
 cmd_cleanse:`<path d="M0-20C6-10 13-4 13 5a13 13 0 0 1-26 0c0-9 7-15 13-25z" fill="${BL}"/><path d="M-6 3a6 6 0 0 0 5 6" fill="none" stroke="${W}" stroke-width="2.6"/><path d="M-21-12l2 4 4 2-4 2-2 4-2-4-4-2 4-2zM20 -4l1.6 3 3 1.6-3 1.6-1.6 3-1.6-3-3-1.6 3-1.6z" fill="${GL}"/>`,
 cmd_jam:`<path d="M-26 14a26 26 0 0 1 52 0z" fill="${P}" opacity=".35"/><path d="M-26 14a26 26 0 0 1 52 0" fill="none" stroke="${PD}" stroke-width="3" stroke-dasharray="5 4"/><path d="M-26 14h52" stroke="${I}" stroke-width="2.6"/>${at(0,0,.85,bolt(G))}<path d="M-10-10 10 10" stroke="${R}" stroke-width="3.4"/>`,
};

// Returns the card's illustration as an inline SVG, or '' when that card has no drawing yet.
export function cardIllustration(id,size=48){const body=CARD_ART[id];if(!body)return '';return `<svg class="card-illo" viewBox="-32 -32 64 64" width="${size}" height="${size}" aria-hidden="true"><g stroke="${I}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;}
export const hasCardArt=id=>Object.prototype.hasOwnProperty.call(CARD_ART,id);
