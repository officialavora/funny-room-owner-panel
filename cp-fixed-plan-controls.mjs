// Future CP coin plan only. Current percentage reward remains authoritative.
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const rev=v=>typeof v==='string'&&/^(0|[1-9]\d{0,18})$/.test(v)&&BigInt(v)<9223372036854775807n;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const norm=b=>b.map(x=>({rank_min:x.rank_min,rank_max:x.rank_max,minimum_score:x.minimum_score,pair_coins:x.pair_coins}));
export function validFixedCP(lim,fall,bands){
 if(!integer(lim,1,100)||!['zero','lower_qualified'].includes(fall)||!Array.isArray(bands)||bands.length<1||bands.length>100)return false;
 let end=0,min=Infinity,reward=Infinity;
 return bands.every(b=>{if(!integer(b.rank_min,end+1,end+1)||!integer(b.rank_max,b.rank_min,lim)||!integer(b.minimum_score,1,999999999999999)||!integer(b.pair_coins,0,2000000000)||b.pair_coins%2!==0||b.minimum_score>min||b.pair_coins>reward)return false;end=b.rank_max;min=b.minimum_score;reward=b.pair_coins;return true;})&&end===lim;
}
export function previewFixedCP(lim,fall,bands,rank,score){
 if(!validFixedCP(lim,fall,bands)||!integer(rank,1,100)||!integer(score,0,Number.MAX_SAFE_INTEGER))throw Error('Invalid prospective CP plan and score');
 if(rank>lim)return null;
 const b=bands.find(x=>x.rank_max>=rank&&(fall==='lower_qualified'||x.rank_min<=rank)&&x.minimum_score<=score);
 return b?{actual_rank:rank,reward_rank:b.rank_min,pair_coins:b.pair_coins,coin_each:b.pair_coins/2}:null;
}
export async function renderCPFixedPlan({root,call,actor,lane,isCurrent,canAct,lock,confirmAction,requestId}){
 const alive=()=>root.isConnected&&isCurrent();if(!alive())return false;
 const D=root.ownerDocument,E=(tag,t)=>{const n=D.createElement(tag);if(t!==undefined)n.textContent=t;return n;};
 const wrap=E('section'),status=E('p'),body=E('div');status.setAttribute('role','status');wrap.append(E('h5','Future CP fixed pair reward plan'),E('p','Saved plan only; activation requires a separate verified current-period decision. Current payout remains unchanged.'),status,body);root.append(wrap);
 const input=(label,value='')=>{const l=E('label',label),n=E('input');n.inputMode='numeric';n.value=value;l.append(n);return [l,n];};
 const button=(label,fn)=>{const b=E('button',label);b.type='button';b.onclick=()=>void fn();return b;};
 const option=(s,v,t)=>{const o=E('option',t);o.value=v;s.append(o);};
 const read=async()=>{let r=await call('owner_load_cp_fixed_plan_draft_v1');if(r?.actor_id!==actor||r.environment!==lane||!rev(r.revision)||r.status!=='held_draft_only'||r.activation_available!==false||typeof r.current_program_exists!=='boolean'||!Array.isArray(r.bands)||(r.revision==='0'?(r.winner_limit!==null||r.fallback_mode!==null||r.asset_revision!==null||r.bands.length!==0):(!validFixedCP(r.winner_limit,r.fallback_mode,r.bands)||!rev(r.asset_revision))))throw Error('CP fixed draft not verified');return {...r,bands:norm(r.bands)};};
 let busy=false;
 async function refresh(){if(!alive()||busy||!canAct())return;busy=true;lock(true);try{
  const r=await read(),a=await call('owner_load_ranking_reward_asset_draft_v1',{p_program:'cp_weekly'});if(!alive())return;
  if(a?.actor_id!==actor||a.environment!==lane||a.program!=='cp_weekly'||a.status!=='asset_draft_only'||!rev(a.revision))throw Error('Asset draft not verified');
  paint(r,a);status.textContent='Only a future draft can be saved.';
 }catch(e){if(alive()){body.replaceChildren();status.textContent=e.message;}}finally{busy=false;if(alive())lock(false);}}
 function paint(s,a){
  let bands=norm(s.bands);const [limitL,limit]=input('Future winner count',s.winner_limit??''),fall=E('select'),asset=E('select'),rows=E('div'),[whyL,why]=input('Audit reason');
  why.inputMode='text';
  option(fall,'','Choose failure rule');option(fall,'zero','No reward if rank minimum not met');option(fall,'lower_qualified','Use next lower score-qualified reward tier');fall.value=s.fallback_mode??'';
  option(asset,'','Choose cosmetic policy');option(asset,'0','Preserve current VIP, badges, frames, Entry and matching sets');if(a.revision!=='0')option(asset,a.revision,'Explicit frame/Entry replacement using CP Gallery draft revision '+a.revision);
  if(s.asset_revision&&!['0',a.revision].includes(s.asset_revision))option(asset,s.asset_revision,'Keep recorded asset revision '+s.asset_revision);asset.value=s.asset_revision??'';
  body.replaceChildren(E('p','Current Coin method: '+(s.current_mode??'Program absent')),limitL,fall,asset,rows);
  function renderRows(){rows.replaceChildren();bands.forEach((b,i)=>{const row=E('div');for(const [label,key]of [['Rank from','rank_min'],['Rank to','rank_max'],['Minimum CP sending (coins)','minimum_score'],['Total coins for pair','pair_coins']]){const [l,n]=input(label,b[key]??'');n.oninput=()=>{b[key]=n.value===''?null:Number(n.value);};row.append(l);}row.append(button('Remove rank group',()=>{if(!busy&&alive()){bands.splice(i,1);renderRows();}}));rows.append(row);});}
  renderRows();
  body.append(button('Add rank group',()=>{if(!busy&&alive()&&bands.length<100){bands.push({rank_min:null,rank_max:null,minimum_score:null,pair_coins:null});renderRows();}}));
  const [rankL,rank]=input('Preview actual rank'),[scoreL,score]=input('Preview score'),preview=E('p');body.append(rankL,scoreL,button('Preview pair reward',()=>{try{const p=previewFixedCP(Number(limit.value),fall.value,bands,Number(rank.value),Number(score.value));preview.textContent=p?'Reward tier '+p.reward_rank+' · pair '+p.pair_coins.toLocaleString()+' coins · each partner '+p.coin_each.toLocaleString():'No qualifying reward.';}catch(e){preview.textContent=e.message;}}),preview,whyL,button('Save future CP plan only',async()=>{
   if(busy||!alive()||!canAct())return;const n=norm(bands),lim=Number(limit.value),f=fall.value,ar=asset.value,reason=why.value.trim();
   if(!validFixedCP(lim,f,n)||!rev(ar)||reason.length<5||reason.length>250){status.textContent='Choose complete contiguous rank bands, even total pair coins, score thresholds, failure rule, assets and a reason.';return;}
   if(!confirmAction('Save held draft only? No active CP percentage payout, historical receipt, or award is changed.'))return;
   busy=true;lock(true);try{const latest=await read();if(!alive()||latest.revision!==s.revision||latest.current_mode!==s.current_mode)throw Error('CP state changed; reload first.');const id=requestId(),r=await call('owner_save_cp_fixed_plan_draft_v1',{p_expected_revision:s.revision,p_winner_limit:lim,p_fallback_mode:f,p_bands:n,p_asset_revision:ar,p_reason:reason,p_request_id:id});const next=await read();if(!alive())return;if(r?.request_id!==id||r.activation_available!==false||r.revision!==(BigInt(s.revision)+1n).toString()||next.revision!==r.revision||next.current_mode!==s.current_mode||next.winner_limit!==lim||next.fallback_mode!==f||next.asset_revision!==ar||!same(next.bands,n))throw Error('Outcome unverified; reload before retrying.');paint(next,a);status.textContent='Held future plan saved. Current CP reward unchanged.';
   }catch(e){if(alive()){body.replaceChildren();status.textContent=e.message;}}finally{busy=false;if(alive())lock(false);}
  }));
 }
 wrap.append(button('Reload future CP plan',refresh));await refresh();return alive();
}
