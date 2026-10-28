// Optional browser QA dependency. The game itself has no npm dependencies.
const fs=require('node:fs'),path=require('node:path');let playwright;
try{playwright=require('playwright');}catch(error){
  try{playwright=require('C:/Users/danie/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');}
  catch{throw new Error('Browser tests need Playwright. Run npm install --no-save playwright and npx playwright install chromium. On Windows, installed Microsoft Edge also works.',{cause:error});}
}
const artifacts=path.resolve(__dirname,'../artifacts');fs.mkdirSync(artifacts,{recursive:true});
function browserLaunchOptions(){const choice=process.env.RELAY_TEST_BROWSER,channel=choice==='chromium'||choice==='bundled'?null:choice||(process.platform==='win32'?'msedge':null);return {headless:true,...(channel?{channel}:{})};}
module.exports={playwright,browserLaunchOptions,artifacts};
