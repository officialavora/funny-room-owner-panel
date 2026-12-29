// HELD readiness reader only. The only RPC is a read-only Founder observation; no mutation path.
const ORIGINS=Object.freeze({staging:'https://supaxsiylqysvzutwjrw.supabase.co',production:'https://zspcgyhchaqpiyujyxqp.supabase.co'});
const UUID=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const ownKeys=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===keys.slice().sort().join('|');
const empty=v=>Array.isArray(v)&&v.length===0;
const bool=v=>typeof v==='boolean';
const count=v=>Number.isSafeInteger(v)&&v>=0;
function contextValid({environment,origin,actor}){return Object.hasOwn(ORIGINS,environment)&&ORIGINS[environment]===origin&&typeof actor==='string'&&UUID.test(actor);}
export function assertPaymentProviderReadiness(payload,ctx){
 if(!contextValid(ctx)||!ownKeys(payload,['schema','actorId','environment','projectRef','observedAt','readOnly','moneyChanged','providerConfigurationAvailable','googlePlay','googlePay','applePay','countryFx'])||payload.schema!=='funnyroom.payment-provider-readiness.held.v1'||payload.actorId!==ctx.actor||payload.environment!==ctx.environment||payload.projectRef!==new URL(ctx.origin).hostname.split('.')[0]||typeof payload.observedAt!=='string'||!Number.isFinite(Date.parse(payload.observedAt))||payload.readOnly!==true||payload.moneyChanged!==false||payload.providerConfigurationAvailable!==false) throw Error('Payment readiness unavailable');
 const g=payload.googlePlay, f=payload.countryFx;
 if(!ownKeys(g,['masterEnabled','activeCatalogRows','exactReviewedPackageGuard','hasVerifiedCreditedOrderRecord','providerAccountVerifiedByThisReader','nativeVerifiedByThisReader','eligiblePaymentMethodsSource','verifiedCountryRoutes'])||!bool(g.masterEnabled)||!count(g.activeCatalogRows)||!bool(g.exactReviewedPackageGuard)||!bool(g.hasVerifiedCreditedOrderRecord)||g.providerAccountVerifiedByThisReader!==false||g.nativeVerifiedByThisReader!==false||g.eligiblePaymentMethodsSource!=='platform_checkout_only'||!empty(g.verifiedCountryRoutes))throw Error('Payment readiness unavailable');
 for(const x of [payload.googlePay,payload.applePay])if(!ownKeys(x,['gatewayEvidenceSupportedByThisContract','admissionAvailable','verifiedCountryRoutes','verifiedCardNetworks'])||x.gatewayEvidenceSupportedByThisContract!==false||x.admissionAvailable!==false||!empty(x.verifiedCountryRoutes)||!empty(x.verifiedCardNetworks))throw Error('Payment readiness unavailable');
 if(!ownKeys(f,['enabled','revision','displayRateEntries','paymentAuthority'])||!bool(f.enabled)||typeof f.revision!=='string'||!(/^[1-9][0-9]*$/).test(f.revision)||!count(f.displayRateEntries)||f.paymentAuthority!==false)throw Error('Payment readiness unavailable');
 return payload;
}
export function mountPaymentProviderReadiness({root,client,environment,origin,actor,isCurrent}){
 const ctx={environment,origin,actor};if(!contextValid(ctx)||!root?.ownerDocument||typeof isCurrent!=='function'||!isCurrent()||!root.isConnected)return Promise.resolve(false);
 const doc=root.ownerDocument, el=(tag,t='')=>{const x=doc.createElement(tag);x.textContent=t;return x;};
 const h=el('h3','Payment provider readiness'), status=el('div','Checking read-only server status…'),refresh=el('button','Refresh readiness'), future=el('button','Configure verified country / card methods (not available)');refresh.type='button';refresh.className='btn';future.type='button';future.className='btn';future.disabled=true;
 const explanation=el('p','One-click configuration remains locked until a separate verified merchant, country, card-network and storefront admission contract exists. No card details are collected.');
 root.replaceChildren(h,status,refresh,future,explanation);
 let seq=0;const current=()=>root.isConnected&&isCurrent();
 const row=(title,body)=>{const a=el('div');a.append(el('strong',title),el('p',body));return a;};
 const load=async()=>{if(!current())return false;const token=++seq;refresh.disabled=true;status.textContent='Checking read-only server status…';try{
 const res=await client.rpc('owner_read_payment_provider_readiness_held_v1');if(token!==seq||!current())return false;if(res?.error)throw Error('Payment readiness unavailable');
 const p=assertPaymentProviderReadiness(res?.data,ctx),g=p.googlePlay,f=p.countryFx;
 status.replaceChildren(
 row('Google Play Billing',('Server master: '+(g.masterEnabled?'ON':'OFF')+' · Active catalog rows: '+g.activeCatalogRows+' · Exact package safety guard: '+(g.exactReviewedPackageGuard?'matched':'not matched')+'. '+(g.hasVerifiedCreditedOrderRecord?'A credited order record exists; this does not verify current merchant readiness.':'No verified credited order record observed.')+' Merchant account, native and country admission are not verified by this reader. Eligible payment methods appear inside the platform checkout only.')),
 row('Google Pay', 'Separate card-wallet gateway evidence unavailable. Country and card-network admission not verified. Configuration unavailable.'),
 row('Apple Pay','Separate card-wallet gateway evidence unavailable. Country and card-network admission not verified. Configuration unavailable.'),
 row('Country / Currency display', (f.enabled?'ON':'OFF')+' · '+f.displayRateEntries+' display-rate entries · revision '+f.revision+'. These conversion rates never authorize payment country, currency or cards.')
 );return true;
 }catch{if(token===seq&&current())status.textContent='Payment readiness unavailable. No provider, country or card admission is confirmed.';return false;}
 finally{if(token===seq&&current())refresh.disabled=false;}};
 refresh.onclick=()=>void load();return load();
}
