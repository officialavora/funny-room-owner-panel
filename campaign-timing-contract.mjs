// One-off timing helpers, no schedule store or payout logic.
export const TIMING_CHOICES=Object.freeze([['weekly','7 days'],['fifteen','15 days'],['monthly','1 calendar month'],['custom','Custom dates']]);
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
const ISO=/^(20\d\d)-(0[1-9]|1[0-2])-([0-2]\d|3[01])T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.(\d{1,6}))?)?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;
export const laneForOrigin=url=>({'https://zspcgyhchaqpiyujyxqp.supabase.co':'production','https://supaxsiylqysvzutwjrw.supabase.co':'staging'})[String(url??'').replace(/\/$/,'')]??null;
export function parseExplicitTime(value){
 if(typeof value!=='string')return NaN;
 const m=ISO.exec(value.trim());if(!m)return NaN;
 const [y,month,day,h,min,s]=m.slice(1,7).map(v=>Number(v??0));
 const check=new Date(Date.UTC(y,month-1,day,h,min,s));
 if(check.getUTCFullYear()!==y||check.getUTCMonth()!==month-1||check.getUTCDate()!==day||check.getUTCHours()!==h||check.getUTCMinutes()!==min||check.getUTCSeconds()!==s)return NaN;
 const t=Date.parse(value.trim());return Number.isFinite(t)?t:NaN;
}
const RIYADH=10800000,DAY=86400000;
export function presetEnd(start,mode){
 const x=parseExplicitTime(start);if(!Number.isFinite(x))throw Error('Enter a valid explicit start time (ISO with timezone).');
 if(mode==='weekly'||mode==='fifteen')return new Date(x+(mode==='weekly'?7:15)*DAY).toISOString();
 if(mode!=='monthly')throw Error('Choose a one-off duration or enter custom dates.');
 const d=new Date(x+RIYADH),y=d.getUTCFullYear(),m=d.getUTCMonth(),day=d.getUTCDate();
 const max=new Date(Date.UTC(y,m+2,0)).getUTCDate();
 return new Date(Date.UTC(y,m+1,Math.min(day,max),d.getUTCHours(),d.getUTCMinutes(),d.getUTCSeconds(),d.getUTCMilliseconds())-RIYADH).toISOString();
}
export function riyadhLocalPresetEnd(start,mode){
 if(typeof start!=='string'||!/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(start))throw Error('Choose a valid Riyadh start date first.');
 const end=presetEnd(start+':00+03:00',mode);return new Date(Date.parse(end)+RIYADH).toISOString().slice(0,16);
}
const fields=['starts_at','ends_at','claim_starts_at','claim_ends_at'];
const micros=v=>{const t=parseExplicitTime(v),m=typeof v==='string'?ISO.exec(v.trim()):null;return Number.isFinite(t)&&m?BigInt(t)*1000n+BigInt((m[7]||'').padEnd(6,'0').slice(3)):null;};
const equalTime=(a,b)=>a==null||a===''?b==null||b==='':micros(a)!==null&&micros(a)===micros(b);
export function campaignTimingContext(detail,id,actor){
 const c=detail?.campaign;
 if(!uuid(actor)||detail.actor!==actor||!uuid(id)||c?.id!==id||typeof c.title!=='string'||!['draft','active','paused','ended','archived'].includes(c.status)||!Number.isFinite(parseExplicitTime(c.updated_at))||!Number.isFinite(parseExplicitTime(c.starts_at))||!Number.isFinite(parseExplicitTime(c.ends_at))||!Array.isArray(detail.versions)||!detail.versions.every(v=>uuid(v.id)&&Number.isSafeInteger(v.version_no)&&v.version_no>0&&v.snapshot&&typeof v.snapshot.status==='string'))throw Error('Exact campaign detail unavailable. Reload before editing.');
 for(const k of ['claim_starts_at','claim_ends_at'])if(c[k]!==null&&!Number.isFinite(parseExplicitTime(c[k])))throw Error('Unverified claim timing');
 const version=Math.max(0,...detail.versions.map(v=>v.version_no));if(version>=2147483647)throw Error('Campaign version requires review.');
 const fixed=c.config?.variant==='fixed_monthly_recharge_delta_v1';
 const editable=!fixed&&c.status==='draft'&&detail.versions.every(v=>v.snapshot.status==='draft')&&!(Number(detail.metrics?.claimed??0)>0);
 return {campaign:c,actor,version,editable,fixed};
}
export function prepareCampaignTiming(ctx,values,reason,requestId,now=Date.now()){
 if(!ctx?.editable||!uuid(requestId)||typeof reason!=='string'||reason.trim().length<5||reason.trim().length>250)throw Error('Choose an unpublished campaign and enter a 5–250 character audit reason.');
 const row=ctx.campaign,out={};for(const k of fields){const raw=typeof values[k]==='string'?values[k].trim():values[k];if((k==='claim_starts_at'||k==='claim_ends_at')&&(raw===null||raw===''))out[k]=null;else if(!Number.isFinite(parseExplicitTime(raw)))throw Error('Enter explicit ISO dates with timezone, or blank optional claim dates.');else out[k]=raw;}
 const start=parseExplicitTime(out.starts_at),end=parseExplicitTime(out.ends_at);
 if(start<now||end<=start)throw Error('Choose a future start before the end.');
 if(out.claim_starts_at&&out.claim_ends_at&&parseExplicitTime(out.claim_ends_at)<=parseExplicitTime(out.claim_starts_at))throw Error('Claim end must follow claim start.');
 if(fields.every(k=>equalTime(out[k],row[k])))throw Error('Timing is unchanged.');
 return {p_campaign:row.id,p_expected_version:ctx.version,p_expected_updated_at:row.updated_at,p_starts_at:out.starts_at,p_ends_at:out.ends_at,p_claim_starts_at:out.claim_starts_at,p_claim_ends_at:out.claim_ends_at,p_reason:reason.trim(),p_request_id:requestId};
}
const omitTiming=new Set([...fields,'updated_at','updated_by']);
const ordered=v=>Array.isArray(v)?v.map(ordered):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,ordered(v[k])])):v;
const other=o=>ordered(Object.fromEntries(Object.entries(o).filter(([k])=>!omitTiming.has(k))));
export function verifyCampaignTimingSave(ctx,args,receipt,detail,lane){
 if(!['production','staging'].includes(lane)||receipt?.actor_id!==ctx.actor||receipt.environment!==lane||receipt.campaign_id!==ctx.campaign.id||receipt.request_id!==args.p_request_id||receipt.version_id!==args.p_request_id||receipt.version_no!==ctx.version+1||receipt.status!=='draft'||typeof receipt.idempotent!=='boolean'||!Number.isFinite(parseExplicitTime(receipt.updated_at)))throw Error('Timing receipt unverified.');
 const after=campaignTimingContext(detail,ctx.campaign.id,ctx.actor);
 if(!after.editable||after.version!==ctx.version+1||!detail.versions.some(v=>v.id===args.p_request_id&&v.version_no===after.version)||!fields.every(k=>equalTime(receipt[k],args['p_'+k])&&equalTime(after.campaign[k],args['p_'+k]))||!equalTime(after.campaign.updated_at,receipt.updated_at)||JSON.stringify(other(after.campaign))!==JSON.stringify(other(ctx.campaign)))throw Error('Timing readback or preserved campaign fields differ.');
 return after;
}
