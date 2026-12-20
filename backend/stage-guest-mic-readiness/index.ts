import {createClient} from 'npm:@supabase/supabase-js@2.56.0';
import {createStageGuestReadinessHandler} from './readinessHandler.mjs';
const handler=createStageGuestReadinessHandler({env:(name:string)=>Deno.env.get(name),
 verifyFounder:async({authorization,url,anonKey}:{authorization:string;url:string;anonKey:string})=>{
  const client=createClient(url,anonKey,{global:{headers:{Authorization:authorization},
   fetch:(input:RequestInfo|URL,init?:RequestInit)=>fetch(input,{...init,signal:init?.signal?AbortSignal.any([init.signal,AbortSignal.timeout(5000)]):AbortSignal.timeout(5000)})},
   auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const{data:{user},error}=await client.auth.getUser();if(error||!user)return false;
  const prepared=await client.rpc('owner_load_voice_provider_prepare_v1',{p_environment:'staging'});
  return !prepared.error&&prepared.data!==null;
 }});
Deno.serve(handler);
