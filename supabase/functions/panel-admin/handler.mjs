const official=['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co'];
const cors={'Content-Type':'application/json','Access-Control-Allow-Origin':'https://officialavora.github.io','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
export function createPanelAdminHandler({createClient,url,key,secret,pause=ms=>new Promise(r=>setTimeout(r,ms))}){
 return async req=>{
  const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:cors});
  if(req.headers.get('Origin')&&req.headers.get('Origin')!=='https://officialavora.github.io')return reply({message:'Origin not allowed'},403);
  if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
  if(req.method!=='POST')return reply({message:'POST required'},405);
  if(!official.includes(url)||!key||!secret)return reply({message:'Staff service unavailable'},503);
  let createdId=null,admin;
  try{
   const auth=req.headers.get('Authorization')||'';if(!auth.startsWith('Bearer '))return reply({message:'Authentication required'},401);
   const user=createClient(url,key,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
   const who=await user.auth.getUser(auth.slice(7));if(who.error||!who.data?.user)return reply({message:'Invalid session'},401);
   const text=await req.text();if(text.length>65536)return reply({message:'Request too large'},413);
   const body=JSON.parse(text);if(body.action!=='create_staff_v3')return reply({message:'Unsupported action'},400);
   const login=String(body.login_id||'').trim().toLowerCase(),password=String(body.password||''),role=String(body.role||''),scope=String(body.context_type||''),context=String(body.context_id||'').trim();
   const permissions=body.permissions,expiry=body.expires_at||null;
   if(!/^[a-z][a-z0-9._-]{2,31}$/.test(login)||password.length<10||password.length>128||!Array.isArray(permissions)||permissions.length>1000||new Set(permissions).size!==permissions.length||!permissions.every(p=>typeof p==='string'))return reply({message:'Invalid login, password or permission selection'},400);
   if(expiry&&(!Number.isFinite(Date.parse(expiry))||Date.parse(expiry)<=Date.now()))return reply({message:'Future expiry required'},400);
   const options=await user.rpc('panel_staff_creation_options_v1',{p_context_type:scope,p_context_id:context});
   if(options.error||options.data?.actor_id!==who.data.user.id||options.data?.permission_mode!=='explicit'||!options.data.roles?.some(r=>r.key===role)||!permissions.every(p=>options.data.permissions?.some(row=>row.permission_key===p)))return reply({message:'Selected scope, role or powers cannot be delegated'},403);
   admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
   const made=await admin.auth.admin.createUser({email:login+'@staff.funnyroom.invalid',password,email_confirm:true,user_metadata:{display_name:login},app_metadata:{panel_login_id:login,created_by:who.data.user.id}});
   if(made.error||!made.data?.user)return reply({message:'Login could not be created. Check whether it already exists.'},409);
   createdId=made.data.user.id;let profile;
   for(let i=0;i<5;i++){const r=await admin.from('profiles').select('id,public_id').eq('id',createdId).maybeSingle();if(r.error)throw Error();profile=r.data;if(profile)break;await pause(250);}
   if(!profile)throw Error();
   const ctx=options.data.context_id;
   if(scope==='country'){const r=await admin.from('profiles').update({country_code:ctx}).eq('id',createdId);if(r.error)throw Error();}
   const resolved=['user','seller','merchant'].includes(scope)&&ctx==='NEW_ID'?String(profile.public_id):ctx;
   const result=await user.rpc('panel_create_explicit_staff_authority',{p_user:createdId,p_role:role,p_permissions:permissions,p_context_type:scope,p_context_id:resolved,p_expires_at:expiry});
   if(result.error||result.data?.permission_mode!=='explicit'||result.data.public_id!==profile.public_id)throw Error();
   return reply({ok:true,login_id:login,public_id:profile.public_id,role,permissions,permission_mode:'explicit',context_type:scope,context_id:resolved,expires_at:expiry});
  }catch{
   if(createdId&&admin){try{const removed=await admin.auth.admin.deleteUser(createdId);if(removed.error)throw Error();}catch{return reply({message:'Creation outcome needs Owner review. Check staff history before trying again.'},500);}}
   return reply({message:'Staff creation was not completed. Check the login and authority tree before trying again.'},400);
  }
 };
}
