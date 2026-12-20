import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(new URL('./operational-readiness/package.json',import.meta.url)),{PGlite}=require('@electric-sql/pglite');
test('target-bound Founder readiness SQL runs read-only against isolated PostgreSQL fixtures',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`create role anon;create role authenticated;create schema auth;create schema private;
   create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('fixture.jwt',true),''),'{}')::jsonb $$;
   create function private.assert_web_runtime_founder_v1() returns uuid language plpgsql stable as $$begin if current_setting('fixture.owner',true) is distinct from 'yes' then raise exception 'Founder required' using errcode='42501';end if;return '11111111-1111-4111-8111-111111111111'::uuid;end$$;
   create table private.room_shared_music_settings_v1(singleton boolean,enabled boolean,revision integer);
   insert into private.room_shared_music_settings_v1 values(true,true,4);
   create table private.usd_instant_salary_gate_v1(singleton boolean,admitted boolean,panel_enabled boolean);
   insert into private.usd_instant_salary_gate_v1 values(true,false,true);
   create table private.usd_payroll_release_gate_v2(singleton boolean,ready boolean,panel_enabled boolean);
   insert into private.usd_payroll_release_gate_v2 values(true,false,false);
   create table private.usd_payroll_advance_gate_v1(singleton boolean,ready boolean,panel_enabled boolean);
   insert into private.usd_payroll_advance_gate_v1 values(true,false,false);
   create table private.usd_merchant_withdrawal_policy_v1(singleton boolean,enabled boolean,revision bigint);
   insert into private.usd_merchant_withdrawal_policy_v1 values(true,false,0);
   create function public.owner_read_usd_salary_schedule_drafts_v2() returns jsonb language sql stable as $$select '{"activates_payroll":false,"drafts":[]}'::jsonb$$;
   select set_config('fixture.owner','yes',false);select set_config('fixture.jwt','{"iss":"https://supaxsiylqysvzutwjrw.supabase.co/auth/v1"}',false);`);
  await db.exec(await readFile(new URL('../backend/operational-readiness-staging-dec20.sql',import.meta.url),'utf8'));
  const call=async env=>(await db.query('select public.owner_read_operational_readiness_v1($1) as result',[env])).rows[0].result;
  const r=await call('staging');assert.equal(r.environment,'staging');assert.equal(r.project_ref,'supaxsiylqysvzutwjrw');assert.equal(r.runtime_certified,false);assert.equal(r.checks.length,8);
  const byKey=Object.fromEntries(r.checks.map(x=>[x.key,x]));assert.equal(byKey.shared_music.enabled,true);assert.equal(byKey.shared_music.control,'sharedMusic');assert.equal(byKey.usd_instant_salary.enabled,true);assert.equal(byKey.usd_instant_salary.admission,'held');assert.equal(byKey.guest_mic.installed,false);assert.equal(byKey.usd_advance.installed,false);assert.equal(byKey.usd_company_withdrawal.installed,false);assert.match(byKey.usd_schedule.detail,/draft-only/);
  await assert.rejects(call('production'),/target mismatch/);
  await db.exec(`select set_config('fixture.jwt','{"iss":"https://zspcgyhchaqpiyujyxqp.supabase.co/auth/v1"}',false);`);await assert.rejects(call('staging'),/target mismatch/);
  await db.exec(`select set_config('fixture.jwt','{"iss":"https://supaxsiylqysvzutwjrw.supabase.co/auth/v1"}',false);select set_config('fixture.owner','no',false);`);await assert.rejects(call('staging'),/Founder required/);
  await db.exec(`select set_config('fixture.owner','yes',false);set role anon;`);await assert.rejects(call('staging'),/permission denied/);await db.exec('reset role;set role authenticated;');assert.equal((await call('staging')).actor_id,'11111111-1111-4111-8111-111111111111');await db.exec('reset role;');
  assert.deepEqual((await db.query('select * from private.room_shared_music_settings_v1')).rows,[{singleton:true,enabled:true,revision:4}]);assert.deepEqual((await db.query('select * from private.usd_instant_salary_gate_v1')).rows,[{singleton:true,admitted:false,panel_enabled:true}]);
  // The same prepared SQL is deployed per environment and rejects a cross-target caller.
  await db.exec(await readFile(new URL('../backend/operational-readiness-production-dec20.sql',import.meta.url),'utf8'));
  await assert.rejects(call('staging'),/target mismatch/);await db.exec(`select set_config('fixture.jwt','{"iss":"https://zspcgyhchaqpiyujyxqp.supabase.co/auth/v1"}',false);`);assert.equal((await call('production')).environment,'production');
 }finally{await db.close();}
});
