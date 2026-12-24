export const TASK_CURRENCIES=Object.freeze(['coins','diamonds','usd','cosmetic']);
export function integer(value,{min=0,max=900000000000000,nullable=false}={}){
 if(value===null||value===undefined||String(value).trim()===''){if(nullable)return null;throw Error('Whole number required');}
 const text=String(value).trim();if(!/^-?(0|[1-9][0-9]*)$/.test(text))throw Error('Use a whole number without decimals');
 const n=Number(text);if(!Number.isSafeInteger(n)||n<min||n>max)throw Error(`Value must be ${min}–${max}`);return String(n);
}
export function uuid(value){if(!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value||''))throw Error('Select a current account');return value;}
export function usdCents(value){const n=integer(value);return '$'+(n.length>2?n.slice(0,-2):'0')+'.'+n.slice(-2).padStart(2,'0');}
export function rewardLabel(currency,value){return currency==='usd'?usdCents(value):`${integer(value)} ${currency==='cosmetic'?'entitlement':currency}`;}
export function rewardQuote(gift,bundles='1'){
 if(!gift.rewardConfigured||!TASK_CURRENCIES.includes(gift.rewardCurrency)||gift.unitsPerReward===null||gift.rewardAmount===null)return null;
 const count=Number(integer(bundles,{min:1,max:gift.rewardCurrency==='cosmetic'?1:9999}));
 const units=Number(integer(gift.unitsPerReward,{min:1,max:1000000000}))*count,amount=Number(integer(gift.rewardAmount,{min:1,max:1000000000}))*count;
 if(amount>1000000000)throw Error('Reward amount exceeds the server limit');
 return {units:String(units),amount:String(amount),label:rewardLabel(gift.rewardCurrency,String(amount))};
}
export function taskIconSource(gift,client){
 if(gift.iconPublic!==true||!gift.iconPath||!gift.iconSha256||!/^[a-f0-9]{64}$/.test(gift.iconSha256))return null;
 const at=gift.iconPath.indexOf('/');if(at<1||at===gift.iconPath.length-1||gift.iconPath.includes('..')||gift.iconPath.includes('://'))return null;
 const result=client.storage.from(gift.iconPath.slice(0,at)).getPublicUrl(gift.iconPath.slice(at+1));return result?.data?.publicUrl?{uri:result.data.publicUrl}:null;
}
export function normalizeTaskGiftState(data,actor){
 if(data?.schemaVersion!==1||data.kind!=='task_gifts'||data.actorId!==actor||data.paidGiftTargetsCounted!==false||!Array.isArray(data.gifts))throw Error('Account or Task gift data changed. Refresh.');
 integer(data.programRevision,{min:1});for(const g of data.gifts){if(!/^[a-z][a-z0-9_]{1,49}$/.test(g.key)||g.coinPrice!=='0')throw Error('Invalid free Task gift');integer(g.revision,{min:1});integer(g.stock);integer(g.received);integer(g.availableToRedeem);}
 return data;
}
export function taskSendPayload(state,gift,recipient,quantity){return {p_key:gift.key,p_recipient:uuid(recipient),p_quantity:integer(quantity,{min:1,max:9999}),p_definition_revision:integer(gift.revision,{min:1}),p_program_revision:integer(state.programRevision,{min:1})};}
export function taskRedeemPayload(state,gift,bundles){if(!rewardQuote(gift,bundles))throw Error('Reward policy is not configured');return {p_key:gift.key,p_bundles:integer(bundles,{min:1,max:gift.rewardCurrency==='cosmetic'?1:9999}),p_definition_revision:integer(gift.revision,{min:1}),p_program_revision:integer(state.programRevision,{min:1})};}
export function definitionConfig(fields){
 const c={enabled:fields.enabled===true,reward_enabled:fields.reward_enabled===true,reward_permanent:fields.reward_permanent===true};
 for(const [key,min,max] of [['initial_stock',0,1000000],['units_per_reward',1,1000000000],['reward_amount',1,1000000000],['reward_duration_seconds',1,315360000],['daily_user_budget',1,900000000000000]]){const text=integer(fields[key],{min,max,nullable:true});c[key]=text===null?null:Number(text);}
 for(const key of ['icon_path','icon_sha256','reward_currency','reward_code'])c[key]=String(fields[key]??'').trim()||null;
 if(Object.hasOwn(fields,'offer_expiry_seconds')||Object.hasOwn(fields,'recipient_mode')){const v=integer(fields.offer_expiry_seconds,{min:60,max:31536000,nullable:true});c.offer_expiry_seconds=v===null?null:Number(v);if(!['all','female_only'].includes(fields.recipient_mode))throw Error('Choose recipient eligibility');c.recipient_mode=fields.recipient_mode;}
 if(c.reward_code!==null&&c.reward_code.length>150)throw Error('Cosmetic code must be at most 150 characters');
 if(c.reward_currency!==null&&!TASK_CURRENCIES.includes(c.reward_currency))throw Error('Choose an allowed reward currency');
 if(c.icon_sha256!==null&&!/^[a-f0-9]{64}$/.test(c.icon_sha256))throw Error('Verified asset SHA256 must contain 64 lowercase hex characters');
 if(c.icon_path!==null&&(c.icon_path.length>1000||!c.icon_path.includes('/')||/(^\/|[.][.]|:\/\/)/.test(c.icon_path)))throw Error('Asset must be an existing bucket/object path');
 return c;
}
export function programPayload(program,fields){return {p_revision:integer(program.revision,{min:1}),p_enabled:fields.enabled===true,p_coin_budget:integer(fields.daily_coin_budget),p_diamond_budget:integer(fields.daily_diamond_budget),p_usd_budget:integer(fields.daily_usd_budget),p_cosmetic_budget:integer(fields.daily_cosmetic_budget,{max:1000000})};}

export function taskBackpackOffers(state,actor){if(state?.offerMode!=='accept_required_v2'||state.actorId!==actor||!Array.isArray(state.offers))return [];if(state.offers.length>100)throw Error('Task offer response exceeds limit');return state.offers.map(o=>{uuid(o.transferId);uuid(o.senderId);if(o.senderId===actor||!state.gifts.some(g=>g.key===o.giftKey)||!Number.isFinite(Date.parse(o.expiresAt)))throw Error('Invalid Task offer');integer(o.quantity,{min:1,max:9999});return o;});}
export function taskAcceptedReceipt(data,offer,actor){if(data?.schemaVersion!==2||data.actorId!==actor||data.transferId!==offer.transferId||data.giftKey!==offer.giftKey||data.quantity!==offer.quantity||data.outcome!=='accepted'||data.paidGiftTargetsCounted!==false||!Number.isFinite(Date.parse(data.acceptedAt)))throw Error('Acceptance not confirmed; refresh or retry the same offer.');return data;}
