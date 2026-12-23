import {readGlobalRolePay,agencySnapshotFromGlobal,bdSnapshotFromGlobal} from './global-role-pay-live.mjs?v=20261223-canonical-role-pay-v1';
// Role-specific public policy previews. Rates describe configuration, never account earnings.
export const ROLE_PAY_PATHS=Object.freeze({agency:'./data/agency-commission-public.json',bd:'./data/bd-commission-public-examples.json'});
const program=Object.freeze({agency:'agency_commission',bd:'bd_commission'});
const MAX_AGE=86400000,MAX_BYTES=32768;
const ISO=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const iso=s=>typeof s==='string'&&ISO.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s?Date.parse(s):NaN;
const ni=(n,max)=>Number.isSafeInteger(n)&&n>0&&n<=max;
const exact=(x,ks)=>Boolean(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===ks.length&&ks.every(k=>Object.hasOwn(x,k)));
const common=['schema','environment','scope','program','currency','publicApproved','revision','publishedAt','effectiveAt','validUntil'];
export function validateRolePaySnapshot(role,v,now=Date.now()){
 if(!Object.hasOwn(program,role))return null;
 if(!exact(v,[...common,...(role==='agency'?['aggregateMinimumUsdMinor','rateBps','tiers']:['minimumCompositeUsdMinor','rateBps','baseKey','rounding','illustrations'])]))return null;
 if(v.schema!=='funnyroom.role-pay.public.v1'||v.environment!=='production'||v.scope!=='global'||v.program!==program[role]||v.currency!=='USD'||v.publicApproved!==true||!ni(v.revision,1e9))return null;
 const p=iso(v.publishedAt),e=iso(v.effectiveAt),u=iso(v.validUntil);
 if(![p,e,u,now].every(Number.isFinite)||p>now||e>now||u<=now||u<=p||u-p>MAX_AGE)return null;
 if(role==='agency'){
  if(v.rateBps!==2000||!ni(v.aggregateMinimumUsdMinor,1e10)||!Array.isArray(v.tiers)||v.tiers.length!==20)return null;
  const tiers=[];
  for(const t of v.tiers){
   if(!exact(t,['targetCoins','commissionUsdMinor'])||!ni(t.targetCoins,1e12)||!ni(t.commissionUsdMinor,1e8)||t.targetCoins<=(tiers.at(-1)?.targetCoins??0))return null;
   tiers.push({targetCoins:t.targetCoins,commissionUsdMinor:t.commissionUsdMinor});
  }
  return {role,validUntil:u,publishedAt:p,effectiveAt:e,revision:v.revision,aggregateMinimumUsdMinor:v.aggregateMinimumUsdMinor,rateBps:v.rateBps,tiers};
 }
 if(v.baseKey!=='eligible_host_salary_plus_earned_agency_commission'||v.rounding!=='floor_usd_cents'||!ni(v.minimumCompositeUsdMinor,1e10)||!ni(v.rateBps,10000))return null;
 if(!Array.isArray(v.illustrations)||v.illustrations.length!==20)return null;
 const illustrations=[];
 for(const t of v.illustrations){
  const below=t?.commissionUsdMinor===null,shown=below&&Object.hasOwn(t,'calculatedUsdMinor');
  if(!exact(t,shown?['targetCoins','commissionUsdMinor','calculatedUsdMinor']:['targetCoins','commissionUsdMinor'])||!ni(t.targetCoins,1e12)||((!below||shown)&&!ni(below?t.calculatedUsdMinor:t.commissionUsdMinor,1e8))||t.targetCoins<=(illustrations.at(-1)?.targetCoins??0))return null;
  const minimumCommission=Math.floor(v.minimumCompositeUsdMinor*v.rateBps/10000);
  if(below?shown&&t.calculatedUsdMinor>minimumCommission:t.commissionUsdMinor<minimumCommission)return null;
  illustrations.push({targetCoins:t.targetCoins,commissionUsdMinor:t.commissionUsdMinor,...(shown?{calculatedUsdMinor:t.calculatedUsdMinor}:{})});
 }
 return {role,validUntil:u,publishedAt:p,effectiveAt:e,revision:v.revision,minimumCompositeUsdMinor:v.minimumCompositeUsdMinor,rateBps:v.rateBps,illustrations};
}
export async function readRolePaySnapshot(role,win,fetcher=win.fetch?.bind(win),now=Date.now()){
 if(!Object.hasOwn(ROLE_PAY_PATHS,role)||typeof fetcher!=='function'||!win.location)return null;
 const url=new URL(ROLE_PAY_PATHS[role],win.location.href);
 if(url.origin!==win.location.origin||url.protocol!=='https:'||url.username||url.password)return null;
 try{
  const options={credentials:'omit',cache:'no-store',redirect:'error',headers:{Accept:'application/json'}};
  if(typeof win.AbortSignal?.timeout==='function')options.signal=win.AbortSignal.timeout(8000);
  const r=await fetcher(url.href,options);
  if(!r?.ok||r.redirected||(r.url&&r.url!==url.href)||!/^application\/json(?:\s*;|$)/i.test(r.headers?.get('content-type')??'')||Number(r.headers?.get('content-length')??0)>MAX_BYTES)return null;
  const text=await r.text();
  if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_BYTES)return null;
  return validateRolePaySnapshot(role,JSON.parse(text),now);
 }catch{return null;}
}
const words={
 en:{agency:'Agency commission',bd:'BD commission examples',missing:'Current public configuration could not be verified. No amounts are shown.',loading:'Checking the published configuration.',notice:'Commission examples.',newJoiner:"New joiner policy (planned): The minimum requirement is waived for the rest of your first approved calendar month. The normal minimum applies from the first of the next month (Saudi time).",tier:'Tier',target:'Target Coins',minimum:'Separate minimum on total Agency commission',floor:'The aggregate base is eligible Host gross salary plus earned Agency commission before the Agency minimum. The BD minimum applies to that combined base. The result is rounded down to cents.',minBase:'Minimum composite base',rate:'Configured rate',examples:'Each row illustrates one qualifying linked Host contribution. The coin targets are Host examples, not BD eligibility thresholds. Where the minimum is not met, the table shows the calculated commission only; it is not payable.',below:'Below minimum; not payable'},
 hi:{agency:'एजेंसी कमीशन',bd:'BD कमीशन के उदाहरण',missing:'मौजूदा सार्वजनिक कॉन्फ़िगरेशन की पुष्टि नहीं हुई। रकम नहीं दिखाई जा रही है।',loading:'प्रकाशित कॉन्फ़िगरेशन की जाँच हो रही है।',notice:'कमीशन के उदाहरण।',newJoiner:"नए सदस्यों की प्रस्तावित नीति: मंज़ूरी मिलने वाले कैलेंडर महीने के बाकी दिनों में न्यूनतम शर्त लागू नहीं होगी। सामान्य न्यूनतम शर्त अगले महीने की पहली तारीख़ से लागू होगी (सऊदी समय)।",tier:'Tier',target:'Target Coins',minimum:'कुल एजेंसी कमीशन की अलग न्यूनतम सीमा',floor:'पात्र होस्ट की कुल सैलरी और एजेंसी की अपनी न्यूनतम सीमा लगाने से पहले का अर्जित एजेंसी कमीशन मिलाकर आधार बनता है। BD की न्यूनतम सीमा इसी कुल पर लगती है। नतीजा पूरे सेंट तक नीचे की ओर लिया जाता है।',minBase:'न्यूनतम कुल आधार',rate:'तय दर',examples:'हर पंक्ति एक पात्र जुड़े हुए होस्ट का उदाहरण है। ये कॉइन लक्ष्य होस्ट के उदाहरण हैं, BD की पात्रता की सीमा नहीं। जहाँ न्यूनतम सीमा पूरी नहीं हुई, वहाँ सिर्फ़ हिसाब की रकम दिखाई गई है; वह देय नहीं है।',below:'न्यूनतम से कम; देय नहीं'},
 ar:{agency:'عمولة الوكالة',bd:'أمثلة على عمولة تطوير الأعمال (BD)',missing:'تعذّر التحقق من الإعدادات المنشورة الحالية. لا تُعرض أي مبالغ.',loading:'جارٍ التحقق من الإعدادات المنشورة.',notice:'أمثلة على العمولة.',newJoiner:"سياسة المنضمين الجدد (مخطط لها): يُعفى المنضم من شرط الحد الأدنى لبقية الشهر الميلادي الذي يحصل فيه على الموافقة. ويُطبّق الحد الأدنى المعتاد من أول يوم في الشهر التالي (بتوقيت السعودية).",tier:'Tier',target:'Target Coins',minimum:'الحد الأدنى المنفصل لإجمالي عمولة الوكالة',floor:'الأساس الإجمالي هو أجر المضيف الإجمالي المؤهل مضافًا إليه عمولة الوكالة المكتسبة قبل تطبيق حدها الأدنى. ينطبق الحد الأدنى لعمولة BD على المجموع، وتُقرّب النتيجة نزولًا إلى أقرب سنت.',minBase:'الحد الأدنى للأساس الإجمالي',rate:'النسبة المحددة',examples:'يوضّح كل صف مساهمة مضيف مرتبط واحد ومستوفٍ للشروط. أهداف العملات أمثلة للمضيف وليست حدودًا لأهلية BD. عندما لا يبلغ المثال الحد الأدنى، يُعرض المبلغ المحسوب فقط ولا يكون مستحقًا.',below:'دون الحد الأدنى؛ غير مستحق'}
,ur:{"agency":"ایجنسی کمیشن","bd":"BD کمیشن کی مثالیں","missing":"موجودہ عوامی ترتیب کی تصدیق نہیں ہو سکی۔ کوئی رقم نہیں دکھائی جاتی۔","loading":"شائع شدہ ترتیب کی جانچ ہو رہی ہے۔","notice":"کمیشن کی مثالیں۔","newJoiner":"نئے رکن کی مجوزہ پالیسی: پہلے منظور شدہ کیلنڈر مہینے کے باقی دنوں کے لیے کم از کم شرط معاف ہے۔ اگلے مہینے کی پہلی تاریخ سے معمول کی کم از کم شرط لاگو ہوگی (سعودی وقت)۔","tier":"درجہ","target":"ہدف کوائن","minimum":"کل ایجنسی کمیشن کی الگ کم از کم شرط","floor":"مجموعی بنیاد ایجنسی کی کم از کم شرط سے پہلے اہل ہوسٹ کی مجموعی تنخواہ اور حاصل شدہ ایجنسی کمیشن ہے۔ BD کی کم از کم شرط اس مشترکہ بنیاد پر لاگو ہوتی ہے۔ نتیجہ سینٹس تک نیچے کی طرف گول کیا جاتا ہے۔","minBase":"کم از کم مشترکہ بنیاد","rate":"مقرر شرح","examples":"ہر قطار ایک اہل منسلک ہوسٹ کے حصے کی مثال ہے۔ کوائن اہداف ہوسٹ کی مثالیں ہیں، BD کی اہلیت کی حدود نہیں۔ کم از کم شرط پوری نہ ہو تو حسابی کمیشن صرف دکھایا جاتا ہے؛ قابل ادائیگی نہیں۔","below":"کم از کم شرط پوری نہیں؛ قابل ادائیگی نہیں"}};
const language=v=>v==='hi'||v==='ar'||v==='ur'?v:'en';
export function renderRolePay(root,role,snapshot,{status='settled',lang='en',now=Date.now()}={}){
 const doc=root.ownerDocument,l=language(lang),tx=words[l],safe=snapshot?.role===role&&snapshot.validUntil>now?snapshot:null;
 const el=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const region=el('section');region.className='role-pay-public';region.lang=l;region.dir=(l==='ar'||l==='ur')?'rtl':'ltr';
 const heading=el('h4',tx[role]);heading.id='public-pay-'+role+'-title';region.setAttribute('aria-labelledby',heading.id);region.appendChild(heading);
 const notice=el('p',status==='loading'?tx.loading:!safe?tx.missing:role==='bd'?'':tx.notice);notice.id='public-pay-'+role+'-notice';notice.setAttribute('role','status');notice.hidden=!notice.textContent;region.appendChild(notice);
 if(!safe||status!=='settled'){root.replaceChildren(region);return;}
 const fmtInt=new Intl.NumberFormat(l,{maximumFractionDigits:0}),fmtMoney=new Intl.NumberFormat(l,{minimumFractionDigits:2,maximumFractionDigits:2});
 const money=v=>fmtMoney.format(v/100);
 let labels,rows;
 if(role==='agency'){
  region.appendChild(el('p',[safe.rateBps!=null?tx.rate+': '+(safe.rateBps/100)+'%':null,safe.minimumEnabled!==false?tx.minimum+': $'+money(safe.aggregateMinimumUsdMinor):null].filter(Boolean).join(' · ')));
  labels=[tx.tier,tx.target,'$ (USD)'];
  rows=safe.tiers;
 }else{
  const rate=new Intl.NumberFormat(l,{style:'percent',maximumFractionDigits:2}).format(safe.rateBps/10000);
  region.appendChild(el('p',tx.minBase+': $'+money(safe.minimumCompositeUsdMinor)+' · '+tx.rate+': '+rate));
  region.appendChild(el('p',tx.floor));const exampleNote=el('p',tx.examples);exampleNote.id='public-pay-bd-examples';region.appendChild(exampleNote);
  labels=[tx.tier,tx.target,'$ (USD)'];
  rows=safe.illustrations;
 }
 const newJoiner=el('p',tx.newJoiner);region.appendChild(newJoiner);
 if(rows.length){
  const minimumTier=rows.findIndex(row=>role==='agency'?row.commissionUsdMinor>=safe.aggregateMinimumUsdMinor:row.commissionUsdMinor!==null);
  const table=el('table');table.setAttribute('aria-labelledby',heading.id);table.setAttribute('aria-describedby',notice.id+(role==='bd'?' public-pay-bd-examples':''));
  const head=el('thead'),hr=el('tr');for(const label of labels){const th=el('th',label);th.scope='col';if(label==='$ (USD)')th.setAttribute('aria-label','USD');hr.appendChild(th);}head.appendChild(hr);table.appendChild(head);
  const body=el('tbody');for(const [i,row] of rows.entries()){
   const tr=el('tr'),th=el('th',fmtInt.format(i+1));th.scope='row';if(i===minimumTier)tr.className='role-minimum-divider';tr.appendChild(th);tr.appendChild(el('td',fmtInt.format(row.targetCoins)));
   const below=role==='bd'&&row.commissionUsdMinor===null;
   const amount=el('td',below?(row.calculatedUsdMinor===undefined?'—':'$'+money(row.calculatedUsdMinor)):'$'+money(row.commissionUsdMinor));amount.dir='ltr';
   if(below&&row.calculatedUsdMinor===undefined)amount.setAttribute('aria-label',tx.below);
   tr.appendChild(amount);body.appendChild(tr);
  }table.appendChild(body);region.appendChild(table);
 }
 root.replaceChildren(region);
}
export function mountRolePay(doc,win){
 const states=Object.keys(ROLE_PAY_PATHS).map(role=>({role,node:doc.getElementById('public-pay-'+role),value:null,status:'settled',started:false,timer:null})).filter(s=>s.node);
 if(!states.length)return;
 const render=s=>renderRolePay(s.node,s.role,s.value,{status:s.status,lang:doc.documentElement.lang});
 const renderAll=()=>states.forEach(render);
 const visit=()=>{
  for(const s of states.filter(s=>win.location.hash==='#policy-'+s.role||(win.location.hash==='#policy-all'&&doc.getElementById('policy-'+s.role)?.getClientRects?.().length))){
  render(s);if(s.started)continue;s.started=true;s.status='loading';render(s);
  readGlobalRolePay(win).then(s.role==='agency'?agencySnapshotFromGlobal:bdSnapshotFromGlobal).then(result=>{
   s.value=result;s.status='settled';render(s);
   s.timer=win.setTimeout(()=>{s.started=false;visit();},30000);
  });
  }
 };
 if(typeof win.MutationObserver==='function')new win.MutationObserver(renderAll).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 win.addEventListener('hashchange',visit);doc.addEventListener('visibilitychange',renderAll);
 renderAll();visit();
}
if(typeof document!=='undefined')mountRolePay(document,window);


