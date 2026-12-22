// Existing Owner Panel only. Inject its authenticated RPC, never store a token.
export function mountMerchantInternalStatus(container,{rpc,environment}) {
 if(!container||typeof rpc!=='function'||!['staging','production'].includes(environment))throw Error('Missing scoped Owner Panel RPC');
 const doc=container.ownerDocument;let state=null,seq=0,busy=false,unmounted=false;
 const create=(tag,text='')=>{const n=doc.createElement(tag);n.textContent=text;return n;};
 const heading=create('h3','Merchant USD → Coins');
 const mode=create('p');const info=create('p','Internal Coin conversion only. This does not send external cash or change wallet balances.');
 const status=create('p');status.setAttribute('role','status');
 const id=create('input');id.type='text';id.inputMode='numeric';id.maxLength=19;id.setAttribute('aria-label','Merchant public ID');
 const lookup=create('button','Check Merchant ID'),refresh=create('button','Refresh eligibility');
 const reason=create('input');reason.type='text';reason.maxLength=300;reason.setAttribute('aria-label','Reason for admission change');
 const toggle=create('button','Enable internal conversion');
 const approved=create('input');approved.type='checkbox';approved.setAttribute('aria-label','Confirm internal conversion gate change');
 const confirmLabel=create('label','Confirm this gate change; no wallet credit');confirmLabel.prepend(approved);
 for(const b of [lookup,refresh,toggle])b.type='button';
 const evidence=create('p');evidence.setAttribute('role','status');
 container.replaceChildren(heading,mode,info,status,id,lookup,refresh,evidence);
 if(environment==='staging')container.append(reason,confirmLabel,toggle);
 function validRevision(x){return Number.isSafeInteger(x)&&x>0;}
 function validCounts(q){const keys=['held','public_wallet_missing','financial_mirror_missing','mirror_mismatch','mirror_matches'];return Number.isSafeInteger(q?.total)&&q.total>=0&&keys.every(k=>Number.isSafeInteger(q[k])&&q[k]>=0)&&keys.reduce((sum,k)=>sum+BigInt(q[k]),0n)===BigInt(q.total);}
 function guard(x) {
  if(x?.environment!==environment||x?.route!=='usd_to_merchant_coins'||x?.external_cash!==false||x?.wallet_equality_only!==true||typeof x.enabled!=='boolean'||!validRevision(x.revision)||!validCounts(x.wallet_status))throw Error('Verified Merchant status could not be loaded.');
  return x;
 }
 const reasons={founder_excluded:'Founder fallback excluded',no_explicit_role:'No effective Merchant role',protected_account:'Protected account',frozen:'Wallet held',
  merchant_profile_missing_or_unconfigured:'Merchant profile not configured',existing_active_settlement:'Existing settlement pending',public_wallet_missing:'Public wallet missing',
  private_wallet_missing:'Ledger mirror missing',balance_mismatch:'Wallet balances do not agree',canonical_witness_missing:'Canonical opening evidence missing',
  certificate_missing:'Wallet certification missing',certificate_not_current:'Wallet certification no longer matches current evidence',reviewable_exact_opening:'Can be reviewed'};
 function strict(q){
  const p=q?.reconciliation_preview, c=p?.reasonCounts, n=p?.reviewable_exact_opening;
  if(p?.schemaVersion!==1||p.route!=='usd_to_merchant_coins'||p.balanceWrites!==false||p.certificationWrites!==false||p.externalCash!==false||p.openingOnly!==true||
     !c||typeof c!=='object'||Array.isArray(c)||!Number.isSafeInteger(n)||n<0||!Object.entries(c).every(([k,v])=>Object.hasOwn(reasons,k)&&Number.isSafeInteger(v)&&v>=0)||
     n!==(c.reviewable_exact_opening??0)||Object.values(c).reduce((sum,v)=>sum+BigInt(v),0n)!==BigInt(q.total))return null;
  return p;
 }
 function summary(q) {
  const p=strict(q);
  if(!p)return 'Strict Merchant reconciliation is not verified. Wallet equality alone cannot authorize this route.';
  if(!q.total)return 'No current Merchant candidate in this scope.';
  return p.reviewable_exact_opening+' reviewable opening(s). This is not settlement authorization.'+
   (Object.keys(p.reasonCounts).length?' '+Object.entries(p.reasonCounts).map(([k,v])=>reasons[k]+': '+v).join(' · '):'');
 }
 function sync(){
  mode.textContent=state?'Internal route: '+(state.enabled?'ON':'OFF'):'Internal route: unverified';
  refresh.disabled=busy;lookup.disabled=busy;
  const why=reason.value.trim();
  toggle.disabled=busy||!state||(!state.enabled&&(strict(state.wallet_status)?.reviewable_exact_opening??0)<=0)||why.length<8||why.length>300||!approved.checked;
  toggle.textContent=state?.enabled?'Disable internal conversion':'Enable internal conversion';
 }
 const unwrap=async(name,payload)=>{
  const result=await rpc(name,payload);
  if(result?.error)throw Error(result.error.message||'Owner request failed.');
  return guard(result&&Object.hasOwn(result,'data')?result.data:result);
 };
 const reads=environment==='staging'?'owner_read_merchant_usd_internal_stage_v1':'owner_read_merchant_usd_internal_prod_v1';
 async function load(merchantId=null){
  const run=++seq;busy=true;sync();if(merchantId===null){state=null;evidence.textContent='';status.textContent='Checking current eligibility…';}
  try {
   const x=await unwrap(reads,{p_public_id:merchantId});
   if(unmounted||run!==seq)return;
   if(merchantId===null){state=x;status.textContent=summary(x.wallet_status)+(environment==='production'?' · Read-only':'');}
   else if(id.value.trim()===merchantId)evidence.textContent='Merchant '+merchantId+': '+summary(x.wallet_status);
  }catch(e){if(!unmounted&&run===seq)(merchantId===null?status:evidence).textContent='Merchant status could not be verified. No balance was changed.';}
  finally{if(!unmounted&&run===seq){busy=false;sync();}}
 }
 refresh.onclick=()=>load();
 lookup.onclick=()=>{const value=id.value.trim();if(!/^[1-9][0-9]{0,18}$/.test(value)||BigInt(value)>9223372036854775807n){evidence.textContent='Enter an exact Merchant public ID.';return;}load(value);};
 id.oninput=()=>{evidence.textContent='';};reason.oninput=()=>{approved.checked=false;sync();};approved.onchange=sync;
 toggle.onclick=async()=>{
  if(environment!=='staging'||busy||!state||toggle.disabled)return;
  const run=++seq,previous=state,enabled=!previous.enabled;approved.checked=false;busy=true;sync();
  try{
   const next=await unwrap('owner_set_merchant_usd_internal_stage_v1',{p_enabled:enabled,p_expected_revision:previous.revision,p_reason:reason.value.trim()});
   if(unmounted||run!==seq)return;
   const observed=await unwrap(reads,{p_public_id:null});
   if(unmounted||run!==seq)return;
   if(next.enabled!==enabled||observed.enabled!==enabled||next.revision!==previous.revision+1||observed.revision!==next.revision)throw Error('Merchant gate receipt unconfirmed.');
   state=observed;reason.value='';status.textContent=summary(observed.wallet_status);
  }catch(e){if(!unmounted&&run===seq){state=null;status.textContent='Merchant gate update unconfirmed. Refresh server state before trying again.';}}
  finally{if(!unmounted&&run===seq){busy=false;sync();}}
 };
 sync();void load();
 return ()=>{unmounted=true;seq++;container.replaceChildren();};
}

