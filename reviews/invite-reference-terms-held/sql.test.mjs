import {PGlite} from '@electric-sql/pglite';
import assert from 'node:assert/strict';import fs from 'node:fs';
const sql=fs.readFileSync(new URL('./invite-reference-terms-held.sql',import.meta.url),'utf8');
const founder='00000000-0000-0000-0000-000000000001',member='00000000-0000-0000-0000-000000000002',sid='00000000-0000-0000-0000-000000000003',sid2='00000000-0000-0000-0000-000000000004';
for(const [env,ref] of [['staging','supaxsiylqysvzutwjrw'],['production','zspcgyhchaqpiyujyxqp']]){
 const db=new PGlite();await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create schema private;
 create table auth.sessions(id uuid,user_id uuid,not_after timestamptz);insert into auth.sessions values('${sid}','${founder}',null),('${sid2}','${member}',null);
 create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
 create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
 create table private.usd_instant_global_host_environment_v1(singleton boolean,environment text,project_ref text);insert into private.usd_instant_global_host_environment_v1 values(true,'${env}','${ref}');
 create function private.assert_web_runtime_founder_v1() returns uuid language plpgsql stable as $$begin if auth.uid()<>'${founder}'::uuid then raise exception 'FOUNDER_REQUIRED' using errcode='42501';end if;return auth.uid();end$$;
 revoke all on function private.assert_web_runtime_founder_v1() from public,anon,authenticated,service_role;
 `);
 const hash=(await db.query("select md5(pg_get_functiondef('private.assert_web_runtime_founder_v1()'::regprocedure)) h")).rows[0].h;await db.exec(sql.replace('39c254d1b39513ee250dd3d2e1e0e179',hash));
 const jwt=(actor=founder,session=sid,patch={})=>({sub:actor,session_id:session,iss:'https://'+ref+'.supabase.co/auth/v1',role:'authenticated',is_anonymous:false,...patch});
 async function request(role,claims,query,params=[]){await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify(claims)]);await db.exec('set role '+role);try{return (await db.query(query,params)).rows[0].v;}finally{await db.exec('reset role');}}
 const read=(claims=jwt(),role='authenticated')=>request(role,claims,'select public.owner_read_invite_reference_terms_v2() v');
 const save=(rev,w,bps,claims=jwt())=>request('authenticated',claims,'select public.owner_save_invite_reference_terms_v2($1,$2,$3) v',[rev,w,bps]);
 const initial=await read();assert.equal(initial.basis_points,20);assert.equal(initial.earning_window,'30_days');assert.equal(initial.payable,false);assert.equal(initial.activation_available,false);assert.equal(initial.period,'daily');
 assert.deepEqual(initial.earning_window_options,['15_days','30_days','lifetime']);assert.deepEqual(await save('1','30_days',20),initial);
 assert.equal((await request('authenticated',jwt(member,sid2),'select public.read_invite_reference_terms_v2() v')).actor_id,member);
 await assert.rejects(read(jwt(member,sid2)));await assert.rejects(read(jwt(founder,sid2)));await assert.rejects(read(jwt(founder,sid,{iss:'https://wrong.supabase.co/auth/v1'})));await assert.rejects(read(jwt(founder,sid,{is_anonymous:true})));
 await assert.rejects(read(jwt(),'anon'));await assert.rejects(read(jwt(),'service_role'));await assert.rejects(save('1','7_days',20));await assert.rejects(save('1','30_days',0));await assert.rejects(save('1','30_days',10001));
 const next=await save('1','15_days',30);assert.equal(next.revision,'2');assert.equal(next.basis_points,30);assert.equal(next.earning_window,'15_days');assert.equal(next.payable,false);await assert.rejects(save('1','lifetime',20));assert.equal((await read()).revision,'2');
 const last=await save('2','lifetime',20);assert.equal(last.revision,'3');assert.equal(last.earning_window,'lifetime');assert.equal(last.basis_points,20);assert.equal((await db.query('select count(*)::int n from private.invite_reference_terms_audit_v2')).rows[0].n,2);
 await db.exec("update auth.sessions set not_after=now()-interval '1 second' where id='"+sid+"'");await assert.rejects(read());await db.close();console.log('PASS',env,'exact initial terms, authenticated user read, Founder CAS rate/windows; wrong actor/issuer/anonymous/stale/expired/session/grants denied');
}
