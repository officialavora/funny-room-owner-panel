// Existing Withdrawal Center — external Merchant salary BUSINESS POLICY only.
// This does not authorize any withdrawal request, payment, provider or settlement.
const ORIGINS={staging:'https://supaxsiylqysvzutwjrw.supabase.co',production:'https://zspcgyhchaqpiyujyxqp.supabase.co'};
const READ='owner_read_merchant_external_salary_policy_draft_v1',SAVE='owner_save_merchant_external_salary_policy_draft_v1';
const no=['requestEnabled','requestAdmitted','settlementEnabled','settlementAdmitted','providerVerified','legalVerified','countryPolicyVerified','settlementReceiptVerified','automaticCountryFallback','postAcceptanceAutomaticRefund','activatesPolicy','executionAdmitted','moneyChanged'];
const yes=['recipientConfirmationRequired','independentPaymentReceiptRequired','disputeHoldRequired'];
const unsigned=x=>typeof x==='string'&&/^(0|[1-9]\d{0,14})$/.test(x);
const revision=x=>typeof x==='string'&&/^[1-9]\d{0,18}$/.test(x);
const validFee=x=>Number.isSafeInteger(x)&&x>=0&&x<=10000;
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const approval='Sentinel_54d9a3d0aab4819186ccc0e6edefc1fc';
export function decodeExternalMerchantPolicy(x){
 if(x?.schema!==1||x.route!=='merchant_salary_usd_external'||x.source!=='usd_wallet'||x.destination!=='verified_external_merchant'||x.currency!=='USD'||x.status!=='stored_business_policy_held'||x.stored!==true||!revision(x.revision)||!unsigned(x.minimumMinor)||x.minimumMinor==='0'||!validFee(x.feeBps)||x.sourceApproval!==approval||x.sourceApprovalAt!=='2026-12-30T08:31:29.469970+00:00'||x.effectiveMinimumMinor!==null||x.effectiveFeeBps!==null||x.effectiveAt!==null||!no.every(k=>x[k]===false)||!yes.every(k=>x[k]===true)||!Array.isArray(x.history)||x.history.length<1||x.history.length>20)throw Error('Verified external Merchant business policy unavailable');
 let prior=null;for(const h of x.history){if(!revision(h.revision)||!unsigned(h.minimumMinor)||h.minimumMinor==='0'||!validFee(h.feeBps)||!['owner_approved_source','founder_panel'].includes(h.originKind)||typeof h.recordedAt!=='string'||!Number.isFinite(Date.parse(h.recordedAt))||(prior!==null&&BigInt(prior)-1n!==BigInt(h.revision)))throw Error('Policy history unavailable');prior=h.revision;}
 if(x.history[0].revision!==x.revision||x.history[0].minimumMinor!==x.minimumMinor||x.history[0].feeBps!==x.feeBps)throw Error('Policy revision mismatch');
 return x;
}
const cents=s=>{if(typeof s!=='string'||!/^(0|[1-9]\d{0,12})(\.\d{1,2})?$/.test(s))throw Error('Use a positive USD amount with up to two decimals');let [a,b='']=s.split('.');let v=(BigInt(a)*100n+BigInt(b.padEnd(2,'0'))).toString();return v;};
const money=x=>{let v=BigInt(x);return String(v/100n)+'.'+String(v%100n).padStart(2,'0')};
export function externalMerchantPolicyArgs(before,fields,request){
 decodeExternalMerchantPolicy(before);
 if(!uuid(request)||typeof fields?.reason!=='string'||fields.reason.trim().length<8||fields.reason.trim().length>500)throw Error('Exact request and audit reason required');
 const min=cents(fields.minimumUSD),fee=Number(cents(fields.feePercent));if(min==='0'||!validFee(fee))throw Error('Invalid minimum or fee');
 return {p_expected_revision:before.revision,p_request_id:request,p_minimum_minor:min,p_fee_bps:fee,p_reason:fields.reason.trim()};
}
function checkToken(s,actor,origin){try{const jwt=s.access_token,part=jwt.split('.')[1];const p=JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/')));if(s.user?.id!==actor||p.sub!==actor||p.iss!==origin+'/auth/v1'||p.role!=='authenticated'||p.is_anonymous!==false||!uuid(p.session_id))throw Error();return jwt;}catch{throw Error('Founder session changed');}}
export function createExternalMerchantBusinessPolicyApi({client,actorId,origin,environment,isCurrent}){
 if(!client||!actorId||ORIGINS[environment]!==origin||typeof isCurrent!=='function')throw Error('Wrong Panel lane');
 const session=async()=>{if(!isCurrent())throw Error('Owner view changed');const s=await client.auth.getSession();if(s.error||!isCurrent())throw Error('Founder session changed');return checkToken(s.data?.session,actorId,origin)};
 const call=async(name,args)=>{if(name!==READ&&name!==SAVE)throw Error('Unsupported policy operation');const token=await session();const query=client.rpc(name,args);if(typeof query?.setHeader!=='function')throw Error('Explicit session transport unavailable');const result=await query.setHeader('Authorization','Bearer '+token);if(await session()!==token)throw Error('Owner session changed; result unconfirmed');if(result.error)throw result.error;return result.data;};
 const read=async()=>decodeExternalMerchantPolicy(await call(READ,{}));
 const save=async(before,fields,request)=>{const args=externalMerchantPolicyArgs(before,fields,request);const r=await call(SAVE,args);if(!r||r.requestId!==request||r.duplicate!==false||r.receiptRevision!==(BigInt(before.revision)+1n).toString()||!['activatesPolicy','executionAdmitted','moneyChanged'].every(k=>r[k]===false))throw Error('Policy save unconfirmed; reload');
 const c=decodeExternalMerchantPolicy(r.current),v=await read();if(c.revision!==r.receiptRevision||v.revision!==r.receiptRevision||v.minimumMinor!==args.p_minimum_minor||v.feeBps!==args.p_fee_bps||c.minimumMinor!==v.minimumMinor||c.feeBps!==v.feeBps)throw Error('Policy save unconfirmed; reload');return v;};
 return Object.freeze({read,save});
}
export function mountExternalMerchantBusinessPolicy(root,{api,isCurrent,confirm=globalThis.confirm,requestId=()=>crypto.randomUUID()}){
 const doc=root.ownerDocument,el=(t,v='')=>{const x=doc.createElement(t);x.textContent=v;return x;},status=el('p'),history=el('div'),reload=el('button','Reload verified policy'),save=el('button','Review and save business policy');
 const field=(label)=>{let l=el('label',label),i=el('input');i.type='text';l.append(i);root.append(l);return i;};
 root.replaceChildren(el('h3','External Merchant salary cash-out · business policy'),el('p','Separate from Merchant USD-to-Coins and Company withdrawal. Provider, legal and settlement verification remain unavailable. No withdrawal or payout is enabled here.'),status);
 const min=field('Minimum USD'),fee=field('Fee %'),reason=field('Audit reason');reload.type=save.type='button';root.append(reload,save,history);
 let model=null,busy=false,locked=true;const current=()=>root.isConnected&&isCurrent();
 function controls(){save.disabled=busy||locked||!model;reload.disabled=busy;for(const i of [min,fee,reason])i.disabled=busy||locked;}
 function render(v){model=v;locked=false;min.value=money(v.minimumMinor);fee.value=money(String(v.feeBps));reason.value='';status.textContent='Stored business policy revision '+v.revision+' · Request and settlement OFF';history.replaceChildren(el('h4','Policy revision history'));for(const h of v.history)history.append(el('p','Revision '+h.revision+' · $'+money(h.minimumMinor)+' · fee '+money(String(h.feeBps))+'% · '+h.originKind+' · '+h.recordedAt));}
 async function run(work){if(!current()||busy)return false;busy=true;controls();try{await work();return true}catch{if(current()){locked=true;status.textContent='Policy result unavailable or unconfirmed. Reload before editing. No withdrawal or payment action was sent.';}return false}finally{busy=false;if(current())controls();}}
 reload.onclick=()=>void run(async()=>{let v=await api.read();if(current())render(v);});
 save.onclick=()=>{if(!current()||locked||busy||!model)return;const fields={minimumUSD:min.value,feePercent:fee.value,reason:reason.value};let request;try{request=requestId();externalMerchantPolicyArgs(model,fields,request);if(typeof confirm!=='function'||!confirm('Save external Merchant business policy only? No request or payout will be enabled.'))return;}catch(e){status.textContent=e.message;return;}void run(async()=>{locked=true;const v=await api.save(model,fields,request);if(current())render(v);});};
 controls();return {ready:run(async()=>{const v=await api.read();if(current())render(v);}),reload:()=>reload.onclick()};
}
