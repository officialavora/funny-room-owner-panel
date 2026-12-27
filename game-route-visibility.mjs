// Display-only exact mounted route policy. No engine, wallet, odds or reward authority.
export const ROUTE_VISIBILITY_RELEASE_ADMITTED=false; // re-pin only after exact both-lane deployment and mixed-version review
export const ROUTE_VISIBILITY_SCHEMA='funnyroom.game-route-visibility.v1';
const HOME=Object.freeze(["greedy","greedy_lion","greedy_lion_2","ferris_wheel","forest_party","big_eater","speed_racing","harvest_wheel","ludo","carrom","dragon_tiger","lucky77","fruit_party","lucky77_2","fortune_gems","yummy","chess_practice","space_crash_practice","hand_cricket_practice","remaining_roulette_practice","remaining_jackpot_practice","remaining_sun_moon_practice","remaining_tiger_pick_practice","remaining_buffalo_charge_practice","remaining_burst_crystal_practice","remaining_draw_guess_practice","remaining_snake_ladder_practice","remaining_lion_tiger_practice","remaining_royal_battle_practice","remaining_domino_practice","remaining_jackaroo_practice","remaining_color_cards_practice","remaining_marble_race_practice","remaining_trick_cards_practice","social_dice_practice","social_coin_flip_practice","social_rps_practice","social_emoji_practice","social_truth_dare_practice","social_mood_practice","social_who_next_practice","funny_fish_practice","eight_ball_practice","greedy_lion_1"]);
const ROOM_ONLY=Object.freeze(["ludo_free_online","dragon_tiger_free_online","crash_rush_free_online","pool_free_online","mic_number_pk","vote_poll"]);
export const ROUTE_VISIBILITY_REGISTRY=Object.freeze(Object.fromEntries([...HOME.map(id=>[id,Object.freeze({home:true,room:true})]),...ROOM_ONLY.map(id=>[id,Object.freeze({home:false,room:true})])]));
const keys=(v,expected)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===expected;
const envs=new Set(['staging','production']);
export function decodeRouteVisibility(value,environment){
 if(!envs.has(environment)||!keys(value,'environment,rows,schema')||value.schema!==ROUTE_VISIBILITY_SCHEMA||value.environment!==environment||!Array.isArray(value.rows)||value.rows.length!==Object.keys(ROUTE_VISIBILITY_REGISTRY).length)return null;
 const out=Object.create(null);
 for(const row of value.rows){
  if(!keys(row,'android,enabled,home,ios,revision,room,route_id')||typeof row.route_id!=='string'||!Object.hasOwn(ROUTE_VISIBILITY_REGISTRY,row.route_id)||Object.hasOwn(out,row.route_id)||!Number.isSafeInteger(row.revision)||row.revision<0||row.revision>999999999||!['enabled','android','ios'].every(k=>typeof row[k]==='boolean'))return null;
  const fixed=ROUTE_VISIBILITY_REGISTRY[row.route_id];
  if(row.home!==fixed.home||row.room!==fixed.room)return null;
  out[row.route_id]=Object.freeze({...row});
 }
 return Object.freeze({schema:ROUTE_VISIBILITY_SCHEMA,environment,rows:Object.freeze(out)});
}
// Same Production binary issued from Play AAB or sideload: no claimed installer/channel distinction.
// Local native identity only selects presentation; server admission remains authoritative.
export function routeVisibilityIdentity({isolated,projectUrl,os,applicationId}){
 if(isolated===true&&projectUrl==='https://supaxsiylqysvzutwjrw.supabase.co'&&os==='android'&&applicationId==='com.funnyroomdev.funnyroom.staging')return Object.freeze({environment:'staging',platform:'android'});
 if(isolated===false&&projectUrl==='https://zspcgyhchaqpiyujyxqp.supabase.co'&&applicationId==='com.funnyroomdev.funnyroom'&&['android','ios'].includes(os))return Object.freeze({environment:'production',platform:os});
 return null;
}
export function routeVisible(id,surface,snapshot,identity,{admitted=ROUTE_VISIBILITY_RELEASE_ADMITTED}={}){
 if(!['home','room'].includes(surface)||!Object.hasOwn(ROUTE_VISIBILITY_REGISTRY,id)||!ROUTE_VISIBILITY_REGISTRY[id][surface])return false;
 if(!admitted)return true; // historical visibility preserved; no live policy claim before deployment admission
 if(!identity||snapshot?.schema!==ROUTE_VISIBILITY_SCHEMA||snapshot.environment!==identity.environment||!['android','ios'].includes(identity.platform))return false;
 const row=snapshot.rows?.[id];
 return !!row&&row[surface]===true&&row.enabled===true&&row[identity.platform]===true;
}
export const filterRouteVisibility=(entries,surface,snapshot,identity,opts)=>(Array.isArray(entries)?entries:[]).filter(entry=>routeVisible(entry?.id,surface,snapshot,identity,opts));
// Existing ranking/placement remains separate and must be applied before this filter.
