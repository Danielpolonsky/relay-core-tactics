// Renders the home-screen icons and iPhone launch screens from the game's own art.
// Needs optional Playwright (same as the browser tests):  node tools/make-app-assets.mjs
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url),root=path.resolve(import.meta.dirname,'..'),dist=path.join(root,'dist');
const {playwright,browserLaunchOptions}=require('../tests/browser-runtime.cjs');
const A=await import(pathToFileURL(path.join(dist,'art.js')));
const font='data:font/ttf;base64,'+fs.readFileSync(path.join(dist,'fonts/relay-display.ttf')).toString('base64');
const sky='linear-gradient(180deg,#14233a 0%,#1d3a48 62%,#22463c 100%)';
const gens=(s,gap=-0.12)=>`<div style="display:flex;align-items:flex-end;justify-content:center">${[['matriarch','N',.82],['mechanarch','S',1],['kingbriar','S',.82]].map(([id,t,k])=>`<div style="margin:0 ${gap*s}px">${A.robot(id,t,Math.round(s*k))}</div>`).join('')}</div>`;
function iconHTML(size,maskable){const pad=maskable?size*.16:0,s=size-2*pad;return `<html><body style="margin:0;width:${size}px;height:${size}px;background:${sky};overflow:hidden;position:relative">
 <div style="position:absolute;right:${size*.13}px;top:${size*.1}px;width:${size*.16}px;height:${size*.16}px;border-radius:50%;background:#fff6d6;box-shadow:0 0 ${size*.08}px ${size*.03}px #fff3c455"></div>
 <div style="position:absolute;left:-10%;right:-10%;bottom:-${size*.28}px;height:${size*.6}px;border-radius:50%;background:#3f8455;border-top:${size*.02}px solid #2a5a3f"></div>
 <div style="position:absolute;left:${pad}px;right:${pad}px;bottom:${pad+s*.12}px">${gens(s*.44,-.1)}</div></body></html>`;}
function splashHTML(w,h){const u=w/390;return `<html><head><style>@font-face{font-family:RD;src:url('${font}')}</style></head><body style="margin:0;width:${w}px;height:${h}px;background:${sky};overflow:hidden;position:relative;font-family:RD;text-align:center">
 <div style="position:absolute;right:${40*u}px;top:${110*u}px;width:${54*u}px;height:${54*u}px;border-radius:50%;background:#fff6d6;box-shadow:0 0 ${50*u}px ${16*u}px #fff3c455"></div>
 <div style="position:absolute;left:0;right:0;top:${h*.3}px"><div style="font-size:${84*u}px;letter-spacing:.08em;color:#f4c443;-webkit-text-stroke:${5*u}px #102225;paint-order:stroke fill;text-shadow:0 ${5*u}px 0 #102225">R<span style="color:#fbf4e4">∷</span>LAY</div><div style="margin-top:${6*u}px;font-size:${18*u}px;color:#fbf4e4;letter-spacing:.06em">A TINY WAR IN THE BACKYARD.</div></div>
 <div style="position:absolute;left:-20%;right:-20%;bottom:-${h*.12}px;height:${h*.36}px;border-radius:50%;background:#3f8455;border-top:${4*u}px solid #2a5a3f"></div>
 <div style="position:absolute;left:0;right:0;bottom:${h*.12}px">${gens(150*u,-.08)}</div></body></html>`;}
// iPhone portrait launch screens: [device px width, height, css width, css height, dpr]
export const SPLASH=[[750,1334,375,667,2],[828,1792,414,896,2],[1125,2436,375,812,3],[1170,2532,390,844,3],[1179,2556,393,852,3],[1206,2622,402,874,3],[1242,2688,414,896,3],[1284,2778,428,926,3],[1290,2796,430,932,3],[1320,2868,440,956,3]];
const browser=await playwright.chromium.launch(browserLaunchOptions());
const shot=async(html,w,h,file)=>{const p=await browser.newPage({viewport:{width:w,height:h}});await p.setContent(html);await p.waitForTimeout(150);fs.mkdirSync(path.dirname(file),{recursive:true});await p.screenshot({path:file});await p.close();};
for(const [size,name,mask] of [[180,'apple-touch-icon.png',false],[192,'icon-192.png',false],[512,'icon-512.png',false],[512,'icon-maskable-512.png',true]])await shot(iconHTML(size,mask),size,size,path.join(dist,'icons',name));
for(const [w,h] of SPLASH)await shot(splashHTML(w,h),w,h,path.join(dist,'splash',`launch-${w}x${h}.png`));
await browser.close();console.log('Icons and launch screens written to dist/icons and dist/splash');
