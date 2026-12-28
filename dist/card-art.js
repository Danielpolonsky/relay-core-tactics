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
// The Bloom parts: purple flesh, spores, pale glow.
const SK='#a69acb',SH='#786b9f',GW='#e9f2bd',PL='#d8c3ec',NV='#3b3358';
const spore=(fill=PD,dot=PL)=>`<path d="M0-8c3.5 0 4.6 2.2 7 3s3 4 2.2 6.5.4 4.2-1.6 5.8-4 1.2-6 2.2-4.8-.3-5.8-2.4S-8.3 4-7.6 1.6s.4-4.4 2.6-5.8S-3.3-8 0-8z" fill="${fill}"/><circle cx="-2.6" cy="-2.4" r="1.8" fill="${dot}" stroke="none"/><circle cx="3" cy="1.6" r="1.4" fill="${dot}" stroke="none"/><circle cx="-1.4" cy="4" r="1" fill="${dot}" stroke="none"/>`;
const eye=(iris=PD)=>`<path d="M-13 0q13-13 26 0-13 13-26 0z" fill="${W}"/><circle r="5.5" fill="${iris}"/><circle r="2.2" fill="${I}" stroke="none"/><circle cx="1.8" cy="-1.8" r="1" fill="${W}" stroke="none"/>`;
const blob=(fill=SK)=>`<path d="M-9 8q-4-14 2-18 7-5 14 0 6 4 2 18z" fill="${fill}"/><circle cx="-3" cy="-2" r="1.8" fill="${I}" stroke="none"/><circle cx="3" cy="-2" r="1.8" fill="${I}" stroke="none"/>`;
const tendril=(d,c=SK,w=5)=>`<path d="${d}" fill="none" stroke="${I}" stroke-width="${w+2.6}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const dots=(pts,c=PD,r=2.2)=>pts.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
// The Bramblefolk parts: wood, fur, acorns and leaves.
const WD='#98663f',WL='#c79a62',FR='#bd885c',AC='#e4b353',LF='#7fb069',LFD='#4f8a45';
const acorn=()=>`<path d="M-6-1h12v3q0 9-6 11-6-2-6-11z" fill="${AC}"/><path d="M-8-1q0-8 8-8t8 8z" fill="${WD}"/><path d="M0-9v-3" stroke="${I}" stroke-width="2.2"/><path d="M-3 3q0 4 2 6" fill="none" stroke="${GL}" stroke-width="1.6"/>`;
const leaf=(fill=LF)=>`<path d="M0 8q-10-6-6-16 10-2 12 8 0 5-6 8z" fill="${fill}"/><path d="M0 8-2-4" stroke="${LFD}" stroke-width="1.4" fill="none"/>`;
const paw=(fill=WD)=>`<ellipse cy="3" rx="5" ry="4" fill="${fill}"/><circle cx="-5" cy="-4" r="2" fill="${fill}"/><circle cx="-1.6" cy="-6.5" r="2" fill="${fill}"/><circle cx="2.4" cy="-6.5" r="2" fill="${fill}"/><circle cx="5.6" cy="-3.6" r="2" fill="${fill}"/>`;
const thorns=(d,c=LFD)=>`<path d="${d}" fill="none" stroke="${I}" stroke-width="6.4"/><path d="${d}" fill="none" stroke="${c}" stroke-width="3.6"/>`;
// The Rimebound parts: ice, snow, navy and the warm orange of Thaw.
const ICE='#d9f5fc',SNW='#f4fcff',FB='#83bedc',FS='#4d7fa5',FN='#284963';
const flake=(c=FB,w=2.6)=>`<path d="M0-9V9M-7.8-4.5 7.8 4.5M-7.8 4.5 7.8-4.5M-2.4-7.2 0-4.6l2.4-2.6M-2.4 7.2 0 4.6l2.4 2.6" fill="none" stroke="${I}" stroke-width="${w+2.4}"/><path d="M0-9V9M-7.8-4.5 7.8 4.5M-7.8 4.5 7.8-4.5M-2.4-7.2 0-4.6l2.4-2.6M-2.4 7.2 0 4.6l2.4 2.6" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const cube=(fill=ICE)=>`<path d="M-10-6 0-11l10 5v12L0 11l-10-5z" fill="${fill}"/><path d="M-10-6 0-1l10-5M0-1v12" fill="none" stroke="${FB}" stroke-width="1.6"/><path d="M-6-6l4 2" stroke="${W}" stroke-width="2"/>`;
const shard=(fill=ICE)=>`<path d="M0-14 5-2 0 14-5-2z" fill="${fill}"/><path d="M0-14v28" stroke="${FB}" stroke-width="1.4"/>`;
const flame=()=>`<path d="M0 10q-9 0-9-8 0-6 5-11 0 5 3 6 0-6 5-10 5 6 5 14 0 9-9 9z" fill="${O}"/><path d="M0 9q-4 0-4-4t4-7q4 3 4 7t-4 4z" fill="${G}" stroke="none"/>`;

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
 // Tappet
 sig_tappet_piston:at(0,2.4,1,`${at(-15,11,.85,gear(M,9))}<path d="M-15 11 6-4" stroke="${I}" stroke-width="8.5"/><path d="M-15 11 6-4" stroke="${CR}" stroke-width="3.8"/>${at(9,-6,1,`<rect x="-8" y="-13" width="17" height="26" rx="3" fill="${T}"/><path d="M-3-13v26M2-13v26" stroke="${TD}" stroke-width="2"/>`,-35)}<path d="M18-25l7 10M23-10l4 6M8-26l-6-2" stroke="${G}" stroke-width="3.2"/>`),
 // Gantry
 sig_gantry_hoist:`<path d="M-21 24v-41M21 24v-41" stroke="${I}" stroke-width="8"/><path d="M-21 24v-41M21 24v-41" stroke="${M}" stroke-width="3.4"/><rect x="-27" y="-24" width="54" height="9" rx="2" fill="${G}"/><path d="M-17-24l-5 9M-5-24l-5 9M7-24l-5 9M19-24l-5 9" stroke="${GD}" stroke-width="2.4"/><path d="M0-15v9M-9 1l9-8 9 8" fill="none"/>${at(0,9,1.3,bot(TL))}`,
 // Fresnel
 sig_fresnel_lens:`<path d="M-17-21 21 2-17 25z" fill="${GL}" stroke="none"/><path d="M-17-21 21 2M-17 25 21 2" stroke="${G}" stroke-width="3"/><circle cx="1" cy="2" r="5" fill="${M}"/><path d="M-22-23q15 25 0 50-10-25 0-50z" fill="${BL}"/><path d="M-22-13q6 15 0 30M-22-5q2 7 0 14" fill="none" stroke="${W}" stroke-width="2"/>${at(18.6,2,.8,burst())}`,
 // Solder
 sig_solder_jumper:`${tendril('M-17 2C-22-30 22-30 17 2',R,4.4)}${[-17,17].map(x=>at(x,8,1,`<path d="M-6-9H6L4 1 8 9H2L0 3l-2 6h-6l4-8z" fill="${G}"/><circle cy="-2" r="1.6" fill="${I}" stroke="none"/>`)).join('')}<rect x="-27" y="17" width="20" height="9" rx="2.5" fill="${T}"/><rect x="7" y="17" width="20" height="9" rx="2.5" fill="${T}"/>${at(0,6,.7,bolt())}`,
 // Ohm
 sig_ohm_ground:`${at(0,-15,1.05,bolt())}<path d="M0-3V8M-20 8h40M-12 16h24M-5 24H5" stroke="${I}" stroke-width="7.4"/><path d="M0-3V8M-20 8h40M-12 16h24M-5 24H5" stroke="${T}" stroke-width="3.4"/>${arrowHead(-20,-8,180,O)}${arrowHead(20,-8,0,O)}<path d="M-14-8h3M11-8h3" stroke="${O}" stroke-width="3"/>`,
 // Caisson
 sig_caisson_plate:`<path d="M-11-25v6M0-27v8M11-25v6" stroke="${BL}" stroke-width="3"/><path d="M-22-13h44v32h-44z" fill="${M}"/><path d="M-22 8h44v11h-44z" fill="${G}"/><path d="M-17 19l6-11M-6 19 0 8M5 19l6-11M16 19l5-9" stroke="${I}" stroke-width="3.6"/><path d="M-15-6h.1M0-6h.1M15-6h.1" stroke="${I}" stroke-width="4.4"/><path d="M-12 1h24" stroke="${MD}" stroke-width="2.4"/><path d="M-27 24H27" stroke="${I}" stroke-width="3"/>`,
 // Parallax
 sig_parallax_cross:`<path d="M-19 17 8-20M19 17-8-20" stroke="${I}" stroke-width="6.4"/><path d="M-19 17 8-20M19 17-8-20" stroke="${G}" stroke-width="3.2"/>${at(0,-9,1,mark(R))}${at(-18,17,1,`<rect x="-9" y="-7" width="17" height="13" rx="3" fill="${T}"/><circle cx="4" r="3.4" fill="${CR}"/>`,-54)}${at(18,17,1,`<rect x="-9" y="-7" width="17" height="13" rx="3" fill="${T}"/><circle cx="4" r="3.4" fill="${CR}"/>`,-126)}`,
 // Gyre
 sig_gyre_turntable:`<circle r="21" fill="${TD}"/><circle r="12" fill="${M}"/>${[0,60,120,180,240,300].map((a,i)=>`<circle cx="${(Math.cos(a*Math.PI/180)*21).toFixed(1)}" cy="${(Math.sin(a*Math.PI/180)*21).toFixed(1)}" r="5.8" fill="${i%2?R:TL}"/>`).join('')}<path d="M5.5-4.5A7 7 0 1 0 6.5 3" fill="none" stroke="${I}" stroke-width="3"/><path d="M1-4h8v-7z" fill="${G}" stroke-width="1.6"/>`,
 // Longcoil
 sig_longcoil_slow:`<rect x="-27" y="3" width="33" height="9" rx="2" fill="${M}"/><path d="M-21 1v13M-14 1v13M-7 1v13M0 1v13" stroke="${I}" stroke-width="5.6"/><path d="M-21 1v13M-14 1v13M-7 1v13M0 1v13" stroke="${G}" stroke-width="2.6"/><path d="M-23 14l-3 11h12l2-11z" fill="${TD}"/><path d="M12 2h6q8 1 9 5.5-1 4.5-9 5.5h-6z" fill="${R}"/><circle cx="9" cy="-14" r="11.5" fill="${CR}"/><path d="M9-21v7l5 3" fill="none" stroke-width="2.8"/>`,
 // Crossbar
 sig_crossbar_forward:`<path d="M-15-12Q-24 3-9 15" fill="none" stroke="${I}" stroke-width="13"/><path d="M-15-12Q-24 3-9 15" fill="none" stroke="${T}" stroke-width="8"/><rect x="-18" y="-26" width="16" height="13" rx="3.5" fill="${TD}" transform="rotate(18 -10 -20)"/><rect x="-12" y="12" width="16" height="13" rx="3.5" fill="${TD}" transform="rotate(-35 -4 18)"/><path d="M-5-4H9v-8L27 2 9 16V8H-5z" fill="${G}"/><path d="M0 0h12" stroke="${GL}" stroke-width="2.4"/>`,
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
 // ── The Bloom · personal cards ────────────────────────────────
 // Vesper
 sig_vesper_seed:`<path d="M-24 22 10-10l4 4z" fill="${SK}"/><path d="M10-10l9-9-5 13z" fill="${GW}"/>${at(-12,-10,.8,spore())}${at(16,10,.9,spore())}<path d="M-3-17l3-5M6 18l4 3" stroke="${PD}" stroke-width="2.2"/>`,
 sig_vesper_bloom:`${at(0,2,1.35,spore())}<path d="M-10-8-18-17M10-8l8-9M0 13v9" stroke="${PL}" stroke-width="2.6" stroke-dasharray="1 4"/>${at(-21,-19,.6,spore())}${at(21,-19,.6,spore())}${at(0,25,.6,spore())}`,
 // Mycel
 sig_mycel_web:`<path d="M0 0-22-14M0 0l22-14M0 0l-20 17M0 0l20 17M0 0v-24M-11-7l-2 12M11-7l2 12M-11 8h22" fill="none" stroke="${SH}" stroke-width="2.4"/>${dots([[-22,-14],[22,-14],[-20,17],[20,17],[0,-24]],GW,3.2)}${at(0,0,.85,heart())}`,
 sig_mycel_grow:`<path d="M-4 22l2-14h8l2 14z" fill="${PL}"/><path d="M-18 9q2-20 20-20t20 20q-20 7-40 0z" fill="${PD}"/>${dots([[-8,-2],[7,-5],[2,4]],PL,2.2)}<path d="M-24 4v-14M24 4v-14" stroke="${T}" stroke-width="3"/><path d="M-28-6l4-5 4 5M20-6l4-5 4 5" fill="none" stroke="${T}" stroke-width="3"/>${at(16,19,.55,shield())}`,
 // Leech
 sig_leech_drain:`${at(-17,-10,.9,spore())}${qArrow(-8,-6,4,-22,14,-4,SK,4.2)}${at(15,12,.95,heart())}${at(-17,13,.5,burst())}`,
 sig_leech_harvest:`<path d="M-20-2h40q0 22-20 22T-20-2z" fill="${SK}"/><path d="M-20-2h40" stroke="${I}" stroke-width="2.4"/><path d="M-14 4q14 8 28 0" fill="none" stroke="${SH}" stroke-width="2"/>${at(-8,-8,.6,spore())}${at(6,-11,.6,spore())}${at(0,-21,.6,heart())}`,
 // Oracle
 sig_oracle_vision:`<rect x="6" y="-20" width="18" height="24" rx="3" fill="${CR}" transform="rotate(14 15 -8)"/><path d="M12-12h8M11-6h7" stroke="${MD}" stroke-width="2" transform="rotate(14 15 -8)"/>${at(-6,6,1.25,eye())}${at(-19,-14,.5,spore())}`,
 sig_oracle_doom:`<circle cy="-4" r="17" fill="${PL}"/><path d="M-9-14a11 11 0 0 1 9-4" fill="none" stroke="${W}" stroke-width="2.6"/>${at(-5,-4,.6,spore())}${at(6,2,.5,spore())}<path d="M-14 15h28l-3 9h-22z" fill="${SH}"/>${at(14,-17,.5,burst())}<path d="M2-21l-3 7 4 2-3 6" fill="none" stroke="${I}" stroke-width="1.8"/>`,
 // Wisp
 sig_wisp_rift:`<path d="M-2-24 6-14-1-5 7 4-1 13 4 24-8 14-2 4-9-6-3-14z" fill="${NV}"/><path d="M-1-17l3 3-2 4" fill="none" stroke="${PL}" stroke-width="2"/>${at(-18,-6,.55,spore())}${at(17,-10,.55,spore())}${at(-16,14,.5,spore())}${at(17,12,.6,spore())}`,
 sig_wisp_veil:`${at(4,6,1.15,shield())}<path d="M-22-18q20-12 40 2l-4 22q-14-12-30-6z" fill="${PL}" opacity=".85"/><path d="M-14-12q6 6 2 14M-2-14q5 7 1 15" fill="none" stroke="${W}" stroke-width="2"/><path d="M20-20l1.6 3 3 1.6-3 1.6-1.6 3-1.6-3-3-1.6 3-1.6z" fill="${GW}"/>`,
 // Brood
 sig_brood_pool:`<ellipse cy="14" rx="25" ry="9" fill="${PD}"/><ellipse cx="-4" cy="12" rx="12" ry="3.5" fill="${SK}" stroke="none"/><circle cx="-10" cy="4" r="3.5" fill="${PL}"/><circle cx="9" cy="1" r="2.5" fill="${PL}"/>${at(-2,-12,.75,spore())}${at(14,-18,.55,spore())}`,
 sig_brood_chorus:`${at(-15,8,.9,blob(SK))}${at(0,4,1,blob(PL))}${at(15,8,.9,blob(SK))}<path d="M-4-14q4-5 8 0M-8-19q8-8 16 0" fill="none" stroke="${GW}" stroke-width="2.6"/>${at(0,-24,.42,burst())}`,
 // Thorn
 sig_thorn_snare:`<path d="M-22 20h44" stroke="${I}" stroke-width="2.6"/>${tendril('M-16 20q-4-8 4-12M14 20q4-8-4-12',SH,3.6)}${at(0,-4,1.45,bot(R))}<ellipse cy="9" rx="11" ry="3.6" fill="none" stroke="${I}" stroke-width="6.2"/><ellipse cy="9" rx="11" ry="3.6" fill="none" stroke="${SH}" stroke-width="3.6"/><path d="M-11 6l-4-4M11 6l4-4" stroke="${PD}" stroke-width="2.2"/>`,
 sig_thorn_barb:`<path d="M-24 20 14-14" stroke="${I}" stroke-width="7"/><path d="M-24 20 14-14" stroke="${SH}" stroke-width="3.4"/><path d="M14-14 4-12l14-12-2 14z" fill="${PD}"/><path d="M-12 9l-1-6M-4 2l-1-6M-14 11l-6 0M-6 4l-6 0" stroke="${SH}" stroke-width="2.4"/><path d="M14 4q8 0 10-8M12 12q14 0 16-14" fill="none" stroke="${P}" stroke-width="2.6"/>`,
 // Maw
 sig_maw_bite:`<path d="M-24-4q2-18 24-18t24 18z" fill="${SH}"/><path d="M-24 4q2 18 24 18t24-18z" fill="${SH}"/><path d="M-20-4l4 7 4-7 4 7 4-7 4 7 4-7 4 7 4-7M-20 4l4-7 4 7 4-7 4 7 4-7 4 7 4-7 4 7" fill="${W}"/><circle cx="-11" cy="-12" r="2.4" fill="${GW}"/>${at(17,0,.48,spore())}`,
 sig_maw_tug:`${tendril('M24-16q-4 18-22 18',SK,5)}<circle cx="-2" cy="2" r="6" fill="${SH}"/><circle cx="-2" cy="2" r="2.4" fill="${PL}" stroke="none"/>${at(-17,8,.9,bot(R))}${qArrow(-8,-12,-2,-20,8,-16,PL,2.8)}${at(-20,-12,.5,spore())}`,
 // Prism
 sig_prism_ray:`<path d="M-8-18 6 2-8 22-22 2z" fill="${PL}"/><path d="M-8-18v40M-22 2h28" fill="none" stroke="${W}" stroke-width="1.6"/><path d="M6 2l20-14M6 2h20M6 2l20 14" stroke="${GW}" stroke-width="3.4"/>${at(25,-13,.35,burst())}${at(26,15,.35,burst())}`,
 sig_prism_shell:`<path d="M-20 18-14-8l6 26zM-8 18 0-22l8 40zM8 18l7-24 6 24z" fill="${PL}"/><path d="M0-14v26M-13-2v14M14-2v12" stroke="${W}" stroke-width="1.8"/><path d="M-24 18h48" stroke="${I}" stroke-width="2.6"/>${at(14,-16,.75,shield())}`,
 // Molt
 sig_molt_shed:`<path d="M-18 18q-6-24 8-34 10-6 20 0 14 10 8 34" fill="none" stroke="${PL}" stroke-width="6" stroke-dasharray="7 4"/><path d="M-10 16q-2-16 10-22 12 6 10 22z" fill="${SK}"/>${at(0,6,.6,heart())}<path d="M20-20l1.6 3 3 1.6-3 1.6-1.6 3-1.6-3-3-1.6 3-1.6zM-22-16l1.4 2.6 2.6 1.4-2.6 1.4-1.4 2.6-1.4-2.6-2.6-1.4 2.6-1.4z" fill="${GW}"/>`,
 sig_molt_adapt:`<path d="M-20 14q0-30 20-30t20 30z" fill="${SH}"/><path d="M-20 14q20-10 40 0M-15 0q15-8 30 0M-9-11q9-5 18 0" fill="none" stroke="${PL}" stroke-width="2.4"/><path d="M-22 14h44" stroke="${I}" stroke-width="2.6"/>${at(-18,-16,.5,spore())}${at(19,-14,.5,spore())}${at(20,18,.45,burst())}`,
 // Nexus
 sig_nexus_fold:`<path d="M-24-4q12-10 24 0t24 0" fill="none" stroke="${PD}" stroke-width="2" stroke-dasharray="2 3"/>${at(-14,4,.85,blob(SK))}${at(14,4,.85,blob(PL))}${qArrow(-14,-10,0,-24,12,-12,GW,3)}${qArrow(14,18,0,30,-12,18,GW,3)}`,
 sig_nexus_awakening:`<path d="M0-26v8M-18-18l5 5M18-18l-5 5M-26 0h8M26 0h-8" stroke="${GW}" stroke-width="3"/>${at(0,4,1.2,eye(PD))}${at(-16,18,.4,burst())}${at(0,22,.4,burst())}${at(16,18,.4,burst())}`,
 // Eclipse
 sig_eclipse_nova:`<circle r="9" fill="${NV}"/><path d="M0-9a9 9 0 0 1 0 18" fill="${PD}" stroke="none"/>${[0,60,120,180,240,300].map(a=>at(Math.round(Math.cos(a*Math.PI/180)*20),Math.round(Math.sin(a*Math.PI/180)*20),.5,spore())).join('')}<path d="M-13-4l-3-1M13 4l3 1M-4 13l-1 3M4-13l1-3" stroke="${GW}" stroke-width="2"/>`,
 sig_eclipse_dark:`<path d="M0 22v-14" stroke="${SH}" stroke-width="3"/>${[0,72,144,216,288].map(a=>at(0,-4,1,`<path d="M0 0q-6-8 0-17 6 9 0 17z" fill="${NV}"/>`,a)).join('')}<circle cy="-4" r="4.5" fill="${GW}"/>${at(17,15,.6,shield())}`,
 // Tick
 sig_tick_vein:`${tendril('M-24 19Q-10 10 0 18T24 16',R,6)}<path d="M-12-6l-11-4M-13 0l-11 5M12-6l11-4M13 0l11 5M-9-13l-8-8M9-13l8-8" fill="none" stroke-width="3"/><path d="M0 4v13" stroke-width="4.4"/><ellipse cy="-9" rx="14" ry="15" fill="${PD}"/><path d="M0-23v17" stroke="${NV}" stroke-width="2"/><circle cx="-6" cy="-12" r="3" fill="${PL}" stroke="none"/><path d="M-6 0q6-6 12 0l-3 7h-6z" fill="${SK}"/>`,
 // Puffball
 sig_puffball_burst:`<path d="M-22 10q0-16 13-17l4 6 5-7 5 7 4-6q13 1 13 17 0 15-22 15T-22 10z" fill="${PL}"/><path d="M-9-7l4 6 5-7 5 7 4-6 1 9H-10z" fill="${NV}"/><path d="M-15 11q2 7 9 8" fill="none" stroke="${W}" stroke-width="2.4"/>${at(0,-18,.95,spore())}${at(-18,-16,.7,spore())}${at(18,-16,.7,spore())}<path d="M-6 13h.1M7 16h.1M13 8h.1" stroke="${SH}" stroke-width="4"/>`,
 // Barnacle
 sig_barnacle_cement:`<path d="M-27 22q-1-9 8-9H18q10 0 9 9l-5 4h-44z" fill="${GW}"/><path d="M-25 15-17-9q8-6 16 0L7 15q-16 6-32 0z" fill="${SK}"/><path d="M4 16l5-14q6-4 11 0l5 14q-11 5-21 0z" fill="${SH}"/><ellipse cx="-9" cy="-10" rx="8" ry="4.5" fill="${NV}"/><ellipse cx="14.5" cy="1.5" rx="5.5" ry="3" fill="${NV}"/><path d="M-13-1l-3 15M-5-1l3 15M12 7l-2 8M18 7l1 8" stroke="${PL}" stroke-width="2"/>${at(14,-15,.8,shield())}`,
 // Pitcher
 sig_pitcher_nectar:at(-3,0.6,1,`<path d="M-14-9H12q-3 11 2 19 3 16-13 16T-14 10q3-8 0-19z" fill="${PD}"/><path d="M-9 8q-2 11 6 13" fill="none" stroke="${PL}" stroke-width="2.6"/><ellipse cx="-1" cy="-9" rx="14" ry="5.5" fill="${G}"/><path d="M-14-10q-10-14 4-17 15-2 20 9-13-4-24 8z" fill="${SK}"/><path d="M12-4q3 5 9 3" fill="none" stroke="${G}" stroke-width="3.4"/><path d="M21 5q6 7 0 11-7-3 0-11z" fill="${G}"/>`),
 // Cuckoo
 sig_cuckoo_egg:`<path d="M0-27q17 12 17 28T0 18-17 1 0-27z" fill="${PL}"/><path d="M-6-16h.1M8-11h.1M5-19h.1M-11 1h.1" stroke="${PD}" stroke-width="5"/><path d="M-12-5l5-3 5 3 5-4 9 4-4 8-6-2-5 3-6-3z" fill="${NV}" stroke-width="2"/><circle cx="1" cy="-1.5" r="2.8" fill="${GW}" stroke="none"/><path d="M-26 9q26 14 52 0-3 17-26 17T-26 9z" fill="${SH}"/><path d="M-20 15l9 7M-10 16l12 7M2 17l10 5M20 14l-11 9" stroke="${SK}" stroke-width="2.4"/>`,
 // Vector
 sig_vector_flyby:`<path d="M2-10Q-8-31-21-24-20-11 2-10zM5-10q2-21 16-16 1 13-16 16z" fill="${GW}"/><path d="M-20-5q12-9 27-6 11 1 13 6-14 11-40 0z" fill="${PD}"/><path d="M-9-9l2 8M0-11l1 11" stroke="${PL}" stroke-width="2.4"/><path d="M19-4l8 4" stroke-width="2.8"/><path d="M-13 4v4M9 4v4" stroke="${GW}" stroke-width="3"/>${at(-13,18,.95,blob(R))}${at(10,18,.95,blob(R))}`,
 // Lichen
 sig_lichen_skin:`${at(-11,0,1.55,shield())}${at(11,0,1.55,shield())}${at(0,-1,1.2,`<path d="M-13-6q4-7 9-3 5-6 9 0 8-2 8 5 6 4 1 9 1 8-7 7-4 6-9 1-8 3-9-5-7-3-3-8-3-4 1-6z" fill="${GW}"/><path d="M-6-1q5-5 10 0t-1 9-9-1" fill="none" stroke="${LF}" stroke-width="2.6"/>${dots([[-8,6],[9,-1],[7,9]],LF,1.4)}`)}`,
 // Cordyx
 sig_cordyx_walk:`<path d="M-18-23h36M0-25v5" stroke="${I}" stroke-width="7"/><path d="M-18-23h36M0-25v5" stroke="${PD}" stroke-width="3.2"/><path d="M-17-22l3 31M17-22l-2 26M0-20v10" stroke-width="1.8"/><path d="M-6 17l-5 9M6 17l9 6" stroke-width="4"/><path d="M-10 6l-6 4M10 6l6-2" stroke-width="4"/><rect x="-11" y="-2" width="22" height="19" rx="5" fill="${R}"/><path d="M-5 5l4 4M-1 5l-4 4M4 7h3" stroke-width="2"/><path d="M-9-3q0-9 9-9t9 9z" fill="${PL}"/>`,
 // Gulper
 sig_gulper_swallow:`<path d="M-26 5q0-21 25-21 27 0 27 21 0 20-26 20T-26 5z" fill="${SH}"/><circle cx="-13" cy="-16" r="6.5" fill="${GW}"/><circle cx="13" cy="-16" r="6.5" fill="${GW}"/><path d="M-13-16h.1M13-16h.1" stroke-width="5"/><path d="M-20-4q20 7 40 0" fill="none" stroke-width="2.8"/><ellipse cy="11" rx="15" ry="10.5" fill="${PL}"/>${at(0,11,.95,bot(TL))}`,
 // Nightcap
 sig_nightcap_chain:`<path d="M1-27a14 14 0 1 0 12 20A16 16 0 0 1 1-27z" fill="${GW}"/>${[-5,3].map(x=>`<ellipse cx="${x}" cy="13" rx="5.5" ry="4" fill="none" stroke="${I}" stroke-width="6"/><ellipse cx="${x}" cy="13" rx="5.5" ry="4" fill="none" stroke="${PL}" stroke-width="2.6"/>`).join('')}${at(-18,13,1.05,spore())}${at(15.5,12,1.05,burst(R,GW))}`,
 // ── The Bloom · shared cards ──────────────────────────────────
 fac_seed:`<path d="M-6-22q12 4 10 18-2 10-10 10t-10-10q-2-14 10-18z" fill="${SK}"/><path d="M-6-22v-4" stroke="${I}" stroke-width="2.4"/><path d="M-12-10q3-5 8-5" fill="none" stroke="${PL}" stroke-width="2"/>${at(10,10,.6,spore())}${at(20,20,.5,spore())}<path d="M2 3l4 3M10 18l4 1" stroke="${PL}" stroke-width="2" stroke-dasharray="1 3"/>`,
 fac_bloom:`<path d="M0 22V4" stroke="${T}" stroke-width="3"/><path d="M0 14q-10-2-12-10 10 0 12 8" fill="${T}"/>${[0,60,120,180,240,300].map(a=>at(0,-6,1,`<ellipse cy="-9" rx="5" ry="8" fill="${PL}"/>`,a)).join('')}<circle cy="-6" r="5" fill="${GW}"/>${at(17,14,.5,heart())}${at(-17,14,.5,spore())}`,
 fac_rupture:`<path d="M-14 16q-6-22 6-30 8-5 16 0 12 8 6 30z" fill="${SK}"/><path d="M-6-14 0-4l-6 6 4 8M8-12 2-2" fill="none" stroke="${I}" stroke-width="2"/>${at(0,-6,1.05,burst(O,OL))}${at(-17,-14,.45,spore())}${at(18,-12,.45,spore())}`,
 fac_tendrils:`<path d="M-24 4h48" stroke="${SH}" stroke-width="2.6"/>${tendril('M0 4q-4 10-14 12M0 4q2 10 10 16M-12 4q-6 6-12 6M12 4q4 6 12 4',SH,3.4)}<circle cy="-6" r="7" fill="${PD}"/>${at(0,-6,.5,spore(PL,PD))}${at(17,-14,.6,shield())}`,
 fac_exchange:`<path d="M-14-6h28l-4 16H-10z" fill="${PL}"/><path d="M-6 10v8h12v-8M-12 20h24" fill="${SK}"/>${at(-6,-12,.45,spore())}${at(6,-14,.45,spore())}${at(-18,-18,.5,shield())}${at(19,-18,.5,heart())}`,
 fac_miasma:`<path d="M-22 4a8 8 0 0 1 4-14 10 10 0 0 1 18-4 9 9 0 0 1 16 4 7 7 0 0 1 4 14z" fill="${SK}"/>${dots([[-12,-4],[2,-8],[12,-2]],PL,2.2)}<path d="M-14 8v6M-2 8v9M10 8v5" stroke="${PD}" stroke-width="3"/>${at(-14,20,.4,burst())}${at(10,20,.4,burst())}`,
 // ── The Bramblefolk · personal cards ──────────────────────────
 // Pip
 sig_pip_scamper:`${at(-18,16,.75,paw(),-30)}${at(-4,4,.75,paw(),-30)}${at(10,-8,.75,paw(),-30)}<path d="M-26 4q6-12 18-14M-14-8q6-10 14-12" fill="none" stroke="${CR}" stroke-width="2.4" stroke-dasharray="1 4"/>${at(20,14,.95,acorn())}`,
 sig_pip_pocket:`<path d="M-24-2q0-10 10-10h4l4 6v16q0 6-8 6h-4q-6 0-6-8z" fill="${FR}"/><path d="M-14-12q-2-4 2-6 4 2 2 6" fill="none" stroke="${I}" stroke-width="2"/><path d="M-4 0q12-6 18 2" fill="none" stroke="${WL}" stroke-width="2.4"/>${dots([[4,-6],[10,-2],[8,6],[15,-8],[16,4],[3,4]],WL,1.8)}${at(20,-2,.55,burst())}`,
 // Hazel
 sig_hazel_harvest:`<path d="M-20-2h40l-5 22h-30z" fill="${WL}"/><path d="M-18 6h36M-16 13h32M-8-2l-2 22M8-2l2 22" stroke="${WD}" stroke-width="1.8"/><path d="M-14-2q14-26 28 0" fill="none" stroke="${WD}" stroke-width="3"/>${at(-8,-7,.75,acorn())}${at(6,-9,.75,acorn())}${at(20,-20,.7,leaf('#e08a3c'),30)}${at(-20,-18,.5,heart())}`,
 sig_hazel_feast:`<ellipse cy="12" rx="24" ry="8" fill="${WL}"/><path d="M-24 12v6q24 12 48 0v-6" fill="${WD}"/><ellipse cy="12" rx="16" ry="4.5" fill="none" stroke="${WD}" stroke-width="1.6"/>${at(-8,2,.75,acorn())}${at(8,1,.75,acorn())}${at(-14,-16,.55,heart())}${at(14,-16,.55,shield())}`,
 // Bramble
 sig_bramble_wall:`${thorns('M-26 16q8-14 16 0t16 0 16 0 6-4')}${thorns('M-26 4q8-14 16 0t16 0 16 0 6-4')}<path d="M-18 8l-3-4M-4 8l2-4M10 8l-3-4M-12-4l2-4M4-4l-3-4M18-4l2-4" stroke="${WD}" stroke-width="2.2"/>${at(0,-16,.9,shield())}`,
 sig_bramble_stampede:`${at(-14,-8,.8,paw(),90)}${at(-14,10,.8,paw(),90)}${at(2,0,.8,paw(),90)}${speed(-20,-8)}${speed(-20,10)}${at(20,0,.65,burst())}`,
 // Flint
 sig_flint_slingshot:`<path d="M-2 24V6L-14-16M-2 6l12-22" fill="none" stroke="${I}" stroke-width="7"/><path d="M-2 24V6L-14-16M-2 6l12-22" fill="none" stroke="${WD}" stroke-width="3.8"/><path d="M-14-16q12 18 24 0" fill="none" stroke="${R}" stroke-width="2.4"/>${at(-2,-5,.8,acorn())}<path d="M14-22l6-4M16-14l7-1" stroke="${CR}" stroke-width="2.2"/>`,
 sig_flint_bomb:`${at(-2,4,1.7,acorn())}<path d="M-2-16q4-8 12-8" fill="none" stroke="${I}" stroke-width="2.4"/>${at(12,-24,.7,sparks(O))}<circle cx="11" cy="-24" r="2.6" fill="${O}"/>`,
 // Tuck
 sig_tuck_rob:`<path d="M-22-6q22-12 44 0v8q-22 10-44 0z" fill="${NV}"/><ellipse cx="-9" cy="-1" rx="5" ry="3.6" fill="${W}"/><ellipse cx="9" cy="-1" rx="5" ry="3.6" fill="${W}"/><circle cx="-8" cy="-1" r="1.6" fill="${I}" stroke="none"/><circle cx="10" cy="-1" r="1.6" fill="${I}" stroke="none"/><path d="M22-4l6-4M22 2l7 2" stroke="${NV}" stroke-width="3"/>${at(0,17,.65,shield())}`,
 sig_tuck_ransom:`<path d="M-14-10q-6 8-6 18 0 14 20 14t20-14q0-10-6-18z" fill="${WL}"/><path d="M-12-10h24l-4-6h-16z" fill="${WD}"/><path d="M-14-11h28" stroke="${R}" stroke-width="3"/>${at(0,6,.85,acorn())}${at(18,-18,.55,burst())}`,
 // Willow
 sig_willow_trail:`<path d="M-26 22q10-16 2-26t8-20" fill="none" stroke="${WL}" stroke-width="9"/>${at(-14,10,.45,paw(),-20)}${at(-12,-8,.45,paw(),-10)}<path d="M12 22V-4" stroke="${WD}" stroke-width="3"/><path d="M12-4h12l-4 5 4 5H12z" fill="${LF}"/>${at(-16,-20,.55,shield())}`,
 sig_willow_rally:`<path d="M-22 8q14-4 20-18l10 4q-6 18-26 22z" fill="${WL}"/><path d="M-2-10q4-6 12-6 2 8-2 10z" fill="${WD}"/><path d="M14-14q6 4 4 12M18-22q12 8 6 22" fill="none" stroke="${G}" stroke-width="2.6"/>${at(10,16,.45,burst())}${at(-16,-16,.45,heart())}`,
 // Scout
 sig_scout_signal:`<path d="M-8 24V-20" stroke="${WD}" stroke-width="4"/><path d="M-8-18h20l5 5-5 5H-8z" fill="${WL}"/><path d="M-8-4h-14l-5 5 5 5h14z" fill="${WL}"/><path d="M-2-13h10M-20 1h8" stroke="${WD}" stroke-width="1.8"/>${at(16,14,.75,mark())}`,
 sig_scout_ambush:`<path d="M-24 16q-4-16 8-20 0-12 14-10 6-8 16-2 12 0 10 14 6 10-2 18z" fill="${LF}"/><path d="M-14 4q4-4 8 0M2 0q4-4 8 0" fill="none" stroke="${LFD}" stroke-width="1.8"/><ellipse cx="-6" cy="6" rx="3" ry="3.6" fill="${W}"/><ellipse cx="6" cy="6" rx="3" ry="3.6" fill="${W}"/><circle cx="-5" cy="7" r="1.4" fill="${I}" stroke="none"/><circle cx="7" cy="7" r="1.4" fill="${I}" stroke="none"/>${at(18,-16,.6,burst())}`,
 // Burrow
 sig_burrow_tunnel:`<path d="M-28 18q0-12 12-12t12 12z" fill="${WD}"/><ellipse cx="-16" cy="16" rx="7" ry="4" fill="${I}"/><path d="M4 22q0-12 12-12t12 12z" fill="${WD}"/><ellipse cx="16" cy="20" rx="7" ry="4" fill="${I}"/>${qArrow(-14,4,0,-28,14,4,CR,3)}${at(0,-20,.5,shield())}`,
 sig_burrow_trap:`<path d="M-22 14q0-18 22-18t22 18z" fill="${M}"/><path d="M-18 10l4-8 4 8 4-8 4 8 4-8 4 8 4-8 4 8" fill="none" stroke="${I}" stroke-width="2.4"/>${thorns('M-24 16q8-6 16 0t16 0 16 0',LFD)}<path d="M-26 18h52" stroke="${I}" stroke-width="2.4"/>${at(0,-16,.6,acorn())}`,
 // Oak
 sig_oak_shelter:`<path d="M-4 22V2h8v20z" fill="${WD}"/><path d="M-26 2q-2-14 10-16 2-12 16-12t16 12q12 2 10 16z" fill="${LF}"/><path d="M-16-4q4-4 8 0M4-8q4-4 8 0" fill="none" stroke="${LFD}" stroke-width="1.8"/>${at(-15,16,.65,shield())}${at(15,16,.65,shield())}`,
 sig_oak_ram:`<rect x="-24" y="-8" width="38" height="16" rx="8" fill="${WD}"/><path d="M-14-8v16M-4-8v16" stroke="${WL}" stroke-width="1.6"/><path d="M8-10h8q4 0 4 4v12q0 4-4 4H8z" fill="${M}"/>${speed(-24,0,WL)}${at(23,-12,.5,burst())}${at(-16,-18,.45,shield())}`,
 // Nib
 sig_nib_cache:`<path d="M-20-4h40v22h-40z" fill="${WD}"/><path d="M-20-4q0-14 20-14t20 14z" fill="${WL}"/><path d="M-20 4h40" stroke="${I}" stroke-width="2"/><rect x="-4" y="0" width="8" height="8" rx="1.5" fill="${G}"/>${at(-9,-14,.6,acorn())}${at(9,-16,.6,acorn())}${at(19,-22,.45,shield())}`,
 sig_nib_volley:`<path d="M-22 22q-4-14 6-18h10q10 4 6 18z" fill="${WL}"/><path d="M-16 4h10" stroke="${R}" stroke-width="3"/><path d="M-6 0q10-20 24-16M-4 4q14-10 26-4" fill="none" stroke="${CR}" stroke-width="2" stroke-dasharray="1 4"/>${at(0,-14,.55,acorn())}${at(12,-18,.55,acorn())}${at(22,-8,.55,acorn())}${at(20,10,.5,burst())}`,
 // Maple
 sig_maple_trade:`<path d="M-24 8q24-10 48 0" fill="none" stroke="${WD}" stroke-width="4.4"/>${at(-14,2,.9,leaf('#e08a3c'),-30)}${at(14,2,.9,leaf(LF),30)}${qArrow(-14,-12,0,-26,12,-14,AC,3)}${qArrow(14,18,0,30,-12,18,AC,3)}`,
 sig_maple_pantry:`<rect x="-14" y="-12" width="28" height="32" rx="6" fill="${BL}" opacity=".9"/><rect x="-16" y="-18" width="32" height="7" rx="2" fill="${R}"/>${at(-5,4,.6,acorn())}${at(5,12,.6,acorn())}<path d="M-9-6v10" stroke="${W}" stroke-width="2.4"/>${at(18,-18,.55,`<path d="M-6 0h12M0-6v12" stroke="${T}" stroke-width="5"/>`)}`,
 // Kingnut
 sig_kingnut_decree:`<rect x="-16" y="-14" width="30" height="30" rx="3" fill="${CR}"/><path d="M-16-14q-6 0-6 6h6M14 16q6 0 6-6h-6" fill="${WL}"/><path d="M-10-6h18M-10 0h14M-10 6h10" stroke="${MD}" stroke-width="2"/><circle cx="10" cy="12" r="6" fill="${R}"/>${at(10,12,.35,acorn())}<path d="M-12-24l4 5 4-6 4 6 4-5v6h-16z" fill="${G}"/>`,
 sig_kingnut_crown:`<path d="M-14 8V-10l7 7 7-10 7 10 7-7V8z" fill="${G}"/><path d="M-14 8h28" stroke="${GD}" stroke-width="2.4"/><circle cy="-2" r="2.6" fill="${R}"/>${[-150,-30,30,150,90].map((a,i)=>at(Math.round(Math.cos(a*Math.PI/180)*22),Math.round(Math.sin(a*Math.PI/180)*20)+(i===4?2:0),.5,acorn())).join('')}`,
 // Cleaver
 sig_cleaver_yank:at(0,-3,1,`${tendril('M-25-14Q-14-22-6-8',WL,3.6)}${at(16,1,1.55,bot(R))}${at(-4,0,1,`<path d="M-4-15V9M-16-3H8M-12.5-11.5 4.5 5.5M-12.5 5.5 4.5-11.5" stroke="${I}" stroke-width="5"/><path d="M-4-15V9M-16-3H8M-12.5-11.5 4.5 5.5M-12.5 5.5 4.5-11.5" stroke="${AC}" stroke-width="1.8"/><circle cx="-4" cy="-3" r="7.6" fill="${WD}"/><path d="M-6.5-5h.1M-1-4h.1M-4 0h.1" stroke="${AC}" stroke-width="2.8"/>`)}${qArrow(20,23,2,27,-19,17,G,3.6)}`),
 // Teasel
 sig_teasel_goad:`<path d="M-25 25-6 6" stroke="${I}" stroke-width="7"/><path d="M-25 25-6 6" stroke="${LF}" stroke-width="3.4"/>${at(2,-2,1,`<path d="M-15 0q-3-8 3-14M-15 0q-3 8 3 14" fill="none" stroke="${LFD}" stroke-width="4"/><path d="M-13-6-10-12-5-8-1-14 4-8 9-11 11-5 18 0 11 5 9 11 4 8-1 14-5 8-10 12-13 6z" fill="${PD}"/><path d="M-8-3l4 6M-2-4l5 7M5-3l3 5M-8 4l4-7M-2 4l5-8" stroke="${PL}" stroke-width="1.8"/>`,-45)}<path d="M20-12l6 6M10-23l-5-4" stroke="${G}" stroke-width="3"/>${at(20,-20,.6,burst())}${qArrow(4,22,18,22,22,8,O,3)}`,
 // Filbert
 sig_filbert_bait:`<path d="M12 8Q28-4 17-25" fill="none" stroke="${I}" stroke-width="6.4"/><path d="M12 8Q28-4 17-25" fill="none" stroke="${WL}" stroke-width="3"/>${at(-3,-3,1.55,acorn())}<ellipse cx="-2" cy="16" rx="23" ry="8" fill="none" stroke="${I}" stroke-width="6.4"/><ellipse cx="-2" cy="16" rx="23" ry="8" fill="none" stroke="${WL}" stroke-width="3"/><path d="M13 6l7 7M20 5l-7 9" stroke="${WD}" stroke-width="3.4"/>${at(-20,-15,.5,heart())}`,
 // Juniper
 sig_juniper_drop:`<path d="M-7-17q0-9 7-9t7 9" fill="none" stroke-width="3.4"/><rect x="-24" y="0" width="10" height="17" rx="4" fill="${WD}"/><rect x="14" y="0" width="10" height="17" rx="4" fill="${WD}"/><rect x="-17" y="-18" width="34" height="41" rx="8" fill="${FR}"/><path d="M-17-10q0-8 8-8H9q8 0 8 8V0q-17 9-34 0z" fill="${LF}"/><path d="M0-3v10" stroke="${I}" stroke-width="6"/><path d="M0-3v9" stroke="${G}" stroke-width="2.6"/><path d="M-9 14H9" stroke="${WD}" stroke-width="2.4"/>${dots([[-7,-11],[0,-13],[-3,-7]],B,3)}<path d="M-26 26h52" stroke-width="2.6"/>`,
 // Bracken
 sig_bracken_burst:`${[-1,1].map(s=>`<g transform="scale(${s} 1)"><path d="M8 25Q12 2 24-14" fill="none" stroke-width="3"/><path d="M12 6q2-9-4-12-4 8 4 12zM17-5q1-8-5-11-3 8 5 11zM9 16q9 4 15-2-9-5-15 2zM12 4q8 3 13-3-8-4-13 3zM18-6q6 2 10-3-6-4-10 3z" fill="${LF}" stroke-width="1.8"/></g>`).join('')}${at(0,-14,1,burst())}${at(0,13,1.7,paw(FR))}`,
 // Sumac
 sig_sumac_spoils:`<path d="M-27 22q4-12 13-16M-17 26q3-8 9-11" fill="none" stroke="${CR}" stroke-width="3"/>${at(1,-2,1.1,`<path d="M-16 8v-8q0-15 16-15t16 15v8h-9V0H-7v8z" fill="${M}"/><path d="M0-15v15M-16 1h32" stroke="${MD}" stroke-width="2.4"/><path d="M-3-14q-3-10 8-12 8 0 11 7-8-3-12 5z" fill="${R}"/>`,28)}${at(17,15,.85,burst())}`,
 // Hickory
 sig_hickory_deadfall:`<path d="M-27 23h54" stroke-width="3"/><path d="M11 22 7-7" stroke="${I}" stroke-width="7"/><path d="M11 22 7-7" stroke="${WL}" stroke-width="3.2"/>${at(-1,-5,1,`<rect x="-26" y="-9" width="48" height="18" rx="5" fill="${WD}"/><path d="M-19-3h17M-14 3h24M4-3h10" stroke="${WL}" stroke-width="2"/><ellipse cx="21" rx="5.5" ry="9" fill="${WL}"/><ellipse cx="21" rx="2" ry="4" fill="none" stroke="${WD}" stroke-width="1.6"/>`,-28)}${at(-2,16,.5,shield())}`,
 // Yarrow
 sig_yarrow_wrong:`<path d="M0 8v17M-19 9h38" stroke="${I}" stroke-width="6.4"/><path d="M0 8v17M-19 9h38" stroke="${WD}" stroke-width="3"/><path d="M-24 4l5 5-5 5M24 4l-5 5 5 5" fill="none" stroke="${AC}" stroke-width="3"/><path d="M-9 4H9l5 14-6-2-3 5-5-4-5 4-3-5-6 2z" fill="${AC}"/><path d="M-13-13l-1-13 9 6H5l9-6-1 13q2 16-13 16T-13-13z" fill="${WL}"/><path d="M-8-12l5 5M-3-12l-5 5M3-12l5 5M8-12l-5 5M-5-2H5" stroke-width="2.2"/>`,
 // Tamarack
 sig_tamarack_acorn:`<path d="M-27 24h54" stroke-width="3"/><path d="M-26-8h8M-27 2h6M-26 12h7" stroke="${CR}" stroke-width="3"/>${at(1,3,1.75,acorn(),118)}${at(20,-15,.7,burst())}<path d="M-12-17Q0-27 12-22" fill="none" stroke="${G}" stroke-width="3"/>`,
 // Outrider
 sig_outrider_ride:`<path d="M20-16Q28 4 8 6T-8 20" fill="none" stroke="${I}" stroke-width="8"/><path d="M20-16Q28 4 8 6T-8 20" fill="none" stroke="${WL}" stroke-width="4.2" stroke-dasharray="5 6"/>${at(-9,20,1.2,`<path d="M3-6-7 0 3 6z" fill="${G}"/>`,-15)}<path d="M-20 25v-46" stroke="${I}" stroke-width="7"/><path d="M-20 25v-46" stroke="${WD}" stroke-width="3.2"/><path d="M-20-23H2l-6 7 6 7h-22z" fill="${R}"/>${at(19,-17,1,paw())}`,
 // ── The Bramblefolk · shared cards ────────────────────────────
 fac_forage:`<path d="M-22 18q22-8 44 0" fill="none" stroke="${WD}" stroke-width="6"/><path d="M-16-22 4 6" stroke="${I}" stroke-width="5.6"/><path d="M-16-22 4 6" stroke="${WL}" stroke-width="2.6"/><path d="M0 2l10-4 6 9-10 6z" fill="${M}"/>${at(-6,12,.7,acorn())}${at(17,-14,.6,shield())}`,
 fac_barrage:`${at(-12,-12,.65,acorn(),90)}${at(-4,2,.65,acorn(),90)}${at(-12,16,.65,acorn(),90)}${speed(-20,-12,WL)}${speed(-12,2,WL)}${speed(-20,16,WL)}${at(20,2,.7,burst())}`,
 fac_picnic:`<path d="M-24 6 0-6l24 12L0 18z" fill="${R}"/><path d="M-12 0l24 12M-12 12 12 0M-18 3l24 12M-6-3l24 12" stroke="${W}" stroke-width="2.6"/>${at(-6,-12,.6,acorn())}${at(10,-14,.6,heart())}`,
 fac_pincer:`${at(0,2,.8,mark())}<path d="M-24-12q14-6 14 14-14 4-16-6" fill="${FR}"/><path d="M24-12q-14-6-14 14 14 4 16-6" fill="${FR}"/>${at(-20,-6,.45,paw())}${at(20,-6,.45,paw())}${at(0,-18,.45,acorn())}`,
 fac_rally:`${thorns('M-20 6q0-20 20-20t16 14q0 10-12 10t-8-8 8-4',WL)}${at(18,-16,.6,leaf('#e08a3c'),40)}${at(-20,-14,.55,leaf(LF),-20)}${at(14,14,.6,shield())}${at(-14,16,.45,paw())}`,
 fac_cache:`${at(0,2,1.35,shield(WL,'#f0d9a8'))}${at(0,2,.65,acorn())}${at(-20,-12,.55,shield())}${at(20,-12,.55,shield())}`,
 // ── The Rimebound · personal cards ────────────────────────────
 // Flurry
 sig_flurry_pounce:`<ellipse cy="16" rx="22" ry="7" fill="${SNW}"/>${at(0,0,1.1,paw(FS))}${at(-20,-14,.55,flake())}${at(20,-12,.55,flake())}${at(-22,8,.4,flake())}${at(22,6,.4,flake())}`,
 sig_flurry_snowball:`${speed(-6,4,SNW)}<circle cx="6" cy="4" r="12" fill="${SNW}"/><path d="M0-2a7 7 0 0 1 6-3" fill="none" stroke="${FB}" stroke-width="2"/><circle cx="10" cy="8" r="1.6" fill="${FB}" stroke="none"/>${at(21,-14,.5,burst())}${at(-16,-16,.5,flake())}`,
 // Sleet
 sig_sleet_feather:`<path d="M-20 22q4-26 30-42 4 22-18 34z" fill="${ICE}"/><path d="M-20 22 8-14M-10 8l-6-6M-4 0l-6-8M2-6l-4-9M-6 12l8 0M2 4l8-2" fill="none" stroke="${FB}" stroke-width="1.8"/>${at(16,6,.6,flake())}${at(18,-18,.45,flake())}`,
 sig_sleet_read:`<circle cx="-4" cy="-4" r="14" fill="${ICE}"/><circle cx="-4" cy="-4" r="9" fill="${W}" stroke="none"/>${at(-4,-4,.7,flake())}<path d="M6 6l14 14" stroke="${I}" stroke-width="7"/><path d="M6 6l14 14" stroke="${FS}" stroke-width="3.6"/>${at(18,-16,.55,mark())}`,
 // Rimeguard
 sig_rimeguard_shell:`<path d="M-22 14q0-28 22-28t22 28z" fill="${FS}"/><path d="M-8 14l-4-14 12-10 12 10-4 14M-12 0h-8M12 0h8" fill="none" stroke="${ICE}" stroke-width="2.2"/><path d="M-24 14h48" stroke="${I}" stroke-width="2.6"/>${at(0,-18,.7,shield())}${at(-20,-16,.4,flake())}${at(20,-16,.4,flake())}`,
 sig_rimeguard_shelter:`<path d="M-24 18q0-30 24-30t24 30z" fill="${SNW}"/><path d="M-20 6h40M-23 13h46M-12-6h24M-8-6v12M8-6v12M-14 6v7M0 6v7M14 6v7" stroke="${FB}" stroke-width="1.4"/><path d="M-8 18v-8q8-8 16 0v8z" fill="${FN}"/>${at(0,14,.45,flame())}${at(18,-16,.6,shield())}`,
 // Icicle
 sig_icicle_pierce:`${at(6,8,1.25,cube())}<path d="M6 6l-3 5 4 3M8-2l-1 6" fill="none" stroke="${I}" stroke-width="1.6"/>${at(-12,-10,1,shard(SNW),-45)}${at(-22,-21,.45,burst(FB,SNW))}`,
 sig_icicle_cut:`${at(-6,0,1.3,shard(SNW),35)}<path d="M8-14q10 8 4 22M14-10q8 6 4 16" fill="none" stroke="${FB}" stroke-width="2.6"/>${at(18,14,.5,burst())}`,
 // Snowcap
 sig_snowcap_cocoa:`<path d="M-16-6h24v18q0 8-8 8h-8q-8 0-8-8z" fill="${R}"/><path d="M8-2h4q6 0 6 6t-6 6H8" fill="none" stroke="${I}" stroke-width="3"/><ellipse cx="-4" cy="-6" rx="12" ry="3" fill="${WD}"/><path d="M-10-12q-4-6 0-12M-2-12q-4-6 0-12M6-12q-4-6 0-12" fill="none" stroke="${SNW}" stroke-width="2.4"/>${at(-4,6,.5,heart(RL))}`,
 sig_snowcap_blanket:`<path d="M-24-8q24-12 48 0l-4 26q-20-8-40 0z" fill="${R}"/><path d="M-22 0q22-10 44 0M-21 9q21-9 42 0" fill="none" stroke="${SNW}" stroke-width="2.4" stroke-dasharray="3 3"/>${at(0,-20,.55,shield())}${at(-18,-20,.4,flake())}${at(18,-20,.4,flake())}`,
 // Drift
 sig_drift_skate:`${speed(-12,-4,SNW)}<path d="M-8-16h10v10l10 4q4 2 4 6v4H-8z" fill="${T}"/><path d="M-12 14h30q4 0 4-4" fill="none" stroke="${I}" stroke-width="3"/><path d="M-12 14h30q4 0 4-4" fill="none" stroke="${M}" stroke-width="1.2"/><path d="M-4 8v6M12 8v6" stroke="${I}" stroke-width="2.4"/><path d="M-4-12h5M-4-8h5" stroke="${TL}" stroke-width="1.6"/>${at(20,-16,.5,shield())}`,
 sig_drift_froststep:`${at(-12,6,1,paw(ICE))}<path d="M-2-6q12-16 24-4" fill="none" stroke="${FB}" stroke-width="2.4" stroke-dasharray="1 4"/>${at(18,4,.75,flame())}<path d="M12-18l1.6 3 3 1.6-3 1.6-1.6 3-1.6-3-3-1.6 3-1.6z" fill="${SNW}"/>`,
 // Hail
 sig_hail_storm:`<path d="M-22-4a8 8 0 0 1 4-14 10 10 0 0 1 18-4 9 9 0 0 1 16 4 7 7 0 0 1 4 14z" fill="${FS}"/>${dots([[-14,6],[-2,10],[10,6],[-8,18],[6,20],[18,16]],SNW,3)}<path d="M-18-6h28" stroke="${FB}" stroke-width="1.6"/>${at(-20,20,.38,burst())}`,
 sig_hail_hailstone:`<circle cx="-6" cy="0" r="13" fill="${SNW}"/><path d="M-12-6l4 2 4-4M-10 6l5-1" fill="none" stroke="${FB}" stroke-width="1.8"/><path d="M-11-8a8 8 0 0 1 6-3" fill="none" stroke="${W}" stroke-width="2"/>${qArrow(10,-12,22,-6,22,8,FB,2.8)}${at(14,14,.5,burst())}`,
 // Permafrost
 sig_permafrost_fist:`${speed(-14,2,SNW)}<path d="M-12-12h16q10 0 10 10v8q0 10-10 10h-16z" fill="${ICE}"/><path d="M-12-2h18M-2-12v8M6-12v8" stroke="${FB}" stroke-width="1.8"/><path d="M-8-8l3 2" stroke="${W}" stroke-width="2"/>${at(20,-12,.55,burst())}${at(18,14,.4,flake())}`,
 sig_permafrost_avalanche:`<path d="M-26 22 2-18l24 40z" fill="${FS}"/><path d="M-6-6 2-18l9 15-6-3-4 4z" fill="${SNW}"/><circle cx="-14" cy="12" r="5" fill="${SNW}"/><circle cx="-22" cy="20" r="3.5" fill="${SNW}"/><circle cx="-6" cy="18" r="4" fill="${SNW}"/>${at(-20,-8,.45,burst())}`,
 // Glaze
 sig_glaze_polish:`<path d="M-8-16 6-8V8L-8 16-22 8V-8z" fill="${ICE}"/><path d="M-8-16v32M-22-8 6 8M6-8-22 8" stroke="${FB}" stroke-width="1.4"/><path d="M2 14q10-6 20 0l-2 8q-8-4-16 0z" fill="${R}"/>${at(18,-16,.6,shield())}<path d="M-24-20l1.6 3 3 1.6-3 1.6-1.6 3-1.6-3-3-1.6 3-1.6z" fill="${GL}"/>`,
 sig_glaze_compress:`<path d="M-18-8q0-10 10-10h16q10 0 10 10v14q0 10-10 10H-8q-10 0-10-10z" fill="${FB}"/><path d="M-12-10h14" stroke="${W}" stroke-width="2.4"/>${at(-2,2,.5,flake(SNW,2.4))}${at(16,14,.55,heart())}${at(18,-18,.55,`<path d="M-6 0h12M0-6v12" stroke="${T}" stroke-width="5"/>`)}`,
 // Whiteout
 sig_whiteout_deepfreeze:`<rect x="-8" y="-22" width="12" height="34" rx="6" fill="${SNW}"/><circle cx="-2" cy="14" r="8" fill="${FB}"/><rect x="-4" y="2" width="4" height="10" fill="${FB}" stroke="none"/><path d="M4-14h4M4-6h4M4 2h4" stroke="${I}" stroke-width="2"/>${at(17,-10,.6,flake())}<rect x="12" y="6" width="14" height="18" rx="2.5" fill="${CR}"/>`,
 sig_whiteout_veil:`<path d="M-20 10q-8-16 6-24 14-8 26 2 10 10 2 22" fill="none" stroke="${FB}" stroke-width="5"/><path d="M-20 10q-8-16 6-24 14-8 26 2 10 10 2 22" fill="none" stroke="${SNW}" stroke-width="2.4"/>${at(0,0,.6,flake())}${at(-18,16,.4,flake())}${at(18,16,.4,flake())}<path d="M20-20l1.6 3 3 1.6-3 1.6-1.6 3-1.6-3-3-1.6 3-1.6z" fill="${GL}"/>`,
 // Hoarfang
 sig_hoarfang_fang:`<path d="M-14-20h28l-6 10q-8 4-16 0z" fill="${FN}"/><path d="M-6-12q2 20 6 24 4-4 6-24z" fill="${W}"/>${at(4,14,1,cube())}<path d="M2 12l3 4-2 3M8 8l-2 4" fill="none" stroke="${I}" stroke-width="1.6"/>${at(-18,12,.4,burst(FB,SNW))}`,
 sig_hoarfang_howl:`<path d="M-20 22q-4-18 4-26l-2-12 8 8q6-2 12 0l6-6-1 9 10 4-8 6q-2 10-10 17z" fill="${FS}"/><circle cx="2" cy="-6" r="1.8" fill="${I}" stroke="none"/><path d="M14-14q6 2 8 8M14-22q12 4 14 16" fill="none" stroke="${SNW}" stroke-width="2.6"/>${at(-18,-16,.4,burst())}${at(20,16,.4,flake())}`,
 // Meltwick
 sig_meltwick_trail:`<path d="M-8-18h16l-2 4h-12z" fill="${FN}"/><path d="M-10-14h20v22q0 6-6 6h-8q-6 0-6-6z" fill="${GL}"/><path d="M-10-14h20v22q0 6-6 6h-8q-6 0-6-6z" fill="none"/><path d="M-6-20q6-8 12 0" fill="none" stroke="${I}" stroke-width="2.4"/>${at(0,0,.6,flame())}${at(-20,16,.45,paw(FS))}${at(20,18,.45,paw(FS))}`,
 sig_meltwick_glow:`<path d="M0-24v6M-17-17l4 4M17-17l-4 4M-24 0h6M24 0h-6M-17 17l4-4M17 17l-4-4" stroke="${G}" stroke-width="3"/><circle r="11" fill="${GL}"/>${at(0,1,.8,flame())}${at(16,18,.5,shield())}${at(-16,18,.4,flake())}`,
 // Tusk
 sig_tusk_shoulder:`<path d="M-27 22q-2-46 19-46 19 0 18 24 0 14-6 22z" fill="${FN}"/><path d="M-20-8q3-9 10-10" fill="none" stroke="${FB}" stroke-width="2.6"/><path d="M-8-9h.1M4-9h.1" stroke="${SNW}" stroke-width="5"/><path d="M-10 6l1 17q6-6 6-16zM2 7l2 16q6-7 5-17z" fill="${CR}"/><path d="M-2 0q-6-6-11-1-4 9 5 10 5 0 6-3 2 3 7 3 8-2 5-10-5-5-12 1z" fill="${SNW}"/><ellipse cx="-2" cy="-1" rx="3" ry="2.2" fill="${I}" stroke="none"/>${at(20,7,.95,bot(R),20)}<path d="M15-9l1-6M22-8l4-5" stroke="${G}" stroke-width="3"/>`,
 // Sprat
 sig_sprat_windward:at(2,0.4,1,`<path d="M-26-1Q-9-15 9-3l12-9q-3 11 0 20L9 0Q-9 13-26-1z" fill="${FB}"/><path d="M-13 3Q-3 7 5 0" fill="none" stroke="${SNW}" stroke-width="2.6"/><path d="M-17-3h.1" stroke-width="4"/>${qArrow(-20,-14,0,-30,19,-18,SNW,3.4)}${qArrow(20,15,0,30,-19,16,SNW,3.4)}`),
 // Skiff
 sig_skiff_towline:`<path d="M-27 1H2l-6 14h-17z" fill="${WD}"/><path d="M-23 7h20" stroke="${WL}" stroke-width="2.4"/><path d="M-13 1v-26" stroke-width="3"/><path d="M-10-24Q4-17 3-4h-13z" fill="${SNW}"/><path d="M1 4q6 9 13 6" fill="none" stroke="${I}" stroke-width="5"/><path d="M1 4q6 9 13 6" fill="none" stroke="${WL}" stroke-width="2.2"/><circle cx="19" cy="12" r="6" fill="none" stroke="${I}" stroke-width="7.4"/><circle cx="19" cy="12" r="6" fill="none" stroke="${O}" stroke-width="4"/><path d="M-27 21q7-5 13 0t13 0 13 0 13 0" fill="none" stroke="${FB}" stroke-width="3.4"/>`,
 // Auger
 sig_auger_borehole:`<path d="M-27 16 0 5l27 11L0 27z" fill="${ICE}"/><ellipse cy="16" rx="13" ry="6" fill="${FN}"/><path d="M0-22v36" stroke="${I}" stroke-width="6"/><path d="M-13-25h26" stroke="${I}" stroke-width="7"/><path d="M-13-25h26" stroke="${WL}" stroke-width="3.2"/><path d="M-9-14Q0-6 9-13v6Q0 1-9-7zM-9-3Q0 5 9-2v6q-9 8-18 0zM-7 8q7 6 14 0l-7 10z" fill="${M}"/><path d="M-19 7l-5-5M19 7l5-5" stroke="${SNW}" stroke-width="3.2"/>`,
 // Sextant
 sig_sextant_plotfall:`<path d="M-8-24-25 9Q-8 21 9 9z" fill="${GL}"/><path d="M-8-12l-8 17q8 4 16 0z" fill="${FS}"/><path d="M-25 9Q-8 21 9 9" fill="none" stroke="${I}" stroke-width="7.6"/><path d="M-25 9Q-8 21 9 9" fill="none" stroke="${G}" stroke-width="3.8"/><path d="M-8-23 0 14" stroke-width="3"/><circle cx="-8" cy="-23" r="4" fill="${G}"/>${at(18,-10,.95,shard(SNW))}<ellipse cx="17" cy="20" rx="10" ry="5.5" fill="${R}"/><ellipse cx="17" cy="20" rx="4" ry="1.8" fill="${CR}" stroke="none"/>`,
 // Tallow
 sig_tallow_borrow:`<path d="M-24 22V-1h18v23z" fill="${CR}"/><path d="M-24 0v8q4 4 5-1 3-2 4 3 4 3 4-3 3-2 5-1v-6z" fill="${W}"/><path d="M-27 23h24" stroke-width="4"/>${at(-15,-12,.95,flame())}${qArrow(-6,-16,8,-27,17,-11,FB,3.4)}${at(15,9,1.35,flake())}`,
 // Lancet
 sig_lancet_keelrush:`${at(0,-1,1,`<path d="M-26-4h20v8h-20z" fill="${WD}"/><path d="M-6-9 27 0-6 9z" fill="${ICE}"/><path d="M-4 0h24" stroke="${FB}" stroke-width="2.2"/><path d="M-10-13q9 13 0 26l-5-3q5-10 0-20z" fill="${FS}"/>`,-24)}<path d="M-26 22Q0 26 24 12" fill="none" stroke="${SNW}" stroke-width="3.4"/><path d="M-10 17l-5-6M2 17l-3-7M12 13l-2-6" stroke="${FB}" stroke-width="3"/><path d="M-24-9h12M-20-17h14" stroke="${SNW}" stroke-width="3"/>${at(21,-18,.55,burst())}`,
 // Brume
 sig_brume_fogbound:`<path d="M-14 22v-23q0-23 14-26 14 3 14 26v23z" fill="${FN}"/><path d="M-8-4q0-12 8-13 8 1 8 13-8 6-16 0z" fill="${NV}"/><path d="M-3-7h.1M4-7h.1" stroke="${GL}" stroke-width="3.6"/>${puff(-13,10,1.4)}${puff(14,13,1.4)}${puff(-4,22,1.4)}`,
 // Cairn
 sig_cairn_waymark:`<path d="M2 23 9-4l5 9 6-17 7 35z" fill="${ICE}"/><path d="M20-11v25M10 1v14" stroke="${FB}" stroke-width="2"/><rect x="-27" y="12" width="32" height="12" rx="5.5" fill="${MD}"/><rect x="-23" y="1" width="25" height="11" rx="5" fill="${M}"/><rect x="-20" y="-9" width="18" height="10" rx="4.5" fill="${MD}"/><rect x="-17" y="-18" width="12" height="9" rx="4" fill="${M}"/><path d="M-18-17q1-9 7-9t7 9q-3 3-6 0-4 3-8 0z" fill="${SNW}"/>`,
 // Toll
 sig_toll_terms:`<path d="M-7-20q0-7 7-7t7 7" fill="none" stroke-width="3.4"/><circle cy="13" r="5" fill="${FN}"/><path d="M-20 11q6-5 6-15 0-16 14-16T14-4q0 10 6 15z" fill="${G}"/><path d="M-9-3q0-10 7-11" fill="none" stroke="${GL}" stroke-width="2.6"/><path d="M-17 6h34" stroke="${GD}" stroke-width="2.4"/>${at(-17,18,.85,flake())}${at(17,18,.8,burst())}`,
 // Aurora
 sig_aurora_waylight:`${tendril('M-24-4Q-18-24-4-17T24-21',T,6)}${tendril('M-23 7Q-16-12-2-8T24-10',P,5)}<path d="M-5 9H5l5 17h-20z" fill="${ICE}"/><path d="M-6 18H6" stroke="${FB}" stroke-width="2.2"/><path d="M0-13 4-1 15 3 4 7 0 17-4 7-15 3-4-1z" fill="${G}"/><circle cy="3" r="3" fill="${GL}" stroke="none"/>`,
 // Hush
 sig_hush_suspend:`<path d="M-14-19h28q0 13-11 20 11 7 11 20h-28q0-13 11-20-11-7-11-20z" fill="${ICE}"/><path d="M-10-12h20q-3 7-10 11-7-4-10-11z" fill="${FS}" stroke="none"/><path d="M0 4h.1M0 10h.1" stroke="${FS}" stroke-width="3.4"/><rect x="-19" y="-26" width="38" height="7" rx="2.5" fill="${FN}"/><rect x="-19" y="20" width="38" height="7" rx="2.5" fill="${FN}"/>${at(-20,0,.72,flake())}${at(20,0,.72,flake())}`,
 // Breakwater
 sig_breakwater_breakline:`<path d="M-21 24-16 3l7 6L-3-8 1 2l-4 7 5 6-3 9zM8 24l3-8-4-6 4-8 5 9 4-4 2 17z" fill="${ICE}"/><path d="M-12 13l2 8M-4-1l-3 14M14 9l1 12" stroke="${FB}" stroke-width="2"/>${qArrow(-14,-4,-17,-10,-22,-14,O,3.6)}${qArrow(3,-8,3,-14,3,-22,O,3.6)}${qArrow(17,-4,20,-10,24,-14,O,3.6)}<path d="M-27 25h54" stroke-width="3"/>`,
 // ── The Rimebound · shared cards ──────────────────────────────
 fac_rime_frostbite:`${at(-2,-2,1.9,flake(FB,2.4))}${at(16,16,.45,flake())}`,
 fac_rime_flashfreeze:`${at(0,4,1.4,cube())}<path d="M-20-16l5 5M20-16l-5 5M0-26v7M-26 0h6M26 0h-6" stroke="${FB}" stroke-width="3"/>${at(16,-18,.45,flake())}${at(-16,-18,.45,flake())}`,
 fac_rime_icebolt:`${at(-4,-2,1.3,shard(SNW),60)}${speed(-14,6,SNW)}${at(17,10,.6,burst())}${at(-18,-16,.4,flake())}`,
 fac_rime_shatter:`${at(0,0,1.2,cube())}<path d="M-2-6l3 5-4 4 3 6" fill="none" stroke="${I}" stroke-width="2"/>${at(-20,-16,.5,shard(SNW),-40)}${at(20,-16,.5,shard(SNW),40)}${at(-20,16,.45,shard(SNW),-140)}${at(20,16,.45,shard(SNW),140)}`,
 fac_rime_snowdrift:`<path d="M-26 20q6-20 22-18 8-12 20-4 10 4 10 22z" fill="${SNW}"/><path d="M-16 10q10-4 18 0M2 2q8-4 14 2" fill="none" stroke="${FB}" stroke-width="1.8"/><path d="M-24-12h14M-20-4h10M-26-20h10" stroke="${FB}" stroke-width="2.4"/>${at(10,-16,.5,flake())}${at(22,-6,.4,flake())}`,
 fac_rime_shelter:`<path d="M-22 22V-6h44v28z" fill="${WD}"/><path d="M-26-6h52v-6h-52z" fill="${FN}"/><path d="M-12 22V6q12-10 24 0v16z" fill="${FN}"/>${at(0,15,.75,flame())}${at(16,-18,.6,shield())}<path d="M-18 0h6M-18 6h4" stroke="${WL}" stroke-width="1.6"/>`,
 fac_rime_slide:`${speed(-10,-6,SNW)}<path d="M-18-2h30q6 0 8-6" fill="none" stroke="${I}" stroke-width="3"/><path d="M-14-10h22v8h-22z" fill="${R}"/><path d="M-20 8h34q8 0 10-8" fill="none" stroke="${I}" stroke-width="3"/><path d="M-12-2v10M6-2v10" stroke="${I}" stroke-width="2.4"/><path d="M-26 18q24-6 52 0" fill="none" stroke="${FB}" stroke-width="2.4"/>${at(18,-18,.4,flake())}`,
 fac_rime_whiteout:`${at(0,2,.9,mark(FB))}<path d="M-24-12q12-12 24-6M24 14q-12 12-24 6" fill="none" stroke="${SNW}" stroke-width="3"/>${at(-20,10,.45,flake())}${at(20,-10,.45,flake())}${at(-12,-22,.4,flake())}${at(12,24,.4,flake())}`,
};

