const fs=require('node:fs'),assert=require('node:assert/strict');
const {JSDOM}=require('./media-upload/node_modules/jsdom');
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const actor='11111111-1111-1111-1111-111111111111';
(async()=>{
 const source=fs.readFileSync(__dirname+'/../tasks-control.js','utf8');
 const {showTasksControl,taskPayload,taskGatePayload}=await import(url(source.replace("new URL('./task-reference-catalogue.json',import.meta.url)","'https://example.invalid/templates'")));
 const templates=JSON.parse(fs.readFileSync(__dirname+'/../task-reference-catalogue.json','utf8'));
 assert.equal(templates.tasks.length,38);assert.equal(new Set(templates.tasks.map(t=>t.key)).size,38);
 assert.equal(new Set(templates.tasks.map(t=>[t.metric,t.cadence,t.target].join(':'))).size,38);
 global.fetch=async()=>({ok:true,json:async()=>templates});
 async function open(options={}){
  const dom=new JSDOM('<div id="root"></div>'),root=dom.window.document.querySelector('#root');let user=actor,current=true,writes=0;const calls=[],notices=[];
  const client={auth:{getSession:async()=>({data:{session:{user:{id:user},access_token:'fixture'}}})},rpc(name,args){return {setHeader:async()=>{
   calls.push({name,args});if(options.denied)return {error:{code:'42501',message:'Founder required'}};
   if(name==='owner_task_access_policy_v1'&&!args.p_payload)return {data:{actor_id:actor,policy:{enabled:true,required_seconds:3600,room_scope:'own',period:'daily',revision:1}}};
   if(name==='owner_tasks_list_v1')return {data:{actor_id:actor,rows:[]}};
   if(name==='owner_task_submissions_v1')return {data:{actor_id:actor,rows:[{id:'proof',title:'<img src=x onerror=bad()>',evidence:'<script>bad()</script>',state:'submitted',public_id:123}]}};
   writes++;if(options.unknown)throw Error('Transport uncertain');
   if(options.conflict)return {error:{code:'40001',message:'Refresh changed task'}};
   return {data:{actor_id:actor,request_id:args.p_request_id,row:{id:'saved',state:'draft'}}};
  }};}};
  await showTasksControl({root,client,isCurrent:()=>current,toast:(...x)=>notices.push(x)});
  return {root,calls,notices,changeUser:()=>user='other',navigate:()=>current=false,writes:()=>writes};
 }
 let e=await open();e.root.querySelector('#taskTemplate').value='0';e.root.querySelector('#templateUse').onclick();let form=e.root.querySelector('form');form.elements.namedItem('reason').value='Create checked draft';
 let payload=taskPayload(form);assert.equal(payload.reward_value,10);assert.equal(payload.metric,'checkin');
 assert.equal(payload.gate_enabled,false);assert.equal(payload.gate_seconds,3600);form.elements.namedItem('gate_enabled').value='true';form.elements.namedItem('gate_amount').value='45';form.elements.namedItem('gate_unit').value='minutes';form.elements.namedItem('gate_room_scope').value='other';assert.equal(taskPayload(form).gate_seconds,2700);assert.equal(taskPayload(form).gate_room_scope,'other');form.elements.namedItem('gate_amount').value='1.5';assert.throws(()=>taskPayload(form));form.elements.namedItem('gate_amount').value='25';form.elements.namedItem('gate_unit').value='hours';assert.throws(()=>taskPayload(form));form.elements.namedItem('gate_period').value='once';assert.equal(taskPayload(form).gate_seconds,90000);form.elements.namedItem('gate_enabled').value='false';form.elements.namedItem('gate_amount').value='1';form.elements.namedItem('gate_period').value='daily';
 form.elements.namedItem('reward_value').value='1.5';assert.throws(()=>taskPayload(form));form.elements.namedItem('reward_value').value='10';
 form.elements.namedItem('metric').value='photo-verification';assert.throws(()=>taskPayload(form));form.elements.namedItem('metric').value='checkin';
 await form.onsubmit({preventDefault(){}});assert.equal(e.writes(),1);let call=e.calls.find(x=>x.name==='owner_task_save_v1');assert.equal(call.args.p_id,null);assert.equal(call.args.p_payload.reward_value,10);assert.ok(!('state' in call.args.p_payload));
 e=await open({unknown:true});e.root.querySelector('#taskNew').onclick();form=e.root.querySelector('form');for(const [key,val] of Object.entries({task_key:'daily-check',title:'Check in',reason:'Create a draft',reward_value:'10'}))form.elements.namedItem(key).value=val;
 await form.onsubmit({preventDefault(){}});assert.equal(e.writes(),1);assert.equal(form.querySelector('[type=submit]').disabled,true);await form.onsubmit({preventDefault(){}});assert.equal(e.writes(),1);
 e=await open();e.root.querySelector('#taskNew').onclick();form=e.root.querySelector('form');for(const [key,val] of Object.entries({task_key:'daily-check',title:'Check in',reason:'Create a draft'}))form.elements.namedItem(key).value=val;e.changeUser();await form.onsubmit({preventDefault(){}});assert.equal(e.writes(),0);
 e=await open();await e.root.querySelector('#reviewTab').onclick();await new Promise(r=>setImmediate(r));assert.equal(e.root.querySelector('script'),null);assert.equal(e.root.querySelector('img'),null);e.root.querySelector('[data-note]').value='Evidence verified';await e.root.querySelector('[data-approve=true]').onclick();assert.ok(e.calls.some(x=>x.name==='owner_task_review_v1'&&x.args.p_approve===true));
 e=await open();assert.equal(e.root.querySelector('#taskPrev').disabled,true);assert.equal(e.root.querySelector('#taskNext').disabled,true);await e.root.querySelector('#accessTab').onclick();await new Promise(r=>setImmediate(r));form=e.root.querySelector('#accessForm');assert(form);assert.deepEqual(taskGatePayload(form),{enabled:true,required_seconds:3600,room_scope:'own',period:'daily'});form.elements.namedItem('gate_amount').value='30';form.elements.namedItem('gate_unit').value='minutes';form.elements.namedItem('gate_room_scope').value='other';form.elements.namedItem('reason').value='Change verified timer';await form.onsubmit({preventDefault(){}});assert(e.calls.some(x=>x.name==='owner_task_access_policy_v1'&&x.args.p_payload?.required_seconds===1800&&x.args.p_payload?.room_scope==='other'));
 e=await open({denied:true});assert.equal(e.root.querySelector('#taskNew'),null);
 console.log('PASS: 38 unique reference templates; actual DOM draft payload, strict numeric/automatic validation, no implicit activation, uncertain write fence, account-switch denial, escaped proof content, review dispatch, Founder denial, independent/common time controls and units, bounds, and disabled pagination. RPC responses synthetic.');
})().catch(e=>{console.error(e);process.exitCode=1;});
