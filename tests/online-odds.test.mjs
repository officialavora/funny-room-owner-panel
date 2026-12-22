import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {onlinePolicies,onlineSaveArgs,onlineReceipt,modeReadback,modeControls,modeSaveArgs,modeReceipt,oddsSaveArgs,oddsReceipt} from '../owner-remaining-online.mjs';
import {reviewRows,proposalArgs,proposalReceipt,denominationArgs,denominationReceipt,denominationReadback} from '../owner-wheel-odds-review.mjs';
const keys=['roulette','jackpot','sun_moon','tiger_pick','buffalo_charge','burst_crystal','draw_guess','snake_ladder','lion_tiger','royal_battle','domino','jackaroo','color_cards','marble_race','trick_cards'];
const rows=keys.map(key=>({key,name:key,active:true,status:'coming',enabled:false,configured:false,revision:0,timeout:300,wallet:false}));
test('15 exact online policies, defaults and wallet isolation',()=>{assert.equal(onlinePolicies(rows).length,15);assert.throws(()=>onlinePolicies(rows.slice(1)));assert.throws(()=>onlinePolicies(rows.map(r=>({...r,wallet:true}))));});
test('CAS control requires real change, valid timeout, reason',()=>{const a=onlineSaveArgs(rows[0],true,300,'testing release gate');assert.equal(a.p_revision,0);assert.ok(onlineReceipt({...rows[0],configured:true,revision:1},a));assert.throws(()=>onlineSaveArgs(rows[0],false,300,'testing no change'));assert.throws(()=>onlineSaveArgs(rows[0],true,20,'testing invalid'));});
const games=['greedy_lion','ferris_wheel','greedy','greedy_lion_2','forest_party','big_eater','harvest_wheel','speed_racing'];const targets=Array.from({length:8},(_,i)=>({id:'t'+i,label:'T'+i,weight:.1,multiplier:2}));const wheel=games.map(game=>({game,version:1,config:{targets},proposal:null}));const points=Object.fromEntries(targets.map(t=>[t.id,1250]));
test('exact 8 wheel rows and no active proposal',()=>{assert.equal(reviewRows(wheel).length,8);assert.throws(()=>reviewRows(wheel.slice(1)));const a=proposalArgs(wheel[0],points,'public review proposal');assert.ok(proposalReceipt({game:a.p_game,revision:1,source_version:1,basis_points:points,active:false},a));assert.equal(proposalReceipt({game:a.p_game,revision:1,source_version:1,basis_points:points,active:true},a),false);});
test('basis points and receipt, no malformed keys',()=>{assert.throws(()=>proposalArgs(wheel[0],{...points,t0:1251},'public review proposal'));assert.throws(()=>proposalArgs(wheel[0],{...points,other:5},'public review proposal'));assert.throws(()=>proposalArgs(wheel[0],points,'bad'));});
test('published cache and control source',()=>{const app=readFileSync('app.js','utf8'),page=readFileSync('index.html','utf8'),control=readFileSync('game-policy-controls.js','utf8'),odds=readFileSync('owner-wheel-odds-review.mjs','utf8');assert.match(app,/game-policy-controls.js\?v=20261222-game-catalogue-display/);assert.match(page,/app.js\?v=20261222-selected-task-wording-game-catalogue/);assert.match(control,/owner-remaining-online/);assert.match(control,/owner-wheel-odds-review/);assert.doesNotMatch(odds,/original_wheel_policy_v1/);assert.match(odds,/owner_wheel_odds_propose_v1/);});

test('new panel accepts exact expanded server contract and old rollout contract',()=>{const newRows=[...rows,...['ludo','dragon_tiger','crash_rush','pool'].map(key=>({...rows[0],key,name:key}))];assert.equal(onlinePolicies(newRows).length,19);assert.equal(onlinePolicies(rows).length,15);assert.throws(()=>onlinePolicies(newRows.slice(1)));assert.throws(()=>onlinePolicies([...newRows.slice(0,-1),newRows[0]]));});

test('mode list is server-sourced and validated including Master',()=>{const r={key:'ludo',modes:{classic2:2,classic4:4,quick2:2,quick4:4,master2:2,master4:4}};assert.deepEqual(modeReadback(r),['Classic · 2','Classic · 4','Quick · 2','Quick · 4','Master · 2','Master · 4']);assert.equal(modeReadback({key:'ludo'}),null);assert.throws(()=>modeReadback({...r,modes:{...r.modes,master4:8}}));assert.throws(()=>modeReadback({...r,modes:{...r.modes,unverified:4}}));assert.deepEqual(modeReadback({key:'roulette',modes:{}}),[]);});

