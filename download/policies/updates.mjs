export function createPolicyUpdateCard(doc,row){
 if(typeof row?.title!=='string'||typeof row?.body!=='string'||!row.title.trim()||!row.body.trim())return null;
 const article=doc.createElement('article'),h=doc.createElement('h3'),p=doc.createElement('p');
 h.textContent=row.title;p.textContent=row.body;article.append(h,p);return article;
}

export function renderPolicyUpdates(doc,rows){
 const section=doc.getElementById('policy-updates'),list=doc.getElementById('policy-update-list');
 if(!section||!list||!Array.isArray(rows))return;
 const cards=rows.slice(0,30).map(row=>createPolicyUpdateCard(doc,row)).filter(Boolean);
 list.replaceChildren(...cards);section.hidden=!cards.length;
}

const productionBackend='https://zspcgyhchaqpiyujyxqp.supabase.co';
const approved=new Set([productionBackend,'https://supaxsiylqysvzutwjrw.supabase.co']);
export function policyUpdateRequest(origin,key){
 if(!approved.has(origin)||typeof key!=='string'||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return null;
 return {url:origin+'/rest/v1/rpc/load_public_policy_updates_v1',init:{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:'{}',credentials:'omit',redirect:'error'}};
}
export function publicPagePolicyUpdateRequest(page,config){
 if(page?.origin!=='https://officialavora.github.io'
   ||!['/funny-room-owner-panel/download/policies/','/funny-room-owner-panel/download/policies/index.html'].includes(page.pathname)
   ||config?.content!==productionBackend)return null;
 return policyUpdateRequest(config.content,config.dataset?.publishableKey);
}

export async function loadAndRenderPolicyUpdates(doc,request,fetcher=fetch){
 if(!request)return false;
 try{
  const response=await fetcher(request.url,{...request.init,signal:AbortSignal.timeout(5000)});
  if(!response.ok)return false;
  const rows=await response.json();
  if(!Array.isArray(rows))return false;
  renderPolicyUpdates(doc,rows);
  return true;
 }catch{return false;}
}

// Public auto-fetch admits only the official Policy Center + Production pairing.
// Stage RPC/renderer validation runs explicitly and never auto-fetches on previews.
if(typeof document!=='undefined'){
 const config=document.querySelector('meta[name="funny-room-policy-updates"]');
 void loadAndRenderPolicyUpdates(document,publicPagePolicyUpdateRequest(location,config));
}
