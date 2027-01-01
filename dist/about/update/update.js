// /about/ is network-only even for older installed versions of Relay.
// Wait for the complete game to activate before inviting the player back.
const statusLine=document.querySelector('#status');
const retry=document.querySelector('#retry');
const play=document.querySelector('#play');
const root=new URL('../../',location.href);
const script=new URL('sw.js',root);

function activated(worker){
 return new Promise((resolve,reject)=>{
  function changed(){
   if(worker.state==='activated'||worker.state==='redundant'){
    worker.removeEventListener('statechange',changed);
    if(worker.state==='activated')resolve();
    else reject(new Error('Install failed'));
   }
  }
  worker.addEventListener('statechange',changed);
  changed();
 });
}

async function check(){
 const response=await fetch(script,{cache:'no-store'});
 if(!response.ok)throw new Error('Unavailable');
 const [,cache,version]=(await response.text()).match(/const VERSION='(relay-ferry-v(\d+\.\d+\.\d+(?:-private\.[1-9]\d*)?)-[^']+)'/)||[];
 if(!version)throw new Error('Unknown build');
 if(!navigator.serviceWorker)return 'Relay v'+version+' is available online.';
 const registration=await navigator.serviceWorker.getRegistration(root.href);
 if(!registration)return 'Relay v'+version+' is available online.';
 // A first download can still be installing when Settings opens this page.
 if(registration.scope!==root.href||(registration.active&&registration.active.scriptURL!==script.href))throw new Error('Unexpected worker');
 if(!registration.installing&&!registration.waiting)await registration.update();
 const worker=registration.installing||registration.waiting||registration.active;
 if(worker?.scriptURL!==script.href)throw new Error('Unexpected worker');
 await activated(worker);
 // A completed update check alone does not prove that the new worker took over.
 const channel=new MessageChannel();
 try{
  const actual=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(new Error('Worker did not respond')),5000);
   channel.port1.onmessage=event=>{clearTimeout(timer);resolve(event.data)};
   worker.postMessage({type:'relay-version'},[channel.port2]);
  });
  if(actual!==cache)throw new Error('Different build');
 }finally{channel.port1.close()}
 return 'Relay v'+version+' is ready on this device.';
}

async function run(){
 retry.hidden=true;
 play.className='';
 play.textContent='Back to Relay';
 statusLine.textContent='Checking for updates. Keep this page open while Relay downloads.';
 let timer;
 try{
  statusLine.textContent=await Promise.race([check(),new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(new Error('Timed out')),120000);
  })]);
  play.className='primary';
  play.textContent='Open Relay';
 }catch{
  statusLine.textContent='Couldn’t confirm the update. Your saves are untouched. Check your connection and try again.';
  retry.hidden=false;
 }finally{clearTimeout(timer)}
}
retry.onclick=run;
run();
