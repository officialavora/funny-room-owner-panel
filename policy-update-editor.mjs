import {createPolicyUpdateCard} from './download/policies/updates.mjs';
// Mounted only on the existing Founder Settings page. Server repeats this check.
export async function showPolicyUpdates({root,rpc,isCurrent=()=>true}){
 const d=root.ownerDocument;
 const el=(tag,text='')=>Object.assign(d.createElement(tag),{textContent:text});
 const container=el('section'),header=el('h3','Policy Updates'),form=el('form'),key=el('input'),title=el('input'),body=el('textarea');
 const preview=el('details'),previewBody=el('div');
 preview.append(el('summary','Preview before publishing'),previewBody);
 const message=el('p'),pick=el('select'),save=el('button','Save draft'),publish=el('button','Publish saved draft'),revisionText=el('p'),confirm=el('input');
 message.setAttribute('role','status');key.pattern='[a-z0-9-]{2,50}';key.required=true;title.required=true;title.maxLength=120;body.required=true;body.maxLength=5000;
 publish.type='button';save.type='submit';confirm.type='checkbox';
 const label=(text,field)=>{const l=el('label',text);l.append(field);return l;};
 form.append(label('Edit an update ',pick),label('Update key ',key),label('Title ',title),label('Plain-text update ',body),save,label('I reviewed this saved draft for public release ',confirm),publish);
 container.append(header,el('p','Drafts stay private. Publishing adds an update to Policy Center; it does not replace the official policy pages.'),form,revisionText,preview,message);
 root.replaceChildren(container);
 let rows=[],revision=0,busy=false,selected=null;
 function reset(){
  selected=rows.find(x=>x.key===pick.value)??null;revision=selected?.revision??0;
  key.value=selected?.key??'';key.readOnly=Boolean(selected);title.value=selected?.title??'';body.value=selected?.body??'';confirm.checked=false;
  refresh();
 }
 function clean(){return selected&&title.value===selected.title&&body.value===selected.body;}
 function refresh(){
  const card=preview.open?createPolicyUpdateCard(d,{title:title.value,body:body.value}):null;
  previewBody.replaceChildren(...(card?[card]:preview.open?[el('p','Add a title and text to see the preview.')]:[]));
  revisionText.textContent=selected?(selected.published?'A version of this update is published.':'This update has not been published.'):'New update';
  publish.disabled=busy||!clean()||!confirm.checked;save.disabled=busy;pick.disabled=busy;key.disabled=busy;title.disabled=busy;body.disabled=busy;confirm.disabled=busy;
 }
 async function read(preferred){
  const result=await rpc('owner_list_public_policy_updates_v1');
  if(!isCurrent())return;
  if(!Array.isArray(result))throw Error('Invalid response');
  rows=result;pick.replaceChildren(el('option','New update'));
  pick.options[0].value='';
  rows.forEach(row=>{const o=el('option',row.title);o.value=row.key;pick.append(o);});
  pick.value=preferred??'';reset();
 }
 preview.ontoggle=refresh;
 pick.onchange=reset;
 form.oninput=()=>{if(!clean())confirm.checked=false;refresh();};
 async function mutate(name,args){
  if(busy||!isCurrent())return;busy=true;refresh();
  try{
   await rpc(name,args);
   if(!isCurrent())return;
   await read(args.p_key);
   if(isCurrent())message.textContent=name.includes('publish')?'Published.':'Draft saved.';
  }catch{if(isCurrent())message.textContent='Could not verify the change. Reload before retrying.';}
  finally{busy=false;if(isCurrent())refresh();}
 }
 form.onsubmit=e=>{e.preventDefault();if(!form.reportValidity())return;
  void mutate('owner_save_public_policy_draft_v1',{p_key:key.value,p_title:title.value,p_body:body.value,p_revision:revision});};
 publish.onclick=()=>{if(!publish.disabled)void mutate('owner_publish_public_policy_update_v1',{p_key:key.value,p_revision:revision});};
 try{await read();}catch{if(isCurrent())root.replaceChildren(el('p','Policy Updates is not connected here. The official policy pages are unchanged.'));}
}
