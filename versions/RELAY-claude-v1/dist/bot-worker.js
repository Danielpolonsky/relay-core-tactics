import {configure} from './engine.js';
import {createBot} from './bot.js';
const workerBot=createBot();
self.onmessage=e=>{try{configure(e.data.content);self.postMessage({action:workerBot(e.data.state),ticket:e.data.ticket});}catch(err){self.postMessage({action:{type:'end'},error:err.message,ticket:e.data.ticket});}};
