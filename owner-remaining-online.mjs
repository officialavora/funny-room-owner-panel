const keys=['roulette','jackpot','sun_moon','tiger_pick','buffalo_charge','burst_crystal','draw_guess','snake_ladder','lion_tiger','royal_battle','domino','jackaroo','color_cards','marble_race','trick_cards','ludo','dragon_tiger','crash_rush','pool'];
const expectedModes=Object.freeze({ludo:{classic2:2,classic4:4,quick2:2,quick4:4,master2:2,master4:4},dragon_tiger:{duel:2,table4:4,table8:8},crash_rush:{duel:2,table4:4},pool:{eightball:2}});
const modeLabel={classic2:'Classic · 2',classic4:'Classic · 4',quick2:'Quick · 2',quick4:'Quick · 4',master2:'Master · 2',master4:'Master · 4',duel:'Duel · 2',table4:'Table · 4',table8:'Table · 8',eightball:'8 Ball · 2'};
export function modeReadback(row){
 if(row?.modes===undefined)return null; // older upstream rollout: never invent modes
 const actual=row.modes, expected=expectedModes[row.key]??{};
 if(!actual||typeof actual!=='object'||Array.isArray(actual)||Object.keys(actual).length!==Object.keys(expected).length||!Object.entries(expected).every(([k,cap])=>actual[k]===cap))throw Error('Unverified game mode catalogue');
 return Object.keys(expected).map(k=>modeLabel[k]);
}
const official=new Set(['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co']);
export function onlinePolicies(rows){
 if(!Array.isArray(rows)||![15,19].includes(rows.length)||new Set(rows.map(x=>x?.key)).size!==rows.length||!keys.slice(0,15).every(k=>rows.some(r=>r?.key===k))||!rows.every(x=>keys.includes(x?.key)&&typeof x.name==='string'&&typeof x.active==='boolean'&&typeof x.status==='string'&&typeof x.enabled==='boolean'&&typeof x.configured==='boolean'&&Number.isInteger(x.revision)&&x.revision>=0&&Number.isInteger(x.timeout)&&x.timeout>=120&&x.timeout<=1800&&x.wallet===false&&(!x.enabled||x.configured)))throw Error('Unverified room game policy');
 for(const row of rows)modeReadback(row);
 return rows;
}
export function onlineSaveArgs(row,enabled,timeout,reason){
 const why=String(reason??'').trim(),d=Number(timeout);
 if(!row||!keys.includes(row.key)||row.active!==true||row.status!=='coming'||row.wallet!==false||typeof enabled!=='boolean'||!Number.isInteger(d)||d<120||d>1800||!Number.isInteger(row.revision)||row.revision<0||why.length<8||why.length>500||enabled===row.configured&&d===row.timeout)throw Error('Choose a changed policy, 120–1800 seconds and an audit reason.');
 return {p_game:row.key,p_enabled:enabled,p_timeout:d,p_revision:row.revision,p_reason:why};
}
export function onlineReceipt(r,a){return r?.key===a.p_game&&r?.configured===a.p_enabled&&r.timeout===a.p_timeout&&r.revision===a.p_revision+1&&r.wallet===false;}
export async function showRemainingOnlineControls({client,document,isCurrent=()=>true,deadlineMs=15000}){
 if(!official.has(client?.supabaseUrl)||!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Official scoped backend required');
 document.querySelectorAll('[data-scoped-inspection]').forEach(d=>d.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),list=E('div'),history=E('div'),status=E('p'),reload=E('button','Reload server controls'),close=E('button','Close');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Room multiplayer controls');shell.className='dialog-card';status.setAttribute('role','status');reload.type=close.type='button';
 shell.append(E('h3','Original free room multiplayer'),E('p','Original free room games (19 catalog controls after server update). Configure each switch and absolute match timeout. Disabling ends active matches; a saved timeout applies only to new matches. The Color Drop alias shares one policy. Keep OFF until combined phone tests pass. No wallet.'),list,status,reload,E('h4','Latest 50 match records'),history,close);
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
  if(!Array.isArray(data)||data.length>50||!data.every(r=>keys.includes(r?.game)&&['lobby','playing','finished'].includes(r.phase)&&typeof r.id==='string'&&typeof r.room_id==='string'&&Number.isFinite(Date.parse(r.created_at))))throw Error('Unverified room game history');
  history.replaceChildren();
  if(!data.length)history.append(E('p','No round records yet.'));
  for(const r of data)history.append(E('p',r.game+(r.mode?' · '+String(modeLabel[r.mode]||r.mode):'')+' · '+r.phase+' · '+r.created_at+' · Room '+r.room_id+' · Round '+r.id+' · '+String(r.reason||'')));
 }
 function render(){
  list.replaceChildren();
  for(const row of rows){
   const form=E('form'),title=E('h4',row.name),state=E('p','Configured '+(row.configured?'ON':'OFF')+' · Effective '+(row.enabled?'ON':'OFF')+' · Revision '+row.revision+' · Catalog '+row.status),label=E('label','Enable online room game '),enabled=E('input'),timeoutLabel=E('label','Match timeout (seconds) '),timeout=E('input'),reason=E('textarea'),save=E('button','Save this game');
   enabled.type='checkbox';enabled.checked=row.configured;label.append(enabled);timeout.type='number';timeout.min='120';timeout.max='1800';timeout.step='1';timeout.value=String(row.timeout);timeoutLabel.append(timeout);
   reason.placeholder='Audit reason (8–500 characters)';reason.maxLength=500;save.type='submit';
   const locked=busy||needsRead||row.status!=='coming'||!row.active;enabled.disabled=timeout.disabled=reason.disabled=save.disabled=locked;
   form.append(title,state);const modes=modeReadback(row);if(modes?.length)form.append(E('p','Server-admitted modes: '+modes.join(' | ')+' · One game-level switch covers these modes.'));else if(expectedModes[row.key])form.append(E('p','Server mode inventory unavailable; reload after backend update.'));form.append(label,timeoutLabel,reason,save);
   form.onsubmit=e=>{e.preventDefault();if(locked||busy||needsRead||!current())return;let args;try{args=onlineSaveArgs(row,enabled.checked,timeout.value,reason.value);}catch(err){status.textContent=err.message;return;}needsRead=true;status.textContent='Saving and verifying…';
    void task(async(rpc,check)=>{const receipt=await rpc('owner_remaining_online_save_v1',args);check();if(!onlineReceipt(receipt,args))throw Error('Receipt mismatch');const fetched=onlinePolicies(await rpc('owner_remaining_online_load_v1'));check();if(!onlineReceipt(fetched.find(x=>x.key===args.p_game),args))throw Error('Readback mismatch');displayHistory(await rpc('owner_remaining_online_history_v1'));check();rows=fetched;needsRead=false;status.textContent='Saved control verified.';});
   };
   list.append(form);
  }
 }
 const read=()=>{needsRead=true;status.textContent='Loading controls and round history…';void task(async(rpc,check)=>{const fetched=onlinePolicies(await rpc('owner_remaining_online_load_v1'));check();displayHistory(await rpc('owner_remaining_online_history_v1'));check();rows=fetched;needsRead=false;status.textContent='Saved controls loaded. No settings changed.';});};
 reload.onclick=read;dialog.showModal();read();
}
