const valid=row=>row&&['games_enabled','demo_economy_enabled','policy_enabled','wagering'].every(k=>typeof row[k]==='boolean')&&row.real_money===false&&Number.isFinite(Number(row.return_percent))&&Number(row.return_percent)>=70&&Number(row.return_percent)<=75&&typeof row.snapshot_hash==='string'&&/^[a-f0-9]{64}$/.test(row.snapshot_hash);
export async function showGamePolicyControls({client,document,isCurrent=()=>true,deadlineMs=15000}){
 if(!['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co'].includes(client?.supabaseUrl))throw Error('Official backend required');
 if(!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Invalid deadline');
 document.querySelectorAll('[data-scoped-inspection]').forEach(old=>old.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),form=E('form'),enabled=E('input'),demo=E('input'),policy=E('input'),wagering=E('input'),percent=E('input'),reason=E('textarea'),status=E('p');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Game runtime policy');shell.className='dialog-card';status.setAttribute('role','status');
 for(const input of [enabled,demo,policy,wagering])input.type='checkbox';enabled.name='enabled';demo.name='demo';policy.name='policy';wagering.name='wagering';percent.name='percent';percent.type='number';percent.min='70';percent.max='75';percent.step='0.01';reason.name='reason';reason.maxLength=500;
 const field=(text,input)=>{const label=E('label',text);label.append(input);return label};
 const save=E('button','Save game policy'),reload=E('button','Reload saved policy'),close=E('button','Close');save.type='submit';reload.type=close.type='button';
 form.append(field('Games enabled',enabled),field('Demo economy enabled',demo),field('Test Coin reward policy enabled',policy),field('Test Coin wagering enabled',wagering),field('Test Coin return percent · 70–75',percent),field('Audit reason · 5–500 characters',reason),save);
 const skillGames=E('button','Chess & Hand Cricket · server / online / wallet');skillGames.type='button';skillGames.onclick=async()=>{if(!current())return;const {showSkillGameControls}=await import('./owner-skill-games.mjs?v=20261213-skill-server-1');if(current())await showSkillGameControls({client,document,isCurrent});};shell.append(skillGames);
 const remainingGames=E('button','Remaining games · Original practice controls');remainingGames.type='button';remainingGames.onclick=async()=>{if(!current())return;const {showRemainingPracticeControls}=await import('./owner-remaining-practice.mjs?v=20261221-practice-1');if(current())await showRemainingPracticeControls({client,document,isCurrent});};shell.append(remainingGames);
 const roomSocial=E('button','Mic Number PK & Room Vote · Online room controls');roomSocial.type='button';roomSocial.onclick=async()=>{if(!current())return;const {showRoomSocialControls}=await import('./owner-room-social.mjs?v=20261221-room-social-1');if(current())await showRoomSocialControls({client,document,isCurrent});};shell.append(roomSocial);
 const online=E('button','Original games · Online room matches');online.type='button';online.onclick=async()=>{if(!current())return;const {showRemainingOnlineControls}=await import('./owner-remaining-online.mjs?v=20261222-mode-copy-1222ad27745c');if(current())await showRemainingOnlineControls({client,document,isCurrent});};shell.append(online);
 const odds=E('button','Wheel amounts & odds · Versions and history');odds.type='button';odds.onclick=async()=>{if(!current())return;const {showWheelOddsReview}=await import('./owner-wheel-odds-review.mjs?v=20261221-wheel-denominations');if(current())await showWheelOddsReview({client,document,isCurrent});};shell.append(odds);
 const funding=E('button','Game funding · Demo / Main readiness');funding.type='button';funding.onclick=async()=>{if(!current())return;const {showFundingReadiness}=await import('./owner-funding-readiness.mjs?v=20261221-funding-readiness');if(current())await showFundingReadiness({client,document,isCurrent});};shell.append(funding);
 if(client.supabaseUrl==='https://supaxsiylqysvzutwjrw.supabase.co'){
  const catalogue=E('button','Staging Game catalogue · display and placement');catalogue.type='button';
  catalogue.onclick=async()=>{if(!current())return;try{const {showGameCatalogueDisplay}=await import('./owner-game-catalogue-display.mjs?v=20261224-stage-placement-b15f2de95d97');if(current())await showGameCatalogueDisplay({client,document,isCurrent,deadlineMs});}catch{if(current())status.textContent='Staging catalogue controls unavailable. Existing settings unchanged.';}};
  shell.append(catalogue);
 }
 const visibility=E('button','All game cards · environment and platform visibility');visibility.type='button';
 visibility.onclick=async()=>{if(!current())return;try{const {showGameRouteVisibility}=await import('./owner-game-route-visibility.mjs?v=20261230-game-visibility-funding-readonly-46a37f1b5e5b');if(current())await showGameRouteVisibility({client,document,isCurrent,deadlineMs});}catch{if(current())status.textContent='Game card visibility unavailable. Existing settings unchanged.';}};
 shell.append(visibility);
 shell.append(E('h3','Game runtime policy'),E('p','Control the existing Test Coin runtime policy. The current return range is 70–75 percent. Reading changes no switch; payment availability and individual game funding controls remain separate. Real-money mode remains false.'),form,reload,status,close);dialog.append(shell);document.body.append(dialog);
 let live=true,busy=false,actor=null,subscription,snapshot=null,expired=false;
 const pending=new Set(),current=()=>live&&isCurrent(),cancel=()=>{for(const stop of [...pending])stop()};
 const retire=()=>{if(!live)return;live=false;cancel();subscription?.unsubscribe?.();dialog.remove()};
 const disable=value=>{for(const input of [enabled,demo,policy,wagering,percent,reason,save])input.disabled=value};
 dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});close.onclick=()=>dialog.close();dialog.showModal();
 async function bounded(action){let stop;const controller=new AbortController();
  try{return await Promise.race([Promise.resolve().then(()=>{if(expired||!current())throw Error();const r=action();return typeof r?.abortSignal==='function'?r.abortSignal(controller.signal):r}),new Promise((_,reject)=>{stop=()=>{controller.abort();reject(Error('Retired'))};pending.add(stop)})]);}finally{pending.delete(stop)}
 }
 async function session(){
  const r=await bounded(()=>client.auth.getSession()),s=r.data?.session;
  if(r.error||!s?.user?.id||!s.access_token||actor&&actor!==s.user.id)throw Error();actor=s.user.id;
  if(!subscription)subscription=client.auth.onAuthStateChange((_event,next)=>{if(next?.user?.id!==actor)dialog.close()})?.data?.subscription;
  return s;
 }
 async function run(name,args={},write=false){
  if(busy||!current())return;busy=true;expired=false;disable(true);reload.disabled=true;status.textContent=write?'Verifying saved policy…':'Loading saved policy…';
  const timer=setTimeout(()=>{expired=true;cancel()},deadlineMs);
  try{
   const s=await session();if(!current()||expired)return;
   const result=await bounded(()=>client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token));
   if(!current()||expired)return;await session();if(!current()||expired||result.error)throw Error();return result.data;
  }catch{cancel();if(current())status.textContent=write?'Outcome unverified. Reload saved policy before another change.':'Policy unavailable for this account.';}
  finally{clearTimeout(timer);busy=false;if(live&&!isCurrent()){dialog.close();retire()}else if(current())reload.disabled=false;}
 }
 const desired=()=>({games_enabled:enabled.checked,demo_economy_enabled:demo.checked,policy_enabled:policy.checked,wagering:wagering.checked,return_percent:Number(percent.value)});
 const picked=row=>({games_enabled:row.games_enabled,demo_economy_enabled:row.demo_economy_enabled,policy_enabled:row.policy_enabled,wagering:row.wagering,return_percent:Number(row.return_percent)});
 async function read(){if(busy||!current())return;snapshot=null;const row=await run('owner_load_game_policy_workspace_v2');if(!current()||row===undefined)return;
  if(!valid(row)||row.actor_id!==actor){status.textContent='Policy response unverified. Reload before editing.';return;}
  snapshot=row;enabled.checked=row.games_enabled;demo.checked=row.demo_economy_enabled;policy.checked=row.policy_enabled;wagering.checked=row.wagering;percent.value=String(row.return_percent);reason.value='';disable(false);status.textContent='Saved game switches and return policy loaded. No settings changed.';
 }
 form.onsubmit=async event=>{event.preventDefault();if(busy||!current()||!snapshot)return;const why=reason.value.trim(),value=desired(),expected=snapshot;
  if(!/^(70|71|72|73|74|75)(\.[0-9]{1,2})?$/.test(percent.value)||value.return_percent>75){status.textContent='Enter a return from 70 to 75 with at most two decimal places.';return;}
  if(Array.from(why).length<5||Array.from(why).length>500){status.textContent='Enter an audit reason of 5–500 characters.';return;}
  if(JSON.stringify(value)===JSON.stringify(picked(expected))){status.textContent='No changes to save.';return;}
  snapshot=null;
  const row=await run('owner_save_game_policy_workspace_v2',{p_games_enabled:value.games_enabled,p_demo_economy_enabled:value.demo_economy_enabled,p_policy_enabled:value.policy_enabled,p_wagering:value.wagering,p_return_percent:value.return_percent,p_snapshot_hash:expected.snapshot_hash,p_reason:why},true);
  if(!current()||row===undefined)return;
  if(!valid(row)||row.actor_id!==actor||row.snapshot_hash===expected.snapshot_hash||JSON.stringify(picked(row))!==JSON.stringify(value)){status.textContent='Save response unverified. Reload before another change.';return;}
  status.textContent='Game policy saved and verified. Reload before another change.';
 };
 reload.onclick=read;await read();
}
