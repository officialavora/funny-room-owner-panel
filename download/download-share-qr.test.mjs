import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const image=readFileSync(new URL('./assets/funny-room-page-qr.png',import.meta.url));
test('local downloadable Funny Room QR sits beside the existing Policies control',()=>{
  assert.match(html,/<div class="policy-share-row">\s*<a class="policy-banner main-policy-banner" href="#policies"[\s\S]*?<a class="policy-qr-card" href="\.\/assets\/funny-room-page-qr\.png" download="Funny-Room-QR\.png" aria-label="Download Funny Room QR code">/);
  assert.equal(image.toString('hex',0,8),'89504e470d0a1a0a');
  assert.equal(image.readUInt32BE(16),450);
  assert.equal(image.readUInt32BE(20),450);
});
