// A locale is exposed only after the complete six-document set is certified.
export const POLICY_DOCUMENTS = Object.freeze(['privacy','terms','community','child-safety','delete-account','complaints']);
const currentBundle = POLICY_DOCUMENTS.join(' ');
export const POLICY_LOCALE_MANIFEST = Object.freeze([
 Object.freeze({language:'en',nativeName:'English',direction:'ltr',folder:'',published:true,certified:currentBundle}),
 Object.freeze({language:'hi',nativeName:'हिन्दी',direction:'ltr',folder:'hi',published:true,certified:currentBundle}),
 Object.freeze({language:'ar',nativeName:'العربية',direction:'rtl',folder:'ar',published:true,certified:currentBundle})
]);
const key='funny-room.public-policy-document-language.v1';
const localeCode=/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;
const rtlKeys=new Set(['ar','fa','he','ps','sd','ug','ur','yi']);
export function certifiedPolicyLocales(manifest=POLICY_LOCALE_MANIFEST){
 if(!Array.isArray(manifest))return [];
 const output=[],seen=new Set();
 for(const row of manifest){
  const code=row?.language, rtl=typeof code==='string'&&rtlKeys.has(code.split('-')[0]);
  if(!row||row.published!==true||typeof code!=='string'||!localeCode.test(code)||seen.has(code)
   ||typeof row.nativeName!=='string'||!row.nativeName.trim()||row.nativeName.length>60
   ||row.direction!==(rtl?'rtl':'ltr')||row.folder!==(code==='en'?'':code)
   ||typeof row.certified!=='string')continue;
  const docs=row.certified.trim().split(/\s+/);
  if(docs.length!==POLICY_DOCUMENTS.length||new Set(docs).size!==POLICY_DOCUMENTS.length||!POLICY_DOCUMENTS.every(x=>docs.includes(x)))continue;
  seen.add(code);output.push({language:code,nativeName:row.nativeName,direction:row.direction,folder:row.folder});
 }
 return output;
}
export function policyDocumentHref(language,slug,manifest=POLICY_LOCALE_MANIFEST){
 if(!POLICY_DOCUMENTS.includes(slug))return null;
 const row=certifiedPolicyLocales(manifest).find(x=>x.language===language);
 return row?'./policies/'+(row.folder?row.folder+'/':'')+slug+'/':null;
}
export function mountPolicyDocumentChooser({doc,win,picker,label,manifest=POLICY_LOCALE_MANIFEST}){
 const rows=certifiedPolicyLocales(manifest);
 if(!picker||!label||!rows.some(o=>o.language==='en'))return null;
 const localeByCode=new Map(rows.map(o=>[o.language,o]));
 picker.replaceChildren(...rows.map(o=>{
  const option=doc.createElement('option');
  option.value=o.language;option.lang=o.language;option.dir=o.direction;option.textContent=o.nativeName;
  return option;
 }));
 const remember=()=>{try{return win.localStorage.getItem(key)}catch{return null}};
 const selected=remember();
 picker.value=localeByCode.has(selected)?selected:'en';
 function apply(){
  const current=localeByCode.get(picker.value)||localeByCode.get('en');
  picker.value=current.language;
  picker.dir=current.direction;
  for(const a of doc.querySelectorAll('a[data-policy-slug]')){
   const next=policyDocumentHref(current.language,a.dataset.policySlug,manifest);
   if(next){a.setAttribute('href',next);a.setAttribute('hreflang',current.language);}
  }
 }
 apply();
 picker.addEventListener('change',()=>{apply();try{win.localStorage.setItem(key,picker.value)}catch{/* selection still works */}});
 label.hidden=rows.length<2;
 return {codes:rows.map(o=>o.language)};
}
