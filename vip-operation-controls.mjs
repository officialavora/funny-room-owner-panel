import {scopedOwnerDialog,exactUuid} from './scoped-owner-dialog.mjs';

export const VIP_ACTIONS=Object.freeze(['set','increment','decrement','reset','freeze','unfreeze']);
export const SVIP_ACTIONS=Object.freeze(['grant','upgrade','downgrade','extend','reduce','set_expiry','make_permanent','remove_permanent','freeze','unfreeze','revoke','restore']);
const whole=(s,min,max)=>/^[0-9]+$/.test(s)&&Number.isSafeInteger(Number(s))&&Number(s)>=min&&Number(s)<=max;
export function operationArgs(kind,values,requestId){
 if(!['vip','svip'].includes(kind)||!exactUuid(requestId))throw Error('Secure request ID unavailable');
 const actions=kind==='vip'?VIP_ACTIONS:SVIP_ACTIONS;
 if(!actions.includes(values.action)||!whole(values.publicId,1,Number.MAX_SAFE_INTEGER)||values.reason.trim().length<3||values.reason.trim().length>500)throw Error('Enter a permanent ID and a reason of 3–500 characters');
 const a={p_public_id:Number(values.publicId),p_action:values.action,p_reason:values.reason.trim(),p_request_id:requestId,p_preview:true};
 if(kind==='vip'){
  if(['set','increment','decrement'].includes(values.action)&&!whole(values.value,0,100))throw Error('VIP value must be a whole number from 0 to 100');
  return {...a,p_value:['set','increment','decrement'].includes(values.action)?Number(values.value):null,p_expected_level:null};
 }
 const tierNeeded=['grant','upgrade','downgrade','restore'].includes(values.action),daysNeeded=['extend','reduce','remove_permanent'].includes(values.action);
 if(tierNeeded&&!whole(values.tier,1,10))throw Error('Choose an SVIP tier from 1 to 10');
 if((tierNeeded||daysNeeded)&&!whole(values.days,1,36500))throw Error('Enter a positive whole duration, at most 36500 days');
 let expiry=null;
 if(values.action==='set_expiry'){const time=Date.parse(values.expiry);if(!Number.isFinite(time)||time<=Date.now())throw Error('Choose a future expiry');expiry=new Date(time).toISOString();}
 return {...a,p_tier:tierNeeded?Number(values.tier):null,p_days:tierNeeded||daysNeeded?Number(values.days):null,p_exact_expiry:expiry,p_expected_version:null};
}
export function checkedPreview(kind,row){
 if(!row||row.preview!==true||!exactUuid(row.operation_id)||!row.before||!row.after)return false;
 if(kind==='vip')return Number.isInteger(row.before.vip_level)&&row.before.vip_level>=0&&row.before.vip_level<=100&&Number.isInteger(row.after.vip_level)&&row.after.vip_level>=0&&row.after.vip_level<=100&&typeof row.before.frozen==='boolean'&&typeof row.after.frozen==='boolean';
 return Number.isSafeInteger(row.after.version)&&row.after.version>=1&&(row.before.version===undefined||Number.isSafeInteger(row.before.version)&&row.before.version>=1)&&Number.isInteger(row.after.tier)&&row.after.tier>=1&&row.after.tier<=10&&typeof row.after.status==='string';
}
export async function showVipOperation({client,document,kind,isCurrent=()=>true,deadlineMs=15000,uuid=()=>globalThis.crypto.randomUUID()}){
 if(!['vip','svip'].includes(kind))throw Error('Unsupported operation');
 const name='owner_mutate_'+kind,d=scopedOwnerDialog({client,document,title:kind.toUpperCase()+' operation',isCurrent,deadlineMs,allowed:[name]}),{E}=d;
 const form=E('form'),inputs={},actions=kind==='vip'?VIP_ACTIONS:SVIP_ACTIONS;
 for(const [key,label] of [['publicId','Permanent user ID'],['action','Action'],...(kind==='vip'?[['value','VIP value (0–100)']]:[['tier','SVIP tier (1–10)'],['days','Duration in days'],['expiry','Exact expiry (local time)']]),['reason','Audit reason']]){
  const input=E(key==='action'?'select':key==='reason'?'textarea':'input');input.name=key;
  if(key==='action')for(const action of actions){const option=E('option',action.replaceAll('_',' '));option.value=action;input.append(option);}
  if(key==='expiry')input.type='datetime-local';if(['publicId','value','tier','days'].includes(key))input.inputMode='numeric';if(key==='reason')input.maxLength=500;
  inputs[key]=input;form.append(d.field(label,input));
 }
 const preview=E('button','Preview operation');preview.type='submit';form.append(preview);
 const result=E('pre'),confirm=d.button('Apply reviewed operation'),restart=d.button('Start a new preview');confirm.disabled=true;
 let reviewed=null,locked=false;
 const disable=busy=>{for(const input of Object.values(inputs))input.disabled=busy||locked;preview.disabled=busy||locked;confirm.disabled=busy||!reviewed;restart.disabled=busy||locked;};
 d.onBusy=disable;
 const clear=()=>{reviewed=null;result.textContent='';confirm.disabled=true;};form.oninput=clear;form.onchange=clear;
 restart.onclick=()=>{clear();d.status.textContent='Enter the next operation and preview it.';};
 form.onsubmit=async event=>{
  event.preventDefault();if(d.busy||locked||!d.current())return;clear();
  let args;try{args=operationArgs(kind,Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value.trim()])),uuid());}catch(e){d.status.textContent=e.message;return;}
  const row=await d.run(name,args,true);if(!d.current()||row===undefined)return;
  if(!checkedPreview(kind,row)||row.action!==args.p_action){d.status.textContent='Preview could not be verified. No apply action is available.';return;}
  reviewed={args,row};result.textContent=JSON.stringify({before:row.before,after:row.after},null,2);disable(false);d.status.textContent='Preview recorded. Review the before and after values, then apply.';
 };
 confirm.onclick=async()=>{
  if(d.busy||locked||!reviewed||!d.current())return;
  const {args,row}=reviewed;let requestId;try{requestId=uuid();if(!exactUuid(requestId)||requestId===args.p_request_id)throw Error();}catch{d.status.textContent='A new secure request ID is required.';return;}
  locked=true;reviewed=null;disable(false);
  const commit={...args,p_request_id:requestId,p_preview:false,...(kind==='vip'?{p_expected_level:row.before.vip_level}:{p_expected_version:row.before.version??0})};
  const saved=await d.run(name,commit,true);if(!d.current())return;
  if(saved?.preview!==false||saved.action!==args.p_action||!exactUuid(saved.operation_id)||saved.before?.vip_level!==row.before.vip_level&&kind==='vip'||kind==='svip'&&saved.before?.version!==row.before.version){d.status.textContent='Outcome unverified. Check operation history before another action. Request ID: '+requestId;return;}
  result.textContent=JSON.stringify(saved,null,2);d.status.textContent='Operation recorded by the server. Operation ID: '+saved.operation_id;
 };
 d.shell.append(E('p','Preview uses the server’s current rules. Apply sends a separate audited request with the reviewed state guard. After applying, use operation history before starting another operation.'),form,result,confirm,restart);d.finish();
}
