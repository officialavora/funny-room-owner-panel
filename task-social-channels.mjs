const stableKey=/^[A-Za-z][A-Za-z0-9_-]{0,39}$/;
const hostPattern=/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const revision=/^[1-9][0-9]*$/;
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===keys.slice().sort().join('|');
const fail=()=>{throw Error('Social channel receipt mismatch. Refresh Tasks.');};
const hostsValid=hosts=>Array.isArray(hosts)&&hosts.length>=1&&hosts.length<=20&&new Set(hosts).size===hosts.length&&hosts.every(h=>typeof h==='string'&&h.length<=253&&hostPattern.test(h));
const rowValid=r=>exact(r,['key','revision','label','enabled','order','hosts'])&&typeof r.key==='string'&&stableKey.test(r.key)&&typeof r.revision==='string'&&revision.test(r.revision)&&BigInt(r.revision)<=9223372036854775807n&&typeof r.label==='string'&&r.label.trim()===r.label&&r.label.length>=1&&r.label.length<=50&&typeof r.enabled==='boolean'&&Number.isInteger(r.order)&&r.order>=0&&r.order<=1000&&hostsValid(r.hosts);
const rowsValid=arr=>Array.isArray(arr)&&arr.every(rowValid)&&new Set(arr.map(r=>r.key.toLowerCase())).size===arr.length;
export function socialChannelReceipt(raw,actor,environment){
 if(!exact(raw,['actor_id','environment','publish_available','active','drafts'])||!actor||raw.actor_id!==actor||!['staging','production'].includes(environment)||raw.environment!==environment||typeof raw.publish_available!=='boolean'||!rowsValid(raw.active)||!rowsValid(raw.drafts)||raw.active.some(r=>!raw.drafts.some(d=>d.key===r.key)))fail();
 return raw;
}
export function socialChannelDraft(values,old,environment){
 const key=String(values.key??'').trim(),label=String(values.label??'').trim(),order=String(values.order??'').trim(),reason=String(values.reason??'').trim();
 const hosts=String(values.hosts??'').split(',').map(h=>h.trim());
 if(!['staging','production'].includes(environment)||!stableKey.test(key)||old&&old.key!==key||!label||label.length>50||typeof values.enabled!=='boolean'||!/^\d{1,4}$/.test(order)||Number(order)>1000||!hostsValid(hosts)||reason.length<5||reason.length>500)throw Error('Enter a stable key, label, valid official domains, display order and audit reason.');
 return {p_environment:environment,p_channel:key,p_expected_revision:old?.revision??'0',p_label:label,p_enabled:values.enabled,p_order:Number(order),p_hosts:hosts,p_reason:reason};
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function verifySocialDraftSave(raw,before,args,actor,environment){
 const result=socialChannelReceipt(raw,actor,environment),row=result.drafts.find(r=>r.key===args.p_channel),old=before.drafts.find(r=>r.key===args.p_channel);
 if(result.publish_available!==before.publish_available||!same(result.active,before.active)||!row||row.revision!==String(BigInt(args.p_expected_revision)+1n)||row.label!==args.p_label||row.enabled!==args.p_enabled||row.order!==args.p_order||!same(row.hosts,args.p_hosts)||result.drafts.length!==before.drafts.length+(old?0:1)||!same(result.drafts.filter(r=>r.key!==args.p_channel),before.drafts.filter(r=>r.key!==args.p_channel)))fail();
 return result;
}
export async function mountSocialChannels({host,rpc,actor,environment,isCurrent,onBusy=()=>{}}){
 let current=null,pending=false,uncertain=false;
 const alive=()=>host.isConnected&&isCurrent();
 const make=(tag,txt,parent=host)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;parent.appendChild(n);return n;};
 function controls(disabled){host.querySelectorAll('input,textarea,button,select').forEach(n=>n.disabled=disabled||uncertain&&n.dataset.refresh!=='yes'||n.dataset.fixed==='yes');}
 async function load(){if(pending||!alive())return;pending=true;onBusy(true);try{const data=socialChannelReceipt(await rpc('owner_load_task_social_channels_v1'),actor,environment);if(!alive())return;current=data;uncertain=false;render();}catch(e){if(alive()){host.replaceChildren();make('h3','Social posting channels');make('p','Unavailable: '+String(e.message||e));const b=make('button','Refresh');b.type='button';b.dataset.refresh='yes';b.onclick=load;}}finally{pending=false;if(alive()){onBusy(false);controls(false);}}}
 function render(){
  host.replaceChildren();make('h3','Social posting channels');make('p','Current channels are shown separately from proposed settings. Existing reviewed rewards and history stay unchanged.');
  const refresh=make('button','Refresh channels');refresh.type='button';refresh.dataset.refresh='yes';refresh.onclick=load;
  make('h4','Current channel mirror');const list=make('ul',null);current.active.forEach(r=>make('li',r.label+' · '+(r.enabled?'Enabled':'Disabled'),list));
  make('h4','Channel proposals');make('p','Save proposal only. Publishing new channels requires verified canonical evidence and claim integration.'); 
  const choices=make('select',null);choices.setAttribute('aria-label','Choose social channel proposal');
  let option=make('option','Add new channel',choices);option.value='';
  for(const r of current.drafts){option=make('option',r.label+' · '+(r.enabled?'Proposed ON':'Proposed OFF'),choices);option.value=r.key;}
  const area=make('div',null);const status=make('p','');status.setAttribute('role','status');choices.onchange=()=>form(current.drafts.find(r=>r.key===choices.value));form(current.drafts[0]);choices.value=current.drafts[0]?.key??'';
  function form(old){
   area.replaceChildren();const edit=make('form',null,area);
   const field=(caption,val,type='text')=>{const label=make('label',caption,edit);const el=make('input',null,label);el.type=type;if(type==='checkbox')el.checked=Boolean(val);else el.value=val??'';return el;};
   const key=field('Stable channel key',old?.key);if(old){key.readOnly=true;key.dataset.fixed='yes';key.disabled=true;}
   const label=field('Display label',old?.label),enabled=field('Proposed ON (OFF removes from future admission)',old?.enabled??false,'checkbox'),order=field('Display order',old?.order??0,'number'),hosts=field('Official post domains, comma separated',old?.hosts.join(', ')??''),reason=field('Audit reason','');
   const save=make('button','Save channel proposal',edit);save.type='submit';
   edit.onsubmit=async ev=>{ev.preventDefault();if(pending||uncertain||!alive())return;let args;try{args=socialChannelDraft({key:key.value,label:label.value,enabled:enabled.checked,order:order.value,hosts:hosts.value,reason:reason.value},old,environment);}catch(e){status.textContent=e.message;return;}
    pending=true;onBusy(true);controls(true);try{const next=verifySocialDraftSave(await rpc('owner_save_task_social_channel_draft_v1',args),current,args,actor,environment);if(!alive())return;current=next;render();const s=host.querySelector('[role=status]');if(s)s.textContent='Saved proposal only. No change to live task channels.';}catch(e){if(alive()){uncertain=true;status.textContent='Not verified: '+String(e.message||e)+' Refresh channels before another save.';}}finally{pending=false;if(alive()){onBusy(false);controls(false);}}
   };
  }
 }
 await load();
}
