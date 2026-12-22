import {gameFreeModeCopy} from './owner-game-free-mode-copy.mjs?v=20261222-mode-copy-775b359c04ce';
import {FREE_ODDS_KEYS,freeOdds} from './free-mode-odds.mjs?v=20261221-free-mode-odds';
const keys=['roulette','jackpot','sun_moon','tiger_pick','buffalo_charge','burst_crystal','draw_guess','snake_ladder','lion_tiger','royal_battle','domino','jackaroo','color_cards','marble_race','trick_cards','ludo','dragon_tiger','crash_rush','pool'];
const expectedModes=Object.freeze({ludo:{classic2:2,classic4:4,quick2:2,quick4:4,master2:2,master4:4},dragon_tiger:{duel:2,table4:4,table8:8},crash_rush:{duel:2,table4:4},pool:{eightball:2}});
const modeLabel={standard:'Standard · 2',classic2:'Classic · 2',classic4:'Classic · 4',quick2:'Quick · 2',quick4:'Quick · 4',master2:'Master · 2',master4:'Master · 4',duel:'Duel · 2',table4:'Table · 4',table8:'Table · 8',eightball:'8 Ball · 2'};
export function modeReadback(row){
 if(row?.modes===undefined)return null; // older upstream rollout: never invent modes
 const actual=row.modes, expected=expectedModes[row.key]??{};
 if(!actual||typeof actual!=='object'||Array.isArray(actual)||Object.keys(actual).length!==Object.keys(expected).length||!Object.entries(expected).every(([k,cap])=>actual[k]===cap))throw Error('Unverified game mode catalogue');
 return Object.keys(expected).map(k=>modeLabel[k]);
}
export function modeControls(row){
 if(row?.mode_controls===undefined)return null;
 const actual=row.mode_controls,expected=expectedModes[row.key]??{standard:2};
 if(!actual||typeof actual!=='object'||Array.isArray(actual)||Object.keys(actual).length!==Object.keys(expected).length||!Object.entries(expected).every(([k,cap])=>{const x=actual[k];return x?.capacity===cap&&typeof x.configured==='boolean'&&typeof x.enabled==='boolean'&&(!x.enabled||x.configured&&row.enabled===true)&&Number.isInteger(x.revision)&&x.revision>=0&&(!x.configured||x.revision>0);}))throw Error('Unverified mode controls');
 return Object.entries(expected).map(([k,cap])=>{
  const item=actual[k],chance=Object.hasOwn(FREE_ODDS_KEYS,row.key);
  if(item.odds!==undefined&&item.odds!==null&&!chance)throw Error('Unexpected skill-game odds');
  const odds=chance&&item.odds!=null?freeOdds(row.key,item.odds):null;
  return {key:k,label:modeLabel[k],capacity:cap,configured:item.configured,enabled:item.enabled,revision:item.revision,odds};
 });
}
export function modeSaveArgs(row,mode,enabled,reason){
 const current=modeControls(row)?.find(x=>x.key===mode),why=String(reason??'').trim();
 if(!current||!keys.includes(row.key)||row.active!==true||row.status!=='coming'||row.wallet!==false||typeof enabled!=='boolean'||enabled===current.configured||why.length<8||why.length>500)throw Error('Choose a changed mode and enter an audit reason.');
 return {p_game:row.key,p_mode:mode,p_enabled:enabled,p_revision:current.revision,p_reason:why};
}
export function modeReceipt(r,args,row){
 return r?.game===args.p_game&&r.mode===args.p_mode&&r.configured===args.p_enabled&&r.enabled===(args.p_enabled&&row.enabled)&&r.revision===args.p_revision+1&&r.capacity===(expectedModes[row.key]?.[args.p_mode]??2);
}
const sameWeights=(a,b)=>a!=null&&b!=null&&Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>a[k]===b[k]);
export function oddsSaveArgs(row,mode,weights,reason){
 const current=modeControls(row)?.find(x=>x.key===mode),why=String(reason??'').trim();
 if(!current?.odds||row.active!==true||row.status!=='coming'||row.wallet!==false||why.length<8||why.length>500)throw Error('Verified free chance policy and audit reason required.');
 const profile=freeOdds(row.key,{revision:current.odds.revision,weights});
 if(sameWeights(profile.weights,current.odds.weights))throw Error('Choose changed weights.');
 return {p_game:row.key,p_mode:mode,p_weights:profile.weights,p_revision:profile.revision,p_reason:why};
}
export function oddsReceipt(r,args){
 return r?.game===args.p_game&&r.mode===args.p_mode&&r.revision===args.p_revision+1&&sameWeights(r.weights,args.p_weights);
}
const oddsDescription={roulette:'Color revealed',jackpot:'Stars in chest',sun_moon:'Symbol revealed',tiger_pick:'Trail marker',buffalo_charge:'Obstacle lane (pick another lane to win)',burst_crystal:'Crystal burst threshold'};
const official=new Set(['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co']);
export function onlinePolicies(rows){
 if(!Array.isArray(rows)||![15,19].includes(rows.length)||new Set(rows.map(x=>x?.key)).size!==rows.length||!keys.slice(0,15).every(k=>rows.some(r=>r?.key===k))||!rows.every(x=>keys.includes(x?.key)&&typeof x.name==='string'&&typeof x.active==='boolean'&&typeof x.status==='string'&&typeof x.enabled==='boolean'&&typeof x.configured==='boolean'&&Number.isInteger(x.revision)&&x.revision>=0&&Number.isInteger(x.timeout)&&x.timeout>=120&&x.timeout<=1800&&x.wallet===false&&(!x.enabled||x.configured)))throw Error('Unverified room game policy');
 for(const row of rows){modeReadback(row);modeControls(row);}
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
 const dialog=E('dialog'),shell=E('div'),list=E('div'),history=E('div'),audit=E('div'),status=E('p'),reload=E('button','Reload server controls'),close=E('button','Close');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Room multiplayer controls');shell.className='dialog-card';status.setAttribute('role','status');reload.type=close.type='button';
 shell.append(E('h3','Original free room multiplayer'),E('p','Original free room games (19 catalog controls after server update). The game switch is a master gate; each individual mode has an independent switch (default OFF). Both must be ON. Disabling a mode ends only active matches of that mode. A saved timeout applies only to new matches. Six original free chance games support published fixed outcome weights. New matches pin the version for every player. Skill-game outcomes and live wallets cannot be altered here. The Color Drop alias shares one policy. Keep OFF until combined phone tests pass. No wallet.'),list,status,reload,E('h4','Latest 50 match records'),history,E('h4','Latest 50 mode and free odds changes'),audit,close);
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
  catch{needsRead=true;rows=[];if(current()){history.replaceChildren();audit.replaceChildren();status.textContent='Outcome not verified. Reload before making another change.';}}
  finally{clearTimeout(timer);if(controller===token)controller=null;busy=false;if(current()){reload.disabled=false;render();}else retire();}
 }
 function displayHistory(data){
  if(!Array.isArray(data)||data.length>50||!data.every(r=>keys.includes(r?.game)&&['lobby','playing','finished'].includes(r.phase)&&typeof r.id==='string'&&typeof r.room_id==='string'&&Number.isFinite(Date.parse(r.created_at))))throw Error('Unverified room game history');
  history.replaceChildren();
  if(!data.length)history.append(E('p','No round records yet.'));
  for(const r of data)history.append(E('p',r.game+(r.mode?' · '+String(modeLabel[r.mode]||r.mode):'')+' · '+r.phase+' · '+r.created_at+' · Room '+r.room_id+' · Round '+r.id+(Number.isInteger(r.mode_policy_revision)?' · Mode revision '+r.mode_policy_revision:'')+(Number.isInteger(r.odds?.revision)?' · Odds version '+r.odds.revision:'')+' · '+String(r.reason||'')));
 }
 async function refreshHistory(rpc,check,fetched){
  displayHistory(await rpc('owner_remaining_online_history_v1'));check();
  audit.replaceChildren();
  if(!fetched.every(r=>modeControls(r)!==null)){audit.append(E('p','Independent mode controls not yet available on this server.'));return;}
  const items=await rpc('owner_remaining_online_mode_audit_v1');check();
  if(!Array.isArray(items)||items.length>50||!items.every(x=>keys.includes(x?.game)&&typeof x.mode==='string'&&typeof x.reason==='string'&&(x.kind==='game.remaining_online_fixed_odds'?Object.hasOwn(FREE_ODDS_KEYS,x.game)&&!!freeOdds(x.game,x.saved):typeof x.saved?.configured==='boolean')&&Number.isInteger(x.saved.revision)&&Number.isFinite(Date.parse(x.created_at))))throw Error('Unverified mode audit');
  if(!items.length)audit.append(E('p','No mode changes yet.'));
  for(const x of items)audit.append(E('p',x.game+' · '+(modeLabel[x.mode]??x.mode)+' · '+(x.kind==='game.remaining_online_fixed_odds'?'Odds '+JSON.stringify(x.saved.weights):(x.saved.configured?'ON':'OFF'))+' · Revision '+x.saved.revision+' · '+x.created_at+' · '+x.reason));
 }
 function render(){
  list.replaceChildren();
  for(const row of rows){
   const form=E('form'),title=E('h4',row.name),state=E('p','Configured '+(row.configured?'ON':'OFF')+' · Effective '+(row.enabled?'ON':'OFF')+' · Revision '+row.revision+' · Catalog '+row.status),label=E('label','Enable online room game '),enabled=E('input'),timeoutLabel=E('label','Match timeout (seconds) '),timeout=E('input'),reason=E('textarea'),save=E('button','Save this game');
   enabled.type='checkbox';enabled.checked=row.configured;label.append(enabled);timeout.type='number';timeout.min='120';timeout.max='1800';timeout.step='1';timeout.value=String(row.timeout);timeoutLabel.append(timeout);
   reason.placeholder='Audit reason (8–500 characters)';reason.maxLength=500;save.type='submit';
   const locked=busy||needsRead||row.status!=='coming'||!row.active;enabled.disabled=timeout.disabled=reason.disabled=save.disabled=locked;
   form.append(title,state);const modes=modeControls(row);if(modes===null)form.append(E('p','Independent mode inventory unavailable; reload after backend update.'));form.append(label,timeoutLabel,reason,save);
   form.onsubmit=e=>{e.preventDefault();if(locked||busy||needsRead||!current())return;let args;try{args=onlineSaveArgs(row,enabled.checked,timeout.value,reason.value);}catch(err){status.textContent=err.message;return;}needsRead=true;status.textContent='Saving and verifying…';
    void task(async(rpc,check)=>{const receipt=await rpc('owner_remaining_online_save_v1',args);check();if(!onlineReceipt(receipt,args))throw Error('Receipt mismatch');const fetched=onlinePolicies(await rpc('owner_remaining_online_load_v1'));check();if(!onlineReceipt(fetched.find(x=>x.key===args.p_game),args))throw Error('Readback mismatch');await refreshHistory(rpc,check,fetched);rows=fetched;needsRead=false;status.textContent='Saved control verified.';});
   };
   list.append(form);
   if(modes)for(const mode of modes){
    const copy=row.wallet===false?gameFreeModeCopy(row.key,mode.key):null;
    const mf=E('form'),head=E('h5',copy?.label??mode.label),ms=E('p','Configured '+(mode.configured?'ON':'OFF')+' · Effective '+(mode.enabled?'ON':'OFF')+' · Revision '+mode.revision),ml=E('label','Enable only this mode '),me=E('input'),why=E('textarea'),commit=E('button','Save mode');
    me.type='checkbox';me.checked=mode.configured;ml.append(me);why.placeholder='Audit reason (8–500 characters)';why.maxLength=500;commit.type='submit';
    me.disabled=why.disabled=commit.disabled=locked;
    mf.setAttribute('data-game-mode',row.key+':'+mode.key);mf.append(head,ms);if(copy)mf.append(E('p',copy.flow));mf.append(ml,why,commit);
    mf.onsubmit=e=>{e.preventDefault();if(locked||busy||needsRead||!current())return;let args;try{args=modeSaveArgs(row,mode.key,me.checked,why.value);}catch(err){status.textContent=err.message;return;}
     needsRead=true;status.textContent='Saving and verifying mode…';
     void task(async(rpc,check)=>{const receipt=await rpc('owner_remaining_online_mode_save_v1',args);check();if(!modeReceipt(receipt,args,row))throw Error('Mode receipt mismatch');
      const fetched=onlinePolicies(await rpc('owner_remaining_online_load_v1'));check();const next=fetched.find(x=>x.key===args.p_game),saved=modeControls(next)?.find(x=>x.key===args.p_mode);
      if(!modeReceipt({...saved,game:args.p_game,mode:args.p_mode},args,next))throw Error('Mode readback mismatch');
      await refreshHistory(rpc,check,fetched);rows=fetched;needsRead=false;status.textContent='Saved mode verified.';
     });
    };list.append(mf);
    if(mode.odds){
     const of=E('form'),oh=E('h5','Fixed free outcome odds · '+oddsDescription[row.key]),inputs={},summary=E('p'),or=E('textarea'),os=E('button','Save odds for new free matches');
     of.setAttribute('data-game-odds',row.key+':'+mode.key);of.append(oh,E('p','Published version '+mode.odds.revision+'. Both players receive the same disclosed distribution. Existing matches keep their original version. Relative weights 1–10,000; no wallet or payout.'));
     for(const [k,w] of Object.entries(mode.odds.weights)){
      const ol=E('label',k+' weight '),oi=E('input');oi.type='number';oi.min='1';oi.max='10000';oi.step='1';oi.value=String(w);oi.disabled=locked;inputs[k]=oi;ol.append(oi);of.append(ol);
     }
     const percentages=()=>{const values=Object.entries(inputs).map(([k,i])=>[k,Number(i.value)]);const total=values.reduce((a,[,n])=>a+n,0);summary.textContent=total>0&&values.every(([,w])=>Number.isInteger(w)&&w>=1&&w<=10000)?values.map(([k,w])=>k+' '+(w/total*100).toFixed(2)+'%').join(' · '):'Enter valid positive whole weights.';};
     for(const i of Object.values(inputs))i.oninput=percentages;percentages();or.placeholder='Audit reason (8–500 characters)';or.maxLength=500;os.type='submit';os.disabled=or.disabled=locked;of.append(summary,or,os);
     of.onsubmit=e=>{e.preventDefault();if(locked||busy||needsRead||!current())return;let args;try{args=oddsSaveArgs(row,mode.key,Object.fromEntries(Object.entries(inputs).map(([k,i])=>[k,Number(i.value)])),or.value);}catch(err){status.textContent=err.message;return;}
      needsRead=true;status.textContent='Saving and verifying disclosed odds…';void task(async(rpc,check)=>{const receipt=await rpc('owner_remaining_online_odds_save_v1',args);check();if(!oddsReceipt(receipt,args))throw Error('Odds receipt mismatch');const fetched=onlinePolicies(await rpc('owner_remaining_online_load_v1'));check();const next=fetched.find(x=>x.key===args.p_game),saved=modeControls(next)?.find(x=>x.key===args.p_mode)?.odds;
       if(!oddsReceipt({...saved,game:args.p_game,mode:args.p_mode},args))throw Error('Odds readback mismatch');await refreshHistory(rpc,check,fetched);rows=fetched;needsRead=false;status.textContent='Fixed free odds saved and verified for future matches.';});
     };list.append(of);
    }else if(Object.hasOwn(FREE_ODDS_KEYS,row.key))list.append(E('p','Published free odds unavailable on this backend; reload after server update.'));

   }
  }
 }
 const read=()=>{needsRead=true;status.textContent='Loading controls and round history…';void task(async(rpc,check)=>{const fetched=onlinePolicies(await rpc('owner_remaining_online_load_v1'));check();await refreshHistory(rpc,check,fetched);rows=fetched;needsRead=false;status.textContent='Saved controls loaded. No settings changed.';});};
 reload.onclick=read;dialog.showModal();read();
}
