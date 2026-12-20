import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app=fs.readFileSync('app.js','utf8'), usd=fs.readFileSync('usd-finance.js','utf8'), merchant=fs.readFileSync('merchant-resolution.mjs','utf8');
test('one Founder salary center and one withdrawal center; separate lane environment selection',()=>{
 assert.match(app,/\['salaryPolicy','◫','Salary center'\]/);assert.match(app,/\['withdrawal','＄','Withdrawal center'\]/);
 assert.match(app,/sections:'salary'/);assert.match(app,/sections:'withdrawal'/);
 assert.match(app,/current=\(\)=>token===navigationRevision&&session===bootRevision&&activeSessionUser===actor&&authority.is_founder===true/);
 assert.match(app,/environment.*staging/);assert.match(app,/const live=\{stage:false/);
 assert.match(usd,/sections==='salary'\?\['advance','recharge'\]:sections==='withdrawal'\?\['company','merchant'\]/);
});
test('withdrawal policies, exact-version founder refund, explicit reason, refresh and safe future expiry',()=>{
 for(const name of ['owner_load_pending_merchant_resolution_v1','owner_resolve_pending_merchant_v1','owner_update_merchant_expiry_policy_v1','owner_update_withdrawal_policy_v2'])assert(merchant.includes(name));
 assert(merchant.includes('p_expected_updated_at:r.updated_at'));assert(merchant.includes('p_expected_revision:p.revision'));assert(merchant.includes('res.refunded_units!==r.amount_units'));assert(merchant.includes('Historical requests excluded'));assert(merchant.includes('Coin and Seller require manual review'));
});
