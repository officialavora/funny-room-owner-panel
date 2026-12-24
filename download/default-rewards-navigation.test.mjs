import test from 'node:test';import assert from 'node:assert/strict';import {enhancePolicyToggle,policyRouteVisible,selectedPolicySection} from './policy-hub.mjs';import {publicPolicyEntryHash,keys} from './public-site-visibility.mjs';
const sections=['#policy-rewards','#policy-host','#policy-all'];
const manifest={site_enabled:true,sections:Object.fromEntries(keys.map(k=>[k,true]))};
function harness(initial,search=''){
 const events=new Map(),calls=[];let route=initial;
 const loc={search,get hash(){return route},set hash(v){route=v;events.get('hashchange')?.()}};
 const button=(href)=>{const actions=new Map(),attrs={};return {attrs,hidden:true,setAttribute(k,v){attrs[k]=v},addEventListener(k,v){actions.set(k,v)},focus(){calls.push('focus')},click(){const e={button:0,defaultPrevented:false,preventDefault(){this.defaultPrevented=true}};actions.get('click')?.(e);if(href&&!e.defaultPrevented)loc.hash=href}}};
 const banner=button(publicPolicyEntryHash(manifest)),close=button(),invite=button('#invite'),inviteClose=button();const doc={getElementById:id=>id==='policy-close'?close:inviteClose,querySelectorAll:s=>s==='[data-policy-toggle]'?[banner]:[invite],addEventListener(){}};const win={location:loc,addEventListener:(k,v)=>events.set(k,v),requestAnimationFrame:fn=>fn()};
 enhancePolicyToggle({doc,win,sections,onRoute(){}});return{loc,banner,close,invite,inviteClose,calls};
}
test('default Room opens directory and Rewards while close/reopen stays reversible',()=>{const h=harness('#policy-room-rewards');assert.equal(h.banner.attrs['aria-expanded'],'true');assert.equal(policyRouteVisible(h.loc.hash,sections),true);assert.equal(selectedPolicySection(h.loc.hash,sections),'#policy-rewards');h.close.click();assert.equal(h.loc.hash,'#download');assert.equal(h.banner.attrs['aria-expanded'],'false');h.banner.click();assert.equal(h.loc.hash,'#policy-room-rewards');assert.equal(h.banner.attrs['aria-expanded'],'true');});
test('deep link and previous invite remain exact; reopening selects Room only',()=>{const h=harness('#invite','?ref=ABCDEF1234');h.banner.click();assert.equal(h.loc.hash,'#policy-room-rewards');h.loc.hash='#policy-reward-cp';assert.equal(selectedPolicySection(h.loc.hash,sections),'#policy-rewards');h.close.click();assert.equal(h.loc.hash,'#invite');assert.equal(h.loc.search,'?ref=ABCDEF1234');});
