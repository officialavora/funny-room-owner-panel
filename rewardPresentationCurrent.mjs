import {fieldSpecs,presentationCategory,validPresentationField} from './rewardPresentationContract.mjs';
const origins={production:'https://zspcgyhchaqpiyujyxqp.supabase.co',staging:'https://supaxsiylqysvzutwjrw.supabase.co'};
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const rev=x=>typeof x==='string'&&/^[1-9]\d{0,18}$/.test(x);
const ts=x=>typeof x==='string'?Date.parse(x):NaN;
export const presentationLane=client=>Object.entries(origins).find(([,origin])=>String(client?.supabaseUrl||'').replace(/\/$/,'')===origin)?.[0]||null;
export function officialPublishedImage(url,lane){try{const x=new URL(url);return x.origin===origins[lane]&&x.protocol==='https:'&&!x.username&&!x.password&&!x.search&&!x.hash&&x.pathname.startsWith('/storage/v1/object/public/')&&/\.(png|jpe?g|webp|gif)$/i.test(x.pathname);}catch{return false;}}
export function verifyCurrentPresentation(v,{lane,category,now=Date.now()}){
 if(!['production','staging'].includes(lane)||!presentationCategory(category)||!exact(v,['schema','environment','category','checked_at','valid_until','state','fields','slots'])||v.schema!=='funnyroom.reward-presentation.current.v2'||v.environment!==lane||v.category!==category||!['original_defaults','published'].includes(v.state)||!Array.isArray(v.fields)||!Array.isArray(v.slots)||v.slots.length>100||v.fields.length>Object.keys(fieldSpecs).length)return null;
 const checked=ts(v.checked_at),valid=ts(v.valid_until);if(!Number.isFinite(checked)||!Number.isFinite(valid)||checked>now+3000||valid<=now||valid-checked>60000||valid<=checked)return null;
 const fields=new Set();for(const f of v.fields){if(!exact(f,['field','revision','value'])||!rev(f.revision)||fields.has(f.field)||!fieldSpecs[f.field]||f.value===null||!(fieldSpecs[f.field]==='asset'?officialPublishedImage(f.value,lane):validPresentationField(f.field,f.value)))return null;fields.add(f.field);}
 const slots=new Set();for(const s of v.slots){if(!exact(s,['slot_id','role','url','size','fit'])||!uuid(s.slot_id)||slots.has(s.slot_id)||!['banner','background','frame','visual'].includes(s.role)||!officialPublishedImage(s.url,lane)||!validPresentationField('banner_size',s.size)||s.size===null||!validPresentationField('banner_fit',s.fit)||s.fit===null)return null;slots.add(s.slot_id);}
 if((v.state==='original_defaults')!==(v.fields.length===0&&v.slots.length===0))return null;
 return v;
}
// Shared renderer layout: exact measured aspect, responsive flow, no absolute positions or empty slots.
export function presentationSlotFlow(slots,availableWidth){
 if(!Array.isArray(slots)||!Number.isFinite(availableWidth)||availableWidth<=0)return [];
 return slots.flatMap(s=>{if(!s?.url||!s.size||!validPresentationField('banner_size',s.size)||!['contain','cover'].includes(s.fit))return [];const width=Math.min(availableWidth,s.size.width);return [{id:s.slot_id,role:s.role,url:s.url,width,height:width*s.size.height/s.size.width,aspectRatio:s.size.width/s.size.height,fit:s.fit}];});
}
export function applyCurrentPresentation(v,base,ctx){
 const verified=verifyCurrentPresentation(v,ctx);if(!verified||verified.state==='original_defaults')return {fields:base,slots:[],usingOriginal:true};
 const result={...base};for(const f of verified.fields)result[f.field]=f.value;
 return {fields:result,slots:verified.slots,usingOriginal:false};
}
