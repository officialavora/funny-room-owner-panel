const STAGE='https://supaxsiylqysvzutwjrw.supabase.co', PROD='https://zspcgyhchaqpiyujyxqp.supabase.co';
const UUID='[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const route = new RegExp('^/storage/v1/object/(public|authenticated)/(owner-catalog|owner-catalog-audio)/('+UUID+'/props/'+UUID+'\\.([a-z0-9]+))$');
export function stageCataloguePath(value,client) {
 const u=new URL(value),base=new URL(client.supabaseUrl);
 if(u.protocol!=='https:'||u.username||u.password)throw Error('Invalid saved media URL');
 if((u.origin===STAGE||u.origin===PROD)&&u.origin!==base.origin)throw Error('Other environment media is unavailable');
 if(base.origin!==STAGE||u.origin!==STAGE)return null;
 if(String(value)!==u.href||!u.pathname.startsWith('/storage/v1/object/'))throw Error('Unsupported Stage media path');
 const m=route.exec(u.pathname);
 if(!m||u.search||u.hash)throw Error('Unsupported Stage media path');
 if(!(m[2]==='owner-catalog'?/^(png|jpg|jpeg|webp|gif|mp4)$/:/^(mp3|m4a|aac|ogg|wav)$/).test(m[4]))throw Error('Unsupported Stage media type');
 return {bucket:m[2],path:m[3]};
}
export async function savedCatalogueBlob(value,client,isCurrent) {
 const stage=stageCataloguePath(value,client);
 if(!stage)return null;
 async function actor(){ if(!isCurrent())throw Error('Editor changed');const r=await client.auth.getUser();if(r.error||!r.data?.user?.id||!isCurrent())throw Error('Sign in again');return r.data.user.id; }
 const id=await actor();if(stage.path.split('/')[0]!==id)throw Error('Media belongs to another owner');
 const r=await client.storage.from(stage.bucket).download(stage.path);if((await actor())!==id)throw Error('Account changed');
 if(r.error||!r.data?.size||!['image/','video/','audio/'].some(prefix=>r.data.type.toLowerCase().startsWith(prefix))&&r.data.type!=='application/octet-stream')throw Error('Private media unavailable');
 return r.data;
}
export function catalogueUploadURL(client,bucket,path,publicURL) {
 const base=new URL(client.supabaseUrl);
 if(base.origin!==STAGE)return publicURL;
 const value=STAGE+'/storage/v1/object/authenticated/'+bucket+'/'+path;
 if(!stageCataloguePath(value,client))throw Error('Invalid Stage upload path');
 return value;
}
export function addSavedEntryPreview(form,value,{client,isCurrent,toast}) {
 const doc=form.ownerDocument;
 let privatePath;try{privatePath=stageCataloguePath(value,client);}catch{return;}
 const video=doc.createElement('video');
 video.controls=true;video.playsInline=true;video.preload='none';
 video.style.cssText='display:block;width:100%;max-height:55vh;margin:12px 0;background:#100c1f';
 video.setAttribute('aria-label','Preview saved entry video');
 if(!privatePath){video.src=value;form.insertBefore(video,form.querySelector('h3').nextSibling);return;}
 const button=doc.createElement('button');button.type='button';button.className='mini';button.textContent='Preview saved entry';
 form.insertBefore(button,form.querySelector('h3').nextSibling);
 const current=()=>form.isConnected&&isCurrent();
 let objectURL=null,timer=null,deadline=null,watcher=null,authSubscription=null,sequence=0;
 function cleanup(){++sequence;if(timer!==null)clearInterval(timer);if(deadline!==null)clearTimeout(deadline);timer=deadline=null;watcher?.disconnect();watcher=null;authSubscription?.unsubscribe();authSubscription=null;if(objectURL){video.pause();video.removeAttribute('src');video.load();video.remove();URL.revokeObjectURL(objectURL);objectURL=null;}button.disabled=false;}
 button.onclick=async()=>{if(button.disabled||!current())return;cleanup();const request=++sequence;button.disabled=true;
  try{const blob=await savedCatalogueBlob(value,client,current);if(!blob||request!==sequence||!current())return;objectURL=URL.createObjectURL(blob);video.src=objectURL;button.after(video);timer=setInterval(()=>{if(!current())cleanup();},1000);deadline=setTimeout(cleanup,300000);if(typeof MutationObserver==='function'){watcher=new MutationObserver(()=>{if(!current())cleanup();});watcher.observe(doc.documentElement,{childList:true,subtree:true});}if(client.auth.onAuthStateChange){const owner=privatePath.path.split('/')[0];authSubscription=client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||session?.user?.id!==owner)queueMicrotask(()=>{if(request===sequence)cleanup();});}).data?.subscription||null;}}
  catch(e){if(current())toast(e.message,true);cleanup();}finally{if(request===sequence)button.disabled=false;}
 };
}
