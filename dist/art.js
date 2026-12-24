// Each faction shares an original silhouette language and the same ink, lighting and team accents.
function mech(id,team='S',size=64){const color=team==='S'?'#3dafa5':'#df785e',dark=team==='S'?'#267e7d':'#ad4c3e';const heads={volt:'<path d="M-21-28h42v25h-42z"/><path d="M-8-38l-6 10M8-38l6 10"/><path d="M3-24l-10 12h7l-3 8 13-13H3z" fill="#fff2ba" stroke="none"/>',relay:'<path d="M-17-28h34v26h-34z"/><path d="M0-29v-9"/><circle cy="-42" r="4" fill="#fff2ba"/><path d="M-24-34q-9 8 0 16M24-34q9 8 0 16" fill="none"/><path d="M-11-16h22" stroke="#f6e8d0" stroke-width="5"/>',bastion:'<path d="M-25-23l9-11h32l9 11-5 22h-40z"/><path d="M-14-17h28v8h-28z" fill="#f6e8d0"/><path d="M-24-5l-9-8-5 9 5 22h12M24-5l9-8 5 9-5 22h-12"/>',patch:'<rect x="-17" y="-28" width="34" height="27" rx="10"/><path d="M-4-23h8v5h5v8H4v5h-8v-5h-5v-8h5z" fill="#f7eee0" stroke="none"/>',coil:'<path d="M-23-23l9-8h28l9 8v20h-46z"/><path d="M-15-17h30" stroke="#f6e8d0" stroke-width="5"/>',loom:'<path d="M-19-25l19-9 19 9v22h-38z"/><path d="M-11-18h22M-11-10h22" stroke="#f6e8d0" stroke-width="3"/>',spark:'<rect x="-18" y="-29" width="36" height="27" rx="9"/><path d="M0-40v9M-5-40h10"/><circle cx="-7" cy="-15" r="3" fill="#fff2ba"/><circle cx="7" cy="-15" r="3" fill="#fff2ba"/>',fuse:'<circle cy="-17" r="20"/><path d="M-5-36l4-9 7 5"/><path d="M-10-19h20v7h-20z" fill="#f6e8d0"/>',glint:'<path d="M-22-16L0-35l22 19-8 14h-28z"/><path d="M-12-17h24l-5 7h-14z" fill="#f6e8d0"/>',zip:'<path d="M-17-23l22-9 15 9-6 21h-30z"/><path d="M-9-18h21l-4 7h-16z" fill="#f6e8d0"/><path d="M-17-25l-9-8"/>',hook:'<rect x="-19" y="-29" width="38" height="28" rx="7"/><path d="M-11-18h22v7h-22z" fill="#f6e8d0"/><path d="M-29 0v-15q0-9 8-9" fill="none" stroke-width="5"/>',rook:'<path d="M-21-31h9v7h8v-7h8v7h8v-7h9v29h-42z"/><path d="M-12-16h24" stroke="#f6e8d0" stroke-width="6"/>'};return `<svg viewBox="-48 -51 96 98" width="${size}" height="${size}" aria-hidden="true"><g fill="${color}" stroke="#273f43" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"><ellipse cy="33" rx="29" ry="7" fill="#273f43" opacity=".12" stroke="none"/><path d="M-16 15l-4 15h13l5-15M6 15l1 15h14l-5-15" fill="${dark}"/><path d="M-21-1l-12 8 5 13 10-6M21-1l12 8-5 13-10-6"/><rect x="-20" y="-3" width="40" height="26" rx="9"/><rect x="-9" y="3" width="18" height="11" rx="4" fill="#f7eee0"/><path d="M-4 8h8" stroke="${dark}"/>${heads[id]||heads.patch}</g></svg>`;}
export const icons={move:'<path d="M8 2.5c2.2 0 3.2 2.3 3.2 4.8S10 12.6 8 12.6 4.8 9.8 4.8 7.3 5.8 2.5 8 2.5zM5.4 14.2h5.2v2.6a2.6 2.6 0 0 1-5.2 0zM16 6.5c2.2 0 3.2 2.3 3.2 4.8S18 16.6 16 16.6s-3.2-2.8-3.2-5.3 1-4.8 3.2-4.8zM13.4 18h5.2v1.2a2.6 2.6 0 0 1-5.2 0z" fill="currentColor"/>',jab:'<path d="M12 1.8l2.3 5.7 5.9-1.7-3.5 5 5.3 3-6 .9.6 6.1-4.6-4-4.6 4 .6-6.1-6-.9 5.3-3-3.5-5 5.9 1.7z" fill="currentColor"/>',heart:'<path d="M12 21s-8.5-5.2-8.5-11.2A4.6 4.6 0 0 1 12 7.2a4.6 4.6 0 0 1 8.5 2.6C20.5 15.8 12 21 12 21z" fill="currentColor"/>',range:'<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',spore:'<circle cx="12" cy="12" r="9" fill="currentColor"/><circle cx="9" cy="9" r="2.2" fill="#fff" opacity=".75"/><circle cx="15" cy="13" r="1.6" fill="#fff" opacity=".75"/><circle cx="10" cy="16" r="1.2" fill="#fff" opacity=".75"/>',acorn:'<path d="M4.5 10.5Q12 2 19.5 10.5z" fill="#7a4f22"/><path d="M6 10.5h12q0 8.8-6 11-6-2.2-6-11z" fill="currentColor"/><path d="M12 2.5v4" stroke="#7a4f22" stroke-width="2.4" stroke-linecap="round"/>',crown:'<path d="M3 18.5l1.8-11 5 4.6L12 4.5l2.2 7.6 5-4.6 1.8 11z" fill="currentColor" stroke="#273f43" stroke-width="1.6" stroke-linejoin="round"/>',card:'<rect x="5" y="2.5" width="14" height="19" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 7.5l1.4 3.1 3.1 1.4-3.1 1.4L12 16.5l-1.4-3.1L7.5 12l3.1-1.4z" fill="currentColor"/>',build:'<path d="M3 20.5h18v-6.5H3zM6 14V9h12v5M9.5 9V4.5h5V9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>',spark:'<path d="M12 2l2.2 7.3L21.5 12l-7.3 2.7L12 22l-2.2-7.3L2.5 12l7.3-2.7z" fill="currentColor"/>',info:'<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 10.5v6.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="7" r="1.6" fill="currentColor"/>',core:'<path d="M12 2l8 5v10l-8 5-8-5V7z" fill="currentColor"/><path d="M8 9l4-2 4 2v6l-4 2-4-2z" fill="#fff" opacity=".65"/>',bolt:'<path d="M14 2L5 14h6l-1 8 9-12h-6z" fill="currentColor"/>',arrow:'<path d="M4 12h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',shield:'<path d="M12 3l8 3v6c0 5-8 9-8 9S4 17 4 12V6z" fill="none" stroke="currentColor" stroke-width="2"/>',close:'<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2"/>',sound:'<path d="M4 9h4l5-4v14l-5-4H4zM17 8q5 4 0 8" fill="none" stroke="currentColor" stroke-width="2"/>',check:'<path d="M5 12l4 4L19 6" fill="none" stroke="currentColor" stroke-width="2.5"/>'};
export const icon=(id)=>`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">${icons[id]||icons.bolt}</svg>`;

const alienIds=new Set(['vesper','mycel','leech','oracle','wisp','brood','thorn','maw','prism','molt','nexus','eclipse','stalker','carapace','grafter']);
const squirrelIds=new Set(['pip','hazel','bramble','flint','tuck','willow','scout','burrow','oak','nib','maple','kingnut','scrapper','dart','waykeeper']);
const ink='#273f43',cream='#f7eee0';
function frame(body,size){return `<svg viewBox="-48 -51 96 98" width="${size}" height="${size}" aria-hidden="true"><g stroke="${ink}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"><ellipse cy="33" rx="29" ry="7" fill="${ink}" opacity=".12" stroke="none"/>${body}</g></svg>`;}

