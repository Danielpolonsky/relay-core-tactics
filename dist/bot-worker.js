import {configure} from './engine.js';
import {createBot} from './bot.js';
// Search tries many illegal orders; they are rejected by exceptions whose stack traces nobody reads.
Error.stackTraceLimit=0;
const workerBot=createBot();
self.onmessage=e=>{try{configure(e.data.content);self.postMessage({action:workerBot(e.data.state),ticket:e.data.ticket});}catch(err){self.postMessage({action:{type:'end'},error:err.message,ticket:e.data.ticket});}};
