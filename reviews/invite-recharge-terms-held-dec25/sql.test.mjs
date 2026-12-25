import {PGlite} from '@electric-sql/pglite';import assert from 'node:assert/strict';import fs from 'node:fs';
const sql=fs.readFileSync(new URL('./metadata.sql',import.meta.url),'utf8'),v2=fs.readFileSync(new URL('../invite-reference-terms-held/invite-reference-terms-held.sql',import.meta.url),'utf8');
const founder='00000000-0000-0000-0000-000000000001',member='00000000-0000-0000-0000-000000000002',sid='00000000-0000-0000-0000-000000000003',sid2='00000000-0000-0000-0000-000000000004';
for(const [env,ref] of [['staging','supaxsiylqysvzutwjrw'],['production','zspcgyhchaqpiyujyxqp']]){
 const db=new PGlite();
 try{
 await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create schema private;
 create table auth.sessions(id uuid,user_id uuid,not_after timestamptz);insert into auth.sessions values('${sid}','${founder}',null),('${sid2}','${member}',null);
 create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
 create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
 create table private.usd_instant_global_host_environment_v1(singleton boolean,environment text,project_ref text);insert into private.usd_instant_global_host_environment_v1 values(true,'${env}','${ref}');
 create function private.assert_web_runtime_founder_v1() returns uuid language plpgsql stable as $$begin if auth.uid()<>'${founder}'::uuid then raise exception 'FOUNDER_REQUIRED' using errcode='42501';end if;return auth.uid();end$$;
 revoke all on function private.assert_web_runtime_founder_v1() from public,anon,authenticated,service_role;
 create table public.referrals(invitee_id uuid,inviter_id uuid);insert into public.referrals values('${member}','${founder}');
 create table public.wallet_entries(id uuid,coin_delta bigint);insert into public.wallet_entries values('${sid}',1000);
 create table public.reward_grants(id uuid);create table private.first_recharge_receipts_v2(id uuid);create table private.payment_orders(id uuid);
 create table private.task_definitions_v1(metric text,state text,reward_kind text);
 create table public.reward_campaigns(title text,status text,config jsonb);
 create table private.invite_coin_stage_control_v1(singleton boolean,enabled boolean,qualified boolean);insert into private.invite_coin_stage_control_v1 values(true,false,false);
 create table private.invite_coin_stage_attributions_v1(id uuid);create table private.invite_coin_stage_receipts_v1(id uuid);
 create function private.first_recharge_effective_receipts_v2(uuid) returns jsonb language sql stable as $$select null::jsonb$$;
 create function private.first_recharge_preclaim_receipts_v2(uuid) returns jsonb language sql stable as $$select null::jsonb$$;
 create function public.finalize_verified_google_play_purchase(jsonb) returns jsonb language sql as $$select null::jsonb$$;
 create function public.claim_referral(text) returns jsonb language sql as $$select null::jsonb$$;
 create function public.claim_invite_coin_v1(bigint) returns jsonb language sql as $$select null::jsonb$$;
 `);
 const hash=async name=>(await db.query("select md5(pg_get_functiondef($1::regprocedure)) h",[name])).rows[0].h;
 await db.exec(v2.replace('39c254d1b39513ee250dd3d2e1e0e179',await hash('private.assert_web_runtime_founder_v1()')));
 if(env==='staging')await db.exec("insert into public.reward_campaigns values('Invite Friends','draft','{\"variant\":\"invite_friends\"}')");
 // Original production pins MUST reject the synthetic source. Only the exact fixture copy replaces
 // explicit hash literals using the actual local synthetic function definitions; no guard is removed.
 await assert.rejects(db.exec(sql),/INVITE_RECHARGE_SOURCE_CHANGED/);await db.exec('rollback');
 assert.equal((await db.query("select to_regclass('private.invite_recharge_reward_terms_v3') v")).rows[0].v,null);
 const maps=[['76b19ca57ab0b87727463ce33ba1bd6d','private.assert_invite_reference_session_v2(boolean)'],['caa4fc7142f35993da257b8e8fdea7f6','private.invite_reference_terms_receipt_v2()'],['1243cc21db41115e37a454e4d69b8e15','private.first_recharge_effective_receipts_v2(uuid)'],['18e849af157b40d9022e9e3c45a1c00d','private.first_recharge_preclaim_receipts_v2(uuid)'],['8633fd4983023e7df2f71172bfc66de9','public.finalize_verified_google_play_purchase(jsonb)'],['bdf35e516ba7a6cca12ef87e74f535ab','public.claim_referral(text)'],['13d2a2e884d5572816b0f2cc61d213d3','public.claim_referral(text)'],['d969957437e7a7d831119409c3a86ee1','public.claim_invite_coin_v1(bigint)'],['8464dead3a5d2b0e28aa98857c406195','public.claim_invite_coin_v1(bigint)']];
 let fixtureSql=sql;for(const [pin,name] of maps){assert.equal(sql.split("'"+pin+"'").length,2);fixtureSql=fixtureSql.replace("'"+pin+"'","'"+await hash(name)+"'");}
 // Prove old state guard still triggers with otherwise valid fixture preimages.
 await db.exec("update private.invite_reference_terms_v2 set basis_points=21 where singleton");await assert.rejects(db.exec(fixtureSql),/INVITE_RECHARGE_OLD_TERMS_CHANGED/);await db.exec('rollback');await db.exec("update private.invite_reference_terms_v2 set basis_points=20 where singleton");
 if(env==='staging'){await db.exec("update private.invite_coin_stage_control_v1 set enabled=true where singleton");await assert.rejects(db.exec(fixtureSql),/INVITE_RECHARGE_STAGE_OLD_GATE_CHANGED/);await db.exec('rollback');await db.exec("update private.invite_coin_stage_control_v1 set enabled=false where singleton");}
 await db.exec(fixtureSql);
 const jwt=(actor=founder,session=sid,patch={})=>({sub:actor,session_id:session,iss:'https://'+ref+'.supabase.co/auth/v1',role:'authenticated',is_anonymous:false,...patch});
 async function request(role,claims,q,params=[]){await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify(claims)]);await db.exec('set role '+role);try{return (await db.query(q,params)).rows[0].v;}finally{await db.exec('reset role');}}
 const read=(claims=jwt(),role='authenticated')=>request(role,claims,'select public.owner_read_invite_recharge_reward_terms_v3() v');
 const save=(rev,bps,w,claims=jwt(),role='authenticated')=>request(role,claims,'select public.owner_save_invite_recharge_reward_terms_v3($1,$2,$3) v',[rev,bps,w]);
 const held=x=>{assert.equal(x.status,'owner_selected_pending_qualification');assert.equal(x.metric,'verified_paid_recharge_base_coins');assert.equal(x.beneficiary,'inviter');for(const k of ['qualified','admitted','payable','backfill_allowed','activation_available'])assert.equal(x[k],false,k);assert.equal(x.cutover_at,null);assert.equal(x.environment,env);assert.equal(x.actor_id,founder);};
 const initial=await read();held(initial);assert.equal(initial.basis_points,50);assert.equal(initial.earning_window,'30_days');assert.equal(initial.earning_window_days,30);assert.deepEqual(initial.earning_window_options,['15_days','30_days','lifetime']);assert.deepEqual(await save('1',50,'30_days'),initial);
 for(const claims of [jwt(member,sid2),jwt(founder,sid2),jwt(founder,sid,{iss:'https://wrong.supabase.co/auth/v1'}),jwt(founder,sid,{is_anonymous:true})]){await assert.rejects(read(claims));await assert.rejects(save('1',50,'30_days',claims));}
 for(const role of ['anon','service_role']){await assert.rejects(read(jwt(),role));await assert.rejects(save('1',50,'30_days',jwt(),role));}
 for(const [bps,w] of [[0,'30_days'],[10001,'30_days'],[50,'7_days'],[null,'30_days']])await assert.rejects(save('1',bps,w));
 const next=await save('1',60,'15_days');held(next);assert.equal(next.revision,'2');assert.equal(next.earning_window_days,15);assert.equal(next.basis_points,60);await assert.rejects(save('1',50,'lifetime'));assert.deepEqual(await read(),next);
 const last=await save('2',50,'lifetime');held(last);assert.equal(last.revision,'3');assert.equal(last.earning_window_days,null);assert.equal(last.earning_window,'lifetime');
 assert.equal((await db.query('select count(*)::int n from private.invite_recharge_reward_terms_audit_v3')).rows[0].n,2);
 for(const role of ['anon','authenticated','service_role']){const grants=await db.query("select has_table_privilege($1,'private.invite_recharge_reward_terms_v3','SELECT,UPDATE') t,has_table_privilege($1,'private.invite_recharge_reward_terms_audit_v3','SELECT,INSERT') a,has_function_privilege($1,'private.invite_recharge_reward_terms_receipt_v3()','EXECUTE') f",[role]);assert.deepEqual(grants.rows[0],{t:false,a:false,f:false});}
 assert.equal((await db.query('select revision::int revision from private.invite_reference_terms_v2')).rows[0].revision,1);
 assert.equal((await db.query('select basis_points from private.invite_reference_terms_v2')).rows[0].basis_points,20);
 assert.equal((await db.query('select count(*)::int n from public.referrals')).rows[0].n,1);
 assert.equal((await db.query('select coin_delta::int coin_delta from public.wallet_entries')).rows[0].coin_delta,1000);
 assert.equal((await db.query('select count(*)::int n from public.reward_grants')).rows[0].n,0);
 await assert.rejects(db.exec('update private.invite_recharge_reward_terms_v3 set payable=true where singleton'));await assert.rejects(db.exec('update private.invite_recharge_reward_terms_v3 set cutover_at=now() where singleton'));
 await db.exec("update auth.sessions set not_after=now()-interval '1 second' where id='"+sid+"'");await assert.rejects(read());await assert.rejects(save('3',50,'30_days'));
 console.log('PASS',env,'exact selected held terms, Founder/session CAS and rate/window readback, old source/attribution/wallet preserved, no active/payment path');
 }finally{await db.close();}
}
