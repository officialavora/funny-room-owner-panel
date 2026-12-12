// Candidate for the EXISTING official Owner Panel. Not registered/published yet.
export function createFundingOwner({rpc, uuid, environment, isCurrent}) {
 if (!rpc || !uuid || !environment || !isCurrent) throw Error('INVALID_OWNER_CONTEXT');
 let active=true,busy=false,rows=[],pending=null;
 const check=()=>{if(!active||!isCurrent(environment))throw Error('OWNER_CONTEXT_CHANGED')};
 const run=async fn=>{check();if(busy)throw Error('OWNER_BUSY');busy=true;try{return await fn()}finally{busy=false}};
 const call=async p=>{const r=await rpc('owner_game_funding_policy_v1',p);check();if(r.error)throw Error(r.error.message||'OWNER_REQUEST_FAILED');return r.data};
 const validate=r=>{
  if(!r||typeof r.game!=='string'||typeof r.adapter_ready!=='boolean'||typeof r.demo_enabled!=='boolean'||typeof r.main_enabled!=='boolean'||!Number.isSafeInteger(r.revision)||r.revision<1||r.main_enabled&&!r.adapter_ready)throw Error('INVALID_OWNER_POLICY');
  return structuredClone(r);
 };
 async function send() {
  const r=validate(await call(structuredClone(pending)));
  if(r.game!==pending.p_game||r.revision!==pending.p_revision+1||r.demo_enabled!==pending.p_demo||r.main_enabled!==pending.p_main)throw Error('OWNER_RECEIPT_MISMATCH');
  rows=rows.map(x=>x.game===r.game?r:x);pending=null;return structuredClone(r);
 }
 return Object.freeze({
  load:()=>run(async()=>{const result=await call({});if(!Array.isArray(result))throw Error('INVALID_OWNER_POLICY');rows=result.map(validate);return structuredClone(rows)}),
  save:change=>run(async()=>{
   if(pending)throw Error('CONFIRM_PREVIOUS_SAVE');
   const p=rows.find(x=>x.game===change.game);
   if(!p||typeof change.demo!=='boolean'||typeof change.main!=='boolean'||typeof change.reason!=='string'||change.reason.trim().length<3||change.reason.length>500)throw Error('INVALID_POLICY_CHANGE');
   if(change.main&&!p.adapter_ready)throw Error('GAME_ADAPTER_NOT_READY');
   pending={p_game:p.game,p_revision:p.revision,p_demo:change.demo,p_main:change.main,p_reason:change.reason,p_request:uuid()};
   return send();
  }),
  retry:()=>run(async()=>{if(!pending)throw Error('NO_PENDING_SAVE');return send()}),
  get pending(){return pending&&structuredClone(pending)},
  invalidate(){active=false;rows=[]}
 });
}
