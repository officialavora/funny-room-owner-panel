// Existing Room Emoji page: isolated Founder presence-cue controls; no media or financial writes.
const LOAD='owner_load_room_presence_cues_v1',SAVE='owner_save_room_presence_cues_v1';
const pendingByScope=new Map();
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const exactBool=x=>typeof x==='boolean';
export function parseRoomScope(value){
 const s=String(value??'').trim();
 if(!s)return null;
 if(!/^[1-9][0-9]{0,15}$/.test(s)||!Number.isSafeInteger(Number(s)))throw Error('Enter a valid positive room public ID.');
 return Number(s);
}
export function parseCuePolicy(data,room){
 const keys=['schema','scope','room_public_id','revision','inherit','doorbell_enabled','exit_cry_enabled','effective_doorbell','effective_exit_cry'];
 if(!data||typeof data!=='object'||Array.isArray(data)||!keys.every(k=>own(data,k))||data.schema!==1||
 data.scope!==(room===null?'global':'room')||data.room_public_id!==room||
 !Number.isSafeInteger(data.revision)||data.revision<0||(room===null&&data.revision<1)||
 !keys.slice(4).every(k=>exactBool(data[k]))||(room===null&&data.inherit)||
 (data.revision===0&&(!data.inherit||data.doorbell_enabled||data.exit_cry_enabled))||
 (!data.inherit&&(data.effective_doorbell!==data.doorbell_enabled||data.effective_exit_cry!==data.exit_cry_enabled)))throw Error('Invalid presence cue policy. Refresh before changing anything.');
 return Object.freeze(Object.fromEntries(keys.map(k=>[k,data[k]])));
}
export function makeCueSave(policy,draft){
 if(!policy||!draft||![draft.inherit,draft.doorbell_enabled,draft.exit_cry_enabled].every(exactBool)||policy.room_public_id===null&&draft.inherit)throw Error('Invalid presence cue draft.');
 return {p_room_public_id:policy.room_public_id,p_expected_revision:policy.revision,p_inherit:draft.inherit,p_doorbell_enabled:draft.inherit?false:draft.doorbell_enabled,p_exit_cry_enabled:draft.inherit?false:draft.exit_cry_enabled};
}
export function matchesCueReceipt(receipt,request){
 return receipt.revision===request.p_expected_revision+1&&receipt.room_public_id===request.p_room_public_id&&receipt.inherit===request.p_inherit&&receipt.doorbell_enabled===request.p_doorbell_enabled&&receipt.exit_cry_enabled===request.p_exit_cry_enabled;
}
export async function showRoomPresenceCueControl({root,client,isCurrent,actor,environment,toast=()=>{}}){
 const active=()=>root.isConnected&&isCurrent()&&!!actor&&['production','staging'].includes(environment);
 if(!active())return;
 let currentPolicy=null,busy=false,sequence=0;
 root.innerHTML='<section class="card section"><h3>Automatic room entry & exit sounds</h3><p>Doorbell plays only on a real room entry; Baby Cry only on a real room exit. These switches are separate from manual room emojis and the existing room Entry Sounds master setting.</p><label>Scope <input id="cueRoomId" inputmode="numeric" placeholder="Blank = global; or enter room public ID"></label><div class="actions"><button type="button" class="mini" id="cueLoad">Load scope / Refresh</button></div><p id="cueStatus" role="status">Loading authoritative policy…</p><form id="cueForm"><label><input type="checkbox" id="cueInherit" disabled> Inherit global settings (room scope only)</label><label><input type="checkbox" id="cueDoorbell" disabled> Doorbell on real entry</label><label><input type="checkbox" id="cueExit" disabled> Baby Cry on real exit</label><p id="cueEffective"></p><button type="submit" class="primary" id="cueSave" disabled>Save cue settings</button></form><p>Manual Ambulance, Police, Alert and Buzzer use separate Room Emoji catalogue entries (ambulance_cue, police_cue, alert_alarm_cue, button_buzzer_cue) when configured. Their own Active / Archive controls remain in the catalogue below. No manual entry is created here.</p></section>';
 const $=id=>root.querySelector('#'+id),scope=$('cueRoomId'),status=$('cueStatus'),form=$('cueForm'),inherit=$('cueInherit'),door=$('cueDoorbell'),exit=$('cueExit'),effective=$('cueEffective'),save=$('cueSave'),load=$('cueLoad');
 const key=room=>environment+'|'+actor+'|'+(room===null?'global':room);
 const fail=e=>e?.message||'Cue policy unavailable';
 const setDisabled=()=>{const open=!!currentPolicy&&!busy&&active()&&!pendingByScope.has(key(currentPolicy.room_public_id));scope.disabled=busy;load.disabled=busy;inherit.disabled=!open||currentPolicy.room_public_id===null;door.disabled=!open||inherit.checked;exit.disabled=!open||inherit.checked;save.disabled=!open;};
 function scopeMatches(){try{return currentPolicy&&parseRoomScope(scope.value)===currentPolicy.room_public_id;}catch{return false;}}
 async function request(name,args){
  if(!active()||![LOAD,SAVE].includes(name))throw Error('Account or panel scope changed.');
  const u=await client.auth.getUser();if(u.error||u.data?.user?.id!==actor||!active())throw Error('Account or panel scope changed.');
  const s=await client.auth.getSession(),session=s.data?.session;
  if(s.error||session?.user?.id!==actor||!session.access_token||!active())throw Error('Account or panel scope changed.');
  let timer;
  try{const response=await Promise.race([client.rpc(name,args).setHeader('Authorization','Bearer '+session.access_token),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Cue request timed out. Refresh to verify the result.')),12000);})]);const check=await client.auth.getUser();if(check.error||check.data?.user?.id!==actor||!active())throw Error('Account or panel scope changed.');if(response.error)throw response.error;return response.data;}finally{clearTimeout(timer);}
 }
 function show(policy){currentPolicy=policy;inherit.checked=policy.inherit;door.checked=policy.doorbell_enabled;exit.checked=policy.exit_cry_enabled;effective.textContent='Effective: Doorbell '+(policy.effective_doorbell?'ON':'OFF')+' • Baby Cry '+(policy.effective_exit_cry?'ON':'OFF')+' • Revision '+policy.revision;const p=pendingByScope.get(key(policy.room_public_id));if(p&&matchesCueReceipt(policy,p)){pendingByScope.delete(key(policy.room_public_id));status.textContent='Earlier save verified.';}else if(p){status.textContent='Earlier save unconfirmed. Editing remains blocked for this scope; refresh to verify.';}else status.textContent='Loaded '+(policy.room_public_id===null?'global policy':'room '+policy.room_public_id)+'.';setDisabled();}
 async function refresh(){if(busy||!active())return;let room;try{room=parseRoomScope(scope.value);}catch(e){currentPolicy=null;status.textContent=fail(e);setDisabled();return;}const requestId=++sequence;busy=true;currentPolicy=null;effective.textContent='';setDisabled();status.textContent='Loading authoritative policy…';try{const data=await request(LOAD,{p_room_public_id:room});if(!active()||requestId!==sequence||parseRoomScope(scope.value)!==room)return;show(parseCuePolicy(data,room));}catch(e){if(active()&&requestId===sequence){status.textContent=fail(e);toast(status.textContent,true);}}finally{busy=false;if(active())setDisabled();}}
 scope.oninput=()=>{if(!scopeMatches()){currentPolicy=null;effective.textContent='';status.textContent='Load this scope before editing.';setDisabled();}};
 inherit.onchange=setDisabled;
 load.onclick=refresh;
 form.onsubmit=async e=>{
  e.preventDefault();if(busy||!active()||!scopeMatches()||pendingByScope.has(key(currentPolicy.room_public_id)))return;
  const policy=currentPolicy;let payload;try{payload=makeCueSave(policy,{inherit:inherit.checked,doorbell_enabled:door.checked,exit_cry_enabled:exit.checked});}catch(error){status.textContent=fail(error);return;}
  if(payload.p_inherit===policy.inherit&&payload.p_doorbell_enabled===policy.doorbell_enabled&&payload.p_exit_cry_enabled===policy.exit_cry_enabled){status.textContent='No changes to save.';return;}
  const k=key(policy.room_public_id);busy=true;setDisabled();status.textContent='Saving audited cue settings…';pendingByScope.set(k,payload);
  try{const result=parseCuePolicy(await request(SAVE,payload),policy.room_public_id);if(!active())return;if(!matchesCueReceipt(result,payload))throw Error('Missing matching cue save receipt.');pendingByScope.delete(k);show(result);status.textContent='Cue policy saved and verified.';toast(status.textContent);}
  catch(error){if(['40001','42501','22023','23514','P0001'].includes(error?.code)){pendingByScope.delete(k);currentPolicy=null;}if(active()){status.textContent=pendingByScope.has(k)?'Save result unconfirmed. Refresh to verify before editing this scope again.':fail(error)+' Refresh before editing.';toast(status.textContent,true);}}
  finally{busy=false;if(active())setDisabled();}
 };
 setDisabled();await refresh();
}
