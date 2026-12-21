import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const css=read('./styles.css'), html=read('./index.html');
const marker='/* Policy directory only: a quiet reading surface within the existing landing page. */';
const landingMarker='/* Whole download landing only. Legal-document pages keep the existing theme. */';
const [base,readingAndLanding]=css.split(marker);
const [theme]=readingAndLanding.split(landingMarker);
const tone=name=>theme.match(new RegExp('--policy-'+name+':(#[a-f0-9]{6})','i'))?.[1];
function ratio(a,b){
 const luminance=hex=>hex.slice(1).match(/../g).map(x=>{const y=parseInt(x,16)/255;return y<=.04045?y/12.92:((y+.055)/1.055)**2.4;}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
test('normal-size policy text meets 4.5:1 on every assigned reading surface',()=>{
 const pairs=[['ink','paper'],['secondary','paper'],['ink','white'],['navy','paper'],['navy','white'],['navy','navy-wash']];
 for(const [fg,bg] of pairs)assert.ok(ratio(tone(fg),tone(bg))>=4.5,fg+'/'+bg);
 assert.ok(ratio(tone('ink'),'#283546')>=4.5,'neutral hover');
});
test('native keyboard focus is visible against the policy surface and control states',()=>{
 assert.match(theme,/#policies :is\(a,button,select,\.policy-topic\):focus-visible\s*\{\s*outline:2px solid var\(--policy-ink\);\s*outline-offset:2px/);
 for(const bg of ['paper','white','navy-wash'])assert.ok(ratio(tone('ink'),tone(bg))>=3);
 assert.ok(ratio(tone('control-border'),tone('paper'))>=3);
});
test('responsive source constrains inner width at 320 and 390; long tabs scroll only inside the sticky nav',()=>{
 assert.match(theme,/padding:clamp\(14px,4vw,36px\);[\s\S]*?min-inline-size:0;[\s\S]*?overflow-wrap:anywhere/);
 assert.match(theme,/#policies \.policy-language-control\{[^}]*flex-wrap:wrap;min-inline-size:0/);
 assert.match(theme,/#policies \.policy-links a\{[\s\S]*?max-inline-size:100%;[\s\S]*?min-inline-size:0/);
 assert.match(theme,/#policies \.policy-role-nav\{\s*max-inline-size:100%/);
 assert.match(base,/\.policy-role-nav\{[^}]*position:sticky;[^}]*overflow-x:auto/);
 for(const [viewport,outerPad,expected] of [[320,18,254],[390,24,308.8]]){
  const inner=viewport-2*outerPad-2-2*Math.max(14,viewport*.04);
  assert.ok(Math.abs(inner-expected)<.001);
 }
});
test('reading surface selectors stay scoped; shared dark defaults and layout remain available',()=>{
 assert.ok(theme.trim().length>0);
 for(const [,selectors] of theme.matchAll(/([^{}]+)\{/g)){
  // Layer rules may use :has()/:target or comma groups, but every selector
  // must begin at the exact policy ID. Commas inside pseudo arguments
  // (for example :is(a,button)) are not group separators.
  let level=0, start=0;
  for(let i=0;i<selectors.length;i++){
   const ch=selectors[i];
   if(ch==='(')level++;
   else if(ch===')')level--;
   else if(ch===','&&level===0){
    assert.match(selectors.slice(start,i).trim(),/^#policies(?:\s|:(?:has|target)\b|$)/);
    start=i+1;
   }
  }
  assert.match(selectors.slice(start).trim(),/^#policies(?:\s|:(?:has|target)\b|$)/);
 }
 assert.match(base,/:root\{color-scheme:dark;--bg:#22102e/);
 assert.match(base,/\.platform-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(base,/#invite-details\{display:none\}/);
 assert.match(html,/<section class="policy-section" id="policies"/);
 assert.match(html,/<nav class="policy-role-nav"[^>]+id="policy-section-nav"/);
});
