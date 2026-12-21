import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inviteFromQuery, legacyInviteDestination, mountInvite } from './invite/invite.mjs';

import { inviteRouteVisible, policyDocumentHref, policyRouteVisible, selectedPolicySection } from './policy-hub.mjs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const html = read('./index.html');
const css = read('./styles.css');
const entry = 'https://officialavora.github.io/funny-room-owner-panel/download/#invite';
const canonical = 'https://officialavora.github.io/funny-room-owner-panel/download/';
const play = 'https://play.google.com/store/apps/details?id=com.funnyroomdev.funnyroom';
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);

test('exactly four cards in visual and document order, with a two-column mobile grid', () => {
  assert.deepEqual([...html.matchAll(/<article class="platform-card[^"]*"[^>]*aria-labelledby="([^"]+)"/g)].map(match => match[1]),
    ['android-title', 'ios-title', 'invite-card-title', 'policies-card-title']);
  assert.match(html, /id="invite-card-title">Your Invite</);
  assert.match(css, /\.platform-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.doesNotMatch(css, /\.platform-grid\{grid-template-columns:1fr|\.ios-card\{order:/);
});
test('official store and truthful iPhone availability are unchanged', () => {
  assert.ok(html.includes('id="android-download" href="' + play + '"'));
  assert.match(html, /iPhone version is not available yet/);
  assert.match(html, /<link rel="canonical" href="https:\/\/officialavora\.github\.io\/funny-room-owner-panel\/download\/">/);
  assert.doesNotMatch(html, /mailto:/);
});
test('same-page destinations resolve without changing the query or breaking direct invite entry', () => {
  assert.equal(new URL('#invite', entry).href, entry);
  assert.equal(new URL('#policies', entry).href, canonical + '#policies');
  assert.equal(new URL('#invite', canonical + '?ref=ABCDEF1234').href, canonical + '?ref=ABCDEF1234#invite');
  assert.equal(new Set(ids).size, ids.length);
  for (const [,target] of html.matchAll(/ href="#([^"]+)"/g)) assert.ok(ids.includes(target), target);
  assert.match(html, /<a id="open-app" hidden>/);
});
test('six documents remain reachable in all three published languages and role status is informational', () => {
  for (const slug of ['privacy','terms','community','child-safety','delete-account','complaints']) {
    assert.ok(html.includes('href="./policies/' + slug + '/"'));
    const doc = read('./policies/' + slug + '/index.html');
    for (const [lang,part] of [['en',''],['hi','hi/'],['ar','ar/']]) {
      assert.ok(doc.includes('lang="'+lang+'" href="'+canonical+'policies/'+part+slug+'/"'));
    }
  }
  assert.equal((html.match(/Separate public policy not available here/g)||[]).length, 12);
  assert.match(html, /id="policy-cd-title">CD</);
});
test('valid invite opens the production deep link; generic and duplicate references never generate a link', async () => {
  assert.equal(inviteFromQuery(''), '');
  assert.equal(inviteFromQuery('?ref=abcdef1234&ref=abcdef1234'), '');
  assert.equal(legacyInviteDestination('?ref=abcdef1234'), '../?ref=ABCDEF1234#invite');
  const nodes = Object.fromEntries(['invite-code','code-row','open-app','copy-status','code-note','copy-code'].map(id=>[id,{hidden:true,addEventListener(_type, fn){this.click=fn;}}]));
  const doc={documentElement:{dataset:{}},getElementById:id=>nodes[id]};
  const clipboard={async writeText(code){assert.equal(code,'ABCDEF1234');}};
  assert.equal(mountInvite(doc,new URL(entry),clipboard),false);
  assert.equal(nodes['open-app'].hidden,true);
  assert.equal(mountInvite(doc,new URL(canonical+'?ref=abcdef1234#invite'),clipboard),true);
  assert.equal(nodes['open-app'].href,'funnyroom://invite?ref=ABCDEF1234');
  assert.equal(nodes['invite-code'].textContent,'ABCDEF1234');
  await nodes['copy-code'].click();
  assert.equal(nodes['copy-status'].textContent,'Invite code copied.');
});

test('sticky policy anchors, honest role status, banner and default selection are explicit',()=>{
  const nav=html.match(/<nav class="policy-role-nav"[\s\S]*?<\/nav>/)?.[0];
  const keys=['app-rules','host','agency','room-rewards','bd','bdm','cd','admin','super-admin','coin-seller','cs-leader','cs','event-manager'].map(x=>'#policy-'+x);
  assert.deepEqual([...nav.matchAll(/href="(#[^"]+)"/g)].map(x=>x[1]),keys);
  assert.match(nav,/aria-current="location"/);
  assert.match(html, /id="policy-title">Funny Room Policies</);
  assert.match(css,/\.policy-role-nav\{[^\n]*position:sticky;[^\n]*overflow-x:auto/);
  assert.equal(selectedPolicySection('#policy-cd',keys),'#policy-cd');
  assert.equal(selectedPolicySection('#invite',keys),'#policy-app-rules');
  assert.equal(policyDocumentHref('hi','privacy'),'./policies/hi/privacy/');
  assert.equal(policyDocumentHref('ar','delete-account'),'./policies/ar/delete-account/');
  assert.equal(policyDocumentHref('en','privacy'),'./policies/privacy/');
  assert.equal(policyDocumentHref('en','../evil'),null);
});

test('main banner is a named policy link and support does not expose a raw address',()=>{
  assert.match(html, /<a class="policy-banner main-policy-banner" href="#policies" aria-label="Funny Room Policies">/);
  assert.match(html, /<strong>Funny Room Policies<\/strong>/);
  assert.match(css, /\.main-policy-banner\{[^\n]*aspect-ratio:1536 \/ 750/);
  assert.doesNotMatch(html, />officialavora7@gmail\.com\s*</);
  assert.doesNotMatch(html, /Email Funny Room Support/);
  assert.match(html, /href="\.\/policies\/complaints\/">Support &amp; Complaints/);
});

test('landing and Invite exclude the directory; canonical and exact deep role links reveal it',()=>{
 const sections=['#policy-host','#policy-coin-seller'];
 for(const x of ['','#invite','#download','#policy-missing'])assert.equal(policyRouteVisible(x,sections),false);
 for(const x of ['#policies',...sections])assert.equal(policyRouteVisible(x,sections),true);
 assert.match(css, /#policies\{display:none\}/);
 assert.match(css, /#policies:target,#policies\.is-policy-route\{display:block\}/);
 assert.match(css, /#policies:has\(\.policy-topic:target\)\{display:block\}/);
 const footer=html.match(/<footer>[\s\S]*?<\/footer>/)?.[0];
 assert.doesNotMatch(footer, /Support|mailto:/);
});

test('direct invite lands on the left card beside Policies; old chapter and Share are gone',()=>{
 assert.match(html, /<article class="platform-card action-card" id="invite" aria-labelledby="invite-card-title"/);
 assert.match(html, /<section class="invite-section" id="invite-details" aria-labelledby="invite-title"/);
 assert.match(css, /#invite-details\{display:none\}/);
 assert.match(css, /main:has\(#invite:target\) #invite-details\{display:block\}/);
 assert.doesNotMatch(html, /Share Funny Room|id="share-download"|OFFICIAL WEBSITE · AVORA DIGITAL|FUNNY ROOM · AVORA DIGITAL|FUNNY ROOM · INVITE FRIENDS/);
 assert.equal(inviteRouteVisible(new URL(entry)),true);
 assert.equal(inviteRouteVisible(new URL(canonical+'?ref=ABCDEF1234')),true);
 for(const x of ['','#policies','?ref=bad','?ref=ABCDEF1234#policies'])assert.equal(inviteRouteVisible(new URL(canonical+x)),false);
});
