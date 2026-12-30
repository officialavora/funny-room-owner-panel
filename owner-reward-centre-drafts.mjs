const OFFICIAL=new Set(['https://supaxsiylqysvzutwjrw.supabase.co','https://zspcgyhchaqpiyujyxqp.supabase.co']);
const validKey=x=>typeof x==='string'&&/^[a-z][a-z0-9_-]{0,63}$/.test(x);
const revision=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const canonical=x=>Array.isArray(x)?x.map(canonical):object(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const rowValid=x=>object(x)&&validKey(x.id)&&revision(x.revision)&&object(x.config)&&typeof x.config.enabled==='boolean';
export const newRewardDraft=()=>({enabled:false,title:'',starts_at:'',ends_at:null,timezone:'Asia/Riyadh',max_coins_per_day:'',invite_window_days:'',calendar:[],wheel:[],tasks:[],rank_rules:{},rank_rewards:{}});
export function validateRewardDraft(id,rev,c,reason){
 if(!validKey(id)||rev!==null&&!revision(rev))throw Error('Invalid programme identity or revision.');
 if(!object(c)||c.enabled!==false)throw Error('Only paused drafts can be saved.');
 if(typeof c.title!=='string'||!c.title.trim()||c.title.length>100||!c.starts_at||!Number.isFinite(Date.parse(c.starts_at))||c.ends_at!==null&&(!Number.isFinite(Date.parse(c.ends_at))||Date.parse(c.ends_at)<=Date.parse(c.starts_at)))throw Error('Enter the title and valid campaign dates.');
 if(typeof c.timezone!=='string'||!c.timezone.trim())throw Error('Choose a timezone.');
 if(typeof c.max_coins_per_day!=='string'||!/^[1-9][0-9]{0,12}$/.test(c.max_coins_per_day)||BigInt(c.max_coins_per_day)>1000000000000n||typeof c.invite_window_days!=='string'||!/^[1-9][0-9]{0,2}$/.test(c.invite_window_days)||Number(c.invite_window_days)>366)throw Error('Enter a valid daily budget and invite qualification window.');
 for(const [k,max] of [['calendar',366],['wheel',8],['tasks',80]])if(!Array.isArray(c[k])||c[k].length>max||k==='wheel'&&![0,8].includes(c[k].length))throw Error('Invalid '+k+' configuration.');
 if(!object(c.rank_rules)||!object(c.rank_rewards)||JSON.stringify(c).length>120000)throw Error('Invalid rank configuration or draft too large.');
 if(typeof reason!=='string'||reason.trim().length<5||reason.trim().length>500)throw Error('Audit reason must be 5–500 characters.');
 return true;
}
export function createRewardDraftApi({client,actor,origin,isCurrent=()=>true,deadlineMs=12000}){
 if(!OFFICIAL.has(origin)||client?.supabaseUrl!==origin||typeof actor!=='string'||!actor||!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Official signed-in backend required.');
 const check=()=>{if(!isCurrent()||client.supabaseUrl!==origin)throw Error('Session or screen changed. Reload settings.');};
 async function bounded(fn){check();const controller=new AbortController();let timer;try{return await Promise.race([Promise.resolve().then(()=>{check();let r=fn();return typeof r?.abortSignal==='function'?r.abortSignal(controller.signal):r}),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Result not confirmed. Reload before retrying.'))},deadlineMs)})]);}finally{clearTimeout(timer)}}
 async function session(){const r=await bounded(()=>client.auth.getSession());check();if(r.error||r.data?.session?.user?.id!==actor||!r.data?.session?.access_token)throw Error('Sign in again.');}
 async function rpc(name,args){await session();const r=await bounded(()=>client.rpc(name,args));await session();if(r.error)throw Error('Server did not confirm the operation. Reload settings.');return r.data}
 async function load(){let data=await rpc('owner_load_reward_programs_v2');if(!object(data)||!Array.isArray(data.programs)||!data.programs.every(rowValid)||new Set(data.programs.map(r=>r.id)).size!==data.programs.length)throw Error('Reward draft response could not be verified.');return data.programs;}
 async function save({id,rev,config,reason}){validateRewardDraft(id,rev,config,reason);const x=await rpc('owner_save_reward_program_v2',{p_id:id,p_revision:rev,p_config:config,p_reason:reason.trim()});if(!rowValid(x)||x.id!==id||BigInt(x.revision)!==(rev===null?1n:BigInt(rev)+1n)||!same(x.config,config))throw Error('Save result unconfirmed. Reload before retrying.');const rows=await load(),r=rows.find(r=>r.id===id);if(!r||r.revision!==x.revision||!same(r.config,x.config))throw Error('Save readback unconfirmed. Reload before retrying.');return {saved:r,rows};}
 return {load,save};
}
export async function showRewardCentreDrafts({client,document,actor,origin,isCurrent=()=>true}){
 const api=createRewardDraftApi({client,actor,origin,isCurrent:()=>live&&isCurrent()});
 document.querySelectorAll('[data-scoped-inspection]').forEach(x=>x.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),status=E('p'),form=E('form'),picker=E('select'),id=E('input'),revisionText=E('p'),reason=E('textarea');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Reward Centre drafts');shell.className='dialog-card';status.setAttribute('role','status');reason.maxLength=500;
 const fields={};
 function input(key,label,type='input'){const field=E(type);fields[key]=field;const l=E('label',label);l.append(field);form.append(l);}
 const labelled=(label,el)=>{const l=E('label',label);l.append(el);return l};
 form.append(labelled('Programme ID',id),revisionText);
 for(const [key,label]of [['title','Title'],['starts_at','Starts at (ISO time with offset)'],['ends_at','Ends at (blank for no fixed end)'],['timezone','Timezone'],['max_coins_per_day','Maximum coins per day'],['invite_window_days','Invite qualification days']])input(key,label);
 for(const [key,label]of [['calendar','Calendar rewards (JSON array)'],['wheel','Free ticket wheel (0 or 8 entries, JSON array)'],['tasks','Tasks and requirements (JSON array)'],['rank_rules','Rank qualification (JSON object)'],['rank_rewards','Rank prizes (JSON object)']])input(key,label,'textarea');
 const reload=E('button','Reload saved programmes'),save=E('button','Save paused draft'),close=E('button','Close');reload.type=close.type='button';save.type='submit';
 form.append(labelled('Audit reason',reason),save);
 shell.append(E('h3','Reward Centre setup'),E('p','Configure the calendar, tasks, free-ticket spin and ranking in one programme. Saving is draft-only; the existing daily check-in and invite rewards stay separate. Activation and member claims require a qualified release.'),labelled('Saved programme',picker),reload,form,status,close);
 dialog.append(shell);document.body.append(dialog);
 let live=true,busy=false,unknown=false,rows=[],selected=null,sub;
 const current=()=>live&&isCurrent();
 function retire(){if(!live)return;live=false;sub?.unsubscribe?.();dialog.remove()}
 dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});close.onclick=()=>dialog.close();sub=client.auth.onAuthStateChange?.((_e,s)=>{if(s?.user?.id!==actor)dialog.close()})?.data?.subscription;
 function disable(){const held=selected?.config?.enabled===true;picker.disabled=busy;reload.disabled=busy;for(const f of [id,reason,...Object.values(fields)])f.disabled=busy||unknown||held;id.disabled=id.disabled||!!selected;save.disabled=busy||unknown||held}
 function display(row){selected=row;const c=row?.config||newRewardDraft();id.value=row?.id||'';revisionText.textContent=row?'Revision '+row.revision+(c.enabled?' · Active · read-only':' · Paused'):'New paused programme';for(const k of Object.keys(fields))fields[k].value=['calendar','wheel','tasks','rank_rules','rank_rewards'].includes(k)?JSON.stringify(c[k],null,2):String(c[k]??'');reason.value='';disable()}
 function fill(preferred){picker.replaceChildren();const first=E('option','New paused programme');first.value='';picker.append(first);for(const r of rows){const opt=E('option',r.config.title||r.id);opt.value=r.id;picker.append(opt)}picker.value=rows.some(r=>r.id===preferred)?preferred:'';display(rows.find(r=>r.id===picker.value)||null)}
 picker.onchange=()=>display(rows.find(r=>r.id===picker.value)||null);
 async function refresh(preferred=selected?.id){if(busy||!current())return;busy=true;disable();status.textContent='Loading verified programmes…';try{const r=await api.load();if(!current())return;rows=r;unknown=false;fill(preferred);status.textContent=rows.length?'Ready.':'No saved programmes. Enter a new paused draft.'}catch(e){if(current()){unknown=true;status.textContent=e.message}}finally{if(current()){busy=false;disable()}}}
 reload.onclick=()=>void refresh();
 form.onsubmit=async e=>{e.preventDefault();if(busy||unknown||!current()||selected?.config.enabled)return;let config={...(selected?.config||newRewardDraft()),enabled:false};try{for(const k of Object.keys(fields))config[k]=['calendar','wheel','tasks','rank_rules','rank_rewards'].includes(k)?JSON.parse(fields[k].value):k==='ends_at'?(fields[k].value.trim()||null):fields[k].value.trim();validateRewardDraft(id.value.trim(),selected?.revision??null,config,reason.value)}catch(x){status.textContent=x.message;return}
 busy=true;disable();try{const r=await api.save({id:id.value.trim(),rev:selected?.revision??null,config,reason:reason.value});if(!current())return;rows=r.rows;unknown=false;fill(r.saved.id);status.textContent='Paused draft saved and verified. No reward issued.'}catch(x){if(current()){unknown=true;status.textContent=x.message+' Reload before another save.'}}finally{if(current()){busy=false;disable()}}};
 dialog.showModal();disable();await refresh();return dialog;
}
