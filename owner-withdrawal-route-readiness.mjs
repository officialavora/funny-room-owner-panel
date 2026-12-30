// Existing Founder Withdrawal page; use exactly its current Supabase actor, project and TLS origin.
export function createWithdrawalReadinessPanelRpc({client,actorId,origin,environment,isCurrent}){
 const domains={staging:'https://supaxsiylqysvzutwjrw.supabase.co',production:'https://zspcgyhchaqpiyujyxqp.supabase.co'};
 if(!client?.auth?.getSession||!actorId||typeof isCurrent!=='function'||!Object.hasOwn(domains,environment)||origin!==domains[environment])throw Error('Protected Withdrawal panel session missing');
 const valid=s=>{try{
  if(s?.user?.id!==actorId||typeof s.access_token!=='string')return false;
  const raw=s.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
  const c=JSON.parse(atob(raw));return c.sub===actorId&&c.iss===origin+'/auth/v1'&&c.role==='authenticated'&&c.is_anonymous!==true;
 }catch{return false;}};
 return async(name,args)=>{
  const general=name==='owner_withdrawal_route_readiness_v1'&&args?.p_environment===environment&&Object.keys(args).sort().join(',')==='p_environment,p_merchant_public_id';
  const exactName=environment==='staging'?'owner_read_merchant_usd_internal_stage_v1':'owner_read_merchant_usd_internal_prod_v1';
  const exactId=args?.p_public_id;
  const exact=name===exactName&&args&&Object.keys(args).join(',')==='p_public_id'&&(exactId===null||typeof exactId==='string'&&/^[1-9][0-9]{0,18}$/.test(exactId)&&BigInt(exactId)<=9223372036854775807n);
  const options=name==='owner_country_fx_additional_options_v1'&&args&&Object.keys(args).length===0;
  if(!isCurrent()||(!general&&!exact&&!options))throw Error('Read outside current Founder Withdrawal page');
  let timer,expired=false;const abort=new AbortController();
  try{return await Promise.race([(async()=>{
   const before=await client.auth.getSession(),s=before.data?.session;
   if(before.error||!valid(s)||!isCurrent()||expired)throw Error('Account or panel changed');
   let q=client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);
   if(typeof q.abortSignal==='function')q=q.abortSignal(abort.signal);
   const result=await q,after=await client.auth.getSession();
   if(after.error||!valid(after.data?.session)||!isCurrent()||expired)throw Error('Account or panel changed');
   if(result.error)throw result.error;if(options&&!verifiedCompanyCountryOptions(result.data,{environment,actorId}))throw Error('Country catalog scope not verified');return result.data;
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;abort.abort();reject(Error('Withdrawal readiness timed out'));},15000);})]);}
  finally{clearTimeout(timer);}
 };
}
// Strict prospective opening proof. A mirror equality/cert count alone never admits a payment.
const openingReasons={
 founder_excluded:'Founder excluded',no_explicit_role:'Explicit Merchant assignment missing',
 protected_account:'Protected account',frozen:'Wallet held',merchant_profile_missing_or_unconfigured:'Active Merchant limits missing',
 existing_active_settlement:'Existing unresolved settlement',public_wallet_missing:'Public wallet missing',
 private_wallet_missing:'Private mirror missing',balance_mismatch:'Wallet/mirror mismatch',
 canonical_witness_missing:'Canonical ledger witness missing',certificate_missing:'Reviewed certificate missing',
 certificate_not_current:'Certificate no longer matches latest ledger',reviewable_exact_opening:'Exact prospective opening verified'
};
const count=x=>Number.isSafeInteger(x)&&x>=0;
export function verifiedMerchantOpening(x,{environment,selected=false,now=Date.now()}={}){
 const p=x?.wallet_status?.reconciliation_preview,rs=p?.reasonCounts,stamp=typeof p?.testedAt==='string'?Date.parse(p.testedAt):NaN;
 if(!['staging','production'].includes(environment)||x?.environment!==environment||x.route!=='usd_to_merchant_coins'||
  x.external_cash!==false||x.wallet_equality_only!==true||typeof x.enabled!=='boolean'||!count(x.revision)||x.revision<1||
  p?.schemaVersion!==1||p.route!=='usd_to_merchant_coins'||p.balanceWrites!==false||p.certificationWrites!==false||
  p.externalCash!==false||p.openingOnly!==true||!Number.isFinite(stamp)||stamp>now+5000||now-stamp>120000||
  !rs||typeof rs!=='object'||Array.isArray(rs)||!Object.keys(rs).every(k=>Object.hasOwn(openingReasons,k)&&count(rs[k]))||
  !count(p.reviewable_exact_opening)||(rs.reviewable_exact_opening??0)!==p.reviewable_exact_opening)return null;
 const total=Object.values(rs).reduce((a,b)=>a+b,0);
 if(!count(total)||(selected&&total>1)||x.wallet_status.total!==total)return null;
 return {enabled:x.enabled,revision:x.revision,eligible:p.reviewable_exact_opening,reasonLines:Object.entries(rs).map(([k,v])=>openingReasons[k]+': '+v),checkedAt:p.testedAt};
}
// The Owner selected a rail for future Company payouts, not an admitted country or account.
// Current route-status v1 does not include authoritative country configuration. Never
// interpret a client country selection, generic policy or another route as eligibility.
export function companyCountryReadiness(c,country){
 if(typeof country!=='string'||country!==''&&!/^[A-Z]{2}$/.test(country)||
 !c||c.workflow!=='manual_proof_attestation_not_provider_connector'||
 ![c.request_enabled,c.request_admitted,c.settlement_enabled,c.settlement_admitted].every(x=>typeof x==='boolean'))return null;
 return Object.freeze({country:country||null,selectedRail:'Binance USDT (TRC20)',countryAuthorization:'not_verified',globalFallback:'not_verified_not_used',accountVerification:'not_connected',admitted:false,
 lines:Object.freeze(['Company payout rail selected for verification: Binance USDT (TRC20).',
   country?'Company country '+country+': no country-specific payout authorization verified.':'Company country: select a two-letter country code to inspect. No default country selected.',
   'Global fallback: no explicitly configured fallback verified; none used.',
   'Read-only outbound account verification not connected. Country terms may be drafted separately; no active Company payout or account authorization.',
   'Requires an approved fixed-egress server with a dedicated IP-restricted read-only Binance key. Never enter API secrets in this Panel.'])});
}
// Authoritative read-only country directory; a valid country is not payout authorization.
export function verifiedCompanyCountryOptions(x,{environment,actorId}){
 const project={staging:'supaxsiylqysvzutwjrw',production:'zspcgyhchaqpiyujyxqp'}[environment];
 if(!project||typeof actorId!=='string'||!actorId||x?.schema!=='fr.country-fx-additional-options.v1'||x.actorId!==actorId||x.projectRef!==project||x.environment!==environment||x.countryCatalog!=='iso3166-1-alpha2-249'||x.manualDraftOnly!==true||x.providerOrPayoutAdmitted!==false||!Array.isArray(x.countryCodes)||x.countryCodes.length!==249||new Set(x.countryCodes).size!==249||!x.countryCodes.every(c=>typeof c==='string'&&/^[A-Z]{2}$/.test(c))||x.countryCodes.includes('ZZ'))return null;
 return Object.freeze([...x.countryCodes]);
}
// Read-only companion inside existing Owner Withdrawal, not a new wallet or route.
export function mountWithdrawalRouteReadiness(root,{rpc,environment,isCurrent,actorId}){
 if(!root||typeof rpc!=='function'||!['staging','production'].includes(environment)||typeof isCurrent!=='function')throw Error('Protected Panel context required');
 const d=root.ownerDocument;const el=(name,text='')=>{const n=d.createElement(name);n.textContent=text;return n;};
 const box=el('section');box.className='section card';const title=el('h3','Withdrawal route readiness'),lead=el('p','Read only. Internal USD-to-Coin conversion is not cash withdrawal.');
 const label=el('label','Optional Merchant public ID');const id=el('input');id.inputMode='numeric';id.maxLength=19;label.append(id);
 const companyLabel=el('label','Company country (optional)');const companyCountry=el('select');companyCountry.disabled=true;companyCountry.setAttribute('aria-label','Company country');const blank=el('option','Choose country (no default)');blank.value='';companyCountry.append(blank);companyLabel.append(companyCountry);const countryStatus=el('p','Loading verified country list…');countryStatus.setAttribute('role','status');const reloadCountries=el('button','Reload country list');reloadCountries.type='button';
 const check=el('button','Check current withdrawal routes');check.type='button';const status=el('p');status.setAttribute('role','status');const lines=el('ul');
 box.append(title,lead,label,companyLabel,countryStatus,reloadCountries,check,status,lines);root.replaceChildren(box);
 let serial=0,closed=false,catalogSerial=0,countryCodes=null;const current=i=>!closed&&serial===i&&box.isConnected&&isCurrent();
 const n=x=>Number.isSafeInteger(x)&&x>=0;
 const num=x=>typeof x==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(x);
 const dollars=x=>{const b=BigInt(x);return '$'+String(b/100n)+'.'+String(b%100n).padStart(2,'0');};
 const flag=x=>typeof x==='boolean';const on=x=>x?'ON':'OFF';
 const holds={
  no_explicit_active_merchant:'No explicit active Merchant role',wallet_held:'Wallet under hold',
  public_wallet_missing:'Public coin wallet missing',coin_mirror_missing:'Private coin mirror missing',coin_mirror_disagrees:'Wallet and mirror disagree',
  withdrawal_profile_missing_or_inactive:'Withdrawal profile missing or inactive',matching_wallet_not_certified:'Wallets match but certification is absent',
  certified_mirror_observed:'Certified mirror observed; exact current opening proof is shown separately. No request authorized by this check'
 };
 const invalidate=()=>{serial++;check.disabled=false;status.textContent='';lines.replaceChildren();};id.oninput=invalidate;companyCountry.onchange=invalidate;
 async function loadCountryOptions(){if(closed||!box.isConnected||!isCurrent())return;const t=++catalogSerial;companyCountry.value='';companyCountry.disabled=true;countryCodes=null;reloadCountries.disabled=true;invalidate();countryStatus.textContent='Loading verified country list…';try{const raw=await rpc('owner_country_fx_additional_options_v1',{}),data=raw&&Object.hasOwn(raw,'data')?raw.data:raw;const codes=verifiedCompanyCountryOptions(data,{environment,actorId});if(closed||t!==catalogSerial||!box.isConnected||!isCurrent())return;if(!codes)throw Error('Country catalog unavailable');countryCodes=codes;let names;try{names=new Intl.DisplayNames(['en'],{type:'region'});}catch{}const rows=codes.map(c=>({c,name:names?.of(c)||c})).sort((a,b)=>a.name.localeCompare(b.name)||a.c.localeCompare(b.c));companyCountry.replaceChildren(blank,...rows.map(({c,name})=>{const o=el('option',name+' ('+c+')');o.value=c;return o;}));companyCountry.value='';companyCountry.disabled=false;countryStatus.textContent='249 verified country codes. Selection is for readiness review only, not payout admission.';}catch{if(!closed&&t===catalogSerial&&box.isConnected&&isCurrent()){companyCountry.replaceChildren(blank);companyCountry.value='';countryStatus.textContent='Country list unavailable. No country selected or payout authority assumed.';}}finally{if(!closed&&t===catalogSerial&&box.isConnected&&isCurrent())reloadCountries.disabled=false;}}
 reloadCountries.onclick=()=>void loadCountryOptions();void loadCountryOptions();
 check.onclick=async()=>{
  if(!isCurrent()||closed||check.disabled)return;const value=id.value.trim(),country=companyCountry.value.trim().toUpperCase(),i=++serial;
  if(value&&(!/^[1-9][0-9]{0,18}$/.test(value)||BigInt(value)>9223372036854775807n)){
   status.textContent='Enter the exact Merchant public ID.';return;
  }
  if(country&&(!countryCodes||!countryCodes.includes(country))){status.textContent='Choose a verified Company country from the list or leave it blank.';return;}
  check.disabled=true;status.textContent='Checking current server controls…';lines.replaceChildren();
  try{
   const [r,opening]=await Promise.all([rpc('owner_withdrawal_route_readiness_v1',{p_environment:environment,p_merchant_public_id:value||null}),rpc(environment==='staging'?'owner_read_merchant_usd_internal_stage_v1':'owner_read_merchant_usd_internal_prod_v1',{p_public_id:value||null})]);
   if(!current(i))return;if(r?.error)throw Error('Could not check');
   const x=(r&&Object.hasOwn(r,'data'))?r.data:r;
   const o=x?.ordinary,m=x?.merchant_internal,c=x?.company_external,p=x?.pin;
   const e=x?.merchant_external,u=x?.urgent_external;
   if(x?.environment!==environment||x?.read_only!==true||x?.route_status_schema!==1
    ||![o?.enabled,o?.merchant,o?.official,o?.coin,o?.diamond,o?.seller,m?.enabled,c?.request_enabled,c?.request_admitted,c?.settlement_enabled,c?.settlement_admitted].every(flag)
    ||m?.external_cash!==false||m?.effect!=='reserved_usd_to_merchant_coins'||!num(m.min_minor)||!num(m.coins_per_usd)||!num(c.min_minor)
    ||!n(m.fee_bps)||m.fee_bps>10000||!n(c.fee_bps)||c.fee_bps>10000
    ||!n(m.actual_active_roles)||!n(m.wallets_with_mirror_equality)||!n(m.certified_with_equal_wallets)
    ||m.wallets_with_mirror_equality>m.actual_active_roles||m.certified_with_equal_wallets>m.wallets_with_mirror_equality
    ||!n(p?.legacy_nonpin_client_paths)||p?.legacy_nonpin_client_paths>4||p?.required_for_current_protected_wrappers!==true
    ||c?.workflow!=='manual_proof_attestation_not_provider_connector'||e?.status!=='provider_settlement_not_attested'||u?.status!=='no_verified_urgent_contract_or_policy')throw Error('Unexpected route state');
   const company=companyCountryReadiness(c,country);if(!company)throw Error('Company country readiness unavailable');
   const verified=verifiedMerchantOpening(opening,{environment,selected:Boolean(value)});
   if(!verified)throw Error('Exact Merchant opening proof unavailable');
   if(!value&&verified.eligible>m.actual_active_roles)throw Error('Merchant readiness counts disagree');
   const routeOn=m.enabled&&verified.enabled,ready=verified.eligible>0;
   const ordinary=x=>o.enabled&&o.mode==='enabled'&&o.merchant&&x;
   const desc=[
    'Ordinary Merchant withdrawal • Coin '+on(ordinary(o.coin))+' • Diamond '+on(ordinary(o.diamond))+' • Seller balance '+on(ordinary(o.seller)),
    'Legacy Company route: '+on(o.enabled&&o.mode==='enabled'&&o.official),
    'Merchant USD → Coins: '+(m.enabled===verified.enabled?on(routeOn):'HOLD (gate mismatch)')+' • min '+dollars(m.min_minor)+' • fee '+(m.fee_bps/100)+'% • '+m.coins_per_usd+' Coins/USD. No external payout.',
    'Merchant readiness: '+m.certified_with_equal_wallets+' certified / '+m.actual_active_roles+' explicitly active • '+m.wallets_with_mirror_equality+' matching wallets.',
    'Exact prospective opening: '+verified.eligible+' • '+(ready?'reviewed opening observed; only server-side request checks can authorize conversion':'NOT READY — no eligible certified Merchant'),
    ...verified.reasonLines,
    'Certificate requires current matching wallet, independent canonical ledger witness and Founder-reviewed reference. No automatic certification or payout is performed.',
    'Company external USD: requests '+on(c.request_enabled&&c.request_admitted)+' • settlement '+on(c.settlement_enabled&&c.settlement_admitted)+' • min '+dollars(c.min_minor)+' • fee '+(c.fee_bps/100)+'%. Manual proof, not provider-connected.',
    ...company.lines,
    'External Merchant cash: no verified provider settlement.',
    'Urgent cash withdrawal: no verified contract or policy delivered.',
    p.legacy_nonpin_client_paths?'Older PIN-less server routes still available: '+p.legacy_nonpin_client_paths+'. Current wrappers require PIN.':'PIN required for all current user withdrawal submission routes.'
   ];
   if(value){
    const selected=m.selected_profile;
    if(selected?.merchant_public_id!==value||!Object.hasOwn(holds,selected.status))throw Error('Merchant status did not match the selected ID');
    desc.push('Merchant '+value+': '+holds[selected.status]+(selected.limits_active===true&&num(selected.minimum_units)&&num(selected.maximum_units)
      ?' • profile limit '+selected.minimum_units+'–'+selected.maximum_units+' units':''));
   }
   for(const item of desc)lines.append(el('li',item));status.textContent='Current server policy verified. No changes sent.';
  }catch{if(current(i))status.textContent='Route readiness could not be verified. No changes sent.';}
  finally{if(current(i))check.disabled=false;}
 };
 return ()=>{closed=true;serial++;catalogSerial++;box.remove();};
}
