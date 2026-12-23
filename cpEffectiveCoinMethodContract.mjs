const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const ts=x=>typeof x==='string'?Date.parse(x):NaN;
export function verifyCPEffectiveCoinPolicy(v,now=Date.now()){
 if(!v||v.available!==true||typeof v.active!=='boolean'||!['percentage','fixed_coins','fixed_pair_coins'].includes(v.coin_method)||!int(v.rank_limit,0,100))return null;
 const ps=ts(v.period_start),pe=ts(v.period_end);if(!Number.isFinite(ps)||!Number.isFinite(pe)||ps>now||pe<=now)return null;
 if(v.coin_method!=='fixed_pair_coins')return v;
 const ef=ts(v.effective_from);
 if(!int(v.rank_limit,1,100)||v.pair_split!=='equal'||!['zero','lower_qualified'].includes(v.fallback_mode)||!['next_boundary','zero_score','retain_score_new_fixed','split_existing_score','continued'].includes(v.existing_score_treatment)||!Number.isFinite(ef)||ef>now||!Array.isArray(v.bands)||v.bands.length<1||v.bands.length>100)return null;
 let last=0,min=Infinity,amount=Infinity;
 for(const b of v.bands){if(!b||Object.keys(b).length!==4||b.rank_min!==last+1||!int(b.rank_max,b.rank_min,v.rank_limit)||!int(b.minimum_score,1,999999999999999)||!int(b.pair_coins,0,2000000000)||b.pair_coins%2!==0||b.minimum_score>min||b.pair_coins>amount)return null;last=b.rank_max;min=b.minimum_score;amount=b.pair_coins;}
 return last===v.rank_limit?v:null;
}
export function fixedCPDisplay(v){
 if(v?.coin_method!=='fixed_pair_coins'||!v.active)return null;
 return {winnerLimit:v.rank_limit,rows:v.bands.map(b=>({rank:b.rank_min===b.rank_max?String(b.rank_min):b.rank_min+'–'+b.rank_max,minimum:b.minimum_score.toLocaleString('en-US'),pair:b.pair_coins.toLocaleString('en-US'),each:(b.pair_coins/2).toLocaleString('en-US')})),fallback:v.fallback_mode==='lower_qualified'?'If the rank target is not met, the highest qualifying lower Coin reward tier applies.':'If the rank target is not met, no Coin reward applies.'};
}
export function verifyCPEffectiveCosmetics(v,policy,{lane,now=Date.now()}){
 const checked=ts(v?.checked_at);
 if(!v||v.state!=='active_fixed'||v.environment!==lane||!['production','staging'].includes(lane)||typeof v.actor_id!=='string'||!v.actor_id||!Number.isFinite(checked)||checked>now+3000||now-checked>60000||ts(v.period_start)!==ts(policy.period_start)||ts(v.period_end)!==ts(policy.period_end)||!Array.isArray(v.rank_rewards)||v.rank_rewards.length!==policy.rank_limit)return null;
 const fields=['rank','vip_points','badge_days','badge_media_ready','frame_days','frame_media_ready','entry_days','entry_media_ready'];
 if(!v.rank_rewards.every((r,i)=>r&&Object.keys(r).length===fields.length&&fields.every(k=>Object.hasOwn(r,k))&&r.rank===i+1&&int(r.vip_points,0,1000000000)&&['badge','frame','entry'].every(k=>int(r[k+'_days'],0,365)&&typeof r[k+'_media_ready']==='boolean'&&(r[k+'_days']!==0||r[k+'_media_ready']))))return null;
 return v.rank_rewards;
}
