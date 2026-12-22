const fields={
 owner_load_baby_guide_v1:'',
 owner_save_baby_guide_v1:'p_body,p_enabled,p_revision,p_title',
 owner_publish_baby_guide_v1:'p_revision',
};
const rev=x=>typeof x==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(x)&&BigInt(x)<=9223372036854775807n;
export function validateBabyGuideState(x){
 if(!x||!rev(x.revision)||!rev(x.publishedRevision)||BigInt(x.publishedRevision)>BigInt(x.revision)||typeof x.draftEnabled!=='boolean'||typeof x.publishedEnabled!=='boolean'||typeof x.draftTitle!=='string'||Array.from(x.draftTitle).length>80||typeof x.draftBody!=='string'||Array.from(x.draftBody).length>600)throw Error('Guide response could not be verified');
 return x;
}
export function createBabyGuidePanelRpc({client,origin,actor,isCurrent}){
 const valid=s=>{
  if(!s||s.user?.id!==actor||typeof s.access_token!=='string')return false;
  try{const p=s.access_token.split('.')[1],claims=JSON.parse(atob(p.replace(/-/g,'+').replace(/_/g,'/')));
   return claims.iss===origin+'/auth/v1'&&claims.sub===actor&&claims.role==='authenticated'&&claims.is_anonymous!==true;
  }catch{return false;}
 };
 return async(name,args={})=>{
  if(!isCurrent()||!actor||!Object.hasOwn(fields,name)||Object.keys(args).sort().join(',')!==fields[name])throw Error('Guide action unavailable');
  let timer,expired=false;const abort=new AbortController();
  try{return await Promise.race([(async()=>{
   const before=await client.auth.getSession(),s=before.data?.session;
   if(before.error||!valid(s)||!isCurrent()||expired)throw Error('Panel account changed');
   let query=client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);
   if(typeof query.abortSignal==='function')query=query.abortSignal(abort.signal);
   const r=await query,after=await client.auth.getSession();
   if(after.error||!valid(after.data?.session)||after.data?.session?.access_token!==s.access_token||!isCurrent()||expired)throw Error('Guide outcome unverified. Reload before retrying.');
   if(r.error)throw r.error;return validateBabyGuideState(r.data);
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;abort.abort();reject(Error('Guide outcome unverified. Reload before retrying.'));},15000);})]);}
  finally{clearTimeout(timer);abort.abort();}
 };
}
export function mountBabyGuide({root,rpc,isCurrent}){
 const d=root.ownerDocument,el=(t,txt)=>{const e=d.createElement(t);if(txt)e.textContent=txt;return e;};
 const title=el('input'),body=el('textarea'),enabled=el('input'),confirm=el('input'),info=el('p'),status=el('p');
 const load=el('button','Reload guide'),save=el('button','Save draft'),publish=el('button','Publish saved draft');
 for(const x of [load,save,publish]){x.type='button';x.className='mini';}
 title.maxLength=80;body.maxLength=600;enabled.type='checkbox';confirm.type='checkbox';status.setAttribute('role','status');
 const label=(txt,input)=>{const x=el('label',txt);x.append(input);return x;};
 const active=()=>isCurrent()&&root.isConnected;
 const fieldsMatch=()=>state&&title.value===state.draftTitle&&body.value===state.draftBody&&enabled.checked===state.draftEnabled;
 let state=null,busy=false;
 const sync=()=>{
  title.disabled=body.disabled=enabled.disabled=busy||!state;
  load.disabled=busy;save.disabled=busy||!state||fieldsMatch();
  confirm.disabled=busy||!state||!fieldsMatch()||state.revision===state.publishedRevision;
  publish.disabled=confirm.disabled||!confirm.checked;
 };
 function apply(x){state=x;title.value=x.draftTitle;body.value=x.draftBody;enabled.checked=x.draftEnabled;confirm.checked=false;
  info.textContent=x.publishedEnabled?'A guide is published. Saving a draft does not change it.':'No guide is published.';}
 function reset(){state=null;title.value='';body.value='';enabled.checked=confirm.checked=false;info.textContent='';}
 async function run(name,args,done){
  if(!active()||busy)return;busy=true;sync();status.textContent='';
  try{const x=await rpc(name,args);if(active()){apply(x);status.textContent=done;}}
  catch{if(active()){reset();status.textContent='Guide unavailable or outcome unconfirmed. Reload before trying again.';}}
  finally{if(active()){busy=false;sync();}}
 }
 for(const x of [title,body,enabled])x.addEventListener('input',()=>{confirm.checked=false;sync();});
 confirm.addEventListener('change',sync);
 load.addEventListener('click',()=>void run('owner_load_baby_guide_v1',{},'Guide loaded.'));
 save.addEventListener('click',()=>{if(save.disabled||!state)return;void run('owner_save_baby_guide_v1',{p_revision:state.revision,p_enabled:enabled.checked,p_title:title.value,p_body:body.value},'Draft saved; not published.');});
 publish.addEventListener('click',()=>{if(publish.disabled||!state||!fieldsMatch()||!confirm.checked)return;void run('owner_publish_baby_guide_v1',{p_revision:state.revision},'Publication verified.');});
 root.replaceChildren(el('h3','BABY room guide'),el('p','Only a saved and explicitly published guide is visible to active room members.'),info,
  label('Guide title',title),label('Guide text',body),label('Show guide when published',enabled),save,
  label('Confirm publishing this saved revision',confirm),publish,load,status);
 sync();void run('owner_load_baby_guide_v1',{},'Guide loaded.');
}
