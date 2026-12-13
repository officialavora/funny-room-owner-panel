const backend=new Set(['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co']);
const games=['chess_practice','hand_cricket_practice'];
export async function showSkillGameControls({client,document,isCurrent=()=>true}){
 if(!backend.has(client?.supabaseUrl))throw Error('Official backend required');
 document.querySelectorAll('[data-scoped-inspection]').forEach(d=>d.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),status=E('p'),body=E('div'),close=E('button','Close'),reload=E('button','Reload saved switches');
 dialog.dataset.scopedInspection='';dialog.setAttribute('aria-label','Chess and Hand Cricket server controls');shell.className='dialog-card';status.setAttribute('role','status');close.type=reload.type='button';
 shell.append(E('h3','Chess & Hand Cricket'),E('p','Local practice, online tables and Demo/Main wallet switches are separate. Entry, winner return and inactivity refund are fixed for each new table. Existing tables finish with their original terms; turning OFF new play does not retain their refundable entries.'),body,reload,status,close);dialog.append(shell);document.body.append(dialog);dialog.showModal();
 let live=true,busy=false,actor=null,subscription,pending=null,rows=null,needsReload=false;
 const current=()=>live&&isCurrent();
 const controller=new AbortController();
 const retire=()=>{live=false;controller.abort();subscription?.unsubscribe?.();dialog.remove();};
 dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});close.onclick=()=>dialog.close();
 async function session(){const {data,error}=await client.auth.getSession();const s=data?.session;if(error||!s?.user?.id||!s.access_token||actor&&s.user.id!==actor)throw Error('Account changed');actor=s.user.id;
  if(!subscription)subscription=client.auth.onAuthStateChange((_event,next)=>{if(next?.user?.id!==actor)dialog.close();})?.data?.subscription;return s;}
 async function rpc(name,args={}){let active=true,timer;const local=new AbortController(),abort=()=>local.abort();controller.signal.addEventListener('abort',abort,{once:true});
  try{return await Promise.race([(async()=>{const before=await session();if(!active||!current())throw Error('Page changed');const result=await client.rpc(name,args).setHeader('Authorization','Bearer '+before.access_token).abortSignal(local.signal);if(!active||!current())throw Error('Page changed');await session();if(!active||!current())throw Error('Page changed');if(result.error)throw result.error;return result.data;})(),new Promise((_,reject)=>{timer=setTimeout(()=>{active=false;local.abort();reject(Error('Request timed out'));},15000);})]);}
  finally{active=false;clearTimeout(timer);controller.signal.removeEventListener('abort',abort);}
 }
 function verify(data){if(!Array.isArray(data)||data.length!==2||!games.every(g=>data.some(p=>p.game===g&&['localEnabled','onlineEnabled','serverReady','demoEnabled','mainEnabled'].every(k=>typeof p[k]==='boolean')&&Number.isSafeInteger(p.revision)&&Number.isSafeInteger(p.fundingRevision))))throw Error('Unverified policy response');return data;}
 async function read(){if(busy||!current())return;busy=true;reload.disabled=true;try{rows=verify(await rpc('skill_game_policy_v1'));needsReload=false;if(current()){render();status.textContent=pending?'A previous save needs confirmation. Retry uses its original ID.':'Saved server controls loaded. No switch changed.';}}catch(e){if(current())status.textContent='Controls unavailable: '+e.message;}finally{busy=false;if(current())reload.disabled=false;}}
 function render(){body.replaceChildren();
  for(const p of rows){const form=E('form'),title=E('h4',p.game==='chess_practice'?'Chess':'Hand Cricket'),ready=E('p',p.serverReady?'Server adapter ready':'Server adapter not yet qualified'),inputs={};
   const field=(name,label,value,type='checkbox')=>{const el=E('input'),l=E('label',label);el.type=type;el.name=name;if(type==='checkbox')el.checked=value;else el.value=String(value);inputs[name]=el;l.append(el);form.append(l);};
   form.append(title,ready);for(const [name,label] of [['localEnabled','Local practice'],['onlineEnabled','Online multiplayer'],['demoEnabled','Demo coins'],['mainEnabled','Main wallet']])field(name,label,p[name]);
   for(const [name,label,value,min,max] of [['stake','Entry per player',p.stake,0,1000000],['returnPercent','Winner return % of both entries',p.returnPercent,1,100],['inactiveSeconds','Inactivity refund after seconds',p.inactiveSeconds,300,86400]]){field(name,label,value,'number');inputs[name].min=String(min);inputs[name].max=String(max);inputs[name].step='1';}
   const why=E('textarea'),label=E('label','Audit reason (3–500 characters)'),save=E('button','Save these switches');why.maxLength=500;label.append(why);save.type='submit';form.append(label,save);for(const input of Object.values(inputs))input.disabled=!!pending||needsReload;save.disabled=!!pending||needsReload;
   form.onsubmit=async event=>{event.preventDefault();if(busy||pending||!current())return;const reason=why.value.trim(),stake=Number(inputs.stake.value),percent=Number(inputs.returnPercent.value),inactive=Number(inputs.inactiveSeconds.value);
    if(reason.length<3||reason.length>500||!Number.isSafeInteger(stake)||stake<0||stake>1000000||!Number.isSafeInteger(percent)||percent<1||percent>100||!Number.isSafeInteger(inactive)||inactive<300||inactive>86400){status.textContent='Check entry, return, inactivity and audit reason.';return;}
    pending={p_game:p.game,p_revision:p.revision,p_funding_revision:p.fundingRevision,p_local:inputs.localEnabled.checked,p_online:inputs.onlineEnabled.checked,p_demo:inputs.demoEnabled.checked,p_main:inputs.mainEnabled.checked,p_stake:stake,p_percent:percent,p_inactive:inactive,p_request:crypto.randomUUID(),p_reason:reason};await savePending();
   };body.append(form);
  }
  if(pending){const retry=E('button','Confirm previous save · Retry same ID');retry.type='button';retry.onclick=savePending;body.append(retry);}
 }
 async function savePending(){if(busy||!pending||!current())return;busy=true;reload.disabled=true;render();status.textContent='Saving and verifying…';
  try{verify(await rpc('owner_skill_game_policy_v1',pending));if(!current())return;pending=null;rows=verify(await rpc('skill_game_policy_v1'));if(current()){render();status.textContent='Saved switches verified from the server.';}}
  catch(e){if(current()){if(['POLICY_REVISION_CONFLICT','SERVER_NOT_READY','MAIN_STAKE_REQUIRED','INVALID_POLICY','FOUNDER_REQUIRED'].includes(e.message)){pending=null;needsReload=true;status.textContent='Save rejected: '+e.message+'. Reload before editing.';}else status.textContent='Save unconfirmed: '+e.message+'. Retry keeps its original request ID.';render();}}
  finally{busy=false;if(current())reload.disabled=false;}
 }
 reload.onclick=read;await read();
}
