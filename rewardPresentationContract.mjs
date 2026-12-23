export const fieldSpecs=Object.freeze({
 banner_asset:'asset',banner_size:'size',banner_fit:'fit',background_asset:'asset',background_size:'size',background_fit:'fit',frame_asset:'asset',frame_size:'size',frame_fit:'fit',
 color_background:'color',color_text:'color',color_accent:'color',color_border:'color',button_color:'color',button_text_color:'color',button_label:'label',button_radius:'radius',button_size:'buttonSize',button_style:'buttonStyle',numbering_enabled:'bool',numbering_color:'color',numbering_size:'numberSize',numbering_style:'numberStyle'
});
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const code=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
export const presentationCategory=x=>typeof x==='string'&&/^(ranking|reward):[a-z][a-z0-9_]{1,63}$/.test(x)&&!['room_default','default_room','room_theme_default','room_background_default'].includes(x.split(':')[1]);
const revision=x=>typeof x==='string'&&/^(0|[1-9]\d{0,18})$/.test(x)&&BigInt(x)<9223372036854775807n;
export function validPresentationField(field,value){
 const kind=fieldSpecs[field];if(!kind)return false;if(value===null)return true;
 switch(kind){
 case'asset':return exact(value,['source','code'])&&value.source==='catalogue'&&code(value.code)||field!=='frame_asset'&&exact(value,['source','id'])&&['ops_banner','campaign_banner'].includes(value.source)&&uuid(value.id);
 case'size':return exact(value,['width','height'])&&int(value.width,64,4096)&&int(value.height,64,4096)&&value.width<=value.height*8&&value.height<=value.width*8;
 case'buttonSize':return exact(value,['width','height'])&&int(value.width,44,640)&&int(value.height,44,240);
 case'fit':return ['contain','cover'].includes(value);
 case'color':return typeof value==='string'&&/^#[0-9a-fA-F]{6}$/.test(value);
 case'label':return typeof value==='string'&&value.trim().length>=1&&value.trim().length<=40&&!/[\u0000-\u001f\u007f<>]/.test(value);
 case'radius':return int(value,0,48);
 case'numberSize':return int(value,10,48);
 case'buttonStyle':return ['filled','outline','soft'].includes(value);
 case'numberStyle':return ['plain','top','ordinal'].includes(value);
 case'bool':return typeof value==='boolean';
 default:return false;
 }
}
export function verifyPresentationDraft(r,{actor,lane,category}){
 if(!uuid(actor)||!['production','staging'].includes(lane)||!presentationCategory(category)||r?.actor_id!==actor||r.environment!==lane||r.category!==category||r.status!=='presentation_draft_only'||r.activation_available!==false||typeof r.existing_ranking_program!=='boolean'||!Array.isArray(r.fields)||r.fields.length>Object.keys(fieldSpecs).length)return null;
 const seen=new Set();const ok=r.fields.every(x=>exact(x,['field','revision','value','reference_ready'])&&revision(x.revision)&&x.revision!=='0'&&!seen.has(x.field)&&!!seen.add(x.field)&&validPresentationField(x.field,x.value)&&typeof x.reference_ready==='boolean');
 return ok?r:null;
}
export function currentField(d,field){return d.fields.find(x=>x.field===field)||{field,revision:'0',value:null,reference_ready:true};}
export function fieldSaveArgs(d,field,value,reason,id){
 const old=currentField(d,field);if(!validPresentationField(field,value)||typeof reason!=='string'||reason.trim().length<5||reason.trim().length>250||!uuid(id)||sameValue(old.value,value))throw Error('Choose a changed valid presentation field and audit reason.');
 return {p_category:d.category,p_field:field,p_expected_revision:old.revision,p_value:value,p_reason:reason.trim(),p_request_id:id};
}
function canonical(x){if(Array.isArray(x))return x.map(canonical);if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]));return x;}
const sameValue=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
export function verifyPresentationFieldReceipt(before,args,receipt,after){
 const next=(BigInt(args.p_expected_revision)+1n).toString(),actual=currentField(after,args.p_field);
 if(receipt?.actor_id!==before.actor_id||receipt.environment!==before.environment||receipt.category!==before.category||receipt.field!==args.p_field||receipt.revision!==next||receipt.request_id!==args.p_request_id||receipt.status!=='presentation_draft_only'||typeof receipt.idempotent!=='boolean'||!sameValue(receipt.value,args.p_value)||actual.revision!==next||!sameValue(actual.value,args.p_value))throw Error('Exact presentation field receipt missing');
 // Other fields may concurrently change: never overwrite or revert them; render fresh independent revisions.
 return after;
}
// Owner-only PREVIEW schema: never use a draft to render active public/app reward screens.
export function previewPresentationFields(d,base,{ownerPreview,category}){
 if(ownerPreview!==true||d?.status!=='presentation_draft_only'||d.activation_available!==false||category!==d.category||!presentationCategory(category)||!base||typeof base!=='object')return null;
 const out={...base};
 for(const row of d.fields)if(validPresentationField(row.field,row.value)&&row.value!==null&&row.reference_ready===true)out[row.field]=row.value;
 return Object.freeze({previewOnly:true,category,fields:Object.freeze(out),rewardRulesUnchanged:true});
}
