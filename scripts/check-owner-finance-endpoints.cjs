const fs=require('node:fs'),assert=require('node:assert/strict');
async function main(){
 const source=fs.readFileSync('app.js','utf8');
 const config=source.match(/createClient\('([^']+)','([^']+)'/);assert(config,'Expected existing client configuration');
 const [_,url,key]=config;assert.equal(url,'https://zspcgyhchaqpiyujyxqp.supabase.co');assert(key.startsWith('sb_publishable_'));
 for(const name of ['owner_finance_dashboard_exact_v1','owner_finance_report_exact_v1']){
  const response=await fetch(url+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({p_public_id:'9223372036854775807',...(name.includes('report')?{p_limit:1}:{})}),signal:AbortSignal.timeout(10000)});
  const data=await response.json();assert([401,403].includes(response.status),'Anonymous finance read must be denied');assert.equal(data.code,'42501','RPC must exist and deny anonymous execution');
 }
 console.log(JSON.stringify({contracts:2,anonymousDenied:true,realUserRead:false,mutation:false}));
}
main().catch(()=>{console.error('Finance endpoint availability/anonymous-denial check failed. No mutation requested.');process.exitCode=1});
