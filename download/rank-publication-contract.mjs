export const rankCategories=['wealth','charm','lucky','recharge','games','pk','bd'];
export const rankPeriods=['daily','weekly','monthly'];
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
export function parseRankPublication(v,now=Date.now(),lane='production'){
 if(!exact(v,['schema','environment','checked_at','visibility_revision','categories','recharge_legacy_state'])||v.schema!=='funnyroom.rank-publication.public.v1'||v.environment!==lane||typeof v.visibility_revision!=='string'||!/^[1-9][0-9]{0,18}$/.test(v.visibility_revision)||!exact(v.categories,rankCategories))return null;
 const t=Date.parse(v.checked_at);if(!Number.isFinite(t)||t>now+3000||now-t>60000)return null;
 if(!rankCategories.every(k=>v.categories[k]===null||(exact(v.categories[k],rankPeriods)&&rankPeriods.every(p=>typeof v.categories[k][p]==='boolean'))))return null;
 if(v.categories.recharge===null?v.recharge_legacy_state!==null:!['off','absent','active_unverified'].includes(v.recharge_legacy_state))return null;
 return {...v,validUntil:t+60000};
}
export function currentRankPublication(v,k,now=Date.now()){
 if(!v||v.validUntil<=now||!rankCategories.includes(k))return 'unknown';
 if(v.categories[k]===null)return 'withheld';
 if(rankPeriods.some(p=>v.categories[k][p]))return 'published';
 if(k==='recharge'&&v.recharge_legacy_state==='off')return 'off';
 if(k==='recharge'&&v.recharge_legacy_state==='active_unverified')return 'unknown';
 return 'not_published';
}

// Publication periods are metadata, never a qualification or payment promise.
export function publishedRankPeriods(v,k,now=Date.now()){
 return currentRankPublication(v,k,now)==='published'?rankPeriods.filter(p=>v.categories[k][p]):[];
}
