import {sellerSetupSessionId} from './owner-coin-seller-setup-proposal.mjs?v=20261225-held-5a6acd6e4473';
import {sellerDestinationChoices,sellerDestinationIsQr,validateSellerPrivateDestination,decodeSellerPrivateQr} from './owner-coin-seller-destination-input.mjs?v=20261229-private-destination-1a5d1cf5ead3';
import {validateSellerPresentationRead,sellerPresentationCommand,verifySellerPresentationSave} from './owner-coin-seller-presentation-held.mjs?v=20261229-display-only-3f46b18c1d12';
const origins={staging:'https://supaxsiylqysvzutwjrw.supabase.co',production:'https://zspcgyhchaqpiyujyxqp.supabase.co'},uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const int=(n,l,h)=>Number.isSafeInteger(n)&&n>=l&&n<=h;
const keys=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(v=>Object.hasOwn(x,v));
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const same=(x,y)=>JSON.stringify(canonical(x))===JSON.stringify(canonical(y));
const safeDisplay=v=>typeof v==='string'&&v.length>=1&&v.length<=100&&/^[\p{L}\p{N} _().&+-]+$/u.test(v)&&!/[\p{L}\p{N}]{15,}/u.test(v)&&!/[0-9]{7,}/.test(v);
const safeAsset=v=>v===null||typeof v==='string'&&/^[A-Z][A-Z0-9]{1,11}$/.test(v)&&!/[0-9]{7,}/.test(v);
const safeNetwork=v=>v===null||typeof v==='string'&&/^[A-Z][A-Z0-9_-]{1,23}$/.test(v)&&!/[0-9]{7,}|[A-Z0-9]{15,}/.test(v);
const reasonCodes={add:'method_added',edit:'method_updated',disable:'method_disabled',archive:'method_archived'};
const channelKeys=['id','revision','kind','provider','label','asset','network','state','enabled','source','destinationConfigured','destinationVerified','updated_at'];
export function validateSellerChannelRow(c){
 if(!keys(c,channelKeys)||!uuid(c.id)||!int(c.revision,1,Number.MAX_SAFE_INTEGER)||!['crypto','manual','redirect'].includes(c.kind)||!safeDisplay(c.provider)||!safeDisplay(c.label)||!safeAsset(c.asset)||!safeNetwork(c.network)||!['draft','disabled','archived'].includes(c.state)||c.enabled!==false||typeof c.destinationConfigured!=='boolean'||c.destinationVerified!==false||!['historical_reference_only','founder_draft'].includes(c.source)||typeof c.updated_at!=='string'||!Number.isFinite(Date.parse(c.updated_at)))throw Error('Redacted channel receipt invalid.');
 return c;
}
export function validateSellerChannelsReceipt(r,actor,environment){
 if(r?.schema!=='funnyroom.coin-seller.channel-proposal.held.v1'||r.actor_id!==actor||r.environment!==environment||r.applicationOpen!==false||r.checkoutOpen!==false||r.paymentAdmitted!==false||r.automaticReleaseEnabled!==false||r.providerVerificationRequired!==true||r.notificationAdmitted!==false||r.releaseAdmitted!==false||!int(r.reviewRevision,1,Number.MAX_SAFE_INTEGER)||!int(r.manualReviewHours,24,48)||!(r.checkoutMinutes===null||int(r.checkoutMinutes,5,1440))||!Array.isArray(r.channels)||new Set(r.channels.map(x=>x.id)).size!==r.channels.length||!same(r.futureManualSteps,['check_payment','hold','accept','reject','cancel','manual_release'])||r.historicalTerms?.source!=='historical_reference_not_current_terms')throw Error('Verified held payment setup unavailable.');
 r.channels.forEach(validateSellerChannelRow);return r;
}
export function sellerChannelCommand({environment,action,id,revision,requestId,fields,reason}){
 reason=String(reason??'').trim();
 if(!origins[environment]||!['add','edit','disable','archive'].includes(action)||!uuid(requestId)||reason!==reasonCodes[action]||(action==='add'?(id!=null||revision!=null):(!uuid(id)||!int(revision,1,Number.MAX_SAFE_INTEGER))))throw Error('Exact draft command and audit code required.');
 let payload={};
 if(action==='add'||action==='edit'){
  const kind=fields.kind,provider=String(fields.provider??'').trim(),label=String(fields.label??'').trim(),asset=String(fields.asset??'').trim()||null,network=String(fields.network??'').trim()||null,mode=fields.destinationMode,secret=String(fields.destination??'').trim();
  if(!['crypto','manual','redirect'].includes(kind)||!safeDisplay(provider)||!safeDisplay(label)||!safeAsset(asset)||!safeNetwork(network)||kind==='crypto'&&(!asset||!network)||kind!=='crypto'&&network!==null||!['keep','clear','set'].includes(mode)||action==='add'&&mode==='keep'||mode==='set'&&!secret||mode!=='set'&&secret)throw Error('Check the draft method fields.');
  if(mode==='set'){
   if([provider,label,asset,network,reason].some(v=>v?.toLowerCase().includes(secret.toLowerCase())))throw Error('Do not include a destination in display metadata.');
   const valid=kind==='crypto'?(network==='TRC20'?asset==='USDT'&&/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(secret):['ERC20','BEP20'].includes(network)&&/^0x[0-9a-fA-F]{40}$/.test(secret)):kind==='manual'?secret.length>=3&&secret.length<=200&&!/[\u0000-\u001f\u007f]/.test(secret):secret.length<=1500&&/^https:\/\/[A-Za-z0-9.-]+(?:\/[A-Za-z0-9._~%/+-]*)?$/.test(secret);
   if(!valid)throw Error('Destination format not supported for this draft rail. This does not verify provider ownership.');
  }
  payload={kind,provider,label,asset,network,destinationMode:mode,destination:mode==='set'?secret:null};
 }
 return {p_environment:environment,p_action:action,p_id:id??null,p_expected_revision:revision??null,p_request_id:requestId,p_payload:payload,p_reason:reason};
}
export function sellerReviewCommand(r,hours,checkout,reason,requestId){
 reason=String(reason??'').trim();if(!int(hours,24,48)||!(checkout===null||int(checkout,5,1440))||!uuid(requestId)||reason!=='review_timing_updated')throw Error('Review 24–48 hours; leave checkout expiration blank if undecided, with the fixed audit code.');
 return {p_environment:r.environment,p_expected_revision:r.reviewRevision,p_request_id:requestId,p_review_hours:hours,p_checkout_minutes:checkout,p_reason:reason};
}
export function verifySellerChannelSave(receipt,fresh,p,actor,environment){
 const r=validateSellerChannelsReceipt(fresh,actor,environment),c=validateSellerChannelRow(receipt?.channel);
 if(receipt.schema!=='funnyroom.coin-seller.channel-command.held.v1'||receipt.environment!==environment||receipt.actor_id!==actor||receipt.request_id!==p.p_request_id||receipt.paymentAdmitted!==false||receipt.payable!==false||p.p_id!==null&&c.id!==p.p_id||c.revision!==(p.p_expected_revision??0)+1||c.state!==(p.p_action==='archive'?'archived':p.p_action==='disable'?'disabled':'draft')||p.p_action==='archive'&&c.destinationConfigured!==false||!same(r.channels.find(x=>x.id===c.id),c))throw Error('Channel draft readback not confirmed; reload.');
 return r;
}
export function verifySellerReviewSave(receipt,fresh,p,actor,environment){
 const a=validateSellerChannelsReceipt(receipt,actor,environment),b=validateSellerChannelsReceipt(fresh,actor,environment);
 if(a.request_id!==p.p_request_id||a.reviewRevision!==p.p_expected_revision+1||b.reviewRevision!==a.reviewRevision||b.manualReviewHours!==p.p_review_hours||b.checkoutMinutes!==p.p_checkout_minutes||a.manualReviewHours!==b.manualReviewHours||a.checkoutMinutes!==b.checkoutMinutes)throw Error('Review proposal readback not confirmed; reload.');
 return b;
}
export function createSellerDestinationScope({doc,win,routeCurrent,onInvalidate,auth,schedule=setInterval,unschedule=clearInterval}){
 const inputs=new Set();let revision=0,closed=false,parked=false,subscription=null,timer=null;
 const live=()=>{try{return routeCurrent()===true;}catch{return false;}};
 const scrub=()=>{for(const input of inputs)input.value='';};
 const reset=()=>{scrub();inputs.clear();};
 const invalidate=()=>{if(closed)return;++revision;reset();onInvalidate?.();};
 const visible=()=>{if(doc.hidden)invalidate();};
 const hide=()=>{parked=true;invalidate();};
 const show=()=>{parked=false;};
 const close=()=>{if(closed)return;closed=true;++revision;reset();doc.removeEventListener('visibilitychange',visible);win.removeEventListener('pagehide',hide);win.removeEventListener('pageshow',show);if(timer!==null)unschedule(timer);subscription?.unsubscribe?.();};
 const ready=()=>!closed&&!parked&&!doc.hidden&&live();
 doc.addEventListener('visibilitychange',visible);win.addEventListener('pagehide',hide);win.addEventListener('pageshow',show);
 try{subscription=auth?.onAuthStateChange?.(event=>{if(['SIGNED_OUT','SIGNED_IN','TOKEN_REFRESHED','USER_UPDATED','PASSWORD_RECOVERY'].includes(event))invalidate();})?.data?.subscription;}catch{close();throw Error('Private payment session lifecycle unavailable.');}
 timer=schedule(()=>{if(!live())close();},500);
 return Object.freeze({register(input){if(!ready()){input.value='';return;}inputs.add(input);},scrub,reset,close,generation:()=>revision,valid:g=>ready()&&g===revision,ready});
}
export async function mountCoinSellerChannelsHeld({root,client,actor,origin,environment,isCurrent}){
 const routeCurrent=()=>root.isConnected&&isCurrent()&&origins[environment]===origin&&client?.supabaseUrl?.replace(/\/$/,'')===origin;
 if(!routeCurrent())throw Error('Founder channel setup unavailable.');
 const doc=root.ownerDocument,win=doc.defaultView;const el=(tag,t)=>{const e=doc.createElement(tag);if(t!==undefined)e.textContent=t;return e};
 const status=el('p','Reading private channel setup…'),body=el('div'),reload=el('button','Reload payment setup');reload.type='button';
 root.replaceChildren(el('h3','Coin Seller private payment methods · held setup'),el('p','All payment methods are disabled. Add, edit, disable or archive a private draft only. No payment address is reproduced in the panel or public catalogue. Draft destination storage is access-restricted, not verified encryption. Do not enter a real payment destination until independently qualified. Format validation does not prove account ownership or chain settlement.'),status,reload,body);
 let busy=false,current=null,presentation=null;const scope=createSellerDestinationScope({doc,win,routeCurrent,auth:client.auth,onInvalidate:()=>{current=null;presentation=null;if(routeCurrent()){body.replaceChildren();status.textContent='Private draft cleared. Reload to confirm any submitted draft.';reload.disabled=busy;}}});const safe=()=>scope.ready();const show=t=>{if(safe())status.textContent=t};
 async function rpc(name,args,generation){if(!scope.valid(generation)||!['owner_load_coin_seller_channels_held_v1','owner_save_coin_seller_channel_held_v1','owner_save_coin_seller_manual_review_held_v1','owner_load_coin_seller_presentation_held_v1','owner_set_coin_seller_presentation_held_v1'].includes(name))throw Error('Founder scope changed.');
  const before=await client.auth.getSession(),s=before.data?.session,sid=sellerSetupSessionId(s,actor,environment);if(before.error||!sid||!scope.valid(generation))throw Error('Current Founder session required.');
  let timer;try{const r=await Promise.race([client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Server outcome not confirmed. Reload.')),12000);})]);if(!scope.valid(generation))throw Error('Founder session changed; result uncertain.');const after=await client.auth.getSession();if(after.error||sellerSetupSessionId(after.data?.session,actor,environment)!==sid||!scope.valid(generation))throw Error('Founder session changed; result uncertain.');if(r.error)throw r.error;return r.data;}finally{clearTimeout(timer);}
 }
 const read=g=>rpc('owner_load_coin_seller_channels_held_v1',{p_environment:environment},g);
 async function readPresentation(g,r){try{return validateSellerPresentationRead(await rpc('owner_load_coin_seller_presentation_held_v1',{p_environment:environment},g),actor,environment,r.channels);}catch{return null;}}
 function field(parent,label,value,type='text'){const l=el('label',label),i=el('input');i.type=type;i.value=value??'';l.append(i);parent.append(l);return i;}
 function choose(parent,label,values,value){const l=el('label',label),i=el('select');for(const v of values){const o=el('option',v);o.value=v;i.append(o);}i.value=value;l.append(i);parent.append(l);return i;}
 async function submit(r,name,p,verify){if(busy||!safe()||current!==r)return;const g=scope.generation();busy=true;reload.disabled=true;scope.scrub();try{const a=await rpc(name,p,g);if(!scope.valid(g))return;const b=await read(g);if(!scope.valid(g))return;const verified=verify(a,b,p,actor,environment),display=await readPresentation(g,verified);if(!scope.valid(g))return;render(verified,display);show('Verified private draft saved. Payment and release remain disabled.');}catch(e){if(scope.valid(g)){current=null;scope.reset();body.replaceChildren();show('Save outcome not confirmed. Reload the private draft before another edit.');}}finally{if(p?.p_payload&&Object.hasOwn(p.p_payload,'destination'))p.p_payload.destination=null;busy=false;if(routeCurrent())reload.disabled=false;}}
 function render(r,display=null){if(!safe())return;current=r;presentation=display;scope.reset();body.replaceChildren();const review=el('fieldset');review.append(el('legend','Manual payment review · future control'),el('p','Current review proposal '+r.manualReviewHours+' hours. Checkout expiration is separate and may be left undecided. An overdue review is not an automatic refund or release.'));
  const hours=field(review,'Review window (24–48 hours)',r.manualReviewHours,'number'),checkout=field(review,'Checkout expiration minutes (blank = undecided)',r.checkoutMinutes,'number');
  const btn=el('button','Save future review window');btn.type='button';review.append(btn);
  btn.onclick=()=>{if(busy||!safe()||current!==r)return;try{const p=sellerReviewCommand(r,Number(hours.value),checkout.value.trim()===''?null:Number(checkout.value),'review_timing_updated',crypto.randomUUID());if(globalThis.confirm?.('Save review timing proposal only? Automatic release and all payment switches stay OFF.')===true)void submit(r,'owner_save_coin_seller_manual_review_held_v1',p,verifySellerReviewSave);}catch(e){show(e.message);}};
  review.append(el('p','Owner payment notification, check payment, hold, accept, reject, cancel and manual release are held until a real transaction/provider receipt is qualified. Auto release OFF; no payment exists to review now.'));
  for(const step of r.futureManualSteps){const b=el('button',step.replaceAll('_',' '));b.type='button';b.disabled=true;review.append(b);}
  body.append(review);
  const form=(c=null)=>{const box=el('fieldset');box.append(el('legend',c?c.provider+' · '+c.state:'Add disabled method draft'));if(c){box.append(el('p','Destination '+(c.destinationConfigured?'configured privately, unverified':'not configured')+' · '+c.source.replaceAll('_',' ')));if(c.state==='archived'){body.append(box);return;}
    const confirmed=display?.rows?.find(x=>x.id===c.id);
    if(confirmed){box.append(el('p',confirmed.visible?'Shown in app as unavailable · display only':'Not published as app metadata'));const showButton=el('button',confirmed.visible?'Hide method from app':'Show unavailable method in app');showButton.type='button';showButton.onclick=()=>void changePresentation(r,display,c,confirmed,!confirmed.visible);box.append(showButton);}
    else box.append(el('p','App display publication is not yet qualified. Private method editing remains available.'));}
   const kind=choose(box,'Method type',['crypto','manual','redirect'],c?.kind||'crypto'),provider=field(box,'Provider',c?.provider),label=field(box,'Label',c?.label),asset=field(box,'Asset / currency (uppercase)',c?.asset),network=field(box,'Crypto network (canonical uppercase, e.g. TRC20)',c?.network),mode=choose(box,'Private destination action',c?['keep','set','clear']:['clear','set'],c?'keep':'clear'),dest=field(box,'New private destination (not displayed afterwards)','','password');dest.autocomplete='off';scope.register(dest);
   const destinationType=choose(box,'Provide any ONE private destination',sellerDestinationChoices[kind.value].map(x=>x[0]),sellerDestinationChoices[kind.value][0][0]);const qrFile=field(box,'Local QR image (not uploaded)','','file');qrFile.accept='image/png,image/jpeg,image/webp';scope.register(qrFile);let qrEpoch=0,checking=false;
   const note=el('p','Choose one applicable method. Binance Pay ID/email/mobile is a manual recipient, not a TRC20 wallet. QR image decoding is local and never opens a link. Proprietary Pay QR and HTTPS host admission remain unverified.');box.append(note);
   function syncDestination(rebuild=false){qrEpoch++;dest.value='';qrFile.value='';if(rebuild){destinationType.replaceChildren();for(const [value,labelText] of sellerDestinationChoices[kind.value]){const option=el('option',labelText);option.value=value;destinationType.append(option);}destinationType.value=sellerDestinationChoices[kind.value][0][0];}const set=mode.value==='set',qr=sellerDestinationIsQr(destinationType.value);destinationType.disabled=!set;dest.disabled=!set;dest.readOnly=qr;qrFile.disabled=!set||!qr;qrFile.parentElement.hidden=!set||!qr;}
   kind.onchange=()=>syncDestination(true);mode.onchange=()=>syncDestination(false);destinationType.onchange=()=>syncDestination(false);asset.onchange=network.onchange=()=>syncDestination(false);syncDestination(true);
   qrFile.onchange=async()=>{const file=qrFile.files?.[0],epoch=++qrEpoch,g=scope.generation();dest.value='';if(!file||!safe()||current!==r||mode.value!=='set'||!sellerDestinationIsQr(destinationType.value))return;try{const value=await decodeSellerPrivateQr(file,{win,kind:kind.value,asset:asset.value.trim(),network:network.value.trim()||null,input:destinationType.value});if(!scope.valid(g)||current!==r||qrEpoch!==epoch)return;dest.value=value;show('One plain destination decoded locally. Review the selected method; no payment was enabled.');}catch(e){if(scope.valid(g)&&current===r&&qrEpoch===epoch)show(e.message);}finally{if(qrEpoch===epoch)qrFile.value='';}};
   const go=async(action)=>{if(busy||checking||!safe()||current!==r){dest.value='';return;}checking=true;const g=scope.generation(),epoch=qrEpoch;try{const fields={kind:kind.value,provider:provider.value,label:label.value,asset:asset.value,network:network.value,destinationMode:mode.value,destination:dest.value};if(['add','edit'].includes(action)&&fields.destinationMode==='set'){fields.destination=await validateSellerPrivateDestination({kind:fields.kind,asset:fields.asset.trim(),network:fields.network.trim()||null,input:destinationType.value,value:fields.destination,cryptoApi:win.crypto});if(!scope.valid(g)||current!==r||qrEpoch!==epoch||dest.value.trim()!==fields.destination)throw Error('Private destination changed. Re-enter the selected input.');}if(!scope.valid(g)||current!==r)return;const p=sellerChannelCommand({environment,action,id:c?.id??null,revision:c?.revision??null,requestId:crypto.randomUUID(),fields,reason:reasonCodes[action]});if(globalThis.confirm?.('Save this private '+action+' draft only? It will not open payment, credit Coins or approve a role.')!==true)return;void submit(r,'owner_save_coin_seller_channel_held_v1',p,verifySellerChannelSave);}catch(e){if(scope.valid(g)&&current===r)show(e.message);}finally{dest.value='';qrFile.value='';checking=false;}};
   for(const [action,labelText] of (c?[['edit','Save method draft'],['disable','Disable'],['archive','Archive and clear private destination']]:[['add','Add disabled method draft']])){const b=el('button',labelText);b.type='button';b.onclick=()=>go(action);box.append(b);}
   body.append(box);};
  r.channels.forEach(c=>form(c));form();
  body.append(el('p','Historical reference only: Binance USDT · TRC20 and disabled Epay; old $500 Merchant deposit / 60-minute checkout were previous source references, not current admitted terms. No destination or numeric account ID is shown.'));
 }
 async function changePresentation(r,display,c,confirmed,visible){if(busy||!safe()||current!==r||presentation!==display)return;const g=scope.generation();let p;try{p=sellerPresentationCommand({environment,channel:c,display:confirmed,visible,requestId:crypto.randomUUID()});}catch(e){show(e.message);return;}if(globalThis.confirm?.(visible?'Show this method name in the app as unavailable only? No QR, destination or payment will be enabled.':'Hide this method from the app display only? Payment remains disabled.')!==true)return;busy=true;reload.disabled=true;scope.scrub();try{const a=await rpc('owner_set_coin_seller_presentation_held_v1',p,g),b=await read(g);if(!scope.valid(g))return;const verified=validateSellerChannelsReceipt(b,actor,environment),fresh=await readPresentation(g,verified);if(!scope.valid(g))return;render(verified,verifySellerPresentationSave(a,fresh,p,actor,environment,verified.channels));show('Verified app display setting saved. Payment remains disabled.');}catch{if(scope.valid(g)){current=null;presentation=null;scope.reset();body.replaceChildren();show('Display update not confirmed. Reload before retrying.');}}finally{busy=false;if(routeCurrent())reload.disabled=false;}}
 async function load(){if(busy||!safe())return;const g=scope.generation();busy=true;current=null;scope.reset();body.replaceChildren();reload.disabled=true;try{const r=await read(g);if(!scope.valid(g))return;const verified=validateSellerChannelsReceipt(r,actor,environment),display=await readPresentation(g,verified);if(!scope.valid(g))return;render(verified,display);show('Verified held method and review controls. No payment admitted.');}catch{if(scope.valid(g))show('Private channel controls not yet verified on this server.');}finally{busy=false;if(routeCurrent())reload.disabled=false;}}
 reload.onclick=load;await load();
}
