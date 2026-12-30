import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const index=read('index.html'),app=read('app.js'),recoveryHtml=read('staging-recovery.html'),recovery=read('staging-account-recovery.mjs');
let checks=0;const ok=(v,m)=>{assert.ok(v,m);checks++};const eq=(a,b,m)=>{assert.equal(a,b,m);checks++};
const gitBlob=s=>{const b=Buffer.from(s,'utf8');return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
ok(index.includes('app.js?v=20261230-production-opening-promo-'+gitBlob(app).slice(0,12)),'Owner cache token exact module Git blob');
ok(recoveryHtml.includes('staging-account-recovery.mjs?v=20261230-auth-form-'+gitBlob(recovery).slice(0,12)),'Stage recovery cache token exact module Git blob');
const tag=(source,id)=>source.match(new RegExp('<(?:form|input|button)\\b[^>]*\\bid="'+id+'"[^>]*>'))?.[0]||'';
for(const [source,id,fields] of [[index,'loginForm',['email','password']],[recoveryHtml,'recovery',['newPassword','confirmPassword']]]){
 const f=tag(source,id);ok(/method="post"/.test(f),'native fallback may not be GET');ok(!/action=/.test(f),'no external fallback action');
 for(const name of fields){const input=tag(source,name);ok(/\bdisabled\b/.test(input),'credential field inert before handler');ok(/\bname=/.test(input),'preserve browser password manager semantics');}
 const formHtml=source.slice(source.indexOf(f),source.indexOf('</form>',source.indexOf(f)));ok(/<button[^>]*type="submit"[^>]*disabled/.test(formHtml),'submit initially disabled');
 ok(/name="robots" content="noindex,nofollow,noarchive"/.test(source));
 ok(/name="referrer" content="no-referrer"/.test(source));
}
ok(/type="password" autocomplete="current-password"/.test(index));ok(/id="recovery" method="post" hidden/.test(recoveryHtml));
const loginLines=app.split('\n');const login=loginLines.find(l=>l.startsWith("$('#loginForm').onsubmit="));const enable=loginLines.find(l=>l.startsWith("$('#email').disabled=false;"));ok(login&&enable);ok(app.indexOf(login)<app.indexOf(enable));ok(/e.preventDefault\(\)/.test(login));
function mockLogin(success){
 const nodes={'#loginForm':{},'#email':{value:'fixture@example.invalid',disabled:true},'#password':{value:'fixture-only-password',disabled:true},'#loginForm button[type=submit]':{disabled:true,textContent:'Loading secure sign-in…'}};
 const calls=[],events=[];const $=x=>nodes[x];const fetch=async(url,options)=>{calls.push({url,options});return {ok:success,json:async()=>success?{session:{access_token:'fixture-access',refresh_token:'fixture-refresh'}}:{message:'fixture rejected'}}};
 const supabase={auth:{setSession:async args=>{events.push(['session',args]);return {error:null}}}};const panelTarget={url:'https://fixture.invalid',key:'fixture-public-key'};
 const run=new Function('$','fetch','supabase','panelTarget','validateStagePanelSession','hideLoginPassword','boot','toast',login+'\n'+enable);
 eq(nodes['#email'].disabled,true);eq(nodes['#password'].disabled,true);eq(nodes['#loginForm button[type=submit]'].disabled,true);run($,fetch,supabase,panelTarget,()=>events.push(['stage']),()=>events.push(['hide']),async()=>events.push(['boot']),(...x)=>events.push(['toast',...x]));
 eq(typeof nodes['#loginForm'].onsubmit,'function');eq(nodes['#email'].disabled,false);eq(nodes['#password'].disabled,false);eq(nodes['#loginForm button[type=submit]'].disabled,false);
 return {nodes,calls,events,click:async()=>{let prevented=false;await nodes['#loginForm'].onsubmit({preventDefault(){prevented=true}});ok(prevented);}};
}
for(const yes of [true,false]){const m=mockLogin(yes);await m.click();eq(m.calls.length,1);eq(m.calls[0].url,'https://fixture.invalid/functions/v1/panel-login');eq(m.calls[0].options.method,'POST');ok(!m.calls[0].url.includes('fixture-only-password'));eq(JSON.parse(m.calls[0].options.body).password,'fixture-only-password');eq(m.nodes['#loginForm button[type=submit]'].disabled,false);eq(m.events.some(x=>x[0]==='boot'),yes);if(yes)eq(m.nodes['#password'].value,'');}
const settle=async()=>{for(let i=0;i<16;i++)await Promise.resolve();};
for(const allow of [false,true]){
 const fields=[{value:'fixture-only-password',disabled:true},{value:'fixture-only-password',disabled:true},{disabled:true}];let handler=null,resolveSession,updates=0;
 const status={};const form={hidden:true,querySelectorAll:()=>fields,querySelector:()=>fields[2],addEventListener:(n,fn)=>{eq(n,'submit');handler=fn;}};
 const doc={querySelector:id=>({'#status':status,'#recovery':form,'#newPassword':fields[0],'#confirmPassword':fields[1]})[id]};
 const auth={getSession:()=>new Promise(r=>{resolveSession=r}),getUser:async()=>({data:{user:{valid:allow}},error:null}),updateUser:async()=>{updates++;return {error:null}},signOut:async()=>({})};
 const script=recovery.split('\n').filter(l=>!l.startsWith('import ')).join('\n');
 new Function('document','location','history','createClient','STAGE_AUTH_URL','STAGE_PUBLIC_KEY','isExistingStageOwner',script)(doc,{hash:'#type=recovery',pathname:'/fixture/'},{replaceState(){}},()=>({auth}),'https://fixture.invalid','fixture',user=>user.valid===true);
 eq(typeof handler,'function');ok(fields.every(x=>x.disabled));eq(form.hidden,true);resolveSession({error:null});await settle();
 eq(form.hidden,!allow);eq(fields.every(x=>x.disabled),!allow);
 let canceled=false;await handler({preventDefault(){canceled=true}});ok(canceled);eq(updates,allow?1:0);if(allow){eq(form.hidden,true);ok(fields.every(x=>x.disabled));eq(fields[0].value,'');eq(fields[1].value,'');}
}
console.log('PASS '+checks+' static/fake-wire login and recovery assertions; no browser/network/real credentials');