import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const ref='0a0a1db2a23b0014fbd0b98dd17058fc510ee13f';
const paths=['privacy','terms','community','child-safety','delete-account','complaints'];
const capture=(s,pattern)=>[...s.matchAll(pattern)].map(x=>x[1]);
for(const lang of ['th','ja']) for(const slug of paths) test(lang+' '+slug+' preserves legal document structure and verified contact',()=>{
 const orig=execFileSync('git',['show',ref+':download/policies/'+slug+'/index.html'],{encoding:'utf8'});
 const local=readFileSync(new URL('./'+lang+'/'+slug+'/index.html',import.meta.url),'utf8');
 for(const p of [/href="([^"]+)"/g,/<section id="([^"]+)"/g,/<(\/?[a-zA-Z][\w-]*)\b/g,/(officialavora7@gmail\.com)/g,/(Funny Room — Delete account and data|Funny Room — Child Safety)/g])
   assert.deepEqual(capture(local,p),capture(orig,p));
 assert.match(local,new RegExp('<html lang="'+lang+'" dir="ltr"'));
 assert.ok(!local.includes('aria-current="page"'));
 const date=slug==='privacy'?26:3;
 assert.ok(local.includes(lang==='th'?'มีผล / อัปเดต: '+date+' ตุลาคม 2026':'発効日／更新日：2026年10月'+date+'日'));
 assert.doesNotMatch(local,/<small>Effective \/ updated:/);
 assert.match(local,lang==='th'?/[\u0E01-\u0E5B]/:/[\u3040-\u30FF\u4E00-\u9FFF]/);
});
