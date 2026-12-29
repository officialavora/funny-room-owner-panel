const STAGE='https://supaxsiylqysvzutwjrw.supabase.co',PROD='https://zspcgyhchaqpiyujyxqp.supabase.co';
const laneFor=o=>o===STAGE?'staging':o===PROD?'production':null;
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x),rev=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<9223372036854775807n;
const keys=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const windows=['15_days','30_days','lifetime'],titles={'15_days':'15 days','30_days':'30 days',lifetime:'Lifetime'};
const eq=(a,b)=>JSON.stringify(a,Object.keys(a).sort())===JSON.stringify(b,Object.keys(b).sort());
export function verifyInviteRechargeOwner(r,{actor,lane}){
 if(!uuid(actor)||!['staging','production'].includes(lane)||!keys(r,['schema','environment','revision','supersedes_reference_revision','status','basis_points','earning_window','earning_window_days','earning_window_options','metric','beneficiary','calculation','source','qualified','admitted','payable','cutover_at','backfill_allowed','activation_available','actor_id'])||r.actor_id!==actor||r.environment!==lane||!rev(r.revision)||r.supersedes_reference_revision!=='1'||r.schema!=='invite-recharge-reward-terms-v3'||r.status!=='owner_selected_pending_qualification'||r.source!=='owner_confirmed_proposal_20261225'||r.metric!=='verified_paid_recharge_base_coins'||r.beneficiary!=='inviter'||r.calculation!=='cumulative_floor_once_per_source'||[r.qualified,r.admitted,r.payable,r.backfill_allowed,r.activation_available].some(v=>v!==false)||r.cutover_at!==null||!windows.includes(r.earning_window)||r.earning_window_days!==({'15_days':15,'30_days':30,lifetime:null})[r.earning_window]||JSON.stringify(r.earning_window_options)!==JSON.stringify(windows)||!Number.isInteger(r.basis_points)||r.basis_points<1||r.basis_points>10000)throw Error('Invite recharge reward terms unverified');return {...r};
}
export function inviteRechargeArgs(before,{window,percent}){
 verifyInviteRechargeOwner(before,{actor:before?.actor_id,lane:before?.environment});
 if(!rev(before?.revision)||!windows.includes(window)||typeof percent!=='string'||!/^(0|[1-9][0-9]{0,2})(\.[0-9]{1,2})?$/.test(percent))throw Error('Use a valid period and percentage (up to two decimals).');
 const [w,f='']=percent.split('.'),bps=Number(w)*100+Number(f.padEnd(2,'0'));if(bps<1||bps>10000)throw Error('Rate must be 0.01% to 100%.');
 return {p_expected_revision:before.revision,p_earning_window:window,p_basis_points:bps};
}
export async function saveInviteRechargeTerms({before,args,read,call,isCurrent}){
 const context={actor:before?.actor_id,lane:before?.environment};verifyInviteRechargeOwner(before,context);
 if(!keys(args,['p_expected_revision','p_earning_window','p_basis_points'])||args.p_expected_revision!==before.revision||!windows.includes(args.p_earning_window)||!Number.isInteger(args.p_basis_points)||args.p_basis_points<1||args.p_basis_points>10000)throw Error('Invalid held terms change');
 if(!isCurrent()||!eq(verifyInviteRechargeOwner(await read(),context),before)||!isCurrent())throw Error('Terms changed. Reload.');
 if(before.earning_window===args.p_earning_window&&before.basis_points===args.p_basis_points)return before;
 const returned=verifyInviteRechargeOwner(await call('owner_save_invite_recharge_reward_terms_v3',args),context);if(!isCurrent())throw Error('Save outcome unverified. Reload.');
 const after=verifyInviteRechargeOwner(await read(),context);if(!isCurrent()||!eq(returned,after)||after.revision!==(BigInt(before.revision)+1n).toString()||after.earning_window!==args.p_earning_window||after.basis_points!==args.p_basis_points)throw Error('Save readback unverified. Reload.');return after;
}

