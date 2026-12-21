import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inviteFromQuery, legacyInviteDestination, mountInvite } from './invite/invite.mjs';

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
  assert.deepEqual([...new Set(html.match(/[\w.+-]+@[\w.-]+\.\w+/g))], ['officialavora7@gmail.com']);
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
  const roles = html.match(/<ul class="role-policy-list"[\s\S]*?<\/ul>/)?.[0];
  assert.equal((roles.match(/Not published here/g)||[]).length, 9);
  assert.match(roles, /<li>CD <small>Not published here<\/small>/);
  assert.doesNotMatch(roles, /<a\s/);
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
