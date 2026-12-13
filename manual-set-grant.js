import{reserveGrantRequest}from'./store-grant-journal.js?v=20261213';
const uuid=x=>typeof x==='string'&&/^[0-9a-f-]{36}$/.test(x);
export async function showManualSetGrant({client,document,set,environment,storage,isCurrent=()=>true,deadlineMs=15000,makeRequestId=()=>crypto.randomUUID()}){
 if(!set||typeof set.code!=='string'||!['production','staging'].includes(environment)||!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Invalid set grant');
 document.querySelectorAll('[data-scoped-inspection]').forEach(old=>old.close());const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),form=E('form'),id=E('input'),days=E('input'),reason=E('textarea'),check=E('button','Check recipient'),save=E('button','Grant matching set'),reload=E('button','Reload recipient'),close=E('button','Close'),status=E('p');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Grant matching set');shell.className='dialog-card';status.setAttribute('role','status');id.name='public_id';id.inputMode='numeric';days.name='days';days.inputMode='numeric';reason.name='reason';reason.maxLength=500;save.type='submit';check.type=reload.type=close.type='button';
 const field=(label,input)=>{const e=E('label',label);e.append(input);return e};form.append(field('Permanent recipient ID',id),check,field('Days · blank means permanent',days),field('Audit reason · 5–500 characters',reason),save);
 shell.append(E('h3','Grant matching set'),E('p',String(set.name||set.code)),E('p','Check the recipient before granting. This assigns set props, not an official role. Store purchase availability stays unchanged.'),form,reload,status,close);dialog.append(shell);document.body.append(dialog);
 let live=true,busy=false,actor=null,subscription,verified=null,expired=false;const pending=new Set(),current=()=>live&&isCurrent(),cancel=()=>{for(const stop of[...pending])stop()};
 const controls=()=>{for(const el of[id,days,reason,check])el.disabled=busy;save.disabled=busy||!verified;reload.disabled=busy};
 const retire=()=>{if(!live)return;live=false;cancel();subscription?.unsubscribe?.();dialog.remove()};dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});close.onclick=()=>dialog.close();dialog.showModal();status.textContent='No recipient checked. No grant sent.';controls();
 async function bounded(action){let stop;const controller=new AbortController();try{return await Promise.race([Promise.resolve().then(()=>{if(!current()||expired)throw Error();return action(controller.signal)}),new Promise((_,reject)=>{stop=()=>{controller.abort();reject(Error('Retired'))};pending.add(stop)})]);}finally{pending.delete(stop)}}
 async function session(){const r=await bounded(()=>client.auth.getSession()),s=r.data?.session;if(r.error||!uuid(s?.user?.id)||!s.access_token||actor&&s.user.id!==actor)throw Error();actor=s.user.id;if(!subscription)subscription=client.auth.onAuthStateChange((_event,next)=>{if(next?.user?.id!==actor)dialog.close()})?.data?.subscription;return s;}
 async function request(name,args,token){return bounded(signal=>client.rpc(name,args).setHeader('Authorization','Bearer '+token).abortSignal(signal));}
 async function run(action,write=false){if(busy||!current())return;busy=true;expired=false;controls();status.textContent=write?'Verifying set grant…':'Checking recipient…';const timer=setTimeout(()=>{expired=true;cancel()},deadlineMs);
 try{const s=await session();if(!current()||expired)return;const r=await action(s);if(!current()||expired)return;await session();if(!current()||expired||r.error)throw Error();return r.data;}
 catch{if(current())status.textContent=write?'Outcome unverified. Check the same recipient to verify the saved request.':'Recipient could not be verified.';}
 finally{clearTimeout(timer);busy=false;if(live&&!isCurrent()){dialog.close();retire()}else if(current())controls();}}
 const parseId=()=>/^[1-9][0-9]{3,14}$/.test(id.value.trim())&&Number.isSafeInteger(Number(id.value.trim()))?Number(id.value.trim()):null;
 const invalidate=()=>{verified=null;controls();};id.oninput=invalidate;
 async function lookup(){if(busy||!current())return;verified=null;const publicId=parseId();if(publicId===null){status.textContent='Enter a valid permanent ID.';controls();return;}
 const row=await run(s=>request('lookup_transaction_recipient',{p_public_id:publicId,p_require_seller:false},s.access_token));if(!current()||row===undefined)return;
 if(!uuid(row?.id)||String(row.public_id)!==String(publicId)||parseId()!==publicId){status.textContent='Recipient response unverified.';return;}
 verified={userId:row.id,publicId};status.textContent='Checked recipient: '+String(row.display_name||'User')+' · ID '+publicId+'. Review duration and reason before granting.';controls();}
 check.onclick=reload.onclick=lookup;
 form.onsubmit=async event=>{event.preventDefault();if(busy||!current()||!verified||parseId()!==verified.publicId)return;
 const raw=days.value.trim(),duration=raw===''?null:/^[1-9][0-9]{0,3}$/.test(raw)?Number(raw):NaN,why=reason.value.trim();
 if(duration!==null&&(!Number.isSafeInteger(duration)||duration<1||duration>3650)||Array.from(why).length<5||Array.from(why).length>500){status.textContent='Enter 1–3650 days or blank, and a reason of 5–500 characters.';return;}
 const target=verified;verified=null;const payload={p_public_id:target.publicId,p_expected_user_id:target.userId,p_set:set.code,p_days:duration,p_reason:why};
 const row=await run(async s=>{const requestId=await bounded(()=>reserveGrantRequest({actor:s.user.id,environment,payload,storage,makeRequestId}));if(!current()||expired||parseId()!==target.publicId)throw Error();return request('owner_grant_store_set_v1',{...payload,p_request_id:requestId},s.access_token);},true);
 if(!current()||row===undefined)return;
 if(!row||row.set!==set.code||row.user_id!==target.userId||String(row.public_id)!==String(target.publicId)||!Array.isArray(row.grants)||!row.grants.length||!row.grants.every(x=>x&&typeof x.code==='string'&&uuid(x.grant_id))){status.textContent='Grant receipt unverified. Check the same recipient before another request.';return;}
 status.textContent='Saved grant verified for ID '+target.publicId+' · '+row.grants.length+' props. The same request reuses its saved receipt.';controls();};
}
