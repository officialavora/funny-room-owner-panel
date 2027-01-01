// Public Monthly Recharge policy. Existing public Production project link; no Founder or user session.
const PUBLIC_ORIGINS=['https://officialavora.github.io','https://funnyroom.aquazal.com','https://funnyroom-aquazal-public.pages.dev','https://funnyroom-public-preview.pages.dev'];
const PUBLIC_PATHS=new Set(['/funny-room-owner-panel/download/','/funny-room-owner-panel/download/index.html']);
export const MONTHLY_RECHARGE_PUBLIC_URL='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_monthly_recharge_public_policy_v1';
const PRODUCTION_PUBLISHABLE_KEY='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ';
export const MONTHLY_RECHARGE_SCHEMA='funnyroom.monthly-recharge.public.v1';
export const MAX_SNAPSHOT_AGE=60*1000;
const MAX_BYTES=32768, REFRESH_INTERVAL=30*1000, OFFSET_RIYADH=3*60*60*1000;
const keys=(obj,names)=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===names.length&&names.every(k=>Object.hasOwn(obj,k));
const epoch=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s?Date.parse(s):NaN;
const uint=(s,max,zero=false)=>typeof s==='string'&&/^(0|[1-9]\d{0,18})$/.test(s)&&BigInt(s)<=max&&(zero||s!=='0');
const revision=s=>uint(s,9223372036854775807n);
const targetCoin=s=>typeof s==='string'&&/^[1-9][0-9]{0,15}$/.test(s)&&BigInt(s)<=9007199254740991n;
export function currentSaudiMonth(now){
 if(!Number.isFinite(now))return null;
 const d=new Date(now+OFFSET_RIYADH),y=d.getUTCFullYear(),m=d.getUTCMonth();
 return [Date.UTC(y,m,1)-OFFSET_RIYADH,Date.UTC(y,m+1,1)-OFFSET_RIYADH];
}
export function validateMonthlyRechargePublicSnapshot(v,now=Date.now()){
 if(!keys(v,['schema','environment','program','currency','timezone','publicApproved','state','policyRevision','periodStart','periodEnd','publishedAt','validUntil','tiers']))return null;
 if(v.schema!==MONTHLY_RECHARGE_SCHEMA||v.environment!=='production'||v.program!=='fixed_monthly_recharge_delta_v1'||v.currency!=='USD'||v.timezone!=='Asia/Riyadh'||v.publicApproved!==true||!['active','paused','unavailable'].includes(v.state))return null;
 const start=epoch(v.periodStart),end=epoch(v.periodEnd),p=epoch(v.publishedAt),until=epoch(v.validUntil),month=currentSaudiMonth(now);
 if(!month||![start,end,p,until].every(Number.isFinite)||start!==month[0]||end!==month[1]||p<start||p>now||now-p>MAX_SNAPSHOT_AGE||until<=now||until<=p||until-p>MAX_SNAPSHOT_AGE||until>end)return null;
 if(!Array.isArray(v.tiers)||v.tiers.length>100)return null;
 if(v.state==='active'){
  if(!revision(v.policyRevision)||v.tiers.length===0)return null;
 }else if(v.tiers.length!==0||v.policyRevision!==null)return null;
 const rows=[];
 for(const row of v.tiers){
  if(!keys(row,['thresholdUsdCents','targetCoins'])||!uint(row.thresholdUsdCents,99999999999999n)||!targetCoin(row.targetCoins)||BigInt(row.thresholdUsdCents)<=BigInt(rows.at(-1)?.thresholdUsdCents??'0')||BigInt(row.targetCoins)<=BigInt(rows.at(-1)?.targetCoins??'0'))return null;
  rows.push(Object.freeze({thresholdUsdCents:row.thresholdUsdCents,targetCoins:row.targetCoins}));
 }
 return Object.freeze({...v,tiers:Object.freeze(rows)});
}
export async function readMonthlyRechargePublicSnapshot(win,fetcher=win.fetch?.bind(win),now=Date.now){
 if(typeof fetcher!=='function'||!win.location)return null;
 let page;
 try{page=new URL(win.location.href);}catch{return null;}
 if(!PUBLIC_ORIGINS.includes(page.origin)||!PUBLIC_PATHS.has(page.pathname)||page.username||page.password)return null;
 const href=MONTHLY_RECHARGE_PUBLIC_URL;
 let fallbackTimer=null;
 try{
  const opts={method:'GET',mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',headers:{Accept:'application/json',apikey:PRODUCTION_PUBLISHABLE_KEY}};
  if(typeof win.AbortSignal?.timeout==='function')opts.signal=win.AbortSignal.timeout(8000);
  else if(typeof win.AbortController==='function'&&typeof win.setTimeout==='function'&&typeof win.clearTimeout==='function'){
   const controller=new win.AbortController();opts.signal=controller.signal;
   fallbackTimer=win.setTimeout(()=>controller.abort(),8000);
  }else return null;
  const r=await fetcher(href,opts);
  if(!r?.ok||!/^application\/json(?:\s*;|$)/i.test(r.headers?.get('content-type')??'')||Number(r.headers?.get('content-length')??0)>MAX_BYTES)return null;
  if(r.redirected||(r.url&&r.url!==href))return null;
  const body=await r.text();
  if(typeof body!=='string'||new TextEncoder().encode(body).length>MAX_BYTES)return null;
  return validateMonthlyRechargePublicSnapshot(JSON.parse(body),now());
 }catch{return null;}
 finally{if(fallbackTimer!==null)win.clearTimeout(fallbackTimer);}
}
const locales={
 en:{loading:'Checking current reward amounts.',missing:'Current reward amounts could not be verified.',paused:'Monthly Recharge Reward is paused.',unit:'Coins'},
 hi:{loading:'मौजूदा रिवॉर्ड की रकम जाँची जा रही है।',missing:'मौजूदा रिवॉर्ड की रकम सत्यापित नहीं हुई।',paused:'मासिक रिचार्ज रिवॉर्ड बंद है।',unit:'कॉइन'},
 ar:{loading:'جارٍ التحقق من مبالغ المكافآت الحالية.',missing:'تعذّر التحقق من مبالغ المكافآت الحالية.',paused:'مكافأة الشحن الشهرية متوقفة.',unit:'عملة'}
,ur:{"loading":"موجودہ انعامی رقوم کی جانچ ہو رہی ہے۔","missing":"موجودہ انعامی رقوم کی تصدیق نہیں ہو سکی۔","paused":"ماہانہ ری چارج انعام فی الحال بند ہے۔","unit":"کوائن"},bn:{"loading":"বর্তমান পুরস্কারের পরিমাণ যাচাই করা হচ্ছে।","missing":"বর্তমান পুরস্কারের পরিমাণ যাচাই করা যায়নি।","paused":"মাসিক রিচার্জ পুরস্কার স্থগিত।","unit":"কয়েন"},ru:{"loading":"Проверяем текущие размеры наград.","missing":"Не удалось проверить текущие размеры наград.","paused":"Награда за месячное пополнение приостановлена.","unit":"монет"},id:{"loading":"Memeriksa jumlah hadiah saat ini.","missing":"Jumlah hadiah saat ini tidak dapat diverifikasi.","paused":"Hadiah isi ulang bulanan dijeda.","unit":"Koin"},ne:{"loading":"हालका पुरस्कार रकम जाँच हुँदैछन्।","missing":"हालका पुरस्कार रकम पुष्टि गर्न सकिएन।","paused":"मासिक रिचार्ज पुरस्कार रोकिएको छ।","unit":"कोइन"},tr:{"loading":"Mevcut ödül miktarları kontrol ediliyor.","missing":"Mevcut ödül miktarları doğrulanamadı.","paused":"Aylık yükleme ödülü duraklatıldı.","unit":"jeton"},es:{"loading":"Se están comprobando los importes actuales de recompensa.","missing":"No se pudieron verificar los importes actuales de recompensa.","paused":"Recompensa mensual de recarga pausada.","unit":"monedas"},fr:{"loading":"Vérification des montants actuels de récompense.","missing":"Impossible de vérifier les montants actuels de récompense.","paused":"Récompense de recharge mensuelle suspendue.","unit":"pièces"},ja:{"loading":"現在の報酬額を確認しています。","missing":"現在の報酬額を確認できませんでした。","paused":"月間チャージ報酬は一時停止されています。","unit":"コイン"},fil:{"loading":"Sinusuri ang kasalukuyang halaga ng reward.","missing":"Hindi mabeberipika ang kasalukuyang halaga ng reward.","paused":"Naka-pause ang buwanang recharge reward.","unit":"Coins"},pa:{"loading":"ਮੌਜੂਦਾ ਇਨਾਮ ਰਕਮ ਦੀ ਜਾਂਚ ਹੋ ਰਹੀ ਹੈ।","missing":"ਮੌਜੂਦਾ ਇਨਾਮ ਰਕਮ ਤਸਦੀਕ ਨਹੀਂ ਹੋਈ।","paused":"ਮਹੀਨਾਵਾਰ ਰੀਚਾਰਜ ਇਨਾਮ ਰੋਕਿਆ ਗਿਆ ਹੈ।","unit":"ਕੌਇਨ"},ml:{"loading":"നിലവിലെ പ്രതിഫല തുക പരിശോധിക്കുന്നു.","missing":"നിലവിലെ പ്രതിഫല തുക പരിശോധിക്കാനായില്ല.","paused":"മാസ റീചാർജ് പ്രതിഫലം താൽക്കാലികമായി നിർത്തി.","unit":"കോയിൻ"},bho:{"loading":"मौजूदा रिवॉर्ड रकम जाँचल जाता।","missing":"मौजूदा रिवॉर्ड रकम सत्यापित ना हो सकल।","paused":"महीना के रिचार्ज रिवॉर्ड रोकल बा।","unit":"कॉइन"},ta:{"loading":"தற்போதைய வெகுமதித் தொகைகள் சரிபார்க்கப்படுகின்றன.","missing":"தற்போதைய வெகுமதித் தொகைகளைச் சரிபார்க்க முடியவில்லை.","paused":"மாதாந்திர ரீசார்ஜ் வெகுமதி இடைநிறுத்தப்பட்டுள்ளது.","unit":"காயின்கள்"},as:{"loading":"বৰ্তমান পুৰস্কাৰৰ পৰিমাণ যাচাই কৰা হৈছে।","missing":"বৰ্তমান পুৰস্কাৰৰ পৰিমাণ যাচাই কৰিব পৰা নগ'ল।","paused":"মাহেকীয়া ৰিচাৰ্জ পুৰস্কাৰ স্থগিত।","unit":"কইন"},gu:{"loading":"હાલની પુરસ્કાર રકમ ચકાસાઈ રહી છે.","missing":"હાલની પુરસ્કાર રકમ ચકાસી શકાઈ નથી.","paused":"માસિક રીચાર્જ પુરસ્કાર સ્થગિત છે.","unit":"કૉઇન"},te:{"loading":"ప్రస్తుత రివార్డ్ మొత్తాలు పరిశీలిస్తున్నారు.","missing":"ప్రస్తుత రివార్డ్ మొత్తాలు నిర్ధారించలేకపోయాం.","paused":"నెలవారీ రీఛార్జ్ రివార్డ్ నిలిపివేయబడింది.","unit":"కాయిన్లు"},mai:{"loading":"वर्तमान रिवॉर्ड रकम जाँचल जा रहल अछि।","missing":"वर्तमान रिवॉर्ड रकम सत्यापित नहि भऽ सकल।","paused":"मासिक रिचार्ज रिवॉर्ड रोकल अछि।","unit":"कॉइन"},mr:{"loading":"सध्याची बक्षीस रक्कम तपासत आहोत.","missing":"सध्याची बक्षीस रक्कम पडताळता आली नाही.","paused":"मासिक रिचार्ज बक्षीस स्थगित आहे.","unit":"कॉइन"},kn:{"loading":"ಪ್ರಸ್ತುತ ಬಹುಮಾನ ಮೊತ್ತಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ.","missing":"ಪ್ರಸ್ತುತ ಬಹುಮಾನ ಮೊತ್ತಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗಲಿಲ್ಲ.","paused":"ಮಾಸಿಕ ರೀಚಾರ್ಜ್ ಬಹುಮಾನವನ್ನು ತಾತ್ಕಾಲಿಕವಾಗಿ ನಿಲ್ಲಿಸಲಾಗಿದೆ.","unit":"ಕಾಯಿನ್‌ಗಳು"},or:{"loading":"ବର୍ତ୍ତମାନ ପୁରସ୍କାର ପରିମାଣ ଯାଞ୍ଚ ହେଉଛି।","missing":"ବର୍ତ୍ତମାନ ପୁରସ୍କାର ପରିମାଣ ଯାଞ୍ଚ ହୋଇପାରିଲା ନାହିଁ।","paused":"ମାସିକ ରିଚାର୍ଜ ପୁରସ୍କାର ସ୍ଥଗିତ।","unit":"କଏନ୍"},fa:{"loading":"مبلغ جوایز فعلی در حال بررسی است.","missing":"مبلغ جایزه فعلی تأیید نشد.","paused":"جایزه شارژ ماهانه متوقف است.","unit":"سکه"},kok:{"loading":"सद्याची इनाम रकम तपासता.","missing":"सद्याची इनाम रकम तपासूंक शकले ना.","paused":"म्हयन्याचें रिचार्ज इनाम थांबयलां.","unit":"कॉइन"},sw:{"loading":"Tunathibitisha kiasi cha sasa cha zawadi.","missing":"Kiasi cha sasa cha zawadi hakikuweza kuthibitishwa.","paused":"Zawadi za ujazaji wa kila mwezi zimesitishwa.","unit":"Sarafu"},sd:{"loading":"موجوده انعامي رقمن جي جاچ ٿي رهي آهي.","missing":"موجوده انعامي رقمن جي تصديق نه ٿي سگهي.","paused":"مهيني وار ريچارج انعام روڪيل آهي.","unit":"ڪوئن"},zh:{"loading":"正在核验当前奖励金额。","missing":"无法核验当前奖励金额。","paused":"月度充值奖励已暂停。","unit":"金币"},doi:{"loading":"मजूदा रिवॉर्ड रकम जांची जा करदी ऐ।","missing":"मजूदा रिवॉर्ड रकम सत्यापित नेईं होई सकी।","paused":"म्हीने दा रिचार्ज रिवॉर्ड रोकिआ गेआ ऐ।","unit":"कॉइन"},pt:{"loading":"A verificar os valores atuais das recompensas.","missing":"Não foi possível verificar os valores atuais das recompensas.","paused":"A recompensa mensal de carregamento está pausada.","unit":"Moedas"},ko:{"loading":"현재 보상 금액을 확인하는 중입니다.","missing":"현재 보상 금액을 확인할 수 없습니다.","paused":"월간 충전 보상이 일시 중지되었습니다.","unit":"코인"},it:{"loading":"Verifica degli importi attuali delle ricompense.","missing":"Impossibile verificare gli importi attuali delle ricompense.","paused":"Ricompensa ricarica mensile in pausa.","unit":"monete"},nl:{"loading":"Actuele beloningsbedragen worden gecontroleerd.","missing":"Actuele beloningsbedragen konden niet worden geverifieerd.","paused":"Maandelijkse opwaardeerbeloning onderbroken.","unit":"munten"},pl:{"loading":"Sprawdzanie aktualnych kwot nagród.","missing":"Nie udało się zweryfikować aktualnych kwot nagród.","paused":"Nagroda za miesięczne doładowanie wstrzymana.","unit":"monet"},sv:{"loading":"Kontrollerar aktuellt belöningsbelopp.","missing":"Aktuellt belöningsbelopp kunde inte verifieras.","paused":"Månatlig påfyllningsbelöning är pausad.","unit":"mynt"},da:{"loading":"Kontrollerer de aktuelle belønningsbeløb.","missing":"De aktuelle belønningsbeløb kunne ikke verificeres.","paused":"Månedlige optankningsbelønninger er sat på pause.","unit":"Mønter"},nb:{"loading":"Kontrollerer gjeldende belønningsbeløp.","missing":"Gjeldende belønningsbeløp kunne ikke verifiseres.","paused":"Månedlig påfyllingsbelønning er satt på pause.","unit":"mynter"},ms:{"loading":"Menyemak amaun ganjaran semasa.","missing":"Amaun ganjaran semasa tidak dapat disahkan.","paused":"Ganjaran tambah nilai bulanan dijeda.","unit":"Syiling"},th:{"loading":"กำลังตรวจสอบจำนวนรางวัลปัจจุบัน","missing":"ไม่สามารถตรวจสอบจำนวนรางวัลปัจจุบันได้","paused":"รางวัลเติมเงินรายเดือนหยุดชั่วคราว","unit":"คอยน์"},vi:{"loading":"Đang kiểm tra số tiền thưởng hiện tại.","missing":"Không thể xác minh số tiền thưởng hiện tại.","paused":"Phần thưởng nạp hằng tháng đang tạm dừng.","unit":"coin"},de:{"loading":"Aktuelle Prämienbeträge werden geprüft.","missing":"Aktuelle Prämienbeträge konnten nicht verifiziert werden.","paused":"Die monatliche Aufladeprämie ist pausiert.","unit":"Coins"},fi:{"loading":"Tarkistetaan nykyisiä palkintosummia.","missing":"Nykyisiä palkintosummia ei voitu vahvistaa.","paused":"Kuukausittainen latauspalkinto on keskeytetty.","unit":"Kolikkoa"},el:{"loading":"Γίνεται έλεγχος ποσών τρεχουσών ανταμοιβών.","missing":"Δεν ήταν δυνατό να επαληθευτούν τα τρέχοντα ποσά ανταμοιβών.","paused":"Η μηνιαία ανταμοιβή φόρτισης έχει ανασταλεί.","unit":"νομίσματα"},ro:{"loading":"Se verifică valorile actuale ale recompenselor.","missing":"Valorile actuale ale recompenselor nu au putut fi verificate.","paused":"Recompensa de reîncărcare lunară este suspendată.","unit":"monede"},he:{"loading":"מתבצעת בדיקה של סכומי התגמולים הנוכחיים.","missing":"לא ניתן היה לאמת את סכומי התגמולים הנוכחיים.","paused":"תגמול הטעינה החודשי מושהה.","unit":"מטבעות"},uk:{"loading":"Перевіряємо поточні суми винагород.","missing":"Не вдалося перевірити поточні суми винагород.","paused":"Винагороду за місячне поповнення призупинено.","unit":"монет"},cs:{"loading":"Ověřují se aktuální částky odměn.","missing":"Aktuální částky odměn se nepodařilo ověřit.","paused":"Měsíční odměna za dobití je pozastavena.","unit":"mincí"}};
const locale=s=>['hi','ar','ur','bn','ru','id','ne','tr','es','fr','ja','fil','pa','ml','bho','ta','as','gu','te','mai','mr','kn','or','fa','kok','sw','sd','zh','doi','pt','ko','it','nl','pl','sv','da','nb','ms','th','vi','de','fi','el','ro','he','uk','cs'].includes(s)?s:'en';
const number=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
const integer=v=>number.format(BigInt(v));
const usd=s=>{const c=BigInt(s),r=c%100n;return '$'+integer(c/100n)+(r?'.'+String(r).padStart(2,'0'):'');};
// Exact decimal millions, never rounded; retain full numeric accessible labels.
export function formatMonthlyRewardCoins(s){
 const n=BigInt(s);if(n<1000000n)return integer(n);
 const remainder=String(n%1000000n).padStart(6,'0').replace(/0+$/,'');
 return integer(n/1000000n)+(remainder?'.'+remainder:'')+'M';
}
function rangeText(rows,language,fmt){
 if(!rows?.length)return '';
 const l=locale(language),first=fmt(rows[0].targetCoins),last=fmt(rows.at(-1).targetCoins);
 return first+(first===last?'':'–'+last)+' '+locales[l].unit;
}
export function monthlyRechargeRange(rows,language='en'){return rangeText(rows,language,formatMonthlyRewardCoins);}
export function fullMonthlyRechargeRange(rows,language='en'){return rangeText(rows,language,integer);}
// Both visible amount surfaces come from the same validated response.
export function renderMonthlyRechargePublic(doc,snapshot,{language=doc.documentElement.lang,loading=false,now=Date.now()}={}){
 const range=doc.getElementById('monthly-recharge-public-range'),table=doc.getElementById('monthly-recharge-public-table'),status=doc.getElementById('monthly-recharge-public-status');
 const body=table?.querySelector('tbody');if(!range||!table||!status||!body)return;
 const l=locale(language),copy=locales[l],safe=validateMonthlyRechargePublicSnapshot(snapshot,now);
 const active=safe?.state==='active',message=loading&&!safe?copy.loading:safe?.state==='paused'?copy.paused:copy.missing;
 if(!active){range.textContent=message;range.removeAttribute('aria-label');range.removeAttribute('title');status.textContent=message;status.hidden=false;table.hidden=true;body.replaceChildren();return;}
 range.textContent=monthlyRechargeRange(safe.tiers,l);const full=fullMonthlyRechargeRange(safe.tiers,l);range.setAttribute('aria-label',full);range.setAttribute('title',full);status.hidden=true;status.textContent='';
 const rows=safe.tiers.map(row=>{const tr=doc.createElement('tr'),th=doc.createElement('th'),td=doc.createElement('td');th.scope='row';th.textContent=usd(row.thresholdUsdCents);td.textContent=formatMonthlyRewardCoins(row.targetCoins);const amount=integer(row.targetCoins)+' '+copy.unit;td.setAttribute('aria-label',amount);td.setAttribute('title',amount);tr.append(th,td);return tr;});
 body.replaceChildren(...rows);table.hidden=false;
}
export function mountMonthlyRechargePublic(doc,win,{now=Date.now,read=readMonthlyRechargePublicSnapshot}={}){
 const card=doc.getElementById('monthly-recharge-public-range'),directory=doc.getElementById('policy-reward-ranking')||doc.getElementById('policy-rewards');
 if(!card||!directory||!doc.getElementById('monthly-recharge-public-table')||!doc.getElementById('monthly-recharge-public-status'))return;
 let snapshot=null,loading=false,timer=null,expiryTimer=null,request=0,disposed=false,viewing=false;
 const render=()=>renderMonthlyRechargePublic(doc,snapshot,{loading,now:now()});
 const clearPoll=()=>{if(timer!==null){win.clearTimeout(timer);timer=null;}};
 const clearExpiry=()=>{if(expiryTimer!==null){win.clearTimeout(expiryTimer);expiryTimer=null;}};
 const clear=()=>{clearPoll();clearExpiry();};
 const armExpiry=()=>{clearExpiry();if(!snapshot)return;const ttl=epoch(snapshot.validUntil)-now();expiryTimer=win.setTimeout(()=>{expiryTimer=null;render();},Math.max(0,ttl));};
 // Policy Hub already owns the route registry. Only the monthly detail is visible while its policy is open; don't guess from a hash prefix.
 const activeRoute=()=>doc.visibilityState!=='hidden'&&win.location.hash!=='#policy-reward-follow'&&Boolean(win.location.hash==='#policy-all'||directory.getClientRects?.().length||(!doc.getElementById('policy-reward-ranking')&&card.getClientRects?.().length));
 const schedule=()=>{
  clearPoll();if(!activeRoute()||disposed)return;
  timer=win.setTimeout(()=>{timer=null;refresh();},REFRESH_INTERVAL);
 };
 const refresh=async()=>{
  if(!activeRoute()||disposed)return;clearPoll();const id=++request;loading=true;render();
  let value=null;try{value=await read(win,undefined,now);}catch{}
  if(disposed||id!==request||!activeRoute())return;
  snapshot=validateMonthlyRechargePublicSnapshot(value,now());loading=false;render();armExpiry();schedule();
 };
 const route=()=>{
  // Stop background refresh when the monthly detail closes; reopening rechecks.
  if(!activeRoute()){if(!viewing)return;viewing=false;request++;clear();loading=false;snapshot=null;render();return;}
  if(viewing)return;viewing=true;snapshot=null;clearExpiry();refresh();
 };
 const observer=typeof win.MutationObserver==='function'?new win.MutationObserver(()=>{render();route();}):null;
 observer?.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 observer?.observe(directory,{attributes:true,attributeFilter:['class']});
 win.addEventListener('hashchange',route);doc.addEventListener('visibilitychange',route);
 render();route();
 return ()=>{disposed=true;request++;clear();observer?.disconnect();win.removeEventListener('hashchange',route);doc.removeEventListener('visibilitychange',route);};
}
if(typeof document!=='undefined')mountMonthlyRechargePublic(document,window);

