const languages=new Set(['en','hi','ar']);
const documents=new Set(['privacy','terms','community','child-safety','delete-account','complaints']);
export function policyDocumentHref(language,slug){
 if(!languages.has(language)||!documents.has(slug))return null;
 return './policies/'+(language==='en'?'':language+'/')+slug+'/';
}
export function selectedPolicySection(hash,sections){
 return sections.includes(hash)?hash:'#policy-app-rules';
}
export function mountPolicyHub(doc,win){
 const nav=doc.getElementById('policy-section-nav');
 const picker=doc.getElementById('policy-language');
 if(!nav||!picker)return;
 const links=[...nav.querySelectorAll('a[href^="#policy-"]')];
 const entries=links.map(a=>[a.getAttribute('href'),doc.getElementById(a.hash.slice(1))]).filter(([,s])=>s);
 const syncLanguage=()=>{
  for(const anchor of doc.querySelectorAll('a[data-policy-slug]')){
   const next=policyDocumentHref(picker.value,anchor.dataset.policySlug);
   if(next)anchor.setAttribute('href',next);
  }
 };
 syncLanguage();
 picker.addEventListener('change',syncLanguage);
 const label=doc.getElementById('policy-language-control');
 if(label)label.hidden=false;
 const setCurrent=hash=>{
  const selected=selectedPolicySection(hash,entries.map(([x])=>x));
  for(const a of links){
   if(a.hash!==selected){a.removeAttribute('aria-current');continue;}
   if(a.getAttribute('aria-current')==='location')continue;
   a.setAttribute('aria-current','location');
   const b=a.getBoundingClientRect(),n=nav.getBoundingClientRect();
   if(b.left<n.left||b.right>n.right)nav.scrollLeft+=b.left-n.left-8;
  }
 };
 for(const a of links)a.addEventListener('click',()=>setCurrent(a.hash));
 const syncHash=()=>setCurrent(win.location.hash);
 win.addEventListener('hashchange',syncHash);
 syncHash();
 let scheduled=false;
 win.addEventListener('scroll',()=>{
  if(scheduled)return;
  scheduled=true;
  win.requestAnimationFrame(()=>{
   scheduled=false;
   const offset=nav.offsetHeight+18;
   const active=entries.filter(([,section])=>section.getBoundingClientRect().top<=offset).at(-1);
   if(active)setCurrent(active[0]);
   else if(nav.getBoundingClientRect().top>0)setCurrent('#policy-app-rules');
  });
 },{passive:true});
}
if(typeof document!=='undefined')mountPolicyHub(document,window);