function alien(id,team,size){
  const friendly=team==='S',skin=friendly?'#a69acb':'#c395b5',shade=friendly?'#786b9f':'#966583',accent=friendly?'#3dafa5':'#df785e',deep=friendly?'#267e7d':'#ad4c3e',glow='#e9f2bd';
  const horn=`<path d="M-15-23q-21-21-18-25 15 4 24 17M15-23q21-21 18-25-15 4-24 17" fill="${shade}"/>`;
  const tentacles=`<path d="M-16 14q-19 24-25 13M-7 19q-7 20-17 14M7 19q7 20 17 14M16 14q19 24 25 13" fill="none" stroke="${shade}" stroke-width="8"/>`;
  const variants={
    stalker:{back:`<path d="M-18-4l-21 12 5 15 10-13M18-4L39 8l-5 15-10-13" fill="${shade}"/><path d="M-35 15l-7 7M35 15l7 7" stroke="${glow}" stroke-width="4"/>`,head:`<path d="M-22-20l-4-22 16 11L0-44l10 13 16-11-4 22-6 18h-32z"/><path d="M-16-9l8 5 8-5 8 5 8-5" fill="none" stroke="${shade}"/>`,eyes:'pair',mark:`<path d="M-5-31l5-6 5 6" fill="none" stroke="${glow}"/>`},
    carapace:{back:`<path d="M-17-11q-22-12-25 9l9 25 16-7M17-11q22-12 25 9l-9 25-16-7" fill="${shade}"/><path d="M-36-2l11 9-7 11M36-2L25 7l7 11" fill="none" stroke="${skin}" stroke-width="5"/>`,head:`<path d="M-25-22l8-17 17-6 17 6 8 17-7 20h-36z" fill="${shade}"/><path d="M-25-22l16-2 9-14 9 14 16 2" fill="none" stroke="${skin}" stroke-width="5"/>`,eyes:'pair',mark:`<path d="M-12-7l12 5 12-5" fill="none" stroke="${accent}" stroke-width="4"/>`},
    grafter:{back:`<path d="M-20 5q-21-9-16-27M20 5q21-9 16-27" fill="none" stroke="${shade}" stroke-width="6"/><path d="M-37-20q-14-13 1-21 15 8-1 21M35-20q-12-12 1-20 14 8-1 20" fill="${accent}"/><circle cx="-36" cy="-31" r="4" fill="${glow}" stroke="none"/>`,head:`<path d="M-20-20q-3-20 20-20t20 20l-4 17h-32z"/><path d="M-12-37l-5-8M0-40v-9M12-37l5-8" stroke="${shade}" stroke-width="4"/>`,eyes:'single',mark:`<path d="M-10-7h20M0-12v10" stroke="${glow}" stroke-width="4"/>`},
    vesper:{back:`<path d="M-13-8q-17-28-29-27l7 32 15 16M13-8q17-28 29-27l-7 32-15 16" fill="${shade}"/><path d="M-35-28l13 28M35-28L22 0" fill="none" stroke="${skin}"/>`,head:'<path d="M-21-24l8-13 13 9 13-9 8 13-4 20h-34z"/>',eyes:'pair',mark:`<path d="M-8-1l8 7 8-7" fill="none" stroke="${glow}"/>`},
    mycel:{back:`<path d="M-28 12l-6-11M27 10l8-12"/><circle cx="-35" cy="-4" r="7" fill="${accent}"/><circle cx="36" cy="-4" r="6" fill="${accent}"/>`,head:`<path d="M-15-22q-19 0-19-9 8-22 34-19 26 3 34 19 0 9-19 9z" fill="${shade}"/><path d="M-16-25h32v16q-16 16-32 0z"/><circle cx="-15" cy="-36" r="4" fill="${glow}" stroke="none"/><circle cx="9" cy="-40" r="5" fill="${glow}" stroke="none"/>`,eyes:'pair'},
    leech:{back:tentacles,head:`<path d="M-20-21q0-20 20-20 20 0 20 20v13q-20 17-40 0z"/>`,eyes:'single',mark:`<ellipse cy="-8" rx="10" ry="6" fill="${shade}"/><path d="M-5-11l5 6 5-6" fill="${cream}"/>`},
    oracle:{back:`<ellipse cy="-27" rx="32" ry="17" fill="none" stroke="${accent}" stroke-width="4"/><circle cx="28" cy="-35" r="4" fill="${glow}"/>`,head:`<path d="M-20-19q-3-26 20-26t20 26L12-1h-24z"/>`,eyes:'single',mark:`<path d="M-7-32l7-6 7 6M-5-7h10" fill="none" stroke="${glow}"/>`},
    wisp:{back:`<path d="M-18 8q-18-14-18-28M18 8q18-14 18-28" fill="none" stroke="${accent}" stroke-width="6"/><circle cx="-36" cy="-24" r="5" fill="${glow}"/><circle cx="36" cy="-24" r="5" fill="${glow}"/>`,head:`<path d="M-17-10q-11-14 1-24L0-48l16 14q12 10 1 24L0 0z"/>`,eyes:'pair',float:true},
    brood:{back:`<path d="M-20 3q-14-2-18 9M20 3q14-2 18 9" fill="none"/><ellipse cx="-31" cy="16" rx="10" ry="13" fill="${shade}"/><ellipse cx="31" cy="16" rx="10" ry="13" fill="${shade}"/><circle cx="-31" cy="13" r="3" fill="${glow}" stroke="none"/><circle cx="31" cy="13" r="3" fill="${glow}" stroke="none"/>`,head:`${horn}<path d="M-21-22l8-12h26l8 12-4 18h-34z"/>`,eyes:'pair'},
    thorn:{back:`<path d="M-18-2l-23-13 8 22-10 9 25 3M18-2l23-13-8 22 10 9-25 3" fill="${shade}"/>`,head:`<path d="M-20-19l-9-18 17 7L0-47l12 17 17-7-9 18-4 16h-32z"/>`,eyes:'pair',mark:`<path d="M0-29v17" stroke="${accent}" stroke-width="5"/>`},
    maw:{back:`<path d="M-24 0l-13 6 5 18 13-6M24 0l13 6-5 18-13-6" fill="${shade}"/>`,head:`<path d="M-25-26q25-21 50 0v22q-25 14-50 0z"/><path d="M-20-18q20 13 40 0v14q-20 11-40 0z" fill="${shade}"/><path d="M-14-13l5 7 5-4 5 6 5-6 5 4 5-7" fill="${cream}"/>`,eyes:'tiny'},
    prism:{back:`<path d="M-24 5l-15-14-5 16 15 15zM24 5l15-14 5 16-15 15z" fill="${accent}"/>`,head:`<path d="M0-46l24 21-8 22h-32l-8-22z"/><path d="M0-46v41M-24-25h48" stroke="${shade}"/>`,eyes:'single',mark:`<path d="M-6-31l6-6 6 6" fill="none" stroke="${glow}"/>`},
    molt:{back:`<path d="M-20 8q-22-2-20 20l18-5M20 8q22-2 20 20l-18-5" fill="${shade}"/>`,head:`<path d="M-23-22l12-17h22l12 17-7 18h-32z"/><path d="M-23-22l13 4L0-30l10 12 13-4" fill="none" stroke="${cream}" stroke-width="4"/>`,eyes:'pair',mark:`<path d="M-8-5l8 6 8-6" fill="none"/>`},
    nexus:{back:`<path d="M-18 6l-20-15M18 6L38-9M0-27v-14" fill="none" stroke="${shade}" stroke-width="5"/><circle cx="-38" cy="-13" r="7" fill="${accent}"/><circle cx="38" cy="-13" r="7" fill="${accent}"/><circle cy="-44" r="5" fill="${glow}"/>`,head:'<path d="M-21-22l10-12h22l10 12-5 18h-32z"/>',eyes:'single'},
    eclipse:{back:`<circle cy="-17" r="30" fill="${shade}" stroke="${accent}" stroke-width="4"/><path d="M-30-17h-9M30-17h9M0-47v-3" stroke="${accent}"/>`,head:`<path d="M-18-25q18-18 36 0l-2 21h-32z"/><path d="M0-35q-17 15 0 31" fill="${shade}"/>`,eyes:'pair',float:true}
  };
  const v=variants[id],eyes=v.eyes==='single'?`<path d="M-12-18q12-13 24 0-12 13-24 0z" fill="${glow}"/><ellipse cy="-18" rx="3" ry="6" fill="${ink}" stroke="none"/>`:v.eyes==='tiny'?`<circle cx="-12" cy="-28" r="3" fill="${glow}" stroke="none"/><circle cx="12" cy="-28" r="3" fill="${glow}" stroke="none"/>`:`<ellipse cx="-8" cy="-17" rx="5" ry="6" fill="${glow}"/><ellipse cx="8" cy="-17" rx="5" ry="6" fill="${glow}"/>`;
  return frame(`<g fill="${skin}">${v.back||''}${v.float?`<path d="M-15 15l7 13 8-7 8 7 7-13" fill="${shade}"/>`:`<path d="M-13 13l-7 17h13L0 17l7 13h13l-7-17" fill="${shade}"/>`}<path d="M-17-1q-15 3-14 18l12-3M17-1q15 3 14 18l-12-3"/><path d="M-16-5q16-7 32 0l6 21q-22 16-44 0z"/><path d="M-18 2q18 9 36 0v9q-18 9-36 0z" fill="${accent}"/><path d="M-5 5h10v9H-5z" fill="${deep}" stroke="none"/>${v.head}${eyes}${v.mark||''}</g>`,size);
}

