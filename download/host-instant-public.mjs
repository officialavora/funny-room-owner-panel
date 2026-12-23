import {readGlobalRolePay,hostSnapshotFromGlobal} from './global-role-pay-live.mjs?v=20261223-canonical-role-pay-v1';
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
 en:{extension:"Beyond Tier 20, the configured amount increases for each additional full block of the Tier 20 coin target.",title:'Host Salary Tiers',missing:'Current public tiers could not be verified. No rates are shown.',loading:'Checking the current public tier schedule.',open:'Published rates. Eligibility and payout verification apply.',tier:'Tier',target:'Target Coins',amount:'$ (USD)'},
 hi:{extension:"20वें स्तर के बाद, 20वें स्तर के कॉइन लक्ष्य का हर अतिरिक्त पूरा हिस्सा होने पर तय रकम बढ़ती है।",title:'होस्ट सैलरी के स्तर',missing:'मौजूदा सार्वजनिक स्तर सत्यापित नहीं हुए। दरें नहीं दिखाई जा रही हैं।',loading:'मौजूदा सार्वजनिक स्तरों की जाँच हो रही है।',open:'प्रकाशित दरें। पात्रता और भुगतान की पुष्टि ज़रूरी है।',tier:'स्तर',target:'टारगेट कॉइन',amount:'$ (USD)'},
 ar:{extension:"بعد الشريحة 20، يزداد المبلغ المحدد مع كل بلوغ إضافي كامل لهدف عملات الشريحة 20.",title:'شرائح أجور المضيفين',missing:'تعذّر التحقق من الشرائح العامة الحالية. لا تُعرض أي مبالغ.',loading:'جارٍ التحقق من الشرائح العامة الحالية.',open:'الأسعار المنشورة. تُطبّق شروط الأهلية والتحقق من الدفع.',tier:'الشريحة',target:'هدف العملات',amount:'$ (USD)'}
