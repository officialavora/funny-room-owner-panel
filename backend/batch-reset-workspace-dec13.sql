DO $guard$ BEGIN IF md5(pg_get_functiondef('public.owner_prepare_safe_reset_v3_batch(text,bigint[],text,text[],text,uuid,integer)'::regprocedure))<>'b87b1426cef995533f62d2416cbf6cb2' THEN RAISE EXCEPTION 'BATCH_RESET_SOURCE_CHANGED';END IF;END $guard$;
ALTER TABLE private.owner_reset_v3_batch_jobs ADD COLUMN request_payload_hash text CHECK(request_payload_hash IS NULL OR request_payload_hash~'^[a-f0-9]{64}$');
CREATE OR REPLACE FUNCTION public.owner_prepare_safe_reset_v3_batch(p_scope_type text, p_selected_public_ids bigint[], p_country_code text, p_categories text[], p_reason text, p_request_id uuid, p_max_targets integer DEFAULT 1000)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); cats text[]; cc text:=upper(btrim(coalesce(p_country_code,''))); job private.owner_reset_v3_batch_jobs%rowtype; rec record; n integer:=0; total_scope integer:=0; eligible integer:=0; excluded integer:=0; combined jsonb:='[]'; h text; blocked boolean:=false; payload_hash text;
begin
 if actor is null or not private.is_founder(actor) then raise exception using errcode='42501',message='FOUNDER_SCOPE_REQUIRED'; end if;
 perform private.require_owner_operation_actor('owner.user.reset.bulk',case when p_scope_type='all' then 'all' else case when p_scope_type='country' then 'country' else 'selected' end end,null);
 if p_scope_type is null or p_scope_type not in ('selected','country','all') then raise exception using errcode='22023',message='BULK_SCOPE_INVALID'; end if;
 if p_scope_type='country' and cc!~'^[A-Z]{2}$' then raise exception using errcode='22023',message='COUNTRY_CODE_INVALID'; end if;
 if p_scope_type='selected' and (cardinality(coalesce(p_selected_public_ids,'{}'::bigint[]))<1 or cardinality(p_selected_public_ids)>p_max_targets) then raise exception using errcode='22023',message='SELECTED_TARGET_COUNT_INVALID'; end if;
 if p_max_targets is null or p_max_targets not between 1 and 1000 or p_request_id is null or char_length(btrim(coalesce(p_reason,''))) not between 5 and 500 then raise exception using errcode='22023',message='BULK_INPUT_INVALID'; end if;
 cats:=private.owner_reset_v3_complete_categories(p_categories);
 payload_hash:=encode(extensions.digest(jsonb_build_object('scope',p_scope_type,'ids',case when p_scope_type='selected' then (select jsonb_agg(x order by x) from(select distinct unnest(p_selected_public_ids)x) normalized) else '[]'::jsonb end,'country',case when p_scope_type='country' then cc else null end,'categories',cats,'reason',btrim(p_reason),'max',p_max_targets)::text,'sha256'),'hex');
 perform pg_advisory_xact_lock(hashtextextended(p_request_id::text,0));
 select * into job from private.owner_reset_v3_batch_jobs where request_id=p_request_id;
 if found then if job.actor_id<>actor then raise exception 'BULK_REQUEST_ACTOR_MISMATCH' using errcode='42501';end if; if job.request_payload_hash is null or job.request_payload_hash<>payload_hash then raise exception 'BULK_REQUEST_CONFLICT_OR_HISTORICAL_RESUME_BY_JOB_ID' using errcode='22023';end if; return jsonb_build_object('job_id',job.id,'status',job.status,'total_scope_count',job.total_scope_count,'eligible_count',job.eligible_count,'target_count',job.target_count,'excluded_count',job.excluded_count,'remaining_scope_count',job.remaining_scope_count,'error_code',case when job.status='blocked' then 'SCOPE_EXCEEDS_SAFE_LIMIT' else null end,'idempotent_replay',true); end if;
 select count(*),count(*) filter(where private.owner_operation_target_is_protected('user',p.public_id::text))
 into total_scope,excluded from public.profiles p where
  (p_scope_type='selected' and p.public_id=any(p_selected_public_ids))
  or (p_scope_type='country' and p.country_code=cc)
  or p_scope_type='all';
 eligible:=total_scope-excluded;
 if total_scope=0 then raise exception using errcode='P0002',message='NO_TARGETS_FOUND'; end if;
 blocked:=p_scope_type in ('country','all') and eligible>p_max_targets;
 insert into private.owner_reset_v3_batch_jobs(request_id,actor_id,scope_type,country_code,categories,reason,status,snapshot_hash,target_count,total_scope_count,eligible_count,remaining_scope_count,excluded_count,request_payload_hash,max_batch_size)
 values(p_request_id,actor,p_scope_type,case when p_scope_type='country' then cc else null end,cats,btrim(p_reason),case when blocked then 'blocked' else 'prepared' end,'pending',case when blocked then 0 else eligible end,total_scope,eligible,case when blocked then eligible else 0 end,excluded,payload_hash,p_max_targets) returning * into job;
 if blocked then
  h:=encode(extensions.digest(convert_to(jsonb_build_object('scope',p_scope_type,'country',job.country_code,'total',total_scope,'eligible',eligible,'excluded',excluded,'max',p_max_targets,'categories',cats)::text,'UTF8'),'sha256'),'hex');
  update private.owner_reset_v3_batch_jobs set snapshot_hash=h where id=job.id returning * into job;
  insert into public.audit_log(actor_id,action,target_type,target_id,before_data,metadata) values(actor,'owner_safe_reset_v3_batch_blocked','reset_batch',job.id::text,jsonb_build_object('scope',p_scope_type,'total_scope_count',total_scope,'eligible_count',eligible,'excluded_count',excluded,'remaining_scope_count',eligible,'safe_limit',p_max_targets),jsonb_build_object('error_code','SCOPE_EXCEEDS_SAFE_LIMIT','categories',cats,'reason',btrim(p_reason)));
  return jsonb_build_object('job_id',job.id,'status','blocked','error_code','SCOPE_EXCEEDS_SAFE_LIMIT','scope_type',p_scope_type,'country_code',job.country_code,'total_scope_count',total_scope,'eligible_count',eligible,'target_count',0,'excluded_count',excluded,'remaining_scope_count',eligible,'safe_limit',p_max_targets,'snapshot_hash',h,'exact_targets','[]'::jsonb,'execution_allowed',false,'idempotent_replay',false,'mutation_executed',false);
 end if;
 for rec in select p.id,p.public_id,private.owner_operation_target_is_protected('user',p.public_id::text) protected from public.profiles p where (p_scope_type='selected' and p.public_id=any(p_selected_public_ids)) or (p_scope_type='country' and p.country_code=cc) or p_scope_type='all' order by p.public_id loop
  n:=n+1;
  if rec.protected then insert into private.owner_reset_v3_batch_targets(job_id,ordinal,target_user_id,target_public_id,protected,status) values(job.id,n,rec.id,rec.public_id,true,'excluded');
  else combined:=private.owner_reset_v3_complete_snapshot(rec.id,rec.public_id); h:=encode(extensions.digest(convert_to(combined::text,'UTF8'),'sha256'),'hex'); insert into private.owner_reset_v3_batch_targets(job_id,ordinal,target_user_id,target_public_id,status,target_snapshot,target_snapshot_hash) values(job.id,n,rec.id,rec.public_id,'pending',combined,h); end if;
 end loop;
 h:=encode(extensions.digest(convert_to((select jsonb_agg(jsonb_build_object('public_id',t.target_public_id,'protected',t.protected,'hash',t.target_snapshot_hash) order by t.ordinal) from private.owner_reset_v3_batch_targets t where t.job_id=job.id)::text,'UTF8'),'sha256'),'hex');
 update private.owner_reset_v3_batch_jobs set snapshot_hash=h,target_count=eligible,total_scope_count=total_scope,eligible_count=eligible,remaining_scope_count=0,excluded_count=excluded where id=job.id returning * into job;
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,metadata) values(actor,'owner_safe_reset_v3_batch_prepared','reset_batch',job.id::text,jsonb_build_object('scope',p_scope_type,'total_scope_count',total_scope,'eligible_count',eligible,'target_count',job.target_count,'excluded_count',excluded,'remaining_scope_count',0,'snapshot_hash',h),jsonb_build_object('categories',cats,'reason',btrim(p_reason)));
 return jsonb_build_object('job_id',job.id,'status','prepared','scope_type',p_scope_type,'country_code',job.country_code,'total_scope_count',total_scope,'eligible_count',eligible,'target_count',job.target_count,'excluded_count',excluded,'remaining_scope_count',0,'snapshot_hash',h,'exact_targets',(select jsonb_agg(jsonb_build_object('public_id',t.target_public_id,'status',t.status) order by t.ordinal) from private.owner_reset_v3_batch_targets t where t.job_id=job.id),'confirmation_required','BULK RESET V3 '||job.id::text,'second_confirmation_required','BULK CONFIRM '||job.id::text,'execution_allowed',true,'idempotent_replay',false,'mutation_executed',false);
