import assert from 'node:assert/strict';
import * as candidate from '../../owner-relationships.mjs';
import {webcrypto} from 'node:crypto';
if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto});
class E{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.isConnected=true;this.value='';}
 append(...args){this.children.push(...args);if(this.tag==='select'&&!this.value)this.value=this.children[0]?.value??'';}
 prepend(...args){this.children.unshift(...args);}
 replaceChildren(...args){this.children=args;}
 addEventListener(k,v){this['on'+k]=v;}
}
globalThis.document={createElement:t=>new E(t)};
function find(root,p){if(p(root))return root;for(const c of root.children){const n=find(c,p);if(n)return n;}}
const by=(root,t)=>find(root,n=>n.textContent===t);
async function scenario(mod,edit){
 const root=new E('root'), calls=[],mk=id=>({public_id:id,name:'Fixture',status:'active',agency:{memberships:[{organization_id:'AG',owner_public_id:201,role:'host',name:'Agency'}],owned:[]},family:{memberships:[],owned:[]},staff:{assignments:[]},bd_links:[],history:[]});
 const client={auth:{getUser:async()=>({data:{user:{id:'mock-founder'}}})},rpc:async(n,args)=>{calls.push([n,args]);return{data:n.endsWith('lookup_v1')?mk(args.p_public_id):{request_id:args.p_request,operation:'membership',kind:'agency',public_id:args.p_public_id,after:{memberships:[]}}};}};
 await mod.showOwnerRelationships({root,client,isCurrent:()=>true});
 const input=find(root,n=>n.placeholder==='Permanent user ID');input.value='120001';await by(root,'Load ID').onclick();
 const remove=find(root,n=>n.ariaLabel==='Remove current relation');remove.checked=true;remove.onchange();
 find(root,n=>n.tag==='textarea').value='synthetic reason';
 if(edit==='before'){input.value='120002';input.oninput?.();}
 await by(root,'Preview change')?.onclick();
 const confirm=by(root,'Confirm audited change');
 if(edit==='after'){input.value='120002';input.oninput?.();}
 await confirm?.onclick();
 return calls.filter(([n])=>n.endsWith('membership_v1')).map(([,a])=>a.p_public_id);
}
for(const when of ['before','after','none']){
 const b=await scenario(candidate,when);
 console.log(when,b);
 assert.deepEqual(b,when==='none'?[120001]:[]);
}
for(const [iso,expected] of [['2026-12-31T20:59:59Z','2027-01'],['2026-12-31T21:00:00Z','2027-02'],['2027-01-01T00:00:00Z','2027-02'],['2027-01-31T21:00:00Z','2027-03']]){
 const d=new Date(iso);d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+1);
 const base=d.toISOString().slice(0,7), actual=candidate.nextRiyadhMonth(new Date(iso));
 console.log(iso,base,actual);
 assert.equal(actual,expected);
}

async function delayed(mod){
 const root=new E('root'); let resolve, start; const begun=new Promise(r=>start=r);
 const client={auth:{getUser:async()=>({data:{user:{id:'mock-founder'}}})},rpc:async()=>{start();return new Promise(r=>resolve=r);}};
 await mod.showOwnerRelationships({root,client,isCurrent:()=>true});
 const input=find(root,n=>n.placeholder==='Permanent user ID');input.value='120001';
 const pending=by(root,'Load ID').onclick();await begun;input.value='120002';input.oninput?.();
 resolve({data:{public_id:120001,name:'Fixture',status:'active',agency:{memberships:[],owned:[]},family:{memberships:[],owned:[]},staff:{assignments:[]},bd_links:[],history:[]}});
 await pending;return Boolean(by(root,'Fixture · ID 120001 · active'));
}
assert.equal(await delayed(candidate),false);
console.log('out-of-order lookup: baseline renders old ID, candidate ignores it');