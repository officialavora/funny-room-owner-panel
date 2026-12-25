const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;};
const style=n=>{n.className='card section';return n;};
const text=(node,label)=>node.append(el('p',label));
const button=(node,label,action)=>{const b=el('button',label);b.type='button';b.className='mini';b.onclick=action;node.append(b);return b;};
const reasonField=(node,max=500)=>{const l=el('label','Audit reason (8–'+max+' characters)');const input=el('input');input.maxLength=max;l.append(input);node.append(l);return input;};
const merchantOrigins={staging:'https://supaxsiylqysvzutwjrw.supabase.co',production:'https://zspcgyhchaqpiyujyxqp.supabase.co'};
export function merchantPendingSessionId(s,actor,environment,now=Date.now()){
 try{const origin=merchantOrigins[environment];if(!origin||s?.user?.id!==actor)return null;const c=JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(c.iss!==origin+'/auth/v1'||c.sub!==actor||c.role!=='authenticated'||c.is_anonymous!==false||typeof c.session_id!=='string'||!(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/).test(c.session_id)||!Number.isSafeInteger(c.exp)||c.exp*1000<=now)return null;return c.session_id;}catch{return null;}
}
export function validateMerchantPendingReceipt(r,id,actor,environment){
 if(r?.scope_contract!=='merchant-pending-founder-session-v1'||r?.environment!==environment||r.actor_id!==actor||r.found!==true||r.id!==id||typeof r.amount_units!=='string'||!(/^[1-9][0-9]{0,14}$/).test(r.amount_units)||!['earned_diamonds','coin_wallet','seller_balance','usd_wallet'].includes(r.source_account)||!['pending','approved','paid','rejected','cancelled'].includes(r.status)||typeof r.can_review!=='boolean'||typeof r.updated_at!=='string'||!Number.isFinite(Date.parse(r.updated_at))||r.can_review&&r.status!=='pending')throw Error('Exact Merchant request scope unavailable.');
 return r;
}
export function merchantPendingReturnArgs(r,action,reason,noExternalPayment){
 const why=String(reason??'').trim();
 if(r?.status!=='pending'||r.can_review!==true||!['cancel','reject'].includes(action)||why.length<8||why.length>469||noExternalPayment!==true)throw Error('Verify the pending request and explicitly attest no external payment was made.');
 return {p_request:r.id,p_expected_updated_at:r.updated_at,p_action:action,p_reason:'NO EXTERNAL PAYMENT CONFIRMED: '+why};
}
export function verifyMerchantPendingReturn(res,read,r,action,actor,environment){
 const status=action==='cancel'?'cancelled':'rejected';
 if(res?.id!==r.id||res.refunded_units!==r.amount_units||res.source_account!==r.source_account||res.status!==status)throw Error('Refund result uncertain.');
 const checked=validateMerchantPendingReceipt(read,r.id,actor,environment);
 if(checked.status!==status||checked.amount_units!==r.amount_units||checked.source_account!==r.source_account||checked.can_review!==false||checked.updated_at===r.updated_at)throw Error('Exact refund record not confirmed.');
 return checked;
}
export async function showMerchantResolution({root,rpc,client,actorId,origin,environment,isCurrent}){
 let busy=false,uncertain=false,filter='pending',selected=null;
 const policy=style(el('section')),legacy=style(el('section')),history=style(el('section')),status=el('p','Checking saved records…');
 root.replaceChildren(el('h2','Merchant withdrawal review'),status,legacy,policy,history);
 const msg=m=>{if(isCurrent())status.textContent=m;};
 const call=async(name,args={})=>{if(!isCurrent())throw Error('Owner page changed');const r=await rpc(name,args);if(!isCurrent())throw Error('Owner page changed');return r;};
 const protectedCall=async(name,args)=>{
  const valid=()=>isCurrent()&&root.isConnected&&merchantOrigins[environment]===origin&&client?.supabaseUrl?.replace(/\/$/,'')===origin;
  if(!valid()||!['owner_load_pending_merchant_resolution_v1','owner_resolve_pending_merchant_v1'].includes(name))throw Error('Founder Merchant scope not verified.');
  const before=await client.auth.getSession(),s=before.data?.session,session=merchantPendingSessionId(s,actorId,environment);
  if(before.error||!session||!valid())throw Error('Founder session changed.');
  let timer;try{
   const result=await Promise.race([client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Merchant result not confirmed; reload exact record.')),12000);})]);
   const after=await client.auth.getSession();if(after.error||merchantPendingSessionId(after.data?.session,actorId,environment)!==session||!valid())throw Error('Founder session changed; result uncertain.');
   if(result.error)throw result.error;return result.data;
  }finally{clearTimeout(timer);}
 };
 const load=async()=>{
  if(busy||!isCurrent())return;busy=true;
  try{const p=await call('owner_load_merchant_expiry_policy_v1');const base=await call('load_withdrawal_policy');const rows=await call('owner_withdrawal_history',{p_status:filter,p_limit:200});const modern=typeof p?.snapshot_from==='string'&&Number.isFinite(Date.parse(p.snapshot_from))&&p.legacy_hours===24&&Number.isInteger(p.hours)&&p.hours>=24&&p.hours<=48;if(!Array.isArray(rows)||typeof p?.enabled!=='boolean'||!Number.isSafeInteger(p.revision)||(!modern&&p.hours!==24)||p.pre_cutover_excluded!==true)throw Error('Withdrawal records unavailable');
   legacy.replaceChildren(el('h3','Coin / Diamond / Seller source policies'));
   if(base&&['enabled','coming_soon','off'].includes(base.mode)&&Number.isSafeInteger(base.min_units)&&Number.isSafeInteger(base.max_units)){
    const mode=el('select');for(const s of ['enabled','coming_soon','off']){const o=el('option',s);o.value=s;mode.append(o);}mode.value=base.mode;
    const label=el('label','Legacy withdrawal status');label.append(mode);legacy.append(label);
    const field=(title,key,kind)=>{const l=el('label',title),i=el('input');i.type=kind;if(kind==='checkbox')i.checked=base[key]===true;else i.value=String(base[key]);l.append(i);legacy.append(l);return i;};
    const coins=field('Allow Coin source','allow_coins','checkbox'),diamonds=field('Allow earned Diamond source','allow_diamonds','checkbox'),seller=field('Allow Seller balance source','allow_seller_balance','checkbox'),merch=field('Allow Merchant route','merchant_enabled','checkbox'),company=field('Allow Official / Company route','official_enabled','checkbox'),min=field('Minimum legacy amount (units)','min_units','number'),max=field('Maximum legacy amount (units)','max_units','number');
    button(legacy,'Save legacy withdrawal policy',async()=>{
     if(busy||uncertain||!isCurrent())return;const lo=Number(min.value),hi=Number(max.value);if(!Number.isSafeInteger(lo)||!Number.isSafeInteger(hi)||lo<1||hi<lo)return msg('Invalid policy limits');
     if(!confirm('Save these legacy source and destination controls? Existing records and USD policy are separate.'))return;
     busy=true;try{const v=await call('owner_update_withdrawal_policy_v2',{p_mode:mode.value,p_min_units:lo,p_max_units:hi,p_allow_coins:coins.checked,p_allow_diamonds:diamonds.checked,p_allow_seller:seller.checked,p_official_enabled:company.checked,p_merchant_enabled:merch.checked});if(!v||v.mode!==mode.value||v.min_units!==lo||v.max_units!==hi||v.allow_coins!==coins.checked||v.allow_diamonds!==diamonds.checked||v.allow_seller_balance!==seller.checked||v.merchant_enabled!==merch.checked||v.official_enabled!==company.checked)throw Error('Policy save outcome uncertain');msg('Saved legacy policy verified.');}catch(e){uncertain=true;msg(e.message+' Reload before another update.');}finally{busy=false;await load();}
    });
   }else text(legacy,'Legacy policy unavailable. No changes allowed.');
   policy.replaceChildren(el('h3','Unaccepted Merchant · '+p.hours+'h auto refund'));
   text(policy,'Only eligible new Diamond / USD requests; accepted, paid and older excluded records are never automatically refunded. Existing deadlines are preserved. Coin and Seller require manual review.');
   text(policy,'Saved switch: '+(p.enabled?'ON':'OFF')+' · revision '+p.revision+(p.enabled?' · Effective '+p.effective_at:''));
   const why=reasonField(policy);
   if(modern){
    text(policy,'Future acceptance allowance: 24–48 hours. Older eligible requests retain their original 24-hour deadlines.');
    const hours=el('input');hours.type='number';hours.min='24';hours.max='48';hours.step='1';hours.value=String(p.hours);const lh=el('label','Future hours');lh.append(hours);policy.append(lh);
    const enabled=el('input');enabled.type='checkbox';enabled.checked=p.enabled;const le=el('label','Automatic refund ON/OFF');le.append(enabled);policy.append(le);
    button(policy,'Save future refund policy',async()=>{if(busy||uncertain||!isCurrent()||why.value.trim().length<8)return msg('Enter an audit reason and verify saved policy.');const nHours=Number(hours.value),nEnabled=enabled.checked;if(!Number.isInteger(nHours)||nHours<24||nHours>48)return msg('Choose 24–48 hours.');if(!confirm('Save future acceptance hours and automatic refund switch? Existing deadlines stay unchanged.'))return;
    busy=true;try{const n=await call('owner_update_merchant_expiry_policy_v2',{p_enabled:nEnabled,p_expected_revision:p.revision,p_hours:nHours,p_reason:why.value.trim()});if(n?.revision!==p.revision+1||n?.enabled!==nEnabled||n?.hours!==nHours||n?.snapshot_from!==p.snapshot_from||n?.legacy_hours!==24)throw Error('Save outcome uncertain');msg('Verified saved policy.');}catch(e){uncertain=true;msg(e.message+' Reload saved policy before retry.');}finally{busy=false;await load();}});
   }else{
    button(policy,p.enabled?'Turn auto refunds OFF':'Enable future auto refunds',async()=>{if(busy||uncertain||!isCurrent()||why.value.trim().length<8)return msg('Enter an audit reason and verify saved policy.');if(!confirm(p.enabled?'Turn automatic refunds off?':'Enable future 24h Diamond and USD auto refunds? Historical requests excluded.'))return;
    busy=true;try{const n=await call('owner_update_merchant_expiry_policy_v1',{p_enabled:!p.enabled,p_expected_revision:p.revision,p_reason:why.value.trim()});if(n?.revision!==p.revision+1||n?.enabled===p.enabled)throw Error('Save outcome uncertain');msg('Verified saved policy.');}catch(e){uncertain=true;msg(e.message+' Reload saved policy before retry.');}finally{busy=false;await load();}});
   }
   history.replaceChildren(el('h3','Merchant records'));
   const filters=el('div');history.append(filters);for(const f of ['all','pending','approved','paid','rejected','cancelled'])button(filters,(f===filter?'● ':'')+f,()=>{if(busy)return;filter=f;selected=null;void load();});
   const merchant=rows.filter(r=>r.processing_route==='merchant');
   if(!merchant.length)text(history,'No Merchant request in this filter.');
   for(const row of merchant){const card=style(el('section'));history.append(card);text(card,row.user_name+' · ID '+row.user_public_id+' · '+row.source_account+' · '+row.amount_units+' units · '+row.status);text(card,'Requested '+row.created_at);
    if(row.status!=='pending')continue;
    button(card,'Review / cancel / reject',async()=>{
     if(busy||uncertain||!isCurrent())return;busy=true;
     try{const r=validateMerchantPendingReceipt(await protectedCall('owner_load_pending_merchant_resolution_v1',{p_request:row.request_id}),row.request_id,actorId,environment);selected=r;const detail=style(el('section'));card.append(detail);text(detail,r.source_account+' · '+r.amount_units+' units · '+r.status);text(detail,r.expires_at?'Acceptance deadline '+r.expires_at:'No verified automatic-refund deadline; manual review only.');
      if(!r.can_review){text(detail,'No longer eligible for pending resolution');return;}const why=reasonField(detail,469),noPayment=el('input');noPayment.type='checkbox';const noLabel=el('label','I confirm no external payment was made (including outside the app)');noLabel.append(noPayment);detail.append(noLabel);
      for(const action of ['cancel','reject'])button(detail,action==='cancel'?'Cancel and refund':'Reject and refund',async()=>{
       if(busy||uncertain||!isCurrent()||selected!==r)return msg('Load the exact pending request again.');let args;try{args=merchantPendingReturnArgs(r,action,why.value,noPayment.checked);}catch(e){return msg(e.message);}
       if(!confirm('Return '+r.amount_units+' '+r.source_account+' to original account? Exact reserve and pending status are checked by server.'))return;
       busy=true;try{const res=await protectedCall('owner_resolve_pending_merchant_v1',args);const exact=await protectedCall('owner_load_pending_merchant_resolution_v1',{p_request:r.id});verifyMerchantPendingReturn(res,exact,r,action,actorId,environment);msg('Refund recorded and original asset restored.');selected=null;}catch(e){uncertain=true;msg(e.message+' Check recorded status before another action.');}finally{busy=false;await load();}
      });
     }catch(e){msg(e.message);}finally{busy=false;}
    });
   }
   uncertain=false;msg('Saved policy and records loaded. No payment initiated.');
  }catch(e){msg(e.message||'Withdrawal records could not be verified');}finally{busy=false;}
 };
 button(root,'Refresh recorded status',load);
 await load();
}
