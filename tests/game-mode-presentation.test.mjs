import test from 'node:test';import assert from 'node:assert/strict';
import {gameModePresentation,gameModeLabel,GAME_MODE_PRESENTATION_KEYS} from '../game-mode-presentation.mjs';
import {FREE_ODDS_KEYS} from '../free-mode-odds.mjs';
import {modeControls,modeSaveArgs,oddsSaveArgs} from '../owner-remaining-online.mjs';
const row=key=>({key,name:key,active:true,status:'coming',enabled:false,configured:false,revision:0,wallet:false,mode_controls:{standard:{capacity:2,configured:false,enabled:false,revision:0}}});
test('15 standard modes have independently named flows, plus four multi-mode games',()=>{
 assert.equal(GAME_MODE_PRESENTATION_KEYS.length,19);
 const keys=GAME_MODE_PRESENTATION_KEYS.slice(0,15),items=keys.map(k=>gameModePresentation(k,'standard'));
 assert.equal(new Set(items.map(x=>x.label)).size,15);assert.equal(new Set(items.map(x=>x.flow)).size,15);
 assert.deepEqual(keys.filter(k=>gameModePresentation(k).type==='weighted'),Object.keys(FREE_ODDS_KEYS));
 for(const k of keys)assert.equal(modeControls(row(k))[0].label,gameModeLabel(k,'standard'));
 assert.match(gameModePresentation('buffalo_charge').odds,/NOT the safe lane/);assert.match(gameModePresentation('tiger_pick').odds,/matching/);
 assert.equal(gameModePresentation('pool','classic2'),null);assert.equal(gameModePresentation('unknown'),null);
});
test('chance mode cannot enable without verified odds; fair game cannot edit chance odds',()=>{
 assert.throws(()=>modeSaveArgs(row('roulette'),'standard',true,'testing absent odds'));
 const r=row('roulette');r.mode_controls.standard.odds={revision:0,weights:{Violet:1,Gold:1,Cyan:1,Rose:1}};
 assert.equal(modeSaveArgs(r,'standard',true,'testing verified odds').p_game,'roulette');
 assert.equal(modeSaveArgs(row('domino'),'standard',true,'testing legal turns').p_game,'domino');
 assert.throws(()=>oddsSaveArgs(row('domino'),'standard',{a:1},'invalid skill odds'));
});
