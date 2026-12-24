// Presentation-only settings read from the existing authenticated catalogue RPC.
// Never infer identity from a similar name. These settings cannot admit gameplay,
// start a round, rewrite a route, change odds, or create a new game.
export function validGameDisplay(p){
 return !!p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).sort().join(',')==='home,label,rank,revision,room'&&Number.isSafeInteger(p.revision)&&p.revision>=0&&p.revision<=999999999&&typeof p.home==='boolean'&&typeof p.room==='boolean'&&(p.rank===null||(Number.isInteger(p.rank)&&p.rank>=0&&p.rank<=100000))&&typeof p.label==='string'&&p.label.trim().length>=2&&p.label.length<=80;
}
const remaining=['roulette','jackpot','sun_moon','tiger_pick','buffalo_charge','burst_crystal','draw_guess','snake_ladder','lion_tiger','royal_battle','domino','jackaroo','color_cards','marble_race','trick_cards'];
const routes=Object.freeze(Object.fromEntries([
 ...remaining.map(k=>['remaining_'+k+'_practice',k]),
 ['ludo_free_online','ludo'],['dragon_tiger_free_online','dragon_tiger'],['crash_rush_free_online','crash_rush'],['pool_free_online','pool'],['mic_number_pk','mic_number_pk'],['vote_poll','vote_poll']
]));
const homeKeys=new Set(remaining),roomKeys=new Set(Object.values(routes));
export function gameDisplayCatalogue(data){
 if(!Array.isArray(data)||data.some(x=>!x||typeof x.game_key!=='string')||new Set(data.map(x=>x.game_key)).size!==data.length)return {};
 const result={};
 for(const row of data)if(roomKeys.has(row.game_key)&&row.status==='coming'&&row.config?.wallet_wagering===false&&validGameDisplay(row.config.presentation_v1)&&row.config.presentation_v1.revision>0&&row.config.presentation_v1.label===row.name)Object.defineProperty(result,row.game_key,{value:row.config.presentation_v1,enumerable:true});
 return result;
}
export function applyGameDisplay(entries,settings,scope,{legacy=false}={}){
 if(!['home','room'].includes(scope))throw Error('Invalid display scope');
 return (Array.isArray(entries)?entries:[]).map((entry,index)=>{
  const key=legacy?entry.key:routes[entry.id],qualified=scope==='home'?homeKeys:roomKeys,p=key&&qualified.has(key)&&Object.hasOwn(settings||{},key)?settings[key]:null;
  return {entry,index,p:validGameDisplay(p)?p:null};
 }).filter(x=>!x.p||x.p[scope]).sort((a,b)=>(a.p?.rank??a.index*10+100)-(b.p?.rank??b.index*10+100)||a.index-b.index).map(({entry})=>entry);
}
export const ownerConfiguredRouteKey=id=>Object.hasOwn(routes,id)?routes[id]:null;

const socialKeys=new Set(['dice','lucky_number','emoji_battle','coin_flip','rps','truth_or_dare','mood_spin','who_next','color_wheel','lucky_box','rocket_meter','fruit_mix','mystery_chest','elimination_wheel','fishing_rush','greedy_crown','football_shot','pyramid_pick','room_rally','magic_slot']);
// This is the OLD SocialGamePicker only. New Home/Controller routes retain their
// own admission. Food Ferris is an existing legacy history key, not an alias
// that should silently launch Greedy Feast. Never synthesize or promote a row.
export function legacyGameCenterRows(data,coinKeys,scope){
 if(!Array.isArray(data)||!['home','room'].includes(scope)||data.some(x=>!x||typeof x.game_key!=='string')||new Set(data.map(x=>x.game_key)).size!==data.length)return [];
 const rows=data.flatMap(row=>{
  if(row.active===false||row.status!=='live'||row.engine!=='supabase'||row.game_key==='food_ferris')return [];
  const key=row.game_key;
  const route=key==='carrom'||key==='ludo'?'board':coinKeys.has(key)?'coin':scope==='room'&&socialKeys.has(key)?'social':null;
  if(!route)return [];
  return [{key,name:row.name,icon:row.icon||'🎮',copy:row.description||'',category:row.category,engine:row.engine,status:row.status,config:row.config||{},route}];
 });
 return applyGameDisplay(rows,gameDisplayCatalogue(data),scope,{legacy:true});
}
