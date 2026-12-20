import {inspectImage,sha256,MAX_IMAGE_BYTES} from './task-image-core.mjs';
const targets=new Set(['https://supaxsiylqysvzutwjrw.supabase.co','https://zspcgyhchaqpiyujyxqp.supabase.co']);
const id=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export async function qualifyTaskImage({client,gift,file,isCurrent=()=>true,storage=localStorage,onProgress=()=>{}}){
 if(!targets.has(client.supabaseUrl)||!file||file.size<25||file.size>MAX_IMAGE_BYTES)throw Error('Choose a PNG, WebP or JPEG image up to8MiB');
 const bytes=new Uint8Array(await file.arrayBuffer());inspectImage(bytes,file.type);const digest=await sha256(bytes);if(!isCurrent())throw Error('Task editor changed');
 const {data,error}=await client.auth.getUser();const actor=data.user?.id;if(error||!actor||data.user.is_anonymous||!isCurrent())throw Error('Signed-in Founder required');
 async function invoke(body){if(!isCurrent())throw Error('Task editor changed');let timer;const result=await Promise.race([client.functions.invoke('task-gift-image-upload',body),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Upload outcome unconfirmed. Select the same file to resume.')),45000);})]).finally(()=>clearTimeout(timer));if(!isCurrent())throw Error('Task editor changed');if(result.error||result.data?.error)throw Error(result.data?.error||'Image upload failed. Select the same file to resume.');return result.data;}
 const key=`funnyroom.task-art.v1.${client.supabaseUrl}.${actor}.${gift.gift_key}`;const old=storage.getItem(key);let intent=old?JSON.parse(old):null;
 const spec={key:gift.gift_key,revision:String(gift.revision),mime:file.type,bytes:file.size,sha256:digest};
 if(intent?.intentId){const status=await invoke({body:{op:'status',intentId:intent.intentId}});if(status.intentId!==intent.intentId||status.projectOrigin!==client.supabaseUrl)throw Error('Previous upload could not be confirmed');if(status.qualified===true&&JSON.stringify(intent.spec)===JSON.stringify(spec)){if(status.sha256!==digest||status.bytes!==file.size||status.giftKey!==gift.gift_key||!status.receiptId||!status.iconPath?.startsWith('task-gift-art/'+gift.gift_key+'/'))throw Error('Qualified image receipt could not be confirmed');storage.removeItem(key);onProgress('Previous upload confirmed. Save this gift to use it.');return status;}if(status.qualified===true||status.expired===true||status.definitionChanged===true){storage.removeItem(key);intent=null;}}
 if(intent&&JSON.stringify(intent.spec)!==JSON.stringify(spec))throw Error('A previous image upload needs confirmation. Choose the same file and revision to resume it.');
 if(!intent){intent={request:crypto.randomUUID(),spec};storage.setItem(key,JSON.stringify(intent));if(storage.getItem(key)!==JSON.stringify(intent))throw Error('Could not safely save image request');}
 if(!id.test(intent.request))throw Error('Saved image request needs review');
 onProgress('Preparing a private Founder upload intent…');
 const prepared=await invoke({body:{op:'prepare',requestId:intent.request,giftKey:spec.key,revision:spec.revision,mime:spec.mime,bytes:spec.bytes,sha256:spec.sha256}});
 if(!id.test(prepared.intentId)||prepared.actorId!==actor||prepared.projectOrigin!==client.supabaseUrl||prepared.giftKey!==gift.gift_key||prepared.sha256!==digest||prepared.bytes!==file.size||prepared.mime!==file.type)throw Error('Upload intent could not be confirmed');
 intent.intentId=prepared.intentId;storage.setItem(key,JSON.stringify(intent));if(storage.getItem(key)!==JSON.stringify(intent))throw Error('Could not safely save upload intent');
 onProgress('Uploading original image and verifying stored bytes…');
 const result=await invoke({body:new Blob([bytes],{type:file.type}),headers:{'Content-Type':file.type,'x-task-upload-intent':intent.intentId}});
 if(result.intentId!==intent.intentId||result.actorId!==actor||result.giftKey!==gift.gift_key||result.sha256!==digest||result.bytes!==file.size||result.projectOrigin!==client.supabaseUrl||result.qualified!==true||!result.iconPath?.startsWith('task-gift-art/'+gift.gift_key+'/')||!result.receiptId)throw Error('Qualified image receipt could not be confirmed');
 storage.removeItem(key);onProgress('Image verified. Save this gift to use it.');return result;
}

export async function startNewTaskImageRequest({client,gift,isCurrent=()=>true,storage=localStorage}){const {data,error}=await client.auth.getUser();if(error||!data.user||!isCurrent())throw Error('Owner account changed');storage.removeItem(`funnyroom.task-art.v1.${client.supabaseUrl}.${data.user.id}.${gift.gift_key}`);}

export async function prepareTaskArtStorage({client,isCurrent=()=>true}){
 if(!targets.has(client.supabaseUrl)||!isCurrent())throw Error('Owner account or page changed');
 const {data:auth,error}=await client.auth.getUser();if(error||!auth.user||auth.user.is_anonymous||!isCurrent())throw Error('Signed-in Founder required');
 let timer;const result=await Promise.race([client.functions.invoke('task-gift-image-upload',{body:{op:'setup'}}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Storage setup outcome unconfirmed. Check again.')),45000);})]).finally(()=>clearTimeout(timer));
 if(!isCurrent())throw Error('Owner account or page changed');if(result.error||result.data?.error)throw Error(result.data?.error||'Storage setup could not be verified');
 const r=result.data;if(r?.prepared!==true||r.actorId!==auth.user.id||r.projectOrigin!==client.supabaseUrl||r.bucket!=='task-gift-art'||r.public!==true||r.maxBytes!==MAX_IMAGE_BYTES||JSON.stringify([...r.mimeTypes].sort())!==JSON.stringify(['image/jpeg','image/png','image/webp']))throw Error('Storage setup could not be verified');return r;
}
