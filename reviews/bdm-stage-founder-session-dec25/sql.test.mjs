import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
const db=new PGlite();
const read=readFileSync(new URL('./guard.sql',import.meta.url),'utf8');
const row=async(s,p=[]) =>(await db.query(s,p)).rows[0];
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002',SID='00000000-0000-4000-8000-000000000003',BAD='00000000-0000-4000-8000-000000000004';
const setup=`
create role anon;create role authenticated;create role service_role;
create schema private;create schema auth;
create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
create table private.admin_roles(user_id uuid,role text,protected bool);
create table private.role_assignments(user_id uuid,role_key text,status text,starts_at timestamptz,expires_at timestamptz);
create table private.role_definitions(role_key text,active bool);
create function private.is_founder(uuid) returns bool language sql stable as $$ select exists(select 1 from private.admin_roles where user_id=$1 and role='owner') $$;
insert into private.admin_roles values('${A}','owner',true),('${B}','owner',false);
insert into auth.sessions values('${SID}','${A}',null),('${BAD}','${B}',null);
create table private.usd_instant_global_host_environment_v1(singleton bool,environment text,project_ref text);
insert into private.usd_instant_global_host_environment_v1 values(true,'staging','supaxsiylqysvzutwjrw');
create table private.bdm_commission_authority_draft_v1(singleton bool,revision bigint,proposed_enabled bool,rate_bps integer,minimum_minor bigint,first_month_waiver bool,rounding text,cadence text,updated_by uuid,updated_at timestamptz);
insert into private.bdm_commission_authority_draft_v1 values(true,1,true,150,500000,true,'floor_cent','monthly',null,'2026-12-23T00:00Z');
create table private.bdm_payable_release_gate_v1(singleton bool,ready bool,revision bigint);
insert into private.bdm_payable_release_gate_v1 values(true,false,1);
create table private.bdm_payable_authority_epochs_v1(environment text);
create table private.bdm_nonposting_policy_epoch_review_v1(environment text);
insert into private.bdm_nonposting_policy_epoch_review_v1 values('staging');
create table public.audit_log(actor_id uuid,action text,target_type text,target_id text,metadata jsonb);
${"CREATE OR REPLACE FUNCTION private.assert_web_runtime_founder_v1()\n RETURNS uuid\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO ''\nAS $function$\ndeclare actor uuid:=auth.uid();\nbegin\n if actor is null or auth.jwt()->>'is_anonymous'='true'\n or private.is_founder(actor) is distinct from true then\n  raise exception 'FOUNDER_REQUIRED' using errcode='42501';\n end if;\n -- Stage's legacy founder helper omits start/definition checks. Narrow this new\n -- web entry identically on both projects without changing legacy authority APIs.\n if not exists(select 1 from private.admin_roles a where a.user_id=actor and a.role='owner' and a.protected)\n and not exists(select 1 from private.role_assignments a join private.role_definitions d on d.role_key=a.role_key and d.active\n  where a.user_id=actor and a.role_key='root_founder' and a.status in ('active','temporary')\n   and (a.starts_at is null or a.starts_at<=now()) and (a.expires_at is null or a.expires_at>now())) then\n  raise exception 'FOUNDER_REQUIRED' using errcode='42501';\n end if;\n return actor;\nend $function$\n"};${"CREATE OR REPLACE FUNCTION private.bdm_panel_founder_v1(p_env text)\n RETURNS uuid\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO ''\nAS $function$\ndeclare a uuid:=private.assert_web_runtime_founder_v1();p text;\nbegin\n select e.project_ref into p from private.usd_instant_global_host_environment_v1 e where e.singleton and e.environment=p_env;\n if p is null or auth.jwt()->>'iss' is distinct from ('https://'||p||'.supabase.co/auth/v1')\n then raise exception 'Team editor environment mismatch' using errcode='42501'; end if;\n return a;\nend $function$\n"};${"CREATE OR REPLACE FUNCTION public.owner_load_bdm_commission_authority_draft_v1()\n RETURNS jsonb\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO ''\nAS $function$\nDECLARE a uuid:=auth.uid(); d private.bdm_commission_authority_draft_v1%rowtype;\nBEGIN\n IF a IS NULL OR NOT coalesce(private.is_founder(a),false) THEN RAISE EXCEPTION 'Founder required' USING ERRCODE='42501';END IF;\n SELECT * INTO STRICT d FROM private.bdm_commission_authority_draft_v1 WHERE singleton;\n RETURN jsonb_build_object('actor_id',a,'state','draft_only','release_enabled',false,'timezone','Asia/Riyadh','role','bd_leader','draft',to_jsonb(d)-'singleton');\nEND $function$\n"};${"CREATE OR REPLACE FUNCTION public.owner_save_bdm_commission_authority_draft_v1(p_expected_revision bigint, p_enabled boolean, p_rate_bps integer, p_minimum_minor bigint, p_first_month_waiver boolean, p_reason text)\n RETURNS jsonb\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO ''\nAS $function$\nDECLARE a uuid:=auth.uid(); old_r private.bdm_commission_authority_draft_v1%rowtype; new_r private.bdm_commission_authority_draft_v1%rowtype;\nBEGIN\n IF a IS NULL OR NOT coalesce(private.is_founder(a),false) THEN RAISE EXCEPTION 'Founder required' USING ERRCODE='42501';END IF;\n IF p_expected_revision IS NULL OR p_expected_revision<1 OR p_enabled IS NULL OR p_rate_bps IS NULL OR p_rate_bps NOT BETWEEN 0 AND 2000 OR p_minimum_minor IS NULL OR p_minimum_minor NOT BETWEEN 0 AND 900000000000000 OR p_first_month_waiver IS NULL OR p_reason IS NULL OR length(btrim(p_reason)) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'Invalid BDM commission proposal';END IF;\n SELECT * INTO STRICT old_r FROM private.bdm_commission_authority_draft_v1 WHERE singleton FOR UPDATE;\n IF old_r.revision<>p_expected_revision THEN RAISE EXCEPTION 'BDM proposal revision changed; refresh' USING ERRCODE='40001';END IF;\n UPDATE private.bdm_commission_authority_draft_v1 SET revision=revision+1,proposed_enabled=p_enabled,rate_bps=p_rate_bps,minimum_minor=p_minimum_minor,first_month_waiver=p_first_month_waiver,updated_by=a,updated_at=clock_timestamp() WHERE singleton RETURNING * INTO STRICT new_r;\n INSERT INTO public.audit_log(actor_id,action,target_type,target_id,metadata) VALUES(a,'bdm.commission_authority_draft_saved','policy','bdm_commission_authority_v1',jsonb_build_object('before',to_jsonb(old_r),'after',to_jsonb(new_r),'release_enabled',false,'reason',btrim(p_reason)));\n RETURN public.owner_load_bdm_commission_authority_draft_v1();\nEND $function$\n"};
create function public.owner_publish_bdm_commission_authority_v1(text,bigint,bigint,date,text,text) returns jsonb language sql as $$ select '{"held":true}'::jsonb $$;
create function public.owner_read_bdm_review_readiness_v1(text) returns jsonb language sql as $$ select '{}'::jsonb $$;
create function public.owner_prepare_bdm_review_epoch_v1(text,bigint,bigint,date,text,text) returns jsonb language sql as $$ select '{}'::jsonb $$;
revoke all on function public.owner_load_bdm_commission_authority_draft_v1(),public.owner_save_bdm_commission_authority_draft_v1(bigint,boolean,integer,bigint,boolean,text) from public,anon;
grant execute on function public.owner_load_bdm_commission_authority_draft_v1(),public.owner_save_bdm_commission_authority_draft_v1(bigint,boolean,integer,bigint,boolean,text) to authenticated,service_role;
`;
await db.exec(setup);
try{
 let migration=read;
 const pins=[
 ['39c254d1b39513ee250dd3d2e1e0e179','private.assert_web_runtime_founder_v1()',true],
 ['c0009553149e120d5eecf42d7b44cc04','private.bdm_panel_founder_v1(text)',true],
 ['b157b4aeae40b5df5a103b48eea7ca25','public.owner_load_bdm_commission_authority_draft_v1()',true],
 ['bc9d16ad1f3fdea2ebb81fd386303269','public.owner_save_bdm_commission_authority_draft_v1(bigint,boolean,integer,bigint,boolean,text)',true],
 ['9d010fd9e579d703c7dc3590504cf9f2','public.owner_publish_bdm_commission_authority_v1(text,bigint,bigint,date,text,text)',false],
 ['08232ecce2c2b39799c08851fc445540','public.owner_read_bdm_review_readiness_v1(text)',false],
 ['fa5f353e9fe8a50daf35e985dc760d41','public.owner_prepare_bdm_review_epoch_v1(text,bigint,bigint,date,text,text)',false]];
 for(const [old,name,exact] of pins){const h=(await row("select md5(pg_get_functiondef('"+name+"'::regprocedure)) h")).h;if(exact)assert.equal(h,old);assert.ok(migration.includes(old));migration=migration.replaceAll(old,h)}
 const digest=async(table)=>(await row('select md5(to_jsonb(x)::text) h from '+table+' x')).h;
 const draft=await digest('private.bdm_commission_authority_draft_v1'),gate=await digest('private.bdm_payable_release_gate_v1');
 migration=migration.replaceAll('0389cf445945b8cad0bb68268327d00f',draft).replaceAll('c96f021acfdda761836733a2eea86f02',gate);
 await db.exec(migration);
 assert.equal(await digest('private.bdm_commission_authority_draft_v1'),draft);assert.equal(await digest('private.bdm_payable_release_gate_v1'),gate);
 const good={sub:A,iss:'https://supaxsiylqysvzutwjrw.supabase.co/auth/v1',role:'authenticated',is_anonymous:false,session_id:SID,exp:Math.floor(Date.now()/1000)+3600};
 const claims=async(c)=>{await row("select set_config('request.jwt.claims',$1,false) x",[JSON.stringify(c)])};
 const get=async()=> (await row('select public.owner_load_bdm_commission_authority_draft_v1() r')).r;
 const save=async(rev)=> (await row("select public.owner_save_bdm_commission_authority_draft_v1($1,true,150,500000,true,'synthetic unchanged proposal') r",[rev])).r;
 for(const role of ['anon','service_role']){await claims({...good,role});await db.exec('set role '+role);await assert.rejects(get(),/permission denied/);await assert.rejects(save(1),/permission denied/);await db.exec('reset role')}
 await claims(good);await db.exec('set role authenticated');const r=await get();assert.equal(r.scope_contract,'bdm-draft-founder-session-held-v1');assert.equal(r.environment,'staging');assert.equal(r.gate_ready,false);assert.equal(r.gate_revision,1);assert.equal(r.authority_epoch_count,0);assert.equal(r.draft.revision,1);
 for(const bad of [{...good,iss:'https://zspcgyhchaqpiyujyxqp.supabase.co/auth/v1'},{...good,role:'service_role'},{...good,is_anonymous:true},{...good,is_anonymous:null},{...good,session_id:BAD},{...good,session_id:undefined},{...good,exp:1},{...good,sub:B,session_id:BAD},{...good,sub:undefined}]){
  await claims(bad);await assert.rejects(get(),/FOUNDER_REQUIRED|environment mismatch|BDM_FOUNDER_SESSION_REQUIRED/);await assert.rejects(save(1),/FOUNDER_REQUIRED|environment mismatch|BDM_FOUNDER_SESSION_REQUIRED/);}
 await claims(good);const ok=await save(1);assert.equal(ok.draft.revision,2);assert.equal(ok.gate_ready,false);assert.equal(ok.draft.rate_bps,150);await assert.rejects(save(1),/revision changed/);
 await db.exec('reset role');await db.exec("update auth.sessions set not_after='2000-01-01T00:00Z' where id='"+SID+"'");await db.exec('set role authenticated');await assert.rejects(get(),/BDM_FOUNDER_SESSION_REQUIRED/);await db.exec('reset role');
 assert.equal((await row("select count(*)::int n from public.audit_log")).n,1);assert.equal(await digest('private.bdm_payable_release_gate_v1'),gate);assert.equal((await row("select count(*)::int n from private.bdm_payable_authority_epochs_v1")).n,0);
 console.log('PASS Stage strict Founder draft guard, exact migration preserved old draft and held gate, authorized synthetic CAS only, wrong role/issuer/actor/session/expiry/legacy Founder denied, no payment or publication.');
}finally{await db.close()}
