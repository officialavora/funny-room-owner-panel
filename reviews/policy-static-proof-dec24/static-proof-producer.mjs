// HELD producer, no network or framework credentials. Execute only in a trusted build worker,
// on the exact verified public-only artifact checkout. Do not expose to a browser/RPC.
import {createHash} from 'node:crypto';
const origin='https://funnyroom.aquazal.com',section='policy-tips',keys=['role.tips','role.tipsCopy','role.tipsWithdrawalTerms'],paths=['index.html','landing-locale.mjs'];
const sha=b=>createHash('sha256').update(b).digest('hex');
const stable=x=>JSON.stringify(x);
const dec=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
const goodUUID=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const normalize=s=>s.trim().replace(/\s+/gu,' ');
function extractTipText(html){
 const sections=[...html.matchAll(/<section\b[^>]*\bid="policy-tips"[^>]*>([\s\S]*?)<\/section>/g)];
 if(sections.length!==1)throw Error('STATIC_SOURCE_SECTION_AMBIGUOUS');
 const body=sections[0][1],rows=[...body.matchAll(/<(h3|p)\b[^>]*>([^<>]+)<\/\1>/g)];
 if(rows.length!==3||rows[0][1]!=='h3'||rows.slice(1).some(r=>r[1]!=='p')||body.replace(/<(h3|p)\b[^>]*>[^<>]+<\/\1>/g,'').trim()||rows.some(r=>/&[a-z#]/i.test(r[2])))throw Error('STATIC_SOURCE_SECTION_UNSUPPORTED_STRUCTURE');
 return rows.map(r=>normalize(r[2]));
}
function translationRow(locale,key){
 // Existing definitions are JSON arrays within a JS module. Never eval source.
 const marker='"'+key+'"',offset=locale.indexOf(marker);if(offset<0||locale.indexOf(marker,offset+marker.length)>=0)throw Error('STATIC_LOCALE_KEY_AMBIGUOUS');
 const start=locale.lastIndexOf('[',offset);let end=-1,quoted=false,escape=false;
 for(let i=start+1;i<locale.length;i++){const c=locale[i];if(escape){escape=false;continue}if(quoted&&c==='\\'){escape=true;continue}if(c==='"'){quoted=!quoted;continue}if(!quoted&&c===']'){end=i;break}}
 let row;try{row=JSON.parse(locale.slice(start,end+1))}catch{throw Error('STATIC_LOCALE_ROW_INVALID')}
 if(row.length!==49||row[0]!==key||row.slice(1).some(v=>typeof v!=='string'||!v.trim()))throw Error('STATIC_LOCALE_COVERAGE_INCOMPLETE');return row;
}
export function produceStaticTipsArtifact({trustedBuild,approvalIntent,visibility,now=Date.now()}){
 // The caller MUST obtain these from protected, server-owned build provenance / consent
 // and fresh canonical visibility, not JSON passed through by a client.
 if(!trustedBuild||trustedBuild.repository!=='officialavora/funny-room-owner-panel'||trustedBuild.environment!=='production'||!/^[0-9a-f]{40}$/.test(trustedBuild.source_commit||'')||!(trustedBuild.archive instanceof Uint8Array)||!trustedBuild.archive.length||!(trustedBuild.publicFiles instanceof Map)||trustedBuild.provenanceVerified!==true)throw Error('STATIC_TRUSTED_BUILD_REQUIRED');
 if(!approvalIntent||approvalIntent.source_commit!==trustedBuild.source_commit||approvalIntent.section!==section||!goodUUID(approvalIntent.approval_id)||!goodUUID(approvalIntent.actor)||!goodUUID(approvalIntent.session_id)||approvalIntent.action!=='explicit_founder_publish'||approvalIntent.verified!==true||!Number.isSafeInteger(approvalIntent.expires_at)||approvalIntent.expires_at<=now)throw Error('STATIC_FOUNDER_APPROVAL_REQUIRED');
 if(!visibility||visibility.section!==section||visibility.visible!==true||!Number.isSafeInteger(visibility.checked_at)||visibility.checked_at>now+1000||now-visibility.checked_at>30000)throw Error('STATIC_VISIBILITY_UNAVAILABLE_OR_HIDDEN');
 const files={};for(const path of paths){const b=trustedBuild.publicFiles.get(path);if(!(b instanceof Uint8Array)||!b.length||b.length>2*1024*1024)throw Error('STATIC_SOURCE_FILE_UNAVAILABLE');files[path]={sha256:sha(b),bytes:b.length};}
 const english=extractTipText(dec(trustedBuild.publicFiles.get(paths[0]))),rows=keys.map(k=>translationRow(dec(trustedBuild.publicFiles.get(paths[1])),k));
 if(english.some((value,i)=>value!==normalize(rows[i][1])))throw Error('STATIC_SOURCE_LOCALE_DIVERGENCE');
 const digest=sha(Buffer.from(stable({section,rows})));
 const manifest={schema:'funnyroom.static-policy.artifact.v1',environment:'production',origin,source_commit:trustedBuild.source_commit,artifact_sha256:sha(trustedBuild.archive),files,sections:{[section]:{visible:true,digest,files:paths}}};
 const bytes=Buffer.from(stable(manifest));
 return {manifestBytes:bytes,approval:{id:approvalIntent.approval_id,source_commit:manifest.source_commit,artifact_sha256:manifest.artifact_sha256,manifest_sha256:sha(bytes)},provenance:{section,actor:approvalIntent.actor,session_id:approvalIntent.session_id,content_digest:digest,approval_id:approvalIntent.approval_id,expires_at:approvalIntent.expires_at,localeCount:48}};
}
