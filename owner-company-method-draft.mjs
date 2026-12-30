// HELD Founder-only Company method draft editor. Does not enable requests or payment.
const choices={bank:['bank_account','bank_account_ifsc'],local_bank:['bank_account','bank_account_ifsc'],upi:['upi_id','recipient_qr'],paypal:['private_profile_ref'],other:['private_profile_ref'],epay:['private_profile_ref'],usdt:['private_profile_ref'],local_wallet:['private_profile_ref','recipient_qr'],custom:['private_profile_ref']};
const origins={staging:'https://supaxsiylqysvzutwjrw.supabase.co',production:'https://zspcgyhchaqpiyujyxqp.supabase.co'};
const projects={staging:'supaxsiylqysvzutwjrw',production:'zspcgyhchaqpiyujyxqp'};
export function verifiedCompanyMethodOptions(v,actorId,environment){if(v?.schema!=='fr.country-fx-additional-options.v1'||v.actorId!==actorId||v.environment!==environment||v.projectRef!==projects[environment]||v.countryCatalog!=='iso3166-1-alpha2-249'||v.manualDraftOnly!==true||v.providerOrPayoutAdmitted!==false||!Array.isArray(v.countryCodes)||v.countryCodes.length!==249||new Set(v.countryCodes).size!==249||!v.countryCodes.every(x=>typeof x==='string'&&/^[A-Z]{2}$/.test(x))||v.countryCodes.includes('ZZ')||!v.countryCodes.includes('IN'))throw Error('Unverified country catalog');return v.countryCodes.slice();}
const names={bank:'Bank / manual Company',local_bank:'Local bank',upi:'India UPI',paypal:'PayPal',other:'Other',epay:'Epay',usdt:'USDT',local_wallet:'Local wallet',custom:'Other local rail'};
const rev=v=>typeof v==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(v)&&BigInt(v)<=9223372036854775807n;
const exactKeys=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===k;
function validateRow(x,countryCodes){
 if(!exactKeys(x,'aliases|country|direction|methodId|privateProfileRef|rail|recipientInput|requestedEnabled|reviewRef|termsRef')||typeof x.country!=='string'||!countryCodes?.has(x.country)||typeof x.methodId!=='string'||!/^[a-z][a-z0-9_-]{1,39}$/.test(x.methodId)||x.direction!=='company_payout'||!Object.hasOwn(choices,x.rail)||!choices[x.rail].includes(x.recipientInput)||typeof x.requestedEnabled!=='boolean'||x.privateProfileRef!==null||x.reviewRef!==null||x.termsRef!==null||!Array.isArray(x.aliases)||new Set(x.aliases).size!==x.aliases.length||x.aliases.some(a=>!['Google Pay','PhonePe','Paytm'].includes(a)||x.rail!=='upi')||x.rail==='upi'&&(x.country!=='IN'||x.methodId!=='upi')||x.recipientInput==='bank_account_ifsc'&&x.country!=='IN')throw Error('Invalid method draft');
 return x;
}
function parse(v,actorId,environment,countryCodes){
 if(!exactKeys(v,'actorId|effectiveEnabled|environment|payout|projectRef|providerVerified|requestAdmission|revision|rows|selectedAccount|selectedRail|settlementAdmission')||v.actorId!==actorId||v.environment!==environment||v.projectRef!==projects[environment]||!countryCodes||!rev(v.revision)||!Array.isArray(v.rows)||v.rows.length>1000||v.effectiveEnabled!==false||v.requestAdmission!==false||v.settlementAdmission!==false||v.providerVerified!==false||v.payout!==false||v.selectedRail!=='usdt'||v.selectedAccount!=='existing_account_unverified')throw Error('Unverified Company method draft');
 const seen=new Set();for(const x of v.rows){validateRow(x,countryCodes);const k=x.country+'|'+x.rail+'|'+x.methodId;if(seen.has(k))throw Error('Duplicate draft');seen.add(k);}
 return v;
}
export function createCompanyMethodApi({client,actorId,origin,environment,isCurrent,financeSession}){
 if(!client||origin!==origins[environment]||typeof actorId!=='string'||!actorId||typeof financeSession!=='function')throw Error('Unverified method scope');
 let pending=false,countryCodes=null;
 async function invoke(name,args,parser){
  if(!isCurrent()||pending)throw Error('Method draft unavailable or command pending');
  pending=true;
  try{const token=await financeSession();const result=await client.rpc(name,args).setHeader('Authorization','Bearer '+token);if(!isCurrent()||await financeSession()!==token)throw Error('Founder session changed; outcome uncertain');if(result.error)throw result.error;return parser(result.data);}
  finally{pending=false;}
 }
 const parseDraft=v=>parse(v,actorId,environment,countryCodes);
 return {options:async()=>{countryCodes=null;const codes=await invoke('owner_country_fx_additional_options_v1',{},v=>verifiedCompanyMethodOptions(v,actorId,environment));countryCodes=new Set(codes);return codes;},load:()=>{if(!countryCodes)throw Error('Verified country catalog required');return invoke('owner_load_company_method_draft_held_v1',{p_environment:environment},parseDraft);},save:async(snapshot,rows,reason)=>{
  parseDraft(snapshot);if(!Array.isArray(rows)||rows.length>1000)throw Error('Invalid draft rows');const seen=new Set();for(const x of rows){validateRow(x,countryCodes);const key=x.country+'|'+x.rail+'|'+x.methodId;if(seen.has(key))throw Error('Duplicate method');seen.add(key);}
  if(typeof reason!=='string'||reason.trim().length<8||reason.trim().length>250)throw Error('Audit reason required');
  const result=await invoke('owner_save_company_method_draft_held_v1',{p_environment:environment,p_expected_revision:snapshot.revision,p_rows:rows,p_reason:reason.trim()},parseDraft);
  if(BigInt(result.revision)!==BigInt(snapshot.revision)+1n||JSON.stringify(result.rows.map(canonicalRow))!==JSON.stringify(rows.map(canonicalRow)))throw Error('Saved draft outcome uncertain; reload first');
  return result;
 }};
}
const canonicalRow=x=>[x.country,x.direction,x.methodId,x.rail,x.recipientInput,x.requestedEnabled,x.aliases,x.privateProfileRef,x.reviewRef,x.termsRef];
export async function mountCompanyMethodDraft(root,{api,isCurrent,confirm=globalThis.confirm}){
 const d=root.ownerDocument,el=(t,text)=>{const n=d.createElement(t);if(text!==undefined)n.textContent=text;return n;};
 let state=null,rows=[],busy=false,locked=false,countryCodes=[],countrySet=null;
 const title=el('h3','Company payout methods · held country drafts'),status=el('p','Loading verified draft…'),body=el('div');
 root.replaceChildren(title,el('p','Company payout only. Selected candidate Binance USDT TRC20: existing account unverified. Country recognition is not legal/provider eligibility. Saving is a draft only; every effective method remains OFF, no global fallback. No bank, wallet, QR destination or credential is entered here.'),status,body);
 const add=(p,t,label)=>{const n=el(t);n.setAttribute('aria-label',label);p.append(el('label',label),n);return n;};
 const btn=(p,label,fn)=>{const n=el('button',label);n.type='button';n.onclick=()=>{if(!busy&&isCurrent())void fn();};p.append(n);return n;};
 const opts=(select,values,labels={})=>{select.replaceChildren();for(const v of values){const o=el('option',labels[v]||v);o.value=v;select.append(o);}select.value=values[0];};
 function draw(){if(!isCurrent())return;body.replaceChildren();if(!state||locked){btn(body,'Reload verified method draft',load);return;}
  for(const [i,x] of rows.entries()){const row=el('div');row.append(el('p',x.country+' · '+(names[x.rail]||x.rail)+' · '+x.methodId+' · Effective OFF'));const cb=add(row,'input','Request future review for '+x.country+' '+x.methodId);cb.type='checkbox';cb.checked=x.requestedEnabled;cb.onchange=()=>{rows[i]={...x,requestedEnabled:cb.checked};};btn(row,'Remove draft '+x.country+' '+x.methodId,()=>{rows.splice(i,1);draw();});body.append(row);}
  const country=add(body,'select','Country'),rail=add(body,'select','Payment rail'),method=add(body,'input','Method key'),input=add(body,'select','Recipient input type'),future=add(body,'input','Request future method review'),aliases=[];
  future.type='checkbox';let labels={'':'Choose country explicitly'};try{const display=new Intl.DisplayNames(['en'],{type:'region'});for(const code of countryCodes)labels[code]=display.of(code)+' ('+code+')';}catch{}opts(country,['',...countryCodes],labels);opts(rail,['',...Object.keys(choices)],{'':'Choose rail explicitly',...names});opts(input,[''],{'':'Choose recipient format'});rail.onchange=()=>{opts(input,['',...(choices[rail.value]||[])],{'':'Choose recipient format'});method.value=rail.value==='custom'?'':rail.value;for(const a of aliases){a.checked=false;a.disabled=rail.value!=='upi';}};
  for(const alias of ['Google Pay','PhonePe','Paytm']){const a=add(body,'input',alias+' UPI alias');a.type='checkbox';a.dataset.alias=alias;a.disabled=true;aliases.push(a);}
  btn(body,'Add held method draft',()=>{try{const x=validateRow({country:country.value,direction:'company_payout',rail:rail.value,methodId:method.value.trim().toLowerCase(),recipientInput:input.value,requestedEnabled:future.checked,aliases:aliases.filter(a=>a.checked).map(a=>a.dataset.alias),privateProfileRef:null,reviewRef:null,termsRef:null},countrySet);if(rows.some(y=>y.country===x.country&&y.rail===x.rail&&y.methodId===x.methodId))throw Error('Duplicate method');rows.push(x);draw();}catch(e){status.textContent=e.message;}});
  const reason=add(body,'input','Audit reason (no account, keys or credentials)');btn(body,'Review and save held method draft',async()=>{if(!confirm('Save only the held country method draft? All financial methods remain OFF.'))return;busy=true;try{state=await api.save(state,rows,reason.value);rows=state.rows.slice();status.textContent='Saved held draft revision '+state.revision+'; all effective OFF.';}catch(e){locked=true;status.textContent='Outcome uncertain or rejected. Reload and verify before another save.';}finally{busy=false;draw();}});
  btn(body,'Reload verified method draft',load);
 }
 async function load(){busy=true;try{countryCodes=await api.options();countrySet=new Set(countryCodes);state=await api.load();rows=state.rows.slice();locked=false;status.textContent='Verified draft revision '+state.revision+' · all effective OFF.';}catch{state=null;locked=true;status.textContent='Method draft unavailable; no payment or configuration was enabled.';}finally{busy=false;draw();}}
 await load();
}
