import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CHAIR_MODE_CODES,validateChairModeItem} from './chair-mode-catalogue.mjs';
test('four existing catalogue rows accept editable positive price and days',()=>{
 for(const code of CHAIR_MODE_CODES)for(const price_coins of [1,1000000,1000000000000])for(const duration_days of [1,30,3650]){
  const row={code,kind:'room_theme',price_coins,duration_days};assert.equal(validateChairModeItem(row),row);
 }
});
test('invalid paid catalogue drafts fail without changing ordinary prop rules',()=>{
 const row={code:CHAIR_MODE_CODES[0],kind:'room_theme',price_coins:1000000,duration_days:30};
 for(const change of [{price_coins:0},{price_coins:-1},{price_coins:1.5},{price_coins:1000000000001},{duration_days:0},{duration_days:3651},{duration_days:1.5},{kind:'entry'},{code:'chair_mode_v2_unknown'}])assert.throws(()=>validateChairModeItem({...row,...change}));
 const ordinary={code:'existing_frame',price_coins:0,duration_days:0};assert.equal(validateChairModeItem(ordinary),ordinary);
});
