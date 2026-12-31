// Detached controller for the existing Founder Finance workspace. No app.js or deployment change.
const LANES=Object.freeze({'https://supaxsiylqysvzutwjrw.supabase.co':'staging','https://zspcgyhchaqpiyujyxqp.supabase.co':'production'});
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const value=(v,max)=>typeof v==='string'&&/^[1-9][0-9]{0,18}$/.test(v)&&BigInt(v)<=max;
const confirmRpc='owner_confirm_wallet_adjustment_command_v1',statusRpc='owner_wallet_adjustment_command_status_v1';
export function createScopedWalletOwner({client,origin,actor,isCurrent,storage,locks,requestId=()=>crypto.randomUUID()}){
 if(!Object.hasOwn(LANES,origin)||!uuid(actor)||!client?.auth?.getSession||typeof isCurrent!=='function')throw Error('Verified Founder context required');
 const key='funnyroom:wallet-owner-command:v1:'+LANES[origin]+':'+actor;
 const session=async()=>{const s=await client.auth.getSession(),a=s?.data?.session,t=a?.access_token;
  if(!isCurrent()||String(client.supabaseUrl).replace(/\/$/,'')!==origin||s.error||a?.user?.id!==actor||typeof t!=='string')throw Error('Founder session changed');
  const c=JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
  if(c.sub!==actor||c.iss!==origin+'/auth/v1'||c.is_anonymous===true||c.is_anonymous==='true')throw Error('Founder project mismatch');
  return t;};
 const rpc=async(name,args={})=>{const t=await session(),r=await client.rpc(name,args).setHeader('Authorization','Bearer '+t);
  if(await session()!==t)throw Error('Founder session changed; outcome not verified');
  if(r.error)throw r.error;return r.data;};
 const input=d=>{
  if(!['COIN','DIAMOND'].includes(d?.asset)||!['add','deduct'].includes(d?.direction)||!value(d.units,1000000000000n)
   ||typeof d.reason!=='string'||d.reason.trim().length<8||d.reason.trim().length>250||/[\x00-\x1f\x7f]/.test(d.reason))throw Error('Enter an exact asset, direction, whole amount and reason');
  const scope=d.scope??'selected',payload={p_asset:d.asset,p_direction:d.direction,p_units:d.units,p_reason:d.reason.trim(),p_scope:scope,
   p_public_ids:null,p_country:null,p_role:null};
  if(scope==='selected'){
   const arr=typeof d.publicIds==='string'?d.publicIds.trim().split(/[\s,]+/):d.publicIds;
   if(!Array.isArray(arr)||arr.length<1||arr.length>20||new Set(arr).size!==arr.length||!arr.every(v=>value(v,9223372036854775807n)))throw Error('Enter 1–20 distinct Public IDs');
   payload.p_public_ids=[...arr].sort((a,b)=>BigInt(a)<BigInt(b)?-1:1);
  }else if(['country','role_country'].includes(scope)&&/^[A-Z]{2}$/.test(d.country||'')&&(scope==='country'||/^[a-z][a-z0-9_]{1,47}$/.test(d.role||''))){
   payload.p_country=d.country;if(scope==='role_country')payload.p_role=d.role;
  }else throw Error('Group-wide or unbounded execution is not available');
  return payload;
 };
 const scopeMatches=(x,p)=>x?.schemaVersion===1&&x.actor_id===actor&&x.lane===LANES[origin]&&x.asset===p.p_asset&&x.direction===p.p_direction&&
  x.exactUnits===p.p_units&&x.scope===p.p_scope&&x.posted===false&&x.country===p.p_country&&x.role===p.p_role&&Array.isArray(x.recipients)&&x.recipients.length<=20&&
  x.recipients.every(v=>value(v,9223372036854775807n))&&Array.isArray(x.rows)&&x.rows.length<=20;
 const capabilities=async()=>{const g=await rpc('owner_read_wallet_adjustment_gate_v1');
  if(g?.actor_id!==actor||g.lane!==LANES[origin]||g.teamAndAllExecution!==false||g.reversalSupported!==false||
   !['COIN','DIAMOND'].every(a=>typeof g.assets?.[a]?.enabled==='boolean'&&typeof g.assets?.[a]?.admitted==='boolean'&&/^(0|[1-9][0-9]{0,18})$/.test(g.assets?.[a]?.revision||'')))throw Error('Wallet controls could not be verified');
  return g;};
 const preview=async(d)=>{const p=input(d),x=await rpc('owner_preview_scoped_wallet_adjustment_v1',p);
  if(!scopeMatches(x,p)||x.confirmAvailable!==false||x.readOnly!==true)throw Error('Read-only preview failed verification');return x;};
 const candidate=async(d)=>{const p=input(d);if(p.p_scope!=='selected')throw Error('Review then reselect exact Public IDs');
  const g=await capabilities();if(!g.assets[p.p_asset].admitted||!g.assets[p.p_asset].enabled)throw Error('Wallet execution is OFF or not admitted');
  const {p_scope,p_country,p_role,...request}=p,x=await rpc('owner_prepare_wallet_adjustment_command_v1',request);
  if(!scopeMatches(x,p)||x.confirmAvailable!==true||x.status!=='scope_verified_dry_run'||!uuid(x.previewId)||!hex(x.digest)||
   Date.parse(x.expiresAt)<=Date.now()||JSON.stringify(x.recipients)!==JSON.stringify(p.p_public_ids))throw Error('Stored preview failed verification');
  return x;};
 const pending=()=>{const raw=storage?.getItem(key);if(!raw)return null;
  const p=JSON.parse(raw);if(p.actor!==actor||p.origin!==origin||!uuid(p.previewId)||!uuid(p.commandKey)||!hex(p.digest)||
   !['COIN','DIAMOND'].includes(p.asset)||!['add','deduct'].includes(p.direction)||!value(p.units,1000000000000n)||!Array.isArray(p.recipients)||p.recipients.length<1||p.recipients.length>20||
   !p.recipients.every(v=>value(v,9223372036854775807n)))throw Error('Saved Owner command needs review');return p;};
 const locked=job=>{if(!locks?.request||!storage?.getItem||!storage?.setItem||!storage?.removeItem)throw Error('Secure saved-command controls unavailable');return locks.request(key,job);};
 const verifyReceipt=(r,p)=>r?.schemaVersion===1&&r.actorId===actor&&r.commandKey===p.commandKey&&r.previewId===p.previewId&&r.digest===p.digest&&r.asset===p.asset&&
  r.direction===p.direction&&r.unitsPerRecipient===p.units&&uuid(r.commandId)&&r.outcome==='committed'&&r.reversalAvailable===false&&Array.isArray(r.rows)&&r.rows.length===p.recipients.length&&
  JSON.stringify(r.rows.map(x=>x.publicId).sort((a,b)=>BigInt(a)<BigInt(b)?-1:1))===JSON.stringify(p.recipients)&&
  r.rows.every(x=>uuid(x.walletEntryId)&&typeof x.before==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(x.before)&&typeof x.after==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(x.after)&&
   x.delta===(p.direction==='add'?p.units:'-'+p.units)&&BigInt(x.before)+BigInt(x.delta)===BigInt(x.after)&&
   (p.asset==='COIN'?value(x.financialLedgerId,9223372036854775807n):x.financialLedgerId===null));
 const finish=(r,p)=>{if(!verifyReceipt(r,p)||!isCurrent()||JSON.stringify(pending())!==JSON.stringify(p))throw Error('Outcome unconfirmed. Recover the same saved command');
  storage.removeItem(key);return r;};
 const send=p=>rpc(confirmRpc,{p_preview_id:p.previewId,p_digest:p.digest,p_command_key:p.commandKey}).then(r=>finish(r,p));
 return {capabilities,preview,candidate,pending,
  submit:(x,exactPublicIdsConfirmed)=>locked(async()=>{
   if(exactPublicIdsConfirmed!==true||!uuid(x?.previewId)||!hex(x?.digest)||x.confirmAvailable!==true||Date.parse(x.expiresAt)<=Date.now())throw Error('Confirm the exact unexpired selected-ID preview');
   if(pending())throw Error('Recover the saved command before any new adjustment');
   const p={origin,actor,previewId:x.previewId,digest:x.digest,commandKey:requestId(),asset:x.asset,direction:x.direction,units:x.exactUnits,recipients:x.recipients};
   if(!uuid(p.commandKey))throw Error('Secure command key is unavailable');
   await session();storage.setItem(key,JSON.stringify(p));if(JSON.stringify(pending())!==JSON.stringify(p))throw Error('Command could not be saved; no action sent');
   return send(p);
  }),
  recover:(retryExact=false)=>locked(async()=>{
   const p=pending();if(!p)return {outcome:'no_saved_command'};
   const r=await rpc(statusRpc,{p_command_key:p.commandKey});
   if(r?.actorId!==actor||r.commandKey!==p.commandKey)throw Error('Saved command status could not be verified');
   if(r.outcome==='committed')return finish(r,p);
   if(r.outcome!=='unknown_not_observed')throw Error('Saved command needs reconciliation');
   if(retryExact===true)return send(p);
   return r;
  })};
}

