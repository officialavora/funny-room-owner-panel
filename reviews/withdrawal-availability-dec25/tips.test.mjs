import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {LANDING_COPY} from '../../download/landing-locale.mjs';
const row=LANDING_COPY['role.tipsWithdrawalTerms'];
assert.equal(Object.keys(row).length,48);
const numbers=s=>s.replace(/%\s*5/g,'5%').replace(/5\s+%/g,'5%').match(/\$10(?!0)|\$100|5%/g)?.sort().join(',');
for(const s of Object.values(row)){assert.equal(numbers(s),'$10,$100,5%');assert.ok(s.length>50);}
assert.equal(row.en,"Merchant USD → Coins: currently unavailable; minimum $10 and no fee when enabled. Official (Company) USD withdrawal: currently unavailable; minimum $100 and a 5% fee when enabled. Request times are set by the Owner.");
const html=await readFile(new URL('../../download/index.html',import.meta.url),'utf8');
const hub=await readFile(new URL('../../download/policy-hub.mjs',import.meta.url),'utf8');
assert.ok(html.includes(row.en));assert.ok(!html.includes('one request per calendar month'));
assert.ok(html.includes('policy-hub.mjs?v=20261225-withdrawal-availability-v1'));
assert.ok(hub.includes('landing-locale.mjs?v=20261225-withdrawal-availability-v1'));
console.log('PASS 48 localized Tips terms; exact approved amounts; no unsupported current monthly cap; cache tags linked.');
