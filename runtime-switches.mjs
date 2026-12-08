const titles=Object.freeze({room_rocket:'Room Rocket',lucky_gifts:'Lucky Gifts'});
const valid=r=>r&&Object.hasOwn(titles,r.key)&&typeof r.enabled==='boolean'&&typeof r.revision==='string'&&Number.isFinite(Date.parse(r.revision));
export async function showRuntimeSwitches({root,rpc,isCurrent,back}){
 const d=root.ownerDocument,E=(tag,text='')=>Object.assign(d.createElement(tag),{textContent:text});
 const result=E('p'),list=E('div'),reload=E('button','Reload'),prior=E('button','Back to Settings');
 result.setAttribute('role','status');
 root.replaceChildren(E('h3','Runtime policy'),E('p','These switches control the listed features. Other eligibility and safety checks still apply.'),prior,reload,result,list);
 prior.onclick=back;
 let busy=false;
 async function read(){
  if(busy||!isCurrent())return;busy=true;reload.disabled=true;list.replaceChildren();result.textContent='Loading existing server policy…';
  try {
   const rows=await rpc('owner_load_web_runtime_controls_v1');
   if(!isCurrent())return;
   if(!Array.isArray(rows)||rows.some(r=>!valid(r))||new Set(rows.map(r=>r.key)).size!==rows.length)throw Error();
   result.textContent=rows.length?'':'No verified controls were returned.';
   list.replaceChildren(...rows.map(card));
  }catch{if(isCurrent())result.textContent='Could not verify runtime settings. No changes were sent.';}
  finally{busy=false;if(isCurrent())reload.disabled=false;}
 }
 function card(row){
  const section=E('section'),input=E('input'),checked=E('input'),why=E('label','Audit reason '),confirm=E('label','I reviewed this change '),button=E('button',row.enabled?'Turn OFF':'Turn ON');
  input.maxLength=500;checked.type='checkbox';why.append(input);confirm.append(checked);
  section.append(E('h4',titles[row.key]),E('p',row.enabled?'ON':'OFF'),why,confirm,button);
  const refresh=()=>{button.disabled=busy||!checked.checked||input.value.trim().length<8;};
  button.disabled=true;input.oninput=refresh;checked.onchange=refresh;
  button.onclick=async()=>{
   if(busy||button.disabled||!isCurrent())return;
   busy=true;button.disabled=true;reload.disabled=true;result.textContent='Verifying the change…';
   try{
    const x=await rpc('owner_save_web_runtime_control_v1',{p_key:row.key,p_enabled:!row.enabled,p_expected_updated_at:row.revision,p_reason:input.value.trim()});
    if(!isCurrent())return;
    if(!valid(x)||x.key!==row.key||x.enabled===row.enabled)throw Error();
    result.textContent='Saved. Reload to check the current server state.';
    list.replaceChildren();
   }catch{if(isCurrent()){result.textContent='Outcome not verified. Reload before making another change.';list.replaceChildren();}}
   finally{busy=false;if(isCurrent())reload.disabled=false;}
  };
  return section;
 }
 reload.onclick=read;
 await read();
}
