const keys=Object.freeze(['roulette','jackpot','sun_moon','tiger_pick','buffalo_charge','burst_crystal','draw_guess','snake_ladder','lion_tiger','royal_battle','domino','jackaroo','color_cards','marble_race','trick_cards']);
const official=new Set(['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co']);
export function validatePracticeRows(data){
 if(!Array.isArray(data)||data.length!==keys.length||new Set(data.map(x=>x?.key)).size!==keys.length||!data.every(r=>keys.includes(r?.key)&&typeof r.name==='string'&&typeof r.active==='boolean'&&typeof r.status==='string'&&typeof r.enabled==='boolean'&&Number.isSafeInteger(r.revision)&&r.revision>=0&&r.wallet===false&&(!r.enabled||r.revision>0)))throw Error('Unverified game policy');
 return data;
}
export function practiceSaveArgs(row,enabled,reason){
 const why=typeof reason==='string'?reason.trim():'';
 if(!row||!keys.includes(row.key)||row.active!==true||row.status!=='coming'||row.wallet!==false||!Number.isSafeInteger(row.revision)||row.revision<0||typeof enabled!=='boolean'||enabled===row.enabled||why.length<5||why.length>500)throw Error('Invalid or unchanged game policy');
 return {p_key:row.key,p_enabled:enabled,p_revision:row.revision,p_reason:why};
}
export function practiceReceiptMatches(r,args){return r?.key===args.p_key&&r.enabled===args.p_enabled&&r.revision===args.p_revision+1&&r.wallet===false;}
export async function showRemainingPracticeControls({client,document,isCurrent=()=>true,deadlineMs=15000}){
 if(!official.has(client?.supabaseUrl)||!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Official scoped backend required');
 document.querySelectorAll('[data-scoped-inspection]').forEach(d=>d.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),list=E('div'),status=E('p'),reload=E('button','Reload saved controls'),close=E('button','Close');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Remaining game practice controls');shell.className='dialog-card'; status.setAttribute('role','status');reload.type=close.type='button';
 shell.append(E('h3','Original practice games'),E('p','15 controls for 16 remaining catalog records (UNO-style is an alias of original Color Drop). Local practice only: computer or same-device play as supported. These switches cannot enable wallet, paid play, or online multiplayer.'),E('p','Keep switches OFF until the combined app and phone tests are accepted.'),list,status,reload,close);
 dialog.append(shell);document.body.append(dialog);
 let alive=true,busy=false,actor=null,subscription=null,rows=[],needsRead=true,controller=null;
 const current=()=>alive&&isCurrent();
 const retire=()=>{if(!alive)return;alive=false;controller?.abort();subscription?.unsubscribe?.();dialog.remove();};
 dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});close.onclick=()=>dialog.close();
 const session=async()=>{const r=await client.auth.getSession(),s=r.data?.session;if(!current()||r.error||!s?.access_token||!s.user?.id||actor&&actor!==s.user.id)throw Error('Account changed');actor=s.user.id;if(!subscription)subscription=client.auth.onAuthStateChange((_e,s2)=>{if(s2?.user?.id!==actor)dialog.close();})?.data?.subscription;return s;};
 async function task(fn){
  if(!current()||busy)return;
  busy=true;reload.disabled=true;render();
  controller=new AbortController();let timer,token=controller;
  const check=()=>{if(!current()||token.signal.aborted)throw Error('Request retired');};
  const rpc=async(name,args={})=>{const s=await session();check();let req=client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);if(typeof req.abortSignal==='function')req=req.abortSignal(token.signal);const out=await req;check();await session();check();if(out.error)throw Error(out.error.message||'Server rejected request');return out.data;};
  try{
   await Promise.race([fn(rpc,check),new Promise((_,reject)=>timer=setTimeout(()=>{token.abort();reject(Error('Request timed out'));},deadlineMs))]);
  }catch(e){needsRead=true;rows=[];if(current())status.textContent='Outcome not verified. Reload saved controls before any change.';}
  finally{clearTimeout(timer);if(controller===token)controller=null;busy=false;if(current()){reload.disabled=false;render();}else retire();}
 }
 function render(){
  list.replaceChildren();
  for(const row of rows){
   const form=E('form'),title=E('h4',row.name+(row.key==='color_cards'?' (Color Drop / UNO-style alias)':'')),state=E('p','Saved practice: '+(row.enabled?'ON':'OFF')+' · Revision '+row.revision+' · Catalog '+row.status),label=E('label','Enable local practice '),enabled=E('input'),reason=E('textarea'),save=E('button','Save this game');
   enabled.type='checkbox';enabled.checked=row.enabled; label.append(enabled);reason.placeholder='Audit reason (5–500 characters)';reason.maxLength=500;save.type='submit';
   const locked=busy||needsRead||row.status!=='coming'||!row.active;enabled.disabled=reason.disabled=save.disabled=locked;
   form.append(title,state,label,reason,save);
   form.onsubmit=e=>{e.preventDefault();if(locked||busy||needsRead||!current())return;let args;try{args=practiceSaveArgs(row,enabled.checked,reason.value);}catch(err){status.textContent=err.message;return;}needsRead=true;status.textContent='Saving and verifying…';
    void task(async(rpc,check)=>{
     const receipt=await rpc('owner_remaining_practice_save_v1',args);check();if(!practiceReceiptMatches(receipt,args))throw Error('Receipt mismatch');
     const fetched=validatePracticeRows(await rpc('owner_remaining_practice_load_v1'));check();const next=fetched.find(x=>x.key===args.p_key);if(!next||next.enabled!==args.p_enabled||next.revision!==receipt.revision)throw Error('Readback mismatch');
     rows=fetched;needsRead=false;status.textContent='Saved game control verified.';
    });
   };
   list.append(form);
  }
 }
 const read=()=>{needsRead=true;status.textContent='Loading saved game controls…';void task(async(rpc,check)=>{const fetched=validatePracticeRows(await rpc('owner_remaining_practice_load_v1'));check();rows=fetched;needsRead=false;status.textContent='Saved controls loaded. No settings changed.';});};
 reload.onclick=read;dialog.showModal();read();
}
