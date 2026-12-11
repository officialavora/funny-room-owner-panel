const integer=value=>{
 if(typeof value==='number'&&!Number.isSafeInteger(value))return 'Unavailable';
 const text=String(value??'');
 return /^-?\d+$/.test(text)?BigInt(text).toLocaleString('en-US'):'Unavailable';
};
export async function showFinanceInspection({client,document,isCurrent=()=>true,deadlineMs=15000}){
 if(!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Invalid read deadline');
 document.querySelectorAll('[data-scoped-inspection]').forEach(old=>old.close());
 const dialog=document.createElement('dialog');dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','User finance report');
 const shell=document.createElement('div');shell.className='dialog-card';
 const title=document.createElement('h3');title.textContent='User finance report';
 const form=document.createElement('form');
 const label=document.createElement('label');label.textContent='Permanent user ID';
 const input=document.createElement('input');input.name='publicId';input.inputMode='numeric';label.append(input);
 const load=document.createElement('button');load.type='submit';load.className='primary';load.textContent='Load report';
 const status=document.createElement('p');status.setAttribute('role','status');
 const content=document.createElement('div');
 const close=document.createElement('button');close.type='button';close.textContent='Close';close.onclick=()=>dialog.close();
 form.append(label,load);shell.append(title,form,status,content,close);dialog.append(shell);document.body.append(dialog);
 let live=true,busy=false,subscription,actor=null,expired=false;
 const cancellations=new Set(),current=()=>live&&isCurrent();
 const cancelReads=()=>{for(const cancel of [...cancellations])cancel();};
 const retire=()=>{if(!live)return;live=false;cancelReads();subscription?.unsubscribe?.();dialog.remove();};
 dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});dialog.showModal();
 async function bounded(read){
  const controller=new AbortController();let cancel;
  try{return await Promise.race([
   Promise.resolve().then(()=>{if(expired||!current())throw Error('Retired');const task=read();return typeof task?.abortSignal==='function'?task.abortSignal(controller.signal):task;}),
   new Promise((_,reject)=>{cancel=()=>{controller.abort();reject(Error('Retired'));};cancellations.add(cancel);}),
  ]);}finally{cancellations.delete(cancel);}
 }
 const row=(parent,label,value)=>{const term=document.createElement('dt'),data=document.createElement('dd');term.textContent=label;data.textContent=value;parent.append(term,data);};
 form.onsubmit=async event=>{
  event.preventDefault();if(busy||!current())return;
  const id=input.value.trim();
  if(!/^[1-9]\d{0,18}$/.test(id)||BigInt(id)>9223372036854775807n){status.textContent='Enter a valid permanent user ID.';return;}
  busy=true;expired=false;load.disabled=true;input.disabled=true;content.replaceChildren();status.textContent='Loading authorized finance records…';
  // One total waiting budget across auth, both parallel reads and account recheck.
  const deadline=setTimeout(()=>{expired=true;cancelReads();},deadlineMs);
  try{
   const auth=await bounded(()=>client.auth.getUser());if(!current())return;
   const next=auth.data?.user?.id;if(auth.error||!next||actor&&actor!==next)throw Error('Account changed');
   actor=next;
   if(!subscription)subscription=client.auth.onAuthStateChange?.((_event,session)=>{if(session?.user?.id!==actor)dialog.close();})?.data?.subscription;
   const [dashboard,history]=await Promise.all([
    bounded(()=>client.rpc('owner_finance_dashboard_exact_v1',{p_public_id:id})),
    bounded(()=>client.rpc('owner_finance_report_exact_v1',{p_public_id:id,p_limit:200})),
   ]);
   if(!current())return;
   const latest=await bounded(()=>client.auth.getUser());if(!current())return;
   if(latest.error||latest.data?.user?.id!==actor||dashboard.error||history.error)throw Error('Unavailable');
   const d=dashboard.data,records=history.data;
   if(!d||Array.isArray(d)||typeof d!=='object'||typeof d.public_id==='number'&&!Number.isSafeInteger(d.public_id)||String(d.public_id)!==id||!Array.isArray(records)||records.length>200||records.some(x=>!x||typeof x!=='object'||Array.isArray(x)))throw Error('Invalid report');
   const heading=document.createElement('h4');heading.textContent=String(d.display_name??'Member')+' · ID '+id;
   const balances=document.createElement('dl');
   for(const [label,key] of [['Coins','coin_balance'],['Diamonds','diamond_balance'],['Seller inventory','seller_balance'],['Gifts sent','gift_sent_total'],['Gifts received','gift_received_total'],['Recharged coins','recharge_total'],['Diamonds exchanged','diamond_exchanged_total']])row(balances,label,integer(d[key]));
   const table=document.createElement('table'),head=document.createElement('thead'),body=document.createElement('tbody'),headers=document.createElement('tr');
   for(const text of ['When','Category','Direction','Coins','Diamonds','Seller inventory','Other ID','Room ID','Note']){const th=document.createElement('th');th.textContent=text;headers.append(th);}head.append(headers);
   for(const record of records){const tr=document.createElement('tr');for(const key of ['created_at','category','direction','coin_delta','diamond_delta','seller_delta','counterparty_public_id','room_public_id','note']){const td=document.createElement('td');td.textContent=['coin_delta','diamond_delta','seller_delta','counterparty_public_id','room_public_id'].includes(key)?record[key]==null?'—':integer(record[key]):String(record[key]??'—');tr.append(td);}body.append(tr);}
   const wrap=document.createElement('div');wrap.className='table-wrap';table.append(head,body);wrap.append(table);content.append(heading,balances,wrap);status.textContent=records.length?'Latest '+records.length+' authorized records (maximum 200).':'No recorded finance events for this user.';
  }catch(_error){cancelReads();if(current()){content.replaceChildren();status.textContent='Finance report unavailable for this account and user scope. Retry when ready.';}}
  finally{clearTimeout(deadline);busy=false;if(live&&!isCurrent()){dialog.close();retire();}else if(current()){load.disabled=false;input.disabled=false;}}
 };
}