// Returns the card's illustration as an inline SVG, or '' when that card has no drawing yet.
export function cardIllustration(id,size=48){const body=CARD_ART[id];if(!body)return '';return `<svg class="card-illo" viewBox="-32 -32 64 64" width="${size}" height="${size}" aria-hidden="true"><g stroke="${I}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;}
export const hasCardArt=id=>Object.prototype.hasOwnProperty.call(CARD_ART,id);

// Quiet Relay battle orders: opaque matte fields with one big, painted silhouette.
// Frame shapes and rarity are deliberately owned by the caller, not the artwork.
const ORDER_PALETTES={
 neutral:{name:'Neutral',background:'#b5ad77',ink:'#645032',light:'#d0c89e',crest:'M-3 0 0-3 3 0 0 3Z'},
 robots:{name:'The Circuit',background:'#73a99a',ink:'#23594e',light:'#a3c6af',crest:'M-3-2H0V2H3M-3 2H-2M2-2H3'},
 aliens:{name:'The Bloom',background:'#a693b1',ink:'#503b60',light:'#c9b7cf',crest:'M-3 1Q-3-3 0-3T3 1Q0 4-3 1ZM0 0v.2'},
 squirrels:{name:'The Bramblefolk',background:'#c59462',ink:'#683f24',light:'#ddba8c',crest:'M-3-1H3Q2.5 2.5 0 3.5-2.5 2.5-3-1ZM-3-1Q-2-4 1-3L2-4'},
 frost:{name:'The Rimebound',background:'#87acc5',ink:'#385e79',light:'#b3cbdd',crest:'M0-3.5v7M-3-1.75l6 3.5M-3 1.75l6-3.5'},
};
export const quietOrderPalette=factionId=>ORDER_PALETTES[factionId]||ORDER_PALETTES.neutral;

const OQ='#483326',QH='#fff1c9',QA='#db9b49',QY='#ffcf59',QG='#4e9b78',QL='#8ac7a4',QD='#285c49',QC='#5b9cba',QB='#bfe2e9',QR='#bf694f',QP='#9674ae';
const qpath=(d,fill='none',stroke=OQ,sw=2.3)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const qrect=(x,y,w,h,r,fill,stroke=OQ,sw=2.3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const qcircle=(x,y,r,fill,stroke=OQ,sw=2.3)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const qglint=(d,ink=QH)=>qpath(d,'none',ink,1.35);
const qcross='M-2.8-8h5.6v5.2H8v5.6H2.8V8h-5.6V2.8H-8v-5.6h5.2z';
const qbolt='M3-15L-13 3h11l-2 13L13-3H2z';
const qshield='M0-22 20-14v15C20 12 9 19 0 24-9 19-20 12-20 1v-15Z';
const qice='M-20-8-2-23 17-16 22 2 6 21-16 15Z';
const qchevrons=qpath('M-14-9h7l9 9-9 9h-7l9-9ZM-1-9h7l9 9-9 9h-7l9-9Z',QY,'#794a27',1.43);

// The large art is purpose-based, not a portrait or multiple competing icons.
// Dash and Field Repair follow the approved wooden sign and enamel medkit.
const QUIET_GLYPHS={
 dash:()=>qrect(-4,-21,8,44,2,'#a26e43')+qpath('M-20-14H7l16 14L9 14H-20q-4 0-4-4v-20q0-4 4-4z',QA)+qpath('M-20-11H7L18 0 7 10h-27z','#d58b3b','none')+qchevrons+qglint('M-21-10v-1q1-1 3-1h17')+qcircle(-20,6,1.55,QY,'#81502b',1),
 repair:()=>qpath('M-8-12v-6q0-3 4-3h9q4 0 4 4v5h-4v-5H-4v5z',QG,QD)+qrect(-21,-13,42,32,6,QG,QD)+qpath('M-21-4h42v-3q0-6-6-6h-30q-6 0-6 6z',QL,QD)+qpath('M-15 15q13 2 27 0','none',QD,1.2)+`<g transform="translate(0 7)">${qpath(qcross,QH,'none')}</g>`,
 shield:()=>qpath(qshield,QG)+qpath('M0-16 14-11V0q0 7-14 16Q-14 8-14 0v-11z','#76a97b','none')+qpath('M0-16v32','none',QH,2.2)+qglint('M-15-12-7-16'),
 fist:()=>qpath('M-19 0v-7q0-6 6-7l20-3q7-2 9 3l6 12q3 8-6 12L2 17h-12l-3-8Z',QR)+qpath('M-15 8h11l4 10-10 3h-10v-9Z',QH)+qpath('M-4-12l3 10m4-11 3 10m4-10 3 8','none','#804132',1.9)+qglint('M-13-9-8-10'),
 shove:()=>qpath('M-19-7H3v-9L21 0 3 16V7h-22z',QA)+qpath('M-13-5H2L7-7l9 7-9 7-5-3h-15z',QY,'none')+qpath('M-23-8v16','none','#785131',3),
 swap:()=>qpath('M-21-6Q-10-20 7-14v-6L21-9 6 0v-5Q-8-9-14-1Z',QC)+qpath('M21 6Q10 20-7 14v6L-21 9-6 0v5Q8 9 14 1Z',QA)+qglint('M-16-8q8-7 16-5M16 8Q8 15 0 13'),
 strike:()=>qpath('M0-24 5-8 18-14 14-1 24 6 10 9 9 23-1 14-14 21-12 7-24 0-10-4-14-17-4-12Z',QR)+qpath('M0-14 3-4l10 2-6 6-2 10-6-7-9 2 5-9z',QY,'none')+qglint('M-10 1-5-2'),
 bolt:()=>qpath(qbolt,QA)+qpath('M2-9l-8 10h9l-2 7 7-8H0z',QY,'none'),
 lens:()=>qcircle(0,0,19,QC)+qcircle(0,0,13,QH)+qcircle(0,0,6,QC)+qcircle(0,0,2.3,OQ,'none')+qpath('M0-23v6M0 17v6M-23 0h6M17 0h6','none',OQ,2.4),
 brush:()=>qpath('M-17 12q6-3 9-13l6-6L8 1l-10 15-17 5z',QC)+qpath('M-4-6 8-19q4-4 7-2 5 3 0 8L5-1Z',QA)+qpath('M-11 8l-3 8M-6 9l-2 5','none',QH,1.5),
 coil:()=>qrect(-17,-16,34,33,5,QC)+qrect(-9,-21,18,6,2,'#6e8684')+qpath('M-10-9h20m-20 5h20m-20 5h20m-20 5h20','none',QH,2.3)+qglint('M-14-10v18'),
 hook:()=>qpath('M-9-21q7-3 12 5L15 5q5 12-6 17-12 4-17-7l-2-5 9 4 1 2q3 5 8 1t2-8L-5-13z',QC)+qglint('M1-13 13 9'),
 chain:()=>qpath('M-18-5l9-10q6-7 13-1l3 4-4 6-4-3q-3-2-5 1l-7 8q-3 5 3 6l6-6 4 4-8 9q-7 4-13-2t3-16Z',QC)+qpath('M18 5 9 15q-6 7-13 1l-3-4 4-6 4 3q3 2 5-1l7-8q3-5-3-6L4 0 0-4l8-9q7-4 13 2t-3 16Z',QA),
 orders:()=>qpath('M-12-21H8l7 6v37h-28V-17z',QH)+qpath('M8-21v7h7M-7-10H8M-7-4H8M-7 2H6','none','#886347',1.8)+qcircle(5,13,5,QR)+qglint('M3 12l1 2 3-3'),
 portal:()=>qpath('M-18 21V-3q0-19 18-19T18-3v24H8V-1q0-12-8-12T-8-1v22Z',QC)+qpath('M-8 21V-1q0-12 8-12T8-1v22z','#586b8d','none')+qglint('M-15-4Q-14-15-4-18'),
 vent:()=>qpath('M-22-4q0-4 4-4H6q4 0 4-4t-5-4H3m-24 16h37q4 0 4-5M-20 8h27q5 0 5 5t-7 5','none',OQ,8)+qpath('M-22-4q0-4 4-4H6q4 0 4-4t-5-4H3m-24 16h37q4 0 4-5M-20 8h27q5 0 5 5t-7 5','none',QB,4.8),
 cog:()=>{const pts=Array.from({length:32},(_,i)=>{const t=i*Math.PI/16,r=i%4<2?21:17;return [Math.cos(t)*r,Math.sin(t)*r].map(x=>x.toFixed(1)).join(',')}).join(' ');return `<polygon points="${pts}" fill="${QC}"/>`+qcircle(0,0,9,QH)+qcircle(0,0,3,'#553b2a','none')+qglint('M-12-8-9-12');},
 seed:()=>qpath('M-19 7Q-22-8-5-18 13-26 20-12 27 2 13 16-2 23-19 7Z',QP)+qpath('M-15 9Q-3-1 9-14','none','#ddc5dc',2.4)+qcircle(8,3,2.4,QH,'none')+qcircle(1,8,1.6,QH,'none'),
 mushroom:()=>qpath('M-7-2H8l3 19q1 4-9 4-11 0-11-4z',QH)+qpath('M-24-3QL-18-14-7-19Q1-23 10-18 23-13 24-3 20 6 0 5-20 7-24-3Z'.replace('QL','L'),QP)+qcircle(-9,-8,3,QH,'none')+qcircle(8,-11,2.4,QH,'none'),
 tendril:()=>qpath('M-17 16q10-10 12-24 4-15 18-12 9 3 6 11-2 6-10 1 5 1 5-3 0-5-5-3-8 4-6 14 0 15-14 23z',QG)+qglint('M-4 12q5-7 5-18'),
 eye:()=>qpath('M-24 0Q-10-18 0-16 13-16 24 0 13 16 0 16-10 17-24 0Z',QH)+qcircle(0,0,10,QP)+qcircle(0,0,4,'#4c355d','none')+qcircle(3,-4,2,QH,'none'),
 mouth:()=>qpath('M-22-8Q0-24 22-8q-8 28-22 29Q-15 19-22-8Z',QP)+qpath('M-15-5Q0-10 15-5 9 10 0 12-9 12-15-5Z','#523f61')+qpath('M-12-5-6 5-4-7 4-7 6 4 11-5z',QH,'none'),
 gem:()=>qpath('M-19-6-7-20H11L20-5 1 22z',QC)+qpath('M-7-19-5-6 1 20 8-6l3-13M-19-6h39','none',QB,2)+qglint('M-16-7-8-16'),
 carapace:()=>qpath('M-24 12q2-31 24-32 22 1 24 32Q0 21-24 12Z',QP)+qpath('M-16 11q3-17 16-24 13 7 16 24M0-13v31','none','#654f83',2.8)+qglint('M-18 7q2-13 11-18','#d7c9e7'),
 pool:()=>qpath('M-24 6Q-20-2-12-1l7-10 9 2 3 5 9 3 8 7-10 10H-12z',QP)+qpath('M-18 6Q0-3 18 6 0 15-18 6Z',QB)+qpath('M-7 6q7-3 14 0','none','#5b8e9a',1.3),
 paw:()=>qpath('M-16 8q1-8 9-9l3-7q4-5 8 0l3 7q8 0 9 9 1 9-8 8l-8-3-8 3q-9 1-8-8Z',QA)+qcircle(-15,-7,5,QA)+qcircle(-6,-14,5,QA)+qcircle(6,-14,5,QA)+qcircle(15,-7,5,QA)+qglint('M-11 7q2-4 6-4'),
 acorn:()=>qpath('M-13-5h26v6Q13 16 0 22-13 15-13 1z',QA)+qpath('M-17-4q0-15 17-15T17-4z','#8d5c3c')+qpath('M0-19q1-6 5-6M-11-10l6-4m0 6 9-5','none','#c78c56',2)+qglint('M-8 1q-1 8 4 11'),
 basket:()=>qpath('M-22-7h44l-7 25h-30z',QA)+qpath('M-14-8q0-12 14-12T14-8M-17-1l4 15m4-15 3 15m6-15v15m8-15-2 15m11-15-4 15','none','#81512e',2.8)+qglint('M-21-6h42'),
 branch:()=>qpath('M-21 16Q-10 7-9-18l5-4 3 13 11-7 6 3-8 12 14-3 2 5-15 9-19 13z',QA)+qglint('M-15 15Q-4 8 2-5'),
 sling:()=>qpath('M-5 21-6 2-18-16l3-4 14 12 11-13 6 4L6 1v20z',QA)+qpath('M-15-17 0-10 13-18','none','#805c49',3)+qcircle(0,-10,3,QR)+qglint('M-3 17V3'),
 trap:()=>qpath('M-23 11-19-5-12 3-9-12-1-1 6-13 12 3 19-7 24 11 15 19h-30z','#a7a17a')+qpath('M-18 11h36','none','#544933',2.7)+qglint('M-12 15H9'),
 tunnel:()=>qpath('M-23 19V7Q-21-20 0-22 21-21 23 7v12z',QA)+qpath('M-13 19V6q0-18 13-18T13 6v13z','#593e36')+qpath('M-11 17Q0 7 11 17Z','#927557','none')+qglint('M-18 6q3-16 13-21'),
 crown:()=>qpath('M-20-12-9-5 0-19 9-5 20-12 16 13h-32z',QA)+qpath('M-15 8h30M-2-3l2-3 2 3-2 3z','none',QH,2)+qglint('M-10 9h7'),
 plume:()=>qpath('M-19 18Q-6 10-6-4-6-18 15-20 24-5 11 4 4 11-10 11l-7 12z',QB)+qpath('M-14 17 14-14M-3 7q2-7 1-13M2 6l8-3M4-1l-1-8','none','#6793a8',1.75),
 ice:()=>qpath(qice,QC)+qpath('M-20-8-2 0 17-16M-2 0 6 21M-2 0 22 2','none',QB,2.4)+qglint('M-15-9-3-18'),
 crack:()=>qpath(qice,QC)+qpath('M-20-8-2 0 17-16M-2 0 6 21','none',QB,1.45)+qpath('M4-20-5-8 3-3-4 7 3 20','none','#45617c',2.85),
 flake:()=>qpath('M0-21v42M-18-10l36 20M-18 10l36-20M-5-15 0-10l5-5M-5 15l5-5 5 5M-14-10l2 6-7 1M14 10l-2-6 7-1M-14 10l2-6-7-1M14-10l-2 6 7 1','none','#37576b',5.5)+qpath('M0-21v42M-18-10l36 20M-18 10l36-20M-5-15 0-10l5-5M-5 15l5-5 5 5M-14-10l2 6-7 1M14 10l-2-6 7-1M-14 10l2-6-7-1M14-10l-2 6 7 1','none',QB,3.2),
 snowball:()=>qcircle(0,0,19,QB)+qpath('M-18 7Q0 17 16 9 9 23-6 17Z',QC,'none')+qcircle(-6,-5,2,QC,'none')+qcircle(4,2,1.65,QC,'none')+qglint('M-12-6q3-5 9-6'),
 cocoa:()=>qpath('M12-8h6q7 0 6 6-1 8-11 8Z',QA)+qpath('M-19-12h33v19q0 10-8 10H-9q-10 0-10-9z',QR)+qpath('M-13-14h21M-9-20q-4-4 0-6m10 6q-4-4 0-6','none',QH,1.85)+qglint('M-15-4v10'),
 blanket:()=>qpath('M-20-15h31l10 10v22h-31q-10 0-10-9z',QB)+qpath('M11-15v10h10M-20 5h41','none',QC,2.1)+qpath('M-15 16v5m6-5v5m6-5v5m6-5v5m6-5v5m6-5v5','none','#5b8ba3',1.7),
 skate:()=>qpath('M-13-19h13v14l16 5q8 2 8 8h-40l-2-12Z',QC)+qpath('M-17 8v8H14q9 0 10-8M2-5l-10 4m14-2-9 4','none',QH,3)+qpath('M-17 16H15q9 0 9-8','none',OQ,1.35),
 lantern:()=>qpath('M-7-15v-4q0-4 7-4 6 0 6 4v4m-14 30v4H8v-4','none',OQ,2.7)+qpath('M-15-15h30l-4 32H-11z',QA)+qpath('M-10-10h20L7 11H-7z',QY)+qpath('M0 9q-9-2 0-13 7 8 0 13Z',QH,'none'),
 hut:()=>qpath('M-18-1 0-19 18-1v20h-36z',QB)+qpath('M-23 0 0-23 23 0M-5 19V6q5-5 10 0v13','none',OQ,2.7)+qglint('M-15-1-4-13'),
 pylon:()=>qpath('M-13 18h26v5h-26zM-10-6 0-22 10-6 7 18H-7z',QC)+qpath('M-10-6H10M0-19v33','none',QB,2)+qcircle(0,-5,4,QH),
 cannon:()=>qpath('M-18 14h34v7h-34zM-13 14V5H8v9M-13-4l22-12 8 12L-6 8Z',QC)+qpath('M10-16l4-3 8 11-5 4z',QB)+qglint('M-9-4 7-12'),
 rune:()=>qpath('M0-22 19-11v22L0 22-19 11v-22z',QP)+qpath('M0-13 10 0 0 13-10 0Z',QB)+qglint('M-15-9-5-15'),
};
const ORDER_GROUPS={
 dash:'cmd_dash sig_slipstream sig_pip_scamper sig_scout_signal sig_vector_flyby sig_outrider_ride',
 repair:'cmd_repair sig_patch_up sig_bastion_battery sig_glaze_compress',
 fist:'cmd_strike sig_permafrost_fist',
 shove:'cmd_shove sig_repulsor sig_lunge sig_backstep sig_oak_ram sig_tappet_piston sig_teasel_goad sig_tusk_shoulder',
 swap:'cmd_swap sig_intercept sig_maple_trade sig_yarrow_wrong sig_sprat_windward',
 shield:'cmd_guard sig_brace sig_bastion_siege sig_prism_shell sig_molt_adapt fac_grid fac_cache sig_rimeguard_shell sig_caisson_plate sig_lichen_skin',
 lens:'cmd_mark sig_tag sig_primer sig_oracle_vision sig_sleet_read sig_fresnel_lens',
 bolt:'cmd_bolt sig_pulse sig_volt_arc fac_overcharge fac_discharge fac_rail sig_ohm_ground',
 brush:'cmd_cleanse sig_glaze_polish',
 coil:'cmd_jam sig_volt_capacitor build_charge_generator',
 hook:'sig_reel_in sig_snatch sig_grapple sig_maw_tug sig_gantry_hoist sig_cleaver_yank sig_skiff_towline',
 chain:'sig_link_line sig_tuck_ransom sig_solder_jumper sig_nightcap_chain',
 orders:'sig_relay_orders sig_tuck_rob sig_crossbar_forward sig_toll_terms',
 strike:'sig_scatterburst sig_ricochet sig_oracle_doom sig_eclipse_nova sig_flint_bomb fac_rupture sig_hail_storm sig_permafrost_avalanche sig_parallax_cross sig_sextant_plotfall',
 portal:'sig_relay_gate sig_wisp_rift sig_nexus_fold build_phase_gate',
 vent:'fac_vent sig_wisp_veil sig_pip_pocket fac_rally sig_whiteout_veil sig_hoarfang_howl fac_rime_whiteout sig_brume_fogbound',
 cog:'fac_reboot sig_gyre_turntable',
 seed:'sig_vesper_seed sig_vesper_bloom sig_thorn_barb fac_seed fac_exchange sig_cuckoo_egg',
 mushroom:'sig_mycel_grow sig_eclipse_dark fac_bloom build_spore_organ sig_puffball_burst',
 tendril:'sig_mycel_web sig_thorn_snare fac_tendrils build_mycel_root sig_cordyx_walk',
 eye:'sig_nexus_awakening sig_scout_ambush',
 mouth:'sig_siphon sig_consume_signal sig_leech_drain sig_leech_harvest sig_maw_bite sig_tick_vein sig_gulper_swallow',
 gem:'sig_prism_ray sig_icicle_pierce sig_icicle_cut fac_rime_icebolt sig_lancet_keelrush',
 carapace:'sig_molt_shed sig_grafter_husk sig_barnacle_cement',
 pool:'sig_brood_pool sig_brood_chorus fac_miasma sig_pitcher_nectar',
 paw:'sig_bramble_stampede sig_willow_trail sig_willow_rally fac_pincer sig_flurry_pounce sig_bracken_burst',
 acorn:'sig_hazel_harvest sig_nib_volley fac_forage fac_barrage sig_tamarack_acorn',
 basket:'sig_hazel_feast sig_nib_cache sig_maple_pantry fac_picnic build_acorn_cache sig_juniper_drop',
 branch:'sig_bramble_wall sig_oak_shelter',
 sling:'sig_flint_slingshot sig_sumac_spoils',
 trap:'sig_burrow_trap sig_filbert_bait sig_hickory_deadfall sig_auger_borehole',
 tunnel:'sig_burrow_tunnel build_tunnel_entrance',
 crown:'sig_kingnut_decree sig_kingnut_crown',
 plume:'sig_sleet_feather',
 ice:'sig_whiteout_deepfreeze fac_rime_flashfreeze sig_cairn_waymark sig_hush_suspend',
 crack:'sig_hoarfang_fang fac_rime_shatter sig_breakwater_breakline',
 flake:'fac_rime_frostbite sig_tallow_borrow',
 snowball:'sig_flurry_snowball sig_hail_hailstone',
 cocoa:'sig_snowcap_cocoa',
 blanket:'sig_snowcap_blanket fac_rime_snowdrift',
 skate:'sig_drift_skate sig_drift_froststep fac_rime_slide',
 lantern:'sig_meltwick_trail sig_meltwick_glow sig_aurora_waylight',
 hut:'sig_rimeguard_shelter fac_rime_shelter sig_waykeeper_decoy',
 pylon:'build_relay_pylon',
 cannon:'build_arc_turret sig_architect_siege sig_longcoil_slow',
};
const ORDER_GLYPH_FOR=Object.fromEntries(Object.entries(ORDER_GROUPS).flatMap(([glyph,ids])=>ids.split(' ').map(id=>[id,glyph])));
export const quietOrderIcon=definition=>ORDER_GLYPH_FOR[typeof definition==='string'?definition:definition?.id]||'rune';
export function quietOrderIllustration(definition,factionId,size=48){
 const tone=quietOrderPalette(factionId),key=quietOrderIcon(definition),fid=Object.hasOwn(ORDER_PALETTES,factionId)?factionId:'neutral';
 // A few low-opacity dry-brush swatches, never gradients, bloom or particles.
 return `<svg class="quiet-order-art" viewBox="-34 -34 68 68" width="${size}" height="${size}" role="presentation" focusable="false" aria-hidden="true" data-order-icon="${key}" data-order-faction="${fid}"><rect x="-34" y="-34" width="68" height="68" fill="${tone.background}"/><path d="M-34-25q28-7 58-1l10 7v7q-38-9-68 1zm0 55q27-2 68-10v8q-44 6-68 7z" fill="${tone.light}" opacity=".2"/><path d="M-32-20q31-7 60 0M-26 29q24-1 54-7" fill="none" stroke="${tone.ink}" stroke-width=".6" opacity=".13"/><g stroke-linecap="round" stroke-linejoin="round" stroke="${OQ}" stroke-width="2.3" transform="translate(0 2)">${QUIET_GLYPHS[key]()}</g><g transform="translate(26.5 -26.5)" fill="none" stroke="${tone.ink}" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round"><circle r="5.2" fill="${tone.light}" opacity=".69" stroke="none"/><path d="${tone.crest}"/></g></svg>`;
}
