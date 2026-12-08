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

const approved=new Set(['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co']);
export function policyUpdateRequest(origin,key){
 if(!approved.has(origin)||typeof key!=='string'||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return null;
 return {url:origin+'/rest/v1/rpc/load_public_policy_updates_v1',init:{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:'{}',credentials:'omit',redirect:'error'}};
}
// Only the official deployment auto-fetches. Local previews stay self-contained.
if(typeof document!=='undefined'&&location.origin==='https://officialavora.github.io'&&location.pathname.startsWith('/funny-room-owner-panel/download/policies/')){
 const config=document.querySelector('meta[name="funny-room-policy-updates"]');
 const request=policyUpdateRequest(config?.content,config?.dataset.publishableKey);
 if(request)fetch(request.url,{...request.init,signal:AbortSignal.timeout(5000)}).then(r=>r.ok?r.json():null).then(rows=>renderPolicyUpdates(document,rows)).catch(()=>{});
}
