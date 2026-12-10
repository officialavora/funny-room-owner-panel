export async function showGreedyLionWalletMode({root,rpc,isCurrent,toast}){
 if(!isCurrent())return;
 root.innerHTML=`<section class="glass"><p class="kicker">GAMES · OWNER ONLY</p>
 <h2>Greedy Lion Wallet Mode</h2>
 <p data-mode-status aria-live="polite">Checking Demo status…</p>
 <p>Demo Coins are free, separate from recharge and the Main Wallet, and cannot be transferred or cashed out.</p>
 <form data-wallet-form><label for="greedyLionWalletMode">Mode</label>
 <select id="greedyLionWalletMode" name="mode"><option value="demo">Demo Coins</option><option value="paused">Pause Demo play</option><option value="main" disabled>Main Wallet — locked</option></select>
 <label for="greedyLionModeReason">Reason for changing mode</label><input id="greedyLionModeReason" name="reason" minlength="8" maxlength="240" required autocomplete="off">
 <button class="primary" type="submit" disabled>Save mode</button></form>
 <p class="muted">Main Wallet cannot be activated here unless a separate approval and safety review have been completed.</p></section>`;
 const form=root.querySelector('[data-wallet-form]'),status=root.querySelector('[data-mode-status]'),select=form.querySelector('select'),reason=form.querySelector('input'),save=form.querySelector('button');
 const readState=data=>{
  if(data?.game!=='greedy_lion'||!['demo','paused'].includes(data?.mode)||data.main_locked!==true)throw new Error('Could not verify the Demo-only mode.');
  select.value=data.mode;
  status.textContent=data.connected!==true?'Demo backend prepared; game connection is not live yet.':data.mode==='paused'?'Demo play is paused.':'Demo Coins are connected.';
  save.disabled=data.connected!==true;
 };
 try{const data=await rpc('owner_get_greedy_lion_wallet_mode_v1');if(!isCurrent())return;readState(data);}catch(err){if(isCurrent())status.textContent=err?.message||'Wallet mode unavailable.';return;}
 form.addEventListener('submit',async ev=>{
  ev.preventDefault();if(!isCurrent()||save.disabled)return;
  const mode=select.value,message=reason.value.trim();
  if(!['demo','paused'].includes(mode)||message.length<8||message.length>240){toast('Choose Demo or Paused and give a reason.',true);return;}
  save.disabled=true;
  try{const next=await rpc('owner_set_greedy_lion_wallet_mode_v1',{p_mode:mode,p_reason:message});if(!isCurrent())return;readState(next);reason.value='';toast('Greedy Lion mode saved');}
  catch(err){if(isCurrent()){toast(err?.message||'Mode was not saved.',true);try{const actual=await rpc('owner_get_greedy_lion_wallet_mode_v1');if(isCurrent())readState(actual);}catch{if(isCurrent())status.textContent='Refresh this page to verify the saved mode.';}}}
 });
}
