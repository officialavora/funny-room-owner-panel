export function validateRocketRewards(coinsOnly,levels,catalog){
 if(typeof coinsOnly!=='boolean'||!Array.isArray(levels)||levels.length!==5)throw Error('Five Rocket levels are required.');
 const codes=new Set((catalog||[]).map(x=>x.code));
 return {p_coins_only:coinsOnly,p_bonus_rewards:levels.map(x=>{
  if(!x||!x.code)return null;
  if(typeof x.code!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(x.code)||!codes.has(x.code))throw Error('Choose a current catalogue reward.');
  const days=Number(x.days);if(!Number.isInteger(days)||days<1||days>3650)throw Error('Reward duration must be 1–3650 days.');
  return {code:x.code,days};
 })};
}
