const keys=['mic_number_pk','vote_poll'];
const official=new Set(['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co']);
export function socialPolicies(rows){
 if(!Array.isArray(rows)||rows.length!==2||new Set(rows.map(x=>x?.key)).size!==2||!rows.every(x=>keys.includes(x?.key)&&typeof x.name==='string'&&typeof x.active==='boolean'&&typeof x.status==='string'&&typeof x.enabled==='boolean'&&typeof x.configured==='boolean'&&Number.isInteger(x.revision)&&x.revision>=0&&Number.isInteger(x.duration)&&x.duration>=30&&x.duration<=300&&x.wallet===false&&(!x.enabled||x.configured)))throw Error('Unverified room game policy');
 return rows;
}
export function socialSaveArgs(row,enabled,duration,reason){
 const why=String(reason??'').trim(),d=Number(duration);
 if(!row||!keys.includes(row.key)||row.active!==true||row.status!=='coming'||row.wallet!==false||typeof enabled!=='boolean'||!Number.isInteger(d)||d<30||d>300||!Number.isInteger(row.revision)||row.revision<0||why.length<5||why.length>500||enabled===row.configured&&d===row.duration)throw Error('Choose a changed policy, 30–300 seconds and an audit reason.');
 return {p_game:row.key,p_enabled:enabled,p_duration:d,p_revision:row.revision,p_reason:why};
}
export function socialReceipt(r,a){return r?.key===a.p_game&&r?.configured===a.p_enabled&&r.duration===a.p_duration&&r.revision===a.p_revision+1&&r.wallet===false;}
export async function showRoomSocialControls({client,document,isCurrent=()=>true,deadlineMs=15000}){
 if(!official.has(client?.supabaseUrl)||!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Official scoped backend required');
 document.querySelectorAll('[data-scoped-inspection]').forEach(d=>d.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),list=E('div'),history=E('div'),status=E('p'),reload=E('button','Reload server controls'),close=E('button','Close');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Room multiplayer controls');shell.className='dialog-card';status.setAttribute('role','status');reload.type=close.type='button';
 shell.append(E('h3','Room Vote & Mic Number PK'),E('p','Non-wallet room multiplayer. Set game switch and server-controlled round duration. Disabling cancels active rounds; a saved duration applies to new rounds only. Keep OFF until the combined phone tests pass.'),list,status,reload,E('h4','Latest 50 round records'),history,close);
 dialog.append(shell);document.body.append(dialog);
 let alive=true,busy=false,actor=null,subscription=null,rows=[],needsRead=true,controller=null;
 const current=()=>alive&&isCurrent(),retire=()=>{if(!alive)return;alive=false;controller?.abort();subscription?.unsubscribe?.();dialog.remove();};
 dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});close.onclick=()=>dialog.close();
 const session=async()=>{const r=await client.auth.getSession(),s=r.data?.session;if(!current()||r.error||!s?.access_token||!s.user?.id||actor&&actor!==s.user.id)throw Error('Account changed');actor=s.user.id;if(!subscription)subscription=client.auth.onAuthStateChange((_e,s2)=>{if(s2?.user?.id!==actor)dialog.close();})?.data?.subscription;return s;};
 async function task(fn){
  if(!current()||busy)return;
  busy=true;reload.disabled=true;render();
  const token=controller=new AbortController();let timer;
  const check=()=>{if(!current()||token.signal.aborted)throw Error('Request retired');};
  const rpc=async(name,args={})=>{const s=await session();check();let req=client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);if(typeof req.abortSignal==='function')req=req.abortSignal(token.signal);const out=await req;check();await session();check();if(out.error)throw Error(out.error.message||'Server rejected request');return out.data;};
  try{await Promise.race([fn(rpc,check),new Promise((_,reject)=>timer=setTimeout(()=>{token.abort();reject(Error('Request timed out'));},deadlineMs))]);}
  catch{needsRead=true;rows=[];if(current()){history.replaceChildren();status.textContent='Outcome not verified. Reload before making another change.';}}
  finally{clearTimeout(timer);if(controller===token)controller=null;busy=false;if(current()){reload.disabled=false;render();}else retire();}
 }
 function displayHistory(data){
  if(!Array.isArray(data)||data.length>50||!data.every(r=>keys.includes(r?.game)&&['open','settled','cancelled'].includes(r.status)&&typeof r.id==='string'&&typeof r.room_id==='string'&&Number.isFinite(Date.parse(r.created_at))))throw Error('Unverified room game history');
  history.replaceChildren();
  if(!data.length)history.append(E('p','No round records yet.'));
  for(const r of data)history.append(E('p',r.game+' · '+r.status+' · '+r.created_at+' · Room '+r.room_id+' · Round '+r.id+' · '+JSON.stringify(r.result)));
 }
 function render(){
  list.replaceChildren();
  for(const row of rows){
   const form=E('form'),title=E('h4',row.name),state=E('p','Configured '+(row.configured?'ON':'OFF')+' · Effective '+(row.enabled?'ON':'OFF')+' · Revision '+row.revision+' · Catalog '+row.status),label=E('label','Enable online room game '),enabled=E('input'),durationLabel=E('label','Round duration (seconds) '),duration=E('input'),reason=E('textarea'),save=E('button','Save this game');
   enabled.type='checkbox';enabled.checked=row.configured;label.append(enabled);duration.type='number';duration.min='30';duration.max='300';duration.step='1';duration.value=String(row.duration);durationLabel.append(duration);
   reason.placeholder='Audit reason (5–500 characters)';reason.maxLength=500;save.type='submit';
   const locked=busy||needsRead||row.status!=='coming'||!row.active;enabled.disabled=duration.disabled=reason.disabled=save.disabled=locked;
   form.append(title,state,label,durationLabel,reason,save);
   form.onsubmit=e=>{e.preventDefault();if(locked||busy||needsRead||!current())return;let args;try{args=socialSaveArgs(row,enabled.checked,duration.value,reason.value);}catch(err){status.textContent=err.message;return;}needsRead=true;status.textContent='Saving and verifying…';
    void task(async(rpc,check)=>{const receipt=await rpc('owner_room_social_save_v1',args);check();if(!socialReceipt(receipt,args))throw Error('Receipt mismatch');const fetched=socialPolicies(await rpc('owner_room_social_load_v1'));check();if(!socialReceipt(fetched.find(x=>x.key===args.p_game),args))throw Error('Readback mismatch');displayHistory(await rpc('owner_room_social_history_v1'));check();rows=fetched;needsRead=false;status.textContent='Saved control verified.';});
   };
   list.append(form);
  }
 }
 const read=()=>{needsRead=true;status.textContent='Loading controls and round history…';void task(async(rpc,check)=>{const fetched=socialPolicies(await rpc('owner_room_social_load_v1'));check();displayHistory(await rpc('owner_room_social_history_v1'));check();rows=fetched;needsRead=false;status.textContent='Saved controls loaded. No settings changed.';});};
 reload.onclick=read;dialog.showModal();read();
}
