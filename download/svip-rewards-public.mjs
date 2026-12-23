const ORIGIN='https://officialavora.github.io',PATH='/funny-room-owner-panel/download/';
export const SVIP_CATALOG_URL='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_svip_reward_catalog_public_v1';
export const SVIP_WAVE_URL='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/load_svip_mic_wave_public_catalog_v1';
const KEY='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ';
const approved=/^https:\/\/(?:zspcgyhchaqpiyujyxqp\.supabase\.co\/storage\/v1\/object\/public\/owner-catalog\/[0-9a-f-]+\/props\/[0-9a-f-]+\.(?:gif|png|webp|jpg|mp4)|raw\.githubusercontent\.com\/officialavora\/funny-room-owner-panel\/[0-9a-f]{40}\/media\/[A-Za-z0-9/_-]+\.(?:gif|png|webp|jpg|mp4))$/;
const kinds=['badge','frame','entry','mic_wave'];
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const coins=s=>typeof s==='string'&&/^(0|[1-9]\d{0,15})$/.test(s)&&BigInt(s)<=9007199254740991n;
const lang=s=>s==='hi'||s==='ar'?s:'en';
const copy={
en:{loading:'Checking the current SVIP catalogue.',missing:'Current SVIP catalogue could not be verified. Reopen this policy to check.',summary:'SVIP is separate from VIP recharge progression. Only active, tier-specific benefits shown here are available. See the SVIP centre before purchase.',tier:'SVIP',days:'days',badge:'Identity badge',frame:'Profile frame',entry:'Entrance effect',mic_wave:'Mic speaking wave',view:'View',hide:'Close preview',unavailable:'Preview unavailable',notConfigured:'Not configured for this tier',dailyOff:'Daily Coin reward: OFF',dailyOn:'Configured daily Coin reward:',purchaseOff:'Purchase Coin reward: None',purchaseOn:'Configured purchase Coin reward:',coin:'Coins',note:'Only confirmed public previews are shown. A preview does not grant the reward. Tier-specific mic waves appear only when a matching canonical entitlement is active.'},
hi:{loading:'मौजूदा SVIP कैटलॉग जाँचा जा रहा है।',missing:'मौजूदा SVIP कैटलॉग सत्यापित नहीं हुआ। पॉलिसी दोबारा खोलें।',summary:'SVIP, VIP रिचार्ज प्रोग्रेशन से अलग है। सिर्फ़ यहाँ दिखे सक्रिय, स्तर-विशेष लाभ उपलब्ध हैं। खरीद से पहले SVIP Centre देखें।',tier:'SVIP',days:'दिन',badge:'पहचान बैज',frame:'प्रोफ़ाइल फ़्रेम',entry:'एंट्री इफ़ेक्ट',mic_wave:'माइक की बोलने वाली तरंग',view:'देखें',hide:'प्रीव्यू बंद करें',unavailable:'प्रीव्यू उपलब्ध नहीं',notConfigured:'इस स्तर में सेट नहीं',dailyOff:'डेली कॉइन रिवॉर्ड: बंद',dailyOn:'सेट किया गया डेली कॉइन रिवॉर्ड:',purchaseOff:'खरीद कॉइन रिवॉर्ड: नहीं',purchaseOn:'सेट किया गया खरीद कॉइन रिवॉर्ड:',coin:'कॉइन',note:'सिर्फ़ सत्यापित सार्वजनिक प्रीव्यू दिखाए जाते हैं। प्रीव्यू से रिवॉर्ड नहीं मिलता। स्तर-विशेष माइक वेव तभी दिखेगी जब संबंधित वास्तविक लाभ सक्रिय हो।'},
ar:{loading:'جارٍ التحقق من كتالوج SVIP الحالي.',missing:'تعذّر التحقق من كتالوج SVIP الحالي. أعد فتح السياسة.',summary:'SVIP منفصل عن تقدّم VIP عبر الشحن. تتوفر فقط المزايا النشطة الخاصة بكل مستوى والمعروضة هنا. راجع مركز SVIP قبل الشراء.',tier:'SVIP',days:'يومًا',badge:'شارة الهوية',frame:'إطار الملف الشخصي',entry:'تأثير الدخول',mic_wave:'موجة الميكروفون أثناء التحدث',view:'عرض',hide:'إغلاق المعاينة',unavailable:'المعاينة غير متوفرة',notConfigured:'غير مفعّل لهذا المستوى',dailyOff:'مكافأة العملات اليومية: متوقفة',dailyOn:'مكافأة العملات اليومية المحددة:',purchaseOff:'مكافأة شراء العملات: لا توجد',purchaseOn:'مكافأة شراء العملات المحددة:',coin:'عملات',note:'تُعرض فقط المعاينات العامة المتحقق منها. المعاينة لا تمنح المكافأة. تظهر موجة الميكروفون الخاصة بالمستوى فقط عند وجود ميزة نشطة مرتبطة بها.'}
};
export function approvedPreview(url,kind){
 if(typeof url!=='string'||url.length>500||!approved.test(url))return null;
 const isVideo=url.endsWith('.mp4');
 if(kind==='entry')return isVideo?url:null;
 if(kind==='mic_wave')return url;
 return isVideo?null:url;
}
export function validateSvipCatalog(v,now=Date.now()){
 if(!exact(v,['schema','environment','checkedAt','tiers'])||v.schema!=='funnyroom.svip-rewards.public.v1'||v.environment!=='production'||!Number.isFinite(Date.parse(v.checkedAt))||Date.parse(v.checkedAt)>now+3000||now-Date.parse(v.checkedAt)>60000||!Array.isArray(v.tiers)||v.tiers.length>50)return null;
 let previous=0;const rows=[];
 for(const t of v.tiers){if(!exact(t,['tier','title','days','dailyEnabled','dailyCoins','purchaseCoins','assets'])||!Number.isSafeInteger(t.tier)||t.tier<=previous||t.tier>1000||typeof t.title!=='string'||t.title.length>100||!Number.isSafeInteger(t.days)||t.days<1||t.days>3650||typeof t.dailyEnabled!=='boolean'||!coins(t.dailyCoins)||!coins(t.purchaseCoins)||!Array.isArray(t.assets)||t.assets.length>30)return null;previous=t.tier;
 const seen=new Set(),assets=[];for(const a of t.assets){if(!exact(a,['kind','code','title','previewUrl'])||!kinds.includes(a.kind)||typeof a.code!=='string'||!/^[A-Za-z0-9_-]{1,120}$/.test(a.code)||seen.has(a.code)||typeof a.title!=='string'||a.title.length>120||!(a.previewUrl===null||typeof a.previewUrl==='string'))return null;seen.add(a.code);assets.push(Object.freeze({...a,previewUrl:approvedPreview(a.previewUrl,a.kind)}));}
 rows.push(Object.freeze({...t,assets:Object.freeze(assets)}));
 }
 return Object.freeze({...v,tiers:Object.freeze(rows)});
}
export async function readSvipCatalog(doc,win,fetcher=win.fetch?.bind(win),now=Date.now){
 if(typeof fetcher!=='function')return null;
 try{const current=new URL(win.location.href),page=current.protocol==='about:'?new URL(doc.baseURI):current;if(page.origin!==ORIGIN||![PATH,PATH+'index.html'].includes(page.pathname)||page.username||page.password)return null;
 const options={method:'GET',mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',headers:{Accept:'application/json',apikey:KEY}};if(typeof win.AbortSignal?.timeout==='function')options.signal=win.AbortSignal.timeout(8000);
 const r=await fetcher(SVIP_CATALOG_URL,options);if(!r?.ok||r.redirected||(r.url&&r.url!==SVIP_CATALOG_URL)||!/^application\/json(?:\s*;|$)/i.test(r.headers?.get('content-type')??''))return null;
 const body=await r.text();if(typeof body!=='string'||body.length>100000)return null;const catalog=validateSvipCatalog(JSON.parse(body),now());if(!catalog)return null;
 try{const w=await fetcher(SVIP_WAVE_URL,options);if(!w?.ok||w.redirected||(w.url&&w.url!==SVIP_WAVE_URL)||!/^application\/json(?:\s*;|$)/i.test(w.headers?.get('content-type')??''))return catalog;const text=await w.text();if(typeof text!=='string'||text.length>16000)return catalog;const waves=JSON.parse(text);if(!Array.isArray(waves)||waves.length>10)return catalog;
 const byTier=new Map();for(const x of waves){if(!exact(x,['tier','kind','code','title','asset_url'])||!Number.isSafeInteger(x.tier)||x.tier<1||x.tier>10||x.kind!=='mic_wave'||x.code!=='svip_mic_wave_'+x.tier||typeof x.title!=='string'||x.title.length>120||!approvedPreview(x.asset_url,'mic_wave')||byTier.has(x.tier))return catalog;byTier.set(x.tier,{kind:'mic_wave',code:x.code,title:x.title,previewUrl:x.asset_url});}
 return validateSvipCatalog({...catalog,tiers:catalog.tiers.map(t=>({...t,assets:[...t.assets.filter(a=>a.kind!=='mic_wave'),...(byTier.has(t.tier)?[byTier.get(t.tier)]:[])]}))},now())||catalog;
 }catch{return catalog;}
 }catch{return null;}
}
export function renderSvipCatalog(doc,snapshot,{loading=false,now=Date.now()}={}){
 const host=doc.getElementById('svip-catalogue-list'),status=doc.getElementById('svip-catalogue-status'),summary=doc.getElementById('svip-catalogue-summary');if(!host||!status||!summary)return;
 const l=lang(doc.documentElement.lang),w=copy[l],safe=validateSvipCatalog(snapshot,now);
 summary.textContent=w.summary;
 host.replaceChildren();if(!safe){status.textContent=loading?w.loading:w.missing;return;}status.textContent='';
 const el=(tag,s='',className='')=>{const n=doc.createElement(tag);if(s)n.textContent=s;if(className)n.className=className;return n;};
 for(const tier of safe.tiers){
  const card=el('article','','svip-tier-card'),heading=el('h5',w.tier+' '+tier.tier+' · '+tier.days+' '+w.days);
  card.append(heading);
  for(const kind of kinds){
   const rows=tier.assets.filter(x=>x.kind===kind);
   if(!rows.length){const row=el('div','','svip-asset-row');row.append(el('strong',w[kind]),el('span',w.notConfigured,'svip-unavailable'));card.append(row);continue;}
   for(const a of rows){const row=el('div','','svip-asset-row'),label=el('div','','svip-asset-label'),button=el('button',w.view,'svip-view'),preview=el('div','','svip-media-preview');
    label.append(el('strong',w[kind]),el('small',a.title,'svip-asset-name'));button.type='button';button.setAttribute('aria-expanded','false');preview.hidden=true;
    if(!a.previewUrl){button.textContent=w.unavailable;button.disabled=true;}else button.onclick=()=>{
     if(!preview.hidden){preview.replaceChildren();preview.hidden=true;button.textContent=w.view;button.setAttribute('aria-expanded','false');return;}
     const video=a.previewUrl.endsWith('.mp4'),media=el(video?'video':'img');media.referrerPolicy='no-referrer';media.src=a.previewUrl;
     if(video){media.controls=true;media.playsInline=true;media.preload='metadata';media.setAttribute('aria-label',a.title);}else{media.alt=a.title;media.loading='lazy';}
     media.onerror=()=>{preview.replaceChildren(el('p',w.unavailable));};preview.replaceChildren(media);preview.hidden=false;button.textContent=w.hide;button.setAttribute('aria-expanded','true');
    };
    row.append(label,button);card.append(row,preview);
   }
  }
  card.append(el('p',tier.dailyEnabled?w.dailyOn+' '+tier.dailyCoins+' '+w.coin:w.dailyOff,'svip-tier-note'),el('p',tier.purchaseCoins==='0'?w.purchaseOff:w.purchaseOn+' '+tier.purchaseCoins+' '+w.coin,'svip-tier-note'));
  host.append(card);
 }
 host.append(el('p',w.note,'svip-tier-note'));
}
export function mountSvipCatalog(doc,win,{read=readSvipCatalog,now=Date.now}={}){
 const detail=doc.getElementById('policy-reward-svip');if(!detail)return;let snapshot=null,serial=0,timer=null,expiry=null,loading=false,renderLanguage=lang(doc.documentElement.lang);
 const visible=()=>doc.visibilityState!=='hidden'&&!!detail.getClientRects().length;
 const render=()=>renderSvipCatalog(doc,snapshot,{loading,now:now()});
 function clear(){if(timer!==null)win.clearTimeout(timer);if(expiry!==null)win.clearTimeout(expiry);timer=expiry=null;}
 async function refresh(){if(!visible())return;clear();const id=++serial;loading=true;if(!snapshot)render();const r=await read(doc,win,undefined,now);if(id!==serial||!visible())return;const next=validateSvipCatalog(r,now());const old=snapshot;loading=false;snapshot=next;
  if(!old||!next||JSON.stringify(old.tiers)!==JSON.stringify(next.tiers)||renderLanguage!==lang(doc.documentElement.lang))render();renderLanguage=lang(doc.documentElement.lang);
  if(snapshot)expiry=win.setTimeout(()=>{snapshot=null;render();},Math.max(0,Date.parse(snapshot.checkedAt)+60010-now()));timer=win.setTimeout(refresh,30000);
 }
 function route(){if(visible())void refresh();else{serial++;clear();snapshot=null;loading=false;render();}}
 doc.getElementById('policy-language')?.addEventListener('change',()=>{renderLanguage=lang(doc.documentElement.lang);render();});win.addEventListener('hashchange',route);doc.addEventListener('visibilitychange',route);win.addEventListener('pagehide',()=>{serial++;clear();});route();
}
if(typeof document!=='undefined')mountSvipCatalog(document,window);
