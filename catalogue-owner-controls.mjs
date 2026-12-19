import {scopedOwnerDialog,exactUuid} from './scoped-owner-dialog.mjs';
export const CATALOGUE_ACTIONS=Object.freeze({reward:['grant','reverse'],vanity:['create','reserve','assign','transfer','freeze','unfreeze','revoke','extend','permanent','restore','import']});
const integer=(v,min,max)=>/^[0-9]+$/.test(v)&&Number.isSafeInteger(Number(v))&&Number(v)>=min&&Number(v)<=max;
export function cataloguePayload(mode,v){
 if(!CATALOGUE_ACTIONS[mode]?.includes(v.action))throw Error('Choose a supported action');
 const action=mode+'.'+v.action,payload={};
 if(!['vanity.create','vanity.reserve','vanity.import','reward.reverse'].includes(action)){if(!integer(v.publicId,1,Number.MAX_SAFE_INTEGER))throw Error('Enter the permanent target ID');payload.public_id=Number(v.publicId);}
 if(action==='reward.reverse'){if(!exactUuid(v.grantId))throw Error('Enter the recorded grant ID');payload.grant_id=v.grantId;}
 else if(action==='reward.grant'){
  if(!['coins','diamonds','vip','frame','profile_frame','room_frame','seat_frame','entry','entry_effect','bubble','chat_bubble','badge','vehicle','cosmetic','room_theme','nameplate','noble','medal'].includes(v.kind)||!integer(v.quantity,1,Number.MAX_SAFE_INTEGER)||v.kind!=='vip'&&!integer(v.seconds,1,2147483647))throw Error('Enter a valid reward, positive quantity and duration');
  payload.kind=v.kind;payload.code=v.code.trim();payload.quantity=Number(v.quantity);payload.duration_seconds=v.kind==='vip'?null:Number(v.seconds);payload.permanent=v.kind==='vip'?false:v.permanent===true;
 }else if(action==='vanity.import'){
  const ids=v.ids.split(',').map(x=>x.trim());if(ids.length<1||ids.length>100||ids.some(x=>!integer(x,1,99999))||new Set(ids.map(Number)).size!==ids.length)throw Error('Enter 1–100 distinct IDs from 1 to 99999, separated by commas');payload.ids=ids.map(Number);payload.protected=v.protected===true;
 }else{
  if(!integer(v.vanityId,1,99999))throw Error('Enter a unique ID from 1 to 99999');payload.vanity_id=Number(v.vanityId);
  if(action==='vanity.transfer'){if(!integer(v.newPublicId,1,Number.MAX_SAFE_INTEGER)||v.newPublicId===v.publicId)throw Error('Enter a different destination permanent ID');payload.new_public_id=Number(v.newPublicId);}
  if(['vanity.assign','vanity.extend'].includes(action)){const expiry=v.expiry?Date.parse(v.expiry):null;if(action==='vanity.extend'&&expiry===null||expiry!==null&&(!Number.isFinite(expiry)||expiry<=Date.now()))throw Error('Choose a future expiry');payload.ends_at=expiry===null?null:new Date(expiry).toISOString();}
 }
 return{action,payload};
}
export async function showCatalogueControls({client,document,mode,isCurrent=()=>true,deadlineMs=15000,uuid=()=>globalThis.crypto.randomUUID()}){
 if(!CATALOGUE_ACTIONS[mode])throw Error('Invalid catalogue');
 const d=scopedOwnerDialog({client,document,isCurrent,deadlineMs,title:mode==='reward'?'Manual reward controls':'Unique ID controls',allowed:['owner_prepare_catalogue_action_v1','owner_execute_catalogue_action_v1','owner_load_catalogue_operation_v1','owner_load_vanity_inventory','owner_reward_operation_history']}),{E}=d,form=E('form'),inputs={},labels={action:'Action',publicId:'Target permanent ID',kind:'Reward type',code:'Catalogue code (for artwork rewards)',quantity:'Quantity / amount',seconds:'Duration in seconds (1–2147483647)',permanent:'Permanent reward',grantId:'Recorded reward grant ID',vanityId:'Unique ID (1–99999)',newPublicId:'New owner permanent ID',expiry:'Expiry (blank assignment = permanent)',ids:'Inventory IDs, comma separated',protected:'Protect imported inventory',reason:'Audit reason (5–500 characters)'};
 const keys=mode==='reward'?['action','publicId','kind','code','quantity','seconds','permanent','grantId','reason']:['action','publicId','vanityId','newPublicId','expiry','ids','protected','reason'];
 const holders={};for(const key of keys){const input=E(['action','kind'].includes(key)?'select':key==='reason'?'textarea':'input');input.name=key;
  if(['action','kind'].includes(key))for(const value of key==='action'?CATALOGUE_ACTIONS[mode]:['coins','diamonds','vip','frame','profile_frame','room_frame','seat_frame','entry','entry_effect','bubble','chat_bubble','badge','vehicle','cosmetic','room_theme','nameplate','noble','medal']){const option=E('option',value==='vip'?'VIP reward points (keeps earned VIP)':value.replaceAll('_',' '));option.value=value;input.append(option);}
  if(['permanent','protected'].includes(key))input.type='checkbox';if(key==='expiry')input.type='datetime-local';if(key==='reason')input.maxLength=500;
  inputs[key]=input;holders[key]=d.field(labels[key],input);form.append(holders[key]);
 }
 const preview=E('button','Prepare and review');preview.type='submit';form.append(preview);
 const details=E('pre'),confirmation=E('input'),apply=d.button('Apply reviewed operation'),restart=d.button('Start new operation'),lookup=E('input'),resolve=d.button('Load recorded operation'),history=d.button(mode==='vanity'?'Load unique ID inventory':'Load reward operation history');
 confirmation.name='confirmation';lookup.name='lookup';lookup.placeholder='Operation UUID';let reviewed=null,locked=false,operationId=null;
 const clear=()=>{reviewed=null;confirmation.value='';details.textContent='';apply.disabled=true;};
 function relevant(){const a=inputs.action.value;for(const [key,holder]of Object.entries(holders)){holder.hidden=mode==='reward'?(a==='reverse'?!['action','grantId','reason'].includes(key):key==='grantId'||inputs.kind.value==='vip'&&['seconds','permanent'].includes(key)):key==='newPublicId'?a!=='transfer':key==='expiry'?!['assign','extend'].includes(a):key==='ids'||key==='protected'?a!=='import':key==='vanityId'?a==='import':key==='publicId'?['create','reserve','import'].includes(a):false;holder.style.display=holder.hidden?'none':'';}}
 const disable=busy=>{for(const input of [...Object.values(inputs),preview,confirmation,restart,history])input.disabled=busy||locked;apply.disabled=busy||locked||!reviewed;lookup.disabled=busy;resolve.disabled=busy;};
 d.onBusy=disable;inputs.action.onchange=()=>{clear();relevant();};form.oninput=clear;if(inputs.kind)inputs.kind.onchange=()=>{clear();relevant();};relevant();disable(false);
 restart.onclick=()=>{clear();d.status.textContent='Prepare the next operation.';};
 resolve.onclick=async()=>{if(d.busy||!exactUuid(lookup.value.trim()))return;const row=await d.run('owner_load_catalogue_operation_v1',{p_operation_id:lookup.value.trim()});if(!d.current()||!row)return;details.textContent=JSON.stringify(row,null,2);d.status.textContent='Recorded server state loaded. No operation executed.';};
 history.onclick=async()=>{const row=await d.run(mode==='vanity'?'owner_load_vanity_inventory':'owner_reward_operation_history',mode==='vanity'?{p_states:null,p_search:null,p_limit:50,p_offset:0}:{p_limit:50});if(d.current()&&row!==undefined){details.textContent=JSON.stringify(row,null,2);d.status.textContent='Recorded catalogue/history loaded.';}};
 form.onsubmit=async event=>{
  event.preventDefault();if(d.busy||locked||!d.current())return;clear();let request;
  try{const values=Object.fromEntries(Object.entries(inputs).map(([key,input])=>[key,input.type==='checkbox'?input.checked:input.value.trim()]));request=cataloguePayload(mode,values);if(values.reason.length<5||values.reason.length>500)throw Error('Enter an audit reason of 5–500 characters');request.reason=values.reason;request.id=uuid();if(!exactUuid(request.id))throw Error('Secure request ID unavailable');}catch(e){d.status.textContent=e.message;return;}
  const row=await d.run('owner_prepare_catalogue_action_v1',{p_action:request.action,p_payload:request.payload,p_reason:request.reason,p_request_id:request.id},true);
  if(!d.current()||!row)return;
  if(!exactUuid(row.operation_id)||row.status!=='prepared'||row.action!==request.action||(!row.payload||Object.keys(row.payload).length!==Object.keys(request.payload).length||!Object.keys(request.payload).every(k=>JSON.stringify(row.payload[k])===JSON.stringify(request.payload[k])))||row.confirmation!=='APPLY '+row.operation_id){d.status.textContent='Preview could not be verified. Prepare a new operation before applying.';return;}
  reviewed=row;operationId=row.operation_id;lookup.value=operationId;details.textContent=JSON.stringify({operation_id:operationId,action:row.action,payload:row.payload,before:row.before,expires_at:row.expires_at},null,2);disable(false);d.status.textContent='Review the operation. Type '+row.confirmation+' to apply.';
 };
 apply.onclick=async()=>{
  if(d.busy||locked||!reviewed||!d.current())return;if(confirmation.value.trim()!==reviewed.confirmation){d.status.textContent='Enter the exact APPLY confirmation shown above.';return;}
  const row=reviewed;reviewed=null;locked=true;disable(false);
  const saved=await d.run('owner_execute_catalogue_action_v1',{p_operation_id:row.operation_id,p_confirmation:confirmation.value.trim()},true);
  if(!d.current())return;
  if(saved?.operation_id!==operationId||saved.status!=='completed'){d.status.textContent='Outcome needs review. Load recorded operation '+operationId+' before another action.';if(saved!==undefined)details.textContent=JSON.stringify(saved,null,2);return;}
  details.textContent=JSON.stringify(saved,null,2);d.status.textContent='Operation completed and recorded. Operation ID: '+operationId;
 };
 d.shell.append(E('p','Founder controls use a server-bound preview and a separate confirmation. Unique IDs do not change the permanent public ID. Expiry and protected targets are checked by the server.'),form,details,d.field('Confirmation',confirmation),apply,restart,d.field('Recorded operation ID',lookup),resolve,history);d.finish();
}
