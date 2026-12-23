const urTexts={"title":"بھیجنے والے کا {pct} کیش بیک","marginal":"ہفتہ وار اہل عام گفٹ Sending: پہلے {threshold} کوائن پر کیش بیک نہیں۔ ہر درجے کی شرح صرف اسی درجے کے حصے پر ملتی ہے۔ پالیسی فعال ہونے کے بعد بھیجے گئے اہل عام گفٹس ہی گنے جاتے ہیں؛ گفٹ بھیجتے ہی کوائن واپس ملتے ہیں۔ ہر نئی ہفتہ وار مدت میں ری سیٹ ہوتا ہے۔ {last} کوائن سے اوپر زیادہ سے زیادہ شرح {max}% ہے؛ گزشتہ Sending دوبارہ نہیں گنی جاتی۔","scheduled":"{period} میں {threshold} کوائن سے زیادہ اہل عام گفٹ Sending پر {pct} کوائن کیش بیک ملتا ہے۔ صرف حد سے اوپر کے حصے پر کیش بیک ملتا ہے، اہل گفٹ بھیجتے ہی کوائن شامل ہوتے ہیں۔ گنتی موجودہ پالیسی کے نافذ ہونے سے شروع ہوتی ہے۔","legacy":"کم از کم {threshold} کوائن کے اہل عام گفٹس بھیجنے پر {pct} کوائن واپس ملتے ہیں۔","zero":"اہل عام گفٹس بھیجنے پر {pct} کوائن واپس ملتے ہیں۔","customDays":" دن)"};
const U=(key,params={})=>urTexts[key].replace(/\{([A-Za-z]+)\}/g,(_,k)=>String(params[k]??''));
const PUBLIC_ORIGIN='https://officialavora.github.io';
const PATH='/funny-room-owner-panel/download/';
export const CASHBACK_URL='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_sender_cashback_public_policy_v1';
const PUBLIC_KEY='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ';
const validKeys=['schema','environment','currency','mode','enabled','rate','threshold','cadence','days','timezone','weeklyReset','scope','effectiveAt','revision','checkedAt'];
const MAX_AGE=60000;
const money=v=>new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(BigInt(v));
const tierKeys=['tier_mode','tiers','max_rate','tier_runtime_revision'];
const hasKeys=(v,keys)=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const wholePct=v=>Number.isSafeInteger(v)&&v>=0&&v<=20;
export function validateMarginalReceipt(v){
 if(v?.tier_mode!=='marginal'||v.mode!=='scheduled'||v.enabled!==true||v.cadence!=='weekly'||v.days!==7||v.tier_runtime_revision!==v.revision||v.max_rate!==v.rate||!wholePct(v.max_rate)||!Array.isArray(v.tiers)||v.tiers.length<1||v.tiers.length>20)return null;
 const rows=v.tiers;
 for(let i=0;i<rows.length;i++){const r=rows[i];if(!r||typeof r!=='object'||Array.isArray(r)||!hasKeys(r,['threshold_coins','rate_percent'])||!Number.isSafeInteger(r.threshold_coins)||r.threshold_coins<0||r.threshold_coins>9000000000000000||!wholePct(r.rate_percent)||i>0&&(r.threshold_coins<=rows[i-1].threshold_coins||r.rate_percent!==rows[i-1].rate_percent+1))return null;}
 if(String(rows[0].threshold_coins)!==v.threshold||rows[rows.length-1].rate_percent!==v.max_rate)return null;
 return Object.freeze(rows.map(r=>Object.freeze({...r})));
}
export function validateSenderPolicy(v,now=Date.now()){
 if(!v||typeof v!=='object'||Array.isArray(v))return null;
 const oldShape=hasKeys(v,validKeys),expanded=hasKeys(v,[...validKeys,...tierKeys]);if(!oldShape&&!expanded)return null;
 const date=Date.parse(v.checkedAt),effective=Date.parse(v.effectiveAt);
 if(v.schema!=='funnyroom.sender-cashback.public.v1'||v.environment!=='production'||v.currency!=='coins'||!['legacy','scheduled','off'].includes(v.mode)||typeof v.enabled!=='boolean'||typeof v.rate!=='number'||!Number.isFinite(v.rate)||v.rate<0||v.rate>20||Math.abs(v.rate*100-Math.round(v.rate*100))>1e-7||typeof v.threshold!=='string'||!/^(0|[1-9]\d{0,15})$/.test(v.threshold)||BigInt(v.threshold)>9000000000000000n||!['instant','weekly','15_day','monthly','custom'].includes(v.cadence)||!Number.isSafeInteger(v.days)||v.days<1||v.days>365||v.timezone!=='Asia/Riyadh'||v.weeklyReset!=='Monday 00:00'||v.scope!=='eligible_normal_sending_only'||typeof v.revision!=='string'||!/^[1-9]\d{0,18}$/.test(v.revision)||BigInt(v.revision)>9223372036854775807n||!Number.isFinite(date)||!Number.isFinite(effective)||date>now+3000||now-date>MAX_AGE||effective>date||v.mode==='off'&&v.enabled||v.mode==='scheduled'&&!v.enabled)return null;
 if(oldShape){if(v.rate>10||v.mode==='scheduled'&&v.rate!==10)return null;return Object.freeze({...v,tier_mode:'single',tiers:Object.freeze([]),max_rate:v.rate,tier_runtime_revision:null});}
 if(v.tier_mode==='marginal'){const rows=validateMarginalReceipt(v);return rows?Object.freeze({...v,tiers:rows}):null;}
 if(v.tier_mode!=='single'||!Array.isArray(v.tiers)||v.tiers.length!==0||v.max_rate!==v.rate||v.tier_runtime_revision!==null||v.mode==='scheduled'&&v.rate>10)return null;
 return Object.freeze({...v,tiers:Object.freeze([])});
}
const lang=s=>s==='hi'||s==='ar'||s==='ur'?s:'en';
const words={
en:{title:'Sender Cashback',checking:'Checking the current Sender Cashback policy.',missing:'Current Sender Cashback policy could not be verified. Reopen this page to check.',disabled:'Sender Cashback is currently off.',coin:'Coins',period:{instant:'each eligible gift',weekly:'each Saudi week (7 days)', '15_day':'each configured 15-day period',monthly:'each Saudi calendar month',custom:'each configured period'}},
hi:{title:'सेंडर कैशबैक',checking:'मौजूदा Sender Cashback नियम जाँचा जा रहा है।',missing:'मौजूदा Sender Cashback नियम सत्यापित नहीं हुआ। पेज दोबारा खोलकर देखें।',disabled:'Sender Cashback अभी बंद है।',coin:'कॉइन',period:{instant:'हर पात्र गिफ्ट',weekly:'हर सऊदी सप्ताह (7 दिन)', '15_day':'हर निर्धारित 15 दिन',monthly:'हर सऊदी कैलेंडर महीने',custom:'हर निर्धारित अवधि'}},
ar:{title:'استرداد المرسل',checking:'جارٍ التحقق من سياسة استرداد المرسل الحالية.',missing:'تعذّر التحقق من السياسة الحالية. أعد فتح الصفحة للتحقق.',disabled:'استرداد المرسل متوقف حاليًا.',coin:'عملات',period:{instant:'كل هدية مؤهلة',weekly:'كل أسبوع سعودي (7 أيام)', '15_day':'كل فترة محددة من 15 يومًا',monthly:'كل شهر تقويمي سعودي',custom:'كل فترة محددة'}}
,ur:{"title":"بھیجنے والے کا کیش بیک","checking":"بھیجنے والے کی موجودہ کیش بیک پالیسی کی جانچ ہو رہی ہے۔","missing":"موجودہ کیش بیک پالیسی کی تصدیق نہیں ہو سکی۔ دوبارہ یہ صفحہ کھول کر دیکھیں۔","disabled":"بھیجنے والے کا کیش بیک اس وقت بند ہے۔","coin":"کوائن","period":{"instant":"ہر اہل گفٹ","weekly":"ہر سعودی ہفتے (7 دن)","15_day":"ہر مقررہ 15 دن کی مدت","monthly":"ہر سعودی کیلنڈر مہینے","custom":"ہر مقررہ مدت"}}};
const bandWords={
 en:{caption:'Weekly marginal cashback bands',portion:'Eligible sending portion (Coins)',rate:'Cashback rate',above:'Above ',range:'–'},
 hi:{caption:'साप्ताहिक कैशबैक के अलग-अलग स्तर',portion:'पात्र Sending का हिस्सा (कॉइन)',rate:'कैशबैक दर',above:'से ऊपर ',range:'–'},
 ar:{caption:'شرائح استرداد العملات الأسبوعية',portion:'جزء الإرسال المؤهل (عملات)',rate:'نسبة الاسترداد',above:'فوق ',range:'–'}
,ur:{"caption":"ہفتہ وار کیش بیک کے مختلف درجات","portion":"اہل Sending کا حصہ (کوائن)","rate":"کیش بیک کی شرح","above":"سے اوپر ","range":"–"}};
export function senderPolicyBands(v,language='en',now=Date.now()){
 const safe=validateSenderPolicy(v,now),l=lang(language),w=bandWords[l];
 if(!safe?.enabled||safe.tier_mode!=='marginal'||safe.max_rate===0)return null;
 return {caption:w.caption,portion:w.portion,rate:w.rate,rows:safe.tiers.map((r,i)=>({portion:i+1<safe.tiers.length?money(r.threshold_coins)+w.range+money(safe.tiers[i+1].threshold_coins):['hi','ur'].includes(l)?money(r.threshold_coins)+' '+w.above.trim():w.above+money(r.threshold_coins),rate:String(r.rate_percent)+'%'}))};
}
export function senderPolicyText(v,language='en',now=Date.now()){
 const l=lang(language),w=words[l],safe=validateSenderPolicy(v,now);
 if(!safe)return {title:w.title,body:w.missing};
 if(!safe.enabled||safe.rate===0)return {title:w.title,body:w.disabled};
 if(safe.tier_mode==='marginal'){
  const first=safe.tiers[0].rate_percent,max=safe.max_rate,pct=first===max?String(max)+'%':first+'%–'+max+'%',threshold=money(safe.threshold),last=money(safe.tiers[safe.tiers.length-1].threshold_coins);
  const title=l==='ur'?U('title',{pct}):l==='en'?'Sender '+pct+' Cashback':l==='hi'?'सेंडर '+pct+' कैशबैक':pct+' استرداد المرسل';
  return {title,body:l==='ur'?U('marginal',{threshold,last,max}):l==='en'?'Weekly eligible normal gift sending: no cashback on the first '+threshold+' Coins. Each band earns its own rate only on the portion within that band. Only eligible normal gifts sent after activation count; Coins are credited as they are sent. Resets each new weekly period. Above '+last+' Coins the rate is capped at '+max+'%; earlier sending is not recalculated.':l==='hi'?'साप्ताहिक पात्र सामान्य गिफ्ट Sending के पहले '+threshold+' कॉइन पर कैशबैक नहीं। प्रत्येक स्तर की दर सिर्फ उसी स्तर के हिस्से पर मिलती है। नियम लागू होने के बाद भेजे गए पात्र सामान्य गिफ्ट ही गिने जाते हैं; भेजते ही कॉइन वापस मिलते हैं। हर नई साप्ताहिक अवधि में रीसेट। '+last+' कॉइन से ऊपर '+max+'% अधिकतम है; पिछली Sending की दोबारा गणना नहीं होती।':'لا استرداد على أول '+threshold+' عملة من إرسال الهدايا العادية المؤهلة أسبوعيًا. تُطبق نسبة كل شريحة على الجزء الواقع ضمنها فقط. لا يُحتسب إلا إرسال الهدايا العادية المؤهلة بعد التفعيل، وتُضاف العملات عند إرسالها. تُعاد البداية كل فترة أسبوعية جديدة. فوق '+last+' عملة يبلغ الحد الأقصى '+max+'%؛ ولا يُعاد احتساب الإرسال السابق.'};
 }

 const pct=String(safe.rate)+'%',threshold=money(safe.threshold),period=safe.cadence==='custom'?w.period.custom+' ('+safe.days+(l==='hi'?' दिन)':l==='ar'?' أيام)':l==='ur'?urTexts.customDays:' days)'):w.period[safe.cadence];
 const title=l==='ur'?U('title',{pct}):l==='en'?'Sender '+pct+' Cashback':l==='hi'?'सेंडर '+pct+' कैशबैक':pct+' استرداد المرسل';
 if(safe.mode==='scheduled'&&safe.threshold!=='0'){
  return {title,body:l==='ur'?U('scheduled',{period,threshold,pct}):l==='en'?'Earn '+pct+' back in Coins on eligible normal gift sending above '+threshold+' Coins in '+period+'. Only the portion above the threshold earns cashback, credited when the eligible gift is sent. Counting begins when the current rule takes effect.':l==='hi'?period+' में '+threshold+' कॉइन से ऊपर पात्र सामान्य गिफ्ट Sending पर '+pct+' कॉइन वापस मिलते हैं। केवल सीमा से ऊपर की रकम पर पात्र गिफ्ट भेजते ही कैशबैक मिलता है। गिनती मौजूदा नियम लागू होने से शुरू होती है।':'استردّ '+pct+' على شكل عملات من إرسال الهدايا العادية المؤهلة فوق '+threshold+' عملة في '+period+'. يُحسب الاسترداد على الجزء الذي يتجاوز الحد فقط، ويُضاف عند إرسال الهدية المؤهلة. يبدأ الاحتساب عند بدء سريان القاعدة الحالية.'};
 }
 if(safe.mode==='legacy'&&safe.threshold!=='0')return {title,body:l==='ur'?U('legacy',{threshold,pct}):l==='en'?'Earn '+pct+' back in Coins for eligible normal gifts meeting the '+threshold+' Coin minimum.':l==='hi'?'कम से कम '+threshold+' कॉइन के पात्र सामान्य गिफ्ट भेजने पर '+pct+' कॉइन वापस मिलते हैं।':'استردّ '+pct+' عند إرسال الهدايا العادية المؤهلة التي تبلغ '+threshold+' عملة على الأقل.'};
 return {title,body:l==='ur'?U('zero',{pct}):l==='en'?'Earn '+pct+' back in Coins for eligible normal gifts you send.':l==='hi'?'पात्र सामान्य गिफ्ट भेजने पर '+pct+' कॉइन वापस मिलते हैं।':'استردّ '+pct+' على شكل عملات عند إرسال الهدايا العادية المؤهلة.'};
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
 const detail=doc.getElementById('policy-reward-cashback'),title=doc.getElementById('policy-reward-cashback-title'),body=doc.getElementById('sender-cashback-current'),table=doc.getElementById('sender-cashback-tiers'),caption=doc.getElementById('sender-cashback-tiers-caption'),portion=doc.getElementById('sender-cashback-tiers-portion'),rate=doc.getElementById('sender-cashback-tiers-rate'),rows=doc.getElementById('sender-cashback-tiers-rows');if(!detail||!title||!body)return;
 let snapshot=null,serial=0,timer=null,expiry=null,loading=false;
 const visible=()=>doc.visibilityState!=='hidden'&&!!detail.getClientRects().length;
 const render=()=>{const l=lang(doc.documentElement.lang),r=senderPolicyText(snapshot,l,now());title.textContent=r.title;body.textContent=loading&&!snapshot?words[l].checking:r.body;if(!table||!caption||!portion||!rate||!rows)return;const bands=senderPolicyBands(snapshot,l,now());table.hidden=!bands;rows.replaceChildren();if(bands){caption.textContent=bands.caption;portion.textContent=bands.portion;rate.textContent=bands.rate;for(const item of bands.rows){const tr=doc.createElement('tr'),b=doc.createElement('th'),p=doc.createElement('td');b.scope='row';b.textContent=item.portion;p.textContent=item.rate;tr.append(b,p);rows.append(tr);}}};
 const stop=()=>{if(timer!==null)win.clearTimeout(timer);if(expiry!==null)win.clearTimeout(expiry);timer=expiry=null;};
 async function refresh(){if(!visible())return;stop();const id=++serial;loading=true;render();const r=await read(doc,win,undefined,now);if(id!==serial||!visible())return;snapshot=validateSenderPolicy(r,now());loading=false;render();if(snapshot)expiry=win.setTimeout(render,Math.max(0,Date.parse(snapshot.checkedAt)+MAX_AGE-now()+10));timer=win.setTimeout(refresh,30000);}
 function route(){if(visible())void refresh();else{serial++;stop();snapshot=null;loading=false;render();}}
 doc.getElementById('policy-language')?.addEventListener('change',render);win.addEventListener('hashchange',route);doc.addEventListener('visibilitychange',route);win.addEventListener('pagehide',()=>{serial++;stop();snapshot=null;loading=false;render();});route();
}
if(typeof document!=='undefined')mountSenderPolicy(document,window);

