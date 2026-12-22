const approved=Object.freeze([100,200,300,500,1000,2000,3000,5000,7000,10000].map((usd,i)=>Object.freeze({threshold_usd_cents:String(usd*100),target_coins:String([1,2,3,5,10,20,30,50,70,100][i]*1000000)})));
const uint=(s,max,zero=false)=>typeof s==='string'&&/^(0|[1-9]\d{0,18})$/.test(s)&&BigInt(s)<=max&&(zero||s!=='0');
function usdMinor(s,max){
 s=String(s).trim();
 if(!/^(0|[1-9][0-9]{0,16})(\.[0-9]{1,2})?$/.test(s))throw Error('Enter USD with up to two decimal places.');
 const [d,f='']=s.split('.'),v=String(BigInt(d)*100n+BigInt(f.padEnd(2,'0')));
 if(!uint(v,max))throw Error('USD threshold is outside the permitted range.');
 return v;
}
function rowsOf(rows,limits){
 if(!Array.isArray(rows)||rows.length>limits.rows)throw Error('Invalid tier count');
 const copy=rows.map(r=>{
  if(!r||Object.keys(r).sort().join(',')!=='target_coins,threshold_usd_cents'||!uint(r.threshold_usd_cents,limits.usd)||!uint(r.target_coins,limits.coins))throw Error('Use positive exact USD cents and whole Coins.');
  return {threshold_usd_cents:r.threshold_usd_cents,target_coins:r.target_coins};
 });
 copy.sort((a,b)=>BigInt(a.threshold_usd_cents)<BigInt(b.threshold_usd_cents)?-1:BigInt(a.threshold_usd_cents)>BigInt(b.threshold_usd_cents)?1:0);
 if(copy.some((r,i)=>i&&(BigInt(r.threshold_usd_cents)<=BigInt(copy[i-1].threshold_usd_cents)||BigInt(r.target_coins)<=BigInt(copy[i-1].target_coins))))throw Error('USD tiers and cumulative Coins must both strictly increase.');
 return copy;
}
function usdDisplay(value){const s=String(value).padStart(3,'0');return s.slice(0,-2)+'.'+s.slice(-2);}
const maxRevision=9223372036854775807n,limits={rows:100,usd:99999999999999n,coins:9007199254740991n};
const requestKey=s=>typeof s==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s);
function readState(x,{actor,lane}){
 if(!requestKey(actor)||!x||x.actor_id!==actor||x.environment!==lane||!['staging','production'].includes(lane)||!uint(x.revision,maxRevision)||
    x.activate_available!==false||x.effective_from!==null||x.hold_reason!=='verified_payment_source_and_claim_cutover_required'||
    (x.revision==='1'?x.request_id!==null:!requestKey(x.request_id))||
    !(typeof x.updated_at==='string'&&Number.isFinite(Date.parse(x.updated_at))))throw Error('Unverified Founder draft status');
 const rows=rowsOf(x.tiers,limits);
 if(x.revision==='1'&&JSON.stringify(rows)!==JSON.stringify(approved))throw Error('Unverified seeded tiers');
 if(x.state!==(rows.length?'unpublished_draft':'archived_draft')||JSON.stringify(rows)!==JSON.stringify(x.tiers.map(r=>({threshold_usd_cents:r.threshold_usd_cents,target_coins:r.target_coins}))))throw Error('Unverified tier state');
 return {revision:x.revision,rows,request:x.request_id};
}
const contract={limits,reasonMin:1,reasonMax:250,readRpc:'owner_monthly_recharge_fixed_draft_v1',saveRpc:'owner_save_monthly_recharge_fixed_draft_v1',read:readState,receipt(x,{actor,lane,expected,request,rows}){
 const current=readState(x,{actor,lane});
 if(current.revision!==String(BigInt(expected)+1n)||current.request!==request||JSON.stringify(current.rows)!==JSON.stringify(rows))throw Error('Unverified save receipt');
}};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function entryRows(rows){
 return rows.map(r=>'<tr><td><input data-usd aria-label="Threshold USD" inputmode="decimal" value="'+esc(r.threshold_usd_cents?usdDisplay(r.threshold_usd_cents):'')+'"></td><td><input data-coins aria-label="Cumulative Coins" inputmode="numeric" value="'+esc(r.target_coins)+'"></td><td><button type="button" data-remove class="mini">Remove</button></td></tr>').join('');
}
export async function showMonthlyRechargeFixedDraft({root,client,lane,isCurrent,confirm=globalThis.confirm,uuid=()=>globalThis.crypto.randomUUID()}){
 let actor=null,revision=null,busy=false,blocked=false;
 const alive=()=>isCurrent()&&root.isConnected;
 async function account(){
  if(!alive())throw Error('Workspace changed');
  const r=await client.auth.getUser(),id=r.data?.user?.id;
  if(r.error||!id||(actor&&id!==actor)||!alive())throw Error('Founder session changed');
  actor=id;return id;
 }
 async function call(name,args={}){
  const id=await account(),session=(await client.auth.getSession()).data?.session;
  if(!alive()||session?.user?.id!==id||!session.access_token)throw Error('Founder session changed');
  let timer;
  try{
   const r=await Promise.race([client.rpc(name,args).setHeader('Authorization','Bearer '+session.access_token),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Request timed out')),12000);})]);
   if(await account()!==id||r.error)throw Error('Request not verified');
   return r.data;
  }finally{clearTimeout(timer);}
 }
 root.innerHTML='<article class="card section"><h3>Monthly Recharge Reward • fixed tiers</h3><p>USD recharge adds up within the month. Tiers show total Coins earned, not extra Coins at each tier. First Recharge is separate.</p><p>Draft only. This does not switch rewards on, issue Coins, or change the current calculation. Entry and Frame are not configurable here.</p><p role="status" data-status>Checking Founder draft access…</p><fieldset data-editor hidden disabled><legend>Fixed tier draft</legend><div class="table-wrap"><table><thead><tr><th>Recharge USD</th><th>Cumulative Coins</th><th></th></tr></thead><tbody data-tiers></tbody></table></div><div class="actions"><button type="button" class="mini" data-add>Add tier</button><button type="button" class="mini" data-default>Load approved ten tiers</button></div><label>Audit reason<input maxlength="'+contract.reasonMax+'" data-reason></label><div class="actions"><button type="button" class="primary" data-save>Save draft</button><button type="button" class="mini" data-archive>Archive draft</button></div></fieldset></article>';
 const q=s=>root.querySelector(s),field=q('[data-editor]'),status=q('[data-status]'),table=q('[data-tiers]'),reason=q('[data-reason]'),limits=contract.limits;
 const message=t=>{if(alive())status.textContent=t;};
 const repaint=()=>{field.disabled=busy||blocked||revision===null;};
 function wire(){for(const row of table.querySelectorAll('tr'))row.querySelector('[data-remove]').onclick=()=>{if(!busy&&!blocked&&alive())row.remove();};}
 function show(state){
  revision=state.revision;table.innerHTML=entryRows(state.rows);wire();field.hidden=false;reason.value='';
  message('Verified draft revision '+revision+' • '+state.rows.length+' tiers. Current rewards are unchanged.');
 }
 async function read(){return contract.read(await call(contract.readRpc),{actor,lane});}
 q('[data-add]').onclick=()=>{
  if(busy||blocked||!alive()||table.querySelectorAll('tr').length>=limits.rows)return;
  table.insertAdjacentHTML('beforeend',entryRows([{}]));wire();
 };
 q('[data-default]').onclick=()=>{
  if(busy||blocked||!alive())return;
  table.innerHTML=entryRows(approved);wire();message('Approved ten tiers loaded for editing. Nothing saved yet.');
 };
 async function update(archive){
  if(busy||blocked||revision===null||!alive())return;
  let rows,why=reason.value.trim();
  try{
   if(why.length<contract.reasonMin||why.length>contract.reasonMax)throw Error('Enter the required audit reason.');
   rows=archive?[]:rowsOf([...table.querySelectorAll('tr')].map(tr=>({threshold_usd_cents:usdMinor(tr.querySelector('[data-usd]').value,limits.usd),target_coins:tr.querySelector('[data-coins]').value.trim()})),limits);
   if(!archive&&!rows.length)throw Error('Add a tier, or use Archive to clear the draft.');
  }catch(e){message(e.message);return;}
  if(!confirm((archive?'Archive':'Save '+rows.length+' tiers in')+' the '+lane+' monthly Recharge Reward draft? This does not issue Coins or switch rewards on.'))return;
  const expected=revision;let request;try{request=uuid();if(!requestKey(request))throw Error();}catch{message('Secure request ID unavailable. No draft was submitted.');return;}busy=true;repaint();
  try{
   if((await read()).revision!==expected)throw Error('Revision changed');
   const receipt=await call(contract.saveRpc,{p_expected_revision:expected,p_tiers:rows,p_reason:why,p_request_id:request});
   contract.receipt(receipt,{actor,lane,expected,request,rows});
   const current=await read();
   if(current.revision!==String(BigInt(expected)+1n)||current.request!==request||JSON.stringify(current.rows)!==JSON.stringify(rows))throw Error('Readback did not match');
   show(current);
  }catch{
   blocked=true;message('Draft result could not be verified. Reopen Banners & rewards and inspect the saved revision before trying again. No payout was submitted.');
  }finally{busy=false;if(alive())repaint();}
 }
 q('[data-save]').onclick=()=>update(false);q('[data-archive]').onclick=()=>update(true);
 try{const current=await read();if(alive())show(current);}catch{message('Verified Founder draft controls are unavailable. No changes were made.');}
 if(alive())repaint();
 const active=root.ownerDocument.createElement('fieldset');
 active.innerHTML='<legend>Fixed monthly rewards • operating controls</legend><p data-live-status role="status">Checking operating authority…</p><label>Current or future Saudi month<input type="month" data-live-month></label><label>Audit reason<input data-live-reason maxlength="250"></label><button type="button" data-live-schedule>Schedule saved tiers</button> <button type="button" data-live-toggle>Pause or resume fixed rewards</button><p>The server admits the current month only when no prior payment activity or unresolved legacy settlement can be affected. Scheduling may retire the overlapping legacy percentage calculation. Pausing fixed rewards will not restore it.</p>';
 root.append(active);
 const aq=s=>active.querySelector(s),as=aq('[data-live-status]'),sch=aq('[data-live-schedule]'),tog=aq('[data-live-toggle]');
 let gate=null,op=false,opBlocked=false;
 const rp=()=>{active.disabled=op||opBlocked||!gate;sch.disabled=revision===null||!table.querySelectorAll('tr').length;tog.disabled=!gate?.effective_from;};
 const eq=(a,b)=>typeof a==='string'&&typeof b==='string'&&Number.isFinite(Date.parse(a))&&Date.parse(a)===Date.parse(b);
 const scope=x=>x?.actor_id===actor&&x.environment===lane;
 function verifyGate(x){
  if(!scope(x)||typeof x.enabled!=='boolean'||!uint(x.control_revision,maxRevision,true)||x.legacy_resumes_on_pause!==false||
    (x.control_revision==='0'?(x.effective_from!==null||x.enabled):(typeof x.effective_from!=='string'||!Number.isFinite(Date.parse(x.effective_from)))))throw Error('Invalid authority read');
  return x;
 }
 async function readGate(){return verifyGate(await call('owner_monthly_recharge_fixed_state_v1'));}
 function present(x){gate=x;as.textContent=x.effective_from?'Fixed rewards '+(x.enabled?'enabled':'paused')+' from '+x.effective_from+' • control revision '+x.control_revision:'No fixed reward start scheduled.';tog.textContent=x.enabled?'Pause fixed rewards':'Resume fixed rewards';rp();}
 function period(month){
  if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(month))throw Error('Choose an explicit Saudi month.');
  const start=new Date(month+'-01T00:00:00+03:00'),end=new Date(start);
  const [y,m]=month.split('-').map(Number);end.setTime(Date.UTC(y,m,1)-10800000);
  const saudiNow=new Date(Date.now()+10800000).toISOString().slice(0,7);
  if(month<saudiNow)throw Error('Choose the current or a future Saudi month.');
  return {start:start.toISOString(),end:end.toISOString()};
 }
 async function change(schedule){
  if(!alive()||op||opBlocked||!gate||busy||blocked)return;
  const why=aq('[data-live-reason]').value.trim();
  if(!why||why.length>250){as.textContent='Enter an audit reason.';return;}
  const prior=gate,rev=revision,month=aq('[data-live-month]').value;let window;
  try{if(schedule){if(rev===null)throw Error('Verify saved draft first.');window=period(month);}else if(!prior.effective_from)return;}
  catch(e){as.textContent=e.message;return;}
  if(!confirm(schedule?'Schedule saved draft revision '+rev+' for '+month+' Saudi time in '+lane+'? This may retire the overlapping legacy percentage calculation.':(prior.enabled?'Pause':'Resume')+' fixed monthly rewards in '+lane+'? The old percentage will not resume when paused.'))return;
  op=true;busy=true;rp();repaint();
  try{
   const g=await readGate();
   if(g.control_revision!==prior.control_revision||g.enabled!==prior.enabled||g.effective_from!==prior.effective_from)throw Error('Operating state changed');
   if(schedule){
    const saved=await read();
    if(saved.revision!==rev||!saved.rows.length||saved.rows.some(r=>BigInt(r.target_coins)>1000000000n))throw Error('Saved draft changed or exceeds the admission cap');
    const r=await call('owner_schedule_monthly_recharge_fixed_v1',{p_expected_revision:rev,p_period_start:window.start,p_reason:why});
    if(!scope(r)||r.policy_revision!==rev||!eq(r.period_start,window.start)||!eq(r.period_end,window.end)||!['scheduled','already_scheduled'].includes(r.state))throw Error('Unverified schedule');
    const after=await readGate();
    if(!after.effective_from||Date.parse(after.effective_from)>Date.parse(window.start))throw Error('Unverified cutover');
    present(after);as.textContent+=' • Verified scheduled Saudi month '+month+'.';
   }else{
    const args={p_enabled:!prior.enabled,p_expected_control_revision:prior.control_revision,p_reason:why};
    const r=verifyGate(await call('owner_monthly_recharge_fixed_state_v1',args)),after=await readGate();
    const next=String(BigInt(prior.control_revision)+1n);
    if([r,after].some(x=>x.enabled!==args.p_enabled||x.control_revision!==next||!eq(x.effective_from,prior.effective_from)))throw Error('Unverified operating change');
    present(after);
   }
  }catch{opBlocked=true;if(alive())as.textContent='Operating result unverified. Reopen and check before retrying.';}
  finally{op=false;busy=false;if(alive()){rp();repaint();}}
 }
 sch.onclick=()=>change(true);tog.onclick=()=>change(false);
 rp();
 try{const x=await readGate();if(alive())present(x);}catch{if(alive())as.textContent='Operating controls held: verified backend authority unavailable.';}
}
