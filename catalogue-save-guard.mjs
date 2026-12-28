// Existing catalogue writes only: no hard delete, no new financial or permission surface.
// A tab-local, actor/lane scoped journal persists across navigation/reload. Unknown
// results remain blocked pending independent review; this is NOT server idempotency.
const lanes=new Set(['https://supaxsiylqysvzutwjrw.supabase.co','https://zspcgyhchaqpiyujyxqp.supabase.co']);
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
const canonical=v=>v&&typeof v==='object'?Array.isArray(v)?v.map(canonical):Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
// Match PostgreSQL btrim(text) and left(text,n): ASCII space and Unicode code points.
const trim=(v,fallback=null,max=Infinity)=>[...String(v??'').replace(/^ +| +$/g,'')].slice(0,max).join('')||fallback;
const integer=(a,b)=>typeof a==='number'&&Number.isSafeInteger(a)||typeof a==='string'&&/^\d+$/.test(a)?String(a)===String(b):false;
export function activeEditLabel(active,kind=''){return 'Edit'+(kind?' '+kind:'')+' / '+(active?'archive':'restore');}
export function giftReceiptMatches(r,p,old){
 return !!(r&&uuid(r.id)&&typeof r.slug==='string'&&r.slug.length>0&&Number.isInteger(r.policy_version)&&r.policy_version===(old?old.policy_version+1:1)&&(!old||r.id===old.id&&r.slug===old.slug)&&
 r.name===trim(p.name,null,80)&&r.category===trim(p.category,'standard',30)&&r.asset_key===trim(p.asset_key,'🎁')&&r.effect_kind===trim(p.effect_kind,'standard',40)&&
 (r.effect_asset_url??null)===trim(p.effect_asset_url)&&(r.sound_url??null)===trim(p.sound_url)&&
 ['coin_price','diamond_value','effect_duration_ms','custom_combo_max','sort_order','min_vip_level'].every(k=>integer(r[k],p[k]))&&
 ['active','featured','allow_custom_combo'].every(k=>r[k]===p[k])&&equal(r.combo_quantities,p.combo_quantities));
}
export function propReceiptMatches(r,p){
 return !!(r&&r.code===p.code&&r.kind===p.kind&&r.name===trim(p.name,null,80)&&r.tier===trim(p.tier,'standard',30)&&
 (r.asset_url??null)===trim(p.asset_url)&&(r.sound_url??null)===trim(p.sound_url)&&(r.sound_key??null)===trim(p.sound_key)&&equal(r.visual,p.visual)&&
 ['price_coins','duration_days','sort_order'].every(k=>integer(r[k],p[k]))&&r.active===p.active&&r.purchasable===p.purchasable);
}
export function setReceiptMatches(r,p){
 return !!(r&&r.code===p.code&&r.name===trim(p.name)&&r.category===p.category&&r.official===(p.official||['official','role'].includes(p.category))&&r.active===p.active&&integer(r.sort_order,p.sort_order));
}
export function setReadbackMatches(r,p,items){return !!(r&&setReceiptMatches(r.set,p)&&Array.isArray(r.items)&&equal([...r.items].sort(),[...items].sort())&&typeof r.revision==='string'&&/^[0-9a-f]{32}$/i.test(r.revision));}
const knownRejection=e=>['42501','22023','40001','23505','23514','P0002','P0001'].includes(e?.code);
const unknown=()=>Error('Save outcome unconfirmed. Refresh and independently verify the existing catalogue record before another save. Do not repeat this operation.');
export async function catalogueWriteJournal({client,isCurrent,storage=globalThis.sessionStorage}){
 if(!lanes.has(client?.supabaseUrl)||typeof isCurrent!=='function'||!isCurrent()||!storage)throw Error('Verified catalogue save session unavailable.');
 const auth=async()=>{const a=await client.auth.getSession();if(a.error||!uuid(a.data?.session?.user?.id)||!isCurrent())throw Error('Catalogue session changed. Reopen the editor.');return a.data.session.user.id;};
 const actor=await auth(),prefix='funnyroom:catalogue-save:'+client.supabaseUrl+':'+actor+':';
 const key=(kind,id)=>{if(!['gift','prop','set'].includes(kind)||typeof id!=='string'||!/^[A-Za-z0-9_-]{1,120}$/.test(id))throw Error('Invalid catalogue key');return prefix+kind+':'+id;};
 const assertAvailable=(kind,id)=>{if(!isCurrent())throw Error('Catalogue session changed.');if(storage.getItem(key(kind,id))!==null)throw unknown();};
 const run=async(kind,id,write,verify)=>{
  if(typeof write!=='function'||typeof verify!=='function'||await auth()!==actor)throw Error('Catalogue session changed.');
  const k=key(kind,id);assertAvailable(kind,id);storage.setItem(k,'unconfirmed');if(storage.getItem(k)!=='unconfirmed')throw Error('Catalogue recovery journal unavailable; save not started.');
  let receipt,dispatched=false;
  try{if(!isCurrent())throw Error('Catalogue session changed.');dispatched=true;receipt=await write();}
  catch(e){if(!dispatched||knownRejection(e)){storage.removeItem(k);throw e;}throw unknown();}
  // The write may have committed even if the session/readback failed. Never retry it.
  try{if(await auth()!==actor||!await verify(receipt)||!isCurrent())throw unknown();storage.removeItem(k);if(storage.getItem(k)!==null)throw unknown();return receipt;}catch{throw unknown();}
 };
 return Object.freeze({assertAvailable,run});
}
