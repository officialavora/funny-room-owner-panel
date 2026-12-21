// Public Host policy only. Do not wire this to an Owner/Founder endpoint.
export const HOST_INSTANT_PUBLIC_PATH='./data/host-instant-public.json';
export const HOST_INSTANT_SCHEMA='funnyroom.host-instant.public.v1';
const MAX_AGE=7*24*60*60*1000;
const MAX_BYTES=32768;
const keys=(obj,names)=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===names.length&&names.every(k=>Object.hasOwn(obj,k));
const epoch=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s?Date.parse(s):NaN;
const pos=(n,max)=>Number.isSafeInteger(n)&&n>0&&n<=max;
export function validateHostInstantSnapshot(v,now=Date.now()){
 if(!keys(v,['schema','environment','region','program','currency','publicApproved','revision','enabled','publishedAt','effectiveAt','validUntil','tiers']))return null;
 if(v.schema!==HOST_INSTANT_SCHEMA||v.environment!=='production'||v.region!=='global'||v.program!=='host_instant'||v.currency!=='USD'||v.publicApproved!==true||!pos(v.revision,1e9)||typeof v.enabled!=='boolean')return null;
 const p=epoch(v.publishedAt),e=epoch(v.effectiveAt),until=epoch(v.validUntil);
 if(![p,e,until,now].every(Number.isFinite)||p>now||now-p>MAX_AGE||e>now||until<=now||until<=p||until-p>MAX_AGE)return null;
 if(!Array.isArray(v.tiers))return null;
 if(v.tiers.length>50||(v.enabled&&v.tiers.length<1))return null;
 const rows=[];
 for(const row of v.tiers){
  if(!keys(row,['minimumCoins','hostUsdMinor'])||!pos(row.minimumCoins,1e12)||!pos(row.hostUsdMinor,1e8)||row.minimumCoins<=(rows.at(-1)?.minimumCoins??0))return null;
  rows.push({minimumCoins:row.minimumCoins,hostUsdMinor:row.hostUsdMinor});
 }
 return {enabled:v.enabled,revision:v.revision,publishedAt:p,effectiveAt:e,validUntil:until,tiers:rows};
}
export async function readHostInstantPublicSnapshot(win,fetcher=win.fetch?.bind(win),now=Date.now()){
 if(typeof fetcher!=='function'||!win.location)return null;
 const href=new URL(HOST_INSTANT_PUBLIC_PATH,win.location.href);
 if(href.origin!==win.location.origin||href.protocol!=='https:'||href.username||href.password)return null;
 try{
  const opts={credentials:'omit',redirect:'error',cache:'no-store',headers:{Accept:'application/json'}};
  if(typeof win.AbortSignal?.timeout==='function')opts.signal=win.AbortSignal.timeout(8000);
  const r=await fetcher(href.href,opts);
  if(!r?.ok||!/^application\/json(?:\s*;|$)/i.test(r.headers?.get('content-type')??'')||Number(r.headers?.get('content-length')??0)>MAX_BYTES)return null;
  if(r.redirected||(r.url&&r.url!==href.href))return null;
  const text=await r.text();
  if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_BYTES)return null;
  return validateHostInstantSnapshot(JSON.parse(text),now);
 }catch{return null;}
}
const content={
 en:{title:'Global Host Instant salary tiers',missing:'Current public tiers could not be verified. No rates are shown.',loading:'Checking the current public tier schedule.',off:'Global Host Instant salary is OFF. Any rates below are published configuration only, not amounts due, earned, or paid.',open:'Published configuration. This is not a payment record or guarantee. Eligibility and payout verification still apply.',tier:'Tier',target:'Target Coins',amount:',effective:'Rate schedule effective',checked:'Last checked',region:'Global'},
 hi:{title:'ग्लोबल होस्ट इंस्टेंट सैलरी के स्तर',missing:'मौजूदा सार्वजनिक स्तर सत्यापित नहीं हुए। दरें नहीं दिखाई जा रही हैं।',loading:'मौजूदा सार्वजनिक स्तरों की जाँच हो रही है।',off:'ग्लोबल होस्ट इंस्टेंट सैलरी बंद है। नीचे दरें हों तो वे सिर्फ़ प्रकाशित कॉन्फ़िगरेशन हैं, देय, कमाई हुई या चुकाई गई राशि नहीं।',open:'ये प्रकाशित दरें हैं, भुगतान का रिकॉर्ड या गारंटी नहीं। पात्रता और भुगतान की पुष्टि अब भी ज़रूरी है।',tier:'स्तर',target:'टारगेट कॉइन',amount:'USD',effective:'दर तालिका लागू',checked:'आख़िरी जाँच',region:'वैश्विक'},
 ar:{title:'شرائح الأجر الفوري للمضيفين عالميًا',missing:'تعذّر التحقق من الشرائح العامة الحالية. لا تُعرض أي مبالغ.',loading:'جارٍ التحقق من الشرائح العامة الحالية.',off:'برنامج الأجر الفوري للمضيفين عالميًا متوقف. أي مبالغ أدناه هي إعدادات منشورة فقط، وليست مبالغ مستحقة أو مكتسبة أو مدفوعة.',open:'هذه هي الإعدادات المنشورة وليست سجلًا للدفع أو ضمانًا له. تظل الأهلية والتحقق من الدفع شرطين.',tier:'الشريحة',target:'هدف العملات',amount:'USD',effective:'سريان جدول الأسعار',checked:'آخر تحقق',region:'عالمي'}
};
const locale=s=>s==='hi'||s==='ar'?s:'en';
export function renderHostInstantPublic(root,snapshot,{state='settled',language='en',now=Date.now()}={}){
 const doc=root.ownerDocument, lang=locale(language), copy=content[lang], safe=snapshot&&snapshot.validUntil>now?snapshot:null;
 const node=(tag,text)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
 const wrap=node('section');wrap.className='host-instant-salary';wrap.lang=lang;wrap.dir=lang==='ar'?'rtl':'ltr';
 const headline=node('h4',copy.title);headline.id='host-instant-public-title';wrap.setAttribute('aria-labelledby',headline.id);wrap.appendChild(headline);
 const msg=node('p',state==='loading'?copy.loading:!safe?copy.missing:!safe.enabled?copy.off:copy.open);msg.id='host-instant-public-note';msg.setAttribute('role','status');wrap.appendChild(msg);
 if(!safe?.tiers.length||state!=='settled'){root.replaceChildren(wrap);return;}
 const date=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'Asia/Riyadh'});
 const dateLine=node('p',copy.region+' · '+copy.effective+': '+date.format(safe.effectiveAt)+' · '+copy.checked+': '+date.format(safe.publishedAt));
 dateLine.className='host-instant-public-dates';wrap.appendChild(dateLine);
 const table=node('table');table.setAttribute('aria-describedby',msg.id);table.setAttribute('aria-labelledby',headline.id);
 const head=node('thead'),header=node('tr');for(const title of [copy.tier,copy.target,copy.amount]){const th=node('th',title);th.scope='col';if(title==='}head.appendChild(header);table.appendChild(head);
 const body=node('tbody'), integer=new Intl.NumberFormat(lang,{maximumFractionDigits:0}), usd=new Intl.NumberFormat(lang,{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol',minimumFractionDigits:2,maximumFractionDigits:2});
 for(const [i,row] of safe.tiers.entries()){
  const tr=node('tr'),th=node('th',integer.format(i+1));th.scope='row';tr.appendChild(th);
  tr.appendChild(node('td',integer.format(row.minimumCoins)));tr.appendChild(node('td',usd.format(row.hostUsdMinor/100)));body.appendChild(tr);
 }
 table.appendChild(body);wrap.appendChild(table);root.replaceChildren(wrap);
}
export function mountHostInstantPublic(doc,win){
 const root=doc.getElementById('host-instant-public');if(!root)return;
 let snapshot=null,state='settled',timer=null,attempted=false;
 const render=()=>renderHostInstantPublic(root,snapshot,{state,language:doc.documentElement.lang});
 const visit=()=>{
  if(win.location.hash!=='#policy-host')return;
  render();if(attempted)return;attempted=true;state='loading';render();
  readHostInstantPublicSnapshot(win).then(value=>{
   snapshot=value;state='settled';render();
   if(snapshot)timer=win.setTimeout(()=>{
    snapshot=null;render();
   },Math.max(0,snapshot.validUntil-Date.now()));
  });
 };
 const observer=typeof win.MutationObserver==='function'?new win.MutationObserver(render):null;
 observer?.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 win.addEventListener('hashchange',visit);doc.addEventListener('visibilitychange',render);
 render();visit();
 return ()=>{if(timer!==null)win.clearTimeout(timer);observer?.disconnect();win.removeEventListener('hashchange',visit);doc.removeEventListener('visibilitychange',render);};
}
if(typeof document!=='undefined')mountHostInstantPublic(document,window);
,effective:'Rate schedule effective',checked:'Last checked',region:'Global'},
 hi:{title:'ग्लोबल होस्ट इंस्टेंट सैलरी के स्तर',missing:'मौजूदा सार्वजनिक स्तर सत्यापित नहीं हुए। दरें नहीं दिखाई जा रही हैं।',loading:'मौजूदा सार्वजनिक स्तरों की जाँच हो रही है।',off:'ग्लोबल होस्ट इंस्टेंट सैलरी बंद है। नीचे दरें हों तो वे सिर्फ़ प्रकाशित कॉन्फ़िगरेशन हैं, देय, कमाई हुई या चुकाई गई राशि नहीं।',open:'ये प्रकाशित दरें हैं, भुगतान का रिकॉर्ड या गारंटी नहीं। पात्रता और भुगतान की पुष्टि अब भी ज़रूरी है।',tier:'स्तर',target:'टारगेट कॉइन',amount:',effective:'दर तालिका लागू',checked:'आख़िरी जाँच',region:'वैश्विक'},
 ar:{title:'شرائح الأجر الفوري للمضيفين عالميًا',missing:'تعذّر التحقق من الشرائح العامة الحالية. لا تُعرض أي مبالغ.',loading:'جارٍ التحقق من الشرائح العامة الحالية.',off:'برنامج الأجر الفوري للمضيفين عالميًا متوقف. أي مبالغ أدناه هي إعدادات منشورة فقط، وليست مبالغ مستحقة أو مكتسبة أو مدفوعة.',open:'هذه هي الإعدادات المنشورة وليست سجلًا للدفع أو ضمانًا له. تظل الأهلية والتحقق من الدفع شرطين.',tier:'الشريحة',target:'هدف العملات',amount:'USD',effective:'سريان جدول الأسعار',checked:'آخر تحقق',region:'عالمي'}
};
const locale=s=>s==='hi'||s==='ar'?s:'en';
export function renderHostInstantPublic(root,snapshot,{state='settled',language='en',now=Date.now()}={}){
 const doc=root.ownerDocument, lang=locale(language), copy=content[lang], safe=snapshot&&snapshot.validUntil>now?snapshot:null;
 const node=(tag,text)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
 const wrap=node('section');wrap.className='host-instant-salary';wrap.lang=lang;wrap.dir=lang==='ar'?'rtl':'ltr';
 const headline=node('h4',copy.title);headline.id='host-instant-public-title';wrap.setAttribute('aria-labelledby',headline.id);wrap.appendChild(headline);
 const msg=node('p',state==='loading'?copy.loading:!safe?copy.missing:!safe.enabled?copy.off:copy.open);msg.id='host-instant-public-note';msg.setAttribute('role','status');wrap.appendChild(msg);
 if(!safe?.tiers.length||state!=='settled'){root.replaceChildren(wrap);return;}
 const date=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'Asia/Riyadh'});
 const dateLine=node('p',copy.region+' · '+copy.effective+': '+date.format(safe.effectiveAt)+' · '+copy.checked+': '+date.format(safe.publishedAt));
 dateLine.className='host-instant-public-dates';wrap.appendChild(dateLine);
 const table=node('table');table.setAttribute('aria-describedby',msg.id);table.setAttribute('aria-labelledby',headline.id);
 const head=node('thead'),header=node('tr');for(const title of [copy.tier,copy.target,copy.amount]){const th=node('th',title);th.scope='col';header.appendChild(th);}head.appendChild(header);table.appendChild(head);
 const body=node('tbody'), integer=new Intl.NumberFormat(lang,{maximumFractionDigits:0}), usd=new Intl.NumberFormat(lang,{style:'currency',currency:'USD',currencyDisplay:'code',minimumFractionDigits:2,maximumFractionDigits:2});
 for(const [i,row] of safe.tiers.entries()){
  const tr=node('tr'),th=node('th',integer.format(i+1));th.scope='row';tr.appendChild(th);
  tr.appendChild(node('td',integer.format(row.minimumCoins)));tr.appendChild(node('td',usd.format(row.hostUsdMinor/100)));body.appendChild(tr);
 }
 table.appendChild(body);wrap.appendChild(table);root.replaceChildren(wrap);
}
export function mountHostInstantPublic(doc,win){
 const root=doc.getElementById('host-instant-public');if(!root)return;
 let snapshot=null,state='settled',timer=null,attempted=false;
 const render=()=>renderHostInstantPublic(root,snapshot,{state,language:doc.documentElement.lang});
 const visit=()=>{
  if(win.location.hash!=='#policy-host')return;
  render();if(attempted)return;attempted=true;state='loading';render();
  readHostInstantPublicSnapshot(win).then(value=>{
   snapshot=value;state='settled';render();
   if(snapshot)timer=win.setTimeout(()=>{
    snapshot=null;render();
   },Math.max(0,snapshot.validUntil-Date.now()));
  });
 };
 const observer=typeof win.MutationObserver==='function'?new win.MutationObserver(render):null;
 observer?.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 win.addEventListener('hashchange',visit);doc.addEventListener('visibilitychange',render);
 render();visit();
 return ()=>{if(timer!==null)win.clearTimeout(timer);observer?.disconnect();win.removeEventListener('hashchange',visit);doc.removeEventListener('visibilitychange',render);};
}
if(typeof document!=='undefined')mountHostInstantPublic(document,window);
,effective:'दर तालिका लागू',checked:'आख़िरी जाँच',region:'वैश्विक'},
 ar:{title:'شرائح الأجر الفوري للمضيفين عالميًا',missing:'تعذّر التحقق من الشرائح العامة الحالية. لا تُعرض أي مبالغ.',loading:'جارٍ التحقق من الشرائح العامة الحالية.',off:'برنامج الأجر الفوري للمضيفين عالميًا متوقف. أي مبالغ أدناه هي إعدادات منشورة فقط، وليست مبالغ مستحقة أو مكتسبة أو مدفوعة.',open:'هذه هي الإعدادات المنشورة وليست سجلًا للدفع أو ضمانًا له. تظل الأهلية والتحقق من الدفع شرطين.',tier:'الشريحة',target:'هدف العملات',amount:',effective:'سريان جدول الأسعار',checked:'آخر تحقق',region:'عالمي'}
};
const locale=s=>s==='hi'||s==='ar'?s:'en';
export function renderHostInstantPublic(root,snapshot,{state='settled',language='en',now=Date.now()}={}){
 const doc=root.ownerDocument, lang=locale(language), copy=content[lang], safe=snapshot&&snapshot.validUntil>now?snapshot:null;
 const node=(tag,text)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
 const wrap=node('section');wrap.className='host-instant-salary';wrap.lang=lang;wrap.dir=lang==='ar'?'rtl':'ltr';
 const headline=node('h4',copy.title);headline.id='host-instant-public-title';wrap.setAttribute('aria-labelledby',headline.id);wrap.appendChild(headline);
 const msg=node('p',state==='loading'?copy.loading:!safe?copy.missing:!safe.enabled?copy.off:copy.open);msg.id='host-instant-public-note';msg.setAttribute('role','status');wrap.appendChild(msg);
 if(!safe?.tiers.length||state!=='settled'){root.replaceChildren(wrap);return;}
 const date=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'Asia/Riyadh'});
 const dateLine=node('p',copy.region+' · '+copy.effective+': '+date.format(safe.effectiveAt)+' · '+copy.checked+': '+date.format(safe.publishedAt));
 dateLine.className='host-instant-public-dates';wrap.appendChild(dateLine);
 const table=node('table');table.setAttribute('aria-describedby',msg.id);table.setAttribute('aria-labelledby',headline.id);
 const head=node('thead'),header=node('tr');for(const title of [copy.tier,copy.target,copy.amount]){const th=node('th',title);th.scope='col';header.appendChild(th);}head.appendChild(header);table.appendChild(head);
 const body=node('tbody'), integer=new Intl.NumberFormat(lang,{maximumFractionDigits:0}), usd=new Intl.NumberFormat(lang,{style:'currency',currency:'USD',currencyDisplay:'code',minimumFractionDigits:2,maximumFractionDigits:2});
 for(const [i,row] of safe.tiers.entries()){
  const tr=node('tr'),th=node('th',integer.format(i+1));th.scope='row';tr.appendChild(th);
  tr.appendChild(node('td',integer.format(row.minimumCoins)));tr.appendChild(node('td',usd.format(row.hostUsdMinor/100)));body.appendChild(tr);
 }
 table.appendChild(body);wrap.appendChild(table);root.replaceChildren(wrap);
}
export function mountHostInstantPublic(doc,win){
 const root=doc.getElementById('host-instant-public');if(!root)return;
 let snapshot=null,state='settled',timer=null,attempted=false;
 const render=()=>renderHostInstantPublic(root,snapshot,{state,language:doc.documentElement.lang});
 const visit=()=>{
  if(win.location.hash!=='#policy-host')return;
  render();if(attempted)return;attempted=true;state='loading';render();
  readHostInstantPublicSnapshot(win).then(value=>{
   snapshot=value;state='settled';render();
   if(snapshot)timer=win.setTimeout(()=>{
    snapshot=null;render();
   },Math.max(0,snapshot.validUntil-Date.now()));
  });
 };
 const observer=typeof win.MutationObserver==='function'?new win.MutationObserver(render):null;
 observer?.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 win.addEventListener('hashchange',visit);doc.addEventListener('visibilitychange',render);
 render();visit();
 return ()=>{if(timer!==null)win.clearTimeout(timer);observer?.disconnect();win.removeEventListener('hashchange',visit);doc.removeEventListener('visibilitychange',render);};
}
if(typeof document!=='undefined')mountHostInstantPublic(document,window);
,effective:'سريان جدول الأسعار',checked:'آخر تحقق',region:'عالمي'}
};
const locale=s=>s==='hi'||s==='ar'?s:'en';
export function renderHostInstantPublic(root,snapshot,{state='settled',language='en',now=Date.now()}={}){
 const doc=root.ownerDocument, lang=locale(language), copy=content[lang], safe=snapshot&&snapshot.validUntil>now?snapshot:null;
 const node=(tag,text)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
 const wrap=node('section');wrap.className='host-instant-salary';wrap.lang=lang;wrap.dir=lang==='ar'?'rtl':'ltr';
 const headline=node('h4',copy.title);headline.id='host-instant-public-title';wrap.setAttribute('aria-labelledby',headline.id);wrap.appendChild(headline);
 const msg=node('p',state==='loading'?copy.loading:!safe?copy.missing:!safe.enabled?copy.off:copy.open);msg.id='host-instant-public-note';msg.setAttribute('role','status');wrap.appendChild(msg);
 if(!safe?.tiers.length||state!=='settled'){root.replaceChildren(wrap);return;}
 const date=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'Asia/Riyadh'});
 const dateLine=node('p',copy.region+' · '+copy.effective+': '+date.format(safe.effectiveAt)+' · '+copy.checked+': '+date.format(safe.publishedAt));
 dateLine.className='host-instant-public-dates';wrap.appendChild(dateLine);
 const table=node('table');table.setAttribute('aria-describedby',msg.id);table.setAttribute('aria-labelledby',headline.id);
 const head=node('thead'),header=node('tr');for(const title of [copy.tier,copy.target,copy.amount]){const th=node('th',title);th.scope='col';header.appendChild(th);}head.appendChild(header);table.appendChild(head);
 const body=node('tbody'), integer=new Intl.NumberFormat(lang,{maximumFractionDigits:0}), usd=new Intl.NumberFormat(lang,{style:'currency',currency:'USD',currencyDisplay:'code',minimumFractionDigits:2,maximumFractionDigits:2});
 for(const [i,row] of safe.tiers.entries()){
  const tr=node('tr'),th=node('th',integer.format(i+1));th.scope='row';tr.appendChild(th);
  tr.appendChild(node('td',integer.format(row.minimumCoins)));tr.appendChild(node('td',usd.format(row.hostUsdMinor/100)));body.appendChild(tr);
 }
 table.appendChild(body);wrap.appendChild(table);root.replaceChildren(wrap);
}
export function mountHostInstantPublic(doc,win){
 const root=doc.getElementById('host-instant-public');if(!root)return;
 let snapshot=null,state='settled',timer=null,attempted=false;
 const render=()=>renderHostInstantPublic(root,snapshot,{state,language:doc.documentElement.lang});
 const visit=()=>{
  if(win.location.hash!=='#policy-host')return;
  render();if(attempted)return;attempted=true;state='loading';render();
  readHostInstantPublicSnapshot(win).then(value=>{
   snapshot=value;state='settled';render();
   if(snapshot)timer=win.setTimeout(()=>{
    snapshot=null;render();
   },Math.max(0,snapshot.validUntil-Date.now()));
  });
 };
 const observer=typeof win.MutationObserver==='function'?new win.MutationObserver(render):null;
 observer?.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 win.addEventListener('hashchange',visit);doc.addEventListener('visibilitychange',render);
 render();visit();
 return ()=>{if(timer!==null)win.clearTimeout(timer);observer?.disconnect();win.removeEventListener('hashchange',visit);doc.removeEventListener('visibilitychange',render);};
}
if(typeof document!=='undefined')mountHostInstantPublic(document,window);
)th.setAttribute('aria-label','USD');header.appendChild(th);}head.appendChild(header);table.appendChild(head);
 const body=node('tbody'), integer=new Intl.NumberFormat(lang,{maximumFractionDigits:0}), usd=new Intl.NumberFormat(lang,{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol',minimumFractionDigits:2,maximumFractionDigits:2});
 for(const [i,row] of safe.tiers.entries()){
  const tr=node('tr'),th=node('th',integer.format(i+1));th.scope='row';tr.appendChild(th);
  tr.appendChild(node('td',integer.format(row.minimumCoins)));tr.appendChild(node('td',usd.format(row.hostUsdMinor/100)));body.appendChild(tr);
 }
 table.appendChild(body);wrap.appendChild(table);root.replaceChildren(wrap);
}
export function mountHostInstantPublic(doc,win){
 const root=doc.getElementById('host-instant-public');if(!root)return;
 let snapshot=null,state='settled',timer=null,attempted=false;
 const render=()=>renderHostInstantPublic(root,snapshot,{state,language:doc.documentElement.lang});
 const visit=()=>{
  if(win.location.hash!=='#policy-host')return;
  render();if(attempted)return;attempted=true;state='loading';render();
  readHostInstantPublicSnapshot(win).then(value=>{
   snapshot=value;state='settled';render();
   if(snapshot)timer=win.setTimeout(()=>{
    snapshot=null;render();
   },Math.max(0,snapshot.validUntil-Date.now()));
  });
 };
 const observer=typeof win.MutationObserver==='function'?new win.MutationObserver(render):null;
 observer?.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 win.addEventListener('hashchange',visit);doc.addEventListener('visibilitychange',render);
 render();visit();
 return ()=>{if(timer!==null)win.clearTimeout(timer);observer?.disconnect();win.removeEventListener('hashchange',visit);doc.removeEventListener('visibilitychange',render);};
}
if(typeof document!=='undefined')mountHostInstantPublic(document,window);
,effective:'Rate schedule effective',checked:'Last checked',region:'Global'},
 hi:{title:'ग्लोबल होस्ट इंस्टेंट सैलरी के स्तर',missing:'मौजूदा सार्वजनिक स्तर सत्यापित नहीं हुए। दरें नहीं दिखाई जा रही हैं।',loading:'मौजूदा सार्वजनिक स्तरों की जाँच हो रही है।',off:'ग्लोबल होस्ट इंस्टेंट सैलरी बंद है। नीचे दरें हों तो वे सिर्फ़ प्रकाशित कॉन्फ़िगरेशन हैं, देय, कमाई हुई या चुकाई गई राशि नहीं।',open:'ये प्रकाशित दरें हैं, भुगतान का रिकॉर्ड या गारंटी नहीं। पात्रता और भुगतान की पुष्टि अब भी ज़रूरी है।',tier:'स्तर',target:'टारगेट कॉइन',amount:',effective:'दर तालिका लागू',checked:'आख़िरी जाँच',region:'वैश्विक'},
 ar:{title:'شرائح الأجر الفوري للمضيفين عالميًا',missing:'تعذّر التحقق من الشرائح العامة الحالية. لا تُعرض أي مبالغ.',loading:'جارٍ التحقق من الشرائح العامة الحالية.',off:'برنامج الأجر الفوري للمضيفين عالميًا متوقف. أي مبالغ أدناه هي إعدادات منشورة فقط، وليست مبالغ مستحقة أو مكتسبة أو مدفوعة.',open:'هذه هي الإعدادات المنشورة وليست سجلًا للدفع أو ضمانًا له. تظل الأهلية والتحقق من الدفع شرطين.',tier:'الشريحة',target:'هدف العملات',amount:'USD',effective:'سريان جدول الأسعار',checked:'آخر تحقق',region:'عالمي'}
};
const locale=s=>s==='hi'||s==='ar'?s:'en';
export function renderHostInstantPublic(root,snapshot,{state='settled',language='en',now=Date.now()}={}){
 const doc=root.ownerDocument, lang=locale(language), copy=content[lang], safe=snapshot&&snapshot.validUntil>now?snapshot:null;
 const node=(tag,text)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
 const wrap=node('section');wrap.className='host-instant-salary';wrap.lang=lang;wrap.dir=lang==='ar'?'rtl':'ltr';
 const headline=node('h4',copy.title);headline.id='host-instant-public-title';wrap.setAttribute('aria-labelledby',headline.id);wrap.appendChild(headline);
 const msg=node('p',state==='loading'?copy.loading:!safe?copy.missing:!safe.enabled?copy.off:copy.open);msg.id='host-instant-public-note';msg.setAttribute('role','status');wrap.appendChild(msg);
 if(!safe?.tiers.length||state!=='settled'){root.replaceChildren(wrap);return;}
 const date=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'Asia/Riyadh'});
 const dateLine=node('p',copy.region+' · '+copy.effective+': '+date.format(safe.effectiveAt)+' · '+copy.checked+': '+date.format(safe.publishedAt));
 dateLine.className='host-instant-public-dates';wrap.appendChild(dateLine);
 const table=node('table');table.setAttribute('aria-describedby',msg.id);table.setAttribute('aria-labelledby',headline.id);
 const head=node('thead'),header=node('tr');for(const title of [copy.tier,copy.target,copy.amount]){const th=node('th',title);th.scope='col';header.appendChild(th);}head.appendChild(header);table.appendChild(head);
 const body=node('tbody'), integer=new Intl.NumberFormat(lang,{maximumFractionDigits:0}), usd=new Intl.NumberFormat(lang,{style:'currency',currency:'USD',currencyDisplay:'code',minimumFractionDigits:2,maximumFractionDigits:2});
 for(const [i,row] of safe.tiers.entries()){
  const tr=node('tr'),th=node('th',integer.format(i+1));th.scope='row';tr.appendChild(th);
  tr.appendChild(node('td',integer.format(row.minimumCoins)));tr.appendChild(node('td',usd.format(row.hostUsdMinor/100)));body.appendChild(tr);
 }
 table.appendChild(body);wrap.appendChild(table);root.replaceChildren(wrap);
}
export function mountHostInstantPublic(doc,win){
 const root=doc.getElementById('host-instant-public');if(!root)return;
 let snapshot=null,state='settled',timer=null,attempted=false;
 const render=()=>renderHostInstantPublic(root,snapshot,{state,language:doc.documentElement.lang});
 const visit=()=>{
  if(win.location.hash!=='#policy-host')return;
  render();if(attempted)return;attempted=true;state='loading';render();
  readHostInstantPublicSnapshot(win).then(value=>{
   snapshot=value;state='settled';render();
   if(snapshot)timer=win.setTimeout(()=>{
    snapshot=null;render();
   },Math.max(0,snapshot.validUntil-Date.now()));
  });
 };
 const observer=typeof win.MutationObserver==='function'?new win.MutationObserver(render):null;
 observer?.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 win.addEventListener('hashchange',visit);doc.addEventListener('visibilitychange',render);
 render();visit();
 return ()=>{if(timer!==null)win.clearTimeout(timer);observer?.disconnect();win.removeEventListener('hashchange',visit);doc.removeEventListener('visibilitychange',render);};
}
if(typeof document!=='undefined')mountHostInstantPublic(document,window);
,effective:'दर तालिका लागू',checked:'आख़िरी जाँच',region:'वैश्विक'},
 ar:{title:'شرائح الأجر الفوري للمضيفين عالميًا',missing:'تعذّر التحقق من الشرائح العامة الحالية. لا تُعرض أي مبالغ.',loading:'جارٍ التحقق من الشرائح العامة الحالية.',off:'برنامج الأجر الفوري للمضيفين عالميًا متوقف. أي مبالغ أدناه هي إعدادات منشورة فقط، وليست مبالغ مستحقة أو مكتسبة أو مدفوعة.',open:'هذه هي الإعدادات المنشورة وليست سجلًا للدفع أو ضمانًا له. تظل الأهلية والتحقق من الدفع شرطين.',tier:'الشريحة',target:'هدف العملات',amount:',effective:'سريان جدول الأسعار',checked:'آخر تحقق',region:'عالمي'}
};
const locale=s=>s==='hi'||s==='ar'?s:'en';
export function renderHostInstantPublic(root,snapshot,{state='settled',language='en',now=Date.now()}={}){
 const doc=root.ownerDocument, lang=locale(language), copy=content[lang], safe=snapshot&&snapshot.validUntil>now?snapshot:null;
 const node=(tag,text)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
 const wrap=node('section');wrap.className='host-instant-salary';wrap.lang=lang;wrap.dir=lang==='ar'?'rtl':'ltr';
 const headline=node('h4',copy.title);headline.id='host-instant-public-title';wrap.setAttribute('aria-labelledby',headline.id);wrap.appendChild(headline);
 const msg=node('p',state==='loading'?copy.loading:!safe?copy.missing:!safe.enabled?copy.off:copy.open);msg.id='host-instant-public-note';msg.setAttribute('role','status');wrap.appendChild(msg);
 if(!safe?.tiers.length||state!=='settled'){root.replaceChildren(wrap);return;}
 const date=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'Asia/Riyadh'});
 const dateLine=node('p',copy.region+' · '+copy.effective+': '+date.format(safe.effectiveAt)+' · '+copy.checked+': '+date.format(safe.publishedAt));
 dateLine.className='host-instant-public-dates';wrap.appendChild(dateLine);
 const table=node('table');table.setAttribute('aria-describedby',msg.id);table.setAttribute('aria-labelledby',headline.id);
 const head=node('thead'),header=node('tr');for(const title of [copy.tier,copy.target,copy.amount]){const th=node('th',title);th.scope='col';header.appendChild(th);}head.appendChild(header);table.appendChild(head);
 const body=node('tbody'), integer=new Intl.NumberFormat(lang,{maximumFractionDigits:0}), usd=new Intl.NumberFormat(lang,{style:'currency',currency:'USD',currencyDisplay:'code',minimumFractionDigits:2,maximumFractionDigits:2});
 for(const [i,row] of safe.tiers.entries()){
  const tr=node('tr'),th=node('th',integer.format(i+1));th.scope='row';tr.appendChild(th);
  tr.appendChild(node('td',integer.format(row.minimumCoins)));tr.appendChild(node('td',usd.format(row.hostUsdMinor/100)));body.appendChild(tr);
 }
 table.appendChild(body);wrap.appendChild(table);root.replaceChildren(wrap);
}
export function mountHostInstantPublic(doc,win){
 const root=doc.getElementById('host-instant-public');if(!root)return;
 let snapshot=null,state='settled',timer=null,attempted=false;
 const render=()=>renderHostInstantPublic(root,snapshot,{state,language:doc.documentElement.lang});
 const visit=()=>{
  if(win.location.hash!=='#policy-host')return;
  render();if(attempted)return;attempted=true;state='loading';render();
  readHostInstantPublicSnapshot(win).then(value=>{
   snapshot=value;state='settled';render();
   if(snapshot)timer=win.setTimeout(()=>{
    snapshot=null;render();
   },Math.max(0,snapshot.validUntil-Date.now()));
  });
 };
 const observer=typeof win.MutationObserver==='function'?new win.MutationObserver(render):null;
 observer?.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 win.addEventListener('hashchange',visit);doc.addEventListener('visibilitychange',render);
 render();visit();
 return ()=>{if(timer!==null)win.clearTimeout(timer);observer?.disconnect();win.removeEventListener('hashchange',visit);doc.removeEventListener('visibilitychange',render);};
}
if(typeof document!=='undefined')mountHostInstantPublic(document,window);
,effective:'سريان جدول الأسعار',checked:'آخر تحقق',region:'عالمي'}
};
const locale=s=>s==='hi'||s==='ar'?s:'en';
export function renderHostInstantPublic(root,snapshot,{state='settled',language='en',now=Date.now()}={}){
 const doc=root.ownerDocument, lang=locale(language), copy=content[lang], safe=snapshot&&snapshot.validUntil>now?snapshot:null;
 const node=(tag,text)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
 const wrap=node('section');wrap.className='host-instant-salary';wrap.lang=lang;wrap.dir=lang==='ar'?'rtl':'ltr';
 const headline=node('h4',copy.title);headline.id='host-instant-public-title';wrap.setAttribute('aria-labelledby',headline.id);wrap.appendChild(headline);
 const msg=node('p',state==='loading'?copy.loading:!safe?copy.missing:!safe.enabled?copy.off:copy.open);msg.id='host-instant-public-note';msg.setAttribute('role','status');wrap.appendChild(msg);
 if(!safe?.tiers.length||state!=='settled'){root.replaceChildren(wrap);return;}
 const date=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'Asia/Riyadh'});
 const dateLine=node('p',copy.region+' · '+copy.effective+': '+date.format(safe.effectiveAt)+' · '+copy.checked+': '+date.format(safe.publishedAt));
 dateLine.className='host-instant-public-dates';wrap.appendChild(dateLine);
 const table=node('table');table.setAttribute('aria-describedby',msg.id);table.setAttribute('aria-labelledby',headline.id);
 const head=node('thead'),header=node('tr');for(const title of [copy.tier,copy.target,copy.amount]){const th=node('th',title);th.scope='col';header.appendChild(th);}head.appendChild(header);table.appendChild(head);
 const body=node('tbody'), integer=new Intl.NumberFormat(lang,{maximumFractionDigits:0}), usd=new Intl.NumberFormat(lang,{style:'currency',currency:'USD',currencyDisplay:'code',minimumFractionDigits:2,maximumFractionDigits:2});
 for(const [i,row] of safe.tiers.entries()){
  const tr=node('tr'),th=node('th',integer.format(i+1));th.scope='row';tr.appendChild(th);
  tr.appendChild(node('td',integer.format(row.minimumCoins)));tr.appendChild(node('td',usd.format(row.hostUsdMinor/100)));body.appendChild(tr);
 }
 table.appendChild(body);wrap.appendChild(table);root.replaceChildren(wrap);
}
export function mountHostInstantPublic(doc,win){
 const root=doc.getElementById('host-instant-public');if(!root)return;
 let snapshot=null,state='settled',timer=null,attempted=false;
 const render=()=>renderHostInstantPublic(root,snapshot,{state,language:doc.documentElement.lang});
 const visit=()=>{
  if(win.location.hash!=='#policy-host')return;
  render();if(attempted)return;attempted=true;state='loading';render();
  readHostInstantPublicSnapshot(win).then(value=>{
   snapshot=value;state='settled';render();
   if(snapshot)timer=win.setTimeout(()=>{
    snapshot=null;render();
   },Math.max(0,snapshot.validUntil-Date.now()));
  });
 };
 const observer=typeof win.MutationObserver==='function'?new win.MutationObserver(render):null;
 observer?.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 win.addEventListener('hashchange',visit);doc.addEventListener('visibilitychange',render);
 render();visit();
 return ()=>{if(timer!==null)win.clearTimeout(timer);observer?.disconnect();win.removeEventListener('hashchange',visit);doc.removeEventListener('visibilitychange',render);};
}
if(typeof document!=='undefined')mountHostInstantPublic(document,window);
