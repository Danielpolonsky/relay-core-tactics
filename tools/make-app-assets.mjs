// node tools/make-app-assets.mjs uses the same optional Playwright runtime as
// browser QA. All art and lettering come from the local production build.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {crewPortrait} from '../dist/ferry/field.js'
import {crossing,wordmark} from '../dist/ferry/harbor.js'

const dist=path.resolve(import.meta.dirname,'../dist')
const {playwright,browserLaunchOptions}=createRequire(import.meta.url)('../tests/browser-runtime.cjs')
const font=fs.readFileSync(path.join(dist,'fonts/space-grotesk-600.ttf')).toString('base64')
const captain='mechanarch'

// Use the native crown, eyes and shoulders. Exclude the animated staff layer
// so it cannot intrude at the right edge of a circular system mask.
function iconSVG(maskable=false){
 const portrait=crewPortrait(captain)
 const body=portrait.slice(portrait.indexOf('>')+1,-6)
   .replace(/<g class="ff-gear"[^>]*>[\s\S]*?<\/g>/,'')
 if(!body||body.includes('<image')||body.includes('ff-gear'))throw Error('The icon needs a vector Mechanarch portrait.')
 // The crown reaches x=24 and 72 at y=11. Its furthest point is within
 // 30 source units of (48,29), less than 40% of the maskable viewBox.
 const box=maskable?'9 -10 78 78':'17 -4 62 62'
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" role="img" aria-label="Relay">
  <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#173640"/><stop offset="1" stop-color="#37706a"/></linearGradient></defs>
  <rect x="0" y="-20" width="100" height="125" fill="url(#sky)"/>
  <circle cx="48" cy="33" r="28" fill="#a5442c"/>
  ${body}</svg>`
}

function splashHTML(){
 // Fit the entire crossing at its native 400:480 ratio. At all ten device
 // sizes the lettering sits below the notch and the dock above the home bar.
 return `<!doctype html><meta charset="utf-8"><style>
 @font-face{font-family:Space;src:url(data:font/ttf;base64,${font})}
 *{box-sizing:border-box}
 body{margin:0;height:100vh;overflow:hidden;background:linear-gradient(#142b35 0 26%,#2e2531 76%)}
 main{position:absolute;width:111vw;aspect-ratio:400/480;top:50%;left:50%;transform:translate(-50%,-50%)}
 .harbor-scene,.harbor-view{position:absolute;inset:0;display:block;width:100%;height:100%}
 .harbor-view{mask-image:linear-gradient(transparent,#000 10% 90%,transparent)}
 .port-figure{position:absolute;left:25%;bottom:22%;width:50%;height:42%;filter:drop-shadow(.25vw 1.25vw .25vw #28302a35)}
 .port-figure>svg{width:100%;height:100%;display:block;overflow:visible}
 .harbor-title{position:absolute;top:8%;left:0;right:0;display:flex;flex-direction:column;align-items:center;color:#fff1d3}
 .harbor-title b{font:700 16.3vw/.99 Georgia,"Times New Roman",serif;letter-spacing:.06em;padding-left:.06em;text-shadow:0 .75vw #583636,0 1vw #422a33,0 1.25vw 3vw #0b2b35}
 .harbor-title span{font:3.4vw/1.65 Space,sans-serif;color:#ffc874;text-transform:uppercase;letter-spacing:.26em;background:#2d2430;clip-path:polygon(0 5%,45% 8%,50% 0,100% 5%,96% 49%,100% 95%,50% 100%,0 96%,4% 50%);padding:0 1.7em}
 </style><main>${crossing(captain,2)}${wordmark}</main>`
}

// Portrait launch screens [physical width, height, CSS width, height, DPR].
export const SPLASH=[[750,1334,375,667,2],[828,1792,414,896,2],[1125,2436,375,812,3],[1170,2532,390,844,3],[1179,2556,393,852,3],[1206,2622,402,874,3],[1242,2688,414,896,3],[1284,2778,428,926,3],[1290,2796,430,932,3],[1320,2868,440,956,3]];
const launch=process.env.RELAY_BROWSER_EXE
 ?{headless:true,executablePath:process.env.RELAY_BROWSER_EXE}
 :browserLaunchOptions()
const browser=await playwright.chromium.launch(launch)
try{
 const page=await browser.newPage()
 const render=async(html,width,height,file)=>{
  await page.setViewportSize({width,height})
  await page.setContent(html)
  await page.evaluate(()=>document.fonts.ready)
  if(height>width){
   const safe=await page.evaluate(()=>{
    const title=document.querySelector('.harbor-title b').getBoundingClientRect()
    const hero=document.querySelector('.port-figure').getBoundingClientRect()
    return title.top>innerHeight*.115&&title.left>innerWidth*.075&&title.right<innerWidth*.925&&hero.bottom<innerHeight*.9
   })
   if(!safe)throw Error('Launch composition exceeds safe area at '+width+'x'+height)
  }
  await page.screenshot({path:path.join(dist,file),type:'png',animations:'disabled'})
 }
 for(const dir of ['icons','splash'])fs.mkdirSync(path.join(dist,dir),{recursive:true})
 const mark=iconSVG()
 fs.writeFileSync(path.join(dist,'icon.svg'),mark+'\n')
 for(const [size,name,mask] of [[180,'apple-touch-icon',false],[192,'icon-192',false],[512,'icon-512',false],[512,'icon-maskable-512',true]]){
  const html='<!doctype html><style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>'+(mask?iconSVG(true):mark)
  await render(html,size,size,'icons/'+name+'.png')
 }
 const launchHTML=splashHTML()
 for(const [w,h] of SPLASH)await render(launchHTML,w,h,'splash/launch-'+w+'x'+h+'.png')
 console.log('Wrote the Relay vector mark, four installed icons and '+SPLASH.length+' device launch screens.')
}finally{await browser.close()}