function squirrel(id,team,size){
  const friendly=team==='S',fur=friendly?'#bd885c':'#a87357',shade=friendly?'#98663f':'#80513f',accent=friendly?'#3dafa5':'#df785e',deep=friendly?'#267e7d':'#ad4c3e';
  const leaf=`<path d="M-15-31q-3-19 15-15 17-4 15 15z" fill="${accent}"/><path d="M0-43v12" fill="none" stroke="${deep}"/>`;
  const variants={
    scrapper:{hat:`<path d="M-20-29q20-17 40 0l-2 6h-36z" fill="${accent}"/><path d="M-13-31h26" stroke="${cream}" stroke-width="5"/><path d="M13-28l13 4-6 7" fill="${deep}"/>`,front:`<path d="M-28 6l-8 13 9 4 7-12zM24 6l10 8-6 10-9-9z" fill="${deep}"/><path d="M-31 14l5 3M26 15l3 3" stroke="${cream}"/><path d="M-8 16h16v10H-8z" fill="${shade}"/><path d="M-6 19h12" stroke="#e4b353"/>`},
    dart:{hat:`<path d="M-21-28q21-17 42 0l-7 2-14-4-14 4z" fill="${accent}"/><path d="M7-33l13-14 1 13" fill="${cream}"/>`,front:`<path d="M-27 4l-12 16M-32 6l-7-1M-37 15l-7-1" fill="none" stroke="${shade}" stroke-width="4"/><path d="M22 11l17-8-1 9-15 6z" fill="${deep}"/><path d="M31 7l12-7M37 1l5 1-1 5" fill="none" stroke="${cream}" stroke-width="2"/>`},
    waykeeper:{hat:`<path d="M-22-28q4-20 23-18 17 0 21 18l-11-3-10-9-11 9z" fill="${accent}"/><path d="M-11-31l11 4 11-4" fill="none" stroke="${deep}"/>`,front:`<path d="M-29-5v34" stroke="${shade}" stroke-width="4"/><path d="M-35 2h14l-7-9zM-35 3v13h14V3" fill="#e4b353"/><path d="M-28 7v5" stroke="${cream}"/><path d="M16 14l12 3-4 12-12-3z" fill="${accent}"/><path d="M18 19l4 1-1 4" fill="none" stroke="${cream}"/>`},
    pip:{hat:`<path d="M-18-31q15-16 34-3l6 5h-38z" fill="${accent}"/><path d="M10-37l9-9" stroke="${deep}"/>`,front:`<path d="M-27 9l-7 9M-34 10l7 8" stroke="${shade}"/>`},
    hazel:{hat:leaf,front:`<path d="M18 7l13 13M31 20l-1-22" fill="none" stroke="${shade}" stroke-width="4"/><path d="M30 1q-15-5-11-17 15 0 11 17z" fill="${accent}"/>`},
    bramble:{hat:`<path d="M-20-28l3-13 11 8 8-12 7 12 13-6 1 13" fill="${accent}"/>`,front:`<path d="M-27 5l-10-11M-33 0l-7 1M27 5L37-6M33 0l7 1" fill="none" stroke="${shade}" stroke-width="4"/>`},
    flint:{hat:`<path d="M-18-31q18-17 36 0v6h-36z" fill="${accent}"/><path d="M-10-36h20" stroke="${cream}" stroke-width="4"/>`,front:`<path d="M24-2v26" stroke="${shade}" stroke-width="5"/><path d="M19-4l8-11 8 11-8 7z" fill="#e4b353"/>`},
    tuck:{hat:`<path d="M-19-28q19-23 38 0l-4 9h-30z" fill="${accent}"/>`,front:`<path d="M-10 12h20l5 14h-30z" fill="${shade}"/><ellipse cy="18" rx="9" ry="8" fill="#c39455"/><path d="M-10 15q10-8 20 0" fill="${deep}"/>`},
    willow:{hat:`<path d="M-21-27q-1-21 19-18 19-3 22 18l-8 2q-4-15-14-12-10-3-10 12z" fill="${accent}"/><path d="M-24-29l-9 12M24-29l9 12" stroke="${accent}" stroke-width="5"/>`,front:`<path d="M-25 12l4-7M25 12l-4-7" fill="none"/>`},
    scout:{hat:`<path d="M-22-31l11-12 22 3 8 12-31 3z" fill="${accent}"/><path d="M4-40l17-9-5 13" fill="${cream}"/>`,front:`<path d="M25-2q16 14 0 29M24-2l3 29M23 12h16" fill="none" stroke="${shade}"/>`},
    burrow:{hat:`<path d="M-23-29q1-17 23-17t23 17v5h-46z" fill="${accent}"/><path d="M-28-24h56" fill="none" stroke="${deep}" stroke-width="5"/><rect x="-7" y="-40" width="14" height="11" rx="4" fill="#fff2ba"/>`,front:`<path d="M29-7v30" stroke="${shade}" stroke-width="4"/><path d="M21 16h16v7l-8 9-8-9z" fill="#d1d6c3"/>`},
    oak:{hat:`<path d="M-22-29l4-15 13 5 5-7 5 7 13-5 4 15-9 7h-26z" fill="${shade}"/>`,front:`<path d="M-37 3l17-4 9 11-7 19-18-7z" fill="${accent}"/><path d="M-29 6l4 13M-33 12l11 1" stroke="${cream}"/>`,large:true},
    nib:{hat:`<path d="M-19-30q19-13 38 0" fill="none" stroke="${accent}" stroke-width="7"/><path d="M-13-35l-5-9M13-35l5-9"/>`,front:`<path d="M18 16l18-17 4 5-18 17z" fill="${shade}"/><path d="M32-3l7-7 8 10-8 7z" fill="#d1d6c3"/>`},
    maple:{hat:`${leaf}<path d="M-22-26h44" stroke="${deep}" stroke-width="5"/>`,front:`<path d="M22 24V0" stroke="${shade}" stroke-width="4"/><path d="M22 4l-13-9 6-1-2-11 9 5 8-10 2 12 9-2-4 12z" fill="#d5a350"/>`},
    kingnut:{hat:`<path d="M-20-30l-3-15 14 8 9-13 9 13 14-8-3 15z" fill="#e4b353"/><circle cy="-37" r="3" fill="${accent}" stroke="none"/>`,front:`<path d="M-19-1l-9 27 13-5M19-1l9 27-13-5" fill="${accent}"/><path d="M26-6v31" stroke="#c8963c" stroke-width="4"/><path d="M19-5q-3-10 7-12 10 2 7 12z" fill="#e4b353"/>`,large:true}
  };
  const v=variants[id],bodyWidth=v.large?22:18;
  return frame(`<g fill="${fur}"><path d="M14 22q31 10 31-17 0-19-19-19-16 0-14 13 1 9 11 8 8 0 6-7-1-5-6-3" fill="${shade}"/><path d="M23 25q17 0 16-16" fill="none" stroke="${fur}" stroke-width="6"/><path d="M-12 17l-9 14h17l6-13M9 17l-1 14h18l-9-15" fill="${shade}"/><ellipse cy="9" rx="${bodyWidth}" ry="18"/><ellipse cy="10" rx="11" ry="14" fill="#ead3aa" stroke="none"/><path d="M-16 1l-12 10 8 8M16 1l12 10-8 8"/><path d="M-18-27l-4-17q12-2 17 12M18-27l4-17q-12-2-17 12"/><path d="M-15-31l-3-9M15-31l3-9" stroke="#e8bfa3" stroke-width="4"/><path d="M-21-23q1-14 21-14t21 14l-2 12q-3 13-19 13t-19-13z"/>${v.hat||''}<ellipse cx="-7" cy="-18" rx="3" ry="4" fill="${ink}" stroke="none"/><ellipse cx="7" cy="-18" rx="3" ry="4" fill="${ink}" stroke="none"/><ellipse cy="-7" rx="12" ry="8" fill="#ead3aa" stroke="none"/><path d="M-4-11h8L0-7z" fill="${ink}"/><path d="M-3-3v4h6v-4" fill="${cream}" stroke-width="1.5"/><path d="M-17-1q17 9 34 0l-3 8q-14 7-28 0z" fill="${accent}"/><path d="M9 5l9 11 5-9-7-6" fill="${deep}"/>${v.front||''}</g>`,size);
}