// Review capture only: no activation, payout, grant, or historical backfill.
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const stamp=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
export function verifyInviteSourceReadiness(r,{actor,lane,revision}){
 if(!r||r.actorId!==actor||r.environment!==lane||r.termsRevision!==revision||r.basisPoints!==50||r.earningWindow!=='30_days'||[r.qualified,r.admitted,r.payable,r.activationAvailable,r.moneyChanged,r.backfillAllowed].some(v=>v!==false)||r.verifiedCountryProviderRequired!==true||r.review_limit!==500||typeof r.review_capped!=='boolean'||!uint(r.review_proofs)||r.review_proofs>500||r.review_start!==null&&!stamp(r.review_start))throw Error('Invite review unverified');
 if(r.review_capped){if([r.currently_exact_sources,r.reversal_or_drift_held,r.review_preview_reward_coins].some(v=>v!==null))throw Error('Invite review limit unverified');}
 else if(!uint(r.currently_exact_sources)||!uint(r.reversal_or_drift_held)||r.currently_exact_sources+r.reversal_or_drift_held!==r.review_proofs||typeof r.review_preview_reward_coins!=='string'||!/^(0|[1-9][0-9]{0,29})$/.test(r.review_preview_reward_coins))throw Error('Invite review counts unverified');
 return r;
}
export function verifyInviteSourceOpened(r,{actor,lane,revision,requestId}){
 if(!r||r.actorId!==actor||r.environment!==lane||r.termsRevision!==revision||r.requestId!==requestId||r.captureReviewOnly!==true||[r.qualified,r.admitted,r.payable,r.activationAvailable,r.moneyChanged,r.backfillAllowed].some(x=>x!==false)||!stamp(r.review_start))throw Error('Invite review result unverified');
 return r;
}

