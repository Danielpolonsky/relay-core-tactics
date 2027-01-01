// The real game in a private browser: dist/ is served from disk by routing, no
// server or network. One line is appended to app.js in flight so a tool can step
// a recorded match; the files on disk are never changed.
import {createRequire} from 'node:module'
import {readFileSync,existsSync,statSync} from 'node:fs'
import path from 'node:path'
const require=createRequire(process.env.PLAYWRIGHT_FROM||import.meta.url),{chromium}=require('playwright')
const root=path.resolve(import.meta.dirname,'../dist'),site='http://127.0.0.1:4173/'
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp'}
const hook=';window.QA={start(m){state=structuredClone(m.state);initial=structuredClone(m.initial);log=[];state.history=m.commands;startReplay()},step:()=>replayStep(replay.index+1),back:i=>replayStep(i),leave:()=>leaveReplay(),get state(){return state},get index(){return replay?.index},E,xy,crew:Living.order}'
// speed scales every clock the page can read, so choreography keeps its shape.
export async function launch({width=393,height=852,scale=1,speed=1,motion=true,webgl=true,settings={},extra=''}={}){
 const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:scale,serviceWorkers:'block',reducedMotion:motion?'no-preference':'reduce'}),errors=[]
 await context.route('**/*',r=>{
  const u=new URL(r.request().url());if(!u.href.startsWith(site))return r.abort()
  const f=path.join(root,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname));if(!f.startsWith(root)||!existsSync(f)||!statSync(f).isFile())return r.fulfill({status:404,body:''})
  let body=readFileSync(f);if(u.pathname==='/app.js')body=body.toString()+hook+extra;if(u.pathname==='/ferry/crew/live.js')body=body.toString()+';globalThis.QACREW={actors,leaving,fx,painted:id=>!!(stage&&coat(stage,id)),get clock(){return clock}}'
  return r.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body})
 })
 const page=await context.newPage()
 page.on('pageerror',e=>errors.push('pageerror '+e.message+' '+(e.stack||'').split('\n').slice(1,3).join(' | ')))
 page.on('console',m=>{if(['warning','error'].includes(m.type())&&!/GPU stall|GL Driver|404|Failed to load|Service Worker/.test(m.text()))errors.push(m.type()+' '+m.text())})
 await page.addInitScript(({speed,webgl})=>{
  if(!webgl){const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl/.test(k)?null:get.call(this,k,...a)}}
  if(speed===1)return
  const p=performance.now.bind(performance),d=Date.now,t0=p(),d0=d(),raf=requestAnimationFrame,st=setTimeout,si=setInterval
  const scaled=x=>t0+(x-t0)*speed
  performance.now=()=>scaled(p());Date.now=()=>d0+(d()-d0)*speed;window.requestAnimationFrame=f=>raf(t=>f(scaled(t)))
  const play=Element.prototype.animate;Element.prototype.animate=function(...a){const made=play.apply(this,a);made.playbackRate=speed;return made}
  window.setTimeout=(f,ms=0,...a)=>st(f,ms/speed,...a);window.setInterval=(f,ms=0,...a)=>si(f,ms/speed,...a)
 },{speed,webgl})
 const prefs={threat:false,coach:9,sound:false,music:false,confirmActions:false,motion:true,contrast:false,tutorialComplete:true,...settings}
 await page.goto(site+'icon.svg');await page.evaluate(s=>localStorage.setItem('relay.settings.v1',JSON.stringify(s)),prefs)
 // Any legal match opens the board; the recording then takes its place.
 const open=async match=>{
  await page.evaluate(m=>localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state:m.initial,initial:m.initial,log:[]})),match)
  await page.goto(site);await page.locator('#battle').waitFor();await page.evaluate(()=>document.querySelector('#battle').click())
  await page.locator('#ff-readings .ff-hp').first().waitFor();await page.evaluate(m=>QA.start(m),match)
 }
 // The next position on the board that is already open: no reload.
 const show=match=>page.evaluate(m=>QA.start(m),match)
 return {browser,context,page,errors,open,show}
}
export const report=page=>page.evaluate(()=>{const detail={};document.dispatchEvent(new CustomEvent('relay-crew-report',{detail}));return detail.report})