// Generals retain their faction silhouettes, with broad mantles and a gold command crest.
function general(id,team,size){
  const friendly=team==='S',accent=friendly?'#3dafa5':'#df785e',deep=friendly?'#267e7d':'#ad4c3e',gold='#e4b353';
  const crown=`<path d="M-16-34l-3-12 12 6 7-9 7 9 12-6-3 12z" fill="${gold}"/><path d="M-14-32h28" stroke="${deep}" stroke-width="4"/><circle cy="-39" r="2.5" fill="${cream}" stroke="none"/>`;
  if(id==='mechanarch')return frame(`<g fill="${accent}"><path d="M-25-20l-13 5 3 39 15-7M25-20l13 5-3 39-15-7" fill="${deep}"/><path d="M-35-9h9M35-9h-9" stroke="${gold}"/><path d="M-15 16l-5 15h15l5-15M6 16l1 15h15l-5-15" fill="${deep}"/><path d="M-24-4l-16 8 4 17 16-5M24-4l16 8-4 17-16-5"/><path d="M-25-2l7-8h36l7 8-4 25h-42z"/><path d="M-14 1l14 7 14-7v11L0 20l-14-8z" fill="${deep}"/><path d="M0 3l6 6-6 6-6-6z" fill="${gold}"/><path d="M-21-28l7-6h28l7 6-3 23h-36z"/>${crown}<path d="M-13-22h26v8h-26z" fill="${cream}"/><path d="M0-21v6" stroke="${gold}"/><path d="M-8-7H8" stroke="${deep}"/></g>`,size);
  if(id==='matriarch'){
    const skin=friendly?'#a69acb':'#c395b5',shade=friendly?'#786b9f':'#966583',glow='#e9f2bd';
    return frame(`<g fill="${skin}"><path d="M-16-11l-25-22 3 30 21 16M16-11l25-22-3 30-21 16" fill="${shade}"/><path d="M-37-25l15 22M37-25L22-3" stroke="${accent}"/><path d="M-12 13q-19 27-29 16M-5 17q-8 22-18 16M5 17q8 22 18 16M12 13q19 27 29 16" fill="none" stroke="${shade}" stroke-width="7"/><path d="M-20-1q-12 6-13 21l12-6M20-1q12 6 13 21l-12-6"/><path d="M-17-5q17-7 34 0l7 23q-24 13-48 0z"/><path d="M-20 2q20 11 40 0v10q-20 11-40 0z" fill="${accent}"/><path d="M0 5l6 6-6 7-6-7z" fill="${gold}"/><path d="M-21-19l-7-19 17 9q11-11 22 0l17-9-7 19-4 15h-34z"/>${crown}<path d="M-14-18q6-9 11 0-5 8-11 0M3-18q6-9 11 0-5 8-11 0" fill="${glow}"/><path d="M-6-7q6 4 12 0" fill="none" stroke="${shade}"/><circle cx="-36" cy="-7" r="4" fill="${glow}"/><circle cx="36" cy="-7" r="4" fill="${glow}"/></g>`,size);
  }
  const fur=friendly?'#bd885c':'#a87357',shade=friendly?'#98663f':'#80513f';
  return frame(`<g fill="${fur}"><path d="M13 22q31 10 31-17 0-21-19-21-17 0-15 13 1 9 12 8 8-1 6-7" fill="${shade}"/><path d="M22 25q17-2 16-16" fill="none" stroke="${fur}" stroke-width="6"/><path d="M-19-6l-12 31 13-6M19-6l12 31-13-6" fill="${deep}"/><path d="M-12 18l-9 13h17l5-13M9 18l-1 13h17l-8-15" fill="${shade}"/><ellipse cy="9" rx="21" ry="19"/><ellipse cy="10" rx="12" ry="14" fill="#ead3aa" stroke="none"/><path d="M-17 0l-12 10 9 8M17 0l12 10-8 8"/><path d="M-19-25l-5-17q12-2 18 12M19-25l5-17q-12-2-18 12"/><path d="M-21-22q1-15 21-15t21 15l-2 12q-3 13-19 13t-19-13z"/>${crown}<ellipse cx="-7" cy="-18" rx="3" ry="4" fill="${ink}" stroke="none"/><ellipse cx="7" cy="-18" rx="3" ry="4" fill="${ink}" stroke="none"/><ellipse cy="-7" rx="12" ry="8" fill="#ead3aa" stroke="none"/><path d="M-4-11h8L0-7z" fill="${ink}"/><path d="M-3-3v4h6v-4" fill="${cream}" stroke-width="1.5"/><path d="M-19-1q19 10 38 0l-3 9q-16 8-32 0z" fill="${accent}"/><path d="M0 5l5 5-5 6-5-6z" fill="${gold}"/><path d="M-34-13v42" stroke="${shade}" stroke-width="4"/><path d="M-32-12h15l-3 10 3 9h-15z" fill="${accent}"/><path d="M-27-8l4 5-4 5-4-5z" fill="${gold}"/></g>`,size);
}

// New crew keep the existing palette, with equipment readable at board scale.
function specialistMech(id,team,size){
  const accent=team==='S'?'#3dafa5':'#df785e',deep=team==='S'?'#267e7d':'#ad4c3e',metal='#c6cfbc',gold='#e4b353';
  const feet=`<path d="M-15 17l-6 14h15l6-14M6 17l1 14h15l-6-14" fill="${deep}"/>`;
  const eye=`<path d="M-11-23h22v7h-22z" fill="${cream}"/>`;
  if(id==='ram')return frame(`<g fill="${accent}">${feet}<path d="M-28-4l-10 6 3 23 16-3M28-4l10 6-3 23-16-3" fill="${deep}"/><path d="M-25-2h50l-3 25h-44z"/><path d="M-36 6h18v16h-18zM18 6h18v16H18z" fill="${metal}"/><path d="M-32 9v10M-25 9v10M25 9v10M32 9v10" stroke="${deep}"/><path d="M-24-25l9-12h30l9 12-4 21h-40z"/><path d="M-23-25l-11-9-5 7 16 16M23-25l11-9 5 7-16 16" fill="${metal}"/>${eye}<path d="M-8 5h16l-4 10h-8z" fill="${gold}"/></g>`,size);
  if(id==='sentinel')return frame(`<g fill="${accent}">${feet}<path d="M-20-3l-12 8 5 18 14-8"/><path d="M-25 0l-12 5 2 20 12 3 8-13z" fill="${deep}"/><path d="M-30 7v11" stroke="${cream}" stroke-width="4"/><rect x="-18" y="-3" width="36" height="27" rx="7"/><rect x="-20" y="-32" width="40" height="28" rx="5"/>${eye}<path d="M0-33v-10"/><circle cy="-45" r="3" fill="${gold}"/><path d="M12 3h17v13H12z" fill="${deep}"/><path d="M22 4h20v9H22z" fill="${metal}"/><path d="M41 3v11" stroke="${deep}"/><path d="M-7 5h14v9H-7z" fill="${cream}"/></g>`,size);
  return frame(`<g fill="${accent}">${feet}<path d="M-20-2l-12 7 5 16 13-7M20-2l12 7-5 16-13-7"/><rect x="-19" y="-3" width="38" height="26" rx="7"/><path d="M-14 3h28v12h-28z" fill="${cream}"/><path d="M-10 11l6-5 6 5 7-5" fill="none" stroke="${deep}" stroke-width="2"/><path d="M-19-25q0-13 19-13t19 13v21h-38z"/><path d="M-24-25h48v6h-48z" fill="${gold}"/><path d="M0-37v12" stroke="${deep}" stroke-width="5"/><path d="M-11-14h22" stroke="${cream}" stroke-width="5"/><path d="M-28 3l-4-14M-37-11l9-3 4 6-6 3" fill="${metal}"/><path d="M24 4l9 3-5 18-9-3z" fill="${deep}"/><path d="M26 9l-3 9" stroke="${cream}" stroke-width="2"/></g>`,size);
}

