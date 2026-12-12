const pendingChains=new Map();
function pendingSerial(key,work){const job=(pendingChains.get(key)||Promise.resolve()).catch(()=>{}).then(work);pendingChains.set(key,job);job.finally(()=>{if(pendingChains.get(key)===job)pendingChains.delete(key)}).catch(()=>{});return job;}
// Only this new game's allowlisted RPCs are reachable from its WebView.
export function createGreedyLionOneTransport({client,storage,userId,scope,onState,onReply,onError,isActive,fundingMode=null,onPending=()=>{},onPendingMode=()=>{}}){
 let busy=false,disposed=false,generation=0,reading=false,nextReadAt=0,readFailures=0;
 const key=fundingMode?`greedy-lion-one:pending:v2:${scope}:${userId}`:`greedy-lion-one:pending:v1:${scope}:${userId}`;
 if(fundingMode&&!['demo','main'].includes(fundingMode))throw Error('INVALID_WALLET_MODE');
 const current=()=>!disposed&&isActive();
 const identity=async()=>{const {data,error}=await client.auth.getSession();if(error||data?.session?.user?.id!==userId)throw Error('ACCOUNT_CHANGED');};
 const rpc=async(name,args={})=>{await identity();if(!current())throw Error('SURFACE_RETIRED');const route=fundingMode?{gl1_state:'gl1_wallet_state',gl1_bet:'gl1_wallet_bet',gl1_history:'gl1_wallet_history',gl1_rank:'gl1_wallet_rank'}[name]:name;
  if(!route)throw Error('UNSUPPORTED_ACTION');
  const {data,error}=await client.rpc(route,fundingMode?{...args,p_mode:fundingMode}:args);if(error)throw error;if(!current())throw Error('SURFACE_RETIRED');if(fundingMode&&name==='gl1_bet'&&data?.rejected===true){if(data.game!=='greedy_lion_1'||data.wallet_mode!==fundingMode||data.request_id!==args.p_request)throw Error('RECEIPT_CONTEXT_MISMATCH');const failure=Error(data.error||'Bet rejected');failure.confirmedRejection=true;throw failure;}if(fundingMode&&name==='gl1_bet'&&(data?.wallet_mode!==fundingMode||data?.request_id!==args.p_request))throw Error('RECEIPT_CONTEXT_MISMATCH');if(fundingMode&&name==='gl1_state'&&data?.wallet_mode!==fundingMode)throw Error('STATE_CONTEXT_MISMATCH');return data;};
 async function clearPending(request){if(!current())throw Error('SURFACE_RETIRED');await pendingSerial(key,async()=>{const text=await storage.getItem(key);if(!current())throw Error('SURFACE_RETIRED');if(text&&JSON.parse(text).p_request===request)await storage.removeItem(key);});if(current())onPending(Boolean(await storage.getItem(key)));}
 async function reload(){if(!current()||busy||reading||Date.now()<nextReadAt)return;reading=true;const own=++generation;let localIntent=false;try{if(fundingMode){await identity();const raw=await storage.getItem(key);if(raw){localIntent=true;const saved=JSON.parse(raw);onPending(true);if(!['demo','main'].includes(saved.p_mode))throw Error('PENDING_RECORD_INVALID');if(saved.p_mode!==fundingMode){onPendingMode(saved.p_mode);return;}}else onPending(false);}
 const s=await rpc('gl1_state');if(fundingMode&&!localIntent){const held=s.funding?.pending?.find(p=>p.game==='greedy_lion_1');if(held&&['demo','main'].includes(held.mode)&&held.mode!==fundingMode){onPendingMode(held.mode);return;}}readFailures=0;nextReadAt=0;if(current()&&own===generation)onState(s);}catch(e){readFailures++;nextReadAt=Date.now()+Math.min(30000,1000*2**Math.min(readFailures,5));if(current())onError(e.message||'Could not sync game');}finally{reading=false;}}
 async function resolvePending(){const text=await storage.getItem(key);if(!text)return;let p;try{p=JSON.parse(text);}catch{throw Error('PENDING_RECORD_INVALID');}if(!p||!Number.isSafeInteger(p.p_round)||!Number.isSafeInteger(p.p_amount)||typeof p.p_food!=='string'||typeof p.p_request!=='string')throw Error('PENDING_RECORD_INVALID');if(fundingMode&&p.p_mode!==fundingMode){onPendingMode(p.p_mode);throw Error('RESUME_PENDING_WALLET');}const result=await rpc('gl1_bet',p);await clearPending(p.p_request);return result;}
 async function handle(message){if(!current()||!message||typeof message.id!=='string')return;
 const id=message.id;try{
  if(message.type==='bet'){
   if(busy)throw Error('BET_IN_PROGRESS');busy=true;++generation;
   try{if(await storage.getItem(key))throw Error('RECONCILE_PENDING_FIRST');
    const p=fundingMode?{...message.args,p_mode:fundingMode}:message.args;if(!p||!Number.isSafeInteger(p.p_round)||!Number.isSafeInteger(p.p_amount)||p.p_amount<=0||!['chicken','octopus','fish','meat','grapes','lettuce','corn','strawberry'].includes(p.p_food)||typeof p.p_request!=='string'||!/^[a-f0-9-]{36}$/i.test(p.p_request))throw Error('INVALID_BET');
    await identity();await pendingSerial(key,async()=>{if(await storage.getItem(key))throw Error('RECONCILE_PENDING_FIRST');await storage.setItem(key,JSON.stringify(p));});onPending(true);
    let result;try{result=await rpc('gl1_bet',p);}catch(e){
     // Keep an uncertain receipt. A later reconcile replays the exact ID and payload.
     const definitive=['ROUND_LOCKED','GAME_PAUSED','INVALID_BET','SIX_HOUSE_LIMIT','ROUND_LIMIT','INSUFFICIENT_PRACTICE_COINS','REQUEST_CONFLICT'];
     if(e.confirmedRejection||(!fundingMode&&definitive.some(k=>String(e.message).includes(k))))await clearPending(p.p_request);
     throw e;
    }
    await clearPending(p.p_request);if(current())onReply(id,result);
   }finally{busy=false;}await reload();
  }else if(message.type==='reconcile'){
   if(busy)throw Error('BET_IN_PROGRESS');busy=true;++generation;
   try{const v=await resolvePending();if(current())onReply(id,v||{reconciled:true});}catch(e){if(e.confirmedRejection||(!fundingMode&&['ROUND_LOCKED','GAME_PAUSED','INVALID_BET','SIX_HOUSE_LIMIT','ROUND_LIMIT','INSUFFICIENT_PRACTICE_COINS'].some(k=>String(e.message).includes(k)))){const raw=await storage.getItem(key);if(raw)await clearPending(JSON.parse(raw).p_request);}throw e;}finally{busy=false;}await reload();
  }else if(message.type==='history'){
   const before=message.args?.before;const data=await rpc('gl1_history',{p_before:Number.isSafeInteger(before)?before:null,p_limit:20});if(current())onReply(id,data);
  }else if(message.type==='rank'){
   const period=message.args?.period;if(!['round','day','week','all'].includes(period))throw Error('INVALID_PERIOD');const data=await rpc('gl1_rank',{p_period:period,p_round:Number.isSafeInteger(message.args?.round)?message.args.round:null});if(current())onReply(id,data);
  }else if(message.type==='sync'){await reload();if(current())onReply(id,{synced:true});}else throw Error('UNSUPPORTED_ACTION');
 }catch(e){if(current())onReply(id,null,e.message||'Request failed');}}
 return {reload,handle,dispose(){disposed=true;++generation;},get busy(){return busy;}};
}
