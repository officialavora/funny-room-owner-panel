// Display semantics for the existing ORIGINAL free game engines. This is not
// an admission list, settlement rule, or new route. Wire IDs stay unchanged.
// "standard" is a transport key scoped by game; it is not a shared game mode.
const standard=Object.freeze({
 roulette:{label:'Color prediction · 2',flow:'Choose one color; compare independent revealed-color scores.',odds:'Probability of each revealed color. A matching pick scores 100.',type:'weighted'},
 jackpot:{label:'Chest star challenge · 2',flow:'Choose a chest; compare independently revealed star totals.',odds:'Probability of the revealed star count (not the chosen chest); each star scores 10 points.',type:'weighted'},
 sun_moon:{label:'Celestial prediction · 2',flow:'Pick a celestial symbol; compare independent scores.',odds:'Probability of the revealed symbol. A matching pick scores 100.',type:'weighted'},
 tiger_pick:{label:'Trail prediction · 2',flow:'Predict the lane marker; compare independent scores.',odds:'Probability of each marker lane. Success means matching that lane.',type:'weighted'},
 buffalo_charge:{label:'Obstacle avoidance · 2',flow:'Choose a safe lane; compare independent scores.',odds:'Probability of the obstacle lane, NOT the safe lane. Success means the chosen lane is different.',type:'weighted'},
 burst_crystal:{label:'Charge and bank · 2',flow:'Charge then bank before the hidden threshold; compare banked points.',odds:'Probability of each fixed burst threshold, sampled once per player. It is not a probability of success on every press.',type:'weighted'},
 draw_guess:{label:'Draw and guess · 2',flow:'One draws, the other guesses the hidden prompt; correct answer completes the cooperative round.',odds:'Prompt sampled by the engine; no editable winner odds.',type:'fair'},
 snake_ladder:{label:'Exact-finish board · 2',flow:'Shared turn-based dice board to square 36, with snakes and ladders.',odds:'Fair six-sided dice; no editable winner odds.',type:'fair'},
 lion_tiger:{label:'Card strength prediction · 2',flow:'Predict Lion, Tiger or Tie from two independent strength draws; compare scores.',odds:'Two uniform strength draws from 1–12; no adjustable winner odds.',type:'fair'},
 royal_battle:{label:'Four-house prediction · 2',flow:'Predict a house from four strength draws; tied highest houses count as correct.',odds:'Uniform independent strength draws from 1–12; no adjustable winner odds.',type:'fair'},
 domino:{label:'Tile chain duel · 2',flow:'Match tile ends; empty the hand or win on remaining pips when blocked.',odds:'Shuffled tiles and legal turns; no adjustable winner odds.',type:'fair'},
 jackaroo:{label:'Movement-card race · 2',flow:'Choose a movement card and reach the exact finish before the other player.',odds:'Fair movement-card draws; no adjustable winner odds.',type:'fair'},
 color_cards:{label:'Color matching duel · 2',flow:'Match color or number, draw when needed; first empty hand wins.',odds:'Shuffled cards and legal moves; no adjustable winner odds.',type:'fair'},
 marble_race:{label:'Marble dice race · 2',flow:'Roll and race to square 24 exactly.',odds:'Fair six-sided dice; no adjustable winner odds.',type:'fair'},
 trick_cards:{label:'Follow-suit duel · 2',flow:'Follow lead suit when possible; win the most tricks.',odds:'Shuffled cards and rule-based trick scoring; no adjustable winner odds.',type:'fair'},
});
const four=Object.freeze({
 ludo:{flow:'Race tokens home with legal dice turns. Quick, Classic and Master retain their separate engine rules.',odds:'Fair dice and legal moves. No adjustable winner odds.',modes:{classic2:'Classic · 2',classic4:'Classic · 4',quick2:'Quick · 2',quick4:'Quick · 4',master2:'Master · 2',master4:'Master · 4'}},
 dragon_tiger:{flow:'Lock a side or tie before the server reveals two distinct cards; score free points.',odds:'Fair card draw without replacement; no adjustable winner odds.',modes:{duel:'Duel · 2',table4:'Table · 4',table8:'Table · 8'}},
 crash_rush:{flow:'Shared flight. Stop in time using server receipt time; compare free points.',odds:'Server flight randomness; no adjustable player-specific or winner odds.',modes:{duel:'Duel · 2',table4:'Flight · 4'}},
 pool:{flow:'Clear your ball group before the eight; fouls use ball-in-hand rules.',odds:'Physics and legal shots; no adjustable winner odds.',modes:{eightball:'8 Ball · 2'}},
});
export const GAME_MODE_PRESENTATION_KEYS=Object.freeze([...Object.keys(standard),...Object.keys(four)]);
export function gameModePresentation(game,mode=null){
 if(Object.hasOwn(standard,game)&&(mode===null||mode==='standard'))return {...standard[game],key:'standard'};
 if(Object.hasOwn(four,game)&&Object.hasOwn(four[game].modes,mode)){
  const item=four[game];return {label:item.modes[mode],flow:item.flow,odds:item.odds,type:'fair',key:mode};
 }
 return null;
}
export function gameModeLabel(game,mode=null){return gameModePresentation(game,mode)?.label??'Mode unavailable';}
