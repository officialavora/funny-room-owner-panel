import {readPanelData} from './panel-read.js?v=20261220-readiness';

const projects=Object.freeze({staging:'supaxsiylqysvzutwjrw',production:'zspcgyhchaqpiyujyxqp'});
const keys=['shared_music','guest_mic','usd_instant_salary','usd_period_salary','usd_advance','usd_merchant_withdrawal','usd_company_withdrawal','usd_schedule'];
const routes=new Set(['sharedMusic','salaryPolicy']);
export function operationalControlRoute(row,environment){
 if(!row?.installed)return row?.control??null;
 if(['usd_advance','usd_merchant_withdrawal','usd_company_withdrawal'].includes(row.key))return 'usdFinance';
 if(row.key==='guest_mic'&&String(environment).toLowerCase()==='staging')return 'voiceProviders';
 return row.control;
}
export function validOperationalReadiness(value,{actor,environment}){
 return Boolean(value&&value.schema_version===1&&value.actor_id===actor&&value.environment===environment&&value.project_ref===projects[environment]&&value.runtime_certified===false&&Number.isFinite(Date.parse(value.checked_at))&&Array.isArray(value.checks)&&value.checks.length===keys.length&&new Set(value.checks.map(x=>x?.key)).size===keys.length&&value.checks.every(x=>x&&keys.includes(x.key)&&typeof x.title==='string'&&x.title.length<=100&&typeof x.installed==='boolean'&&(x.enabled===null||typeof x.enabled==='boolean')&&['not_applicable','admitted','held','missing'].includes(x.admission)&&typeof x.detail==='string'&&x.detail.length<=1000&&(x.control===null||routes.has(x.control))));
}

export async function showOperationalReadiness({root,client,isCurrent,environment,navigate,deadlineMs=15000}){
 const lane=String(environment).toLowerCase();if(!projects[lane]||!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Invalid operational readiness environment');
 const doc=root.ownerDocument,E=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text}),shell=E('section'),heading=E('h3','Release feature readiness · '+environment),status=E('p'),reload=E('button','Refresh feature readiness'),body=E('div');
 shell.className='card';status.setAttribute('role','status');reload.type='button';shell.append(heading,E('p','Configuration, server admission and working app behavior are separate. This read-only view never switches features on or certifies a release. Use each existing control to change its reviewed policy.'),status,reload,body);root.append(shell);
 let actor=null,busy=false,epoch=0;
 const current=()=>isCurrent()===true&&root.isConnected!==false;
 const stateText=row=>!row.installed?'Missing server implementation':row.admission==='held'?'Server admission held':row.enabled===true?'Server switch ON':row.enabled===false?'Server switch OFF':'Server API present';
 async function load(){
  if(busy||!current())return;busy=true;reload.disabled=true;body.replaceChildren();status.textContent='Reading current feature readiness…';const stamp=++epoch;let timer,expired=false;
  const active=()=>current()&&stamp===epoch&&!expired;
  try{
   const result=await Promise.race([(async()=>{
    const before=await client.auth.getUser(),id=before.data?.user?.id;if(!active()||before.error||!id||actor&&actor!==id)throw Error('Account changed');actor=id;
    const value=await readPanelData(client,'owner_read_operational_readiness_v1',{p_environment:lane},{isCurrent:active,timeoutMs:deadlineMs});
    const after=await client.auth.getUser();if(!active()||after.error||after.data?.user?.id!==actor)throw Error('Account changed');return value;
   })(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error('Read timed out'));},deadlineMs);})]);
   if(!active()||!validOperationalReadiness(result,{actor,environment:lane}))throw Error('Readiness response unavailable');
   const table=E('table'),head=E('tr');for(const label of ['Feature','Server state','What remains / control'])head.append(E('th',label));table.append(head);
   for(const row of result.checks){const tr=E('tr'),detail=E('td',row.detail);tr.append(E('td',row.title),E('td',stateText(row)),detail);
    const route=operationalControlRoute(row,lane);
    if(route&&typeof navigate==='function'){const names={sharedMusic:'shared music controls',salaryPolicy:'salary controls',usdFinance:'USD salary and Company controls',voiceProviders:'read-only Guest Mic readiness'};const button=E('button','Open '+names[route]);button.type='button';button.onclick=()=>{if(current())navigate(route);};detail.append(button);}
    table.append(tr);
   }
   body.replaceChildren(table);status.textContent='Checked '+result.checked_at+' · App/device acceptance remains unverified. No settings changed.';
  }catch{if(current()&&stamp===epoch){body.replaceChildren();status.textContent='Feature readiness could not be verified. Existing settings were not changed. Refresh before relying on this view.';}}
  finally{clearTimeout(timer);busy=false;if(current()&&stamp===epoch)reload.disabled=false;}
 }
 reload.onclick=load;await load();return {reload:load};
}

