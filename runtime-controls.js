const KEYS=['room_rocket','lucky_gifts','popular_country_room_counts','owner_center_entry'];
const LABELS={popular_country_room_counts:'Popular countries · eligible room counts',room_rocket:'Room Rocket · new gift contributions',lucky_gifts:'Lucky Gifts · sending',owner_center_entry:'App Profile · Owner Center entry only'};
export async function showRuntimeControls({client,document,isCurrent=()=>true,deadlineMs=15000}){
 if(!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Invalid deadline');
 document.querySelectorAll('[data-scoped-inspection]').forEach(old=>old.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),form=E('form'),key=E('select'),enabled=E('input'),reason=E('textarea'),status=E('p');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Runtime controls');shell.className='dialog-card';status.setAttribute('role','status');
 key.name='runtime_key';enabled.name='enabled';enabled.type='checkbox';enabled.style.width='24px';enabled.style.height='24px';enabled.style.minHeight='24px';enabled.style.padding='0';reason.name='reason';reason.maxLength=1000;
 for(const name of KEYS){const option=E('option',LABELS[name]);option.value=name;key.append(option)}
 const field=(text,input)=>{const label=E('label',text);label.append(input);return label};
 const save=E('button','Save verified switch'),reload=E('button','Reload server switches'),close=E('button','Close');
 save.type='submit';reload.type=close.type='button';
 form.append(field('Feature',key),field('Enabled',enabled),field('Audit reason (8–500 characters)',reason),save);
 const rocketLp=E('button','Rocket auto LP · amounts, timers, ON/OFF & records');rocketLp.type='button';rocketLp.onclick=async()=>{if(!current()||busy)return;try{const {showRocketLpControls}=await import('./owner-rocket-lp.mjs?v=20261221-auto-lp1');if(!current())return;await showRocketLpControls({client,document,isCurrent});}catch{if(current())status.textContent='Rocket LP controls could not load.';}};
 const appVisibility=E('button','App Owner Center · per-ID visibility');appVisibility.type='button';appVisibility.onclick=async()=>{if(!current()||busy)return;try{const {showAppVisibility}=await import('./owner-app-visibility.mjs?v=20261230-extra-b6fbd3cb8080');if(!current())return;await showAppVisibility({client,document,isCurrent});}catch{if(current())status.textContent='App visibility controls could not load.';}};
 const launchMaintenance=E('button','App launch · maintenance, downtime & schedule');launchMaintenance.type='button';launchMaintenance.onclick=async()=>{if(!current()||busy)return;try{const {showLaunchMaintenance}=await import('./owner-launch-maintenance.mjs?v=20261230-held');if(!current())return;await showLaunchMaintenance({client,document,isCurrent});}catch{if(current())status.textContent='Launch maintenance controls could not load.';}};
 const playUpdateSafety=E('button','Google Play · update safety / temporary hold');playUpdateSafety.type='button';playUpdateSafety.onclick=async()=>{if(!current()||busy)return;try{const {showPlayUpdateHold}=await import('./owner-play-update-hold.mjs?v=20261230-hold-88ec980382dd');if(!current())return;await showPlayUpdateHold({client,document,isCurrent});}catch{if(current())status.textContent='Update safety controls could not load.';}};
 const openingPromo=E('button','Launching · fifth opening promotion');openingPromo.type='button';openingPromo.onclick=async()=>{if(!current()||busy)return;try{const {showOpeningPromo}=await import('./owner-opening-promo.mjs?v=20261230-held');if(!current())return;await showOpeningPromo({client,document,isCurrent});}catch{if(current())status.textContent='Opening promotion controls could not load.';}};
 shell.append(appVisibility,launchMaintenance,openingPromo,playUpdateSafety,rocketLp,E('h3','Runtime controls'),E('p','Founder access required. Rocket OFF stops new gift accumulation; existing rounds and rewards remain. Lucky Gifts OFF stops sending. Popular countries OFF hides room-count summaries. Owner Center OFF hides only the app entry; staff rights, web access and services remain unchanged. Other settings and monetary rules are preserved.'),form,reload,status,close);dialog.append(shell);document.body.append(dialog);
 let live=true,busy=false,actor=null,subscription,snapshot=null,expired=false;
 const pending=new Set(),current=()=>live&&isCurrent(),cancel=()=>{for(const stop of [...pending])stop()};
 const retire=()=>{if(!live)return;live=false;cancel();subscription?.unsubscribe?.();dialog.remove()};
 const disable=value=>{for(const input of [key,enabled,reason,save])input.disabled=value};
 dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});close.onclick=()=>dialog.close();dialog.showModal();
 async function bounded(read){let stop;const controller=new AbortController();
  try{return await Promise.race([Promise.resolve().then(()=>{if(expired||!current())throw Error();const result=read();return typeof result?.abortSignal==='function'?result.abortSignal(controller.signal):result}),new Promise((_,reject)=>{stop=()=>{controller.abort();reject(Error('Retired'))};pending.add(stop)})]);}
  finally{pending.delete(stop)}
 }
 async function auth(){const r=await bounded(()=>client.auth.getUser()),next=r.data?.user?.id;
  if(r.error||!next||actor&&actor!==next)throw Error();actor=next;
  if(!subscription)subscription=client.auth.onAuthStateChange?.((_event,session)=>{if(session?.user?.id!==actor)dialog.close()})?.data?.subscription;
 }
 const valid=row=>row&&typeof row==='object'&&!Array.isArray(row)&&KEYS.includes(row.key)&&typeof row.enabled==='boolean'&&typeof row.revision==='string'&&Number.isFinite(Date.parse(row.revision));
 async function run(action,write=false){
  if(busy||!current())return;busy=true;expired=false;disable(true);reload.disabled=true;status.textContent=write?'Verifying switch update…':'Loading authorized switches…';
  const timer=setTimeout(()=>{expired=true;cancel()},deadlineMs);
  try{await auth();if(!current())return;const result=await bounded(action);if(!current())return;await auth();if(!current()||result.error)throw Error();return result.data;}
  catch{cancel();if(current())status.textContent=write?'Outcome not verified. Reload server switches before another change.':'Switches could not be verified for this account.';}
  finally{clearTimeout(timer);busy=false;if(live&&!isCurrent()){dialog.close();retire()}else if(current())reload.disabled=false;}
 }
 function selection(){const row=snapshot?.get(key.value);if(!row){disable(true);return}enabled.checked=row.enabled;reason.value='';status.textContent='Verified server switch. Add an audit reason before saving.';}
 async function read(){if(busy||!current())return;snapshot=null;
  const rows=await run(()=>client.rpc('owner_load_web_runtime_controls_v3'));
  if(!current()||rows===undefined)return;
  if(!Array.isArray(rows)||rows.length!==KEYS.length||!rows.every(valid)||new Set(rows.map(row=>row.key)).size!==KEYS.length){status.textContent='Switch response could not be verified. Reload before editing.';return;}
  snapshot=new Map(rows.map(row=>[row.key,row]));key.value=KEYS.includes(key.value)?key.value:KEYS[0];disable(false);selection();
 }
 key.onchange=selection;
 form.onsubmit=async event=>{event.preventDefault();if(busy||!current()||!snapshot)return;
  const expected=snapshot.get(key.value),why=reason.value.trim(),desired=enabled.checked;
  if(!expected||!KEYS.includes(key.value)||typeof desired!=='boolean'){status.textContent='Unsupported switch selection.';return;}
  if(Array.from(why).length<8||Array.from(why).length>500){status.textContent='Add an audit reason of8–500 characters.';return;}
  if(expected.enabled===desired){status.textContent='No switch changes to save.';return;}
  snapshot=null;
  const row=await run(()=>client.rpc('owner_save_web_runtime_control_v3',{p_key:expected.key,p_enabled:desired,p_expected_updated_at:expected.revision,p_reason:why}),true);
  if(!current()||row===undefined)return;
  if(!valid(row)||row.key!==expected.key||row.enabled!==desired||row.revision===expected.revision){status.textContent='Update response not verified. Reload before another change.';return;}
  status.textContent='Switch update verified. Reload before another change.';
 };
 reload.onclick=read;await read();
}