const caps={classic2:2,classic4:4,quick2:2,quick4:4,master2:2,master4:4};
const modeRow={...rows[0],key:'ludo',modes:caps,mode_controls:Object.fromEntries(Object.entries(caps).map(([k,capacity])=>[k,{capacity,configured:false,enabled:false,revision:0}]))};
test('individual modes fail closed; 6 Ludo modes and standard per other key',()=>{
 assert.equal(modeControls(modeRow).length,6);assert.equal(modeControls({key:'roulette'}),null);
 assert.equal(modeControls({...rows[0],mode_controls:{standard:{capacity:2,configured:false,enabled:false,revision:0}}})[0].key,'standard');
 assert.throws(()=>modeControls({...modeRow,mode_controls:{...modeRow.mode_controls,master2:{capacity:2,configured:true,enabled:true,revision:1}}}));
 assert.throws(()=>modeControls({...modeRow,mode_controls:{...modeRow.mode_controls,master2:{capacity:8,configured:false,enabled:false,revision:0}}}));
});
test('mode-specific CAS, audit reason, and effective master gate',()=>{
 const a=modeSaveArgs(modeRow,'master2',true,'testing specific mode');
 assert.deepEqual(a,{p_game:'ludo',p_mode:'master2',p_enabled:true,p_revision:0,p_reason:'testing specific mode'});
 const receipt={game:'ludo',mode:'master2',capacity:2,configured:true,enabled:false,revision:1};
 assert.ok(modeReceipt(receipt,a,modeRow));assert.equal(modeReceipt({...receipt,mode:'master4'},a,modeRow),false);
 assert.equal(modeReceipt({...receipt,enabled:true},a,modeRow),false);
 assert.throws(()=>modeSaveArgs(modeRow,'master2',false,'no change allowed'));
 assert.throws(()=>modeSaveArgs(modeRow,'unknown',true,'unknown mode rejected'));
 assert.throws(()=>modeSaveArgs(modeRow,'master2',true,'short'));
});
test('mode controls and mode audit use Founder RPC and validated server readback',()=>{
 const src=readFileSync('owner-remaining-online.mjs','utf8');
 assert.match(src,/owner_remaining_online_mode_save_v1/);assert.match(src,/owner_remaining_online_mode_audit_v1/);
 assert.match(src,/Mode readback mismatch/);assert.match(src,/setHeader\('Authorization'/);
});

test('published free odds CAS and normalized rules; skill games cannot save odds',()=>{
 const r={...rows[0],mode_controls:{standard:{capacity:2,configured:false,enabled:false,revision:0,odds:{revision:0,weights:{Violet:1,Gold:1,Cyan:1,Rose:1}}}}};
 const weights={Violet:4,Gold:3,Cyan:2,Rose:1},a=oddsSaveArgs(r,'standard',weights,'publish free test weights');
 assert.equal(a.p_revision,0);assert.deepEqual(a.p_weights,weights);
 assert.ok(oddsReceipt({game:'roulette',mode:'standard',revision:1,weights},a));
 assert.equal(oddsReceipt({game:'roulette',mode:'standard',revision:2,weights},a),false);
 assert.throws(()=>oddsSaveArgs(r,'standard',{...weights,Gold:0},'invalid weights test'));
 assert.throws(()=>oddsSaveArgs(modeRow,'master2',weights,'skill odds not configurable'));
 assert.throws(()=>oddsSaveArgs({...r,wallet:true},'standard',weights,'wallet odds rejected'));
});

const coinRow={...wheel[0],config:{...wheel[0].config,denominations:[1000,10000],max_bet:100000,max_round_stake:1000000,return_percent:75}};
test('denominations are sorted exact integers within the existing cap',()=>{
 const args=denominationArgs(coinRow,'100, 1000, 10000','test change reason');
 assert.deepEqual(args,{p_game:coinRow.game,p_version:1,p_amounts:[100,1000,10000],p_reason:'test change reason'});
 for(const bad of ['0,1000','10,10','100,10','1e3','0x100','1000000','1.5','1,2,3,4,5,6','1000,10000','1,'])assert.throws(()=>denominationArgs(coinRow,bad,'test change reason'));
 assert.throws(()=>denominationArgs(coinRow,'100','short'));
});
test('receipt may have a global version gap but must preserve both caps',()=>{
 const a=denominationArgs(coinRow,'100','test change reason'),r={game:a.p_game,source_version:1,version:10,denominations:[100],max_bet:100000,max_round_stake:1000000,effective:'next_round',changed:true};
 assert.ok(denominationReceipt(r,a,coinRow));assert.equal(denominationReceipt({...r,max_bet:200000},a,coinRow),false);assert.equal(denominationReceipt({...r,version:1},a,coinRow),false);
 const next={...coinRow,version:10,config:{...coinRow.config,denominations:[100]}};
 assert.ok(denominationReadback(next,coinRow,r,a));assert.equal(denominationReadback({...next,config:{...next.config,return_percent:76}},coinRow,r,a),false);
});
test('panel save uses only narrow audited denomination RPC and reads back',()=>{
 const src=readFileSync('owner-wheel-odds-review.mjs','utf8');
 assert.match(src,/owner_wheel_denominations_v2/);assert.match(src,/Coin amount readback mismatch/);assert.match(src,/confirm.checked/);assert.doesNotMatch(src,/original_wheel_policy_v1/);
});
