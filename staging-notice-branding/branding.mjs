const STAGE='https://supaxsiylqysvzutwjrw.supabase.co',BUCKET='system-notice-branding';
const pathPattern=/^logos\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:png|jpe?g|webp)$/;
export const safeLogoUrl=value=>typeof value==='string'&&value.startsWith(STAGE+'/storage/v1/object/public/'+BUCKET+'/')&&pathPattern.test(value.slice((STAGE+'/storage/v1/object/public/'+BUCKET+'/').length))?value:null;
export async function validateLogoFile(file){
 if(!file||!Number.isSafeInteger(file.size)||file.size<12||file.size>2097152)throw Error('Choose a PNG, JPEG or WebP image up to 2 MB.');
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const png=bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
 const jpg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 const webp=[82,73,70,70].every((v,i)=>bytes[i]===v)&&[87,69,66,80].every((v,i)=>bytes[i+8]===v);
 const extension=png?'png':jpg?'jpg':webp?'webp':null,mime=png?'image/png':jpg?'image/jpeg':webp?'image/webp':null;
 if(!extension||file.type!==mime)throw Error('The selected file is not a verified PNG, JPEG or WebP image.');
 return {extension,mime};
}
export async function mountNoticeBranding({root,client,isCurrent=()=>true,makeId=()=>crypto.randomUUID(),urlApi=URL}){
 if(client?.supabaseUrl!==STAGE)throw Error('This tool requires the isolated Staging backend.');
 const doc=root.ownerDocument;root.replaceChildren();let live=true,generation=0,actor=null,revision=null,selected=null,preview=null,busy=false,pending=null;
 const alive=()=>live&&isCurrent();
 const node=(tag,text)=>{const x=doc.createElement(tag);if(text)x.textContent=text;return x;};
 const status=node('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const heading=node('h2','Official System Notice logo'),note=node('p','Funny Room company branding only. Room and user profile photos are never used.'),image=node('img');image.alt='Official notice logo preview';image.width=128;image.height=128;image.hidden=true;
 const fallback=node('p','The app uses its bundled Funny Room logo.'),input=node('input');input.type='file';input.accept='image/png,image/jpeg,image/webp';input.setAttribute('aria-label','Choose official notice logo file');
 const save=node('button','Save selected Funny Room logo'),restore=node('button','Use bundled Funny Room logo'),retry=node('button','Refresh current logo');save.type=restore.type=retry.type='button';
 root.append(heading,note,image,fallback,input,save,restore,retry,status);
 const controls=()=>{save.textContent=pending?'Retry the same logo save':'Save selected Funny Room logo';input.disabled=busy||!!pending;save.disabled=busy||!revision||(!selected&&!pending);restore.disabled=busy||!revision||!!pending;retry.disabled=busy||!!pending;};
 const message=text=>{if(alive())status.textContent=text;};
 const show=(url,local=false)=>{const safe=local?url:safeLogoUrl(url);image.hidden=!safe;fallback.hidden=!!safe;if(safe)image.src=safe;else image.removeAttribute('src');};
 image.onerror=()=>{if(alive()){image.hidden=true;fallback.hidden=false;}};
 const releasePreview=()=>{if(preview){urlApi.revokeObjectURL(preview);preview=null;}};
 const call=async args=>{const r=await client.rpc('owner_system_notice_branding_v1',args);if(r.error)throw r.error;const d=r.data;if(!d||!/^[1-9][0-9]*$/.test(d.revision)||d.logo_url!==null&&!safeLogoUrl(d.logo_url))throw Error('The company logo response could not be verified.');return d;};
 const refresh=async()=>{busy=true;controls();try{const identity=await client.auth.getUser();if(identity.error||!identity.data?.user?.id||identity.data.user.is_anonymous===true)throw Error('Open the Staging Owner Panel and sign in with your Founder account first.');const own=identity.data.user.id;if(actor&&own!==actor)throw Error('The Staging account changed. Reopen this page.');actor=own;const d=await call({});if(!alive())return;revision=d.revision;selected=null;releasePreview();show(d.logo_url);message('Current official logo loaded. Choose a file to preview a change.');}catch(e){message(e.message||'Could not load the company logo.');}finally{busy=false;controls();}};
 input.onchange=async()=>{if(busy||pending)return;const ticket=++generation;selected=null;releasePreview();try{const file=input.files?.[0];if(!file){show(null);return;}const info=await validateLogoFile(file);if(!alive()||ticket!==generation)return;selected={file,...info};preview=urlApi.createObjectURL(file);show(preview,true);message('Preview ready. Save to use this logo in official notices.');}catch(e){show(null);message(e.message);}finally{controls();}};
 const submit=async reset=>{if(!alive()||busy||!revision||(!reset&&!selected&&!pending))return;busy=true;controls();try{
  if(!pending)pending={request:makeId(),revision,path:reset?null:'logos/'+makeId()+'.'+selected.extension,file:reset?null:selected.file,mime:reset?null:selected.mime,uploaded:reset,reason:reset?'Owner restored the bundled Funny Room notice logo':'Owner uploaded the official Funny Room notice logo'};
  controls();const operation=pending;
  if(!operation.uploaded){const r=await client.storage.from(BUCKET).upload(operation.path,operation.file,{contentType:operation.mime,cacheControl:'3600',upsert:false});if(r.error){const prior=await client.storage.from(BUCKET).download(operation.path);if(prior.error)throw r.error;const wanted=new Uint8Array(await operation.file.arrayBuffer()),actual=new Uint8Array(await prior.data.arrayBuffer());if(wanted.length!==actual.length||wanted.some((v,i)=>v!==actual[i]))throw r.error;}operation.uploaded=true;}
  if(!alive())return;
  const d=await call({p_expected_revision:operation.revision,p_object_path:operation.path,p_request:operation.request,p_reason:operation.reason});
  if(!alive()||pending!==operation)return;revision=d.revision;pending=null;selected=null;input.value='';releasePreview();show(d.logo_url);message('Official Funny Room notice logo saved and read back. No notice was sent.');
 }catch(e){message((e.message||'Save could not be confirmed.')+' Retry Save to confirm the same change.');}finally{busy=false;controls();}};
 save.onclick=()=>submit(false);restore.onclick=()=>submit(true);retry.onclick=refresh;
 const subscription=client.auth.onAuthStateChange?.((_event,session)=>{if(actor&&session?.user?.id!==actor){live=false;generation++;releasePreview();root.replaceChildren(node('p','The Staging account changed. Reopen the Owner Panel.'));}})?.data?.subscription;
 await refresh();return ()=>{live=false;generation++;subscription?.unsubscribe();releasePreview();root.replaceChildren();};
}
