// Only this new game's allowlisted RPCs are reachable from its WebView.
export function createGreedyLionOneTransport({client,storage,userId,scope,onState,onReply,onError,isActive}){
 let busy=false,disposed=false,generation=0,reading=false,nextReadAt=0,readFailures=0;
 const key=`greedy-lion-one:pending:v1:${scope}:${userId}`;
 const current=()=>!disposed&&isActive();
 const identity=async()=>{const {data,error}=await client.auth.getSession();if(error||data?.session?.user?.id!==userId)throw Error('ACCOUNT_CHANGED');};
 const rpc=async(name,args={})=>{await identity();if(!current())throw Error('SURFACE_RETIRED');const {data,error}=await client.rpc(name,args);if(error)throw error;return data;};
 async function reload(){if(!current()||busy||reading||Date.now()<nextReadAt)return;reading=true;const own=++generation;try{const s=await rpc('gl1_state');readFailures=0;nextReadAt=0;if(current()&&own===generation)onState(s);}catch(e){readFailures++;nextReadAt=Date.now()+Math.min(30000,1000*2**Math.min(readFailures,5));if(current())onError(e.message||'Could not sync game');}finally{reading=false;}}
 async function resolvePending(){const text=await storage.getItem(key);if(!text)return;let p;try{p=JSON.parse(text);}catch{throw Error('PENDING_RECORD_INVALID');}if(!p||!Number.isSafeInteger(p.p_round)||!Number.isSafeInteger(p.p_amount)||typeof p.p_food!=='string'||typeof p.p_request!=='string')throw Error('PENDING_RECORD_INVALID');const result=await rpc('gl1_bet',p);await storage.removeItem(key);return result;}
 async function handle(message){if(!current()||!message||typeof message.id!=='string')return;
 const id=message.id;try{
  if(message.type==='bet'){
   if(busy)throw Error('BET_IN_PROGRESS');busy=true;++generation;
   try{if(await storage.getItem(key))throw Error('RECONCILE_PENDING_FIRST');
    const p=message.args;if(!p||!Number.isSafeInteger(p.p_round)||!Number.isSafeInteger(p.p_amount)||p.p_amount<=0||!['chicken','octopus','fish','meat','grapes','lettuce','corn','strawberry'].includes(p.p_food)||typeof p.p_request!=='string'||!/^[a-f0-9-]{36}$/i.test(p.p_request))throw Error('INVALID_BET');
    await identity();await storage.setItem(key,JSON.stringify(p));
    let result;try{result=await rpc('gl1_bet',p);}catch(e){
     // Keep an uncertain receipt. A later reconcile replays the exact ID and payload.
     const definitive=['ROUND_LOCKED','GAME_PAUSED','INVALID_BET','SIX_HOUSE_LIMIT','ROUND_LIMIT','INSUFFICIENT_PRACTICE_COINS','REQUEST_CONFLICT'];
     if(definitive.some(k=>String(e.message).includes(k)))await storage.removeItem(key);
     throw e;
    }
    await storage.removeItem(key);if(current())onReply(id,result);
   }finally{busy=false;}await reload();
  }else if(message.type==='reconcile'){
   if(busy)throw Error('BET_IN_PROGRESS');busy=true;++generation;
   try{const v=await resolvePending();if(current())onReply(id,v||{reconciled:true});}catch(e){if(['ROUND_LOCKED','GAME_PAUSED','INVALID_BET','SIX_HOUSE_LIMIT','ROUND_LIMIT','INSUFFICIENT_PRACTICE_COINS'].some(k=>String(e.message).includes(k)))await storage.removeItem(key);throw e;}finally{busy=false;}await reload();
  }else if(message.type==='history'){
   const before=message.args?.before;const data=await rpc('gl1_history',{p_before:Number.isSafeInteger(before)?before:null,p_limit:20});if(current())onReply(id,data);
  }else if(message.type==='rank'){
   const period=message.args?.period;if(!['round','day','week','all'].includes(period))throw Error('INVALID_PERIOD');const data=await rpc('gl1_rank',{p_period:period,p_round:Number.isSafeInteger(message.args?.round)?message.args.round:null});if(current())onReply(id,data);
  }else if(message.type==='sync'){await reload();if(current())onReply(id,{synced:true});}else throw Error('UNSUPPORTED_ACTION');
 }catch(e){if(current())onReply(id,null,e.message||'Request failed');}}
 return {reload,handle,dispose(){disposed=true;++generation;},get busy(){return busy;}};
}
