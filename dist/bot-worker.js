import {configure} from './engine.js';
import {chooseAction} from './bot.js';
self.onmessage=e=>{try{configure(e.data.content);self.postMessage({action:chooseAction(e.data.state),ticket:e.data.ticket});}catch(err){self.postMessage({action:{type:'end'},error:err.message,ticket:e.data.ticket});}};
