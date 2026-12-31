import {readPanelData} from './panel-read.js?v=20261212';

export async function showBackendInventory({root,client,isCurrent,environment,contracts,deadlineMs=15000}){
 if(!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000||!Array.isArray(contracts?.calls)||contracts.calls.length>2000||new Set(contracts.calls.map(x=>x.name)).size!==contracts.calls.length||!contracts.calls.every(x=>/^[a-z][a-z0-9_]{1,100}$/.test(x.name)&&Array.isArray(x.files)&&(x.source_scope===undefined||x.source_scope==='held_unmounted_candidate')))throw Error('Invalid contract inventory');
 const doc=root.ownerDocument,el=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
 let busy=false,epoch=0,actor=null,snapshot=null;
 const current=()=>isCurrent()&&root.isConnected!==false;
 const shell=el('section'),title=el('h3','Server features · '+environment),summary=el('p'),search=el('input'),missingOnly=el('input'),missingLabel=el('label','Missing contracts only '),reload=el('button','Refresh server inventory'),body=el('div');
 search.type='search';search.placeholder='Search feature or server function';search.setAttribute('aria-label','Search server inventory');summary.setAttribute('role','status');missingOnly.type='checkbox';missingOnly.setAttribute('aria-label','Missing contracts only');missingLabel.prepend(missingOnly);
 shell.className='card';shell.append(title,el('p','Comparing the combined Staging candidate and official panel with this server. Staging-only and retained optional contracts can be absent from Production. Installed functions and execution permissions do not establish end-to-end app behavior. Contract names are technical server functions, not a count of app features. Held candidate labels do not authorize activation. OFF controls and missing contracts remain visible.'),summary,search,missingLabel,reload,body);root.replaceChildren(shell);
 function render(){
  if(!current()||!snapshot)return;
  const filter=search.value.trim().toLowerCase(),table=el('table'),head=el('tr');let shown=0,total=0;
  for(const text of ['Feature / contract','Server state','App / panel source'])head.append(el('th',text));table.append(head);
  for(const flag of snapshot.flags.filter(x=>!missingOnly.checked&&x.key.includes(filter))){const row=el('tr');row.append(el('td',flag.key),el('td',flag.enabled?'ON':'OFF'),el('td','Server switch · '+flag.updated_at));table.append(row);}
  for(const contract of snapshot.contracts.filter(x=>(!missingOnly.checked||!x.installed)&&x.name.includes(filter)).sort((a,b)=>Number(a.installed)-Number(b.installed)||a.name.localeCompare(b.name))){total++;if(shown++>=100)continue;
   const row=el('tr'),source=contracts.calls.find(x=>x.name===contract.name),state=contract.installed?(contract.overloads.some(x=>x.authenticated_execute)?'Installed · signed-in execute':'Installed · client execute denied'):'MISSING';
   row.append(el('td',contract.name),el('td',state),el('td',(source?.files||[]).join(', ')+(source?.source_scope==='held_unmounted_candidate'?' · Held candidate (not live mounted)':'')));table.append(row);
  }
  body.replaceChildren(table,el('p',total>100?'Showing 100 matching contracts. Search to narrow the list.':'All matching contracts shown.'));
 }
 const valid=r=>r?.schema_version===1&&r.actor_id===actor&&r.runtime_certified===false&&Number.isFinite(Date.parse(r.checked_at))&&Array.isArray(r.flags)&&Array.isArray(r.contracts)&&
 r.flags.every(x=>typeof x.key==='string'&&typeof x.enabled==='boolean'&&typeof x.updated_at==='string')&&
 r.contracts.length===contracts.calls.length&&new Set(r.contracts.map(x=>x.name)).size===contracts.calls.length&&r.contracts.every(x=>contracts.calls.some(c=>c.name===x.name)&&typeof x.installed==='boolean'&&Array.isArray(x.overloads)&&x.installed===(x.overloads.length>0)&&x.overloads.every(o=>typeof o.arguments==='string'&&typeof o.authenticated_execute==='boolean'&&typeof o.anonymous_execute==='boolean'));
 async function load(){
  if(busy||!current())return;busy=true;reload.disabled=true;snapshot=null;body.replaceChildren();summary.textContent='Reading current server…';const stamp=++epoch;
  let timer,expired=false;const active=()=>current()&&stamp===epoch&&!expired;
  try{
   const r=await Promise.race([(async()=>{const before=await client.auth.getUser();if(!active())throw Error();const id=before.data?.user?.id;if(before.error||!id||actor&&actor!==id)throw Error();actor=id;
   const value=await readPanelData(client,'owner_read_backend_inventory_v1',{p_contracts:contracts.calls.map(x=>x.name)},{isCurrent:active,timeoutMs:deadlineMs});
   const after=await client.auth.getUser();if(!active()||after.error||after.data?.user?.id!==actor)throw Error();return value;})(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error());},deadlineMs);})]);
   if(!active()||!valid(r))throw Error();
   snapshot=r;const installed=r.contracts.filter(x=>x.installed).length,heldMissing=r.contracts.filter(x=>!x.installed&&contracts.calls.some(c=>c.name===x.name&&c.source_scope==='held_unmounted_candidate')).length;summary.textContent=installed+' installed of '+r.contracts.length+' listed contract names · '+(r.contracts.length-installed)+' not installed'+(heldMissing?' (including '+heldMissing+' held candidates)':'')+' · '+r.flags.filter(x=>x.enabled).length+'/'+r.flags.length+' switches ON · checked '+r.checked_at;render();
  }catch{if(current()&&stamp===epoch)summary.textContent='Server inventory could not be verified. Refresh before relying on this list.';}
  finally{clearTimeout(timer);busy=false;if(current()&&stamp===epoch)reload.disabled=false;}
 }
 search.oninput=render;missingOnly.onchange=render;reload.onclick=load;await load();
}
