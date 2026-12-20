import {uuid} from './taskGiftModel.mjs';
const names=new Set(['send_task_gift_v1','redeem_task_gift_v1','adjust_owner_task_gift_stock_v1']);
const rejected=code=>['22023','23514','23505','42501','P0001','P0002','40001','40P01'].includes(code);
export function createTaskGiftCommands({client,storage,environment,actor,isCurrent=()=>true,newId,timeoutMs=30000}){
 uuid(actor);if(!['staging','production'].includes(environment))throw Error('Unknown Task environment');
 const key=`funnyroom.taskgifts.v1.${environment}.${actor}.pending`;let busy=false;
 const read=async()=>{const raw=await storage.getItem(key);if(!raw)return null;const intent=JSON.parse(raw);if(intent.actor!==actor||intent.environment!==environment||!names.has(intent.rpc)||!intent.params||!intent.params.p_request)throw Error('Pending Task request needs review');uuid(intent.params.p_request);return intent;};
 async function execute(intent){
  if(!isCurrent())throw Error('Account or page changed');
  const {data,error}=await client.auth.getUser();if(error||data.user?.id!==actor||!isCurrent())throw Error('Account or page changed');
  let timer;const result=await Promise.race([client.rpc(intent.rpc,intent.params),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Request outcome unconfirmed. Retry the saved request.')),timeoutMs);})]).finally(()=>clearTimeout(timer));
  if(!isCurrent())throw Error('Account or page changed. Saved request retained.');
  if(result.error){if(rejected(result.error.code))await storage.removeItem(key);throw Error(result.error.message||'Task request failed; retry saved request.');}
  const r=result.data;if(r?.schemaVersion!==1||r.requestId!==intent.params.p_request||r.giftKey!==intent.params.p_key||(intent.rpc==='send_task_gift_v1'&&(r.actorId!==actor||r.recipientId!==intent.params.p_recipient||r.outcome!=='sent'||r.quantity!==intent.params.p_quantity||r.paidGiftTargetsCounted!==false))||(intent.rpc==='redeem_task_gift_v1'&&(r.actorId!==actor||r.outcome!=='redeemed'||r.definitionRevision!==intent.params.p_definition_revision||r.programRevision!==intent.params.p_program_revision||r.paidGiftTargetsCounted!==false))||(intent.rpc==='adjust_owner_task_gift_stock_v1'&&(r.targetId!==intent.params.p_target||r.delta!==intent.params.p_delta||r.definitionRevision!==intent.params.p_definition_revision||r.expectedStockRevision!==intent.params.p_stock_revision||r.currencyIssued!==false)))throw Error('Receipt could not be confirmed. Retry the saved request.');
  await storage.removeItem(key);return r;
 }
 async function locked(action){if(busy)throw Error('A Task request is already pending');busy=true;try{return await action();}finally{busy=false;}}
 return {pending:read,send:(rpc,params)=>locked(async()=>{if(!names.has(rpc))throw Error('Unsupported Task command');if(await read())throw Error('Resolve the saved Task request first');if(!isCurrent())throw Error('Account or page changed');const intent={actor,environment,rpc,params:{...params,p_request:uuid(newId())}};await storage.setItem(key,JSON.stringify(intent));if(JSON.stringify(await read())!==JSON.stringify(intent))throw Error('Could not safely save request');return execute(intent);}),retry:()=>locked(async()=>{const intent=await read();if(!intent)throw Error('No saved Task request');return execute(intent);})};
}
