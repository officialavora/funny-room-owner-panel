"""Two real SQL clients against the disposable CI fixture only."""
import concurrent.futures,json,os,subprocess,threading

def sql(query,**variables):
 command=['psql','-X','--no-psqlrc','--tuples-only','--no-align','--set=ON_ERROR_STOP=1','--set=VERBOSITY=verbose']
 command += ['--set='+key+'='+value for key,value in variables.items()]
 return subprocess.run(command,input=query,text=True,capture_output=True)

identity=sql('select current_database();')
assert identity.returncode==0 and identity.stdout.strip()=='runtime_controls_contract_test','DISPOSABLE_DATABASE_REQUIRED'
before=sql("select json_build_object('revision',updated_at,'config_hash',md5(config::text),'enabled',enabled) from public.feature_flags where key='room_rocket';")
assert before.returncode==0,before.stderr
snapshot=json.loads(before.stdout);assert snapshot['enabled'] is False
barrier=threading.Barrier(2)

def change():
 barrier.wait()
 return sql("""begin;
select set_config('test.actor','10000000-0000-4000-8000-000000000001',true);
select public.owner_save_web_runtime_control_v1('room_rocket',true,:'revision'::timestamptz,'Concurrent switch test');
commit;
""",revision=snapshot['revision'])

with concurrent.futures.ThreadPoolExecutor(max_workers=2) as executor:
 outcomes=list(executor.map(lambda _:change(),range(2)))
assert sum(result.returncode==0 for result in outcomes)==1,[result.stderr for result in outcomes]
loser=next(result for result in outcomes if result.returncode)
assert '40001' in loser.stderr and 'STALE_RUNTIME_CONTROL' in loser.stderr,loser.stderr
after=sql("""select json_build_object('enabled',enabled,'revision',updated_at,'config_hash',md5(config::text),
'web_audits',(select count(*) from public.audit_log where action='runtime_flag.web_control' and metadata->>'reason'='Concurrent switch test'))
from public.feature_flags where key='room_rocket';""")
assert after.returncode==0,after.stderr
actual=json.loads(after.stdout)
assert actual['enabled'] is True and actual['revision']!=snapshot['revision']
assert actual['config_hash']==snapshot['config_hash'] and actual['web_audits']==1,actual
print(json.dumps({'result':'RUNTIME_CONCURRENT_CAS_PASS','clients':2,'winner':1,'stale_rejected':1,'config_preserved':True,'reasoned_audits':1}))
