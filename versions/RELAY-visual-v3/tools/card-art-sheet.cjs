// Contact sheet for card illustrations: node tools/card-art-sheet.cjs [faction|all] [out.png]
// Renders every illustrated card (or one faction's cards) at 96px and at 36px (in-hand size) on its faction tint.
// Needs Playwright (NODE_PATH=$(npm root -g) on the dev box). Review this sheet before committing a batch.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const root=path.join(__dirname,'..'),want=process.argv[2]||'all',out=process.argv[3]||path.join(root,'artifacts','card-art-'+want+'.png');
const C=JSON.parse(fs.readFileSync(path.join(root,'dist/content.json'))),crew=Object.fromEntries(C.characters.map(c=>[c.id,c]));
const fac=c=>c.kind==='signature'?crew[c.actor]?.faction:c.faction||'neutral',tint={robots:'#dcf1eb',aliens:'#ece2f3',squirrels:'#f4e7d0',frost:'#e3f1f9',neutral:'#eef0ea'};
const src=fs.readFileSync(path.join(root,'dist/card-art.js'),'utf8').replace(/^export /gm,'');
const cards=C.cards.filter(c=>c.effect.handler!=='build'&&(want==='all'||fac(c)===want)).map(c=>({id:c.id,name:c.name,owner:c.kind==='signature'?crew[c.actor]?.name:'shared',tint:tint[fac(c)]||tint.neutral}));
(async()=>{fs.mkdirSync(path.dirname(out),{recursive:true});const b=await chromium.launch(),p=await (await b.newContext({viewport:{width:1100,height:800},deviceScaleFactor:2})).newPage();
 await p.setContent(`<body style="margin:0;background:#17323a;font:600 11px sans-serif;color:#f7eee0"><div id=g style="display:grid;grid-template-columns:repeat(8,1fr);gap:10px;padding:12px"></div><script>${src};const L=${JSON.stringify(cards)};g.innerHTML=L.map(c=>{const a=cardIllustration(c.id,96);return '<div style="text-align:center"><div style="background:'+c.tint+';border-radius:12px;padding:4px;min-height:96px;display:grid;place-items:center">'+(a||'<b style="color:#c0392b">NO ART</b>')+'</div><div style="display:flex;align-items:center;justify-content:center;gap:6px;margin-top:4px"><span style="background:'+c.tint+';border-radius:8px;display:inline-block;min-width:36px;min-height:36px">'+cardIllustration(c.id,36)+'</span><span>'+c.name+'<br><small style="opacity:.6">'+c.owner+'</small></span></div></div>';}).join('')</script></body>`);
 await p.screenshot({path:out,fullPage:true});await b.close();console.log('Card art sheet ('+cards.length+' cards, '+cards.filter(c=>src.includes(' '+c.id+':')).length+' illustrated): '+out);})();
