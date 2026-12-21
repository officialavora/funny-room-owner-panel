import {createPolicyTextCard,permittedPolicyText} from './download/policy-revisions.mjs';
const STAGE='https://supaxsiylqysvzutwjrw.supabase.co';
const allowed=new Set(['owner_list_public_policy_updates_v1','owner_save_public_policy_draft_v1','owner_publish_public_policy_update_v1']);
const ROUTE='https://officialavora.github.io/funny-room-owner-panel/download/#policies';
export function policyGearVisible({staging,founder,actor}={}){
 return staging===true&&founder===true&&typeof actor==='string'&&actor.length>0;
}
export function makeBoundPolicyRpc({client,panelUrl,actor,isCurrent}){
 if(!actor||panelUrl!==STAGE||new URL(client.supabaseUrl).origin!==STAGE)throw Error('Matching Staging session is required');
 const validate=session=>{
  const token=session?.access_token;
  if(session?.user?.id!==actor||typeof token!=='string')return false;
  try{const raw=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');const c=JSON.parse(atob(raw.padEnd(Math.ceil(raw.length/4)*4,'=')));return c.iss===STAGE+'/auth/v1'&&c.sub===actor;}catch{return false;}
 };
 return async(name,args={})=>{
  if(!allowed.has(name)||!isCurrent())throw Error('Operation is not in scope');
  let timer,expired=false;
  const ctl=new AbortController();
  try{return await Promise.race([(async()=>{
   const before=await client.auth.getSession(),session=before?.data?.session;
   if(before.error||!validate(session)||!isCurrent()||expired)throw Error('Session changed');
   const query=client.rpc(name,args).setHeader('Authorization','Bearer '+session.access_token);
   const r=await query.abortSignal(ctl.signal);
   const after=await client.auth.getSession();
   if(after.error||!validate(after?.data?.session)||!isCurrent()||expired)throw Error('Session changed');
   if(r.error)throw r.error;
   return r.data;
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;ctl.abort();reject(Error('Could not verify the outcome'));},10000);})]);}
  finally{clearTimeout(timer);}
 };
}
const validKey=key=>typeof key==='string'&&/^[a-z0-9-]{2,50}$/.test(key);
function normalizePrivateRows(rows){
 if(!Array.isArray(rows)||rows.length>500)return null;
 const found=new Set();
 for(const x of rows){
  if(!validKey(x?.key)||found.has(x.key)||typeof x.title!=='string'||x.title.length>120||typeof x.body!=='string'||x.body.length>5000||!Number.isInteger(x.revision)||x.revision<1||typeof x.published!=='boolean')return null;
  found.add(x.key);
 }
 return rows;
}
export async function showFounderPolicySettings({root,rpc,isCurrent}){
 const d=root.ownerDocument,el=(tag,text='')=>Object.assign(d.createElement(tag),{textContent:text});
 const box=el('section'),heading=el('h3','Public policy revisions · Staging'),help=el('p','Drafts stay private. Review the exact text and publish only the saved revision. This does not replace the six existing legal pages.');
 const route=el('a','Open public policy reader');route.href=ROUTE;
 const form=el('form'),pick=el('select'),key=el('input'),title=el('input'),body=el('textarea'),preview=el('div'),status=el('p');
 const reload=el('button','Read latest'),save=el('button','Save private draft'),view=el('button','Preview exact saved text'),publish=el('button','Publish approved revision'),confirm=d.createElement('input');
 save.type='submit';reload.type=view.type=publish.type='button';key.required=title.required=body.required=true;title.maxLength=120;body.maxLength=5000;key.pattern='[a-z0-9-]{2,50}';confirm.type='checkbox';status.setAttribute('role','status');
 const label=(name,field)=>{const l=el('label',name);l.append(field);return l;};
 form.append(label('Saved draft ',pick),label('Draft slug ',key),label('Public title ',title),label('Public text ',body),reload,save,view,label('I approve this exact preview for publication ',confirm),publish);
 box.append(heading,help,route,form,preview,status);root.replaceChildren(box);
 let rows=[],chosen=null,revision=0,busy=false,locked=true,previewRevision=null;
 const exact=()=>!!chosen&&title.value===chosen.title&&body.value===chosen.body;
 const resetPreview=()=>{previewRevision=null;confirm.checked=false;preview.replaceChildren();};
 const buttons=()=>{pick.disabled=busy||locked;save.disabled=busy||locked;reload.disabled=busy;view.disabled=busy||locked||!exact();confirm.disabled=busy||locked||previewRevision!==revision||!exact();publish.disabled=confirm.disabled||!confirm.checked;};
 function reset(){
  chosen=rows.find(x=>x.key===pick.value)??null;revision=chosen?.revision??0;
  key.value=chosen?.key??'';key.readOnly=Boolean(chosen);title.value=chosen?.title??'';body.value=chosen?.body??'';resetPreview();buttons();
 }
 async function load(preferred=''){
  const data=normalizePrivateRows(await rpc('owner_list_public_policy_updates_v1'));
  if(!isCurrent())return false;
  if(!data)throw Error('Unexpected readback');
  rows=data;pick.replaceChildren(el('option','New update'));pick.options[0].value='';
  for(const row of rows){const o=el('option',row.title);o.value=row.key;pick.append(o);}
  pick.value=preferred;locked=false;reset();return true;
 }
 async function reloadNow(){
  if(busy||!isCurrent())return;
  busy=true;resetPreview();buttons();status.textContent='';
  try{if(await load(chosen?.key)&&isCurrent())status.textContent='Latest revisions read.';}
  catch{if(isCurrent()){locked=true;status.textContent='Could not verify revisions. Keep the public reader unchanged.';}}
  finally{busy=false;if(isCurrent())buttons();}
 }
 async function change(publishNow){
  if(!isCurrent()||busy||locked||publishNow&&publish.disabled)return;
  const input={p_key:key.value.trim(),p_title:title.value.trim(),p_body:body.value.trim(),p_revision:revision};
  if(!validKey(input.p_key)||!permittedPolicyText(input.p_title,input.p_body)){status.textContent='Use approved public text only. Remove links, email addresses and account or invite identifiers.';return;}
  busy=true;buttons();
  try{
   const cmd=publishNow?'owner_publish_public_policy_update_v1':'owner_save_public_policy_draft_v1';
   const result=await rpc(cmd,publishNow?{p_key:input.p_key,p_revision:revision}:input);
   if(!isCurrent())return;
   if(result!==input.p_revision+1||!await load(input.p_key))throw Error('Missing expected revision');
   if(!chosen||chosen.revision!==result||chosen.title!==input.p_title||chosen.body!==input.p_body||publishNow&&!chosen.published)throw Error('Write readback did not match');
   status.textContent=publishNow?'This revision is published on Staging.':'Draft saved privately.';
  }catch{if(isCurrent()){locked=true;resetPreview();status.textContent='Outcome unverified. Read latest before any retry.';}}
  finally{busy=false;if(isCurrent())buttons();}
 }
 pick.onchange=reset;
 form.oninput=()=>{if(!exact())resetPreview();buttons();};
 confirm.onchange=buttons;
 reload.onclick=()=>void reloadNow();
 view.onclick=()=>{if(view.disabled||!isCurrent())return;preview.replaceChildren(createPolicyTextCard(d,chosen));previewRevision=revision;confirm.checked=false;buttons();};
 save.onclick=null;form.onsubmit=event=>{event.preventDefault();if(form.reportValidity())void change(false);};
 publish.onclick=()=>void change(true);
 buttons();await reloadNow();
}
