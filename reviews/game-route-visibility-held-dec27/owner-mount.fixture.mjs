import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const inline=globalThis.__panelVisibilityFixture,read=p=>inline?inline[p]:readFileSync(p,'utf8'),uri=s=>'data:text/javascript,'+encodeURIComponent(s);
const pure=read('game-route-visibility.mjs'),panel=read('owner-game-route-visibility.mjs');
const P=await import(uri(pure)),O=await import(uri(panel.replace(/'\.\/game-route-visibility\.mjs(?:\?v=[^']+)?'/,JSON.stringify(uri(pure)))));
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++},ck=x=>{assert.ok(x);n++};
class Node{
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.listeners={};this.textContent='';this.disabled=false;this.checked=false;this.value='';this.removed=false;}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(k,f){this.listeners[k]=f}
 showModal(){this.open=true}
 close(){this.open=false;this.listeners.close?.()}
 remove(){this.removed=true}
}
const walk=(node,pred)=>[...(pred(node)?[node]:[]),...node.children.flatMap(c=>walk(c,pred))],find=(root,text)=>walk(root,n=>n.textContent===text)[0];
const pause=()=>new Promise(r=>setTimeout(r,0));
const envs={'https://supaxsiylqysvzutwjrw.supabase.co':'staging','https://zspcgyhchaqpiyujyxqp.supabase.co':'production'};
const actor='fixture-only',jwt=(origin,sub=actor)=>'a.'+Buffer.from(JSON.stringify({iss:origin+'/auth/v1',sub,is_anonymous:false})).toString('base64url')+'.b';
globalThis.confirm=()=>true;
for(const [origin,environment] of Object.entries(envs)){
 const body=new Node('body'),doc={body,createElement:tag=>new Node(tag),querySelectorAll:()=>[]};
 let account=actor,authCb,calls=[],fail=false;
 const rows=Object.entries(P.ROUTE_VISIBILITY_REGISTRY).map(([route_id,r])=>({route_id,revision:1,enabled:true,android:true,ios:true,...r}));
 const snapshot=()=>({schema:P.ROUTE_VISIBILITY_SCHEMA,environment,rows:rows.map(x=>({...x}))});
 const baseRow=rows[0],controls={enabled:false,android:true,ios:true};
 eq(O.routeVisibilitySaveArgs(baseRow,controls,'x'.repeat(8)).p_revision,1);eq(O.routeVisibilitySaveArgs(baseRow,controls,'x'.repeat(300)).p_reason.length,300);
 for(const reason of ['x'.repeat(7),'x'.repeat(301)]){assert.throws(()=>O.routeVisibilitySaveArgs(baseRow,controls,reason));n++;}
 assert.throws(()=>O.routeVisibilitySaveArgs({...baseRow,revision:0},controls,'Valid reason'));n++;
 assert.throws(()=>O.routeVisibilitySaveArgs({...baseRow,revision:999999999},controls,'Valid reason'));n++;
 eq(O.decodeOwnerVisibility({...snapshot(),rows:[{...baseRow,revision:0},...rows.slice(1)]},environment),null);
 eq(O.routeVisibilityReceipt(snapshot(),{p_route_id:baseRow.route_id,p_revision:0,p_enabled:true,p_android:true,p_ios:true},environment),null);
 const client={supabaseUrl:origin,auth:{getSession:async()=>({data:{session:{user:{id:account},access_token:jwt(origin,account)}}}),onAuthStateChange:f=>{authCb=f;return{data:{subscription:{unsubscribe(){}}}}}},rpc:(name,args)=>{calls.push([name,args]);const q={setHeader:()=>q,abortSignal:()=>q,then:(resolve,reject)=>Promise.resolve().then(()=>{
  if(fail)return {error:{message:'fixture stale'}};
  if(name==='owner_game_route_visibility_load_v1')return {data:snapshot()};
  if(name==='owner_game_route_visibility_save_v1'){const row=rows.find(x=>x.route_id===args.p_route_id);if(row.revision!==args.p_revision)return {error:{message:'stale'}};row.revision++;row.enabled=args.p_enabled;row.android=args.p_android;row.ios=args.p_ios;return {data:snapshot()};}
  throw Error('Unexpected RPC');
 }).then(resolve,reject)};return q}};
 await O.showGameRouteVisibility({client,document:doc,deadlineMs:1000});for(let i=0;i<4;i++)await pause();
 const dialog=body.children[0],forms=()=>walk(dialog,n=>n.tagName==='form'),row=()=>forms().find(x=>x.attrs['data-game-visibility-route']==='greedy');
 eq(calls.length,1);eq(calls[0][0],'owner_game_route_visibility_load_v1');eq(forms().length,50);
 const fields=()=>walk(row(),n=>n.tagName==='input'||n.tagName==='textarea'||(n.tagName==='button'&&n.type==='submit'));
 ck(fields().every(x=>x.disabled));const explanation=walk(dialog,n=>n.tagName==='p').find(n=>n.textContent.includes('Android Play and direct APK'));ck(explanation&&explanation.textContent.includes('no distinct private-APK switch'));
 find(dialog,'Enable display editing').onclick();ck(fields().every(x=>!x.disabled));
 let f=fields();eq(f[3].maxLength,300);eq(f[3].placeholder,'Audit reason (8–300 characters)');f[0].checked=false;f[3].value='Owner display test only';row().onsubmit({preventDefault(){}});for(let i=0;i<5;i++)await pause();
 eq(calls.map(x=>x[0]),['owner_game_route_visibility_load_v1','owner_game_route_visibility_save_v1','owner_game_route_visibility_load_v1']);
 eq(calls[1][1],{p_route_id:'greedy',p_revision:1,p_enabled:false,p_android:true,p_ios:true,p_reason:'Owner display test only'});
 eq(rows[0].enabled,false);eq(rows[0].revision,2);ck(fields().every(x=>x.disabled));ck(find(dialog,'Display setting saved and verified. Gameplay admission unchanged.'));
 // A failed or stale save retires all settings and cannot be repeated from the old form.
 find(dialog,'Enable display editing').onclick();f=fields();f[0].checked=true;f[3].value='Owner display test only';const oldForm=row();fail=true;oldForm.onsubmit({preventDefault(){}});for(let i=0;i<4;i++)await pause();
 eq(forms().length,0);let count=calls.length;oldForm.onsubmit({preventDefault(){}});eq(calls.length,count);
 account='retired';authCb('SIGNED_OUT',{user:{id:account}});eq(dialog.removed,true);
}
await assert.rejects(()=>O.showGameRouteVisibility({client:{supabaseUrl:'https://example.invalid'},document:{}}),/Official scoped backend/);n++;
const current=read('game-policy-controls.js'),old=read('old-game-policy-controls.js'),app=read('app.js'),oldApp=read('old-app.js'),index=read('index.html'),oldIndex=read('old-index.html');
const a=current.indexOf(" const visibility=E('button','All game cards"),b=current.indexOf(" shell.append(E('h3','Game runtime policy')",a);ck(a>=0&&b>a);eq(current.slice(0,a)+current.slice(b),old);
eq(app.replace(/game-policy-controls\.js\?v=20261227-game-route-visibility-held-[0-9a-f]{12}/,'game-policy-controls.js?v=20261224-stage-placement-d5c9c8c3ba42'),oldApp);
eq(index.replace(/20261225-production-invite-recharge-held-[0-9a-f]{12}/,'20261225-production-invite-recharge-held-fc42058b25f4'),oldIndex);
console.log(n+' PASS actual mounted Owner display controls for both lane mocks, default locked, full receipt/readback, stale failure, actor retirement, exact old Panel inverse. No actual provider/settings.');