// Structures share a grounded footprint; faction silhouettes remain visibly different.
export function buildingArt(id,team='S',size=64){
  const friendly=team==='S',accent=friendly?'#3dafa5':'#df785e',deep=friendly?'#267e7d':'#ad4c3e',metal='#c6cfbc',gold='#e4b353',skin=friendly?'#a69acb':'#c395b5',shade=friendly?'#786b9f':'#966583',glow='#e9f2bd',wood='#98663f',fur='#bd885c';
  const plinth=`<path d="M-32 18l10-7h44l10 7v12h-64z" fill="${deep}"/><path d="M-25 22h50" stroke="${metal}" stroke-width="3"/>`;
  const rootBase=`<path d="M-13 17q-4 15-22 13M-4 19q-2 15-15 15M5 19q3 15 16 15M13 17q4 15 22 13" fill="none" stroke="${shade}" stroke-width="6"/>`;
  const shapes={
    relay_pylon:`${plinth}<path d="M-12-22h24l6 38h-36z" fill="${accent}"/><path d="M-8-22v-13h16v13" fill="${metal}"/><path d="M-23-18h46v10h-46z" fill="${deep}"/><circle cy="-30" r="8" fill="${gold}"/><path d="M-8-2h16v11H-8z" fill="${cream}"/><path d="M-29-33q-9 11 0 22M29-33q9 11 0 22" fill="none" stroke="${accent}" stroke-width="4"/>`,
    charge_generator:`${plinth}<rect x="-25" y="-22" width="50" height="40" rx="6" fill="${accent}"/><path d="M-17-22v-13h34v13" fill="${deep}"/><path d="M-13-34h26" stroke="${metal}" stroke-width="5"/><path d="M-25-13h-9v23h9M25-13h9v23h-9" fill="${metal}"/><circle cy="-2" r="14" fill="${deep}"/><path d="M3-13L-7 0h7l-3 11L9-4H2z" fill="${gold}" stroke="none"/><path d="M-19 16h38" stroke="${cream}" stroke-width="3"/>`,
    arc_turret:`${plinth}<path d="M-13 1h26l6 15h-38z" fill="${metal}"/><rect x="-24" y="-23" width="48" height="25" rx="7" fill="${accent}"/><path d="M-14-23v-9h28v9" fill="${deep}"/><path d="M-20-16h40v10h-40z" fill="${deep}"/><path d="M-13-17v12M0-17v12M13-17v12" stroke="${gold}" stroke-width="4"/><path d="M-28-20l-8-9M28-20l8-9" stroke="${metal}" stroke-width="5"/><circle cx="-37" cy="-31" r="4" fill="${gold}"/><circle cx="37" cy="-31" r="4" fill="${gold}"/>`,
    phase_gate:`${plinth}<path d="M-27 16V-19q0-24 27-24t27 24v35H15V-19q0-12-15-12t-15 12v35z" fill="${accent}"/><path d="M-12 12v-29q12-17 24 0v29z" fill="${deep}" opacity=".45" stroke="none"/><path d="M-7-14l7-7 7 7M-7 0l7-7 7 7" fill="none" stroke="${cream}" stroke-width="3"/><path d="M-27-12h12M15-12h12" stroke="${gold}" stroke-width="5"/><circle cy="-37" r="4" fill="${gold}"/>`,
    siege_cannon:`${plinth}<path d="M-25 11l-10 7M25 11l10 7" stroke="${metal}" stroke-width="7"/><path d="M-18-5h36l7 19h-50z" fill="${accent}"/><circle cy="-5" r="14" fill="${deep}"/><path d="M-10-7l9-33 18 5-9 33z" fill="${metal}"/><path d="M-3-42l22 6-3 10-22-6z" fill="${deep}"/><path d="M-1-37l12 3" stroke="${gold}" stroke-width="3"/><path d="M-19 10h38" stroke="${cream}" stroke-width="3"/><circle cx="-22" cy="17" r="7" fill="${deep}"/><circle cx="22" cy="17" r="7" fill="${deep}"/>`,
    spore_organ:`${rootBase}<path d="M-17 20q-8-23 1-41 6-13 16-13t16 13q9 18 1 41z" fill="${skin}"/><path d="M-13-7q-22-4-23-20 17-7 23 7M13-7q22-4 23-20-17-7-23 7" fill="${shade}"/><path d="M-9-29l-4-13M9-29l4-13" fill="none" stroke="${accent}" stroke-width="5"/><ellipse cy="-11" rx="12" ry="17" fill="${accent}"/><circle cy="-15" r="6" fill="${glow}"/><circle cx="-27" cy="-25" r="4" fill="${glow}"/><circle cx="27" cy="-25" r="4" fill="${glow}"/><path d="M-9 10q9 6 18 0" fill="none" stroke="${shade}" stroke-width="4"/>`,
    mycel_root:`${rootBase}<path d="M-11 22l2-33h18l2 33z" fill="${skin}"/><path d="M-34-9q1-28 34-29 33 1 34 29-34 15-68 0z" fill="${shade}"/><path d="M-32-9q32 10 64 0" fill="none" stroke="${accent}" stroke-width="5"/><circle cx="-14" cy="-22" r="5" fill="${glow}"/><circle cx="9" cy="-27" r="6" fill="${glow}"/><path d="M-15 18q-15-13-23-1l2 11h16M15 18q15-13 23-1l-2 11H20" fill="${skin}"/><path d="M-5 6h10M0 1v10" stroke="${accent}" stroke-width="4"/>`,
    living_husk:`${rootBase}<path d="M-28 23l-6-20 7-28 14-15 13 8 13-8 14 15 7 28-6 20z" fill="${shade}"/><path d="M-27-25L-8-9l-7 32M27-25L8-9l7 32" fill="none" stroke="${skin}" stroke-width="6"/><path d="M-8-9l8-16 8 16-8 23z" fill="${accent}"/><path d="M0-15v16" stroke="${glow}" stroke-width="4"/><path d="M-28 6l-9-3M28 6l9-3" stroke="${shade}" stroke-width="5"/>`,
    tunnel_entrance:`<path d="M-34 26q2-35 34-35t34 35z" fill="${fur}"/><path d="M-23 26V12q0-14 23-14t23 14v14z" fill="${wood}"/><path d="M-13 26V12q0-6 13-6t13 6v14z" fill="${ink}"/><path d="M-25 6l6 7M25 6l-6 7M-27 20h9M27 20h-9" stroke="${cream}" stroke-width="3"/><path d="M-30-3v-26M-38-29h27l7 6-7 6h-27z" fill="${accent}"/><path d="M-31-23h15m-4-3 4 3-4 3" fill="none" stroke="${cream}" stroke-width="2"/><path d="M20-7q-7-12 5-15 8 9-5 15" fill="${accent}"/>`,
    acorn_cache:`<path d="M-25 6h50l-4 24h-42z" fill="${wood}"/><path d="M-28 4h56v9h-56z" fill="${fur}"/><path d="M-15 14v13M15 14v13" stroke="${fur}" stroke-width="4"/><path d="M-4 15h8v9h-8z" fill="${accent}"/><path d="M-10-6q-2 15-12 15t-12-15zM14-12q-2 16-12 16T-10-12zM33-5q-2 15-12 15T9-5z" fill="${gold}"/><path d="M-35-7q13-12 26 0zM-11-13q13-12 26 0zM8-6q13-12 26 0z" fill="${wood}"/><path d="M2-20v-7" stroke="${wood}"/><path d="M-27 5l-9-19M-36-15q3-12 16-10-1 13-16 10z" fill="${accent}"/>`,
    decoy_drey:`<path d="M-24 24l3-34 21-18 21 18 3 34z" fill="${fur}"/><path d="M-31-6L0-36 31-6l-6 5L0-24-25-1z" fill="${wood}"/><path d="M-13 24V8q13-15 26 0v16" fill="${deep}"/><path d="M-8-1l-4-11 11 5 11-5-2 11" fill="${accent}"/><circle cx="-5" cy="6" r="2.5" fill="${cream}" stroke="none"/><circle cx="5" cy="6" r="2.5" fill="${cream}" stroke="none"/><path d="M-5 14h10" stroke="${gold}" stroke-width="3"/><path d="M-26 24h52M-20 27l-7 6M20 27l7 6" stroke="${wood}" stroke-width="4"/><path d="M25 1q15-6 14 6-1 11-14 9" fill="${wood}"/>`
  };
  return frame(shapes[id]||shapes.relay_pylon,size);
}

