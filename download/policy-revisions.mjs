const PROD='https://zspcgyhchaqpiyujyxqp.supabase.co';
const WEB='https://officialavora.github.io';
const PATHS=new Set(['/funny-room-owner-panel/download/','/funny-room-owner-panel/download/index.html']);
const ANON='load_public_policy_updates_v1';
export const canonicalPolicyReader=WEB+'/funny-room-owner-panel/download/#policies';
const fields=['body','publishedAt','title'];
const forbidden=/(?:https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:account|user|inviter|operator|referral|invite)\s*(?:id|code|token)\s*[:#=]\s*\S+)/i;
export function permittedPolicyText(title,body){
 return typeof title==='string'&&typeof body==='string'&&title.trim().length>0&&title.length<=120&&body.trim().length>0&&body.length<=5000&&!forbidden.test(title+' '+body);
}
export function parsePublicPolicyRows(raw){
 if(!Array.isArray(raw)||raw.length>30)return null;
 const rows=[];
 for(const r of raw){
  if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).sort().join()!==fields.join()||!permittedPolicyText(r.title,r.body)||typeof r.publishedAt!=='string'||!Number.isFinite(Date.parse(r.publishedAt)))return null;
  rows.push({title:r.title,body:r.body,publishedAt:r.publishedAt});
 }
 return rows;
}
export function publicPolicyRequest(url,config){
 if(url?.origin!==WEB||!PATHS.has(url.pathname)||config?.content!==PROD||!/^sb_publishable_[A-Za-z0-9_-]{12,}$/.test(config?.dataset?.publishableKey||''))return null;
 return {url:PROD+'/rest/v1/rpc/'+ANON,init:{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json',apikey:config.dataset.publishableKey},body:'{}'}};
}
export function createPolicyTextCard(doc,row){
 const card=doc.createElement('article'),title=doc.createElement('h4'),body=doc.createElement('p');
 title.textContent=row.title;body.textContent=row.body;card.append(title,body);return card;
}
export function mountPublishedPolicyFeed({doc,request,fetcher=fetch,win,intervalMs=60000}){
 const root=doc.getElementById('published-policy-revisions'),list=doc.getElementById('published-policy-list');
 if(!root||!list||!request)return ()=>{};
 let alive=true,pending=false;
 const render=rows=>{list.replaceChildren(...rows.map(r=>createPolicyTextCard(doc,r)));root.hidden=!rows.length;};
 async function refresh(){
  if(!alive||pending||doc.visibilityState==='hidden')return;
  pending=true; const ctl=new AbortController(),timer=win.setTimeout(()=>ctl.abort(),5000);
  try{
   const res=await fetcher(request.url,{...request.init,signal:ctl.signal});
   const rows=res.ok?parsePublicPolicyRows(await res.json()):null;
   if(alive)render(rows||[]);
  }catch{if(alive)render([]);}
  finally{win.clearTimeout(timer);pending=false;}
 }
 doc.addEventListener('visibilitychange',refresh);
 const tick=win.setInterval(refresh,intervalMs);
 void refresh();
 return ()=>{alive=false;doc.removeEventListener('visibilitychange',refresh);win.clearInterval(tick);};
}
if(typeof document!=='undefined'){
 const config=document.querySelector('meta[name="funny-room-public-policy-feed"]');
 mountPublishedPolicyFeed({doc:document,win:window,request:publicPolicyRequest(new URL(location.href),config)});
}
