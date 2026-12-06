import {validateRocketRewards} from './rocket-reward-contract.mjs';
export async function showRocketRewards({root,rpc,isCurrent,toast}){
 const doc=root.ownerDocument,fields=[],live=()=>root.isConnected&&isCurrent();
 let state=null,busy=false,uncertain=false;
 root.replaceChildren();
 const add=(tag,text,parent=root)=>{const el=doc.createElement(tag);if(text)el.textContent=text;parent.appendChild(el);return el;};
 add('h3','Rocket rewards');add('p','Coins remain the current reward. Save a catalogue item for each level to prepare frames, entries or other props. Switch off Coins only when you want those items awarded in new rounds. Existing rounds and reward history retain their snapshots.');
 const label=add('label','Coins only'),only=add('input','',label);only.type='checkbox';only.checked=true;only.disabled=true;only.setAttribute('aria-label','Rocket coins only');
 for(let i=0;i<5;i++){
  const box=add('section');box.className='card';add('h4',`Level ${i+1}`,box);
  const reward=add('select','',box);reward.setAttribute('aria-label',`Level ${i+1} bonus reward`);reward.disabled=true;
  const days=add('input','',box);days.type='number';days.min='1';days.max='3650';days.value='30';days.disabled=true;days.setAttribute('aria-label',`Level ${i+1} reward days`);
  fields.push({reward,days});
 }
 const status=add('p','Loading protected Rocket settings…');status.setAttribute('role','status');
 const save=add('button','Save Rocket rewards');save.className='primary';save.disabled=true;
 const refresh=add('button','Refresh');
 const disable=()=>{save.disabled=busy||uncertain||!state;only.disabled=save.disabled;for(const f of fields){f.reward.disabled=save.disabled;f.days.disabled=save.disabled;}refresh.disabled=busy;};
 async function reload(){
  if(busy||!live())return;busy=true;state=null;disable();
  try{
   const row=await rpc('owner_load_rocket_rewards');if(!live())return;
   if(row?.contract_version!==3||!row.updated_at||!Array.isArray(row.catalog))throw Error('Rocket reward backend v3 is required. Nothing has been changed.');
   state=row;only.checked=row.policy?.test_coins_only!==false;
   fields.forEach((f,i)=>{f.reward.replaceChildren();const none=add('option','Coins only',f.reward);none.value='';for(const item of row.catalog){const option=add('option',`${item.name} (${item.kind})`,f.reward);option.value=item.code;}
    const previous=row.policy?.bonus_rewards?.[i];if(previous?.code&&!row.catalog.some(x=>x.code===previous.code)){const stale=add('option',`${previous.code} • inactive`,f.reward);stale.value=previous.code;}
    f.reward.value=previous?.code||'';f.days.value=String(previous?.days||30);});
   status.textContent=uncertain?'Previous save outcome is unconfirmed. Current values shown; reopen after checking audit history.':'Current Rocket settings loaded. Changes apply to new rounds.';
  }catch(e){if(live())status.textContent=e.message||'Could not load Rocket settings.';}finally{busy=false;if(live())disable();}
 }
 refresh.onclick=reload;
 save.onclick=async()=>{
  if(busy||uncertain||!state||!live())return;
  let args;try{args={...validateRocketRewards(only.checked,fields.map(f=>({code:f.reward.value,days:f.days.value})),state.catalog),p_expected_updated_at:state.updated_at};}catch(e){status.textContent=e.message;return;}
  if(!globalThis.confirm('Save Rocket reward choices for new rounds? Coin rates and existing rewards stay unchanged.'))return;
  busy=true;disable();let sent=false;
  try{if(!live())return;sent=true;const result=await rpc('owner_set_rocket_rewards',args);if(!live())return;
   if(result?.config?.test_coins_only!==args.p_coins_only||JSON.stringify(validateRocketRewards(result.config.test_coins_only,result.config.bonus_rewards,state.catalog).p_bonus_rewards)!==JSON.stringify(args.p_bonus_rewards))throw Error('Reward save could not be verified.');
   status.textContent='Rocket rewards saved and verified for new rounds.';state={...state,policy:result.config,updated_at:result.updated_at};toast('Rocket rewards saved');
  }catch(e){uncertain=sent&&!['42501','22023','40001'].includes(e.code);if(live())status.textContent=uncertain?'Save outcome unconfirmed. Check current settings and audit history before another save.':e.message;
  }finally{busy=false;if(live())disable();}
 };
 await reload();
}
