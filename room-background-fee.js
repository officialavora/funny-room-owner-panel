export async function showRoomBackgroundFee({root,rpc,isCurrent,toast}) {
 const policy = await rpc('read_room_background_fee_v1');
 if (!isCurrent() || !root.isConnected) return;
 root.innerHTML = '<form class="card section"><h3>Room profile background fee</h3><label><input name="enabled" type="checkbox"> Charge for applying a background</label><label>Coin price <input name="price" type="number" min="1" max="1000000000" step="1" required></label><button type="submit" class="primary">Save fee</button><p role="status"></p></form>';
 const form = root.querySelector('form');
 const {enabled,price}=form.elements;
 const status=form.querySelector('[role=status]');
 let revision, pending=false;
 function show(value) {
  revision=value.revision; enabled.checked=value.enabled; price.value=value.price_coins;
  status.textContent=value.enabled?'Charging is on.':'Charging is off.';
 }
 show(policy);
 form.onsubmit=async event=>{
  event.preventDefault();
  if(pending || !isCurrent())return;
  const coins=Number(price.value);
  if(!/^\d+$/.test(price.value)||!Number.isSafeInteger(coins)||coins<1||coins>1000000000)return toast('Enter a valid whole coin price.',true);
  const args={p_enabled:enabled.checked,p_price_coins:coins,p_expected_revision:revision};
  pending=true;
  for(const el of [...form.elements])el.disabled=true;
  try{
   const next=await rpc('owner_save_room_background_fee_v1',args);
   if(isCurrent()&&root.isConnected){show(next);toast('Room background fee saved');}
  }catch(error){
   if(isCurrent()&&root.isConnected)toast(error.message,true);
  }finally{
   pending=false;
   if(isCurrent()&&root.isConnected)for(const el of [...form.elements])el.disabled=false;
  }
 };
}
