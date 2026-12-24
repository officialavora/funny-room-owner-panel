// REVIEW ONLY: fixed public artifact verifier. No RPC, service-role credential, database or broadcast.
// The inputs approval/challenge/previous MUST come from a private server-owned store after
// verified active Founder + issuer/session authorization. Never expose this as a client endpoint.
export const STATIC_POLICY_ORIGIN='https://funnyroom.aquazal.com';
export const STATIC_POLICY_PATH='/funny-room-owner-panel/download/';
const MANIFEST=STATIC_POLICY_ORIGIN+STATIC_POLICY_PATH+'policy-static-publication-v1.json';
const SECTION_KEYS=new Set(['policies','policy-app-rules','policy-host','policy-agency','policy-bd','policy-bdm','policy-coin-seller','policy-tips','policy-all','policy-admin','policy-super-admin','policy-rewards','policy-room-rewards','policy-reward-welcome','policy-reward-check-in','policy-reward-tasks','policy-reward-gifts','policy-reward-cashback','policy-reward-lucky-gift','policy-reward-svip','policy-reward-recharge','policy-reward-invite','policy-reward-birthday','policy-reward-ranking','policy-reward-agency','policy-reward-bd','policy-reward-pk','policy-reward-game','policy-reward-spin','policy-reward-rocket','policy-reward-family','policy-reward-cp','policy-reward-weekly-star','policy-reward-festival']);
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(v=>Object.hasOwn(x,v));
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),commit=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x);
const safePath=x=>typeof x==='string'&&x.length<=240&&/^[a-zA-Z0-9._/-]+\.(?:html|mjs|js|css|json|png|webp|mp4|svg|woff2)$/.test(x)&&!x.startsWith('/')&&!x.split('/').some(p=>!p||p==='.'||p==='..'||p.toLowerCase()==='owner'||p.toLowerCase()==='private'||p.startsWith('.'))&&!/(?:^|\/)reviews\//i.test(x);
const maxBytes=2*1024*1024,maxTotal=10*1024*1024;
const textMime=x=>/^application\/json(?:\s*;|$)/i.test(x||'');
const fileMime=(path,mime)=>{const ext=path.split('.').at(-1);return ({html:/^text\/html\b/i,mjs:/^(?:text|application)\/javascript\b/i,js:/^(?:text|application)\/javascript\b/i,css:/^text\/css\b/i,json:/^application\/json\b/i,png:/^image\/png\b/i,webp:/^image\/webp\b/i,mp4:/^video\/mp4\b/i,svg:/^image\/svg\+xml\b/i,woff2:/^font\/woff2\b/i}[ext]||/^$/).test(mime||'');};
async function readFixed(url,fetcher,limit,mime,signal){
 const r=await fetcher(url,{method:'GET',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal,headers:{Accept:'*/*'}});
 if(!r?.ok||r.status!==200||r.redirected||r.url!==url||!mime(r.headers?.get('content-type'))||Number(r.headers?.get('content-length')||0)>limit)throw Error('STATIC_HTTP_PROOF_UNAVAILABLE');
 if(!r.body||typeof r.body.getReader!=='function')throw Error('STATIC_STREAM_REQUIRED');
 const reader=r.body.getReader(),chunks=[];let size=0;
 try{for(;;){const part=await reader.read();if(part.done)break;if(!(part.value instanceof Uint8Array))throw Error('STATIC_BYTES_INVALID');size+=part.value.length;if(size>limit)throw Error('STATIC_BYTES_INVALID');chunks.push(part.value);}}catch(e){try{await reader.cancel();}catch{}throw e;}finally{reader.releaseLock();}
 if(size<1)throw Error('STATIC_BYTES_INVALID');const bytes=new Uint8Array(size);let offset=0;for(const part of chunks){bytes.set(part,offset);offset+=part.length;}return bytes;
}
function validateArtifact(v,approval){
 if(!exact(v,['schema','environment','origin','source_commit','artifact_sha256','files','sections'])||v.schema!=='funnyroom.static-policy.artifact.v1'||v.environment!=='production'||v.origin!==STATIC_POLICY_ORIGIN||v.source_commit!==approval.source_commit||v.artifact_sha256!==approval.artifact_sha256||!commit(v.source_commit)||!sha(v.artifact_sha256)||!v.files||typeof v.files!=='object'||Array.isArray(v.files)||Object.keys(v.files).length<1||Object.keys(v.files).length>180||!v.sections||typeof v.sections!=='object'||Array.isArray(v.sections)||Object.keys(v.sections).length<1||Object.keys(v.sections).length>SECTION_KEYS.size)return null;
 if(!Object.hasOwn(v.files,'index.html')||!Object.entries(v.files).every(([p,f])=>safePath(p)&&exact(f,['sha256','bytes'])&&sha(f.sha256)&&Number.isSafeInteger(f.bytes)&&f.bytes>0&&f.bytes<=maxBytes))return null;
 for(const [k,s] of Object.entries(v.sections)){
  if(!SECTION_KEYS.has(k)||!exact(s,['visible','digest','files'])||typeof s.visible!=='boolean'||(s.visible?!sha(s.digest):s.digest!==null)||!Array.isArray(s.files)||s.files.length<1||s.files.length>50||new Set(s.files).size!==s.files.length||!s.files.includes('index.html')||!s.files.every(p=>Object.hasOwn(v.files,p)))return null;
 }
 return v;
}
export function classifyStaticDelta(previous,current){
 if(previous===null)return 'baseline_recorded_no_notice';
 if(previous.visible===false&&current.visible===true)return 'added';
 if(previous.visible===true&&current.visible===false)return 'removed';
 if(previous.visible===current.visible&&previous.digest===current.digest)return 'unchanged';
 if(previous.visible&&current.visible)return 'edited';
 return null;
}
// approval is a TRUSTED stored build approval, not accepted from the browser. The
// supplied hash function is the deployment's actual SHA-256 implementation.
export async function verifyStaticPolicyArtifact({challenge,approval,previous,visibility,fetcher,hash,decode,signal,now=Date.now()}){
 if(typeof fetcher!=='function'||typeof hash!=='function'||typeof decode!=='function'||!exact(challenge,['section','request_id','actor','session_id','approval_id','expected_revision','expires_at'])||!SECTION_KEYS.has(challenge.section)||!uuid(challenge.request_id)||!uuid(challenge.actor)||!uuid(challenge.session_id)||!uuid(challenge.approval_id)||!Number.isSafeInteger(challenge.expected_revision)||challenge.expected_revision<0||!Number.isSafeInteger(challenge.expires_at)||challenge.expires_at<=now||challenge.expires_at>now+120000)throw Error('STATIC_CHALLENGE_INVALID');
 if(!exact(approval,['id','source_commit','artifact_sha256','manifest_sha256'])||approval.id!==challenge.approval_id||!commit(approval.source_commit)||!sha(approval.artifact_sha256)||!sha(approval.manifest_sha256))throw Error('STATIC_BUILD_APPROVAL_REQUIRED');
 if(previous===null?challenge.expected_revision!==0:!exact(previous,['section','revision','visible','digest'])||previous.section!==challenge.section||previous.revision!==challenge.expected_revision||typeof previous.visible!=='boolean'||(previous.visible?!sha(previous.digest):previous.digest!==null))throw Error('STATIC_BASELINE_CHANGED');
 if(!exact(visibility,['section','visible','checked_at'])||visibility.section!==challenge.section||typeof visibility.visible!=='boolean'||!Number.isSafeInteger(visibility.checked_at)||visibility.checked_at>now+1000||now-visibility.checked_at>30000)throw Error('STATIC_VISIBILITY_UNAVAILABLE');
 const bytes=await readFixed(MANIFEST,fetcher,256*1024,textMime,signal);if(await hash(bytes)!==approval.manifest_sha256)throw Error('STATIC_MANIFEST_HASH_MISMATCH');
 let raw;try{raw=JSON.parse(decode(bytes));}catch{throw Error('STATIC_MANIFEST_INVALID');}
 const artifact=validateArtifact(raw,approval),section=artifact?.sections[challenge.section];if(!section||section.visible!==visibility.visible)throw Error('STATIC_SECTION_NOT_VERIFIED');
 let total=0;for(const p of section.files){const f=artifact.files[p];total+=f.bytes;if(total>maxTotal)throw Error('STATIC_ARTIFACT_TOO_LARGE');const url=STATIC_POLICY_ORIGIN+STATIC_POLICY_PATH+p;const b=await readFixed(url,fetcher,f.bytes,m=>fileMime(p,m),signal);if(b.length!==f.bytes||await hash(b)!==f.sha256)throw Error('STATIC_FILE_HASH_MISMATCH');}
 const current={visible:section.visible,digest:section.digest},operation=classifyStaticDelta(previous,current);
 if(!operation)throw Error('STATIC_DELTA_INVALID');
 return {schema:'funnyroom.static-policy.verification.v1',section:challenge.section,expected_revision:challenge.expected_revision,source_commit:artifact.source_commit,artifact_sha256:artifact.artifact_sha256,manifest_sha256:approval.manifest_sha256,visible:current.visible,digest:current.digest,operation,verified_at:now};
}
