const fs=require('node:fs'),path=require('node:path'),parser=require('./checkpoint166/node_modules/@babel/parser');
const app=process.argv[2],root=path.resolve(__dirname,'..');if(!app)throw Error('Pass the exact combined app source directory');
const calls=new Map(),tables=new Map(),edges=new Map(),dynamic=[],errors=[];let parsed=0;
const add=(map,name,file)=>{if(typeof name!=='string'||!name.includes('_')||!/^[a-z][a-z0-9_]{1,100}$/.test(name))return;const set=map.get(name)||new Set();set.add(file);map.set(name,set);};
const strings=n=>!n?[]:n.type==='StringLiteral'?[n.value]:n.type==='ConditionalExpression'?[...strings(n.consequent),...strings(n.alternate)]:[];
function walk(n,file){if(!n||typeof n!=='object')return;
 if(n.type==='CallExpression'||n.type==='OptionalCallExpression'){
  const c=n.callee,p=c?.property?.name||c?.property?.value,id=c?.name,arg=n.arguments?.[0];
  if(['salaryActorRequest','boundedRpc'].includes(id)){const wrapped=n.arguments[id==='salaryActorRequest'?2:1],names=strings(wrapped);for(const name of names)add(calls,name,file);if(!names.length)dynamic.push({file,line:n.loc?.start?.line,expression:wrapped?.type||'none',wrapper:id});}
  if((['panel/settlement-review-controls.mjs','panel/batch-reset-controls.mjs'].includes(file)&&(p==='run'||id==='mutate'))||p==='rpc'||['rpc','pageRead','write','dailyCoinRpc'].includes(id)||(['panel/signup-room-controls.js','panel/signup-coin-controls.js','panel/country-contact-controls.mjs','panel/room-event-controls.mjs','panel/normal-ribbon-controls.js','panel/room-discovery-controls.js','panel/svip-privacy-controls.js','panel/svip-daily-controls.js','panel/weekly-checkin-controls.js','panel/first-recharge-controls.js','panel/game-policy-controls.js'].includes(file)&&id==='run')){const names=strings(arg);for(const name of names)add(calls,name,file);if(!names.length)dynamic.push({file,line:n.loc?.start?.line,expression:arg?.type||'none'});}
  if(p==='from')for(const name of strings(arg)){const set=tables.get(name)||new Set();set.add(file);tables.set(name,set);}
  if(p==='invoke')for(const name of strings(arg)){const set=edges.get(name)||new Set();set.add(file);edges.set(name,set);}
 }
 if(n.type==='ObjectProperty'&&(n.key?.name==='rpc'||n.key?.value==='rpc')&&n.value?.type==='StringLiteral')add(calls,n.value.value,file);
 for(const [key,value]of Object.entries(n)){if(['loc','start','end','extra','comments','tokens'].includes(key))continue;if(Array.isArray(value))for(const x of value)walk(x,file);else if(value&&typeof value==='object')walk(value,file);}
}
function scan(base,prefix){for(const entry of fs.readdirSync(base,{withFileTypes:true})){if(['node_modules','.git','tests','scripts','reviews','migration-reference','download','media','assets'].includes(entry.name))continue;const file=path.join(base,entry.name),label=prefix+'/'+entry.name;if(entry.isDirectory())scan(file,label);else if(/\.(js|mjs|ts|tsx)$/.test(entry.name)&&!entry.name.includes('.test.')){try{const ast=parser.parse(fs.readFileSync(file,'utf8'),{sourceType:'unambiguous',plugins:['jsx',...(/\.tsx?$/.test(file)?['typescript']:[])]});walk(ast,label);parsed++;}catch(e){errors.push({file:label,message:e.message});}}}}
scan(path.resolve(app),'app');scan(root,'panel');if(errors.length)throw Error(JSON.stringify(errors));
const entries=m=>[...m].sort(([a],[b])=>a.localeCompare(b)).map(([name,files])=>({name,files:[...files].sort()}));
const result={app_source:'148b5abc96d44a6b9ffdec3100965143a53336e8',panel_base:'e69cd38459e0fa6b62dc87a6528a87d974cff6da',scope:'AST inventory of current combined app and panel source. Includes retained modules; source presence is not reachability or runtime acceptance. Dynamic RPC arguments need separate review.',parsed_files:parsed,calls:entries(calls),tables:entries(tables),edge_functions:entries(edges),dynamic_calls:dynamic};
fs.writeFileSync(path.join(root,'backend-contracts.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({parsed,contracts:result.calls.length,tables:result.tables.length,edge_functions:result.edge_functions.length,dynamic_calls:dynamic.length}));
