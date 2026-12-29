// Existing Founder payment channel editor: display-only command, no provider or payment admission.
const keys=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(v=>Object.hasOwn(x,v));
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const revision=x=>Number.isSafeInteger(x)&&x>=1;
const row=x=>keys(x,['id','channelRevision','presentationRevision','visible'])&&uuid(x.id)&&revision(x.channelRevision)&&(x.presentationRevision===null||revision(x.presentationRevision))&&typeof x.visible==='boolean'&&(!x.visible||x.presentationRevision!==null);
export function validateSellerPresentationRead(r,actor,environment,channels){
 if(!keys(r,['schema','environment','actor_id','rows','paymentAdmitted'])||r.schema!=='funnyroom.coin-seller.presentation.held.v1'||r.environment!==environment||r.actor_id!==actor||r.paymentAdmitted!==false||!Array.isArray(r.rows)||new Set(r.rows.map(x=>x.id)).size!==r.rows.length||!r.rows.every(row)||!Array.isArray(channels)||r.rows.length!==channels.length||channels.some(c=>!r.rows.some(x=>x.id===c.id&&x.channelRevision===c.revision)))throw Error('Verified display setup unavailable.');
 return r;
}
export function sellerPresentationCommand({environment,channel,display,visible,requestId}){
 if(!['staging','production'].includes(environment)||!channel||channel.state==='archived'||channel.enabled!==false||!row(display)||display.id!==channel.id||display.channelRevision!==channel.revision||typeof visible!=='boolean'||!uuid(requestId))throw Error('Reload the exact private method before editing display.');
 return {p_environment:environment,p_id:channel.id,p_expected_channel_revision:channel.revision,p_expected_presentation_revision:display.presentationRevision,p_request_id:requestId,p_visible:visible};
}
export function verifySellerPresentationSave(result,fresh,p,actor,environment,channels){
 const r=validateSellerPresentationRead(fresh,actor,environment,channels),x=result?.row===undefined?null:result.row;
 const stored=r.rows.find(v=>v.id===p.p_id);
 if(!keys(result,['schema','environment','actor_id','request_id','row','paymentAdmitted'])||result.schema!=='funnyroom.coin-seller.presentation-command.held.v1'||result.environment!==environment||result.actor_id!==actor||result.request_id!==p.p_request_id||result.paymentAdmitted!==false||!row(x)||x.id!==p.p_id||x.channelRevision!==p.p_expected_channel_revision||x.presentationRevision!==(p.p_expected_presentation_revision??0)+1||x.visible!==p.p_visible||!stored||Object.keys(x).some(k=>stored[k]!==x[k]))throw Error('Display update not verified; reload.');
 return r;
}
