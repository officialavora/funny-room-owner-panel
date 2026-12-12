import {createFundingOwner} from './game-funding-owner.mjs';
export async function showGameFunding({root,client,isCurrent,toast}){
 let actor=null,busy=false;
 const current=()=>isCurrent()===true;
 async function identity(){const {data,error}=await client.auth.getUser();if(error||!data?.user?.id||actor&&actor!==data.user.id)throw Error('Owner account changed. Reopen Game Wallets.');actor=data.user.id;if(!current())throw Error('Owner page changed');}
 const controller=createFundingOwner({environment:client.supabaseUrl,uuid:()=>crypto.randomUUID(),isCurrent:()=>current(),rpc:async(name,args)=>{await identity();const response=await client.rpc(name,args);await identity();return response;}});
 root.replaceChildren();
 const element=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
 const section=element('section');section.className='glass';root.append(section);
 section.append(element('h2','Game Wallets'),element('p','Demo and Main balances are separate. Accepted bets retain their wallet through payout or refund. Enabling Main changes real app-coin spending for that game.'));
 const status=element('p','Loading verified server policies…');status.setAttribute('role','status');
 const reload=element('button','Reload policies'),retry=element('button','Retry the exact pending save');retry.hidden=true;
 const list=element('div');section.append(status,reload,retry,list);
 function controls(){section.querySelectorAll('input,button').forEach(e=>e.disabled=busy);if(!busy)list.querySelectorAll('[data-unready]').forEach(e=>e.disabled=true);retry.hidden=!controller.pending;}
 async function task(work){if(busy||!current())return;busy=true;controls();try{await work();if(current())status.textContent='Verified server policies loaded.';}catch(e){if(current()){status.textContent=e.message;toast?.(e.message,true);}}finally{busy=false;if(current())controls();}}
 function render(rows){list.replaceChildren();for(const row of rows){
  const card=element('form');card.dataset.game=row.game;card.className='card';
  card.append(element('h3',row.game.replaceAll('_',' ')),element('p',row.adapter_ready?'Server wallet adapter verified':'Wallet adapter awaiting integration; Main remains locked'));
  const demo=element('input');demo.type='checkbox';demo.checked=row.demo_enabled;demo.name='demo';
  const main=element('input');main.type='checkbox';main.checked=row.main_enabled;main.name='main';if(!row.adapter_ready)main.dataset.unready='true';
  for(const [input,text] of [[demo,'Demo enabled'],[main,'Main enabled']]){const label=element('label');label.append(input,document.createTextNode(' '+text));card.append(label);}
  const reason=element('input');reason.name='reason';reason.required=true;reason.minLength=3;reason.maxLength=500;reason.placeholder='Reason for change';
  const save=element('button','Save wallet policy');save.type='submit';card.append(reason,save,element('p','Revision '+row.revision));
  card.onsubmit=e=>{e.preventDefault();void task(async()=>{await controller.save({game:row.game,demo:demo.checked,main:main.checked,reason:reason.value});render(await controller.load());toast?.('Wallet policy saved');});};
  list.append(card);
  if(['ludo','carrom'].includes(row.game)){
   const form=element('form');form.dataset.skillSettings=row.game;form.className='card';form.append(element('h3',row.game+' · match stakes'),element('p','New tables capture these rules. Online paid matches require exactly two consenting human players. Existing matches retain their captured stakes and return rate.'));
   const fields={stake:['Default entry (0 keeps practice free)',row.skill_stake??0,0,1000000],solo:['Solo win multiplier',row.skill_solo_multiplier??2,1,10],percent:['Online winner return (% of both entries)',row.skill_return_percent??75,1,100],inactive:['Inactive match refund after seconds',row.skill_inactive_seconds??1800,300,86400]};
   for(const [key,[label,value,min,max]] of Object.entries(fields)){const wrap=element('label',label),input=element('input');input.type='number';input.name=key;input.value=String(value);input.min=String(min);input.max=String(max);input.step='1';input.required=true;wrap.append(input);form.append(wrap);}
   const why=element('input');why.name='reason';why.required=true;why.minLength=3;why.maxLength=500;why.placeholder='Reason for match-rule change';const submit=element('button','Save match rules');submit.type='submit';form.append(why,submit);
   form.onsubmit=e=>{e.preventDefault();void task(async()=>{await controller.saveSettings({game:row.game,stake:Number(form.elements.stake.value),solo:Number(form.elements.solo.value),percent:Number(form.elements.percent.value),inactive:Number(form.elements.inactive.value),reason:why.value});render(await controller.load());toast?.('Match rules saved for new tables');});};list.append(form);
  }

 }}
 reload.onclick=()=>task(async()=>render(await controller.load()));
 retry.onclick=()=>task(async()=>{await controller.retry();render(await controller.load());toast?.('Pending save confirmed');});
 await task(async()=>render(await controller.load()));
}
