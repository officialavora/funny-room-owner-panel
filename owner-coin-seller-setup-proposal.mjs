const origins={staging:'https://supaxsiylqysvzutwjrw.supabase.co',production:'https://zspcgyhchaqpiyujyxqp.supabase.co'};
const keys=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(v=>Object.hasOwn(x,v));
const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const packageKeys=['id','kind','usdCents','bonusBps','enabled'],proposalKeys=['packages','allowedCountryProposal','normalApplicationIntent','merchantApplicationIntent','merchantDepositUsdCents','reviewHours'];
export function validateSellerSetupProposal(p,c){
 if(!keys(p,proposalKeys)||!Array.isArray(p.packages)||p.packages.length!==6||!Array.isArray(p.allowedCountryProposal)||new Set(p.allowedCountryProposal).size!==p.allowedCountryProposal.length||!p.allowedCountryProposal.every(v=>c.countries.some(x=>x.code===v))||typeof p.normalApplicationIntent!=='boolean'||typeof p.merchantApplicationIntent!=='boolean'||!(p.merchantDepositUsdCents===null||int(p.merchantDepositUsdCents,0,100000000))||!(p.reviewHours===null||int(p.reviewHours,1,720)))throw Error('Seller setup draft invalid.');
 if(new Set(p.packages.map(x=>x.id)).size!==6||new Set(p.packages.map(x=>x.kind+'|'+x.usdCents)).size!==6||!p.packages.every(x=>keys(x,packageKeys)&&x.enabled===true&&c.packages.some(y=>y.id===x.id&&y.kind===x.kind)&&int(x.usdCents,100,100000000)&&int(x.bonusBps,0,10000)))throw Error('Seller package proposal invalid.');
 return p;
}
export function validateSellerSetupReceipt(r,actor,environment){
 const c=r?.canonicalPreview;const revisionPin=c?.version===1?{md5:'48b6abecc4adca61e6cbfab175b41b7a',minRevision:1,rates:[1000,1500,1800,2000,2300,2500]}:c?.version===2?{md5:'30e800c123eab146bbec16b3748df613',minRevision:2,rates:[1500,1800,2100,2400,2700,3000]}:null;if(!revisionPin||r?.schema!=='funnyroom.coin-seller.setup-proposal.held.v1'||r.environment!==environment||r.actor_id!==actor||!int(r.revision,revisionPin.minRevision,Number.MAX_SAFE_INTEGER)||r.base_config_md5!==revisionPin.md5||r.applicationOpen!==false||r.checkoutOpen!==false||r.admitted!==false||r.payable!==false||r.termsState!=='not_configured'||r.quoteCount!==0||c?.schema!==1||c.catalogKind!=='public_preview'||c.applicationOpen!==false||c.checkoutOpen!==false||c.termsState!=='not_configured'||c.coinsPerUsd!==1000000||!Array.isArray(c.channels)||c.channels.length||!Array.isArray(c.allowedCountries)||c.allowedCountries.length||!keys(c.countryOverrides,[])||!Array.isArray(c.packages)||c.packages.length!==6||!Array.isArray(c.countries)||c.countries.length!==15||new Set(c.countries.map(x=>x.code)).size!==15||!c.currencyDisplay||typeof c.currencyDisplay.enabled!=='boolean')throw Error('Verified read-only seller setup unavailable.');
 const expected=[['normal-500','normal',50000],['merchant-1000','merchant',100000],['merchant-2000','merchant',200000],['merchant-3000','merchant',300000],['merchant-5000','merchant',500000],['merchant-10000','merchant',1000000]].map((x,i)=>[...x,revisionPin.rates[i]]);
 if(!expected.every(([id,kind,usdCents,bonusBps])=>c.packages.some(x=>keys(x,packageKeys)&&x.id===id&&x.kind===kind&&x.usdCents===usdCents&&x.bonusBps===bonusBps&&x.enabled===true)))throw Error('Existing approved seller preview changed.');
 validateSellerSetupProposal(r.proposal,c);return r;
}
export function sellerSetupSessionId(s,actor,environment,now=Date.now()){
 try{if(s?.user?.id!==actor)return null;const c=JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(c.iss!==origins[environment]+'/auth/v1'||c.sub!==actor||c.role!=='authenticated'||c.is_anonymous!==false||typeof c.session_id!=='string'||!(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/).test(c.session_id)||!Number.isSafeInteger(c.exp)||c.exp*1000<=now)return null;return c.session_id;}catch{return null;}
}
export function cents(value,{optional=false,min=0,max=100000000}={}){
 const s=String(value??'').trim();if(optional&&!s)return null;if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(s))throw Error('Enter a value with no more than two decimals.');
 const [a,b='']=s.split('.'),n=Number(a)*100+Number(b.padEnd(2,'0'));if(!int(n,min,max))throw Error('Value outside draft bounds.');return n;
}
export function sellerSetupPayload(r,p,reason,id){
 validateSellerSetupProposal(p,r.canonicalPreview);reason=String(reason??'').trim();if(reason.length<8||reason.length>300||typeof id!=='string'||!(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/).test(id))throw Error('An audit reason and request ID are required.');
 return {p_environment:r.environment,p_expected_revision:r.revision,p_request_id:id,p_proposal:p,p_reason:reason};
}
export function verifySellerSetupSaved(receipt,fresh,before,p,actor,environment){
 const a=validateSellerSetupReceipt(receipt,actor,environment),b=validateSellerSetupReceipt(fresh,actor,environment);
 if(a.base_config_md5!==before.base_config_md5||b.base_config_md5!==before.base_config_md5||a.canonicalPreview.version!==before.canonicalPreview.version||b.canonicalPreview.version!==before.canonicalPreview.version||a.request_id!==p.p_request_id||a.revision!==before.revision+1||b.revision!==a.revision||!same(a.proposal,p.p_proposal)||!same(b.proposal,p.p_proposal))throw Error('Saved setup proposal is not verified; reload before another edit.');
 return b;
}
export async function mountCoinSellerSetupProposal({root,client,actor,origin,environment,isCurrent}){
 const safe=()=>root.isConnected&&isCurrent()&&origins[environment]===origin&&client?.supabaseUrl?.replace(/\/$/,'')===origin;
 if(!safe())throw Error('Seller setup environment unavailable.');
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
 root.replaceChildren(el('h3','Coin Seller & Merchant · future setup proposal'),el('p','Current approved package preview is retained. Applications, checkout and payment remain OFF. Save only records a draft; a separate verified admission is required before launch.'));
 const status=el('p','Reading verified setup…'),body=el('div'),reload=el('button','Reload setup');reload.type='button';root.append(status,reload,body);let busy=false,current=null;
 const show=m=>{if(safe())status.textContent=m};
 async function rpc(name,args){if(!safe()||!['owner_load_coin_seller_setup_proposal_held_v1','owner_save_coin_seller_setup_proposal_held_v1'].includes(name))throw Error('Founder scope changed.');
  const before=await client.auth.getSession(),s=before.data?.session,sid=sellerSetupSessionId(s,actor,environment);if(before.error||!sid||!safe())throw Error('Founder session changed.');
  let timer;try{const result=await Promise.race([client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Server outcome not confirmed; reload.')),12000);})]);const after=await client.auth.getSession();if(after.error||sellerSetupSessionId(after.data?.session,actor,environment)!==sid||!safe())throw Error('Founder session changed; result not confirmed.');if(result.error)throw result.error;return result.data;}finally{clearTimeout(timer);}
 }
 const loadRpc=()=>rpc('owner_load_coin_seller_setup_proposal_held_v1',{p_environment:environment});
 function field(parent,label,value,type='text'){const l=el('label',label),i=el('input');i.type=type;if(type==='checkbox')i.checked=value===true;else i.value=value==null?'':String(value);l.append(i);parent.append(l);return i;}
 function render(r){if(!safe())return;current=r;body.replaceChildren();body.append(el('p','Verified proposal revision '+r.revision+' · Actual applications OFF / checkout OFF · no quote or payment.'));
  const c=r.canonicalPreview,d=r.proposal,packageFields=[];
  for(const x of d.packages){const live=c.packages.find(y=>y.id===x.id),box=el('fieldset');box.append(el('legend',x.kind+' · current $'+(live.usdCents/100)+' / '+(live.bonusBps/100)+'% · '+(live.usdCents*(c.coinsPerUsd/100)*(10000+live.bonusBps)/10000).toLocaleString('en-US')+' Coins total'));
   const price=field(box,'Future package USD',x.usdCents/100,'number'),bonus=field(box,'Future package bonus %',x.bonusBps/100,'number');price.step='0.01';bonus.step='0.01';packageFields.push({x,price,bonus});body.append(box);}
  const normal=field(body,'Future Normal Seller application intent (draft only)',d.normalApplicationIntent,'checkbox'),merchant=field(body,'Future Merchant application intent (draft only)',d.merchantApplicationIntent,'checkbox');
  const dep=field(body,'Proposed Merchant deposit USD (blank = undecided)',d.merchantDepositUsdCents===null?null:d.merchantDepositUsdCents/100,'number');dep.step='0.01';const review=field(body,'Proposed review hours (blank = undecided)',d.reviewHours,'number');
  const countryBox=el('fieldset');countryBox.append(el('legend','Future eligible countries (proposal only)'));const countryFields=c.countries.map(x=>[x.code,field(countryBox,x.name+' · '+x.currency,d.allowedCountryProposal.includes(x.code),'checkbox')]);body.append(countryBox);
  body.append(el('p','Country exchange rates are read separately from the existing Owner currency controls. No rate above creates a payment quote.'));
  const reason=field(body,'Audit reason (8–300 characters)','');reason.maxLength=300;const save=el('button','Save future setup proposal');save.type='button';body.append(save);
  save.onclick=async()=>{if(busy||!safe()||current!==r)return;let p;try{const proposal={packages:packageFields.map(({x,price,bonus})=>({...x,usdCents:cents(price.value,{min:100}),bonusBps:cents(bonus.value,{max:10000})})),allowedCountryProposal:countryFields.filter(([,i])=>i.checked).map(([k])=>k),normalApplicationIntent:normal.checked,merchantApplicationIntent:merchant.checked,merchantDepositUsdCents:cents(dep.value,{optional:true}),reviewHours:review.value.trim()===''?null:Number(review.value)};p=sellerSetupPayload(r,proposal,reason.value,crypto.randomUUID());}catch(e){show(e.message);return;}
   if(globalThis.confirm?.('Save this future proposal only? Current package preview and all financial gates remain unchanged.')!==true)return;busy=true;save.disabled=true;reload.disabled=true;try{const a=await rpc('owner_save_coin_seller_setup_proposal_held_v1',p),b=await loadRpc();const checked=verifySellerSetupSaved(a,b,r,p,actor,environment);render(checked);show('Saved future proposal verified. No application or checkout opened.');}catch(e){current=null;show(e.message+' Reload verified setup before another edit.');}finally{busy=false;if(safe())reload.disabled=false;}
  };
 }
 async function load(){if(busy||!safe())return;busy=true;current=null;body.replaceChildren();reload.disabled=true;try{const r=validateSellerSetupReceipt(await loadRpc(),actor,environment);render(r);show('Verified current seller setup; proposal only.');}catch(e){show(e.message);}finally{busy=false;if(safe())reload.disabled=false;}}
 reload.onclick=load;await load();
}
