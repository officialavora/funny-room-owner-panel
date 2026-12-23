const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const coins=(x,max=999999999999999999999999999999n)=>typeof x==='string'&&/^(0|[1-9]\d{0,29})$/.test(x)&&BigInt(x)<=max;
const ts=x=>typeof x==='string'?Date.parse(x):NaN;
const base=['actor_id','environment','checked_at','state'];
const common=[...base,'cutover_at','period_start','period_end','estimates_only'];
function verifyBase(r,{actor,lane,now=Date.now()}){
 const t=ts(r?.checked_at);
 return !!actor&&['production','staging'].includes(lane)&&r?.actor_id===actor&&r.environment===lane&&Number.isFinite(t)&&t<=now+3000&&now-t<=60000;
}
function windowValid(r,{window,now=Date.now()}){
 const start=ts(r.period_start),end=ts(r.period_end),cut=ts(r.cutover_at),checked=ts(r.checked_at);
 return [start,end,cut,checked].every(Number.isFinite)&&start<cut&&cut<=checked&&start<=now&&now<end&&r.estimates_only===true&&(!window||ts(window.current?.period_start)===start&&ts(window.current?.period_end)===end);
}
const oldKeys=['rank','score','estimated_coins_per_partner'],newKeys=[...oldKeys,'reward_tier'],actualKeys=['rank','score'];
function ownRows(rows,keys){
 return Array.isArray(rows)&&rows.length<=100&&rows.every((r,i)=>exact(r,keys)&&int(r.rank,1,1000000000)&&coins(r.score)&&(!i||r.rank>rows[i-1].rank)&&(!keys.includes('estimated_coins_per_partner')||coins(r.estimated_coins_per_partner,1000000000n))&&(!keys.includes('reward_tier')||r.reward_tier===null||int(r.reward_tier,1,100)));
}
export function verifyMyCPSplit(r,ctx){
 if(!verifyBase(r,ctx))return null;
 if(['not_split','unavailable'].includes(r.state))return exact(r,base)?r:null;
 if(r.state!=='split_transition'||!exact(r,[...common,'old_progress','new_progress','actual_rank_progress'])||!windowValid(r,ctx)||!ownRows(r.old_progress,oldKeys)||!ownRows(r.new_progress,newKeys)||!ownRows(r.actual_rank_progress,actualKeys))return null;
 return r;
}
export function verifyOwnerCPSplit(r,ctx){
 if(!verifyBase(r,ctx))return null;
 if(['not_split','unavailable'].includes(r.state))return exact(r,base)?r:null;
 const count=['old_pairs','new_pairs','actual_ranked_pairs'],amount=['old_score','estimated_old_coins_total','new_score','estimated_new_coins_total'];
 if(r.state!=='split_transition'||!exact(r,[...common,...count,...amount])||!windowValid(r,ctx)||!count.every(x=>int(r[x],0,1000000000))||!amount.every(x=>coins(r[x])))return null;return r;
}
export const cpWholeScore=x=>coins(x)?BigInt(x).toLocaleString('en-US'):'—';
export function cpSplitRewardReceiptLabel(code){return code==='cp_pre_cutover_percent'?'Protected percentage reward (before change)':code==='cp_post_cutover_fixed'?'Fixed reward (new Sending)':null;}
