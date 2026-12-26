// Optional browser QA dependency. The game itself has no npm dependencies.
const fs=require('node:fs'),path=require('node:path');let playwright;
try{playwright=require('playwright');}catch(error){
  try{playwright=require('C:/Users/danie/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');}
  catch{throw new Error('Browser tests need Playwright. Run npm install --no-save playwright and npx playwright install chromium. On Windows, installed Microsoft Edge also works.',{cause:error});}
}
const artifacts=path.resolve(__dirname,'../artifacts');fs.mkdirSync(artifacts,{recursive:true});
// Opt-in transport for restricted runners that cannot connect to localhost.
// Serve the exact current dist bytes at the usual origin; no API is emulated.
// This is only for static UI suites, not rooms/accounts or service-worker QA.
if(process.env.RELAY_TEST_LOCAL_ROUTE==='1'){
 const launch=playwright.chromium.launch.bind(playwright.chromium),root=path.resolve(__dirname,'../dist');
 const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webmanifest':'application/manifest+json'};
 playwright.chromium.launch=async options=>{
  const browser=await launch(options),newContext=browser.newContext.bind(browser);
  browser.newContext=async options=>{
   const context=await newContext(options);
   await context.route('http://127.0.0.1:4173/**',async route=>{
    const request=route.request(),pathname=new URL(request.url()).pathname;
    if(request.method()!=='GET'||pathname.startsWith('/api/')||pathname.startsWith('/.netlify/functions/')){
     console.error('Static UI routing does not provide API requests: '+request.method()+' '+pathname);
     return route.abort('blockedbyclient');
    }
    let filename;try{filename=path.resolve(root,'.'+decodeURIComponent(pathname==='/'?'/index.html':pathname));}catch{return route.abort('blockedbyclient');}
    if(!filename.startsWith(root+path.sep))return route.abort('blockedbyclient');
    if(!fs.existsSync(filename)||!fs.statSync(filename).isFile())return route.fulfill({status:404,body:'Not found'});
    return route.fulfill({status:200,contentType:mime[path.extname(filename)]||'application/octet-stream',body:fs.readFileSync(filename)});
   });
   return context;
  };
  return browser;
 };
}
function browserLaunchOptions(){if(process.env.RELAY_BROWSER_EXE)return {headless:true,executablePath:process.env.RELAY_BROWSER_EXE};const choice=process.env.RELAY_TEST_BROWSER,channel=choice==='chromium'||choice==='bundled'?null:choice||(process.platform==='win32'?'msedge':null);return {headless:true,...(channel?{channel}:{})};}
module.exports={playwright,browserLaunchOptions,artifacts};
