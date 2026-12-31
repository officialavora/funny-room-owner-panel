// Run against the actual Jekyll output, not the Git checkout.
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {resolve, relative, dirname, isAbsolute} from 'node:path';
const site=resolve(process.argv[2] || '_site'), source=resolve(process.argv[3] || '.');
assert.notEqual(site,source,'Use a separately generated Pages artifact');
const required=['app.js','index.html','backend-inventory.mjs','backend-contracts.json','panel-read.js','operational-readiness.mjs'];
for(const name of required){
  const file=resolve(site,name);
  assert.ok(existsSync(file) && statSync(file).isFile(), 'Missing deployed runtime: '+name);
  assert.deepEqual(readFileSync(file),readFileSync(resolve(source,name)),'Published bytes not identical: '+name);
}
const inventory=JSON.parse(readFileSync(resolve(site,'backend-contracts.json'),'utf8'));
assert.ok(Array.isArray(inventory.calls)&&inventory.calls.length>0&&inventory.calls.length<=2000,'Invalid contract inventory');
assert.equal(new Set(inventory.calls.map(x=>x.name)).size,inventory.calls.length,'Duplicate inventory contracts');
assert.ok(inventory.calls.every(x=>/^[a-z][a-z0-9_]{1,100}$/.test(x.name)&&Array.isArray(x.files)),'Invalid inventory contract');
const checked=new Set(),queue=readdirSync(site,{withFileTypes:true}).filter(x=>x.isFile()&&/\.(?:m?js)$/.test(x.name)).map(x=>x.name);
// Scan literal relative runtime imports/fetches in every published root panel module.
const referencePattern=/["'](\.\/[\w.\/-]+\.(?:m?js|json))(?:\?[^"']*)?["']/g;
for(const name of queue){
  if(checked.has(name))continue; checked.add(name);
  const text=readFileSync(resolve(site,name),'utf8');
  for(const match of text.matchAll(referencePattern)){
    const dep=resolve(site,dirname(name),match[1]);
    const rel=relative(site,dep);
    assert.ok(!rel.startsWith('..')&&!isAbsolute(rel),'Invalid runtime path: '+match[1]);
    // All literal module/JSON references used by the tested entrypoints must exist.
    assert.ok(existsSync(dep)&&statSync(dep).isFile(), 'Missing deployed dependency: '+name+' -> '+match[1]);
  }
}
for(const name of ['backend','supabase','tests','reviews','scripts','migration-reference','docs','WORK_HANDOFF.md','AGENTS.md','owner-private-recharge-held.mjs']){
  assert.ok(!existsSync(resolve(site,name)),'Private source accidentally published: '+name);
}
function checkPrivate(dir){
  for(const found of readdirSync(dir,{withFileTypes:true})){
    const p=resolve(dir,found.name);
    if(found.isDirectory())checkPrivate(p);
    else assert.ok(!/\.(?:sql|test\.(?:m?js|cjs)|source)$/i.test(found.name),'Private/test source accidentally published: '+relative(site,p));
  }
}
checkPrivate(site);
console.log('Pages runtime verified: exact inventory, '+inventory.calls.length+' contracts, '+checked.size+' root runtime modules, literal dependency check, private files excluded.');
