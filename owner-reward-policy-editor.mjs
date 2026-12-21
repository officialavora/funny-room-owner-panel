import {createStageRewardsEditor,REWARD_TASKS_SLUG,taskPolicyEnvironment} from './reward-policy-parity.mjs?v=20261222-selected-task-wording';
export async function showStageRewardPolicyEditor(root,{rpc,context,origin,document=globalThis.document,now=()=>Date.now()}){
 const environment=taskPolicyEnvironment(origin);
 const current=()=>Boolean(environment&&root.isConnected&&context()?.founder===true&&context()?.origin===origin);
 if(!current())return;
 const editor=createStageRewardsEditor({rpc,context,origin}), make=(tag,label)=>{const n=document.createElement(tag);if(label)n.textContent=label;return n;};
 const title=make('input'),body=make('textarea'),note=make('p'),review=make('pre'),confirm=make('input'),label=make('label','Confirm the reviewed action');
 confirm.type='checkbox';label.append(confirm);note.setAttribute('role','status');
 title.setAttribute('aria-label','Task reward title');body.setAttribute('aria-label','Task reward wording');
 const [save,preview,publish,archive,refresh]=['Save draft','Preview saved draft','Publish preview','Archive published wording','Refresh'].map(x=>{const b=make('button',x);b.type='button';return b;});
 let row=null,proof=null,archiveIntent=null,busy=false,loaded=false;
 const rev=()=>row?.revision??0;
 const exact=()=>Boolean(row&&title.value===row.title&&body.value===row.body);
 const clear=()=>{proof=null;archiveIntent=null;confirm.checked=false;review.textContent='';};
 const render=()=>{const allow=loaded&&!busy&&current();
  title.disabled=body.disabled=!allow;save.disabled=!allow||!title.value.trim()||!body.value.trim()||exact();
  preview.disabled=!allow||!exact();publish.disabled=!allow||!exact()||!proof||!confirm.checked;
  archive.disabled=!allow||row?.publicEnabled!==true;confirm.disabled=!allow||(!proof&&!archiveIntent);refresh.disabled=busy;
 };
 const reload=async(expected,action)=>{const [next]=await editor.list();if(!current())throw Error('Session changed');
  if(expected!==undefined&&(next?.revision!==expected||(action==='publish'&&(!next.publicEnabled||next.publishedRevision!==expected))||(action==='archive'&&(next.publicEnabled||next.publishedRevision!==null))))throw Error('Unconfirmed revision');
  row=next??null;title.value=row?.title??'';body.value=row?.body??'';loaded=true;clear();
  note.textContent=row?.publicEnabled?'Published revision '+row.publishedRevision+'. Draft revision '+rev()+'.':row?'Draft revision '+rev()+'. No wording published.':'No saved or published Task wording.';
 };
 const run=(fn,readback=true)=>async()=>{if(busy||!current())return;busy=true;render();
  try{await fn();}catch{if(current()){clear();if(readback)loaded=false;note.textContent='Not confirmed. Refresh before retrying.';}}
  finally{busy=false;if(current())render();}
 };
 const verifyNext=(n,expected)=>{if(n!==expected+1)throw Error('Unverified revision');return n;};
 title.oninput=body.oninput=()=>{clear();render();};confirm.onchange=render;
 save.onclick=run(async()=>{if(!loaded||exact())return;const expected=rev();const n=await editor.save({title:title.value,body:body.value,expected});await reload(verifyNext(n,expected),'save');});
 preview.onclick=run(async()=>{if(!loaded||!exact())return;clear();const data=await editor.preview(rev());
  if(!current()||data?.slug!==REWARD_TASKS_SLUG||data.revision!==rev()||data.title!==row.title||data.body!==row.body||typeof data.proof!=='string'||!Number.isFinite(Date.parse(data.expiresAt))||Date.parse(data.expiresAt)<=now())throw Error('Unverified preview');
  proof=data;review.textContent=data.title+'\n\n'+data.body;note.textContent='Review this saved draft before publishing.';
 });
 publish.onclick=run(async()=>{if(!loaded||!exact()||!proof||!confirm.checked||Date.parse(proof.expiresAt)<=now())throw Error('Review required');
  const expected=rev(),n=await editor.publish({expected,proof:proof.proof,confirmed:true});await reload(verifyNext(n,expected),'publish');
 });
 archive.onclick=run(async()=>{if(!loaded||!row?.publicEnabled)return;
  if(!archiveIntent||!confirm.checked){clear();archiveIntent={revision:rev(),publishedRevision:row.publishedRevision};note.textContent='Confirm removal of published revision '+row.publishedRevision+'. Saved drafts and task settings stay unchanged.';return;}
  if(archiveIntent.revision!==rev()||archiveIntent.publishedRevision!==row.publishedRevision)throw Error('Review required');
  const expected=rev(),n=await editor.archive({expected,confirmed:true});await reload(verifyNext(n,expected),'archive');
 });
 refresh.onclick=run(()=>reload());
 root.replaceChildren(make('h3','Task Reward wording ('+environment+')'),make('p','Edit approved wording only. Task eligibility and rewards stay as configured.'),title,body,save,preview,publish,archive,refresh,label,review,note);
 await run(()=>reload())();
}
