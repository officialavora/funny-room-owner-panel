const PROJECT='supaxsiylqysvzutwjrw';
const URL=`https://${PROJECT}.supabase.co`;
const ORIGIN='https://officialavora.github.io';
const LIMIT=256;
export function createStageGuestReadinessHandler({env,verifyFounder}){
 return async function handler(req){
  const origin=req.headers.get('origin');
  const headers={'content-type':'application/json','cache-control':'no-store, private','x-content-type-options':'nosniff','vary':'Origin'};
  if(origin===ORIGIN){headers['access-control-allow-origin']=ORIGIN;headers['access-control-allow-headers']='authorization, apikey, content-type, x-client-info';headers['access-control-allow-methods']='POST, OPTIONS';}
  const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
  if(origin!==ORIGIN)return json({error:'Owner panel origin required'},403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return json({error:'POST required'},405);
  if(env('SUPABASE_URL')!==URL)return json({error:'Isolated Staging project binding required'},503);
  const authorization=req.headers.get('authorization')||'';
  if(authorization.length>8192||!/^Bearer [^\s]+$/i.test(authorization))return json({error:'Founder session required'},401);
  if(!/^application\/json(?:\s*;.*)?$/i.test(req.headers.get('content-type')||''))return json({error:'JSON required'},415);
  const declared=req.headers.get('content-length');
  if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>LIMIT))return json({error:'Bounded request required'},413);
  let body;
  try{
   const reader=req.body?.getReader();if(!reader)return json({error:'Readiness action required'},400);
   let size=0;const chunks=[];
   const deadline=Date.now()+2000;
   while(true){let timer;const read=await Promise.race([reader.read(),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),Math.max(1,deadline-Date.now()))})]).finally(()=>clearTimeout(timer));if(read===null){void reader.cancel();return json({error:'Request body timed out'},408)}const{value,done}=read;if(done)break;size+=value.byteLength;if(size>LIMIT){await reader.cancel();return json({error:'Bounded request required'},413)}chunks.push(value)}
   const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}
   body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  }catch{return json({error:'Valid readiness action required'},400)}
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==1||body.action!=='readiness')return json({error:'Readiness action required'},400);
  try{if(await verifyFounder({authorization,url:URL,anonKey:env('SUPABASE_ANON_KEY')||''})!==true)return json({error:'Founder session required'},403)}catch{return json({error:'Founder session verification unavailable'},503)}
  // Secret values are used only inside this process for configured predicates.
  // Never return values, length, hash, prefix, headers, session IDs or raw errors.
  const app=env('ISOLATED_AGORA_APP_ID')?.trim()||'';
  const certificate=env('ISOLATED_AGORA_APP_CERTIFICATE')?.trim()||'';
  const cohost=env('ISOLATED_AGORA_COHOST_AUTH_ENABLED')?.trim().toLowerCase()==='true';
  return json({schemaVersion:1,environment:'staging',project:PROJECT,
   independentAppConfigured:/^[a-f0-9]{32}$/i.test(app),independentCertificateConfigured:/^[a-f0-9]{32}$/i.test(certificate),cohostAuthConfigured:cohost,
   guestMicActivated:false,providerAdmissionVerified:false,connectedObserverVerified:false,
   evidence:'Configured environment predicates only; this does not establish provider connectivity or authorize publication.'});
 };
}
