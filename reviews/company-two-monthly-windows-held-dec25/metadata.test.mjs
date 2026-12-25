import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
const original=fs.readFileSync(new URL('./metadata.sql',import.meta.url),'utf8');
const db=new PGlite();
const founder='123e4567-e89b-42d3-a456-426614174000',member='123e4567-e89b-42d3-a456-426614174001',inactive='123e4567-e89b-42d3-a456-426614174002',sid='123e4567-e89b-42d3-a456-426614174003',sid2='123e4567-e89b-42d3-a456-426614174004',memberSid='123e4567-e89b-42d3-a456-426614174005',expiredSid='123e4567-e89b-42d3-a456-426614174006',inactiveSid='123e4567-e89b-42d3-a456-426614174007';
const stage='https://supaxsiylqysvzutwjrw.supabase.co/auth/v1';
const founderStub="CREATE OR REPLACE FUNCTION private.assert_web_runtime_founder_v1() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT CASE WHEN auth.uid() IN ('"+founder+"'::uuid,'"+inactive+"'::uuid) THEN auth.uid() ELSE NULL END $$";
await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role;CREATE SCHEMA private;CREATE SCHEMA auth;
CREATE TABLE public.profiles(id uuid PRIMARY KEY,status text);CREATE TABLE auth.sessions(id uuid PRIMARY KEY,user_id uuid,not_after timestamptz);
CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS $$ SELECT coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(auth.jwt()->>'sub','')::uuid $$;
CREATE TABLE private.usd_instant_global_host_environment_v1(singleton boolean,environment text,project_ref text);
INSERT INTO private.usd_instant_global_host_environment_v1 VALUES(true,'staging','supaxsiylqysvzutwjrw');
CREATE TABLE private.usd_company_withdrawal_policy_v1(singleton boolean,revision bigint,request_enabled boolean,request_admitted boolean,settlement_enabled boolean,settlement_admitted boolean,minimum_minor bigint,maximum_minor bigint,fee_bps integer);
INSERT INTO private.usd_company_withdrawal_policy_v1 VALUES(true,1,false,false,false,false,10000,900000000000000,500);
CREATE TABLE private.usd_request_access_rule_v1(route text PRIMARY KEY,revision bigint,open_for_requests boolean,starts_on date,ends_on date,day_from integer,day_through integer,opens_at time,closes_at time,monthly_max integer);
INSERT INTO private.usd_request_access_rule_v1 VALUES('company_usd',0,true,NULL,NULL,NULL,NULL,NULL,NULL,NULL),('advance_salary',0,true,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
CREATE TABLE private.usd_company_withdrawal_request_v1(id uuid PRIMARY KEY,status text);
CREATE TABLE private.usd_company_withdrawal_payment_v1(request_id uuid PRIMARY KEY);
INSERT INTO private.usd_company_withdrawal_request_v1 VALUES('123e4567-e89b-42d3-a456-426614174009','historical synthetic'); 
INSERT INTO private.usd_company_withdrawal_payment_v1 VALUES('123e4567-e89b-42d3-a456-426614174009');
INSERT INTO public.profiles VALUES('${founder}','active'),('${member}','active'),('${inactive}','inactive');
INSERT INTO auth.sessions VALUES('${sid}','${founder}',clock_timestamp()+interval '1 day'),('${sid2}','${founder}',clock_timestamp()+interval '1 day'),('${memberSid}','${member}',clock_timestamp()+interval '1 day'),('${expiredSid}','${founder}',clock_timestamp()-interval '1 day'),('${inactiveSid}','${inactive}',clock_timestamp()+interval '1 day');
GRANT USAGE ON SCHEMA public TO authenticated,anon,service_role;
${founderStub};
CREATE FUNCTION private.assert_usd_request_window_v1(text,uuid,timestamptz) RETURNS void LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'legacy mutation path must not run';END $$;
CREATE FUNCTION public.owner_load_usd_request_window_v1(text) RETURNS jsonb LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'legacy loader must not run';END $$;
CREATE FUNCTION public.owner_save_usd_request_window_v1(text,bigint,boolean,date,date,integer,integer,time,time,integer,text) RETURNS jsonb LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'legacy mutation path must not run';END $$;
CREATE FUNCTION public.request_company_usd_withdrawal_v1(uuid,bigint,bigint,text,text,text) RETURNS jsonb LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'legacy mutation path must not run';END $$;
CREATE FUNCTION public.request_company_usd_withdrawal_v1(uuid,bigint,bigint,text,text,text,uuid) RETURNS jsonb LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'legacy mutation path must not run';END $$;
CREATE FUNCTION public.owner_review_company_usd_withdrawal_v1(uuid,uuid,bigint,text,text,text,bigint,text,boolean) RETURNS jsonb LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'legacy mutation path must not run';END $$;`);
const pins=[
 ['private.assert_web_runtime_founder_v1()','39c254d1b39513ee250dd3d2e1e0e179'],
 ['private.assert_usd_request_window_v1(text,uuid,timestamp with time zone)','2ab78f1aa16a82e69c1986a8fae2c846'],
 ['public.owner_load_usd_request_window_v1(text)','23812cb07be08da01927d54e0c81306f'],
 ['public.owner_save_usd_request_window_v1(text,bigint,boolean,date,date,integer,integer,time without time zone,time without time zone,integer,text)','1b9ebe3ccf494795b0d2dfd9d514e05b'],
 ['public.request_company_usd_withdrawal_v1(uuid,bigint,bigint,text,text,text)','05f04d401c7d44f9e2a42e46c97913e7'],
 ['public.request_company_usd_withdrawal_v1(uuid,bigint,bigint,text,text,text,uuid)','b7c7659fb97ab568c23b943c4db247d7'],
 ['public.owner_review_company_usd_withdrawal_v1(uuid,uuid,bigint,text,text,text,bigint,text,boolean)','cda44315cfedfda19e14d22cc77ef7ce']
];
const one=async(q,args=[])=>{const r=await db.query(q,args);return Object.values(r.rows[0])[0]};
const fingerprint=async(sig)=>one('SELECT md5(pg_get_functiondef(to_regprocedure($1)))',[sig]);
const snapshot=async()=>one("SELECT jsonb_build_object('policy',(SELECT to_jsonb(p) FROM private.usd_company_withdrawal_policy_v1 p),'rules',(SELECT jsonb_agg(to_jsonb(r) ORDER BY route) FROM private.usd_request_access_rule_v1 r),'requests',(SELECT jsonb_agg(to_jsonb(r)) FROM private.usd_company_withdrawal_request_v1 r),'payments',(SELECT jsonb_agg(to_jsonb(r)) FROM private.usd_company_withdrawal_payment_v1 r))");
const oldSnapshot=await snapshot();
let testSql=original;const oldHashes=[];
for(const [sig,realHash] of pins){const stubHash=await fingerprint(sig);assert(stubHash&&stubHash!==realHash);assert(testSql.includes(realHash));testSql=testSql.replaceAll(realHash,stubHash);oldHashes.push(stubHash);}
// IMPORTANT: only synthetic donor MD5s substituted for isolated fixture stubs. Live SQL remains byte-exact and exact actual server hashes must separately be verified. The entire candidate DDL/body/postcondition otherwise unchanged.
let passed=0;function ok(condition,label){assert(condition,label);passed++}function eq(a,b,label){assert.deepEqual(a,b,label);passed++}
async function deny(fn,label){await assert.rejects(fn,label);passed++}
const draftExists=()=>one("SELECT to_regclass('private.company_two_monthly_windows_draft_v1') IS NOT NULL");
await db.exec("UPDATE private.usd_instant_global_host_environment_v1 SET environment='production'");
await deny(()=>db.exec(testSql),'wrong environment');await db.exec('ROLLBACK');eq(await draftExists(),false,'wrong lane no table');
await db.exec("UPDATE private.usd_instant_global_host_environment_v1 SET environment='staging'");
await db.exec("CREATE OR REPLACE FUNCTION private.assert_web_runtime_founder_v1() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULL::uuid $$");
await deny(()=>db.exec(testSql),'wrong immutable donor');await db.exec('ROLLBACK');eq(await draftExists(),false,'wrong donor no table');
await db.exec(founderStub);
await db.exec("UPDATE private.usd_request_access_rule_v1 SET monthly_max=2 WHERE route='company_usd'");
await deny(()=>db.exec(testSql),'nonidentical legacy setting');await db.exec('ROLLBACK');eq(await draftExists(),false,'no replacement');
await db.exec("UPDATE private.usd_request_access_rule_v1 SET monthly_max=NULL WHERE route='company_usd'");
await db.exec(testSql);ok(await draftExists(),'held installs');eq(await snapshot(),oldSnapshot,'exact old rows unchanged install');
const read=()=>one('SELECT public.owner_load_company_two_windows_draft_v1()');
const preview=(rev,at)=>one('SELECT public.owner_preview_company_two_windows_draft_v1($1,$2::timestamptz)',[rev,at]);
const save=(rev,id,config,reason='Verified draft only')=>one('SELECT public.owner_save_company_two_windows_draft_v1($1,$2::uuid,$3::jsonb,$4)',[rev,id,config===null?null:JSON.stringify(config),reason]);
const command=n=>'123e4567-e89b-42d3-a456-'+String(n).padStart(12,'0');
const claims=(over={})=>({sub:founder,iss:stage,role:'authenticated',is_anonymous:false,session_id:sid,exp:Math.floor(Date.now()/1000)+3600,...over});
async function actor(over={},role='authenticated'){await db.exec('RESET ROLE');await db.query("SELECT set_config('request.jwt.claims',$1,false)",[JSON.stringify(claims(over))]);await db.exec('SET ROLE '+role)}
await actor();let r=await read();eq(r.revision,'1','initial revision');eq(r.config,null,'unconfigured no guessed dates');eq(r.configured,false,'unconfigured false');eq(r.applies_to_requests,false,'no request use');eq(r.activates_withdrawals,false,'no activation');eq(r.current_policy.minimum_minor,'10000','$100');eq(r.current_policy.fee_bps,500,'5%');eq(r.existing_single_rule.monthly_max,null,'no invented count');eq((await preview(1,'2027-01-01T00:00:00Z')).preview.would_match,false,'unconfigured preview');
const config={short_month_rule:'clamp_to_last_day',windows:[{day_from:1,day_through:3,opens_at:null,closes_at:null},{day_from:25,day_through:31,opens_at:'09:00',closes_at:'17:00'}]};
const rejectConfig={short_month_rule:'reject_nonexistent',windows:[{day_from:1,day_through:3,opens_at:null,closes_at:null},{day_from:25,day_through:28,opens_at:null,closes_at:null}]};
await db.exec('RESET ROLE');
const validConfig=x=>one('SELECT private.company_two_monthly_windows_valid_v1($1::jsonb)',[x===null?null:JSON.stringify(x)]);
ok(await validConfig(null),'SQL null unconfigured');ok(await validConfig(config),'clamp valid');ok(await validConfig(rejectConfig),'reject short month valid');
for(const bad of [[],{},true,{...config,x:1},{...config,short_month_rule:'guess'},{...config,windows:[{}]},{...config,windows:[[],config.windows[1]]},{...config,windows:[{...config.windows[0],day_from:'1'},config.windows[1]]},{...config,short_month_rule:'reject_nonexistent'},{...config,windows:[{day_from:27,day_through:28,opens_at:null,closes_at:null},{...config.windows[1],day_from:29}]},{...config,windows:[{...config.windows[0],day_through:25},config.windows[1]]},{...config,windows:[config.windows[0],{...config.windows[1],opens_at:'17:00'}]},{...config,windows:[config.windows[0],{...config.windows[1],opens_at:null}]},{...config,windows:[config.windows[0],{...config.windows[1],opens_at:'24:00'}]}])eq(await validConfig(bad),false,'invalid config');
await actor();r=await save(1,command(1),config);eq(r.revision,'2','saved draft rev2');eq(r.config,config,'exact config');eq(r.draft_changed,true,'changed');eq(r.moves_money,false,'no funds');eq(r.activates_withdrawals,false,'no activation');eq(await save(1,command(1),config),r,'exact idempotent replay');
await deny(()=>save(1,command(1),rejectConfig),'duplicate request diff');await deny(()=>save(1,command(2),rejectConfig),'stale revision');await deny(()=>save(2,command(2),{...config,windows:[{...config.windows[0],day_through:29},config.windows[1]]}),'overlap');
for(const [at,match,index,days] of [['2026-12-31T20:59:59Z',false,null,31],['2026-12-31T21:00:00Z',true,1,31],['2027-01-03T21:00:00Z',false,null,31],['2027-02-28T05:59:59Z',false,null,28],['2027-02-28T06:00:00Z',true,2,28],['2027-02-28T13:59:59Z',true,2,28],['2027-02-28T14:00:00Z',false,null,28],['2028-02-29T06:00:00Z',true,2,29],['2027-04-30T06:00:00Z',true,2,30],['2027-03-31T06:00:00Z',true,2,31]]){const p=(await preview(2,at)).preview;eq(p.would_match,match,'Riyadh boundary '+at);eq(p.window_index,index,'window '+at);eq(p.month_days,days,'actual month '+at);eq(p.applies_to_requests,false,'preview not authority')}
await deny(()=>preview(1,'2027-02-28T06:00:00Z'),'stale preview');await deny(()=>preview(2,'infinity'),'infinite timestamp');
await actor({session_id:sid2});await deny(()=>save(1,command(1),config),'same actor new session cannot replay command');await actor();eq((await save(2,command(3),config)).draft_changed,false,'unchanged draft command');eq((await read()).revision,'2','unchanged revision');
for(const bad of [{sub:member,session_id:memberSid},{sub:inactive,session_id:inactiveSid},{iss:'https://zspcgyhchaqpiyujyxqp.supabase.co/auth/v1'},{role:'anon'},{is_anonymous:true},{exp:1},{session_id:memberSid},{session_id:expiredSid},{session_id:'garbage'},{session_id:'123e4567-e89b-42d3-a456-426614174099'}]){await actor(bad);await deny(read,'wrong role/issuer/actor/session read');await deny(()=>save(2,command(4),null),'wrong role/issuer/actor/session save')}
for(const role of ['anon','service_role']){await actor({},role);await deny(read,'role denied');await deny(()=>save(2,command(4),null),'role write denied')}
await actor();await deny(()=>one('SELECT count(*) FROM private.company_two_monthly_windows_draft_v1'),'authenticated direct row read denied');await deny(()=>one('SELECT private.company_two_monthly_windows_valid_v1(NULL)'),'private helper denied');
r=await save(2,command(4),null);eq(r.revision,'3','explicit clear draft');eq(r.configured,false,'clear draft no activation');
await db.exec('RESET ROLE');eq(await snapshot(),oldSnapshot,'old rule, policy, request and payment byte-equivalent aggregate');eq(await one('SELECT count(*)::int FROM private.company_two_monthly_windows_command_v1'),3,'three unique successful commands only');
for(let i=0;i<pins.length;i++)eq(await fingerprint(pins[i][0]),oldHashes[i],'old function immutable '+pins[i][0]);
ok(await one("SELECT count(*)=2 AND bool_and(c.relrowsecurity) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='private' AND c.relname IN ('company_two_monthly_windows_draft_v1','company_two_monthly_windows_command_v1')"),'both draft tables RLS');
await db.close();console.log('PASS '+passed+' isolated Stage held assertions; real SQL immutable except synthetic donor MD5 substitution; zero real balances, requests, payments or deployments.');
