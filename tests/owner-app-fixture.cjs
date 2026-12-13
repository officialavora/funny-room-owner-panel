const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const parser=require('../scripts/checkpoint166/node_modules/@babel/parser');
function prepareOwnerApp(source){
 const ast=parser.parse(source,{sourceType:'module'});
 for(const n of ast.program.body.filter(n=>n.type==='ImportDeclaration').sort((a,b)=>b.start-a.start))
  source=source.slice(0,n.start)+source.slice(n.start,n.end).replace(/[^\n]/g,' ')+source.slice(n.end);
 // Use the actual local recovery router. Browser/client dependencies stay supplied
 // by each existing test; no app function or environment guard is removed.
 const recovery=fs.readFileSync(path.join(__dirname,'../staging-recovery-route.mjs'),'utf8');
 if(parser.parse(recovery,{sourceType:'module'}).program.body.some(n=>n.type==='ImportDeclaration'))throw Error('Recovery fixture imports require review');
 const result=recovery.replace(/^export /gm,'')+'\n'+source;
 new vm.Script(result);
 return result;
}
module.exports={prepareOwnerApp};

