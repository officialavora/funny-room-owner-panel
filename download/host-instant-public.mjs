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
,ur:{"extension":"درجہ 20 کے بعد ہر اضافی مکمل درجہ 20 کوائن ہدف کے حساب سے مقررہ رقم بڑھتی ہے۔","title":"ہوسٹ تنخواہ کے درجات","missing":"موجودہ عوامی درجات کی تصدیق نہیں ہو سکی۔ شرحیں نہیں دکھائی گئیں۔","loading":"موجودہ عوامی درجات کی جانچ ہو رہی ہے۔","open":"شائع شدہ شرحیں۔ اہلیت اور ادائیگی کی تصدیق ضروری ہے۔","tier":"درجہ","target":"ہدف کوائن","amount":"$ (USD)"},bn:{"extension":"20তম স্তরের পরে 20তম স্তরের কয়েন লক্ষ্যের প্রতিটি অতিরিক্ত পূর্ণ ব্লকের জন্য নির্ধারিত পরিমাণ বাড়ে।","title":"হোস্ট বেতনের স্তর","missing":"বর্তমান পাবলিক স্তর যাচাই করা যায়নি। হার দেখানো হচ্ছে না।","loading":"বর্তমান পাবলিক স্তরের তালিকা যাচাই হচ্ছে।","open":"প্রকাশিত হার। যোগ্যতা ও পেমেন্ট যাচাই প্রযোজ্য।","tier":"স্তর","target":"লক্ষ্য কয়েন","amount":"$ (USD)"},ru:{"extension":"После 20-й ступени установленная сумма увеличивается за каждый дополнительный полностью достигнутый целевой объём монет 20-й ступени.","title":"Ступени зарплаты хоста","missing":"Не удалось проверить текущие опубликованные ступени. Ставки не показаны.","loading":"Проверяем опубликованные ступени.","open":"Опубликованные ставки. Применяются проверки условий участия и выплат.","tier":"Ступень","target":"Цель в монетах","amount":"$ (USD)"},id:{"extension":"Di atas Tingkat 20, jumlah yang ditetapkan meningkat untuk setiap tambahan blok penuh target Koin Tingkat 20.","title":"Tingkat gaji Host","missing":"Tingkat publik saat ini tidak dapat diverifikasi. Tarif tidak ditampilkan.","loading":"Memeriksa jadwal tingkat publik saat ini.","open":"Tarif yang dipublikasikan. Kelayakan dan verifikasi pembayaran berlaku.","tier":"Tingkat","target":"Target Koin","amount":"$ (USD)"},ne:{"extension":"20औं तहपछि 20औं तहको कोइन लक्ष्यको हरेक थप पूरा खण्डमा तोकिएको रकम बढ्छ।","title":"होस्ट तलबका तहहरू","missing":"हालका सार्वजनिक तहहरू पुष्टि गर्न सकिएन। दरहरू देखाइएका छैनन्।","loading":"हालका सार्वजनिक तहहरूको सूची जाँच हुँदैछ।","open":"प्रकाशित दरहरू। पात्रता र भुक्तानी प्रमाणीकरण लागू हुन्छ।","tier":"तह","target":"लक्ष्य कोइन","amount":"$ (USD)"},tr:{"extension":"20. seviyeden sonra 20. seviyenin jeton hedefinin her ek tam bloğu için yapılandırılmış tutar artar.","title":"Host Maaşı Seviyeleri","missing":"Mevcut genel seviyeler doğrulanamadı. Oran gösterilmiyor.","loading":"Mevcut yayımlanmış seviye tablosu kontrol ediliyor.","open":"Yayımlanmış oranlar. Uygunluk ve ödeme doğrulaması geçerlidir.","tier":"Seviye","target":"Hedef Jeton","amount":"$ (USD)"},es:{"extension":"Después del nivel 20, el importe configurado aumenta por cada bloque completo adicional del objetivo de monedas del nivel 20.","title":"Niveles salariales de Host","missing":"No se pudieron verificar los niveles públicos actuales. No se muestran tasas.","loading":"Se está comprobando la tabla pública de niveles actual.","open":"Tasas publicadas. Se aplican las verificaciones de elegibilidad y pago.","tier":"Nivel","target":"Objetivo en monedas","amount":"$ (USD)"}};
const locale=s=>['hi','ar','ur','bn','ru','id','ne','tr','es'].includes(s)?s:'en';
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