// Read-only module for the existing Founder Finance & wallets route.
const origins=Object.freeze({'https://supaxsiylqysvzutwjrw.supabase.co':'staging','https://zspcgyhchaqpiyujyxqp.supabase.co':'production'});
const gateRpc='owner_read_wallet_adjustment_gate_v1',previewRpc='owner_preview_scoped_wallet_adjustment_v1';
const gateSetRpc='owner_set_wallet_adjustment_gate_v1';
const manifestCreateRpc='owner_create_wallet_batch_manifest_v1',manifestReadRpc='owner_read_wallet_batch_manifest_v1',manifestAuthStatusRpc='owner_wallet_batch_authorization_status_v1';
const allowed=new Set([gateRpc,previewRpc,gateSetRpc,manifestCreateRpc,manifestReadRpc,manifestAuthStatusRpc,'owner_preview_wallet_bd_roster_v1']);
const digits=(v,max,zero=false)=>typeof v==='string'&&(zero?/^(0|[1-9][0-9]{0,18})$/:/^[1-9][0-9]{0,18}$/).test(v)&&BigInt(v)<=max;
const max=9223372036854775807n;
const blocks=Object.freeze({recipient_scope_unavailable:'Recipient unavailable for this scope',wallet_held_or_unverified:'Wallet temporarily held or unverified',
 canonical_wallet_unavailable:'Wallet unavailable',coin_mirror_reconciliation_required:'Coin ledger needs reconciliation',payment_risk_restricted:'Payment risk hold',
 insufficient_balance_or_range:'Insufficient balance or amount outside range'});
