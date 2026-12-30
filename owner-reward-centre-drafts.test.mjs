import assert from 'node:assert/strict';
import {createRewardDraftApi,validateRewardDraft,newRewardDraft,showRewardCentreDrafts} from './owner-reward-centre-drafts.mjs';
const origin='https://supaxsiylqysvzutwjrw.supabase.co',actor='actor',c={...newRewardDraft(),title:'Test',starts_at:'2026-12-30T00:00:00Z',max_coins_per_day:'100',invite_window_days:'30'},arg={id:'test',rev:null,config:c,reason:'Draft setup'};let n=0;const ok=x=>{assert.ok(x);n++},fail=async(f,re)=>{await assert.rejects(f,re);n++};
let user=actor,current=true,rows=[],calls=[],mode='normal';
const client={supabaseUrl:origin,auth:{getSession:async()=>({data:{session:{user:{id:user},access_token:'synthetic'}}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},rpc:async(name,args)=>{calls.push(name);if(name==='owner_load_reward_programs_v2'){if(mode==='badread')return {data:{programs:[{id:'test',revision:'0',config:c}]}};return {data:{programs:rows}}}if(mode==='fail')return {error:{message:'rejected'}};if(mode==='timeout')return new Promise(()=>{});const r={id:args.p_id,revision:String(BigInt(args.p_revision||'0')+1n),config:args.p_config};rows=[r];if(mode==='switch')user='changed';return {data:r}}};
const api=()=>createRewardDraftApi({client,origin,actor,isCurrent:()=>current,deadlineMs:15});
ok(validateRewardDraft(arg.id,arg.rev,arg.config,arg.reason));ok(newRewardDraft().enabled===false&&newRewardDraft().max_coins_per_day==='');
for(const [bad,err] of [[{...c,enabled:true},/paused/],[{...c,wheel:[{}]},/wheel/],[{...c,invite_window_days:'400'},/budget/],[{...c,starts_at:'not-date'},/dates/]]){assert.throws(()=>validateRewardDraft('test',null,bad,'reason'),err);n++}
assert.throws(()=>createRewardDraftApi({client,origin:'https://other.invalid',actor}),/Official/);n++;
ok((await api().load()).length===0);
let res=await api().save(arg);ok(res.saved.revision==='1');ok(calls.slice(-2).join(',')==='owner_save_reward_program_v2,owner_load_reward_programs_v2');
let unchanged=calls.length;await fail(()=>api().save({...arg,config:{...c,enabled:true}}),/paused/);ok(calls.length===unchanged);
user='wrong';await fail(()=>api().load(),/Sign in/);ok(calls.length===unchanged);user=actor;current=false;await fail(()=>api().load(),/Session/);ok(calls.length===unchanged);current=true;
mode='badread';await fail(()=>api().load(),/verified/);
mode='fail';await fail(()=>api().save({...arg,rev:'1'}),/not confirm/);
mode='timeout';await fail(()=>api().save({...arg,rev:'1'}),/not confirmed/);
mode='switch';await fail(()=>api().save({...arg,rev:'1'}),/Sign in/);user=actor;mode='normal';
class El{constructor(tag){this.tag=tag;this.children=[];this.value='';this.textContent='';this.disabled=false;this.events={};}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}setAttribute(){}addEventListener(name,fn){this.events[name]=fn}showModal(){this.shown=true}close(){this.events.close?.()}remove(){this.removed=true}}
const body=new El('body'),doc={body,createElement:t=>new El(t),querySelectorAll:()=>[]};let dialog=await showRewardCentreDrafts({client,document:doc,actor,origin,isCurrent:()=>true});ok(dialog.shown);const all=(el)=>[el,...el.children.flatMap(all)];ok(all(dialog).some(x=>x.textContent==='Save paused draft'));ok(!all(dialog).some(x=>x.tag==='button'&&/activate|settle|claim/i.test(x.textContent)));dialog.close();ok(dialog.removed);
console.log('Owner reward draft API/UI '+n+' assertions PASS (mocked backend/DOM; no live save)');
