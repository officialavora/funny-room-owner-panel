const ORIGIN='https://officialavora.github.io',PATH='/funny-room-owner-panel/download/';
export const SVIP_CATALOG_URL='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_svip_reward_catalog_public_v1';
export const SVIP_WAVE_URL='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/load_svip_mic_wave_public_catalog_v1';
const KEY='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ';
// Original assets must never be exposed on the public policy page.
const kinds=['badge','frame','entry','medal','mic_wave'];
// The server mints this exact content-addressed path only while the current catalogue source still matches.
export function approvedPreview(url,kind,code){
 if(typeof url!=='string'||typeof code!=='string'||!/^[A-Za-z0-9_-]{1,120}$/.test(code)||!['badge','frame','entry','medal','mic_wave'].includes(kind)||url.length>500)return null;
 const prefix=ORIGIN+PATH+'assets/svip-preview/'+code+'-';if(!url.startsWith(prefix))return null;
 const tail=url.slice(prefix.length);if(!/^[0-9a-f]{12}-preview\.(mp4|webp)$/.test(tail))return null;
 if(kind==='entry'&&!tail.endsWith('.mp4'))return null;
 return url;
}
export function getSafeDerivative(tier,kind,code,url){if(!Number.isInteger(tier)||tier<1||tier>1000)return null;const safe=approvedPreview(url,kind,code);return safe?Object.freeze({url:safe,type:safe.endsWith('.mp4')?'video/mp4':'image/webp'}):null;}
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const coins=s=>typeof s==='string'&&/^(0|[1-9]\d{0,15})$/.test(s)&&BigInt(s)<=9007199254740991n;
const lang=s=>['hi','ar','ur','bn','ru','id','ne','tr','es'].includes(s)?s:'en';
const copy={
en:{loading:'Checking the current SVIP catalogue.',missing:'Current SVIP catalogue could not be verified. Reopen this policy to check.',summary:'SVIP Rewards · active tier benefits and duration.',tier:'SVIP',days:'days',medal:'Medal',play:'Play preview',pause:'Pause preview',badge:'Identity badge',frame:'Profile frame',entry:'Entrance effect',mic_wave:'Mic speaking wave',view:'View',hide:'Close preview',unavailable:'Preview unavailable',notConfigured:'Not configured for this tier',dailyOff:'Daily Coin reward: OFF',dailyOn:'Configured daily Coin reward:',purchaseOff:'Purchase Coin reward: None',purchaseOn:'Configured purchase Coin reward:',coin:'Coins',note:'Protected, reduced-resolution previews only. Original files are not provided on this public page.'},
hi:{loading:'मौजूदा SVIP कैटलॉग जाँचा जा रहा है।',missing:'मौजूदा SVIP कैटलॉग सत्यापित नहीं हुआ। पॉलिसी दोबारा खोलें।',summary:'SVIP रिवॉर्ड्स · सक्रिय स्तर के लाभ और अवधि।',tier:'SVIP',days:'दिन',medal:'मेडल',play:'प्रीव्यू चलाएं',pause:'प्रीव्यू रोकें',badge:'पहचान बैज',frame:'प्रोफ़ाइल फ़्रेम',entry:'एंट्री इफ़ेक्ट',mic_wave:'माइक की बोलने वाली तरंग',view:'देखें',hide:'प्रीव्यू बंद करें',unavailable:'प्रीव्यू उपलब्ध नहीं',notConfigured:'इस स्तर में सेट नहीं',dailyOff:'डेली कॉइन रिवॉर्ड: बंद',dailyOn:'सेट किया गया डेली कॉइन रिवॉर्ड:',purchaseOff:'खरीद कॉइन रिवॉर्ड: नहीं',purchaseOn:'सेट किया गया खरीद कॉइन रिवॉर्ड:',coin:'कॉइन',note:'सिर्फ़ सुरक्षित, कम रिज़ॉल्यूशन वाले प्रीव्यू। मूल फ़ाइलें इस सार्वजनिक पेज पर उपलब्ध नहीं हैं।'},
ar:{loading:'جارٍ التحقق من كتالوج SVIP الحالي.',missing:'تعذّر التحقق من كتالوج SVIP الحالي. أعد فتح السياسة.',summary:'مكافآت SVIP · المزايا النشطة والمدة لكل مستوى.',tier:'SVIP',days:'يومًا',medal:'ميدالية',play:'تشغيل المعاينة',pause:'إيقاف مؤقت',badge:'شارة الهوية',frame:'إطار الملف الشخصي',entry:'تأثير الدخول',mic_wave:'موجة الميكروفون أثناء التحدث',view:'عرض',hide:'إغلاق المعاينة',unavailable:'المعاينة غير متوفرة',notConfigured:'غير مفعّل لهذا المستوى',dailyOff:'مكافأة العملات اليومية: متوقفة',dailyOn:'مكافأة العملات اليومية المحددة:',purchaseOff:'مكافأة شراء العملات: لا توجد',purchaseOn:'مكافأة شراء العملات المحددة:',coin:'عملات',note:'معاينات محمية منخفضة الدقة فقط. لا تُتاح الملفات الأصلية على هذه الصفحة العامة.'}
,ur:{"loading":"موجودہ SVIP کیٹلاگ کی جانچ ہو رہی ہے۔","missing":"موجودہ SVIP کیٹلاگ کی تصدیق نہیں ہو سکی۔ دوبارہ پالیسی کھول کر دیکھیں۔","summary":"SVIP انعامات · فعال درجات کے فوائد اور مدت۔","tier":"SVIP","days":"دن","medal":"میڈل","play":"پری ویو چلائیں","pause":"پری ویو روکیں","badge":"شناختی بیج","frame":"پروفائل فریم","entry":"داخلے کا ایفیکٹ","mic_wave":"مائک پر بولنے کی لہر","view":"دیکھیں","hide":"پری ویو بند کریں","unavailable":"پری ویو دستیاب نہیں","notConfigured":"اس درجے کے لیے مقرر نہیں","dailyOff":"روزانہ کوائن انعام: بند","dailyOn":"مقرر روزانہ کوائن انعام:","purchaseOff":"خریداری کا کوائن انعام: نہیں","purchaseOn":"مقرر خریداری کوائن انعام:","coin":"کوائن","note":"صرف محفوظ کم ریزولوشن پری ویوز دستیاب ہیں۔ اصل فائلیں اس عوامی صفحے پر فراہم نہیں کی جاتیں۔"},bn:{"loading":"বর্তমান SVIP ক্যাটালগ যাচাই করা হচ্ছে।","missing":"বর্তমান SVIP ক্যাটালগ যাচাই করা যায়নি। নীতিটি পুনরায় খুলুন।","summary":"SVIP পুরস্কার · সক্রিয় স্তরের সুবিধা ও মেয়াদ।","tier":"SVIP","days":"দিন","medal":"মেডেল","play":"প্রিভিউ চালান","pause":"প্রিভিউ বিরতি দিন","badge":"পরিচয় ব্যাজ","frame":"প্রোফাইল ফ্রেম","entry":"প্রবেশের ইফেক্ট","mic_wave":"মাইকে কথা বলার তরঙ্গ","view":"দেখুন","hide":"প্রিভিউ বন্ধ করুন","unavailable":"প্রিভিউ উপলভ্য নয়","notConfigured":"এই স্তরে সেট করা নেই","dailyOff":"দৈনিক কয়েন পুরস্কার: বন্ধ","dailyOn":"নির্ধারিত দৈনিক কয়েন পুরস্কার:","purchaseOff":"ক্রয়ের কয়েন পুরস্কার: নেই","purchaseOn":"নির্ধারিত ক্রয়ের কয়েন পুরস্কার:","coin":"কয়েন","note":"শুধু সুরক্ষিত, কম রেজোলিউশনের প্রিভিউ। মূল ফাইল এই পাবলিক পৃষ্ঠায় দেওয়া হয় না।"},ru:{"loading":"Проверяем текущий каталог SVIP.","missing":"Не удалось проверить текущий каталог SVIP. Откройте правила повторно.","summary":"Награды SVIP · активные преимущества уровней и сроки.","tier":"SVIP","days":"дней","medal":"Медаль","play":"Воспроизвести превью","pause":"Приостановить превью","badge":"Значок профиля","frame":"Рамка профиля","entry":"Эффект входа","mic_wave":"Волна речи в микрофоне","view":"Посмотреть","hide":"Закрыть превью","unavailable":"Превью недоступно","notConfigured":"Не настроено для этого уровня","dailyOff":"Ежедневная награда монетами: отключена","dailyOn":"Настроенная ежедневная награда монетами:","purchaseOff":"Награда за покупку монетами: отсутствует","purchaseOn":"Настроенная награда за покупку:","coin":"монет","note":"Только защищённые превью в низком разрешении. Исходные файлы на этой публичной странице не выдаются."},id:{"loading":"Memeriksa katalog SVIP saat ini.","missing":"Katalog SVIP saat ini tidak dapat diverifikasi. Buka kembali kebijakan ini.","summary":"Hadiah SVIP · manfaat aktif dan durasi setiap tingkat.","tier":"SVIP","days":"hari","medal":"Medali","play":"Putar pratinjau","pause":"Jeda pratinjau","badge":"Lencana identitas","frame":"Bingkai profil","entry":"Efek masuk","mic_wave":"Gelombang mikrofon saat berbicara","view":"Lihat","hide":"Tutup pratinjau","unavailable":"Pratinjau tidak tersedia","notConfigured":"Tidak diatur untuk tingkat ini","dailyOff":"Hadiah Koin harian: NONAKTIF","dailyOn":"Hadiah Koin harian yang ditetapkan:","purchaseOff":"Hadiah Koin pembelian: tidak ada","purchaseOn":"Hadiah Koin pembelian yang ditetapkan:","coin":"Koin","note":"Hanya pratinjau terlindungi dengan resolusi rendah. File asli tidak disediakan di halaman publik ini."},ne:{"loading":"हालको SVIP सूची जाँच हुँदैछ।","missing":"हालको SVIP सूची पुष्टि गर्न सकिएन। नीति फेरि खोल्नुहोस्।","summary":"SVIP पुरस्कारहरू · सक्रिय तहका लाभ र अवधि।","tier":"SVIP","days":"दिन","medal":"मेडल","play":"पूर्वावलोकन चलाउनुहोस्","pause":"पूर्वावलोकन रोक्नुहोस्","badge":"पहिचान ब्याज","frame":"प्रोफाइल फ्रेम","entry":"प्रवेश इफेक्ट","mic_wave":"माइकमा बोल्दाको तरङ्ग","view":"हेर्नुहोस्","hide":"पूर्वावलोकन बन्द गर्नुहोस्","unavailable":"पूर्वावलोकन उपलब्ध छैन","notConfigured":"यस तहका लागि सेट गरिएको छैन","dailyOff":"दैनिक कोइन पुरस्कार: बन्द","dailyOn":"तोकिएको दैनिक कोइन पुरस्कार:","purchaseOff":"खरिद कोइन पुरस्कार: छैन","purchaseOn":"तोकिएको खरिद कोइन पुरस्कार:","coin":"कोइन","note":"सुरक्षित कम रिजोलुसनका पूर्वावलोकन मात्र। मूल फाइलहरू यस सार्वजनिक पृष्ठमा दिइँदैनन्।"},tr:{"loading":"Mevcut SVIP kataloğu kontrol ediliyor.","missing":"Mevcut SVIP kataloğu doğrulanamadı. Politikayı tekrar açın.","summary":"SVIP ödülleri · etkin seviye avantajları ve süreleri.","tier":"SVIP","days":"gün","medal":"Madalya","play":"Önizlemeyi oynat","pause":"Önizlemeyi duraklat","badge":"Kimlik rozeti","frame":"Profil çerçevesi","entry":"Giriş efekti","mic_wave":"Mikrofon konuşma dalgası","view":"Görüntüle","hide":"Önizlemeyi kapat","unavailable":"Önizleme kullanılamıyor","notConfigured":"Bu seviyede yapılandırılmamış","dailyOff":"Günlük jeton ödülü: kapalı","dailyOn":"Yapılandırılmış günlük jeton ödülü:","purchaseOff":"Satın alma jeton ödülü: yok","purchaseOn":"Yapılandırılmış satın alma ödülü:","coin":"jeton","note":"Yalnızca korumalı, düşük çözünürlüklü önizleme. Orijinal dosyalar bu genel sayfada paylaşılmaz."},es:{"loading":"Se está comprobando el catálogo actual de SVIP.","missing":"No se pudo verificar el catálogo actual de SVIP. Vuelve a abrir la política.","summary":"Recompensas SVIP · ventajas activas de nivel y duración.","tier":"SVIP","days":"días","medal":"Medalla","play":"Reproducir vista previa","pause":"Pausar vista previa","badge":"Insignia de identidad","frame":"Marco de perfil","entry":"Efecto de entrada","mic_wave":"Onda de voz del micrófono","view":"Ver","hide":"Cerrar vista previa","unavailable":"Vista previa no disponible","notConfigured":"No configurado en este nivel","dailyOff":"Recompensa diaria en monedas: desactivada","dailyOn":"Recompensa diaria en monedas configurada:","purchaseOff":"Recompensa de compra en monedas: ninguna","purchaseOn":"Recompensa de compra en monedas configurada:","coin":"monedas","note":"Solo vistas previas protegidas de baja resolución. Los archivos originales no se proporcionan en esta página pública."}};
export function validateSvipCatalog(v,now=Date.now()){
 if(!exact(v,['schema','environment','checkedAt','tiers'])||v.schema!=='funnyroom.svip-rewards.public.v1'||v.environment!=='production'||!Number.isFinite(Date.parse(v.checkedAt))||Date.parse(v.checkedAt)>now+3000||now-Date.parse(v.checkedAt)>60000||!Array.isArray(v.tiers)||v.tiers.length>50)return null;
 let previous=0;const rows=[];
 for(const t of v.tiers){if(!exact(t,['tier','title','days','dailyEnabled','dailyCoins','purchaseCoins','assets'])||!Number.isSafeInteger(t.tier)||t.tier<=previous||t.tier>1000||typeof t.title!=='string'||t.title.length>100||!Number.isSafeInteger(t.days)||t.days<1||t.days>3650||typeof t.dailyEnabled!=='boolean'||!coins(t.dailyCoins)||!coins(t.purchaseCoins)||!Array.isArray(t.assets)||t.assets.length>30)return null;previous=t.tier;
 const seen=new Set(),assets=[];for(const a of t.assets){if(!exact(a,['kind','code','title','previewUrl'])||!kinds.includes(a.kind)||typeof a.code!=='string'||!/^[A-Za-z0-9_-]{1,120}$/.test(a.code)||seen.has(a.code)||typeof a.title!=='string'||a.title.length>120||!(a.previewUrl===null||typeof a.previewUrl==='string'))return null;seen.add(a.code);assets.push(Object.freeze({...a,previewUrl:approvedPreview(a.previewUrl,a.kind,a.code)}));}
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
 const byTier=new Map();for(const x of waves){if(!exact(x,['tier','kind','code','title','asset_url'])||!Number.isSafeInteger(x.tier)||x.tier<1||x.tier>10||x.kind!=='mic_wave'||x.code!=='svip_mic_wave_'+x.tier||typeof x.title!=='string'||x.title.length>120||!(x.asset_url===null||typeof x.asset_url==='string')||byTier.has(x.tier))return catalog;byTier.set(x.tier,{kind:'mic_wave',code:x.code,title:x.title,previewUrl:approvedPreview(x.asset_url,'mic_wave',x.code)});}
 return validateSvipCatalog({...catalog,tiers:catalog.tiers.map(t=>({...t,assets:[...t.assets.filter(a=>a.kind!=='mic_wave'),...(byTier.has(t.tier)?[byTier.get(t.tier)]:[])]}))},now())||catalog;
 }catch{return catalog;}
 }catch{return null;}
}
// Every server-confirmed active tier is listed, even when its asset slots are not yet configured.
export function publicVisibleTiers(safe){return safe.tiers.map(t=>({...t,assets:t.assets}));}
export function renderSvipCatalog(doc,snapshot,{loading=false,now=Date.now()}={}){
 const host=doc.getElementById('svip-catalogue-list'),status=doc.getElementById('svip-catalogue-status'),summary=doc.getElementById('svip-catalogue-summary');if(!host||!status||!summary)return;
 const l=lang(doc.documentElement.lang),w=copy[l],safe=validateSvipCatalog(snapshot,now);
 summary.textContent=w.summary;
 host.replaceChildren();if(!safe){status.textContent=loading?w.loading:w.missing;return;}status.textContent='';
 const el=(tag,s='',className='')=>{const n=doc.createElement(tag);if(s)n.textContent=s;if(className)n.className=className;return n;};
 for(const tier of publicVisibleTiers(safe)){
  const card=el('article','','svip-tier-card'),heading=el('h5',w.tier+' '+tier.tier+' · '+tier.days+' '+w.days);
  card.append(heading);
  for(const kind of kinds){
   const rows=tier.assets.filter(x=>x.kind===kind);
   if(!rows.length)continue;
   for(const a of rows){const row=el('div','','svip-asset-row'),label=el('div','','svip-asset-label');
    label.append(el('strong',w[kind]),el('small',a.title,'svip-asset-name'));row.append(label);card.append(row);
    const asset=getSafeDerivative(tier.tier,a.kind,a.code,a.previewUrl);
    if(!asset){row.append(el('span',w.unavailable,'svip-unavailable'));continue;}
    const button=el('button',w.view,'svip-view'),preview=el('div','','svip-media-preview');button.type='button';button.setAttribute('aria-expanded','false');preview.hidden=true;
    const noSave=e=>{e.preventDefault();};preview.addEventListener('contextmenu',noSave);preview.addEventListener('dragstart',noSave);preview.style.webkitTouchCallout='none';preview.style.userSelect='none';
    button.onclick=()=>{
     if(!preview.hidden){preview.querySelector('video')?.pause();preview.replaceChildren();preview.hidden=true;button.textContent=w.view;button.setAttribute('aria-expanded','false');return;}
     const video=asset.type==='video/mp4',media=el(video?'video':'img');media.draggable=false;media.referrerPolicy='no-referrer';media.style.pointerEvents='none';media.style.webkitTouchCallout='none';media.style.userSelect='none';
     media.addEventListener('contextmenu',noSave);media.addEventListener('dragstart',noSave);media.src=asset.url;
     let play;
     if(video){media.controls=false;media.playsInline=true;media.muted=true;media.preload='metadata';media.disablePictureInPicture=true;media.disableRemotePlayback=true;media.setAttribute('controlsList','nodownload noremoteplayback nofullscreen');media.setAttribute('aria-label',a.title);play=el('button',w.play,'svip-view');play.type='button';play.onclick=async()=>{if(media.paused){try{await media.play();play.textContent=w.pause;}catch{play.textContent=w.play;}}else{media.pause();play.textContent=w.play;}};media.addEventListener('ended',()=>{play.textContent=w.play;});}
     else{media.alt=a.title;media.loading='lazy';}
     media.onerror=()=>{preview.replaceChildren(el('p',w.unavailable));};preview.replaceChildren(...(play?[media,play]:[media]));preview.hidden=false;button.textContent=w.hide;button.setAttribute('aria-expanded','true');
    };row.append(button);card.append(preview);
   }
  }
  if(!tier.assets.length)card.append(el('p',w.notConfigured,'svip-tier-note'));
  if(tier.dailyEnabled&&tier.dailyCoins!=='0')card.append(el('p',w.dailyOn+' '+tier.dailyCoins+' '+w.coin,'svip-tier-note'));
  if(tier.purchaseCoins!=='0')card.append(el('p',w.purchaseOn+' '+tier.purchaseCoins+' '+w.coin,'svip-tier-note'));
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

