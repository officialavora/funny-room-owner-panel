import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const html=read('./index.html'), css=read('./styles.css');
const mark='/* Whole download landing only. Legal-document pages keep the existing theme. */';
const [base,theme]=css.split(mark);
const tone=name=>theme.match(new RegExp('--'+name+':(#[a-f0-9]{6})','i'))?.[1];
function ratio(a,b){
 const Y=hex=>hex.slice(1).match(/../g).map(x=>{const y=parseInt(x,16)/255;return y<=.04045?y/12.92:((y+.055)/1.055)**2.4;}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 const l=Y(a),r=Y(b);return (Math.max(l,r)+.05)/(Math.min(l,r)+.05);
}
test('whole landing becomes dark slate without changing legal documents or their shared theme',()=>{
 assert.match(html,/<body class="download-landing">/);
 assert.match(html,/<meta name="theme-color" content="#12161c">/);
 assert.match(base,/:root\{color-scheme:dark;--bg:#22102e/);
 assert.match(theme,/body\.download-landing\s*\{\s*color-scheme:dark;[\s\S]*?background-image:none/);
 for(const [,selectors] of theme.matchAll(/([^{}]+)\{/g))assert.match(selectors.trim(),/^body\.download-landing(?:\s|\[|$)/);
 for(const path of ['./policies/privacy/index.html','./policies/hi/privacy/index.html','./policies/ar/privacy/index.html']){
  assert.doesNotMatch(read(path),/<body[^>]*download-landing/);
 }
});
test('landing text, buttons, alerts, arrow and labels meet normal-size 4.5:1',()=>{
 const palettes={canvas:'bg',paper:'landing-paper',warm:'landing-warm',tint:'landing-tint',cta:'landing-cta',hover:'landing-navy-hover'};
 const surfaces=Object.fromEntries(Object.entries(palettes).map(([a,b])=>[a,tone(b)]));
 for(const [fg,bgs] of [['text',['canvas','paper','warm','tint']],['muted',['canvas','paper','warm','tint']],['gold',['canvas','paper','warm']],['landing-navy',['canvas','paper','warm','tint']],['landing-cta-text',['cta','hover']]]){
  for(const bg of bgs)assert.ok(ratio(tone(fg),surfaces[bg])>=4.5,fg+'/'+bg);
 }
 assert.ok(ratio(tone('landing-available'),tone('landing-available-bg'))>=4.5);
 assert.ok(ratio(tone('landing-control'),tone('landing-paper'))>=3);
 assert.match(theme,/outline:2px solid var\(--landing-navy\);\s*outline-offset:3px/);
});
test('larger readable controls preserve the banner and the two-column grid',()=>{
 assert.match(theme,/\.policy-copy\{font-size:16px;line-height:1\.65\}/);
 assert.match(theme,/\.policy-language-control select\{font-size:16px;min-height:44px\}/);
 assert.match(theme,/\.policy-reward-types a\)\{font-size:15px;line-height:1\.4;min-height:44px\}/);
 assert.match(base,/\.main-policy-banner\{[^}]*aspect-ratio:1536 \/ 750/);
 assert.match(base,/\.platform-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(base,/@media\(max-width:360px\)\{\.page-shell\{padding:0 18px\}/);
 assert.match(base,/@media\(max-width:720px\)\{\.page-shell\{padding:0 24px\}/);
 for(const [viewport,pad,width] of [[320,18,284],[390,24,342]])assert.equal(viewport-2*pad,width);
 assert.match(theme,/\.policy-reward-types a\{color:var\(--policy-navy\);background-color:var\(--policy-white\);border-color:var\(--policy-control-border\)\}/);
 assert.match(theme,/\.policy-reward-types a:is\(:hover,\[aria-current="location"\]\)\{color:var\(--policy-navy\);background-color:var\(--policy-navy-wash\)\}/);
 assert.match(html,/class="download-heading-caption"/);
 assert.match(html,/href="https:\/\/t\.me\/NRI9400" aria-label="Support on Telegram"/);
 assert.match(html,/<footer>[\s\S]*?href="mailto:officialavora7@gmail\.com"[^>]*>officialavora7@gmail\.com <span aria-hidden="true">↗<\/span>/);
});
