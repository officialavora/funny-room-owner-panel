-- Additive scoped editing: media, wallet, role and progression fields are never assigned.
create or replace function public.owner_load_profile_edit_v1(p_public_id bigint)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); target public.profiles%rowtype;
begin
 if actor is null or auth.jwt()->>'is_anonymous'='true' then raise exception 'PROFILE_SCOPE_REQUIRED' using errcode='42501'; end if;
 select * into target from public.profiles where public_id=p_public_id;
 if target.id is null or private.has_permission_for_user('profiles.manage',target.id,actor) is distinct from true then
  raise exception 'PROFILE_SCOPE_REQUIRED' using errcode='42501';
 end if;
 return jsonb_build_object('public_id',target.public_id::text,'display_name',target.display_name,'bio',coalesce(target.bio,''),'revision',target.updated_at);
end $$;

create or replace function public.owner_patch_user_profile_v1(p_public_id bigint,p_patch jsonb,p_expected_updated_at timestamptz,p_reason text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); target public.profiles%rowtype; next_name text; next_bio text;
begin
 if actor is null or auth.jwt()->>'is_anonymous'='true' then raise exception 'PROFILE_SCOPE_REQUIRED' using errcode='42501'; end if;
 select * into target from public.profiles where public_id=p_public_id;
 if target.id is null or private.has_permission_for_user('profiles.manage',target.id,actor) is distinct from true then
  raise exception 'PROFILE_SCOPE_REQUIRED' using errcode='42501';
 end if;
 if p_expected_updated_at is null or p_patch is null or jsonb_typeof(p_patch)<>'object' or p_patch='{}'::jsonb
  or char_length(btrim(coalesce(p_reason,''))) not between 8 and 500 then
  raise exception 'INVALID_PROFILE_PATCH' using errcode='22023';
 end if;
 if exists(select 1 from jsonb_object_keys(p_patch) k where k not in ('display_name','bio'))
  or exists(select 1 from jsonb_each(p_patch) x where jsonb_typeof(x.value)<>'string') then
  raise exception 'INVALID_PROFILE_PATCH' using errcode='22023';
 end if;
 -- Re-read and check permission after acquiring the target lock.
 select * into target from public.profiles where public_id=p_public_id for update;
 if target.id is null or private.has_permission_for_user('profiles.manage',target.id,actor) is distinct from true then
  raise exception 'PROFILE_SCOPE_REQUIRED' using errcode='42501';
 end if;
 if target.updated_at is distinct from p_expected_updated_at then raise exception 'STALE_PROFILE_PATCH' using errcode='40001'; end if;
 next_name:=case when p_patch?'display_name' then btrim(p_patch->>'display_name') else target.display_name end;
 next_bio:=case when p_patch?'bio' then btrim(p_patch->>'bio') else target.bio end;
 if (p_patch?'display_name' and (char_length(next_name)<2 or char_length(p_patch->>'display_name')>40))
  or (p_patch?'bio' and char_length(p_patch->>'bio')>240) then
  raise exception 'INVALID_PROFILE_PATCH' using errcode='22023';
 end if;
 update public.profiles set display_name=next_name,bio=next_bio,
  updated_at=greatest(clock_timestamp(),target.updated_at+interval '1 microsecond')
 where id=target.id returning * into target;
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata)
 values(actor,'profile.owner_patch','user',target.id::text,
  jsonb_build_object('public_id',target.public_id::text,'reason',btrim(p_reason),'fields',(select jsonb_agg(k order by k) from jsonb_object_keys(p_patch) k)));
 return jsonb_build_object('public_id',target.public_id::text,'display_name',target.display_name,'bio',coalesce(target.bio,''),'revision',target.updated_at);
end $$;

revoke all on function public.owner_load_profile_edit_v1(bigint) from public,anon,authenticated;
revoke all on function public.owner_patch_user_profile_v1(bigint,jsonb,timestamptz,text) from public,anon,authenticated;
grant execute on function public.owner_load_profile_edit_v1(bigint) to authenticated;
grant execute on function public.owner_patch_user_profile_v1(bigint,jsonb,timestamptz,text) to authenticated;
