const roles={bd:'BD',bd_leader:'BDM (BD Manager)',manager:'Manager',assistant_manager:'Assistant Manager',admin:'Admin',super_admin:'Super Admin',country_manager:'Country Manager',co_owner:'Co-Owner',root_founder:'Founder'};
const schedules={instant:'Instant',after_24_hours:'After 24 hours',daily:'Daily',weekly:'Weekly',every_15_days:'Every 15 days',monthly:'Monthly'};
const decimal=n=>Number.isSafeInteger(n)?(n/100).toFixed(2):'';
const scaled=v=>{const m=/^(0|[1-9][0-9]{0,9})(?:\.([0-9]{1,2}))?$/.exec(v.trim());if(!m)throw Error('Use up to two decimal places.');return Number(m[1])*100+Number((m[2]||'').padEnd(2,'0'));};
export async function showSalaryCatalogueDraft({root,rpc,isCurrent}){
 const d=root.ownerDocument, E=(tag,text='')=>Object.assign(d.createElement(tag),{textContent:text});
 let row,busy=false;
 const section=E('section'),open=E('button','Open salary draft editor'),status=E('p'),body=E('div');
 status.setAttribute('role','status');section.className='section';open.className='mini';open.type='button';
 section.append(E('h3','New salary catalogue'),E('p','Create a separate draft. Saving here never starts payouts or changes the current policy.'),open,status,body);
 root.append(section);
 function field(parent,label,value,type='text'){const l=E('label',label+' '),i=E('input');i.type=type;i.value=value??'';l.append(i);parent.append(l);return i;}
 const button=(p,label,onClick)=>{const b=E('button',label);b.className='mini';b.type='button';b.onclick=onClick;p.append(b);return b;};
 async function load(){
  if(busy||!isCurrent())return;busy=true;open.disabled=true;body.replaceChildren();status.textContent='Checking the Stage salary draft…';
  try{const x=await rpc('owner_load_salary_catalogue_draft_v1');if(!isCurrent())return;apply(x);status.textContent='';}
  catch{if(isCurrent())status.textContent='The draft could not be verified here.';}
  finally{busy=false;if(isCurrent())open.disabled=false;}
 }
 function apply(x){
  if(x?.payable!==false||!Number.isSafeInteger(x.revision)||x.catalogue?.status!=='reference_only_not_payable')throw Error();
  const v=x.draft??x.catalogue;if(!Array.isArray(v.staff)||!Array.isArray(v.tiers))throw Error();row=x;
  const f=E('form');f.onsubmit=e=>e.preventDefault();body.replaceChildren(E('p','Draft revision '+x.revision),f);
  const scope=field(f,'Country code or *',v.scope),zone=field(f,'Timezone',v.timezone),date=field(f,'Proposed effective date',x.draft?.effectiveDate,'date');
  const cycle=E('select');for(const [key,label] of Object.entries(schedules)){const opt=E('option',label);opt.value=key;cycle.append(opt);}
  cycle.value=v.cycle;const label=E('label','Payment cadence to propose ');label.append(cycle);f.append(label);
  const agency=field(f,'Agency commission (%)',decimal(v.agencyRateBps)),min=field(f,'Agency payout minimum (USD)',decimal(v.agencyReleaseMinimumCents));
  const normal=field(f,'Normal gift target (%)',decimal(v.normalGiftTargetBps)),lucky=field(f,'Lucky gift target (%)',decimal(v.luckyGiftTargetBps));
  const tBox=E('fieldset'),sBox=E('fieldset');tBox.append(E('legend','Host targets'));sBox.append(E('legend','Staff rate drafts'));f.append(tBox,sBox);
  const tiers=[],staff=new Map();
  function tier(data){if(tiers.length>=40)return;const line=E('div');tBox.append(line);const x={target:field(line,'Coins',data?.target),host:field(line,'USD',decimal(data?.hostCents))};tiers.push(x);
   button(line,'Remove tier',()=>{if(!busy&&tiers.length>1){tiers.splice(tiers.indexOf(x),1);line.remove();}});}
  v.tiers.forEach(tier);button(tBox,'Add Host tier',()=>{if(!busy)tier();});
  for(const [key,name] of Object.entries(roles)){const line=E('div');sBox.append(line);
   const old=v.staff.find(x=>x.key===key),enabled=field(line,'Include '+name,'','checkbox');enabled.checked=Boolean(old);
   staff.set(key,{enabled,rate:field(line,name+' (%)',decimal(old?.rateBps)),min:field(line,name+' minimum USD',decimal(old?.qualifiedBaseMinimumCents))});
  }
  const reason=field(f,'Audit reason',''),confirm=field(f,'I reviewed these draft-only changes','','checkbox');
  const save=button(f,'Save separate draft',async()=>{
   if(busy||!isCurrent())return;
   if(!confirm.checked||reason.value.trim().length<8||reason.value.trim().length>500){status.textContent='Confirm and add an audit reason (8–500 characters).';return;}
   let payload;try{payload={scope:scope.value.trim().toUpperCase(),timezone:zone.value.trim(),cycle:cycle.value,effectiveDate:date.value||null,
    agencyRateBps:scaled(agency.value),agencyReleaseMinimumCents:scaled(min.value),normalGiftTargetBps:scaled(normal.value),luckyGiftTargetBps:scaled(lucky.value),
    tiers:tiers.map(x=>({target:x.target.value.trim(),hostCents:scaled(x.host.value)})),
    staff:[...staff].filter(([,x])=>x.enabled.checked).map(([key,x])=>({key,rateBps:scaled(x.rate.value),qualifiedBaseMinimumCents:scaled(x.min.value)}))};}
   catch(e){status.textContent=e.message;return;}
   busy=true;open.disabled=true;save.disabled=true;
   for(const x of f.querySelectorAll('input,button,select'))x.disabled=true;
   try{const y=await rpc('owner_save_salary_catalogue_draft_v1',{p_expected_revision:row.revision,p_draft:payload,p_reason:reason.value.trim()});
    if(isCurrent()){apply(y);status.textContent='Saved draft only; no payout or active policy changed.';}}
   catch{if(isCurrent()){status.textContent='Outcome not verified. Reload before retrying.';body.replaceChildren();}}
   finally{busy=false;if(isCurrent())open.disabled=false;}
  });
 }
 open.onclick=load;
}
