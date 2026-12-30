// Production public-approved Host personal attendance reference only; no user/Founder session.
export const HOST_ATTENDANCE_PUBLIC_URL='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_public_host_attendance_reference_v1';
const PUBLIC_KEY='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ';
const BASE=['schema','environment','scope','timezone','observedAt','validUntil','periodStart','periodEnd','publicApproved','state'];
const OFF=[...BASE,'timeRequirementEnabled','referenceDayMinutes','tiers','roomScope','muteScope'];
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const monthStart=t=>{const d=new Date(t+10800000);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)-10800000;};
const monthEnd=t=>{const d=new Date(t+10800000);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)-10800000;};
export function decodeHostAttendanceReference(raw,now=Date.now()){
 if(!raw||raw.schema!=='fr.host-attendance-reference.public.v1'||raw.environment!=='production'||raw.scope!=='global_monthly_reference'||raw.timezone!=='Asia/Riyadh'||raw.publicApproved!==true||!['off','unavailable'].includes(raw.state))return null;
 const [at,until,start,end]=[raw.observedAt,raw.validUntil,raw.periodStart,raw.periodEnd].map(Date.parse);
 if(![at,until,start,end,now].every(Number.isFinite)||at>now+3000||now-at>60000||until<=now||until<=at||until>at+60000||start!==monthStart(at)||end!==monthEnd(at)||until>end||at<start||at>=end)return null;
 if(raw.state==='unavailable')return exact(raw,BASE)?{state:'unavailable',validUntil:until}:null;
 if(!exact(raw,OFF)||raw.timeRequirementEnabled!==false||raw.roomScope!==null||raw.muteScope!==null||!integer(raw.referenceDayMinutes,1,1440)||!Array.isArray(raw.tiers)||raw.tiers.length!==20||raw.tiers.some((r,i)=>!exact(r,['tier','referenceDays'])||r.tier!==i+1||!integer(r.referenceDays,0,31)))return null;
 const groups=[];for(const r of raw.tiers){let previous=groups.at(-1);if(previous&&previous.days===r.referenceDays)previous.to=r.tier;else groups.push({from:r.tier,to:r.tier,days:r.referenceDays});}
 return {state:'off',validUntil:until,referenceDayMinutes:raw.referenceDayMinutes,groups};
}
export async function readHostAttendanceReference(win=globalThis,fetcher=win.fetch?.bind(win),now=Date.now()){
 if(typeof fetcher!=='function')return null;try{const opts={method:'GET',mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',headers:{Accept:'application/json',apikey:PUBLIC_KEY}};if(typeof win.AbortSignal?.timeout==='function')opts.signal=win.AbortSignal.timeout(8000);const r=await fetcher(HOST_ATTENDANCE_PUBLIC_URL,opts);if(!r?.ok||r.redirected||r.url!==HOST_ATTENDANCE_PUBLIC_URL||!/^application\/json(?:\s*;|$)/i.test(r.headers?.get('content-type')??''))return null;const s=await r.text();if(typeof s!=='string'||new TextEncoder().encode(s).length>16384)return null;return decodeHostAttendanceReference(JSON.parse(s),now);}catch{return null;}
}
const copy={
 en:['Host personal attendance','OFF — no minimum days or hours required for the current policy. Personal activity reference only; team totals are separate.','Current attendance reference could not be verified. No requirement is stated.','Reference per day','Tier'],
 hi:['होस्ट की व्यक्तिगत उपस्थिति','बंद — वर्तमान नीति में न्यूनतम दिन या घंटे अनिवार्य नहीं हैं। यह केवल व्यक्तिगत गतिविधि का संदर्भ है; टीम की गणना अलग है।','वर्तमान उपस्थिति संदर्भ सत्यापित नहीं हुआ। कोई अनिवार्य शर्त नहीं बताई जा रही है।','प्रतिदिन संदर्भ','स्तर'],
 ar:['الحضور الشخصي للمضيف','متوقف — لا حد إلزامي للأيام أو الساعات في السياسة الحالية. مرجع للنشاط الشخصي فقط؛ إحصاءات الفريق منفصلة.','تعذر التحقق من مرجع الحضور الحالي. لا تُذكر متطلبات.','مرجع يومي','الشريحة'],
 ur:['ہوسٹ کی ذاتی حاضری','بند — موجودہ پالیسی میں کم از کم دن یا گھنٹے لازم نہیں۔ صرف ذاتی سرگرمی کا حوالہ؛ ٹیم کا حساب الگ ہے۔','موجودہ حاضری کا حوالہ تصدیق نہیں ہوا۔ کوئی شرط بیان نہیں کی گئی۔','روزانہ حوالہ','درجہ'],
 bn:['হোস্টের ব্যক্তিগত উপস্থিতি','বন্ধ — বর্তমান নীতিতে ন্যূনতম দিন বা ঘণ্টা বাধ্যতামূলক নয়। শুধু ব্যক্তিগত কার্যকলাপের রেফারেন্স; দলের হিসাব আলাদা।','বর্তমান উপস্থিতির রেফারেন্স যাচাই হয়নি। কোনো শর্ত বলা হচ্ছে না।','দৈনিক রেফারেন্স','স্তর'],
 ru:['Личная активность хоста','ВЫКЛ — текущая политика не требует минимальных дней или часов. Только справочная личная активность; показатели команды отдельно.','Текущие условия активности не подтверждены. Требования не указаны.','Справочно в день','Уровень'],
 id:['Kehadiran pribadi Host','NONAKTIF — kebijakan saat ini tidak mewajibkan minimum hari atau jam. Hanya referensi aktivitas pribadi; statistik tim terpisah.','Referensi kehadiran belum terverifikasi. Tidak ada syarat yang dinyatakan.','Referensi per hari','Tingkat'],
 es:['Asistencia personal del anfitrión','DESACTIVADA — la política actual no exige días u horas mínimos. Referencia de actividad personal; los totales del equipo son independientes.','No se pudo verificar la referencia actual de asistencia. No se indica ningún requisito.','Referencia diaria','Nivel'],
 fr:['Présence personnelle de l’hôte','DÉSACTIVÉE — aucun minimum de jours ou d’heures dans la politique actuelle. Référence individuelle uniquement ; les totaux d’équipe sont distincts.','La référence actuelle de présence n’a pas été vérifiée. Aucune exigence indiquée.','Référence quotidienne','Niveau'],
 tr:['Sunucunun kişisel katılımı','KAPALI — mevcut kuralda asgari gün veya saat şartı yoktur. Yalnızca kişisel etkinlik referansıdır; ekip toplamları ayrıdır.','Güncel katılım referansı doğrulanamadı. Şart belirtilmiyor.','Günlük referans','Kademe'],
 pt:['Presença pessoal do anfitrião','DESATIVADA — a política atual não exige dias nem horas mínimos. Referência individual; totais da equipe são separados.','A referência de presença não foi verificada. Nenhum requisito é informado.','Referência diária','Nível'],
 zh:['主持人个人出勤','关闭 — 当前政策不要求最低工作天数或小时数。仅供个人活动参考；团队统计独立。','无法验证当前出勤参考。不显示任何要求。','每日参考','等级'],
 ja:['ホスト個人の出勤','オフ — 現行ポリシーでは最低日数・時間数は必須ではありません。個人活動の参考のみで、チーム集計は別です。','現在の出勤基準を確認できません。要件は表示しません。','1日あたりの参考','レベル'],
 ko:['호스트 개인 출석','꺼짐 — 현재 정책에는 최소 일수 또는 시간 요건이 없습니다. 개인 활동 참고용이며 팀 집계와 별개입니다.','현재 출석 참고 정보를 확인하지 못했습니다. 요건을 표시하지 않습니다.','일일 참고','단계']
};
const locale=doc=>String(doc.documentElement?.lang||'en').toLowerCase().split('-')[0];
const unit=(lang,n,u)=>{try{return new Intl.NumberFormat(lang,{style:'unit',unit:u,unitDisplay:'long',maximumFractionDigits:2}).format(n);}catch{return new Intl.NumberFormat('en',{style:'unit',unit:u,unitDisplay:'long',maximumFractionDigits:2}).format(n);}};
export function renderHostAttendanceReference(root,data,now=Date.now()){
 const doc=root.ownerDocument,lang=locale(doc),c=copy[lang]||copy.en,el=(tag,text)=>{const x=doc.createElement(tag);x.textContent=text;return x;};const block=el('div','');block.lang=copy[lang]?lang:'en';block.dir=['ar','ur','fa','sd','he'].includes(block.lang)?'rtl':'ltr';block.append(el('h4',c[0]));if(data?.state!=='off'||data.validUntil<=now){const p=el('p',c[2]);p.setAttribute('role','status');block.append(p);root.replaceChildren(block);return;}
 const status=el('p',c[1]);status.setAttribute('role','status');block.append(status);const reference=data.referenceDayMinutes%60===0?unit(lang,data.referenceDayMinutes/60,'hour'):unit(lang,data.referenceDayMinutes,'minute');block.append(el('p',c[3]+': '+reference+' · '+data.groups.map(g=>c[4]+' '+g.from+(g.to===g.from?'':'–'+g.to)+': '+unit(lang,g.days,'day')).join(' · ')));root.replaceChildren(block);
}
export function mountHostAttendanceReference(win=globalThis,doc=win.document){
 const root=doc?.getElementById('host-attendance-reference-public');if(!root)return;let data=null,seq=0,timer=null,expiry=null;const render=()=>renderHostAttendanceReference(root,data);const cancel=()=>{clearTimeout(timer);clearTimeout(expiry);timer=expiry=null;};const active=()=>doc.visibilityState!=='hidden'&&(!win.location?.hash||win.location.hash==='#policy-host'||win.location.hash==='#policy'||win.location.hash==='#policies');
 async function refresh(){cancel();const id=++seq;if(!active()){data=null;render();return;}const value=await readHostAttendanceReference(win);if(id!==seq)return;data=value;render();if(value)expiry=setTimeout(()=>{if(id===seq){data=null;render();}},Math.max(0,value.validUntil-Date.now()));timer=setTimeout(refresh,45000);}
 const observer=typeof win.MutationObserver==='function'?new win.MutationObserver(render):null;observer?.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});win.addEventListener('hashchange',refresh);doc.addEventListener('visibilitychange',refresh);void refresh();return ()=>{seq++;cancel();observer?.disconnect();win.removeEventListener('hashchange',refresh);doc.removeEventListener('visibilitychange',refresh);};
}
if(typeof window!=='undefined'&&window.document)mountHostAttendanceReference(window,window.document);
