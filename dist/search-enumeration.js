// Synchronous private enumeration scope. Only the opt-in searchBudget option activates it.
// The player's ordinary command and unbounded public action enumeration never create a scope.
let current=null;
export const enumerationActive=()=>current!==null;
export function enumerationWork(kind='scan',units=1){
 const frame=current;if(!frame)return;
 if(frame.stopped)throw frame.stop;
 let go;
 try{go=frame.budget.take(kind,units);}catch(err){frame.error=err;frame.failed=true;frame.stopped=true;throw frame.stop;}
 if(go!==true){frame.stopped=true;throw frame.stop;}
}
export function checkEnumerationStop(){if(current?.stopped)throw current.stop;}
export function enumerationInterrupted(error){return !!current&&error===current.stop;}
export function withEnumerationBudget(budget,run,prefix){
 if(!budget||typeof budget.take!=='function')throw TypeError('searchBudget.take(kind, units) is required');
 const parent=current;
 if(parent)throw Error('Nested explicit search budgets are not supported; use the current shared budget');
 const frame={budget,stop:Symbol('bounded search stopped'),stopped:false,failed:false,error:null};current=frame;
 try{enumerationWork('scan');const result=run();checkEnumerationStop();enumerationWork('scan');return result;}
 catch(err){if(err!==frame.stop)throw err;if(frame.failed)throw frame.error;return prefix;}
 finally{current=parent;}
}
