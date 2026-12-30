import {decodeRouteVisibility,ROUTE_VISIBILITY_REGISTRY} from './game-route-visibility.mjs?v=20261227-game-route-visibility-held-e069167b3f00';
import {validateFundingReadiness,fundingRowStatus} from './owner-funding-readiness.mjs?v=20261221-funding-readiness';
export function exactFundingForRoute(snapshot,routeId,environment){if(!snapshot)return 'Wallet status unavailable · reload';const r=snapshot.rows.find(x=>x.game===routeId);if(!r)return 'No exact wallet record for this route · no inferred alias';return 'Demo policy '+(r.demo_enabled?'ON':'OFF')+' · Main policy '+(r.main_enabled?'ON':'OFF')+' · '+fundingRowStatus(r,environment,snapshot.production_demo_gate);}
const TITLE=Object.freeze({"greedy":"Greedy","greedy_lion":"Greedy Lion","greedy_lion_2":"Greedy Lion 2","ferris_wheel":"Ferris Wheel","forest_party":"Forest Party","big_eater":"Big Eater","speed_racing":"Speed Racing","harvest_wheel":"Delicious","ludo":"Ludo Classic","carrom":"Carrom Club","dragon_tiger":"Dragon–Tiger","lucky77":"Lucky77","fruit_party":"Fruit Party Free","lucky77_2":"Lucky77 2","fortune_gems":"Fortune Gems","yummy":"Yummy","chess_practice":"Chess","space_crash_practice":"Space Crash","hand_cricket_practice":"Hand Cricket","remaining_roulette_practice":"Color Orbit","remaining_jackpot_practice":"Treasure Room","remaining_sun_moon_practice":"Sun & Moon","remaining_tiger_pick_practice":"Tiger Trail","remaining_buffalo_charge_practice":"Buffalo Dash","remaining_burst_crystal_practice":"Crystal Charge","remaining_draw_guess_practice":"Draw & Guess","remaining_snake_ladder_practice":"Snake & Ladder","remaining_lion_tiger_practice":"Lion & Tiger","remaining_royal_battle_practice":"Royal Houses","remaining_domino_practice":"Domino Sprint","remaining_jackaroo_practice":"Card Trail","remaining_color_cards_practice":"Color Drop","remaining_marble_race_practice":"Marble Race","remaining_trick_cards_practice":"Trick Cards","social_dice_practice":"Funny Dice","social_coin_flip_practice":"Coin Flip","social_rps_practice":"RPS Spin","social_emoji_practice":"Emoji Battle","social_truth_dare_practice":"Truth / Dare","social_mood_practice":"Mood Spin","social_who_next_practice":"Who Next?","funny_fish_practice":"Funny Fish · Practice","eight_ball_practice":"8 Ball Pool · Practice","greedy_lion_1":"Greedy Lion 1","ludo_free_online":"Ludo · Online","dragon_tiger_free_online":"Dragon & Tiger · Online","crash_rush_free_online":"Space Crash · Online","pool_free_online":"8 Ball · Online","mic_number_pk":"Mic Number PK","vote_poll":"Room Vote"});
const LANES=Object.freeze({'https://supaxsiylqysvzutwjrw.supabase.co':'staging','https://zspcgyhchaqpiyujyxqp.supabase.co':'production'});
export function verifiedVisibilitySession(s,origin){
 try{const lane=LANES[origin],part=s?.access_token?.split('.')[1];if(!lane||!part||typeof s?.user?.id!=='string')return false;const jwt=JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/')));return jwt.iss===origin+'/auth/v1'&&jwt.sub===s.user.id&&jwt.is_anonymous!==true&&jwt.is_anonymous!=='true';}catch{return false;}
}
export function routeVisibilitySaveArgs(row,controls,reason){
 const why=String(reason??'').trim();if(!row||!Object.hasOwn(ROUTE_VISIBILITY_REGISTRY,row.route_id)||!Number.isSafeInteger(row.revision)||row.revision<1||row.revision>=999999999||!['enabled','android','ios'].every(k=>typeof row[k]==='boolean'&&typeof controls?.[k]==='boolean')||row.home!==ROUTE_VISIBILITY_REGISTRY[row.route_id].home||row.room!==ROUTE_VISIBILITY_REGISTRY[row.route_id].room||why.length<8||why.length>300)throw Error('Exact game, typed visibility, current revision (1–999999998) and audit reason (8–300 characters) required.');
 if(['enabled','android','ios'].every(k=>controls[k]===row[k]))throw Error('Visibility unchanged.');
 return {p_route_id:row.route_id,p_revision:row.revision,p_enabled:controls.enabled,p_android:controls.android,p_ios:controls.ios,p_reason:why};
}
export function quickRouteVisibilitySaveArgs(row){
 if(typeof row?.enabled!=='boolean')throw Error('Saved game visibility required.');
 return routeVisibilitySaveArgs(row,{enabled:!row.enabled,android:row.android,ios:row.ios},'Owner quick '+(row.enabled?'hide':'show')+' game card');
}
export function decodeOwnerVisibility(snapshot,environment){const x=decodeRouteVisibility(snapshot,environment);return x&&Object.values(x.rows).every(row=>row.revision>=1)?x:null;}
export function routeVisibilityReceipt(snapshot,args,environment){
 if(!args||!Number.isSafeInteger(args.p_revision)||args.p_revision<1||args.p_revision>=999999999)return null;
 const verified=decodeOwnerVisibility(snapshot,environment),row=verified?.rows[args.p_route_id];return row?.revision===args.p_revision+1&&row.enabled===args.p_enabled&&row.android===args.p_android&&row.ios===args.p_ios?verified:null;
}
export async function showGameRouteVisibility({client,document,isCurrent=()=>true,deadlineMs=15000}){
 const environment=LANES[client?.supabaseUrl];if(!environment||!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Official scoped backend required');
 document.querySelectorAll('[data-scoped-inspection]').forEach(d=>d.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),search=E('input'),list=E('div'),status=E('p'),reload=E('button','Reload visibility'),edit=E('button','Enable display editing'),close=E('button','Close');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Game card visibility');shell.className='dialog-card';status.setAttribute('role','status');reload.type=edit.type=close.type='button';search.type='search';search.placeholder='Search games or mode';search.setAttribute('aria-label','Search game visibility');
 const info=E('p',(environment==='staging'?'STAGING':'PRODUCTION')+' only. Choose this environment in the existing Owner Panel. Each original route has a display master, Android and iPhone policy. Android Play and direct APK use the same app identity: no distinct private-APK switch is claimed. iPhone native delivery remains separately qualified. OFF hides eligible cards on supporting updated clients after next automatic foreground refresh (verified cache expires within 75 seconds; not instant push). Existing game admission, wallets, rewards, odds, accepted rounds and history are unchanged. Home/Room placement remains separate.');
 shell.append(E('h3','Game card visibility'),info,search,list,status,reload,edit,close);dialog.append(shell);document.body.append(dialog);
 let alive=true,busy=false,actor=null,sub=null,controller=null,model=null,editing=false,funding=null;
 const current=()=>alive&&isCurrent(),retire=()=>{if(!alive)return;alive=false;controller?.abort();sub?.unsubscribe?.();dialog.remove();};
 dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});close.onclick=()=>dialog.close();
 async function session(){
  const r=await client.auth.getSession(),s=r.data?.session;
  if(!current()||r.error||!verifiedVisibilitySession(s,client.supabaseUrl)||actor&&actor!==s.user.id)throw Error('Account changed');
  actor=s.user.id;if(!sub)sub=client.auth.onAuthStateChange((_e,next)=>{if(next?.user?.id!==actor)dialog.close();})?.data?.subscription;return s;
 }
 async function task(fn){
  if(!current()||busy)return;busy=true;render();reload.disabled=true;const ctl=controller=new AbortController();let timer;
  const check=()=>{if(!current()||ctl.signal.aborted)throw Error('Request retired');};
  const rpc=async(name,args={})=>{const s=await session();check();let req=client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);if(typeof req.abortSignal==='function')req=req.abortSignal(ctl.signal);const out=await req;check();await session();check();if(out.error)throw Error(out.error.message||'Server rejected request');return out.data;};
  try{await Promise.race([fn(rpc,check),new Promise((_,reject)=>timer=setTimeout(()=>{ctl.abort();reject(Error('Request timed out'));},deadlineMs))]);}
  catch{model=null;editing=false;if(current())status.textContent='Catalogue or save outcome not verified. Reload before changing anything.';}
  finally{clearTimeout(timer);if(controller===ctl)controller=null;busy=false;if(current()){reload.disabled=false;render();}else retire();}
 }
 function saveDisplay(args,prompt){
  if(!current()||busy||!model||!editing)return;
  if(globalThis.confirm?.(prompt)!==true)return;
  editing=false;status.textContent='Saving and verifying display policy…';void task(async(rpc,check)=>{const receipt=routeVisibilityReceipt(await rpc('owner_game_route_visibility_save_v1',args),args,environment);check();if(!receipt)throw Error('Visibility receipt mismatch');const next=routeVisibilityReceipt(await rpc('owner_game_route_visibility_load_v1'),args,environment);check();if(!next)throw Error('Visibility readback mismatch');model=next;status.textContent='Display setting saved and verified. Gameplay admission unchanged.';});
 }
 function render(){
  list.replaceChildren();edit.disabled=busy||!model;edit.textContent=editing?'Disable display editing':'Enable display editing';
  const q=search.value.trim().toLowerCase(),rows=model?Object.values(model.rows).filter(r=>!q||[r.route_id,TITLE[r.route_id]].some(v=>v.toLowerCase().includes(q))):[];
  list.append(E('p',rows.length+' / '+(model?Object.keys(model.rows).length:0)+' exact game routes'),E('p','Wallet policy is a read-only server snapshot. Use Reload visibility to refresh it. Display editing never changes a wallet, admission or history.'));
  for(const row of rows){
   const form=E('form'),title=E('h4',TITLE[row.route_id]+' · '+row.route_id),scope=E('p',(row.home?'Home + Room':'Room only')+' · Display revision '+row.revision),enabled=E('input'),android=E('input'),ios=E('input'),reason=E('textarea'),save=E('button','Save display'),quick=E('button',row.enabled?'Hide card':'Show card');
   enabled.type=android.type=ios.type='checkbox';enabled.checked=row.enabled;android.checked=row.android;ios.checked=row.ios;reason.maxLength=300;reason.placeholder='Audit reason (8–300 characters)';save.type='submit';quick.type='button';quick.setAttribute('aria-label',(row.enabled?'Hide ':'Show ')+TITLE[row.route_id]+' on saved platforms');
   const field=(text,node)=>{const label=E('label',text+' ');label.append(node);return label;},locked=busy||!model||!editing;
   for(const el of [enabled,android,ios,reason,save,quick])el.disabled=locked;
   form.append(title,scope,E('p',exactFundingForRoute(funding,row.route_id,environment==='staging'?'Staging':'Production')),quick,field('Environment enabled',enabled),field('Android: Play + direct APK',android),field('iPhone native display policy',ios),reason,save);
   form.setAttribute('data-game-visibility-route',row.route_id);
   quick.onclick=()=>{if(locked||busy||!model||!editing||!current()||model.rows[row.route_id]!==row)return;let args;try{args=quickRouteVisibilitySaveArgs(row);}catch(error){status.textContent=error.message;return;}
    saveDisplay(args,(row.enabled?'Hide ':'Show ')+TITLE[row.route_id]+' in '+environment+' on its saved Android/iPhone settings? Display only; no game admission, wagers, rewards, odds or wallet changes.');
   };
   form.onsubmit=event=>{event.preventDefault();if(locked||busy||!model||!editing||!current())return;
    let args;try{args=routeVisibilitySaveArgs(row,{enabled:enabled.checked,android:android.checked,ios:ios.checked},reason.value);}catch(error){status.textContent=error.message;return;}
    saveDisplay(args,'Save '+environment+' display visibility only? No game admission, wagers, rewards, odds or wallet changes.');
   };list.append(form);
  }
 }
 const load=()=>{model=null;funding=null;editing=false;status.textContent='Loading display visibility…';void task(async(rpc,check)=>{model=decodeOwnerVisibility(await rpc('owner_game_route_visibility_load_v1'),environment);check();if(!model)throw Error('Unverified visibility');try{funding=validateFundingReadiness(await rpc('owner_game_funding_readiness_v2'),environment==='staging'?'Staging':'Production');check();}catch{check();funding=null;}status.textContent='Visibility readback verified. '+(funding?'Wallet policy read-only. ':'Wallet inventory unavailable. ')+'No changes made.';});};
 search.oninput=render;reload.onclick=load;edit.onclick=()=>{if(!current()||busy||!model)return;if(!editing&&globalThis.confirm?.('Enable '+environment+' display policy editing only? No game admission or wallet changes.')!==true)return;editing=!editing;render();};dialog.showModal();load();
}
