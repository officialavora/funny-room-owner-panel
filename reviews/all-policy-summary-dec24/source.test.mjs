import test from 'node:test';import assert from 'node:assert/strict';import {mountRewardSummary} from '../../download/combined-role-policy.mjs';
class N{constructor(tag='div',text=''){this.tagName=tag.toUpperCase();this.textContent=text;this.children=[];this.attrs={};this.selectors={};this.all={}}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}querySelector(k){return this.selectors[k]??null}querySelectorAll(k){return this.all[k]??[]}setAttribute(k,v){this.attrs[k]=v}getAttribute(k){return this.attrs[k]??null}}
const make=(id,title,head='',lines=[],rows=[],note='',fallback='')=>{
 const anchor=new N('a',title);anchor.hash='#'+id;
 const section=new N('section');section.id=id;
 const plan=new N('div');plan.all['p.policy-copy']=lines.map(x=>new N('p',x));plan.all['tbody tr']=rows.map(row=>{const r=new N('tr');r.all['th,td']=row.map(x=>new N('td',x));return r});plan.all['small.policy-copy']=note?[new N('small',note)]:[];
 section.selectors['[id^="approved-plan-"]']=plan;if(head)section.selectors['[id^="approved-plan-"] > h5']=new N('h5',head);if(fallback)section.selectors['p.policy-copy:not([role])']=new N('p',fallback);return {anchor,section,plan};
};
const all=(items)=>{const root=new N(),title=new N();const documentElement={lang:'en'};const nodes={'combined-reward-title':title,'combined-reward-links':root,...Object.fromEntries(items.map(x=>[x.section.id,x.section]))};const doc={documentElement,getElementById:k=>nodes[k],querySelectorAll:k=>k==='.policy-reward-types a'?items.map(x=>x.anchor):[],createElement:t=>new N(t)};mountRewardSummary(doc,{});return root.children;};
const span=link=>link.children[0].textContent;
test('exact held Invite and Game summary data only, no duplicate generic label',()=>{
 const invite=make('policy-reward-invite','Invite','Upcoming reward',['Daily · 30 days · Banner = Task Center'],[['0.2%']],'Proposed reward');
 const game=make('policy-reward-game','Game','Weekly',[],[['1,000,000,000','10,000,000 (1%)']],'Upcoming reward');
 const [a,b]=all([invite,game]);assert.match(span(a),/0\.2%/);assert.match(span(a),/30 days/);assert.doesNotMatch(span(a),/Upcoming reward/);assert.equal(span(a).match(/Proposed reward/g).length,1);assert.doesNotMatch(span(a),/1,000,000|100M/);assert.match(span(b),/1%/);assert.match(span(b),/Upcoming reward/);
});
test('legacy flat Invite row without current verified rendered heading is suppressed',()=>{
 const invite=make('policy-reward-invite','Invite','',[],[['1,000,000']],'','No separate Invite Coin reward is currently published.');
 assert.equal(span(all([invite])[0]),'No separate Invite Coin reward is currently published.');
});
test('Monthly compact range summary carries full accessible numeric label and clears on expiry',()=>{
 const monthly=make('policy-reward-ranking','Monthly Recharge');const amount=new N('p','1M–100M Coins');amount.setAttribute('aria-label','1,000,000–100,000,000 Coins');monthly.section.selectors['#monthly-recharge-public-range']=amount;monthly.section.all['#monthly-recharge-public-range']=[amount];let [a]=all([monthly]);assert.equal(span(a),'1M–100M Coins');assert.equal(a.attrs['aria-label'],'Monthly Recharge · 1,000,000–100,000,000 Coins');assert.equal(a.children[0].attrs.title,'1,000,000–100,000,000 Coins');delete amount.attrs['aria-label'];amount.textContent='Current reward amounts could not be verified.';[a]=all([monthly]);assert.equal(a.attrs['aria-label'],undefined);assert.equal(span(a),amount.textContent);
});
test('Agency and PK summary preserves actual current/held and proposed headings without extra table rows',()=>{const agency=make('policy-reward-agency','Agency','Weekly · Rank 1–3: Current · Rank 4–10: Upcoming reward',[],[['1','≥250M','10M']]);const pk=make('policy-reward-pk','PK','Weekly · Top 10 · Proposed reward',[],[['10','100K']]);const [a,b]=all([agency,pk]);assert.match(span(a),/1–3: Current.*4–10: Upcoming/);assert.match(span(b),/Weekly · Top 10 · Proposed reward/);});
