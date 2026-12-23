const PUBLIC_ORIGIN='https://officialavora.github.io';
const PATH='/funny-room-owner-panel/download/';
export const CASHBACK_URL='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_sender_cashback_public_policy_v1';
const PUBLIC_KEY='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ';
const validKeys=['schema','environment','currency','mode','enabled','rate','threshold','cadence','days','timezone','weeklyReset','scope','effectiveAt','revision','checkedAt'];
const MAX_AGE=60000;
const money=v=>new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(BigInt(v));
export function validateSenderPolicy(v,now=Date.now()){
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==validKeys.length||validKeys.some(k=>!Object.hasOwn(v,k)))return null;
 const date=Date.parse(v.checkedAt),effective=Date.parse(v.effectiveAt);
 if(v.schema!=='funnyroom.sender-cashback.public.v1'||v.environment!=='production'||v.currency!=='coins'||!['legacy','scheduled','off'].includes(v.mode)||typeof v.enabled!=='boolean'||typeof v.rate!=='number'||!Number.isFinite(v.rate)||v.rate<0||v.rate>20||Math.abs(v.rate*100-Math.round(v.rate*100))>1e-7||typeof v.threshold!=='string'||!/^(0|[1-9]\d{0,15})$/.test(v.threshold)||BigInt(v.threshold)>9000000000000000n||!['instant','weekly','15_day','monthly','custom'].includes(v.cadence)||!Number.isSafeInteger(v.days)||v.days<1||v.days>365||v.timezone!=='Asia/Riyadh'||v.weeklyReset!=='Monday 00:00'||v.scope!=='eligible_normal_sending_only'||typeof v.revision!=='string'||!/^\d{1,19}$/.test(v.revision)||!Number.isFinite(date)||!Number.isFinite(effective)||date>now+3000||now-date>MAX_AGE||effective>date||v.mode==='off'&&v.enabled||v.mode==='scheduled'&&!v.enabled)return null;
 return Object.freeze({...v});
}
const lang=s=>s==='hi'||s==='ar'?s:'en';
const words={
en:{title:'Sender Cashback',checking:'Checking the current Sender Cashback policy.',missing:'Current Sender Cashback policy could not be verified. Reopen this page to check.',disabled:'Sender Cashback is currently off.',coin:'Coins',period:{instant:'each eligible gift',weekly:'each Saudi week (Monday 00:00 reset)', '15_day':'each configured 15-day period',monthly:'each Saudi calendar month',custom:'each configured period'}},
hi:{title:'सेंडर कैशबैक',checking:'मौजूदा Sender Cashback नियम जाँचा जा रहा है।',missing:'मौजूदा Sender Cashback नियम सत्यापित नहीं हुआ। पेज दोबारा खोलकर देखें।',disabled:'Sender Cashback अभी बंद है।',coin:'कॉइन',period:{instant:'हर पात्र गिफ्ट',weekly:'हर सऊदी सप्ताह (सोमवार 00:00 पर रीसेट)', '15_day':'हर निर्धारित 15 दिन',monthly:'हर सऊदी कैलेंडर महीने',custom:'हर निर्धारित अवधि'}},
ar:{title:'استرداد المرسل',checking:'جارٍ التحقق من سياسة استرداد المرسل الحالية.',missing:'تعذّر التحقق من السياسة الحالية. أعد فتح الصفحة للتحقق.',disabled:'استرداد المرسل متوقف حاليًا.',coin:'عملات',period:{instant:'كل هدية مؤهلة',weekly:'كل أسبوع سعودي (إعادة الضبط الاثنين 00:00)', '15_day':'كل فترة محددة من 15 يومًا',monthly:'كل شهر تقويمي سعودي',custom:'كل فترة محددة'}}
};
export function senderPolicyText(v,language='en',now=Date.now()){
 const l=lang(language),w=words[l],safe=validateSenderPolicy(v,now);
 if(!safe)return {title:w.title,body:w.missing};
 if(!safe.enabled||safe.rate===0)return {title:w.title,body:w.disabled};
 const pct=String(safe.rate)+'%',threshold=money(safe.threshold),period=safe.cadence==='custom'?w.period.custom+' ('+safe.days+(l==='hi'?' दिन)':l==='ar'?' أيام)':' days)'):w.period[safe.cadence];
 const title=l==='en'?'Sender '+pct+' Cashback':l==='hi'?'सेंडर '+pct+' कैशबैक':pct+' استرداد المرسل';
 if(safe.mode==='scheduled'&&safe.threshold!=='0'){
  return {title,body:l==='en'?'Earn '+pct+' back in Coins on eligible normal gift sending above '+threshold+' Coins in '+period+'. Only the portion above the threshold earns cashback, credited when the eligible gift is sent. Counting begins when the current rule takes effect.':l==='hi'?period+' में '+threshold+' कॉइन से ऊपर पात्र सामान्य गिफ्ट Sending पर '+pct+' कॉइन वापस मिलते हैं। केवल सीमा से ऊपर की रकम पर पात्र गिफ्ट भेजते ही कैशबैक मिलता है। गिनती मौजूदा नियम लागू होने से शुरू होती है।':'استردّ '+pct+' على شكل عملات من إرسال الهدايا العادية المؤهلة فوق '+threshold+' عملة في '+period+'. يُحسب الاسترداد على الجزء الذي يتجاوز الحد فقط، ويُضاف عند إرسال الهدية المؤهلة. يبدأ الاحتساب عند بدء سريان القاعدة الحالية.'};
 }
 if(safe.mode==='legacy'&&safe.threshold!=='0')return {title,body:l==='en'?'Earn '+pct+' back in Coins for eligible normal gifts meeting the '+threshold+' Coin minimum.':l==='hi'?'कम से कम '+threshold+' कॉइन के पात्र सामान्य गिफ्ट भेजने पर '+pct+' कॉइन वापस मिलते हैं।':'استردّ '+pct+' عند إرسال الهدايا العادية المؤهلة التي تبلغ '+threshold+' عملة على الأقل.'};
 return {title,body:l==='en'?'Earn '+pct+' back in Coins for eligible normal gifts you send.':l==='hi'?'पात्र सामान्य गिफ्ट भेजने पर '+pct+' कॉइन वापस मिलते हैं।':'استردّ '+pct+' على شكل عملات عند إرسال الهدايا العادية المؤهلة.'};
}
export async function readSenderPolicy(doc,win,fetcher=win.fetch?.bind(win),now=Date.now){
 if(typeof fetcher!=='function')return null;
 try{const current=new URL(win.location.href);const page=current.protocol==='about:'?new URL(doc.baseURI):current;if(page.origin!==PUBLIC_ORIGIN||![PATH,PATH+'index.html'].includes(page.pathname)||page.username||page.password)return null;
 const opts={method:'GET',mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',headers:{Accept:'application/json',apikey:PUBLIC_KEY}};if(typeof win.AbortSignal?.timeout==='function')opts.signal=win.AbortSignal.timeout(8000);
 const response=await fetcher(CASHBACK_URL,opts);if(!response?.ok||response.redirected||(response.url&&response.url!==CASHBACK_URL)||!/^application\/json(?:\s*;|$)/i.test(response.headers?.get('content-type')??''))return null;
 const raw=await response.text();if(typeof raw!=='string'||raw.length>8192)return null;return validateSenderPolicy(JSON.parse(raw),now());
 }catch{return null;}
}
export function mountSenderPolicy(doc,win,{read=readSenderPolicy,now=Date.now}={}){
 const detail=doc.getElementById('policy-reward-cashback'),title=doc.getElementById('policy-reward-cashback-title'),body=doc.getElementById('sender-cashback-current');if(!detail||!title||!body)return;
 let snapshot=null,serial=0,timer=null,expiry=null,loading=false;
 const visible=()=>doc.visibilityState!=='hidden'&&!!detail.getClientRects().length;
 const render=()=>{const l=lang(doc.documentElement.lang),r=senderPolicyText(snapshot,l,now());title.textContent=r.title;body.textContent=loading&&!snapshot?words[l].checking:r.body;};
 const stop=()=>{if(timer!==null)win.clearTimeout(timer);if(expiry!==null)win.clearTimeout(expiry);timer=expiry=null;};
 async function refresh(){if(!visible())return;stop();const id=++serial;loading=true;render();const r=await read(doc,win,undefined,now);if(id!==serial||!visible())return;snapshot=validateSenderPolicy(r,now());loading=false;render();if(snapshot)expiry=win.setTimeout(render,Math.max(0,Date.parse(snapshot.checkedAt)+MAX_AGE-now()+10));timer=win.setTimeout(refresh,30000);}
 function route(){if(visible())void refresh();else{serial++;stop();snapshot=null;loading=false;}}
 doc.getElementById('policy-language')?.addEventListener('change',render);win.addEventListener('hashchange',route);doc.addEventListener('visibilitychange',route);win.addEventListener('pagehide',()=>{serial++;stop();});route();
}
if(typeof document!=='undefined')mountSenderPolicy(document,window);
