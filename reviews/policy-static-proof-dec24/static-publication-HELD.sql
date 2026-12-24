-- HELD / REVIEW ONLY. No producer credential or route is granted. No live migration.
-- Production-only static first slice: policy-tips. Directory owns add/remove; dynamic
-- continues existing source. Static edits only if same visibility + section proof epoch.
begin;
do $guard$ begin
 if not exists(select 1 from pg_constraint where conrelid='private.policy_publication_proofs_v1'::regclass and conname='policy_publication_proofs_v1_source_kind_check' and pg_get_constraintdef(oid)='CHECK ((source_kind = ANY (ARRAY[''directory''::text, ''verified_public_projection''::text])))') then raise exception 'STATIC_PROOF_PREIMAGE_MISMATCH';end if;
 if md5(pg_get_functiondef('private.record_verified_policy_publication_v1(text,bigint,text,text,text,uuid,uuid)'::regprocedure))<>'cce6d516daa4d499140c2852ec29928f' then raise exception 'STATIC_RECORDER_PREIMAGE_MISMATCH';end if;
 if not exists(select 1 from private.usd_instant_global_host_environment_v1 where singleton and environment='production' and project_ref='zspcgyhchaqpiyujyxqp') then raise exception 'STATIC_ENVIRONMENT_MISMATCH';end if;
 if exists(select 1 from private.policy_change_notice_control_v1 where singleton and (enabled or qualified)) then raise exception 'STATIC_NOTICE_GATE_MUST_REMAIN_OFF';end if;
