const PUBLIC_ORIGIN='https://officialavora.github.io',PATH='/funny-room-owner-panel/download/';
export const PUBLIC_WINDOWS_URL='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/load_public_rank_reward_windows_v1';
const PUBLIC_KEY='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ',MAX_AGE=60000;
const programs=['room_weekly','cp_weekly','family_monthly'];
const modes=['daily','weekly','fifteen_days','monthly','custom'],legacyModes=['daily','weekly','monthly'],keys=['active','managed','state','mode','period_start','period_end'];
const exact=(v,fields)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===fields.length&&fields.every(k=>Object.hasOwn(v,k));
const date=v=>typeof v==='string'&&/^[0-9]{4}-[0-9]{2}-[0-9]{2}T/.test(v)?Date.parse(v):NaN;
const language=v=>['hi','ar','ur','bn','ru','id','ne','tr','es'].includes(v)?v:'en';
export function validatePublicRankWindows(v,now=Date.now()){
 if(!exact(v,['schema','environment','observed_at','programs'])||v.schema!==1||v.environment!=='production'||!exact(v.programs,programs))return null;
 const observed=date(v.observed_at);if(!Number.isFinite(observed)||observed>now+3000||now-observed>MAX_AGE)return null;
 for(const key of programs){
  const p=v.programs[key];if(!exact(p,keys)||typeof p.active!=='boolean'||typeof p.managed!=='boolean'||!modes.includes(p.mode))return null;
  if(p.state==='held_no_next_schedule'){
   if(!p.managed||p.mode!=='custom'||p.period_start!==null||p.period_end!==null)return null;
   continue;
  }
  if(p.state==='legacy'?(p.managed||!legacyModes.includes(p.mode)):p.state==='scheduled'?!p.managed:true)return null;
  const start=date(p.period_start),end=date(p.period_end);
  if(!Number.isFinite(start)||!Number.isFinite(end)||start>observed||end<=observed||end<=now)return null;
  if(p.mode==='daily'&&end-start!==86400000||p.mode==='weekly'&&end-start!==604800000||p.mode==='fifteen_days'&&end-start!==1296000000)return null;
 }
 return Object.freeze({...v,programs:Object.freeze(Object.fromEntries(programs.map(k=>[k,Object.freeze({...v.programs[k]})])))});
}
const W={
en:{checking:'Checking the current reward period…',missing:'The current reward period could not be verified. No active timing is shown.',off:'This reward program is currently off.',held:'No new reward period is currently scheduled.',prefix:'Current reward period:',modes:{daily:'Daily',weekly:'Weekly (7 days)',fifteen_days:'15 days',monthly:'Monthly',custom:'Custom'}},
hi:{checking:'मौजूदा रिवॉर्ड अवधि जाँची जा रही है…',missing:'मौजूदा रिवॉर्ड अवधि सत्यापित नहीं हुई। अभी सक्रिय समय नहीं दिखाया जा रहा।',off:'यह रिवॉर्ड कार्यक्रम अभी बंद है।',held:'अभी नई रिवॉर्ड अवधि निर्धारित नहीं है।',prefix:'मौजूदा रिवॉर्ड अवधि:',modes:{daily:'दैनिक',weekly:'साप्ताहिक (7 दिन)',fifteen_days:'15 दिन',monthly:'मासिक',custom:'कस्टम'}},
ar:{checking:'جارٍ التحقق من فترة المكافآت الحالية…',missing:'تعذر التحقق من فترة المكافآت الحالية. لا يُعرض وقت فعّال.',off:'برنامج المكافآت متوقف حاليًا.',held:'لا توجد فترة مكافآت جديدة محددة حاليًا.',prefix:'فترة المكافآت الحالية:',modes:{daily:'يومي',weekly:'أسبوعي (7 أيام)',fifteen_days:'15 يومًا',monthly:'شهري',custom:'مخصص'}}
,ur:{"checking":"موجودہ انعامی مدت کی جانچ ہو رہی ہے…","missing":"موجودہ انعامی مدت کی تصدیق نہیں ہو سکی۔ کوئی فعال وقت نہیں دکھایا گیا۔","off":"یہ انعامی پروگرام فی الحال بند ہے۔","held":"کوئی نئی انعامی مدت مقرر نہیں۔","prefix":"موجودہ انعامی مدت:","modes":{"daily":"روزانہ","weekly":"ہفتہ وار (7 دن)","fifteen_days":"15 دن","monthly":"ماہانہ","custom":"مخصوص"}},bn:{"checking":"বর্তমান পুরস্কার মেয়াদ যাচাই করা হচ্ছে…","missing":"বর্তমান পুরস্কার মেয়াদ যাচাই করা যায়নি। সক্রিয় সময় দেখানো হচ্ছে না।","off":"এই পুরস্কার প্রোগ্রাম বর্তমানে বন্ধ।","held":"বর্তমানে কোনো নতুন পুরস্কার মেয়াদ নির্ধারিত নেই।","prefix":"বর্তমান পুরস্কার মেয়াদ:","modes":{"daily":"দৈনিক","weekly":"সাপ্তাহিক (7 দিন)","fifteen_days":"15 দিন","monthly":"মাসিক","custom":"কাস্টম"}},ru:{"checking":"Проверяем текущий период награды…","missing":"Не удалось проверить текущий период награды. Активные сроки не показаны.","off":"Эта программа наград сейчас отключена.","held":"Новый период награды пока не назначен.","prefix":"Текущий период награды:","modes":{"daily":"Ежедневно","weekly":"Еженедельно (7 дней)","fifteen_days":"15 дней","monthly":"Ежемесячно","custom":"Настраиваемый период"}},id:{"checking":"Memeriksa periode hadiah saat ini…","missing":"Periode hadiah saat ini tidak dapat diverifikasi. Tidak ada waktu aktif yang ditampilkan.","off":"Program hadiah ini saat ini nonaktif.","held":"Belum ada periode hadiah baru yang dijadwalkan.","prefix":"Periode hadiah saat ini:","modes":{"daily":"Harian","weekly":"Mingguan (7 hari)","fifteen_days":"15 hari","monthly":"Bulanan","custom":"Khusus"}},ne:{"checking":"हालको पुरस्कार अवधि जाँच हुँदैछ…","missing":"हालको पुरस्कार अवधि पुष्टि गर्न सकिएन। कुनै सक्रिय समय देखाइएको छैन।","off":"यो पुरस्कार कार्यक्रम हाल बन्द छ।","held":"हाल कुनै नयाँ पुरस्कार अवधि तोकिएको छैन।","prefix":"हालको पुरस्कार अवधि:","modes":{"daily":"दैनिक","weekly":"साप्ताहिक (7 दिन)","fifteen_days":"15 दिन","monthly":"मासिक","custom":"अनुकूलित"}},tr:{"checking":"Mevcut ödül dönemi kontrol ediliyor…","missing":"Mevcut ödül dönemi doğrulanamadı. Etkin süre gösterilmiyor.","off":"Bu ödül programı şu anda kapalı.","held":"Şu anda yeni bir ödül dönemi planlanmamış.","prefix":"Mevcut ödül dönemi:","modes":{"daily":"Günlük","weekly":"Haftalık (7 gün)","fifteen_days":"15 gün","monthly":"Aylık","custom":"Özel dönem"}},es:{"checking":"Se está comprobando el período actual de recompensa…","missing":"No se pudo verificar el período actual de recompensa. No se muestran plazos activos.","off":"Este programa de recompensas está desactivado actualmente.","held":"No se ha programado un nuevo período de recompensa.","prefix":"Período actual de recompensa:","modes":{"daily":"Diario","weekly":"Semanal (7 días)","fifteen_days":"15 días","monthly":"Mensual","custom":"Período personalizado"}}};
export function publicRankWindowText(snapshot,program,locale='en',now=Date.now()){
 const l=language(locale),w=W[l],safe=validatePublicRankWindows(snapshot,now);
 if(!safe||!programs.includes(program))return w.missing;
 const p=safe.programs[program];if(!p.active)return w.off;if(p.state==='held_no_next_schedule')return w.held;
 return w.prefix+' '+w.modes[p.mode]+'.';
}
export async function readPublicRankWindows(doc,win,fetcher=win.fetch?.bind(win),now=Date.now){
 if(typeof fetcher!=='function')return null;
 try{
  const here=new URL(win.location.href),page=here.protocol==='about:'?new URL(doc.baseURI):here;if(page.origin!==PUBLIC_ORIGIN||![PATH,PATH+'index.html'].includes(page.pathname)||page.username||page.password)return null;
  const opts={method:'GET',mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',headers:{Accept:'application/json',apikey:PUBLIC_KEY}};if(typeof win.AbortSignal?.timeout==='function')opts.signal=win.AbortSignal.timeout(8000);
  const r=await fetcher(PUBLIC_WINDOWS_URL,opts);if(!r?.ok||r.redirected||(r.url&&r.url!==PUBLIC_WINDOWS_URL)||!/^application\/json(?:\s*;|$)/i.test(r.headers?.get('content-type')??''))return null;
  const raw=await r.text();return typeof raw==='string'&&raw.length<=8192?validatePublicRankWindows(JSON.parse(raw),now()):null;
 }catch{return null;}
}
export function mountPublicRankWindows(doc,win,{read=readPublicRankWindows,now=Date.now}={}){
 const ids={room_weekly:'policy-room-rewards',cp_weekly:'policy-reward-cp',family_monthly:'policy-reward-family'};const mounts=programs.map(k=>({program:k,detail:doc.getElementById(ids[k]),label:doc.getElementById('rank-window-'+k)})).filter(x=>x.detail&&x.label);if(mounts.length!==3)return false;
 let snapshot=null,serial=0,timer=null,expiry=null,loading=false;
 const visible=()=>doc.visibilityState!=='hidden'&&mounts.some(x=>!!x.detail.getClientRects().length);
 const render=()=>{const l=language(doc.documentElement.lang);for(const x of mounts)x.label.textContent=loading&&!snapshot?W[l].checking:publicRankWindowText(snapshot,x.program,l,now());};
 const stop=()=>{if(timer!==null)win.clearTimeout(timer);if(expiry!==null)win.clearTimeout(expiry);timer=expiry=null;};
 async function refresh(){if(!visible())return;stop();const id=++serial;loading=true;render();const r=await read(doc,win,undefined,now);if(id!==serial||!visible())return;snapshot=validatePublicRankWindows(r,now());loading=false;render();if(snapshot){const ends=programs.map(k=>date(snapshot.programs[k].period_end)).filter(Number.isFinite);expiry=win.setTimeout(render,Math.max(0,Math.min(date(snapshot.observed_at)+MAX_AGE,...ends)-now()+10));}timer=win.setTimeout(refresh,30000);}
 function route(){if(visible())void refresh();else{serial++;stop();snapshot=null;loading=false;render();}}
 doc.getElementById('policy-language')?.addEventListener('change',render);win.addEventListener('hashchange',route);doc.addEventListener('visibilitychange',route);win.addEventListener('pagehide',()=>{serial++;stop();snapshot=null;loading=false;render();});route();return true;
}
if(typeof document!=='undefined')mountPublicRankWindows(document,window);

