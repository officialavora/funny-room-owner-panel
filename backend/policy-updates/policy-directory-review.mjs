// Review-only contract. No network, database, role mutation, or live mount.
export const MANDATORY_LEGAL_PATHS=Object.freeze(['privacy','terms','community','child-safety','delete-account','complaints']);
const fixedPolicySlugs=['app-rules','tips','rewards',...MANDATORY_LEGAL_PATHS];
const minOrder=0, maxOrder=9999, maxRows=100;
const fields=['body','order','publishedAt','slug','title'];
const unsafe=/(?:\b[A-Z][A-Z0-9+.-]*:\/\/|mailto:|www\.|[A-Z0-9_.+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|[<>]|\b(?:account|user|inviter|operator|referral|invite)\s*(?:id|code|token)\s*[:#=])/i;
const slugOk=value=>typeof value==='string'&&/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(value)&&value.length>=2&&value.length<=50;
const orderOk=value=>Number.isInteger(value)&&value>=minOrder&&value<=maxOrder;
const textOk=(value,max)=>typeof value==='string'&&value.trim()===value&&value.length>=1&&value.length<=max&&!unsafe.test(value)&&!/[\u0000-\u0008\u000B-\u001F\u007F]/.test(value);
const compare=(a,b)=>a.order-b.order||(a.slug>b.slug?1:a.slug<b.slug?-1:0);
function checkDraft(x,reserved){
 return Boolean(x&&slugOk(x.slug)&&!reserved.has(x.slug)&&orderOk(x.order)&&textOk(x.title,120)&&!/[\r\n]/.test(x.title)&&textOk(x.body,5000));
}
function readDate(value){
 return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?Z$/.test(value)&&Number.isFinite(Date.parse(value));
}
export function parsePublishedDirectory(payload,reservedSlugs=[]){
 const reserved=new Set(reservedSlugs),seen=new Set();
 if(!Array.isArray(payload)||payload.length>maxRows)return null;
 for(const x of payload){
  if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join()!==fields.join()||!checkDraft(x,reserved)||!readDate(x.publishedAt)||seen.has(x.slug))return null;
  seen.add(x.slug);
 }
 return payload.map(({slug,title,body,order,publishedAt})=>({slug,title,body,order,publishedAt})).sort(compare);
}
export function directoryNodes(doc,receipt,reservedSlugs=[]){
 const rows=parsePublishedDirectory(receipt,reservedSlugs);
 if(!rows)return null;
 return rows.map(({slug,title,body})=>{
  const key='policy-'+slug, anchor=doc.createElement('a'), section=doc.createElement('section'), heading=doc.createElement('h3'), copy=doc.createElement('p');
  anchor.href='#'+key;anchor.textContent=title;
  section.id=key;section.className='policy-topic';section.tabIndex=-1;section.setAttribute('aria-labelledby',key+'-title');
  heading.id=key+'-title';heading.className='policy-group-title';heading.textContent=title;
  copy.className='policy-copy';copy.textContent=body;
  section.append(heading,copy);
  return {anchor,section};
 });
}
// Disposable reference fixture; a caller-supplied trusted role callback is not production authorization.
export function createDirectoryFixture({environment,isFounder,now,reservedSlugs=[]}){
 const records=new Map(), history=[], previews=new WeakMap(), reserved=new Set([...fixedPolicySlugs,...reservedSlugs]);
 const snapshots=new Map();
 const authorize=actor=>{if(!actor||actor.environment!==environment||typeof actor.id!=='string'||typeof actor.sessionId!=='string'||!actor.sessionId||!isFounder(actor.id,actor.sessionId,environment))throw Error('Founder required');};
 const target=(slug,expected)=>{const row=records.get(slug);if(!row||row.revision!==expected)throw Error('Directory revision changed');return row;};
 const event=(actor,row,operation)=>history.push({slug:row.draft.slug,revision:row.revision,actor:actor.id,operation});
 return {
  save(actor,input,expected){authorize(actor);if(!checkDraft(input,reserved))throw Error('Invalid public-directory draft');
   const current=records.get(input.slug);if((current?.revision??0)!==expected)throw Error('Directory revision changed');
   if(!current&&records.size>=maxRows)throw Error('Directory limit reached');
   const row={draft:{slug:input.slug,title:input.title,body:input.body,order:input.order},revision:expected+1,public:current?.public??null};
   records.set(input.slug,row);event(actor,row,'draft');return row.revision;
  },
  preview(actor,slug,expected){authorize(actor);const row=target(slug,expected);const proof=Object.freeze({...row.draft});
   previews.set(proof,{id:actor.id,sessionId:actor.sessionId,environment:actor.environment,revision:row.revision});return proof;
  },
  publish(actor,proof,approved){authorize(actor);const preview=previews.get(proof);
   if(approved!==true||!preview||preview.id!==actor.id||preview.sessionId!==actor.sessionId||preview.environment!==actor.environment)throw Error('Exact Founder preview required');
   const row=target(proof.slug,preview.revision),publishedAt=now();
   if(!readDate(publishedAt))throw Error('Invalid server time');
   row.public=Object.freeze({...row.draft,publishedAt});row.revision++;
   snapshots.set(row.draft.slug+':'+row.revision,row.public);
   previews.delete(proof);event(actor,row,'publish');return row.revision;
  },
  hide(actor,slug,expected){authorize(actor);const row=target(slug,expected);if(!row.public)throw Error('No public policy');
   row.public=null;row.revision++;event(actor,row,'hide');return row.revision;
  },
  restoreDraft(actor,slug,publishedRevision,expected){
   authorize(actor);const row=target(slug,expected),previous=snapshots.get(slug+':'+publishedRevision);
   if(!previous)throw Error('Approved revision not found');
   const {title,body,order}=previous;row.draft={slug,title,body,order};row.revision++;event(actor,row,'restore-draft');return row.revision;
  },
  founderState(actor,slug){
   authorize(actor);const row=records.get(slug);
   return row?{publicEnabled:Boolean(row.public),revision:row.revision,draft:{...row.draft}}:null;
  },
  read(){return [...records.values()].flatMap(x=>x.public?[{...x.public}]:[]).sort(compare);},
  audit(actor){authorize(actor);return history.map(x=>({...x}));}
 };
}

// Public interface fixture. CORS is a browser boundary, not Founder authorization.
export function createPublicDirectoryEndpoint({read,allowedOrigins,reservedSlugs=[]}){
 const trusted=new Set(allowedOrigins);
 return ({method='GET',origin=null,hasCredentials=false}={})=>{
  const headers={'Cache-Control':'no-store','Vary':'Origin','Content-Type':'application/json; charset=utf-8'};
  if(origin!==null&&!trusted.has(origin))return {status:403,headers,body:null};
  if(origin!==null)headers['Access-Control-Allow-Origin']=origin;
  if(hasCredentials)return {status:403,headers,body:null};
  if(method==='OPTIONS'){
   headers['Access-Control-Allow-Methods']='GET, OPTIONS';
   return {status:204,headers,body:null};
  }
  if(method!=='GET')return {status:405,headers,body:null};
  let body=null;try{body=parsePublishedDirectory(read(),[...fixedPolicySlugs,...reservedSlugs]);}catch{/* fail closed */}
  return body===null?{status:503,headers,body:null}:{status:200,headers,body};
 };
}
// Requests can finish out of order; old data must not reappear after a newer OFF or failure.
export function createPublicDirectoryWatch({request,render,reservedSlugs=[]}){
 let generation=0;
 return {
  async refresh(){
   const watch=++generation;
   let next=null;
   try{
    const response=await request();
    if(response?.status===200)next=parsePublishedDirectory(response.body,[...fixedPolicySlugs,...reservedSlugs]);
   }catch{/* remove unverifiable dynamic data */}
   if(watch!==generation)return false;
   render(next??[]);
   return next!==null;
  },
  reset(){generation++;render([]);}
 };
}