end $guard$;
alter table private.policy_publication_proofs_v1 drop constraint policy_publication_proofs_v1_source_kind_check;
alter table private.policy_publication_proofs_v1 add constraint policy_publication_proofs_v1_source_kind_check check(source_kind in('directory','verified_public_projection','verified_static_artifact'));
-- This table is written ONLY by the future trusted producer/verifier via private service authority.
-- No exposed owner or client function accepts URL, source_commit, digest, artifact bytes or proof.
create table private.policy_static_verified_artifacts_v1(
 request_id uuid primary key, actor uuid not null, session_id uuid not null, approval_id uuid not null unique,
 section text not null check(section='policy-tips'), source_commit text not null check(source_commit~'^[0-9a-f]{40}$'),
 artifact_sha256 text not null check(artifact_sha256~'^[0-9a-f]{64}$'), manifest_sha256 text not null check(manifest_sha256~'^[0-9a-f]{64}$'), section_digest text not null check(section_digest~'^[0-9a-f]{64}$'),
 expected_revision bigint not null check(expected_revision>=0), visibility_revision bigint not null check(visibility_revision>0), section_proof_revision bigint not null check(section_proof_revision>=0),
 published_at timestamptz not null, verified_at timestamptz not null, expires_at timestamptz not null,
 check(isfinite(published_at) and isfinite(verified_at) and isfinite(expires_at) and verified_at>=published_at and expires_at>verified_at and expires_at<=verified_at+interval '2 minutes')
);
create table private.policy_static_publication_state_v1(section text primary key check(section='policy-tips'), state_revision bigint not null check(state_revision>0), section_digest text not null check(section_digest~'^[0-9a-f]{64}$'), visibility_revision bigint not null, section_proof_revision bigint not null, recorded_at timestamptz not null default clock_timestamp());
create table private.policy_static_publication_requests_v1(request_id uuid primary key, actor uuid not null, session_id uuid not null, result jsonb not null);
alter table private.policy_static_verified_artifacts_v1 enable row level security;
alter table private.policy_static_publication_state_v1 enable row level security;
alter table private.policy_static_publication_requests_v1 enable row level security;
revoke all on private.policy_static_verified_artifacts_v1,private.policy_static_publication_state_v1,private.policy_static_publication_requests_v1 from PUBLIC,anon,authenticated,service_role;
-- Private function only: later a protected adapter can expose an explicit Founder
-- action after admission. No public RPC, no grants, no producer ingest function.
create function private.finalize_verified_static_policy_v1(p_request_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $fn$
declare a uuid;sid uuid;c private.policy_change_notice_control_v1%rowtype;v jsonb;proof private.policy_static_verified_artifacts_v1%rowtype;old private.policy_static_publication_state_v1%rowtype;q private.policy_static_publication_requests_v1%rowtype;current_proof bigint;rev bigint;result jsonb;verified_now timestamptz;
begin
 perform public.owner_load_policy_change_notice_control_v1();
 a:=auth.uid();sid:=(auth.jwt()->>'session_id')::uuid;
 if a is null or sid is null or p_request_id is null then raise exception 'STATIC_FOUNDER_SESSION_REQUIRED';end if;
 perform pg_advisory_xact_lock(hashtextextended('policy-publication:policy-tips',0));
 perform pg_advisory_xact_lock(hashtextextended('policy-publication-request:'||p_request_id::text,0));
 select * into strict c from private.policy_change_notice_control_v1 where singleton for share;
 if not c.enabled or not c.qualified then return jsonb_build_object('state','held_gate_off');end if;
 select * into q from private.policy_static_publication_requests_v1 where request_id=p_request_id;
 if found then if (q.actor,q.session_id) is distinct from (a,sid) then raise exception 'STATIC_REQUEST_CONFLICT';end if;return q.result;end if;
 if exists(select 1 from private.policy_publication_events_v1 where request_id=p_request_id) or exists(select 1 from private.policy_dynamic_publication_requests_v1 where request_id=p_request_id) then raise exception 'STATIC_REQUEST_CONFLICT';end if;
 select * into proof from private.policy_static_verified_artifacts_v1 where request_id=p_request_id;
 verified_now:=clock_timestamp();
 if not found or (proof.actor,proof.session_id) is distinct from(a,sid) or proof.expires_at<=verified_now or proof.verified_at>verified_now or proof.published_at<c.enabled_from then raise exception 'STATIC_VERIFIED_ARTIFACT_REQUIRED';end if;
 perform 1 from private.public_site_visibility_v1 where singleton for share;
 if not found then raise exception 'STATIC_VISIBILITY_UNAVAILABLE';end if;
 v:=private.public_site_manifest_v1();
 if v->>'environment'<>'production' or v->'site_enabled' is distinct from 'true'::jsonb or v->'sections'->'policy-tips' is distinct from 'true'::jsonb or v->>'revision' is distinct from proof.visibility_revision::text then raise exception 'STATIC_VISIBILITY_CHANGED';end if;
 -- No second event for a directory/dynamic publication. Tips is static-only;
 -- additionally refuse if any dynamic state is ever introduced for this section.
 if exists(select 1 from private.policy_dynamic_publication_state_v1 where section='policy-tips') then raise exception 'STATIC_DYNAMIC_AUTHORITY_CONFLICT';end if;
 select coalesce(max(revision),0) into current_proof from private.policy_publication_proofs_v1 where section='policy-tips';
 if current_proof<>proof.section_proof_revision then raise exception 'STATIC_SECTION_EPOCH_CHANGED';end if;
 select * into old from private.policy_static_publication_state_v1 where section='policy-tips' for update;
 if coalesce(old.state_revision,0)<>proof.expected_revision then raise exception 'STATIC_BASELINE_CHANGED';end if;
 if old.section is null then
   insert into private.policy_static_publication_state_v1(section,state_revision,section_digest,visibility_revision,section_proof_revision) values('policy-tips',1,proof.section_digest,proof.visibility_revision,current_proof);
   result:=jsonb_build_object('state','baseline_recorded_no_notice','state_revision','1');
 elsif old.visibility_revision<>proof.visibility_revision or old.section_proof_revision<>current_proof then
   -- Directory/public manifest changed since prior baseline: hold; never silently
   -- count the same add/remove as a new static edit. Explicit re-baseline plan separate.
   raise exception 'STATIC_REBASELINE_REQUIRED';
 elsif old.section_digest=proof.section_digest then
   result:=jsonb_build_object('state','unchanged','state_revision',old.state_revision::text);
 else
   rev:=current_proof+1;
   insert into private.policy_publication_proofs_v1(section,revision,source_kind,source_revision,public_sha256,operation,public_summary,published_at,verified_at)
   values('policy-tips',rev,'verified_static_artifact','static:'||proof.approval_id::text,proof.section_digest,'edited','Tips: approved public wording updated. Open the current policy for details.',proof.published_at,proof.verified_at);
   result:=private.record_verified_policy_publication_v1('policy-tips',rev,proof.section_digest,'edited','Tips: approved public wording updated. Open the current policy for details.',p_request_id,a)||jsonb_build_object('state_revision',(old.state_revision+1)::text);
   update private.policy_static_publication_state_v1 set state_revision=old.state_revision+1,section_digest=proof.section_digest,section_proof_revision=rev,recorded_at=clock_timestamp() where section='policy-tips';
 end if;
 insert into private.policy_static_publication_requests_v1 values(p_request_id,a,sid,result);return result;
end $fn$;
revoke all on function private.finalize_verified_static_policy_v1(uuid) from PUBLIC,anon,authenticated,service_role;
commit;