export function walletPreviewInput({asset,direction,units,scope,ids,country,role,reason}){
 if(!['COIN','DIAMOND'].includes(asset)||!['add','deduct'].includes(direction)||!digits(units,1000000000000n)||
  typeof reason!=='string'||reason.trim().length<8||reason.trim().length>250||/[\x00-\x1f\x7f]/.test(reason))throw Error('Enter a positive whole amount and a reason of 8–250 characters.');
 const p={p_asset:asset,p_direction:direction,p_units:units,p_scope:scope,p_public_ids:null,p_country:null,p_role:null,p_reason:reason.trim()};
 if(scope==='selected'){
  const a=ids.trim().split(/[\s,]+/);
  if(a.length<1||a.length>20||new Set(a).size!==a.length||!a.every(x=>digits(x,max)))throw Error('Enter 1–20 distinct Public IDs.');
  p.p_public_ids=a.sort((a,b)=>BigInt(a)<BigInt(b)?-1:1);
 }else if(['country','role_country'].includes(scope)){
  if(!/^[A-Z]{2}$/.test(country)||scope==='role_country'&&!/^[a-z][a-z0-9_]{1,47}$/.test(role))throw Error('Enter a two-letter country code and the active role key when requested.');
  p.p_country=country;if(scope==='role_country')p.p_role=role;
 }else throw Error('Only selected IDs, country and role/country previews are available.');
 return p;
}
function verifiedPreview(x,p,actor,lane){
 if(x?.schemaVersion!==1||x.actor_id!==actor||x.lane!==lane||x.scope!==p.p_scope||x.asset!==p.p_asset||x.direction!==p.p_direction||
 x.country!==p.p_country||x.role!==p.p_role||x.exactUnits!==p.p_units||x.readOnly!==true||x.confirmAvailable!==false||x.posted!==false||
 !Array.isArray(x.recipients)||x.recipients.length>20||!x.recipients.every(v=>digits(v,max))||new Set(x.recipients).size!==x.recipients.length||
 !Array.isArray(x.rows)||x.rows.length>20)throw Error('Preview could not be verified. No changes were made.');
 if(p.p_scope==='selected'&&JSON.stringify(x.recipients)!==JSON.stringify(p.p_public_ids))throw Error('Recipient IDs did not match the request.');
 if(x.status==='sample_only_select_explicit_ids'){
  if(p.p_scope==='selected'||x.recipients.length!==20||x.rows.length!==0||x.matchedAtLeast!==21||x.dryRunFingerprint!=null)throw Error('Country sample could not be verified.');
  return x;
 }
 if(x.status==='no_exact_recipients'){
  if(x.recipients.length!==0||x.rows.length!==0||x.dryRunFingerprint!=null)throw Error('Empty scope could not be verified.');
  return x;
 }
 if(!['scope_verified_dry_run','at_least_one_recipient_blocked'].includes(x.status)||x.recipientCount!==x.recipients.length||
 !x.rows.length||JSON.stringify(x.rows.map(r=>r?.publicId))!==JSON.stringify(x.recipients))throw Error('Canonical preview rows could not be verified.');
 const delta=(p.p_direction==='add'?1n:-1n)*BigInt(p.p_units);
 let blocked=0;
 for(const r of x.rows){
  if(r.status==='preview_only'){
   if(!digits(r.before,max,true)||!digits(r.after,max,true)||BigInt(r.before)+delta!==BigInt(r.after))throw Error('Balance preview arithmetic could not be verified.');
  }else{
   if(!Object.hasOwn(blocks,r.status)||r.before!==null||r.after!==null)throw Error('Held row could not be verified.');blocked++;
  }
 }
 if(x.blockedCount!==blocked||(blocked>0?x.status!=='at_least_one_recipient_blocked'||x.dryRunFingerprint!==null:x.status!=='scope_verified_dry_run'||!hex(x.dryRunFingerprint)))throw Error('Preview authority could not be verified.');
 return x;
}
export function mountFounderWalletGuarded({root,client,actor,origin,isCurrent}){
 if(!Object.hasOwn(origins,origin)||!actor||typeof isCurrent!=='function'||!isCurrent())return;
 const lane=origins[origin],d=root.ownerDocument;
 const live=()=>root.isConnected&&isCurrent();
 const getSession=async()=>{
  const r=await client.auth.getSession(),session=r.data?.session,t=session?.access_token;
  if(r.error||!live()||String(client.supabaseUrl).replace(/\/$/,'')!==origin||session?.user?.id!==actor||typeof t!=='string'||t.split('.').length!==3)throw Error('Founder session changed.');
  const claims=JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
  if(claims.iss!==origin+'/auth/v1'||claims.sub!==actor||claims.is_anonymous===true||claims.is_anonymous==='true')throw Error('Founder project was not verified.');
  return t;
 };
 const call=async(name,args={})=>{
  if(!allowed.has(name))throw Error('Read-only wallet endpoint required.');
  const token=await getSession(),res=await client.rpc(name,args).setHeader('Authorization','Bearer '+token);
  if(await getSession()!==token||res.error)throw Error('Wallet readback was not verified.');
  return res.data;
 };
 const el=(tag,text)=>{const n=d.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const section=el('section');section.className='card section';section.setAttribute('aria-label','Coin and Diamond adjustment preview');
 const gate=el('p','Reading the server gates…'),status=el('p'),results=el('div'),form=el('form'),future=el('fieldset');
 gate.setAttribute('role','status');status.setAttribute('role','status');
 section.append(el('h3','Coin and Diamond adjustment preview'),el('p','A preview does not change a balance. An admitted command requires a separate confirmation. USD stays in its existing control.'),gate,form,status,results,future);
 const field=(label,o)=>{const l=el('label',label);l.append(o);form.append(l);return o;};
 const pick=(label,options)=>{const e=el('select');for(const [v,t] of options){const o=el('option',t);o.value=v;e.append(o);}return field(label,e);};
 const input=(label,limit,mode='text')=>{const i=el('input');i.maxLength=limit;i.inputMode=mode;return field(label,i);};
 const asset=pick('Asset',[['COIN','Coin'],['DIAMOND','Diamond']]),direction=pick('Action',[['add','Add'],['deduct','Deduct']]);
 const scope=pick('Scope',[['selected','Selected Public IDs'],['country','Country'],['role_country','Role and country'],['agency','Agency'],['team','Agency team'],['all','All active non-Founder IDs']]);
 const units=input('Whole units per person',13,'numeric'),ids=input('Public IDs (1–20 preview; up to 100 manifest)',2100),country=input('Country code',2),role=input('Active role key',48),reason=input('Audit reason',250);
 const run=el('button','Preview only');run.type='submit';run.className='mini';form.append(run);
 let generation=0,busy=false,gates=null,prepared=null,lastPreview=null,switchBusy=false,switchHeld=false,commandBusy=false,gateEpoch=0;
 const refreshFields=()=>{
  ids.parentElement.hidden=scope.value!=='selected';country.parentElement.hidden=scope.value==='selected';role.parentElement.hidden=scope.value!=='role_country';
 };
 for(const i of [asset,direction,scope,units,ids,country,role,reason])i.oninput=()=>{generation++;results.replaceChildren();status.textContent='';prepared=null;lastPreview=null;reviewBox.checked=false;gateReview.checked=false;refreshFields();updateFuture();};

 let storage=null;try{storage=d.defaultView?.localStorage||null;}catch{}
 const locks=d.defaultView?.navigator?.locks;
 const controller=createScopedWalletOwner({client,origin,actor,isCurrent:live,storage,locks});
 future.append(el('legend','Guarded wallet controls'));
 const futureStatus=el('p','Future commands require independent server admission and exact selected IDs.');futureStatus.setAttribute('role','status');future.append(futureStatus);
 const make=(tag,name)=>{const f=el(tag);const l=el('label',name);l.append(f);future.append(l);return f;};
 const gateIntent=make('select','Command gate change');
 for(const [v,l] of [['','Choose gate action'],['enable','Enable admitted asset'],['disable','Disable asset commands']]){const o=el('option',l);o.value=v;gateIntent.append(o);}
 const gateRef=make('input','Independent admission reference'),gateReason=make('input','Gate audit reason'),gateReview=make('input','I reviewed this exact gate change');
 gateRef.maxLength=200;gateReason.maxLength=250;gateReview.type='checkbox';
 const button=t=>{const b=el('button',t);b.type='button';b.className='mini';future.append(b);return b;};
 const switchGate=button('Save gate change'),refreshGate=button('Refresh gate readback'),prepare=button('Prepare exact selected command');
 const reviewBox=make('input','I reviewed the exact selected IDs and amounts');reviewBox.type='checkbox';
 const confirm=button('Confirm selected adjustment'),recover=button('Check saved command');
 const credentials=()=>Boolean(storage&&locks?.request);
 const assetGate=()=>gates?.assets?.[asset.value];
 const auditText=(s,min,max)=>(s.trim().length>=min&&s.trim().length<=max&&!/[\x00-\x1f\x7f]/.test(s));
 const verifiedGate=g=>g?.actor_id===actor&&g.lane===lane&&g.teamAndAllExecution===false&&g.reversalSupported===false&&
  ['COIN','DIAMOND'].every(a=>typeof g.assets?.[a]?.enabled==='boolean'&&typeof g.assets?.[a]?.admitted==='boolean'&&digits(g.assets?.[a]?.revision,max,true));
 const readGate=async()=>{const g=await call(gateRpc);if(!verifiedGate(g))throw Error('Gate shape not verified');return g;};
 const setGate=g=>{
  gates=g;const fmt=a=>g.assets[a].enabled?(g.assets[a].admitted?'ON':'ON · admission unverified'):(g.assets[a].admitted?'OFF · admitted':'OFF · held');
  gate.textContent='Server commands: Coin '+fmt('COIN')+' · Diamond '+fmt('DIAMOND')+'.';
 };
 const canPrepare=()=>Boolean(assetGate()?.enabled&&assetGate()?.admitted&&credentials()&&lastPreview?.status==='scope_verified_dry_run'&&scope.value==='selected');
 const canSwitch=()=>Boolean(!switchHeld&&!switchBusy&&!commandBusy&&assetGate()&&gateReview.checked&&auditText(gateReason.value,8,250)&&
  (gateIntent.value==='enable'&&!assetGate().enabled&&assetGate().admitted&&auditText(gateRef.value,8,200)||
   gateIntent.value==='disable'&&assetGate().enabled));
 const updateFuture=()=>{
  switchGate.disabled=!canSwitch();refreshGate.disabled=switchBusy||commandBusy;
  gateIntent.disabled=switchHeld||!assetGate()||switchBusy;gateReview.disabled=gateIntent.disabled;
  prepare.disabled=commandBusy||switchBusy||busy||!canPrepare();
  reviewBox.disabled=!prepared||commandBusy;confirm.disabled=!prepared||!reviewBox.checked||!canPrepare()||commandBusy||switchBusy;
  recover.disabled=!credentials()||commandBusy||switchBusy;
 };
 const inputs=()=>({asset:asset.value,direction:direction.value,scope:scope.value,units:units.value.trim(),publicIds:ids.value,country:country.value.trim().toUpperCase(),role:role.value.trim(),reason:reason.value});
 const refreshGateState=async()=>{const epoch=++gateEpoch;try{const g=await readGate();if(live()&&epoch===gateEpoch){setGate(g);switchHeld=false;}}catch{if(live()&&epoch===gateEpoch){gates=null;switchHeld=true;gate.textContent='Server command status could not be verified. Preview remains available.';}}finally{if(live()&&epoch===gateEpoch)updateFuture();}};
 for(const control of [gateIntent,gateRef,gateReason])control.oninput=()=>{gateReview.checked=false;updateFuture();};
 gateReview.onchange=updateFuture;reviewBox.onchange=updateFuture;
 refreshGate.onclick=()=>{if(!live()||switchBusy||commandBusy)return;gateReview.checked=false;return refreshGateState();};
 switchGate.onclick=async()=>{
  if(!live()||!canSwitch())return;
  const selected=asset.value,before=assetGate(),next=gateIntent.value==='enable',epoch=++gateEpoch;switchBusy=true;gateReview.checked=false;prepared=null;updateFuture();
  try{
   const r=await call(gateSetRpc,{p_asset:selected,p_expected:before.revision,p_enabled:next,p_review_ref:next?gateRef.value.trim():null,p_reason:gateReason.value.trim()});
   const observed=await readGate(),want=(BigInt(before.revision)+1n).toString();
   const matches=v=>verifiedGate(v)&&v.assets[selected].enabled===next&&v.assets[selected].revision===want&&(!next||v.assets[selected].admitted===true);
   if(!live()||epoch!==gateEpoch||!matches(r)||!matches(observed))throw Error('Gate readback mismatch');
   setGate(observed);futureStatus.textContent='Gate change verified. No balances changed.';
  }catch{if(live()){switchHeld=true;futureStatus.textContent='Gate result unconfirmed. Refresh before trying again.';}}
  finally{switchBusy=false;if(live())updateFuture();}
 };
 prepare.onclick=async()=>{
  if(!live()||!canPrepare()||prepare.disabled)return;const t=generation;commandBusy=true;prepared=null;reviewBox.checked=false;updateFuture();
  try{const q=await controller.candidate(inputs());if(live()&&t===generation){
   const delta=(q.direction==='add'?1n:-1n)*BigInt(q.exactUnits);
   if(q.rows.length!==q.recipients.length||JSON.stringify(q.rows.map(r=>r.publicId))!==JSON.stringify(q.recipients)
    ||!q.rows.every(r=>r.status==='preview_only'&&digits(r.before,max,true)&&digits(r.after,max,true)&&BigInt(r.before)+delta===BigInt(r.after)))throw Error('Stored command balances changed.');
   prepared=q;results.replaceChildren();
   const uniform=el('ul');for(const r of q.rows)uniform.append(el('li',r.publicId+' · '+r.before+' → '+r.after));
   results.append(uniform);futureStatus.textContent='Exact selected command prepared: '+q.recipients.join(', ')+' · '+q.exactUnits+' per ID. No balances changed yet.';
  }}
  catch{if(live()&&t===generation)futureStatus.textContent='Command preparation blocked or unavailable. No balance change was verified.';}
  finally{commandBusy=false;if(live())updateFuture();}
 };
 confirm.onclick=async()=>{
  if(!live()||confirm.disabled||!prepared||!reviewBox.checked||!canPrepare())return;const q=prepared;prepared=null;reviewBox.checked=false;commandBusy=true;updateFuture();
  try{const r=await controller.submit(q,true);if(live())futureStatus.textContent='Verified canonical receipt: '+r.commandId+'.';}
  catch{if(live())futureStatus.textContent='Outcome unconfirmed. Check the saved command before sending a different one.';}
  finally{commandBusy=false;if(live())updateFuture();}
 };
 recover.onclick=async()=>{
  if(!live()||recover.disabled)return;commandBusy=true;updateFuture();
  try{const r=await controller.recover(false);if(live())futureStatus.textContent=r.outcome==='committed'?'Verified canonical receipt: '+r.commandId+'.':r.outcome==='no_saved_command'?'No saved command.':'Saved command not yet observed. No replacement was sent.';}
  catch{if(live())futureStatus.textContent='Saved command could not be verified.';}
  finally{commandBusy=false;if(live())updateFuture();}
 };

 const batchPanel=el('section');batchPanel.setAttribute('aria-label','Immutable batch preview');batchPanel.append(el('h4','Batch manifest preview'));
 batchPanel.append(el('p','Uses the same values above. Up to 100 exact IDs, 20 per page. A larger scope returns sampled IDs only. This panel does not authorize or dispatch batches.'));
 const agencyLabel=el('label','Agency owner Public ID'), agencyOwner=el('input');agencyOwner.inputMode='numeric';agencyOwner.maxLength=19;agencyLabel.append(agencyOwner);form.insertBefore(agencyLabel,run);
 const batchCreate=el('button','Save immutable batch preview'),batchOpen=el('button','Read saved manifest');
 const prevPage=el('button','Previous chunk'),nextPage=el('button','Next chunk');
 for(const b of [batchCreate,batchOpen,prevPage,nextPage])b.type='button';
 const manifestInput=el('input');manifestInput.maxLength=36;manifestInput.setAttribute('aria-label','Manifest ID');
 const batchStatus=el('p'),batchReport=el('div'),batchAuthority=el('p','Batch authorization and dispatch are held. This section is read-only.');
 batchStatus.setAttribute('role','status');batchAuthority.setAttribute('role','status');
 batchPanel.append(batchCreate,manifestInput,batchOpen,prevPage,nextPage,batchStatus,batchReport,batchAuthority);section.append(batchPanel);
 // Read-only BD lookup is deliberately not a manifest scope or a selector shortcut.
 const bdRoster=el('section');bdRoster.setAttribute('aria-label','BD roster preview');
 const bdInput=el('input');bdInput.inputMode='numeric';bdInput.setAttribute('aria-label','BD Public ID');
 const bdButton=el('button','Preview approved BD roster');bdButton.type='button';
 const bdOut=el('p');bdOut.setAttribute('role','status');
 bdRoster.append(el('h4','BD roster'),el('p','Shows current approved Agency links. This does not select recipients, save a manifest, or change a balance.'),bdInput,bdButton,bdOut);
 batchPanel.append(bdRoster);
 let bdSequence=0;
 bdInput.oninput=()=>{bdSequence++;bdOut.textContent='';bdButton.disabled=false;};
 bdButton.onclick=async()=>{
  const id=bdInput.value.trim(),seq=++bdSequence;
  if(!/^[1-9][0-9]{0,18}$/.test(id)||BigInt(id)>9223372036854775807n){bdOut.textContent='Enter the exact BD Public ID.';return;}
  bdButton.disabled=true;bdOut.textContent='Checking approved links…';
  try{
   const x=await call('owner_preview_wallet_bd_roster_v1',{p_bd_public_id:id});if(!live()||seq!==bdSequence)return;
   if(x?.schemaVersion!==1||x.actorId!==actor||x.lane!==lane||x.bdPublicId!==id||x.scope!=='approved_bd_agency_roster'||
    x.readOnly!==true||x.posted!==false||x.manifestAvailable!==false||x.authorizationAvailable!==false||
    !/^\d{4}-\d{2}-01$/.test(x.month)||!Number.isSafeInteger(x.agencyCount)||x.agencyCount<0||
    !Array.isArray(x.publicIds)||x.publicIds.length>100||!x.publicIds.every(i=>typeof i==='string'&&/^[1-9][0-9]{0,18}$/.test(i))||
    new Set(x.publicIds).size!==x.publicIds.length||!['roster_verified','no_approved_agency_links','roster_held','over_capacity'].includes(x.status)||
    (x.status==='roster_verified'?(x.recipientCount!==x.publicIds.length||x.agencyCount<1):x.publicIds.length!==0))
      throw Error('The BD roster could not be verified.');
   bdOut.textContent=x.status==='roster_verified'?x.month+' · '+x.agencyCount+' agencies · '+x.recipientCount+' verified IDs: '+x.publicIds.join(', '):
    x.status==='no_approved_agency_links'?'No approved Agency links for this BD.':
    x.status==='over_capacity'?'More than 100 verified IDs; no recipient list is shown.':'The roster is held because Agency or membership evidence is inconsistent.';
  }catch{if(live()&&seq===bdSequence)bdOut.textContent='The BD roster could not be verified. No balance changed.';}
  finally{if(live()&&seq===bdSequence)bdButton.disabled=false;}
 };
 let batchBusy=false,plan=null,pageno=1,batchRun=0;
 const batchInput=()=>{
  const a=asset.value,dir=direction.value,unit=units.value.trim(),mode=scope.value,r=reason.value.trim(),owner=agencyOwner.value.trim();
  if(!['COIN','DIAMOND'].includes(a)||!['add','deduct'].includes(dir)||!digits(unit,1000000000000n)||r.length<8||r.length>250||/[\x00-\x1f\x7f]/.test(r))throw Error('Enter exact whole units and an audit reason.');
  const p={p_asset:a,p_direction:dir,p_units:unit,p_scope:mode,p_public_ids:null,p_country:null,p_role:null,p_agency_public_id:null,p_reason:r};
  if(mode==='selected'){
   const list=ids.value.trim().split(/[\s,]+/);
   if(list.length<1||list.length>100||new Set(list).size!==list.length||!list.every(v=>digits(v,max)))throw Error('Enter 1–100 distinct Public IDs for the manifest.');
   p.p_public_ids=list.sort((a,b)=>BigInt(a)<BigInt(b)?-1:1);
  }else if(mode==='country'||mode==='role_country'){
   const cc=country.value.trim().toUpperCase(),rk=role.value.trim();
   if(!/^[A-Z]{2}$/.test(cc)||mode==='role_country'&&!/^[a-z][a-z0-9_]{1,47}$/.test(rk))throw Error('Country or role key is invalid.');
   p.p_country=cc;if(mode==='role_country')p.p_role=rk;
  }else if(mode==='agency'||mode==='team'){
   if(!digits(owner,max))throw Error('Enter the exact active agency owner Public ID.');
   p.p_agency_public_id=owner;
  }else if(mode!=='all')throw Error('Unsupported manifest scope.');
  return p;
 };
 const count=n=>Number.isInteger(n)&&n>=0&&n<=100;
 const wide=s=>typeof s==='string'&&/^(0|[1-9][0-9]{0,24})$/.test(s);
 const validPlan=p=>{
  const t=p?.totals,i=p?.intent,d=Math.ceil((t?.recipientCount||0)/20);
  if(p?.schemaVersion!==1||p.actorId!==actor||p.lane!==lane||p.confirmAvailable!==false||p.posted!==false||!uuid(p.manifestId)||!hex(p.digest)||
   !t||!i||!['COIN','DIAMOND'].includes(i.asset)||!['add','deduct'].includes(i.direction)||!digits(i.unitsPerUser,1000000000000n)||
   ![t.recipientCount,t.eligibleCount,t.blockedCount,t.chunkCount].every(count)||t.recipientCount<1||t.eligibleCount+t.blockedCount!==t.recipientCount||t.chunkCount!==d||
   ![t.requestedUnits,t.eligibleAdjustmentUnits,t.eligibleBeforeBalance,t.eligibleAfterBalance].every(wide))return false;
  const u=BigInt(i.unitsPerUser),sign=i.direction==='add'?1n:-1n;
  return BigInt(t.requestedUnits)===u*BigInt(t.recipientCount)&&BigInt(t.eligibleAdjustmentUnits)===u*BigInt(t.eligibleCount)&&
   BigInt(t.eligibleAfterBalance)-BigInt(t.eligibleBeforeBalance)===sign*BigInt(t.eligibleAdjustmentUnits);
 };
 const navBatch=()=>{
  const group=scope.value==='agency'||scope.value==='team';
  agencyLabel.hidden=!group;run.disabled=busy||group||scope.value==='all';
  prevPage.disabled=batchBusy||!plan||pageno<=1;nextPage.disabled=batchBusy||!plan||pageno>=plan.totals.chunkCount;
  batchCreate.disabled=batchBusy;batchOpen.disabled=batchBusy;
 };
 const renderBatch=(x,page)=>{
  const p=x?.page,t=x.totals;
  if(!p||p.chunk!==page||!Array.isArray(p.rows)||!Array.isArray(p.publicIds)||p.publicIds.length<1||p.publicIds.length>20||
   p.rows.length!==p.publicIds.length||new Set(p.publicIds).size!==p.publicIds.length||!p.publicIds.every(v=>digits(v,max))||
   JSON.stringify(p.rows.map(r=>r?.publicId))!==JSON.stringify(p.publicIds)||!Array.isArray(x.progress)||x.progress.length!==t.chunkCount||
   !x.progress.every((v,i)=>v.chunk===i+1&&['not_started','blocked_dry_run','committed','reconciliation_required'].includes(v.state)))
   throw Error('Exact chunk could not be verified.');
  const delta=BigInt(x.intent.unitsPerUser)*(x.intent.direction==='add'?1n:-1n);
  if(!p.rows.every(r=>r.status==='preview_only'?digits(r.before,max,true)&&digits(r.after,max,true)&&BigInt(r.after)-BigInt(r.before)===delta:
    Object.hasOwn(blocks,r.status)&&r.before===null&&r.after===null))throw Error('Chunk balances could not be verified.');
  batchReport.replaceChildren(el('p','Manifest '+x.manifestId+' · '+t.recipientCount+' exact IDs across '+t.chunkCount+' chunks.'),
   el('p','Requested '+t.requestedUnits+' units · preview-eligible '+t.eligibleAdjustmentUnits+' · '+t.blockedCount+' blocked.'),
   el('p','Eligible balances: '+t.eligibleBeforeBalance+' → '+t.eligibleAfterBalance+'. No adjustment authorized here.'),
   el('p','Chunk '+page+' of '+t.chunkCount+' · '+p.state.replaceAll('_',' ')));
  const list=el('ul');for(const r of p.rows)list.append(el('li',r.publicId+' · '+(r.status==='preview_only'?r.before+' → '+r.after:blocks[r.status])));
  batchReport.append(list);if(x.expired)batchReport.append(el('p','This manifest is expired for authorization; history remains readable.'));
 };
 const readBatch=async(id,page,stamp)=>{
  const x=await call(manifestReadRpc,{p_manifest:id,p_page:page});if(!live()||stamp!==batchRun)return;
  if(!validPlan(x)||x.manifestId!==id||x.batchAuthority!=='not_admitted')throw Error('Manifest response could not be verified.');
  renderBatch(x,page);plan=x;pageno=page;manifestInput.value=id;batchStatus.textContent='Verified immutable manifest. No balances changed.';
  batchAuthority.textContent='Batch authorization and dispatch are held on this screen.';
  try{
   const z=await call(manifestAuthStatusRpc,{p_manifest:id});if(!live()||stamp!==batchRun)return;
   if(z?.schemaVersion!==1||z.actorId!==actor||z.lane!==lane||z.manifestId!==id||z.digest!==x.digest||z.automaticExecution!==false||
    typeof z.independentlyAdmitted!=='boolean'||typeof z.authorized!=='boolean')throw Error('Authority response could not be verified.');
   batchAuthority.textContent=(z.independentlyAdmitted?'Independent backend admission recorded.':'Independent backend admission is held.')+
    (z.authorized?' An explicit authorization is recorded.':' No batch authorization recorded.')+' This section never dispatches.';
  }catch{if(live()&&stamp===batchRun)batchAuthority.textContent='Batch authorization unavailable or unverified. This section never dispatches.';}
 };
 const operate=async work=>{
  if(!live()||batchBusy)return;const stamp=++batchRun;batchBusy=true;navBatch();try{await work(stamp);}
  catch(e){if(live()&&stamp===batchRun)batchStatus.textContent=(e instanceof Error?e.message:'Manifest unavailable.')+' No balance change was requested.';}
  finally{batchBusy=false;if(live())navBatch();}
 };
 batchCreate.onclick=()=>operate(async stamp=>{
  const supplied=batchInput(),x=await call(manifestCreateRpc,supplied);if(!live()||stamp!==batchRun)return;
  if(x?.schemaVersion!==1||x.actorId!==actor||x.lane!==lane||x.confirmAvailable!==false||x.posted!==false||x.scope?.kind!==supplied.p_scope||
   x.intent?.asset!==supplied.p_asset||x.intent?.direction!==supplied.p_direction||x.intent?.unitsPerUser!==supplied.p_units||
   x.scope?.country!==supplied.p_country||x.scope?.role!==supplied.p_role||x.scope?.agencyPublicId!==supplied.p_agency_public_id)
  throw Error('Manifest scope could not be verified.');
  if(x.manifestAvailable===true){
   if(!validPlan(x)||x.batchAuthority!=='not_admitted')throw Error('Complete plan could not be verified.');
   await readBatch(x.manifestId,1,stamp);if(plan?.digest!==x.digest&&live()&&stamp===batchRun){plan=null;batchReport.replaceChildren();throw Error('Stored manifest digest changed.');}return;
  }
  plan=null;batchReport.replaceChildren();
  if(x.status==='over_capacity_select_smaller_scope'&&x.totals===null&&Array.isArray(x.samplePublicIds)&&x.samplePublicIds.length<=20&&x.samplePublicIds.every(v=>digits(v,max))){
   batchStatus.textContent='Scope exceeds the bounded manifest. Sample IDs only, no complete totals: '+x.samplePublicIds.join(', ')+'. Narrow your selection.';
  }else if(x.status==='no_recipients'&&x.totals===null)batchStatus.textContent='No exact recipients found. No balances changed.';
  else throw Error('Manifest availability could not be verified.');
 });
 batchOpen.onclick=()=>operate(stamp=>{const id=manifestInput.value.trim();if(!uuid(id))throw Error('Enter a valid manifest ID.');return readBatch(id,1,stamp);});
 prevPage.onclick=()=>operate(stamp=>plan&&pageno>1?readBatch(plan.manifestId,pageno-1,stamp):undefined);
 nextPage.onclick=()=>operate(stamp=>plan&&pageno<plan.totals.chunkCount?readBatch(plan.manifestId,pageno+1,stamp):undefined);
 for(const control of [scope,agencyOwner])control.addEventListener('input',navBatch);
 navBatch();

 // Explicit prospective-only certificate action; no gate change, adjustment or dispatch.
 const certSection=el('fieldset');certSection.append(el('legend','Prospective Coin mirror certification'),el('p','This records an audited current Coin mirror certificate only. It does not prove a grant is nonredeemable, change any balance, authorize a batch, or enable a gate.'));
 const certField=(label,type='text')=>{const l=el('label',label),i=el('input');i.type=type;l.append(i);certSection.append(l);return i;};
 const certId=certField('Reviewed Public ID'),certBalance=certField('Expected current Coin balance'),certRef=certField('Private reviewed recovery/evidence reference'),certReview=certField('I reviewed the exact ID, balance and private evidence; certificate only','checkbox');
 certId.inputMode='numeric';certId.maxLength=19;certBalance.inputMode='numeric';certBalance.maxLength=19;certRef.maxLength=200;
 const certBtn=el('button','Record prospective certificate only'),certStatus=el('p');certBtn.type='button';certBtn.className='mini';certStatus.setAttribute('role','status');certSection.append(certBtn,certStatus);section.append(certSection);
 const certify=createCoinMirrorCertifier({client,actor,origin,isCurrent:live});
 certBtn.onclick=async()=>{if(!live()||certBtn.disabled)return;certBtn.disabled=true;try{const v=await certify({publicId:certId.value.trim(),expectedBalance:certBalance.value.trim(),reference:certRef.value,reviewed:certReview.checked});if(live()){certStatus.textContent='Prospective mirror certificate recorded for '+v.publicId+'. No balance changed; independent admission remains separate.';certReview.checked=false;}}catch(e){if(live())certStatus.textContent=e.message;}finally{if(live())certBtn.disabled=false;}};
 for(const i of [certId,certBalance,certRef])i.oninput=()=>{certReview.checked=false;certStatus.textContent='';};
 const oldReview=el('fieldset');oldReview.append(el('legend','Old Coin / Diamond availability review'),el('p','Read-only partial preview. Existing balances are preserved. Unclassified remainder is not verified genuine, and no hold can be activated here. Independent rights and recovery review is required.'));
 const oldReviewBtn=el('button','Review old balance availability'),oldReviewStatus=el('p'),oldReviewRows=el('div');oldReviewBtn.type='button';oldReviewBtn.className='mini';oldReviewStatus.setAttribute('role','status');oldReview.append(oldReviewBtn,oldReviewStatus,oldReviewRows);section.append(oldReview);
 const readOldReview=createOldAvailabilityReader({client,actor,origin,isCurrent:live});
 oldReviewBtn.onclick=async()=>{if(!live()||oldReviewBtn.disabled)return;oldReviewBtn.disabled=true;oldReviewRows.replaceChildren();oldReviewStatus.textContent='Checking exact matched wallets on this server…';
 try{const v=await readOldReview();if(!live())return;
 oldReviewRows.append(el('p',v.lane==='production'?'Production · partial review only':'Staging · partial review only'),
 el('p','Accounts in scope: '+v.walletCount+' · exact partial candidates: '+v.candidateCount),
 el('p','Coin: '+v.coinCount+' IDs · proposed temporary unavailable only: '+formatOldBalanceUnits(v.coinHoldPreview)),
 el('p','Diamond: '+v.diamondCount+' IDs · proposed temporary unavailable only: '+formatOldBalanceUnits(v.diamondHoldPreview)),
 el('p','Coin remainder unclassified (not verified genuine): '+formatOldBalanceUnits(v.coinRemainderUnclassified)),
 el('p','Diamond remainder unclassified (not verified genuine): '+formatOldBalanceUnits(v.diamondRemainderUnclassified)),
 el('p','January cutoff: 1 Jan 2027, 00:00 Riyadh. Checked: '+v.asOf+'. Independent review required; no activation available.'));
 oldReviewStatus.textContent='Verified read-only partial review. No balances changed.';
 }catch(e){if(live()){oldReviewRows.replaceChildren();oldReviewStatus.textContent=e instanceof Error?e.message:'Review unavailable. No balance change was requested.';}}finally{if(live())oldReviewBtn.disabled=false;}};
 refreshFields();root.replaceChildren(section);updateFuture();void refreshGateState();
 form.onsubmit=async e=>{
  e.preventDefault();if(!live()||busy||run.disabled)return;const t=++generation;let p;
  try{p=walletPreviewInput({asset:asset.value,direction:direction.value,scope:scope.value,units:units.value.trim(),ids:ids.value,country:country.value.trim().toUpperCase(),role:role.value.trim(),reason:reason.value});}
  catch(err){status.textContent=err.message;return;}
  busy=true;lastPreview=null;prepared=null;reviewBox.checked=false;run.disabled=true;updateFuture();results.replaceChildren();status.textContent='Checking exact wallets and permissions…';
  try{
   const x=verifiedPreview(await call(previewRpc,p),p,actor,lane);if(!live()||t!==generation)return;lastPreview=x;
   if(x.status==='no_exact_recipients'){status.textContent='No matching recipients. No balances changed.';return;}
   if(x.status==='sample_only_select_explicit_ids'){
    results.append(el('p','At least 21 match. Sample IDs only: '+x.recipients.join(', ')+'. Select exact IDs for individual balance previews.'));
    status.textContent='No group adjustment is available here. No balances changed.';return;
   }
   const list=el('ul');for(const r of x.rows)list.append(el('li',r.publicId+' · '+(r.status==='preview_only'?r.before+' → '+r.after:blocks[r.status])));
   results.append(list);
   status.textContent=x.blockedCount?'Some rows are held. No balances changed.':'Preview verified. No balances changed.';
  }catch{if(live()&&t===generation)status.textContent='Preview could not be verified. No balances changed.';}
  finally{busy=false;if(live()){navBatch();updateFuture();}}
 };
}

// Reviewed prospective Coin Mirror certificate. Separate from asset gates or balance commands.
// Exactly ONE user at a time; never dispatch or retry, no local storage of private review details.
export function createCoinMirrorCertifier({client,actor,origin,isCurrent}){
 const lane=LANES[origin];if(!lane||!uuid(actor)||typeof isCurrent!=='function'||!client?.auth?.getSession)throw Error('Verified Founder required.');
 const session=async()=>{const r=await client.auth.getSession(),a=r.data?.session,t=a?.access_token;
 if(r.error||!isCurrent()||a?.user?.id!==actor||typeof t!=='string'||String(client.supabaseUrl).replace(/\/$/,'')!==origin)throw Error('Founder session changed.');
 const jwt=JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
 if(jwt.sub!==actor||jwt.iss!==origin+'/auth/v1'||jwt.is_anonymous===true||jwt.is_anonymous==='true')throw Error('Founder lane not verified.');return t};
 const rpc=async(name,args,token)=>{if(await session()!==token)throw Error('Founder session changed before request.');
 const r=await client.rpc(name,args).setHeader('Authorization','Bearer '+token);if(await session()!==token)throw Error('Session changed; verify outcome independently, never retry automatically.');
 if(r.error)throw Error('Server refused or result unverified; check audited certification independently before trying again.');return r.data};
 const gate=async token=>{const g=await rpc('owner_read_wallet_adjustment_gate_v1',{},token);if(g?.actor_id!==actor||g.lane!==lane||!['COIN','DIAMOND'].every(a=>typeof g.assets?.[a]?.enabled==='boolean'&&typeof g.assets[a].admitted==='boolean'&&typeof g.assets[a].revision==='string'))throw Error('Founder/lane gate readback failed.');return g};
 let busy=false;
 return async({publicId,expectedBalance,reference,reviewed})=>{
 if(busy)throw Error('Certificate request already in flight.');busy=true;
 try{
 const ref=typeof reference==='string'?reference.trim():'';
 if(reviewed!==true||!value(publicId,9223372036854775807n)||publicId==='100000'||(lane==='staging'&&publicId==='103374')||typeof expectedBalance!=='string'||!(/^(0|[1-9][0-9]{0,18})$/).test(expectedBalance)||BigInt(expectedBalance)>9223372036854775807n||ref.length<8||ref.length>200||/[\x00-\x1f\x7f]/.test(ref))throw Error('Review one exact non-Founder ID, current balance, and private evidence reference.');
 const token=await session(),beforeGate=await gate(token),direction=expectedBalance==='0'?'add':'deduct';
 const q=await rpc('owner_preview_scoped_wallet_adjustment_v1',{p_asset:'COIN',p_direction:direction,p_units:'1',p_scope:'selected',p_public_ids:[publicId],p_country:null,p_role:null,p_reason:'Prospective mirror certificate reviewed balance check only.'},token);
 if(q?.actor_id!==actor||q.lane!==lane||q.readOnly!==true||q.posted!==false||q.confirmAvailable!==false||q.status!=='scope_verified_dry_run'||q.recipients?.length!==1||q.recipients[0]!==publicId||q.rows?.length!==1||q.rows[0]?.publicId!==publicId||q.rows[0]?.status!=='preview_only'||q.rows[0]?.before!==expectedBalance)throw Error('Reviewed current balance or eligibility changed. No certificate requested.');
 const result=await rpc('owner_certify_coin_wallet_mirror_v1',{p_public_id:publicId,p_reference:ref},token);
 if(result?.publicId!==publicId||result.balance!==expectedBalance||result.prospectiveOnly!==true||result.posted!==false||!Number.isFinite(Date.parse(result.certifiedAt)))throw Error('Certificate outcome unverified; check audited history. No automatic retry.');
 const afterGate=await gate(token);if(['COIN','DIAMOND'].some(a=>beforeGate.assets[a].enabled!==afterGate.assets[a].enabled||beforeGate.assets[a].admitted!==afterGate.assets[a].admitted||beforeGate.assets[a].revision!==afterGate.assets[a].revision))throw Error('Gate readback changed concurrently; independently review. No automatic retry.');
 return result;
 }finally{busy=false;}
 };
}

// Read-only partial old-balance availability review; no hold, authorization, dispatch, or balance writes.
export const formatOldBalanceUnits=value=>{
 if(typeof value!=='string'||!/^(0|[1-9][0-9]{0,29})$/.test(value))throw Error('Invalid exact amount.');
 return value.replace(/\B(?=(\d{3})+(?!\d))/g,',');
};
export function createOldAvailabilityReader({client,actor,origin,isCurrent}){
 const lane=LANES[origin];if(!lane||!uuid(actor)||typeof isCurrent!=='function'||!client?.auth?.getSession)throw Error('Verified Founder required.');
 const session=async()=>{const r=await client.auth.getSession(),a=r.data?.session,t=a?.access_token;
 if(r.error||!isCurrent()||a?.user?.id!==actor||typeof t!=='string'||String(client.supabaseUrl).replace(/\/$/,'')!==origin||t.split('.').length!==3)throw Error('Founder session changed.');
 const jwt=JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
 if(jwt.sub!==actor||jwt.iss!==origin+'/auth/v1'||jwt.is_anonymous===true||jwt.is_anonymous==='true')throw Error('Founder lane not verified.');return t;};
 const integer=x=>Number.isSafeInteger(x)&&x>=0;
 const amount=x=>typeof x==='string'&&/^(0|[1-9][0-9]{0,29})$/.test(x);
 let busy=false;
 return async()=>{if(busy)throw Error('Review already in progress.');busy=true;
 try{
 const token=await session();const r=await client.rpc('owner_read_old_wallet_hold_preview_v1',{}).setHeader('Authorization','Bearer '+token);
 if(await session()!==token||r.error)throw Error('Old-balance review could not be verified. No balance change was requested.');
 const v=r.data,projectRef=new URL(origin).hostname.split('.')[0], counts=[v?.walletCount,v?.candidateCount,v?.coinCount,v?.diamondCount], amounts=[v?.coinHoldPreview,v?.diamondHoldPreview,v?.coinRemainderUnclassified,v?.diamondRemainderUnclassified];
 if(v?.schemaVersion!==1||v.actorId!==actor||v.lane!==lane||v.projectRef!==projectRef||v.cutoff!=='2026-12-31T21:00:00Z'||!Number.isFinite(Date.parse(v.asOf))||
 v.readOnly!==true||v.posted!==false||v.canActivate!==false||v.balanceChanged!==false||v.independentReviewRequired!==true||!hex(v.materialDigest)||
 !counts.every(integer)||!amounts.every(amount)||v.candidateCount>v.walletCount||v.coinCount>v.candidateCount||v.diamondCount>v.candidateCount||v.candidateCount>v.coinCount+v.diamondCount||
 (v.coinCount===0)!==(v.coinHoldPreview==='0')||(v.diamondCount===0)!==(v.diamondHoldPreview==='0'))
 throw Error('Exact partial review response could not be verified. No balance change was requested.');
 return Object.freeze({lane:v.lane,asOf:v.asOf,cutoff:v.cutoff,walletCount:v.walletCount,candidateCount:v.candidateCount,coinCount:v.coinCount,diamondCount:v.diamondCount,
 coinHoldPreview:v.coinHoldPreview,diamondHoldPreview:v.diamondHoldPreview,coinRemainderUnclassified:v.coinRemainderUnclassified,diamondRemainderUnclassified:v.diamondRemainderUnclassified,materialDigest:v.materialDigest});
 }finally{busy=false;}
 };
}
