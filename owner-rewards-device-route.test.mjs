import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {ownerRewardRoutes} from './owner-rewards-index.mjs';
const src=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
test('strict Founder navigation-only index preserves original four controls',()=>{
 assert.deepEqual(ownerRewardRoutes(true).map(r=>r[0]),['banners','tasks','firstRecharge','weeklyCheckin']);
 assert.deepEqual(ownerRewardRoutes(false),[]);assert.deepEqual(ownerRewardRoutes('true'),[]);assert.ok(Object.isFrozen(ownerRewardRoutes(true)));
 const lane=src.slice(src.indexOf(' ownerRewardsIndex:async'),src.indexOf(' settings:async'));
 assert.match(lane,/authority.is_founder!==true/);assert.match(lane,/session!==bootRevision/);assert.match(lane,/actor!==activeSessionUser/);
 assert.doesNotMatch(lane,/rpc\(|publish_policy|owner_set|invoke\(/);
 assert.match(src,/if\(route==='banners'\|\|route==='tasks'\)return go\(route\)/);
 assert.match(src,/if\(route==='firstRecharge'\)return openFirstRechargeControls\(\)/);
 assert.match(src,/if\(route==='weeklyCheckin'\)return openWeeklyCheckinControls\(\)/);
 assert.equal((src.match(/!\['settings','ownerRewardsIndex'\]\.includes\(page\)/g)||[]).length,2);
});
test('one held device card, none of the transport or write paths attached',()=>{
 const lane=src.slice(src.indexOf(' ownerRelationships:async'),src.indexOf(' roleApplications:async'));
 assert.match(lane,/authority.is_founder!==true/);
 assert.match(lane,/activeSessionUser===actor/);
 assert.match(lane,/panelTarget.url===origin/);
 assert.match(lane,/owner-relationship-controls/);
 assert.match(lane,/owner-device-lookup/);
 assert.match(lane,/ownerDeviceLookup=mountOwnerDeviceLookup\(deviceRoot,\{getContext:/);
 assert.doesNotMatch(lane,/\bread:|createOwnerDeviceReadTransport|owner_lookup_official_device_ids_v1|resetDevice|\.rpc\(/);
 assert.match(src,/function showLogin\(\)\{closeOwnerDeviceLookup\(\)/);
 assert.match(src,/if\(!PAGES\[next\]\)return;closeOwnerDeviceLookup\(\)/);
});