// The Rimebound: freezer-born garden creatures, with faceted ice and knitted team scarves.
const frostIds=new Set(['flurry','sleet','rimeguard','icicle','snowcap','drift','hail','permafrost','glaze','whiteout','hoarfang','meltwick','wintermere']);
function frost(id,team,size){
  const accent=team==='S'?'#3dafa5':'#df785e',deep=team==='S'?'#267e7d':'#ad4c3e';
  const ice='#d9f5fc',snow='#f4fcff',blue='#83bedc',shade='#4d7fa5',navy='#284963',gold='#f2c66e';
  const eyes=(y,spread=8)=>`<ellipse cx="${-spread}" cy="${y}" rx="3" ry="4" fill="${navy}" stroke="none"/><ellipse cx="${spread}" cy="${y}" rx="3" ry="4" fill="${navy}" stroke="none"/><circle cx="${-spread+1}" cy="${y-1}" r=".9" fill="${snow}" stroke="none"/><circle cx="${spread+1}" cy="${y-1}" r=".9" fill="${snow}" stroke="none"/>`;
  const scarf=(y,width=17)=>`<path d="M${-width} ${y}q${width} 8 ${width*2} 0l-2 8q-${width-2} 7-${(width-2)*2} 0z" fill="${accent}"/><path d="M8 ${y+8}l14 12 3-10-9-7" fill="${deep}"/><path d="M12 ${y+11}l6 5" stroke="${snow}" stroke-width="2"/>`;
  const crystal=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-9 6-3 4 6-3 9-7 1z" fill="${ice}"/><path d="M0-9v13l-3 5M0 4l4 2M0-1l6-2" fill="none" stroke="${blue}" stroke-width="1.6"/><path d="M-3-3l-1 3" stroke="${snow}" stroke-width="2"/></g>`;
  const snowmark=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${snow}" stroke-width="2"><path d="M0-6V6M-5-3 5 3M-5 3 5-3"/></g>`;
  const variants={
    flurry:`<path d="M13 14q22-6 23 8-13 12-27 2" fill="${blue}"/><path d="M-19 18l-11 12h21L0 17M9 18l2 12h18L19 15" fill="${ice}"/><ellipse cy="10" rx="20" ry="19" fill="${snow}"/><path d="M-17-22q-17-24-10-27 13-2 21 25M8-24q-1-24 7-25 10 7 5 29" fill="${ice}"/><path d="M-22-39l8 14M15-39v14" stroke="${blue}" stroke-width="4"/><path d="M-22-18q2-16 22-16t22 16l-5 16-17 7-17-7z" fill="${snow}"/>${eyes(-17)}<path d="M-3-10h6L0-6z" fill="${navy}"/><path d="M-5-3q5 4 10 0" fill="none" stroke-width="2"/>${scarf(-1,17)}<path d="M-29 9l10-5M25 8l7 4" stroke="${blue}" stroke-width="5"/>${crystal(-32,5,.65)}`,
    sleet:`<path d="M-18-9q-17 4-22 31l21-6M18-9q17 4 22 31l-21-6" fill="${blue}"/><path d="M-34 10l9 3M34 10l-9 3" stroke="${snow}"/><path d="M-14 25l-3 7h11M14 25l3 7H6" fill="none" stroke="${gold}" stroke-width="4"/><path d="M-21-16l2-25 15 11L9-41l13 21-3 35q-19 23-38 0z" fill="${ice}"/><path d="M-21-18q8-16 21-3 14-13 22 3v12Q10 5 0-5-10 5-21-6z" fill="${snow}"/>${eyes(-15,10)}<path d="M-4-9h8L0-1z" fill="${gold}"/>${scarf(5,17)}<path d="M-8 23l8 4 8-4" fill="none" stroke="${blue}"/>${crystal(0,-33,.65)}`,
    rimeguard:`<path d="M-25 16l-9 14h17l6-14M18 16l4 14h15l-9-17" fill="${blue}"/><path d="M-25 10q-15-2-16 8l11 6" fill="${ice}"/><path d="M-31 8q0-35 30-37 31 2 34 37l-10 14h-44z" fill="${shade}"/><path d="M-31 8l16-3 8-19 15-6L24-8l9 16M-15 5l13 17M-7-14l15 9 16-3M8-5l15 27" fill="none" stroke="${ice}" stroke-width="4"/><path d="M-16-5l6-5 18 2 11 14-3 12H-8L-18 7z" fill="${snow}"/>${eyes(4,7)}<path d="M-5 11h10" stroke="${navy}" stroke-width="2"/>${scarf(15,14)}${crystal(-17,-28,.7)}${crystal(1,-31,.9)}`,
    icicle:`<path d="M-10 13l-14 18h13L1 17M10 13l14 18H11L-1 17" fill="${shade}"/><path d="M-14-1l-19-14-9 25 15-7M14-1l19-14 9 25-15-7" fill="${blue}"/><path d="M-34-13l-8 23 15-7M34-13l8 23-15-7" fill="${ice}"/><path d="M-10-10l10-6 10 6 5 23L0 25l-15-12z" fill="${ice}"/><path d="M-21-24 0-39l21 15L0-7z" fill="${snow}"/><path d="M-7-34l-8-12M7-34l8-12" stroke="${shade}"/><path d="M-12-24l7 3M12-24l-7 3" stroke="${navy}" stroke-width="3.5"/>${scarf(-5,12)}${snowmark(0,14,.8)}`,
    snowcap:`<path d="M-11 17l-10 13h16l5-9 5 9h16L11 17" fill="${blue}"/><path d="M-15-16l-5 34q20 17 40 0l-5-34z" fill="${ice}"/><path d="M-20 7l-12 8-3-8M20 7l12 8 3-8" fill="none" stroke="${blue}" stroke-width="5"/><path d="M-35-16q1-16 17-23L0-46l18 7q16 7 17 23l-10 7H-25z" fill="${shade}"/><path d="M-35-16l12-4 11 5 12-5 12 5 11-5 12 4" fill="none" stroke="${snow}" stroke-width="5"/><path d="M-16-33l7-4 5 6-7 5zM10-34l9 4-4 8-8-4z" fill="${snow}" stroke="none"/>${eyes(-5,7)}<path d="M-3 2q3 3 6 0" fill="none" stroke-width="2"/>${scarf(7,15)}${crystal(-32,-1,.7)}`,
    drift:`<path d="M13 17q25 8 30-12 3-14-5-26-3 17-16 13L9 6" fill="${blue}"/><path d="M29-7q7 0 9-14 7 12 5 20l-14-6" fill="${snow}"/><path d="M-12 16l-11 15h16l6-13M9 17l2 14h15L18 15" fill="${blue}"/><path d="M-17-1q17-9 34 0l6 18-23 9-23-9z" fill="${ice}"/><path d="M-20-20l-7-24 20 10L8-35l19-9-7 24-3 16L0 5-17-4z" fill="${snow}"/><path d="M-22-37l5 12M22-37l-5 12" stroke="${blue}" stroke-width="4"/>${eyes(-18)}<path d="M-8-8 0-3 8-8" fill="${ice}"/><path d="M-3-8h6L0-4z" fill="${navy}"/>${scarf(1,16)}<path d="M-19 5l-11 11M18 7l11 9" stroke="${blue}" stroke-width="5"/>`,
    hail:`<path d="M-18-6l-15-9M-22 5l-17 1M-19 18l-15 11M18-6l15-9M22 5l17 1M19 18l15 11" stroke="${shade}" stroke-width="5"/><path d="M-23 1q-1-23 23-23T23 1l-2 20L0 32l-21-11z" fill="${blue}"/><path d="M0-20v50M-22 1l22 7 22-7M-20 20L0 8l20 12" fill="none" stroke="${shade}"/><path d="M-19-24l9-13h20l9 13-5 15h-28z" fill="${ice}"/><path d="M-12-34l-7-10M12-34l7-10" stroke="${shade}"/>${eyes(-24)}${scarf(-11,16)}${crystal(-12,8,.65)}${crystal(12,8,.65)}${snowmark(0,21,.6)}`,
    permafrost:`<path d="M-21 16l-5 16h18l6-16M8 16l1 16h19l-6-16" fill="${shade}"/><path d="M-23-11l-15 9 1 23 17-6M23-11l15 9-1 23-17-6" fill="${blue}"/><path d="M-38-1l12 2M38-1L26 1M-33 12l9-2M33 12l-9-2" stroke="${ice}"/><path d="M-24-11 0-22l24 11 4 27-14 9h-28l-14-9z" fill="${ice}"/><path d="M-23-11l12 16 11-6 11 6 12-16M0-1v25" fill="none" stroke="${blue}"/><path d="M-22-27l9-15h26l9 15-7 17h-30z" fill="${snow}"/><path d="M-12-27l7 2M12-27l-7 2" stroke="${navy}" stroke-width="4"/><path d="M-6-17h12" stroke="${shade}" stroke-width="3"/>${scarf(-10,22)}${crystal(-32,-15,.8)}${crystal(30,-14,.7)}`,
    glaze:`<path d="M-34 25q10-12 29-8l16-2 12-10 11 5v16l-10 6h-48z" fill="${ice}"/><circle cx="-8" cy="1" r="26" fill="${blue}"/><path d="M-23 8q-13-27 13-28 24 0 20 22-4 18-22 11-10-4-5-13 5-8 12-1" fill="none" stroke="${snow}" stroke-width="4"/><path d="M14 15l2-24 10-6 11 6-1 28-12 7z" fill="${snow}"/><path d="M20-9l-3-16M31-9l5-16" stroke="${blue}" stroke-width="4"/><circle cx="17" cy="-27" r="3" fill="${gold}"/><circle cx="36" cy="-27" r="3" fill="${gold}"/>${eyes(2,6).replace('<ellipse cx="-6"','<ellipse cx="18"').replace('<ellipse cx="6"','<ellipse cx="30"').replace('<circle cx="-5"','<circle cx="19"').replace('<circle cx="7"','<circle cx="31"')}<path d="M22 10q4 3 8 0" fill="none" stroke-width="2"/><path d="M14 16q10 6 22 0v6q-10 7-22 0z" fill="${accent}"/>${crystal(-18,-25,.8)}`,
    whiteout:`<path d="M-8-9q-24-33-34-25-6 19 7 36l-6 18q19 4 35-15M8-9q24-33 34-25 6 19-7 36l6 18Q22 24 6 5" fill="${blue}"/><path d="M-36-26l21 17-20 11M36-26L15-9 35 2M-32 13l18-11M32 13L14 2" fill="none" stroke="${ice}" stroke-width="4"/><path d="M-9-12l-4 35 13 10 13-10-4-35z" fill="${ice}"/><path d="M-13-24q0-13 13-13t13 13v10l-13 9-13-9z" fill="${snow}"/><path d="M-6-35l-9-11M6-35l9-11" stroke="${shade}"/><circle cx="-17" cy="-47" r="2.5" fill="${gold}"/><circle cx="17" cy="-47" r="2.5" fill="${gold}"/>${eyes(-22,6)}${scarf(-9,11)}${snowmark(0,16,.75)}`,
    hoarfang:`<path d="M17 12l22 9-13 11-11-8" fill="${blue}"/><path d="M-17 14l-8 17h17L0 17M10 16l4 15h15l-8-20" fill="${shade}"/><path d="M-18-4l-11 10 9 17L0 28l20-5 9-17-11-10z" fill="${ice}"/><path d="M-23-22l-6-22 21 10 8-7 8 7 21-10-6 22-3 16L0 6-20-6z" fill="${blue}"/><path d="M-20-20l12 3 8-7 8 7 12-3-5 16L0 6-15-4z" fill="${snow}"/><path d="M-14-22l8 3M14-22l-8 3" stroke="${navy}" stroke-width="3"/><path d="M-5-10h10L0-4z" fill="${navy}"/><path d="M-10-2l4 5 6-2 6 2 4-5" fill="none" stroke-width="2"/>${scarf(5,20)}${crystal(-25,-14,.55)}${crystal(25,-14,.55)}`,
    meltwick:`<path d="M-12 18l-11 12 14-1 9 5 9-5 14 1-11-12" fill="${blue}"/><path d="M-16-18q-9 17-7 33l10 11h26l10-11q2-16-7-33z" fill="${ice}"/><path d="M-17-20q-2-18 17-20t17 20l-5 7h-24z" fill="${snow}"/><path d="M-6-37l6-10 6 10" fill="${gold}"/>${eyes(-24,6)}${scarf(-12,15)}<path d="M-23 0l-10 9M23 0l10 9" fill="none" stroke="${blue}" stroke-width="5"/><path d="M-12 3h24v18h-24z" fill="${navy}"/><path d="M-9 3q9-15 18 0" fill="none" stroke="${gold}" stroke-width="3"/><path d="M0 17q-10-3-4-10l3 4 3-7q10 9-2 13" fill="${gold}" stroke-width="1.6"/><path d="M-12 22h24" stroke="${gold}" stroke-width="3"/>`,
    wintermere:`<path d="M-21-15l-18 7 5 35 17-5M21-15l15 7-3 35-17-5" fill="${shade}"/><path d="M-32-2l6 22M30-2l-5 22" stroke="${ice}" stroke-width="3"/><path d="M-18-9l-9 30 11 12 10-6 6 8 6-8 10 6 11-12-9-30z" fill="${ice}"/><path d="M-19-8l19 14 19-14-7 24-12 12-12-12z" fill="${blue}"/><path d="M0 6v17" stroke="${snow}" stroke-width="4"/><path d="M-20-23q-2-16 20-16t20 16l-5 15L0 1-15-8z" fill="${snow}"/>${eyes(-22)}<path d="M-7-13q7 4 14 0" fill="none" stroke-width="2"/><path d="M-20-35l-4-13 14 8L0-50l10 10 14-8-4 13z" fill="${blue}"/><path d="M-18-34h36" stroke="${gold}" stroke-width="4"/>${crystal(0,-40,.5)}${scarf(-8,18)}<path d="M-34-8v35" stroke="${navy}" stroke-width="4"/>${crystal(-34,-16,1.1)}<path d="M-42-16h16" stroke="${gold}" stroke-width="2"/>${snowmark(0,17,.7)}`
  };
  return frame(`<g fill="${ice}">${variants[id]}</g>`,size);
}

