import * as E from './engine.js';
import {createBot} from './bot.js';
import {hasDecisionDeadline,emergencyBotOrder} from './progression/bot-worker-guard.js';
// Search uses expected invalid candidates. Their unused stack traces cost time.
Error.stackTraceLimit=0;
let active=null;
function planner(){return createBot({onCandidate(action){
 // Only evaluated choices from the active root seat may leave the search.
 if(active)self.postMessage({provisional:true,action,ticket:active.ticket});
}});}
let workerBot=planner();
self.onmessage=({data})=>{try{
 E.configure(data.content);active=hasDecisionDeadline(data.state)?data:null;
 if(active)self.postMessage({provisional:true,action:emergencyBotOrder(data.state,E),ticket:data.ticket});
 const action=workerBot(data.state);self.postMessage({action,ticket:data.ticket});
}catch(err){workerBot=planner();self.postMessage({action:{type:'end'},error:err.message,ticket:data.ticket});}finally{active=null;}};
