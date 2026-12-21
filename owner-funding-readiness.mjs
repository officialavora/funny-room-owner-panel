const urls=new Map([
 ['https://zspcgyhchaqpiyujyxqp.supabase.co','Production'],
 ['https://supaxsiylqysvzutwjrw.supabase.co','Staging']
]);
const bool=x=>typeof x==='boolean';
export function validateFundingReadiness(data,environment){
 if(!data||!['Production','Staging'].includes(environment)||!Array.isArray(data.rows)||data.rows.length<1||data.rows.length>200||!bool(data.typed_play_api)||data.policy_count!==data.rows.length||((environment==='Production')?!bool(data.production_demo_gate):data.production_demo_gate!==null))throw Error('Unverified funding inventory');
 const rows=data.rows,seen=new Set();
 for(const r of rows){
  if(!r||typeof r.game!=='string'||!/^[a-z0-9_]{1,80}$/.test(r.game)||seen.has(r.game)||!['adapter_ready','demo_enabled','main_enabled'].every(k=>bool(r[k]))||typeof r.revision!=='string'||!/^[1-9]\d*$/.test(r.revision))throw Error('Unverified funding row');
  seen.add(r.game);
 }
 for(const [key,flag] of [['adapter_ready_count','adapter_ready'],['demo_enabled_count','demo_enabled'],['main_enabled_count','main_enabled']])if(data[key]!==rows.filter(r=>r[flag]).length)throw Error('Funding count mismatch');
 return data;
}
export function fundingRowStatus(row,environment,gate){
 if(!row.adapter_ready)return 'Adapter pending';
 if(environment==='Production'&&gate===false)return row.demo_enabled?'Existing demo policy ON · new release held':'Server adapter ready · new release held';
 if(!row.demo_enabled&&!row.main_enabled)return 'Both wallet modes OFF';
 return 'Configured · device verification separate';
}
export async function showFundingReadiness({client,document,isCurrent=()=>true,deadlineMs=15000}){
 const environment=urls.get(client?.supabaseUrl);
 if(!environment||!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Official backend required');
 document.querySelectorAll('[data-scoped-inspection]').forEach(d=>d.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),status=E('p'),body=E('div'),refresh=E('button','Reload server inventory'),close=E('button','Close');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Game funding readiness');shell.className='dialog-card';status.setAttribute('role','status');refresh.type=close.type='button';
 shell.append(E('h3',environment+' · Game funding readiness'),E('p','Read-only database verification. Server-ready does not mean released or phone-tested. Existing wallet switches and balances are not changed here.'),status,body,refresh,close);dialog.append(shell);document.body.append(dialog);
 let alive=true,busy=false,actor=null,subscription,controller;
 const current=()=>alive&&isCurrent(),retire=()=>{if(!alive)return;alive=false;controller?.abort();subscription?.unsubscribe?.();dialog.remove();};
 dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});close.onclick=()=>dialog.close();dialog.showModal();
 async function read(){
  if(busy||!current())return;busy=true;refresh.disabled=true;body.replaceChildren();status.textContent='Verifying saved funding records…';
  const ctrl=controller=new AbortController();let timer;
  const check=()=>{if(!current()||ctrl.signal.aborted)throw Error('Request retired');};
  async function session(){
   const r=await client.auth.getSession();check();const s=r.data?.session;
   if(r.error||!s?.user?.id||!s.access_token||(actor&&actor!==s.user.id))throw Error('Account changed');
   actor=s.user.id;if(!subscription)subscription=client.auth.onAuthStateChange((_e,next)=>{if(next?.user?.id!==actor)dialog.close();})?.data?.subscription;
   return s;
  }
  try{
   const data=await Promise.race([(async()=>{const s=await session();let req=client.rpc('owner_game_funding_readiness_v2').setHeader('Authorization','Bearer '+s.access_token);if(typeof req.abortSignal==='function')req=req.abortSignal(ctrl.signal);const r=await req;check();await session();check();if(r.error)throw Error('Server rejected');return validateFundingReadiness(r.data,environment);})(),new Promise((_,reject)=>{timer=setTimeout(()=>{ctrl.abort();reject(Error('Timed out'));},deadlineMs)})]);
   check();
   body.append(E('p',data.adapter_ready_count+' / '+data.policy_count+' server adapters ready · '+data.demo_enabled_count+' Demo policy ON · '+data.main_enabled_count+' Main policy ON'));
   body.append(E('p',environment==='Production'?(data.production_demo_gate?'New Demo admission ON':'New Demo admission OFF · release held'):'Staging policy inventory · device test separate'));
   body.append(E('p',data.typed_play_api?'Typed play endpoint exists':'Typed play endpoint missing'));
   const table=E('table'),thead=E('thead'),head=E('tr'),tbody=E('tbody');
   for(const name of ['Game','Demo policy','Main policy','Revision','Server status']){const th=E('th',name);th.scope='col';head.append(th);}
   thead.append(head);
   for(const r of data.rows){const tr=E('tr');for(const v of [r.game,r.demo_enabled?'ON':'OFF',r.main_enabled?'ON':'OFF',r.revision,fundingRowStatus(r,environment,data.production_demo_gate)])tr.append(E('td',v));tbody.append(tr);}
   table.append(thead,tbody);const scroll=E('div');scroll.style.overflowX='auto';scroll.append(table);body.append(scroll);
   status.textContent='Server inventory verified. No settings changed.';
  }catch{if(current()){body.replaceChildren();status.textContent='Funding inventory unavailable or unverified. Reload before relying on it.';}}
  finally{clearTimeout(timer);if(controller===ctrl)controller=null;busy=false;if(current())refresh.disabled=false;else retire();}
 }
 refresh.onclick=read;await read();
}