// Preserve the original public rendering API for board pieces, crew lists and cards.
// Each sheet contains four rows of four figurines. Clip at the cell boundary,
// even in nested SVG contexts whose parents allow shadows to overflow.
const figures = new Map();
const sheets = ['circuit','bloom','bramble','frost'];
[
 [
  "patch",
  "coil",
  "loom",
  "spark",
  "fuse",
  "glint",
  "zip",
  "hook",
  "rook",
  "volt",
  "relay",
  "bastion",
  "ram",
  "sentinel",
  "architect",
  "mechanarch"
 ],
 [
  "vesper",
  "mycel",
  "leech",
  "oracle",
  "wisp",
  "brood",
  "thorn",
  "maw",
  "prism",
  "molt",
  "nexus",
  "eclipse",
  "stalker",
  "carapace",
  "grafter",
  "matriarch"
 ],
 [
  "pip",
  "hazel",
  "bramble",
  "flint",
  "tuck",
  "willow",
  "scout",
  "burrow",
  "oak",
  "nib",
  "maple",
  "kingnut",
  "scrapper",
  "dart",
  "waykeeper",
  "kingbriar"
 ],
 [
  "flurry",
  "sleet",
  "rimeguard",
  "icicle",
  "snowcap",
  "drift",
  "hail",
  "permafrost",
  "glaze",
  "whiteout",
  "hoarfang",
  "meltwick",
  "mintCrystal",
  "coralCrystal",
  "energyBolt",
  "wintermere"
 ]
].forEach((ids,group)=>ids.forEach((id,i)=>figures.set(id,[sheets[group],i])));
// Read-only atlas coordinates for the arena collection preview. Same painted figurines as every crew screen.
export function crewPortraitArt(id){const found=figures.get(id);if(!found)return null;const [sheet,i]=found;return {src:'lagoon/'+sheet+'.webp',x:i%4*100,y:Math.floor(i/4)*100};}
export function robot(id,team='S',size=64){
  if(figures.has(id)){
    const [sheet,i]=figures.get(id);
    return `<svg class="figurine" style="overflow:hidden" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><svg width="100" height="100" viewBox="${i%4*100} ${Math.floor(i/4)*100} 100 100" style="overflow:hidden!important"><image width="400" height="400" href="lagoon/${sheet}.webp"/></svg></svg>`;
  }
  if(frostIds.has(id))return frost(id,team,size);
  if(id==='mechanarch'||id==='matriarch'||id==='kingbriar')return general(id,team,size);
  if(id==='ram'||id==='sentinel'||id==='architect')return specialistMech(id,team,size);
  if(alienIds.has(id))return alien(id,team,size);
  if(squirrelIds.has(id))return squirrel(id,team,size);
  return mech(id,team,size);
}

