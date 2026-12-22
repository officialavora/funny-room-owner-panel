import {mountMerchantInternalStatus} from './owner-merchant-internal.mjs?v=20261222-withdrawal-f75bce4dcfc2';
import {createOwnerUsdCommands,ownerUsdArgs,ownerCompanyReviewArgs,ownerEarnedEnabled,OWNER_USD_READ} from './usd-finance-owner.mjs?v=20261222-earned-6be95cedca6e';
import {companyReceipt,companyMinor} from './usd-finance-company.mjs';
import {formatUsd} from './usd-finance-math.mjs';
export async function showUsdFinance({root,rpc,client,isCurrent,actorId,origin,sections='all'}){
 const el=(tag,text,klass='')=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(klass)n.className=klass;return n;};
 const storage={async getItem(k){return localStorage.getItem(k);},async setItem(k,v){localStorage.setItem(k,v);},async removeItem(k){localStorage.removeItem(k);}};
 const protectedAdvance=/^(owner_host_advance_coexist_v1|owner_read_host_advance_(stage|production)_target_v1|owner_prepare_usd_advance_terms_v1)$/;
 const financeSession=async()=>{const r=await client.auth.getSession(),s=r.data?.session;const p=s?.access_token?.split('.');let c;try{c=p?.length===3?JSON.parse(atob(p[1].replace(/-/g,'+').replace(/_/g,'/'))):null;}catch{}if(r.error||!isCurrent()||client.supabaseUrl?.replace(/\/$/,'')!==origin||s?.user?.id!==actorId||c?.iss!==origin+'/auth/v1'||c?.sub!==actorId||c?.is_anonymous===true||c?.is_anonymous==='true')throw Error('Verified Founder session changed.');return s.access_token;};
 const merchantScope=origin==='https://supaxsiylqysvzutwjrw.supabase.co'?'staging':origin==='https://zspcgyhchaqpiyujyxqp.supabase.co'?'production':null;
 const merchantInternal=/^owner_(read|set)_merchant_usd_internal_(stage|prod)_v1$/;
 const invoke=async(name,args)=>{if(!client||(!protectedAdvance.test(name)&&!merchantInternal.test(name)))return rpc(name,args);const t=await financeSession();const observed=await client.rpc(name,args).setHeader('Authorization','Bearer '+t);if(await financeSession()!==t)throw Error('Founder session changed; result unconfirmed.');if(observed.error)throw observed.error;return observed.data;};
 const call=async(name,args)=>{if(!isCurrent())throw Error('Owner account or page changed.');let timer;try{const v=await Promise.race([invoke(name,args),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Server outcome uncertain. Check the saved command.')),15000);})]);if(!isCurrent())throw Error('Owner account or page changed.');return v;}finally{clearTimeout(timer);}};
 const commands=createOwnerUsdCommands({origin,actorId,storage,rpc:call,isCurrent});let busy=false,filter='pending';
 const status=el('p','Loading verified USD controls…'),body=el('div');root.replaceChildren(el('h2',sections==='salary'?'USD salary advance & recharge':sections==='withdrawal'?'USD withdrawal routes':'USD finance controls'),el('p','Founder only. Server admission is read only. These controls do not call a bank or independently verify payment delivery.'),status,body);
 const message=v=>{if(isCurrent())status.textContent=v;};
 const run=async work=>{if(busy||!isCurrent())return;busy=true;try{const result=await work();if(isCurrent()){await load();if(result?.message)message(result.message);}}catch(e){message(e.message+' Saved command is preserved when the result is uncertain.');if(isCurrent())await renderRecovery();}finally{busy=false;}};
 const button=(parent,label,fn,disabled=false)=>{const b=el('button',label,'mini');b.type='button';b.disabled=disabled;b.onclick=()=>{if(!busy&&isCurrent())fn();};parent.append(b);return b;};
 const field=(parent,label,value,type='text')=>{const l=el('label',label),i=el('input');i.setAttribute('aria-label',label);i.type=type;if(type==='checkbox')i.checked=value===true;else i.value=String(value??'');parent.append(l,i);return i;};
 const section=(title)=>{const box=el('section',undefined,'card section');box.append(el('h3',title));body.append(box);return box;};
 let recoveryRoot,merchantCleanup;
 const renderRecovery=async()=>{if(!isCurrent())return;const p=await commands.read();if(!isCurrent())return;if(!recoveryRoot){recoveryRoot=el('section',undefined,'card section');body.prepend(recoveryRoot);}recoveryRoot.replaceChildren();if(!p)return;recoveryRoot.append(el('h3','Saved Owner command'),el('p',`${p.kind} command is unresolved. Its original details and revision are retained.`));button(recoveryRoot,'Check saved command',()=>void run(async()=>{const r=await commands.recover(false);message(r.message||'Saved command checked.');}));button(recoveryRoot,'Retry original command',()=>void run(()=>commands.recover(true)));};
 const advanceEnvironment=origin==='https://supaxsiylqysvzutwjrw.supabase.co'?'Staging':origin==='https://zspcgyhchaqpiyujyxqp.supabase.co'?'Production':null;
 const stageAdvance=Boolean(advanceEnvironment&&client&&sections!=='withdrawal');
 const advanceRpc='owner_host_advance_coexist_v1',advanceTargetRpc=advanceEnvironment==='Staging'?'owner_read_host_advance_stage_target_v1':'owner_read_host_advance_production_target_v1';
 const revisionText=x=>typeof x==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(x)&&BigInt(x)<=9223372036854775807n;
 const programId=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
 const exactHostMode=x=>x?.actor_id===actorId&&x.role==='host'&&revisionText(x.modeRevision)&&companyMinor(x.coinsPerUsd)&&BigInt(x.coinsPerUsd)>0n&&typeof x.admitted==='boolean'&&typeof x.enabled==='boolean'&&(!x.enabled||x.admitted)&&(x.admitted?programId(x.program)&&revisionText(x.termsRevision):x.program===null&&x.termsRevision===null);
 const readHostMode=async()=>{const x=await call(advanceRpc,{});if(!exactHostMode(x))throw Error('Stage deferred Advance controls could not be verified.');return x;};
 async function renderHostAdvance(box,d,pending){
  if(!stageAdvance)return;
  const wrap=el('section',undefined,'card section');wrap.dataset.stageHostAdvance='true';box.append(wrap);wrap.append(el('h4',advanceEnvironment+' Host Advance on next eligible earning'),el('p','Verified remaining earnings only, with no additional period cap. A request does not credit immediately. An eligible later Instant Host posting can apply it once.'));
  const stateLabel=el('p','Checking verified Stage mode…');stateLabel.setAttribute('role','status');wrap.append(stateLabel);
  let mode=null,target=null;
  try{mode=await readHostMode();}catch{if(isCurrent())stateLabel.textContent='Deferred Host Advance is unavailable on this server. No switch was changed.';return;}
  try{const x=await call(advanceTargetRpc,{});if(x?.actor_id===actorId&&x.role==='host'&&typeof x.instantReady==='boolean'&&typeof x.legacyOff==='boolean'&&typeof x.earnedOnly==='boolean'&&(advanceEnvironment==='Staging'||x.coinsPerUsd===mode.coinsPerUsd)&&revisionText(x.termsRevision)&&x.termsRevision===String(d.revision)&&(x.instantReady?programId(x.program):x.program===null))target={...x,canPrepare:x.canPrepare!==false};}catch{}
  if(!isCurrent())return;
  const statusOf=m=>'Admission '+(m.admitted?'YES':'NO')+' · Deferred Advance '+(m.enabled?'ON':'OFF')+' · Mode revision '+m.modeRevision;
  stateLabel.textContent=statusOf(mode);if(!target?.canPrepare&&!target?.earnedOnly)wrap.append(el('p','Verified earned-only Prepare is not available yet on this server.'));
  wrap.append(el('p','Server-approved rate: '+Number(mode.coinsPerUsd).toLocaleString('en-US')+' Coins per $1. The separate legacy Advance switch is not used.'));
  const program=target?.instantReady&&target.legacyOff&&d.ready===false&&d.enabled===false?target.program:null;
  const termsMatch=!!program&&target.earnedOnly&&d.terms.filter(t=>t.program===program&&t.coinsPerUsd===mode.coinsPerUsd&&t.capMinor===null).length===1;
  const scopeMatch=termsMatch&&mode.program===program&&mode.termsRevision===String(d.revision);
  const reason=field(wrap,'Deferred Advance audit reason',''), confirmed=field(wrap,'Confirm this exact '+advanceEnvironment+' action',false,'checkbox');
  const choose=el('select');choose.setAttribute('aria-label',advanceEnvironment+' deferred Advance action');wrap.append(choose);
  const actions={};
  if(!pending&&program&&target.canPrepare&&!termsMatch&&!mode.admitted&&ownerEarnedEnabled(origin,d))actions.prepare='Prepare earned-only terms; leave OFF';
  if(!pending&&termsMatch&&!mode.admitted)actions.admit='Admit deferred mode; leave OFF';
  if(!pending&&scopeMatch&&mode.admitted&&!mode.enabled)actions.enable='Enable deferred Advance';
  if(!pending&&mode.enabled)actions.disable='Disable deferred Advance';
  if(!pending&&mode.admitted)actions.revoke='Revoke deferred Advance admission';
  for(const [id,label] of Object.entries(actions)){const o=el('option',label);o.value=id;choose.append(o);}
  if(!choose.options.length){reason.disabled=true;confirmed.disabled=true;choose.disabled=true;wrap.append(el('p',pending?'Resolve the existing Finance command before changing deferred terms.':'A verified current Instant Host program and legacy Advance OFF are required for Prepare, Admit and Enable.'));return;}
  let arm=null,used=false;
  const update=()=>{apply.disabled=used||!arm||!confirmed.checked;};
  const clear=()=>{arm=null;confirmed.checked=false;update();};
  const apply=button(wrap,'Apply selected '+advanceEnvironment+' action',()=>{
   if(!arm||used||!confirmed.checked||reason.value.trim()!==arm.reason||choose.value!==arm.action)return;
   const {action,reason:audit}=arm;used=true;clear();
   if(action==='prepare'){const args=ownerUsdArgs('earned_only',d,{program,reason:audit});void run(()=>commands.submit('earned_only',args));return;}
   void run(async()=>{
    const wantAdmitted=action!=='revoke',wantEnabled=action==='enable';
    const scoped=action==='admit'||action==='enable',nextProgram=action==='revoke'?null:scoped?program:mode.program,nextRev=action==='revoke'?null:scoped?String(d.revision):mode.termsRevision;
    const verify=x=>exactHostMode(x)&&x.modeRevision===(BigInt(mode.modeRevision)+1n).toString()&&x.program===nextProgram&&x.termsRevision===nextRev&&x.admitted===wantAdmitted&&x.enabled===wantEnabled;
    try{const receipt=await call(advanceRpc,{p_action:action,p_expected_mode_revision:mode.modeRevision,p_program:scoped?program:null,p_terms_revision:scoped?String(d.revision):null,p_reason:audit});const read=await readHostMode();if(!verify(receipt)||!verify(read))throw Error();return {message:statusOf(read)+'. This action did not issue any credit.'};}
    catch{if(isCurrent())try{const observed=await readHostMode();stateLabel.textContent=statusOf(observed);}catch{}throw Error('Deferred Advance receipt unconfirmed. This control is locked; verify server status before trying again.');}
   });
  },true);
  choose.onchange=clear;reason.oninput=clear;confirmed.onchange=()=>{const v=reason.value.trim(),a=choose.value;arm=confirmed.checked&&Object.hasOwn(actions,a)&&v.length>=8&&v.length<=500?{action:a,reason:v}:null;if(!arm)confirmed.checked=false;update();};
 }
 async function load(){
  if(!isCurrent())return;const [company,advance,recharge,merchant,rows]=await Promise.all([call(OWNER_USD_READ.company,{}),call(OWNER_USD_READ.advance,{}),call(OWNER_USD_READ.recharge,{}),call(OWNER_USD_READ.merchant,{}),call('owner_load_company_usd_queue_v1',{p_status:filter,p_limit:50})]);if(!isCurrent())return;if(!Array.isArray(rows)||!Array.isArray(advance?.terms))throw Error('USD contracts unavailable.');merchantCleanup?.();merchantCleanup=null;body.replaceChildren();recoveryRoot=null;await renderRecovery();const pending=await commands.read();if(!isCurrent())return;
  button(body,'Reload USD policy and queue',()=>void run(async()=>{}));
  for(const kind of (sections==='salary'?['advance','recharge']:sections==='withdrawal'?['company','merchant']:['company','advance','recharge','merchant'])){
   const d={company,advance,recharge,merchant}[kind],box=section(kind==='company'?'Company withdrawal policy':kind==='advance'?'USD salary Advance':kind==='merchant'?'Merchant USD conversion policy':'Salary recharge');box.append(el('p',`Revision ${d.revision} · ${kind==='company'?`Request admission ${d.request_admitted?'YES':'NO'}, manual-settlement admission ${d.settlement_admitted?'YES':'NO'}`:kind==='merchant'?'Policy only; Merchant coin credit, no external payment':`Backend ready ${d.ready?'YES':'NO'}`}`));const inputs={};
   if(kind==='advance'&&stageAdvance){await renderHostAdvance(box,d,pending);continue;}
   if(kind==='merchant'&&sections==='withdrawal'&&merchantScope&&client){box.replaceChildren();merchantCleanup=mountMerchantInternalStatus(box,{environment:merchantScope,rpc:call});continue;}
   if(kind==='company'){inputs.minimum=field(box,'Minimum USD cents',d.minimum_minor);inputs.maximum=field(box,'Maximum USD cents',d.maximum_minor);inputs.feeBps=field(box,'Fee basis points (100 = 1%)',d.fee_bps);inputs.requests=field(box,'Company requests enabled',d.request_enabled,'checkbox');inputs.requests.disabled=!d.request_admitted&&!d.request_enabled;inputs.settlement=field(box,'Manual settlement enabled',d.settlement_enabled,'checkbox');inputs.settlement.disabled=!d.settlement_admitted&&!d.settlement_enabled;}
   else if(kind==='merchant'){inputs.rate=field(box,'Merchant coins per $1 (saved lane rate)',d.coins_per_usd);inputs.bonusBps=field(box,'Merchant bonus basis points',d.bonus_bps);inputs.minimum=field(box,'Merchant minimum USD cents',d.min_amount_minor);inputs.maximum=field(box,'Merchant maximum USD cents',d.max_amount_minor);inputs.feeBps=field(box,'Merchant fee basis points',d.fee_bps);inputs.enabled=field(box,'Merchant policy enabled',d.enabled,'checkbox');box.append(el('p','This is a separate saved rate from salary recharge. No external payment is made.'));}
   else{const t=advance.terms[0];if(kind==='advance'){inputs.program=field(box,'Existing active USD program UUID',t?.program||'');for(const term of advance.terms)button(box,`Select ${term.program}`,()=>{inputs.program.value=term.program;inputs.rate.value=term.coinsPerUsd;inputs.cap.value=term.capMinor;},Boolean(pending));}inputs.rate=field(box,'Coins per $1 for this lane',kind==='advance'?t?.coinsPerUsd||'':d.coinsPerUsd);inputs.cap=field(box,kind==='advance'?'Period Advance cap in USD cents':'Recharge maximum in USD cents',kind==='advance'?t?.capMinor||'':d.maxMinor);inputs.enabled=field(box,'Panel enabled',kind==='advance'?d.enabled:d.panelEnabled,'checkbox');inputs.enabled.disabled=!d.ready&&!inputs.enabled.checked;}
   inputs.reason=field(box,'Audit reason (8+ characters)','');button(box,'Review and save policy',()=>{try{const fields=Object.fromEntries(Object.entries(inputs).map(([k,i])=>[k,i.type==='checkbox'?i.checked:i.value]));const args=ownerUsdArgs(kind,d,fields);if(!globalThis.confirm(`Save ${kind} settings at revision ${args.p_expected_revision}? Admission stays read only.`))return;void run(()=>commands.submit(kind,args));}catch(e){message(e.message);}},Boolean(pending));if(pending)Object.values(inputs).forEach(i=>{i.disabled=true;});
  }
  if(sections!=='salary'){const q=section('Company withdrawal queue');for(const state of ['pending','approved','paid','rejected','cancelled'])button(q,(filter===state?'● ':'')+state,()=>{filter=state;void run(async()=>{});});
  for(const raw of rows){const r=companyReceipt(raw,raw.actorId),card=el('section',undefined,'card section');q.append(card);card.append(el('h4',r.status==='paid'?'Owner manual attestation; external provider unverified':r.status),el('p',`${r.actorId} · ${r.requestId} · version ${r.version}`),el('p',`Gross ${formatUsd(r.grossMinor)} · fee ${formatUsd(r.feeMinor)} · net ${formatUsd(r.netMinor)}`),el('p',`Method ${raw.payoutMethod} · private destination: ${raw.privateDestination}`));if(!['pending','approved'].includes(r.status))continue;const policyText=el('p','Load the exact request to inspect its immutable policy snapshot.');card.append(policyText);button(card,'Inspect exact policy snapshot',()=>void (async()=>{try{const observed=await call('owner_load_company_usd_request_v1',{p_request:r.requestId});if(observed?.found!==true)throw Error('Company request unavailable.');const exact=companyReceipt(observed.receipt,r.actorId);const p=observed.receipt.policySnapshot;policyText.textContent=`Policy revision ${exact.policyRevision} · minimum cents ${p?.minimumMinor??'unavailable'} · maximum cents ${p?.maximumMinor??'unavailable'} · fee basis points ${p?.feeBps??'unavailable'}`;}catch(e){message(e.message);}})());const reason=field(card,'Review audit reason',''),noPayment=field(card,'I confirm no external payment was made',false,'checkbox'),paidMinor=field(card,'Exact immutable net USD cents (type amount)',''),reference=field(card,'External transaction reference',''),proof=field(card,'Payment proof reference','');card.append(el('p','Record manual attestation does not transfer money. externalProviderVerified remains false.'));
   for(const action of ['approve','reject','mark_paid']){if(action==='approve'&&r.status!=='pending')continue;button(card,action==='mark_paid'?'Record manual payment attestation':action,()=>{try{const args=ownerCompanyReviewArgs(r,action,{reason:reason.value,noExternalPayment:noPayment.checked,paidMinor:paidMinor.value,reference:reference.value,proof:proof.value});if(!globalThis.confirm(action==='mark_paid'?'Record Owner attestation only? This does not independently verify payment delivery.':'Confirm this audited Company review?'))return;void run(()=>commands.submit('review',args,r.actorId));}catch(e){message(e.message);}},Boolean(pending)||action==='mark_paid'&&(!company.settlement_admitted||!company.settlement_enabled||r.status!=='approved'));}
  }
  }
  message('Verified USD controls loaded. No admission flags were changed.');
 }
 await load();
}