end;
$function$
;
CREATE FUNCTION public.owner_load_reset_batch_v2(p_job_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
DECLARE a uuid:=auth.uid();r jsonb;targets jsonb;
BEGIN
 IF a IS NULL OR NOT private.is_founder(a) THEN RAISE EXCEPTION 'FOUNDER_SCOPE_REQUIRED' USING ERRCODE='42501';END IF;
 r:=public.owner_safe_reset_v3_batch_status(p_job_id);
 IF r->>'actor_id'<>a::text THEN RAISE EXCEPTION 'BATCH_ACTOR_MISMATCH' USING ERRCODE='42501';END IF;
 SELECT coalesce(jsonb_agg(x||jsonb_build_object('public_id',x->>'public_id') order by (x->>'ordinal')::integer),'[]') INTO targets FROM jsonb_array_elements(coalesce(nullif(r->'targets','null'::jsonb),'[]'))x;
 RETURN r||jsonb_build_object('job_id',p_job_id,'targets',targets,'confirmation_required','BULK RESET V3 '||p_job_id::text,'second_confirmation_required','BULK CONFIRM '||p_job_id::text);
END $fn$;
CREATE FUNCTION public.owner_list_reset_batches_v2(p_limit integer DEFAULT 50) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
DECLARE a uuid:=auth.uid();items jsonb;
BEGIN
 IF a IS NULL OR NOT private.is_founder(a) THEN RAISE EXCEPTION 'FOUNDER_SCOPE_REQUIRED' USING ERRCODE='42501';END IF;
 IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'BATCH_HISTORY_LIMIT_INVALID' USING ERRCODE='22023';END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc,x.job_id desc),'[]') INTO items FROM(SELECT id job_id,scope_type,country_code,status,target_count,excluded_count,success_count,failure_count,manual_review_count,created_at FROM private.owner_reset_v3_batch_jobs WHERE actor_id=a ORDER BY created_at desc,id desc LIMIT p_limit)x;
 RETURN jsonb_build_object('actor_id',a,'jobs',items);
END $fn$;
REVOKE ALL ON FUNCTION public.owner_load_reset_batch_v2(uuid),public.owner_list_reset_batches_v2(integer) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.owner_load_reset_batch_v2(uuid),public.owner_list_reset_batches_v2(integer) TO authenticated;
NOTIFY pgrst,'reload schema';