export async function mountInviteRechargeOwnerTerms({root,client,actor,origin,isCurrent,confirmAction=q=>globalThis.confirm?.(q)===true}){
 const lane=laneFor(origin),valid=()=>Boolean(root?.isConnected&&isCurrent());
 if(!lane||client?.supabaseUrl?.replace(/\/$/,'')!==origin||!uuid(actor)||!valid()||root.querySelector('[data-invite-recharge-terms]'))return false;
 const d=root.ownerDocument,E=(tag,txt)=>{const el=d.createElement(tag);if(txt!==undefined)el.textContent=txt;return el;},card=E('section');card.className='card section';card.dataset.inviteRechargeTerms='';root.append(card);
 const live=()=>valid()&&card.isConnected;let before=null,busy=false,sid=null;const status=E('p'),details=E('div');status.setAttribute('role','status');
 const bounded=p=>{let t;return Promise.race([Promise.resolve(p),new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('Outcome unverified; reload.')),12000);})]).finally(()=>clearTimeout(t));};
 async function token(){if(!live())throw Error('Page changed');const r=await bounded(client.auth.getSession()),session=r?.data?.session,k=session?.access_token;if(r.error||session?.user?.id!==actor||typeof k!=='string'||k.split('.').length!==3||!live())throw Error('Founder session required');const p=k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'),j=JSON.parse(atob(p.padEnd(Math.ceil(p.length/4)*4,'=')));if(j.sub!==actor||j.iss!==origin+'/auth/v1'||j.role!=='authenticated'||j.is_anonymous!==false||!uuid(j.session_id)||!Number.isSafeInteger(j.exp)||j.exp*1000<=Date.now()||sid!==null&&sid!==j.session_id)throw Error('Exact Founder session required');sid=j.session_id;return k;}
 async function call(name,args={}){if(!((name==='owner_read_invite_recharge_reward_terms_v3'&&keys(args,[]))||(name==='owner_save_invite_recharge_reward_terms_v3'&&keys(args,['p_expected_revision','p_earning_window','p_basis_points']))))throw Error('Unsupported terms action');const k=await token(),q=client.rpc(name,args);if(typeof q?.setHeader!=='function')throw Error('Verified transport required');const r=await bounded(q.setHeader('Authorization','Bearer '+k));if(r.error||await token()!==k||!live())throw Error('Result unverified. Reload.');return verifyInviteRechargeOwner(r.data,{actor,lane});}
 const reviewPane=E('div'),reviewStatus=E('p');reviewStatus.setAttribute('role','status');reviewPane.append(E('h4','Invite paid recharge source review'),reviewStatus);let reviewLoaded=null;
 async function reviewCall(name,args={}){
  if(!((name==='owner_invite_recharge_source_readiness_held_v1'&&keys(args,[]))||(name==='owner_open_invite_recharge_source_review_held_v1'&&keys(args,['p_expected_revision','p_request_id','p_reason'])&&rev(args.p_expected_revision)&&uuid(args.p_request_id)&&typeof args.p_reason==='string'&&args.p_reason.trim().length>=4&&args.p_reason.trim().length<=250)))throw Error('Unsupported Invite review action');
  const k=await token(),q=client.rpc(name,args);if(typeof q?.setHeader!=='function')throw Error('Verified transport required');const r=await bounded(q.setHeader('Authorization','Bearer '+k));if(r.error||await token()!==k||!live())throw Error('Invite review result unverified. Reload.');return r.data;
 }
 async function refreshReview(){
  reviewPane.replaceChildren(E('h4','Invite paid recharge source review'),reviewStatus);reviewLoaded=null;
  if(!before||before.basis_points!==50||before.earning_window!=='30_days'){reviewStatus.textContent='Review requires the approved 0.50% / 30-day terms. No admission or payment.';return;}
  const revision=before.revision,context={actor,lane,revision};
  try{const x=verifyInviteSourceReadiness(await reviewCall('owner_invite_recharge_source_readiness_held_v1'),context);if(!live()||before?.revision!==revision)return;reviewLoaded=x;
   reviewStatus.textContent=x.review_start?'Prospective evidence review started. No payout admission.':'Review capture is not started. No payout admission.';
   const txt=x.review_capped?'More than 500 records: no partial reward estimate.':'Verified review sources: '+x.currently_exact_sources+' · reversed or changed held: '+x.reversal_or_drift_held+' · preview only Coins: '+x.review_preview_reward_coins;
   reviewPane.append(E('p',txt),E('p','Only future exact code/link and verified paid recharge evidence; country/provider admission is separate. No historical rewards or money will be released.'));
   if(x.review_start===null){const reason=E('input');reason.type='text';reason.maxLength=250;reason.setAttribute('aria-label','Reason for opening future source review');const open=E('button','Start future evidence review only');open.type='button';reviewPane.append(reason,open);open.onclick=async()=>{
     if(!live()||busy||before?.revision!==revision||reviewLoaded!==x)return;const why=reason.value.trim();if(why.length<4||why.length>250){reviewStatus.textContent='Enter an explicit review reason.';return;}
     if(!confirmAction('Start future Invite source evidence review only? This does not qualify, activate or pay rewards. No historical backfill.'))return;
     const requestId=globalThis.crypto.randomUUID();busy=true;open.disabled=reload.disabled=true;
     try{const fresh=verifyInviteSourceReadiness(await reviewCall('owner_invite_recharge_source_readiness_held_v1'),context);if(!live()||fresh.review_start!==null||before?.revision!==revision)throw Error('Review state changed');
      const saved=verifyInviteSourceOpened(await reviewCall('owner_open_invite_recharge_source_review_held_v1',{p_expected_revision:revision,p_request_id:requestId,p_reason:why}),{...context,requestId});
      const after=verifyInviteSourceReadiness(await reviewCall('owner_invite_recharge_source_readiness_held_v1'),context);if(after.review_start!==saved.review_start||!live())throw Error('Review readback differs');
      await refreshReview();if(live())reviewStatus.textContent='Future evidence review created and read back. Payout remains unavailable.';
     }catch{if(live()){reviewLoaded=null;reviewStatus.textContent='Review outcome unverified. Reload before retrying.';}}finally{if(live()){busy=false;reload.disabled=false;}}
   };}
  }catch{if(live())reviewStatus.textContent='Source review unavailable. Existing terms unchanged; no payout admission.';}
 }
 const read=()=>call('owner_read_invite_recharge_reward_terms_v3'),reload=E('button','Reload Invite reward terms');reload.type='button';reload.onclick=()=>void refresh();
 function paint(){details.replaceChildren();if(!before)return;const rateL=E('label','Invite verified paid recharge reward rate (%)'),rate=E('input');rate.type='number';rate.min='0.01';rate.max='100';rate.step='0.01';rate.value=String(before.basis_points/100);rateL.append(rate);const durationL=E('label','Earning window from eligible new friend registration'),duration=E('select');for(const w of windows){const o=E('option',titles[w]);o.value=w;duration.append(o);}duration.value=before.earning_window;durationL.append(duration);const save=E('button','Save recharge reward terms (held)');save.type='button';details.append(E('p','Inviter only · percentage of the invited friend’s verified paid recharge Coins, cumulative during the earning window. No registration, sharing or game reward; no backdated reward, payment or activation available.'),rateL,durationL,save);save.onclick=async()=>{if(!live()||busy||!before)return;let args;try{args=inviteRechargeArgs(before,{window:duration.value,percent:rate.value});}catch(e){status.textContent=e.message;return;}if(!confirmAction('Save held Invite paid recharge reward rate and earning window only? No Coin payment, settlement or activation will occur.'))return;busy=true;save.disabled=reload.disabled=true;try{before=await saveInviteRechargeTerms({before,args,read,call,isCurrent:live});if(live()){paint();await refreshReview();status.textContent='Saved and verified held recharge terms; activation remains unavailable.';}}catch{if(live()){before=null;paint();status.textContent='Result not verified. Reload before another change.';}}finally{if(live()){busy=false;reload.disabled=false;}}};}
 async function refresh(){if(busy||!live())return;busy=true;before=null;details.replaceChildren();reload.disabled=true;status.textContent='Checking actual held Invite reward terms…';try{const r=await read();if(live()){before=r;paint();await refreshReview();status.textContent='Verified server terms; no payout or activation.';}}catch{if(live())status.textContent='Held Invite reward terms unavailable. No activation or payout claim.';}finally{if(live()){busy=false;reload.disabled=false;}}}
 card.append(E('h3','Invite Recharge Reward (held)'),status,reload,details,reviewPane);await refresh();return live();
}