,ur:{"extension":"درجہ 20 کے بعد ہر اضافی مکمل درجہ 20 کوائن ہدف کے حساب سے مقررہ رقم بڑھتی ہے۔","title":"ہوسٹ تنخواہ کے درجات","missing":"موجودہ عوامی درجات کی تصدیق نہیں ہو سکی۔ شرحیں نہیں دکھائی گئیں۔","loading":"موجودہ عوامی درجات کی جانچ ہو رہی ہے۔","open":"شائع شدہ شرحیں۔ اہلیت اور ادائیگی کی تصدیق ضروری ہے۔","tier":"درجہ","target":"ہدف کوائن","amount":"$ (USD)"},bn:{"extension":"20তম স্তরের পরে 20তম স্তরের কয়েন লক্ষ্যের প্রতিটি অতিরিক্ত পূর্ণ ব্লকের জন্য নির্ধারিত পরিমাণ বাড়ে।","title":"হোস্ট বেতনের স্তর","missing":"বর্তমান পাবলিক স্তর যাচাই করা যায়নি। হার দেখানো হচ্ছে না।","loading":"বর্তমান পাবলিক স্তরের তালিকা যাচাই হচ্ছে।","open":"প্রকাশিত হার। যোগ্যতা ও পেমেন্ট যাচাই প্রযোজ্য।","tier":"স্তর","target":"লক্ষ্য কয়েন","amount":"$ (USD)"},ru:{"extension":"После 20-й ступени установленная сумма увеличивается за каждый дополнительный полностью достигнутый целевой объём монет 20-й ступени.","title":"Ступени зарплаты хоста","missing":"Не удалось проверить текущие опубликованные ступени. Ставки не показаны.","loading":"Проверяем опубликованные ступени.","open":"Опубликованные ставки. Применяются проверки условий участия и выплат.","tier":"Ступень","target":"Цель в монетах","amount":"$ (USD)"},id:{"extension":"Di atas Tingkat 20, jumlah yang ditetapkan meningkat untuk setiap tambahan blok penuh target Koin Tingkat 20.","title":"Tingkat gaji Host","missing":"Tingkat publik saat ini tidak dapat diverifikasi. Tarif tidak ditampilkan.","loading":"Memeriksa jadwal tingkat publik saat ini.","open":"Tarif yang dipublikasikan. Kelayakan dan verifikasi pembayaran berlaku.","tier":"Tingkat","target":"Target Koin","amount":"$ (USD)"},ne:{"extension":"20औं तहपछि 20औं तहको कोइन लक्ष्यको हरेक थप पूरा खण्डमा तोकिएको रकम बढ्छ।","title":"होस्ट तलबका तहहरू","missing":"हालका सार्वजनिक तहहरू पुष्टि गर्न सकिएन। दरहरू देखाइएका छैनन्।","loading":"हालका सार्वजनिक तहहरूको सूची जाँच हुँदैछ।","open":"प्रकाशित दरहरू। पात्रता र भुक्तानी प्रमाणीकरण लागू हुन्छ।","tier":"तह","target":"लक्ष्य कोइन","amount":"$ (USD)"},tr:{"extension":"20. seviyeden sonra 20. seviyenin jeton hedefinin her ek tam bloğu için yapılandırılmış tutar artar.","title":"Host Maaşı Seviyeleri","missing":"Mevcut genel seviyeler doğrulanamadı. Oran gösterilmiyor.","loading":"Mevcut yayımlanmış seviye tablosu kontrol ediliyor.","open":"Yayımlanmış oranlar. Uygunluk ve ödeme doğrulaması geçerlidir.","tier":"Seviye","target":"Hedef Jeton","amount":"$ (USD)"},es:{"extension":"Después del nivel 20, el importe configurado aumenta por cada bloque completo adicional del objetivo de monedas del nivel 20.","title":"Niveles salariales de Host","missing":"No se pudieron verificar los niveles públicos actuales. No se muestran tasas.","loading":"Se está comprobando la tabla pública de niveles actual.","open":"Tasas publicadas. Se aplican las verificaciones de elegibilidad y pago.","tier":"Nivel","target":"Objetivo en monedas","amount":"$ (USD)"},fr:{"extension":"Au-delà du niveau 20, le montant configuré augmente pour chaque bloc complet supplémentaire de l'objectif en pièces du niveau 20.","title":"Niveaux de salaire Host","missing":"Impossible de vérifier les niveaux publics actuels. Les taux ne sont pas affichés.","loading":"Vérification du barème public actuel.","open":"Taux publiés. Les vérifications d'éligibilité et de paiement s'appliquent.","tier":"Niveau","target":"Objectif en pièces","amount":"$ (USD)"},ja:{"extension":"第20レベル以降は、第20レベルのコイン目標を完全に追加達成するごとに設定額が増加します。","title":"ホスト給与レベル","missing":"現在の公開レベルを確認できませんでした。率は表示しません。","loading":"公開レベルを確認しています。","open":"公開率です。参加条件と支払い確認が適用されます。","tier":"レベル","target":"目標コイン","amount":"$（USD）"},fil:{"extension":"Lampas sa Tier 20, tumataas ang nakatakdang halaga sa bawat karagdagang buong bloke ng target na Coin ng Tier 20.","title":"Mga tier ng suweldo ng Host","missing":"Hindi mabeberipika ang kasalukuyang pampublikong tier. Walang rate na ipinapakita.","loading":"Sinusuri ang kasalukuyang iskedyul ng pampublikong tier.","open":"Mga nailathalang rate. Nalalapat ang beripikasyon ng kwalipikasyon at payout.","tier":"Tier","target":"Target Coins","amount":"$ (USD)"},pa:{"extension":"20ਵੇਂ ਪੱਧਰ ਤੋਂ ਬਾਅਦ 20ਵੇਂ ਪੱਧਰ ਦੇ ਕੌਇਨ ਟੀਚੇ ਦੇ ਹਰ ਵਾਧੂ ਪੂਰੇ ਬਲਾਕ ਲਈ ਨਿਰਧਾਰਤ ਰਕਮ ਵਧਦੀ ਹੈ।","title":"ਹੋਸਟ ਤਨਖਾਹ ਪੱਧਰ","missing":"ਮੌਜੂਦਾ ਜਨਤਕ ਪੱਧਰ ਤਸਦੀਕ ਨਹੀਂ ਹੋਇਆ। ਦਰ ਨਹੀਂ ਦਿਖਾਈ ਜਾਂਦੀ।","loading":"ਮੌਜੂਦਾ ਜਨਤਕ ਪੱਧਰ ਸੂਚੀ ਦੀ ਜਾਂਚ ਹੋ ਰਹੀ ਹੈ।","open":"ਪ੍ਰਕਾਸ਼ਿਤ ਦਰਾਂ। ਯੋਗਤਾ ਅਤੇ ਭੁਗਤਾਨ ਤਸਦੀਕ ਲਾਗੂ।","tier":"ਪੱਧਰ","target":"ਟੀਚਾ ਕੌਇਨ","amount":"$ (USD)"},ml:{"extension":"20-ാം ലെവലിന് ശേഷം 20-ാം ലെവലിന്റെ കോയിൻ ലക്ഷ്യത്തിലെ ഓരോ അധിക പൂർണ്ണ ബ്ലോക്കിനും നിശ്ചിത തുക വർധിക്കും.","title":"ഹോസ്റ്റ് ശമ്പള ലെവലുകൾ","missing":"നിലവിലെ പൊതു ലെവലുകൾ പരിശോധിക്കാനായില്ല. നിരക്കുകൾ കാണിക്കുന്നില്ല.","loading":"നിലവിലെ പൊതു ലെവൽ പട്ടിക പരിശോധിക്കുന്നു.","open":"പ്രസിദ്ധീകരിച്ച നിരക്കുകൾ. യോഗ്യതയും പേയ്‌മെന്റ് പരിശോധനയും ബാധകം.","tier":"ലെവൽ","target":"ലക്ഷ്യ കോയിൻ","amount":"$ (USD)"},bho:{"extension":"20वाँ स्तर के बाद 20वाँ स्तर के कॉइन लक्ष्य के हर अतिरिक्त पूरा ब्लॉक पर तय रकम बढ़ेला।","title":"होस्ट सैलरी के स्तर","missing":"मौजूदा सार्वजनिक स्तर सत्यापित ना हो सकल। दर ना देखावल जाता।","loading":"मौजूदा प्रकाशित स्तर के सूची जाँचल जाता।","open":"प्रकाशित दर। पात्रता आ भुगतान के जाँच लागू बा।","tier":"स्तर","target":"लक्ष्य कॉइन","amount":"$ (USD)"},ta:{"extension":"20வது அடுக்கிற்குப் பிறகு, 20வது அடுக்கின் காயின் இலக்கில் ஒவ்வொரு கூடுதல் முழுத் தொகுதிக்கும் நிர்ணயிக்கப்பட்ட தொகை அதிகரிக்கும்.","title":"ஹோஸ்ட் சம்பள அடுக்குகள்","missing":"தற்போதைய பொதுவான அடுக்குகளைச் சரிபார்க்க முடியவில்லை. விகிதங்கள் காட்டப்படவில்லை.","loading":"தற்போதைய பொதுவான அடுக்குப் பட்டியல் சரிபார்க்கப்படுகிறது.","open":"வெளியிடப்பட்ட விகிதங்கள். தகுதியும் பணம் வழங்கல் சரிபார்ப்பும் பொருந்தும்.","tier":"அடுக்கு","target":"இலக்கு காயின்கள்","amount":"$ (USD)"},as:{"extension":"20 নম্বৰ স্তৰৰ পিছত প্ৰতিটো অতিৰিক্ত সম্পূৰ্ণ 20 নম্বৰ স্তৰৰ কইন লক্ষ্যত ছেট কৰা পৰিমাণ বৃদ্ধি হয়।","title":"হ'ষ্ট বেতনৰ স্তৰ","missing":"বৰ্তমান প্ৰকাশিত স্তৰ যাচাই কৰিব পৰা নগ'ল। হাৰ দেখুওৱা নহয়।","loading":"প্ৰকাশিত স্তৰ যাচাই কৰা হৈছে।","open":"প্ৰকাশিত হাৰ। যোগ্যতা আৰু পেমেণ্ট পৰীক্ষা প্ৰযোজ্য।","tier":"স্তৰ","target":"কইনৰ লক্ষ্য","amount":"$ (USD)"},gu:{"extension":"20મા સ્તર પછી 20મા સ્તરના કૉઇન લક્ષ્યના દરેક વધારાના પૂરા બ્લૉક માટે નિર્ધારિત રકમ વધે છે.","title":"હોસ્ટ પગાર સ્તરો","missing":"હાલના જાહેર સ્તરો ચકાસી શકાયા નથી. દર દર્શાવાતા નથી.","loading":"હાલની જાહેર સ્તર સૂચિ ચકાસાઈ રહી છે.","open":"પ્રકાશિત દરો. પાત્રતા અને ચુકવણી ચકાસણી લાગુ પડે.","tier":"સ્તર","target":"લક્ષ્ય કૉઇન","amount":"$ (USD)"},te:{"extension":"20వ స్థాయి దాటిన తరువాత 20వ స్థాయి కాయిన్ లక్ష్యంలో ప్రతి అదనపు పూర్తి భాగానికి నిర్ణయించిన మొత్తం పెరుగుతుంది.","title":"హోస్ట్ జీతం స్థాయిలు","missing":"ప్రస్తుత ప్రజా స్థాయిలు నిర్ధారించలేకపోయాం. రేట్లు చూపబడవు.","loading":"ప్రస్తుత ప్రజా స్థాయి షెడ్యూల్ పరిశీలిస్తున్నారు.","open":"ప్రచురిత రేట్లు. అర్హత, చెల్లింపు ధృవీకరణ వర్తిస్తాయి.","tier":"స్థాయి","target":"లక్ష్య కాయిన్లు","amount":"$ (USD)"},mai:{"extension":"20म स्तरक बाद 20म स्तरक कॉइन लक्ष्यक हर अतिरिक्त पूरा ब्लॉक लेल निर्धारित रकम बढ़ैत अछि।","title":"होस्ट वेतनक स्तर","missing":"वर्तमान सार्वजनिक स्तर सत्यापित नहि भऽ सकल। दर नहि देखाओल जा रहल अछि।","loading":"वर्तमान प्रकाशित स्तरक सूची जाँचल जा रहल अछि।","open":"प्रकाशित दर। पात्रता आ भुगतानक सत्यापन लागू अछि।","tier":"स्तर","target":"लक्ष्य कॉइन","amount":"$ (USD)"},mr:{"extension":"20व्या स्तरानंतर 20व्या स्तराच्या कॉइन लक्ष्याच्या प्रत्येक अतिरिक्त पूर्ण ब्लॉकसाठी निश्चित रक्कम वाढते.","title":"होस्ट वेतन स्तर","missing":"सध्याचे सार्वजनिक स्तर पडताळता आले नाहीत. दर दर्शवलेले नाहीत.","loading":"सध्याच्या सार्वजनिक स्तरांची यादी तपासत आहोत.","open":"प्रकाशित दर. पात्रता आणि पेमेंट पडताळणी लागू.","tier":"स्तर","target":"लक्ष्य कॉइन","amount":"$ (USD)"}};
const locale=s=>['hi','ar','ur','bn','ru','id','ne','tr','es','fr','ja','fil','pa','ml','bho','ta','as','gu','te','mai','mr'].includes(s)?s:'en';
export function renderHostInstantPublic(root,snapshot,{state='settled',language='en',now=Date.now()}={}){
 const doc=root.ownerDocument, lang=locale(language), copy=content[lang], safe=snapshot&&snapshot.validUntil>now?snapshot:null;
 const node=(tag,text)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
 const wrap=node('section');wrap.className='host-instant-salary';wrap.lang=lang;wrap.dir=(lang==='ar'||lang==='ur')?'rtl':'ltr';
 const headline=node('h4',copy.title);headline.id='host-instant-public-title';wrap.setAttribute('aria-labelledby',headline.id);wrap.appendChild(headline);
 const message=state==='loading'?copy.loading:!safe?.tiers.length?copy.missing:safe.enabled?copy.open:null;
 const msg=message?node('p',message):null;if(msg){msg.id='host-instant-public-note';msg.setAttribute('role','status');wrap.appendChild(msg);}
 if(!safe?.tiers.length||state!=='settled'){root.replaceChildren(wrap);return;}
 const lastTier=safe.tiers.at(-1);
 if(safe.tiers.length===20&&lastTier.minimumCoins===5000000000&&lastTier.hostUsdMinor===250000){
  const extension=node('p',copy.extension);extension.className='host-instant-public-extension';wrap.appendChild(extension);
 }
 const table=node('table');if(msg)table.setAttribute('aria-describedby',msg.id);table.setAttribute('aria-labelledby',headline.id);
 const head=node('thead'),header=node('tr');for(const title of [copy.tier,copy.target,copy.amount]){const th=node('th',title);th.scope='col';if(title==='$ (USD)')th.setAttribute('aria-label','USD');header.appendChild(th);}head.appendChild(header);table.appendChild(head);
 const body=node('tbody'), integer=new Intl.NumberFormat(lang,{maximumFractionDigits:0}), usd=new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2});
 for(const [i,row] of safe.tiers.entries()){
  const tr=node('tr'),th=node('th',integer.format(i+1));th.scope='row';tr.appendChild(th);
  tr.appendChild(node('td',integer.format(row.minimumCoins)));const amount=node('td','$'+usd.format(row.hostUsdMinor/100));amount.dir='ltr';tr.appendChild(amount);body.appendChild(tr);
 }
 table.appendChild(body);wrap.appendChild(table);root.replaceChildren(wrap);
}
export function mountHostInstantPublic(doc,win){
 const root=doc.getElementById('host-instant-public');if(!root)return;
 let snapshot=null,state='settled',timer=null,attempted=false;
 const render=()=>renderHostInstantPublic(root,snapshot,{state,language:doc.documentElement.lang});
 const visit=()=>{
  if(win.location.hash!=='#policy-host'&&!(win.location.hash==='#policy-all'&&doc.getElementById('policy-host')?.getClientRects?.().length))return;
  render();if(attempted)return;attempted=true;state='loading';render();
  readGlobalRolePay(win).then(hostSnapshotFromGlobal).then(value=>{
   snapshot=value;state='settled';render();
   if(snapshot)timer=win.setTimeout(()=>{
    attempted=false;visit();
   },30000);
   else timer=win.setTimeout(()=>{attempted=false;visit();},30000);
  });
 };
 const observer=typeof win.MutationObserver==='function'?new win.MutationObserver(render):null;
 observer?.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 win.addEventListener('hashchange',visit);doc.addEventListener('visibilitychange',render);
 render();visit();
 return ()=>{if(timer!==null)win.clearTimeout(timer);observer?.disconnect();win.removeEventListener('hashchange',visit);doc.removeEventListener('visibilitychange',render);};
}
if(typeof document!=='undefined')mountHostInstantPublic(document,window);