// ---- RELAY sticker icon set: ink outline, flat fill, one highlight. 24×24.
const K='#102225',kw='stroke="#102225" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"';
export const inkIcons={
 energy:`<path d="M14.2 1.8 4.6 13.6h6.1l-1.6 8.6 9.9-12.6h-6.3z" fill="#f4c443" ${kw}/><path d="M12.6 4.8 7.9 11" stroke="#fff6c9" stroke-width="1.6" stroke-linecap="round"/>`,
 heart:`<path d="M12 21.2S2.6 15.4 2.6 8.9a4.9 4.9 0 0 1 9.4-1.9 4.9 4.9 0 0 1 9.4 1.9c0 6.5-9.4 12.3-9.4 12.3z" fill="#ef7a63" ${kw}/><path d="M6.4 7.2a2.2 2.2 0 0 1 2.4-1.4" stroke="#ffd6cb" stroke-width="1.7" stroke-linecap="round" fill="none"/>`,
 shield:`<path d="M12 2.2 20 5v6.4c0 5.4-8 10.4-8 10.4S4 16.8 4 11.4V5z" fill="#4a8fc9" ${kw}/><path d="M12 5.2v13.4" stroke="#8cc7f5" stroke-width="1.8" stroke-linecap="round"/>`,
 jab:`<path d="m12 1.6 2.4 5.6 6-1.4-3.6 4.9 4.9 3.3-6 .7.3 6.1-4-4.6-4 4.6.3-6.1-6-.7 4.9-3.3-3.6-4.9 6 1.4z" fill="#ff8f4a" ${kw}/><circle cx="12" cy="11.4" r="2.6" fill="#ffd9a8"/>`,
 move:`<path d="M5 13.6c-.5-2.6.3-6.6 2.8-6.9s3.2 3.4 2.8 6.1z" fill="#3dafa5" ${kw}/><path d="M5.6 15.8h4.6l-.3 2.3a2.1 2.1 0 0 1-4.1 0z" fill="#3dafa5" ${kw}/><path d="M13.4 9.6c-.4-2.6.4-6.6 2.9-6.9s3.2 3.4 2.7 6.1z" fill="#3dafa5" ${kw}/><path d="M14 11.8h4.6l-.3 2.3a2.1 2.1 0 0 1-4.1 0z" fill="#3dafa5" ${kw}/>`,
 range:`<circle cx="12" cy="12" r="8.6" fill="#b79be0" ${kw}/><circle cx="12" cy="12" r="4.6" fill="#fff" ${kw}/><circle cx="12" cy="12" r="1.6" fill="${K}"/>`,
 spore:`<path d="M12 2.6c3 0 4 2 6.1 2.6s3.4 3.5 2.6 6.2.6 4.6-1.5 6.6-4.3 1.3-6.6 2.5-5.4-.3-6.5-2.6S2.4 14 3.4 11.4s.6-4.9 3-6.5 2.6-2.3 5.6-2.3z" fill="#8861a1" ${kw}/><circle cx="9" cy="9" r="2.1" fill="#d8c3ec"/><circle cx="15.4" cy="13" r="1.6" fill="#d8c3ec"/><circle cx="10" cy="15.6" r="1.2" fill="#d8c3ec"/>`,
 acorn:`<path d="M5.4 12h13.2c0 5.4-3 8.6-6.6 9.8C8.4 20.6 5.4 17.4 5.4 12z" fill="#d79a4f" ${kw}/><path d="M3.8 11.6C4 7.4 7.6 5.4 12 5.4s8 2 8.2 6.2z" fill="#7a4f22" ${kw}/><path d="M12 5.4V2.4" ${kw}/><path d="M8.2 14.6c.4 2 1.4 3.4 2.8 4.2" stroke="#ffd9a8" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
 charge:`<circle cx="12" cy="12" r="9.6" fill="#24453d" ${kw}/><path d="m13.4 4.2-6 8.4h4.2l-1.2 7.2 6.4-8.8h-4.4z" fill="#f4c443" ${kw}/>`,
 crown:`<path d="m2.6 18.6 1.6-11 4.9 4.3L12 4.2l2.9 7.7 4.9-4.3 1.6 11z" fill="#f4c443" ${kw}/><path d="M5 18.6h14" stroke="#fff3c4" stroke-width="1.6"/>`,
 build:`<path d="m13 7.6 7.2 7.2-2.8 2.8-7.2-7.2z" fill="#c98b4c" ${kw}/><path d="M3.4 9.2 9 3.6c1.8-1.2 4-1.4 6 .2L12 6.8l2.8 2.8-2.6 2.6-2.8-2.8-3.4 3.4z" fill="#8fa3a0" ${kw}/>`,
 card:`<rect x="5" y="2.8" width="14" height="18.4" rx="3" fill="#fbf4e4" ${kw}/><path d="m12 7.4 1.3 2.8 3 .4-2.2 2.1.6 3L12 14.2l-2.7 1.5.6-3-2.2-2.1 3-.4z" fill="#f4c443" ${kw}/>`,
 info:`<circle cx="12" cy="12" r="9.6" fill="#fbf4e4" ${kw}/><path d="M12 10.8v6" stroke="${K}" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="7.2" r="1.6" fill="${K}"/>`,
 root:`<path d="M12 2.8v10.4M12 13.2c-1 3.4-3.8 5.4-7 6M12 13.2c1 3.4 3.8 5.4 7 6M12 15.6v5.8" stroke="#7d5634" stroke-width="3.4" stroke-linecap="round" fill="none"/><path d="M12 2.8v10.4M12 13.2c-1 3.4-3.8 5.4-7 6M12 13.2c1 3.4 3.8 5.4 7 6M12 15.6v5.8" stroke="#c99a68" stroke-width="1.4" stroke-linecap="round" fill="none"/>`,
 power:`<path d="M5.6 10.6c0-2 1.4-3.4 3.2-3.4h6.4c2 0 3.4 1.4 3.4 3.4v4.6a5.6 5.6 0 0 1-5.6 5.6h-1.8a5.6 5.6 0 0 1-5.6-5.6z" fill="#f4c443" ${kw}/><path d="M9 7.2V4.6M12 7.2V3.6M15 7.2V4.6M8.4 12.4h7.2" ${kw} fill="none"/>`,
 mark:`<circle cx="12" cy="12" r="6.6" fill="#f1d4ef" ${kw}/><path d="M12 1.8v5M12 17.2v5M1.8 12h5M17.2 12h5" stroke="#a24f9b" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="12" r="2" fill="#a24f9b"/>`,
 push:`<path d="M3 12h13.6M12.2 6.6 17.6 12l-5.4 5.4" stroke="${K}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M3 12h13.6M12.2 6.6 17.6 12l-5.4 5.4" stroke="#8fd3f0" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="20.6" cy="12" r="1.8" fill="${K}"/>`,
 heal:`<path d="M12 21.2S2.6 15.4 2.6 8.9a4.9 4.9 0 0 1 9.4-1.9 4.9 4.9 0 0 1 9.4 1.9c0 6.5-9.4 12.3-9.4 12.3z" fill="#7fd6b3" ${kw}/><path d="M12 8.6v6.8M8.6 12h6.8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`,
 draw:`<rect x="3.2" y="5" width="11" height="15" rx="2.4" fill="#e7d9bb" ${kw} transform="rotate(-10 8.7 12.5)"/><rect x="9" y="3.6" width="11" height="15" rx="2.4" fill="#fbf4e4" ${kw}/><path d="M14.5 8v6.4M11.3 11.2h6.4" stroke="${K}" stroke-width="2" stroke-linecap="round"/>`,
 consume:`<path d="M3 9.4c3-4.6 15-4.6 18 0-1 7-4.4 11-9 11s-8-4-9-11z" fill="#8861a1" ${kw}/><path d="m6 10.2 1.6 2.4 1.6-2.4 1.4 2.4 1.4-2.4 1.4 2.4 1.4-2.4 1.6 2.4 1.6-2.4" fill="#fff" ${kw} stroke-width="1.2"/>`,
 ready:`<path d="M19.4 12A7.4 7.4 0 1 1 15.6 5.5" stroke="${K}" stroke-width="4.6" fill="none" stroke-linecap="round"/><path d="M19.4 12A7.4 7.4 0 1 1 15.6 5.5" stroke="#7fd6b3" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="m14 2.4 4.8 2.2-2.6 4.6z" fill="#7fd6b3" ${kw}/>`,
 eye:`<path d="M1.8 12C5 6.4 19 6.4 22.2 12 19 17.6 5 17.6 1.8 12z" fill="#fbf4e4" ${kw}/><circle cx="12" cy="12" r="4" fill="#df785e" ${kw}/><circle cx="12" cy="12" r="1.6" fill="${K}"/>`,
 ko:`<circle cx="12" cy="12" r="9.6" fill="#d8cfba" ${kw}/><path d="m7 8.4 3 3m0-3-3 3m7-3 3 3m0-3-3 3M8.4 16.4c2.2-1.4 5-1.4 7.2 0" stroke="${K}" stroke-width="1.8" stroke-linecap="round" fill="none"/>`,
 clock:`<circle cx="12" cy="12.6" r="8.8" fill="#fbf4e4" ${kw}/><path d="M12 7.6v5l3.4 2.2" stroke="${K}" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M9.4 2.4h5.2" ${kw}/>`
};
export const inkIcon=(id,size=20,cls='')=>`<svg class="ink-ico ${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${inkIcons[id]||inkIcons.energy}</svg>`;
// Cold status icons share one snowflake, with distinct ice, heat and fracture silhouettes.
const flakeLine='M12 2.4v19.2M3.7 7.2l16.6 9.6M3.7 16.8l16.6-9.6M8.6 4.7 12 8l3.4-3.3M8.6 19.3 12 16l3.4 3.3M4 11l4.6-1.2L7.4 5.2M16.6 18.8l-1.2-4.6L20 13M7.4 18.8l1.2-4.6L4 13M20 11l-4.6-1.2 1.2-4.6';
Object.assign(icons,{
 chill:`<path d="${flakeLine}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
 frozen:'<path d="M7 2.8h10l4 6-1 11-8 2-8-2-1-11z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M7 3l5 7 5-7M3 9l9 1 9-1M12 10v12" fill="none" stroke="currentColor" stroke-width="1.5"/>',
 thaw:'<path d="M12 2.5C10 6 5 11 5 15.5a7 7 0 0 0 14 0C19 11 14 6 12 2.5z" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8.5 15.5a3.5 3.5 0 0 0 3.5 3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
 warm:'<circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.5 4.5l2 2M17.5 17.5l2 2M4.5 19.5l2-2M17.5 6.5l2-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
 shatter:'<path d="M12 2l3 6 6-2-2 7 3 5-7 1-3 4-3-7-7 2 3-7L2 6l7 1zM12 7l-2 5 5 2-3 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
});
icons.snowflake=icons.chill;
Object.assign(inkIcons,{
 chill:`<circle cx="12" cy="12" r="10" fill="#e2f7ff" ${kw}/><path d="${flakeLine}" fill="none" stroke="#407da4" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
 frozen:`<path d="M7 2.8h10l4 6-1 11-8 2-8-2-1-11z" fill="#8ecde8" ${kw}/><path d="M7 3l5 7 5-7M3 9l9 1 9-1M12 10v12" fill="none" stroke="#e7faff" stroke-width="1.8"/><path d="M7 12v4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
 thaw:`<path d="M12 2.5C10 6 5 11 5 15.5a7 7 0 0 0 14 0C19 11 14 6 12 2.5z" fill="#8ecde8" ${kw}/><path d="M8.5 15.5a3.5 3.5 0 0 0 3.5 3.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M17 4v5M14.5 6.5h5" stroke="#f2b85f" stroke-width="2.5" stroke-linecap="round"/>`,
 warm:`<circle cx="12" cy="12" r="5.4" fill="#f2c66e" ${kw}/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.5 4.5l2 2M17.5 17.5l2 2M4.5 19.5l2-2M17.5 6.5l2-2" fill="none" stroke="#d99434" stroke-width="2.3" stroke-linecap="round"/>`,
 shatter:`<path d="M12 2l3 6 6-2-2 7 3 5-7 1-3 4-3-7-7 2 3-7L2 6l7 1z" fill="#8ecde8" ${kw}/><path d="M12 6l-2 6 5 2-3 5" fill="none" stroke="#fff" stroke-width="2.3" stroke-linejoin="round"/>`
});
inkIcons.snowflake=inkIcons.chill;
// toolbar line icons (currentColor)
Object.assign(icons,{
 menu:'<path d="M4 6.5h16M4 12h16M4 17.5h16" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
 help:'<path d="M8.6 9a3.5 3.5 0 1 1 5.2 3c-1.1.7-1.8 1.4-1.8 2.8" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" fill="none"/><circle cx="12" cy="19.2" r="1.8" fill="currentColor"/>',
 undo:'<path d="M9 6 4 11l5 5" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M4.6 11H14a5.5 5.5 0 0 1 0 11h-2" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" fill="none"/>',
 cycle:'<path d="M19.4 9.6A8 8 0 0 0 5 8M4.6 14.4A8 8 0 0 0 19 16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="m5 3.4.2 4.8 4.6-.6M19 20.6l-.2-4.8-4.6.6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
 x:'<path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
 next:'<path d="M5 12h12.5M12.5 6.5 18 12l-5.5 5.5" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
 mute:'<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="m16.5 9.5 5 5m0-5-5 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
 eye:'<path d="M2 12c3.2-5.6 16.8-5.6 20 0-3.2 5.6-16.8 5.6-20 0z" stroke="currentColor" stroke-width="2.4" fill="none"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>'
});
