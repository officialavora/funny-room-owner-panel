// Country-only reward terms editor; never makes calls, chooses defaults, or activates any policy.
const names=Object.freeze({rank_threshold_period:'Rank threshold / period draft',cp_threshold:'CP threshold draft (payout held)',weekly_star_threshold:'Weekly Star score thresholds',weekly_star_prize:'Weekly Star held prize proposal',campaign_timing:'Never-published campaign timing draft'});
const int=x=>typeof x==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(x);
const timestamp=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$/.test(x)&&Number.isFinite(Date.parse(x));
const field=(key,label,current,kind='int',choices=undefined)=>({key,label,current,kind,choices});
const arr=(a,min,max)=>Array.isArray(a)&&a.length>=min&&a.length<=max;
const text=x=>typeof x==='string'&&x.length>0;
const thresholds=(values)=>{if(!arr(values,1,20)||!values.every(int))throw Error('Exact existing threshold draft unavailable');return values.map((n,i)=>field('threshold_'+i,'Threshold '+(i+1)+' (Coins)',n))};
export const rewardCountryPolicy=p=>['monthly_recharge','cashback','rewards'].includes(p);
export function rewardCountryKinds(b){const out=[];if(arr(b?.rankDrafts,1,100))out.push(['rank_threshold_period',names.rank_threshold_period]);if(arr(b?.cpThreshold?.thresholds,1,20)&&['paused','scheduler_off'].includes(b?.cpPayoutState?.payout_state))out.push(['cp_threshold',names.cp_threshold]);if(arr(b?.weeklyStar?.thresholds,1,20)){out.push(['weekly_star_threshold',names.weekly_star_threshold]);if(int(b.weeklyStar?.prizeDraft?.basisPoints))out.push(['weekly_star_prize',names.weekly_star_prize]);}if(arr(b?.campaignDrafts,1,100))out.push(['campaign_timing',names.campaign_timing]);return out;}
export function rewardCountryTargets(b,kind){if(kind==='rank_threshold_period')return b.rankDrafts.map(x=>[x.program,x.program]);if(kind==='campaign_timing')return b.campaignDrafts.map(x=>[x.id,x.kind+' · '+x.id]);return [];}
export function rewardCountryFieldSchema(p,b,kind='',target=''){
 if(p==='monthly_recharge'){const a=b?.draft?.tiers;if(!arr(a,1,100)||!a.every(x=>int(x.threshold_usd_cents)&&int(x.target_coins)))throw Error('Current Monthly tier reference unavailable');return {p,rows:a.flatMap((x,i)=>[field('threshold_'+i,'Tier '+(i+1)+' threshold (USD cents)',x.threshold_usd_cents),field('reward_'+i,'Tier '+(i+1)+' target Coins',x.target_coins)])};}
 if(p==='cashback'){const e=b?.epoch;if(!['marginal','single'].includes(e?.mode)||!arr(e.tiers,1,20)||!e.tiers.every(x=>Number.isSafeInteger(x.threshold_coins)&&Number.isSafeInteger(x.rate_percent)))throw Error('Current Cashback tier reference unavailable');return {p,mode:e.mode,rows:e.tiers.flatMap((x,i)=>[field('threshold_'+i,'Tier '+(i+1)+' eligible Sending threshold Coins',String(x.threshold_coins)),field('rate_'+i,'Tier '+(i+1)+' whole percent (max 20)',String(x.rate_percent))])};}
 if(p!=='rewards'||!rewardCountryKinds(b).some(x=>x[0]===kind))throw Error('Choose verified reward draft kind');
 if(kind==='rank_threshold_period'){const d=b.rankDrafts.find(x=>x.program===target);if(!d||!int(d.winnerLimit))throw Error('Select current ranking program');return {p,kind,target,rows:[field('periodKind','Proposed period',d.periodKind,'choice',['daily','weekly','fifteen_days','monthly']),field('winnerLimit','Winner count (draft)',d.winnerLimit),...thresholds(d.thresholds)]};}
 if(kind==='cp_threshold')return {p,kind,rows:thresholds(b.cpThreshold.thresholds)};
 if(kind==='weekly_star_threshold')return {p,kind,rows:[field('rankLimit','Rank count (score only)',b.weeklyStar.rankLimit),...thresholds(b.weeklyStar.thresholds)]};
 if(kind==='weekly_star_prize')return {p,kind,rows:[field('basisPoints','Held prize basis points (not payable)',b.weeklyStar.prizeDraft.basisPoints)]};
 const d=b.campaignDrafts.find(x=>x.id===target);if(!d||!text(d.id)||!int(d.sourceVersion)||!timestamp(d.sourceUpdatedAt))throw Error('Select existing never-published campaign');
 return {p,kind,target,sourceVersion:d.sourceVersion,sourceUpdatedAt:d.sourceUpdatedAt,rows:[field('startsAt','Future start (ISO timestamp with zone)',d.startsAt,'timestamp'),field('endsAt','Future end (ISO timestamp with zone)',d.endsAt,'timestamp'),field('claimStartsAt','Claim start: ISO timestamp or NONE',d.claimStartsAt,'nullableTime'),field('claimEndsAt','Claim end: ISO timestamp or NONE',d.claimEndsAt,'nullableTime')]};
}
export function readRewardCountryTerms(schema,values){
 if(!schema||!values||Object.keys(values).length!==schema.rows.length)throw Error('Enter every explicit draft term');
 const f={};for(const d of schema.rows){const v=values[d.key];if(d.kind==='int'&&!int(v)||d.kind==='choice'&&!d.choices.includes(v)||d.kind==='timestamp'&&!timestamp(v)||d.kind==='nullableTime'&&v!=='NONE'&&!timestamp(v))throw Error('Invalid or missing '+d.label);f[d.key]=v==='NONE'?null:v;}
 const thresholds=schema.rows.filter(x=>x.key.startsWith('threshold_')).map(x=>f[x.key]);
 if(schema.p==='monthly_recharge')return {tiers:thresholds.map((t,i)=>({threshold_usd_cents:t,target_coins:f['reward_'+i]}))};
 if(schema.p==='cashback')return {mode:schema.mode,tiers:thresholds.map((t,i)=>({thresholdCoins:t,ratePercent:f['rate_'+i]}))};
 const kind=schema.kind;
 if(kind==='rank_threshold_period')return {kind,program:schema.target,periodKind:f.periodKind,winnerLimit:f.winnerLimit,thresholds};
 if(kind==='cp_threshold')return {kind,thresholds};
 if(kind==='weekly_star_threshold')return {kind,rankLimit:f.rankLimit,thresholds};
 if(kind==='weekly_star_prize')return {kind,basisPoints:f.basisPoints};
 if(kind==='campaign_timing')return {kind,campaignId:schema.target,sourceVersion:schema.sourceVersion,sourceUpdatedAt:schema.sourceUpdatedAt,startsAt:f.startsAt,endsAt:f.endsAt,claimStartsAt:f.claimStartsAt,claimEndsAt:f.claimEndsAt};
 throw Error('Unsupported reward draft');
}
export function attachRewardCountryTerms({doc,el,opt,editor,policy,baseline,clearPreview}){
 let schema=null,inputs=[],kind='',target='';const host=el('div'),fields=el('div');editor.append(host,fields);
 function draw(){clearPreview();fields.replaceChildren();schema=null;inputs=[];try{schema=rewardCountryFieldSchema(policy,baseline,kind,target);}catch{return;}
  for(const f of schema.rows){const label=el('label',f.label+' · current reference '+String(f.current??'none'));const input=el(f.kind==='choice'?'select':'input');if(f.kind==='choice'){opt(input,'','Choose');for(const x of f.choices)opt(input,x,x);}else{input.type='text';if(f.kind==='int')input.inputMode='numeric';input.value='';input.placeholder=f.kind==='int'?'Enter integer':f.kind==='nullableTime'?'Enter ISO or NONE':'Enter ISO with timezone';}input.oninput=clearPreview;input.onchange=clearPreview;label.append(input);fields.append(label);inputs.push([f.key,input]);}}
 if(policy==='rewards'){const choice=el('select'),scope=el('select');opt(choice,'','Choose reward draft kind');for(const [v,t] of rewardCountryKinds(baseline))opt(choice,v,t);opt(scope,'','Choose existing item');host.append(choice,scope);scope.hidden=true;
  choice.onchange=()=>{kind=choice.value;target='';scope.replaceChildren();opt(scope,'','Choose existing item');const targets=rewardCountryTargets(baseline,kind);for(const [v,t] of targets)opt(scope,v,t);scope.hidden=!targets.length;draw();};scope.onchange=()=>{target=scope.value;draw();};
 }else draw();
 return ()=>readRewardCountryTerms(schema,Object.fromEntries(inputs.map(([k,v])=>[k,v.value])));
}
