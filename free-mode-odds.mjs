// Published, fixed relative weights: NO wallet, no player-specific inputs.
// A match pins the same version and weights for both participants.
export const FREE_ODDS_KEYS=Object.freeze({
 roulette:Object.freeze(['Violet','Gold','Cyan','Rose']),
 jackpot:Object.freeze(['1','2','3','5']),
 sun_moon:Object.freeze(['Sun','Moon']),
 tiger_pick:Object.freeze(['Left','Center','Right']),
 buffalo_charge:Object.freeze(['Left','Center','Right']),
 burst_crystal:Object.freeze(['3','4','5','6','7','8','9']),
});
const keysFor=game=>Object.hasOwn(FREE_ODDS_KEYS,game)?FREE_ODDS_KEYS[game]:null;
export function freeOdds(game,input=undefined){
 const keys=keysFor(game);
 if(!keys){if(input!==null&&input!==undefined)throw Error('INVALID_ODDS_POLICY');return null;}
 if(input===undefined)return {revision:0,weights:Object.fromEntries(keys.map(k=>[k,1]))};
 if(!input||Object.keys(input).sort().join(',')!=='revision,weights'||!Number.isSafeInteger(input.revision)||input.revision<0||input.revision>999999999||!input.weights||Array.isArray(input.weights)||Object.keys(input.weights).length!==keys.length||!keys.every(k=>Object.hasOwn(input.weights,k)&&Number.isSafeInteger(input.weights[k])&&input.weights[k]>=1&&input.weights[k]<=10000))throw Error('INVALID_ODDS_POLICY');
 return {revision:input.revision,weights:Object.fromEntries(keys.map(k=>[k,input.weights[k]]))};
}
// Existing chance engine performs exactly one uniform index draw for these outcomes.
// Map a uniform sample to the published weighted index, then back to its index interval.
// Do not pass this wrapper to any other random draw.
export function weightedOutcomeRandom(game,profile,rng){
 const keys=keysFor(game);if(!keys)return rng;
 const validated=freeOdds(game,profile),weights=keys.map(k=>validated.weights[k]),total=weights.reduce((a,b)=>a+b,0);
 return ()=>{const u=rng();if(!Number.isFinite(u)||u<0||u>=1)throw Error('INVALID_RANDOMNESS');let point=u*total,index=0;while(index<weights.length-1&&point>=weights[index]){point-=weights[index++];}return (index+.5)/weights.length;};
}
