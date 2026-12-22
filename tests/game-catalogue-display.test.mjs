import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {catalogueRows,catalogueSaveArgs,catalogueReceipt} from '../owner-game-catalogue-display.mjs';
const row={key:'dice',name:'Dice',active:true,status:'live',engine:'supabase',category:'quick',mode:'social',legacyOnly:false,display:{revision:0,home:true,room:true,rank:10,label:'Dice'}};
test('valid exact catalogue identity, inactive records retained; duplicate/malformed fail',()=>{
 const inactive={...row,key:'lucky_77',active:false};
 assert.equal(catalogueRows([row,inactive]).length,2);
 assert.throws(()=>catalogueRows([row,row]));assert.throws(()=>catalogueRows([{...row,display:{...row.display,rank:-1}}]));
});
test('only display fields saved with revision, no game activation or funding/odds writes; strict readback',()=>{
 const a=catalogueSaveArgs(row,{...row.display,room:false},'hide room display only');
 assert.deepEqual(Object.keys(a).sort(),['p_game','p_home','p_label','p_rank','p_reason','p_revision','p_room']);
 assert.throws(()=>catalogueSaveArgs(row,row.display,'no change test'));
 assert.throws(()=>catalogueSaveArgs(row,{...row.display,rank:'1e3'},'invalid order test'));
 const receipt={key:'dice',active:true,status:'live',display:{...row.display,revision:1,room:false}};
 assert.ok(catalogueReceipt(receipt,a,row));assert.equal(catalogueReceipt({...receipt,active:false},a,row),false);assert.equal(catalogueReceipt({...receipt,display:{...receipt.display,revision:2}},a,row),false);
});
test('real panel links existing Founder-auth scoped RPC, revision save and readback',()=>{
 const source=readFileSync('owner-game-catalogue-display.mjs','utf8');
 assert.match(source,/owner_game_catalogue_save_v1/);assert.match(source,/owner_game_catalogue_load_v1/);assert.match(source,/Display readback mismatch/);assert.match(source,/setHeader\('Authorization'/);
 assert.match(readFileSync('game-policy-controls.js','utf8'),/showGameCatalogueDisplay/);
 assert.match(readFileSync('app.js','utf8'),/game-policy-controls.js\?v=20261222-game-catalogue-display/);
});
