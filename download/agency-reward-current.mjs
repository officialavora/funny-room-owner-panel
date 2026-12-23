const URL_RPC='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/load_public_agency_weekly_policy_v1';
const KEY='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ',MAX_AGE=60000;
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(v)?Date.parse(v):NaN;
const positive=(v,max)=>typeof v==='string'&&/^[1-9]\d{0,15}$/.test(v)&&BigInt(v)<=BigInt(max);
export function verifyAgencyPolicy(s,now=Date.now()){
 if(!exact(s,['schema','environment','observed_at','state','period','period_start','period_end','eligible_from','minimum_score','rewards','automatic_settlement_verified'])||s.schema!==1||s.environment!=='production'||s.period!=='weekly'||!['active','off','unavailable'].includes(s.state)||typeof s.automatic_settlement_verified!=='boolean'||!Array.isArray(s.rewards))return null;
 const seen=date(s.observed_at);if(!Number.isFinite(seen)||seen>now+3000||now-seen>MAX_AGE)return null;
 if(s.state!=='active')return !s.automatic_settlement_verified&&!s.rewards.length&&['period_start','period_end','eligible_from','minimum_score'].every(k=>s[k]===null)?s:null;
 const start=date(s.period_start),end=date(s.period_end),eligible=date(s.eligible_from);if(!Number.isFinite(start)||!Number.isFinite(end)||!Number.isFinite(eligible)||end-start!==604800000||start>seen||end<=seen||end<=now||eligible<start||eligible>=end||!positive(s.minimum_score,9000000000000000)||s.rewards.length<1||s.rewards.length>20||!s.rewards.every((r,i)=>exact(r,['rank','coins'])&&r.rank===i+1&&positive(r.coins,1000000000)))return null;
 // Riyadh is UTC+3; week begins Sunday 21:00 UTC.
 const d=new Date(start);if(d.getUTCDay()!==0||d.getUTCHours()!==21||d.getUTCMinutes()||d.getUTCSeconds()||d.getUTCMilliseconds())return null;
 return s;
}
const T={
en:{checking:'Checking current Agency ranking rewards…',missing:'Current Agency ranking rewards could not be verified.',off:'Agency ranking rewards are currently off.',min:'Minimum eligible sent-gift score:',top:'Top',agencies:'agencies',rule:'Eligible gifts sent by Agency members are counted toward the Agency score. Refunded or reversed transactions do not qualify. The Agency must be active. Rankings are determined by the highest qualifying score; ties use the earliest qualifying gift time.',timing:'Weekly (7 days).',auto:'Eligible winners receive their configured Coin reward automatically after the week closes and settlement succeeds. Payment is not instant or guaranteed before verification.',manual:'Rewards are listed for the current period. Automatic settlement could not be verified; no payment timing is promised.',caption:'Current weekly Agency ranking rewards',rank:'Rank',coins:'Reward Coins'},
hi:{checking:'मौजूदा एजेंसी रैंकिंग रिवॉर्ड जाँचे जा रहे हैं…',missing:'मौजूदा एजेंसी रैंकिंग रिवॉर्ड सत्यापित नहीं हो सके।',off:'एजेंसी रैंकिंग रिवॉर्ड अभी बंद हैं।',min:'न्यूनतम पात्र Sending Score:',top:'शीर्ष',agencies:'एजेंसी',rule:'एजेंसी सदस्यों के पात्र भेजे गए गिफ्ट एजेंसी स्कोर में जुड़ते हैं। रिफंड या रिवर्स किए गए गिफ्ट नहीं गिने जाते। एजेंसी सक्रिय होनी चाहिए। सबसे ज्यादा पात्र स्कोर की रैंक पहले है; बराबरी पर पहले पात्र गिफ्ट का समय देखा जाता है।',timing:'साप्ताहिक (7 दिन)।',auto:'सप्ताह बंद होने और सफल सेटलमेंट के बाद पात्र विजेताओं को तय कॉइन अपने-आप मिलते हैं। सत्यापन से पहले तुरंत भुगतान की गारंटी नहीं है।',manual:'ये मौजूदा अवधि के रिवॉर्ड हैं। ऑटो सेटलमेंट सत्यापित नहीं हुआ; भुगतान के समय का वादा नहीं है।',caption:'मौजूदा साप्ताहिक एजेंसी रैंकिंग रिवॉर्ड',rank:'रैंक',coins:'रिवॉर्ड कॉइन'},
ar:{checking:'جارٍ التحقق من مكافآت ترتيب الوكالات الحالية…',missing:'تعذر التحقق من مكافآت ترتيب الوكالات الحالية.',off:'مكافآت ترتيب الوكالات متوقفة حاليًا.',min:'الحد الأدنى لنقاط الهدايا المرسلة المؤهلة:',top:'أفضل',agencies:'وكالات',rule:'تُحتسب الهدايا المؤهلة التي يرسلها أعضاء الوكالة ضمن نقاطها. لا تُحتسب المعاملات المستردة أو المعكوسة. يجب أن تكون الوكالة نشطة. يعتمد الترتيب على أعلى نقاط مؤهلة، وعند التعادل يُرجّح وقت أول هدية مؤهلة.',timing:'أسبوعي (7 أيام).',auto:'يحصل الفائزون المؤهلون على مكافآتهم المحددة من العملات تلقائيًا بعد انتهاء الأسبوع ونجاح التسوية. الدفع ليس فوريًا أو مضمونًا قبل التحقق.',manual:'المكافآت المعروضة تخص الفترة الحالية. تعذر التحقق من التسوية التلقائية؛ لا يوجد وعد بموعد الدفع.',caption:'مكافآت ترتيب الوكالات الأسبوعية الحالية',rank:'الترتيب',coins:'عملات المكافأة'}
,ur:{"checking":"موجودہ ایجنسی رینکنگ انعامات کی جانچ ہو رہی ہے…","missing":"موجودہ ایجنسی رینکنگ انعامات کی تصدیق نہیں ہو سکی۔","off":"ایجنسی رینکنگ انعامات فی الحال بند ہیں۔","min":"اہل بھیجے گئے گفٹس کا کم از کم اسکور:","top":"ٹاپ","agencies":"ایجنسیاں","rule":"ایجنسی ارکان کے اہل بھیجے گئے گفٹس ایجنسی اسکور میں گنے جاتے ہیں۔ منسوخ یا واپس کیے گئے لین دین اہل نہیں۔ ایجنسی کا فعال ہونا ضروری ہے۔ سب سے بلند اہل اسکور سے رینک بنتا ہے؛ برابری میں پہلے اہل گفٹ کے وقت کو ترجیح ملتی ہے۔","timing":"ہفتہ وار (7 دن)۔","auto":"ہفتے کے اختتام اور کامیاب تصفیے کے بعد اہل فاتحین کو مقررہ کوائن انعام خودکار ملتا ہے۔ تصدیق سے پہلے فوری ادائیگی یا ضمانت نہیں۔","manual":"موجودہ مدت کے انعامات درج ہیں۔ خودکار تصفیہ تصدیق نہیں ہو سکا؛ ادائیگی کے وقت کا وعدہ نہیں۔","caption":"موجودہ ہفتہ وار ایجنسی رینکنگ انعامات","rank":"رینک","coins":"انعامی کوائن"}};
const lang=v=>v==='hi'||v==='ar'||v==='ur'?v:'en';const fmt=(n,l)=>new Intl.NumberFormat(l==='hi'?'hi-IN':l==='ar'?'ar-SA':'en-US',{useGrouping:true}).format(BigInt(n));
export function agencyPolicyPresentation(policy,locale='en',now=Date.now()){
 const l=lang(locale),t=T[l],s=verifyAgencyPolicy(policy,now);
 if(!s||s.state==='unavailable')return {status:t.missing,lines:[],rows:[]};
 if(s.state==='off')return {status:t.off,lines:[],rows:[]};
 return {status:t.min+' '+fmt(s.minimum_score,l)+' · '+t.top+' '+fmt(s.rewards.length,l)+' '+t.agencies,lines:[t.rule,t.timing,s.automatic_settlement_verified?t.auto:t.manual],caption:t.caption,headers:[t.rank,t.coins],rows:s.rewards.map(r=>[fmt(r.rank,l),fmt(r.coins,l)])};
}
export async function readAgencyPolicy(doc,win,fetcher=win.fetch?.bind(win),now=Date.now){
 try{
 const page=new URL(win.location.href==='about:blank'?doc.baseURI:win.location.href);
 if(page.origin!=='https://officialavora.github.io'||!['/funny-room-owner-panel/download/','/funny-room-owner-panel/download/index.html'].includes(page.pathname)||page.username||page.password||typeof fetcher!=='function')return null;
 const options={method:'GET',credentials:'omit',mode:'cors',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',headers:{Accept:'application/json',apikey:KEY}};
 if(typeof win.AbortSignal?.timeout==='function')options.signal=win.AbortSignal.timeout(8000);
 const res=await fetcher(URL_RPC,options);if(!res?.ok||res.redirected||(res.url&&res.url!==URL_RPC)||!/^application\/json(?:\s*;|$)/i.test(res.headers?.get('content-type')??''))return null;
 const raw=await res.text();return raw.length<=8192?verifyAgencyPolicy(JSON.parse(raw),now()):null;
 }catch{return null}
}
export function mountAgencyPolicy(doc,win,{read=readAgencyPolicy,now=Date.now}={}){
 const mount=doc.getElementById('agency-policy-current'),section=doc.getElementById('policy-reward-agency');if(!mount||!section)return false;
 let snapshot=null,serial=0,timer=null,expiry=null,loading=false;
 const E=(tag,v)=>{const el=doc.createElement(tag);if(v!==undefined)el.textContent=v;return el;};
 const visible=()=>doc.visibilityState!=='hidden'&&section.getClientRects().length>0;
 function render(){
 const l=lang(doc.documentElement.lang),view=agencyPolicyPresentation(snapshot,l,now()),status=E('p',loading&&!snapshot?T[l].checking:view.status);status.setAttribute('role','status');status.className='policy-copy';
 mount.replaceChildren(status);for(const line of view.lines){const p=E('p',line);p.className='policy-copy';mount.append(p);}
 if(view.rows.length){const wrap=E('div'),table=E('table'),thead=E('thead'),header=E('tr'),tbody=E('tbody');wrap.className='policy-table-scroll';table.className='policy-catalogue policy-reward-detail';table.append(E('caption',view.caption));for(const h of view.headers){const th=E('th',h);th.scope='col';header.append(th);}thead.append(header);table.append(thead);for(const row of view.rows){const tr=E('tr'),th=E('th',row[0]);th.scope='row';tr.append(th,E('td',row[1]));tbody.append(tr);}table.append(tbody);wrap.append(table);mount.append(wrap);}
 }
 const stop=()=>{if(timer!==null)win.clearTimeout(timer);if(expiry!==null)win.clearTimeout(expiry);timer=expiry=null;};
 async function refresh(){if(!visible())return;stop();const id=++serial;loading=true;render();const r=await read(doc,win,undefined,now);if(id!==serial||!visible())return;snapshot=verifyAgencyPolicy(r,now());loading=false;render();if(snapshot)expiry=win.setTimeout(render,Math.max(0,Math.min(date(snapshot.observed_at)+MAX_AGE,snapshot.period_end?date(snapshot.period_end):Infinity)-now()+10));timer=win.setTimeout(refresh,30000);}
 function route(){if(visible())void refresh();else{serial++;stop();snapshot=null;loading=false;render();}}
 doc.getElementById('policy-language')?.addEventListener('change',()=>win.setTimeout(render,0));win.addEventListener('hashchange',()=>win.setTimeout(route,0));doc.addEventListener('visibilitychange',route);win.addEventListener('pagehide',()=>{serial++;stop();snapshot=null;loading=false;render();});route();return true;
}
if(typeof document!=='undefined')mountAgencyPolicy(document,window);

