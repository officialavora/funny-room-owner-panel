"""Two independent PostgreSQL clients; disposable fixture database only."""
import os,subprocess,concurrent.futures,json
if os.environ.get('PGDATABASE')!='lifecycle_prepare_contract_test':raise SystemExit('DISPOSABLE_DATABASE_REQUIRED')
def sql(s,ok=True):
 p=subprocess.run(['psql','-X','--no-psqlrc','-v','ON_ERROR_STOP=1','-At'],input=s,text=True,capture_output=True,timeout=15)
 if ok and p.returncode:raise AssertionError(p.stderr)
 return p
root="select set_config('test.actor','10000000-0000-4000-8000-000000000001',false);"
def request(entity,req):
 return sql("\\set VERBOSITY verbose\nbegin;set local statement_timeout='5s';"+root+"select public.owner_prepare_entity_lifecycle('room','"+entity+"','archive',null,'Concurrent synthetic reason','"+req+"');select pg_sleep(0.2);commit;",False)
def pair(entities,req):
 sql('select prepare_seed();')
 with concurrent.futures.ThreadPoolExecutor(2) as pool:results=list(pool.map(lambda e:request(e,req),entities))
 return results
r=pair(['3001','3001'],'60000000-0000-4000-8000-000000000001')
assert all(p.returncode==0 for p in r),[p.stderr for p in r]
receipts=[json.loads(next(l for l in p.stdout.splitlines() if l.startswith('{'))) for p in r]
assert len({x['operation_id'] for x in receipts})==1 and sorted(x['idempotent_replay'] for x in receipts)==[False,True]
assert sql('select count(*) from private.owner_operations;select count(*) from audit_log;').stdout.splitlines()==['1','1']
print('PASS two clients / same request and entity: one prepare, one replay, one audit')
r=pair(['3001','3002'],'60000000-0000-4000-8000-000000000002')
assert sum(p.returncode==0 for p in r)==1,[p.stderr for p in r]
failed=next(p for p in r if p.returncode)
assert '22023' in failed.stderr and 'REQUEST_ID_CONFLICT' in failed.stderr,failed.stderr
assert sql('select count(*) from private.owner_operations;select count(*) from audit_log;').stdout.splitlines()==['1','1']
print('PASS two clients / reused key for different entity: one prepare, one conflict, one audit')
