import {scopedOwnerDialog} from './scoped-owner-dialog.mjs';

export const TOP_GIFT_LABELS=Object.freeze(['Amethyst Top','Ruby Top','Sapphire Top','Emerald Top','Imperial Top']);
const integer=(text,max)=>/^[0-9]+$/.test(text)&&Number.isSafeInteger(Number(text))&&Number(text)>0&&Number(text)<=max;
export function validTopGiftState(row){
 if(!row||!Number.isSafeInteger(row.revision)||row.revision<1||!Array.isArray(row.tiers)||row.tiers.length!==5)return false;
 let previous=0;
 return row.tiers.every((tier,index)=>{
  if(!tier||tier.level!==index+1||tier.label!==TOP_GIFT_LABELS[index]||!Number.isSafeInteger(tier.min_coins)||tier.min_coins<=previous||!Number.isInteger(tier.seconds)||tier.seconds<1||tier.seconds>3600)return false;
  previous=tier.min_coins;return true;
 });
}
const sameTiers=(left,right)=>JSON.stringify(left.map(({level,label,min_coins,seconds})=>({level,label,min_coins,seconds})))===JSON.stringify(right.map(({level,label,min_coins,seconds})=>({level,label,min_coins,seconds})));

export async function showTopGiftControls({client,document,isCurrent=()=>true,deadlineMs=15000}){
 const d=scopedOwnerDialog({client,document,title:'Grab the Top',isCurrent,deadlineMs,allowed:['load_top_gift_exposure_v1','owner_set_top_gift_tiers_v1']});
 const {E}=d,form=E('form'),reason=E('textarea'),save=E('button','Save Grab the Top');
 const fields=TOP_GIFT_LABELS.map((label,index)=>{
  const box=E('fieldset'),coins=E('input'),seconds=E('input');box.append(E('legend','Level '+(index+1)+' · '+label));
  coins.name='coins_'+(index+1);seconds.name='seconds_'+(index+1);
  for(const input of [coins,seconds]){input.type='text';input.inputMode='numeric';input.pattern='[0-9]+';input.required=true;}
  box.append(d.field(label+' minimum coins',coins),d.field(label+' duration seconds',seconds));form.append(box);return{coins,seconds};
 });
 reason.name='reason';reason.maxLength=500;reason.required=true;save.type='submit';
 form.append(d.field('Audit reason (5–500 characters)',reason),save);
 const reload=d.button('Reload saved tiers',read);
 d.shell.append(E('p','Set all five coin limits in ascending order. 10 million = 10000000 coins. Each duration is in seconds, from 1 to 3600. Saving changes future Grab the Top quotes; it does not restart an existing winner timer.'),form,reload);
 let snapshot=null;
 const disable=busy=>{for(const input of [...fields.flatMap(x=>[x.coins,x.seconds]),reason,save])input.disabled=busy||!snapshot;reload.disabled=busy;};
 d.onBusy=disable;disable(false);d.finish();
 async function read(){
  if(d.busy||!d.current())return;snapshot=null;
  const row=await d.run('load_top_gift_exposure_v1');
  if(!d.current()||row===undefined)return;
  if(!validTopGiftState(row)){d.status.textContent='Saved tiers could not be verified. Reload before editing.';return;}
  snapshot=row;
  row.tiers.forEach((tier,index)=>{fields[index].coins.value=String(tier.min_coins);fields[index].seconds.value=String(tier.seconds);});
  reason.value='';disable(false);d.status.textContent='Saved tiers loaded · revision '+row.revision+'. No settings changed.';
 }
 form.onsubmit=async event=>{
  event.preventDefault();if(d.busy||!d.current()||!snapshot)return;
  const expected=snapshot,why=reason.value.trim();let previous=0;
  const desired=expected.tiers.map((tier,index)=>{
   const coins=fields[index].coins.value.trim(),seconds=fields[index].seconds.value.trim();
   if(!integer(coins,Number.MAX_SAFE_INTEGER)||Number(coins)<=previous||!integer(seconds,3600))return null;
   previous=Number(coins);return{...tier,min_coins:Number(coins),seconds:Number(seconds)};
  });
  if(desired.some(tier=>tier===null)){d.status.textContent='Enter five increasing positive whole coin limits and whole durations of 1–3600 seconds.';return;}
  if(Array.from(why).length<5||Array.from(why).length>500){d.status.textContent='Enter an audit reason of 5–500 characters.';return;}
  if(sameTiers(expected.tiers,desired)){d.status.textContent='No changes to save.';return;}
  snapshot=null;
  const row=await d.run('owner_set_top_gift_tiers_v1',{p_tiers:desired,p_expected_revision:expected.revision,p_reason:why},true);
  if(!d.current()||row===undefined)return;
  if(!validTopGiftState(row)||row.revision!==expected.revision+1||!sameTiers(row.tiers,desired)){d.status.textContent='Save response unverified. Reload saved tiers before another change.';return;}
  d.status.textContent='Grab the Top saved and verified · revision '+row.revision+'. Reload before another change.';
 };
 await read();
}
