-- Display-only Host roster parity. No membership, role, salary, reward or balance changes.
create or replace function private.organization_roster_display_host_count_v1(p_organization uuid)
returns bigint language sql stable security definer set search_path='' as $count$
 select count(*) from public.organization_members m join public.organizations o on o.id=m.organization_id
 where m.organization_id=p_organization and (
  m.role::text='host'
  or (o.kind::text='agency' and o.status::text='active' and exists(
   select 1 from private.role_assignments r
   join private.role_definitions d on d.role_key=r.role_key and d.active
   join public.profiles p on p.id=r.user_id and p.status='active'
   where r.user_id=m.user_id and r.role_key='host' and r.context_type='agency' and r.context_id=o.id::text
    and r.status in ('active','temporary')
    and (r.starts_at is null or r.starts_at<=statement_timestamp()) and (r.expires_at is null or r.expires_at>statement_timestamp())
    and (r.suspended_at is null or r.suspended_at>statement_timestamp()) and (r.revoked_at is null or r.revoked_at>statement_timestamp())
  ))
 )
$count$;
revoke all on function private.organization_roster_display_host_count_v1(uuid) from public,anon,authenticated,service_role;
do $guard$
declare lane text; project text; r record; actual_body text; actual_def text; replacement text;
begin
 select environment,project_ref into strict lane,project from private.usd_instant_global_host_environment_v1 where singleton;
 if (lane,project) not in (('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp')) then raise exception 'UNRECOGNIZED_ORGANIZATION_ENVIRONMENT';end if;
 for r in select * from (values
 ('public.staff_list_organizations(text,text,integer)','4d72dda99168b38a382d20be3522e5f2','9347d203f779cd67a514b143047be9d5','(select count(*) from public.organization_members om where om.organization_id=o.id and om.role::text=''host'')','private.organization_roster_display_host_count_v1(o.id)'),
 ('public.staff_list_organizations_page_v149(text,text,integer,integer)','ebdb2a757086a070317fce3794eaa2cb','2cbf2a1f5674f8def608cc866e6a298a','(select count(*) from public.organization_members om where om.organization_id = o.id and om.role::text = ''host'')','private.organization_roster_display_host_count_v1(o.id)'),
 ('public.load_my_agency()','4c371317da2ee3a9dfd25f3f525f3c6f','4c371317da2ee3a9dfd25f3f525f3c6f','(select count(*) from public.organization_members x where x.organization_id=org.id and x.role=''host'')','private.organization_roster_display_host_count_v1(org.id)')
 ) x(signature,stage_hash,prod_hash,old_clause,new_clause)
 loop
 select p.prosrc,pg_get_functiondef(p.oid) into strict actual_body,actual_def from pg_proc p where p.oid=to_regprocedure(r.signature);
 if md5(actual_body) is distinct from (case when lane='staging' then r.stage_hash else r.prod_hash end)
 or length(actual_def)-length(replace(actual_def,r.old_clause,''))<>length(r.old_clause)
 then raise exception 'HOST_ROSTER_READER_PREIMAGE_CHANGED: %',r.signature;end if;
 replacement:=replace(actual_def,r.old_clause,r.new_clause);
 execute replacement;
 if (select p.prosrc from pg_proc p where p.oid=to_regprocedure(r.signature)) is distinct from replace(actual_body,r.old_clause,r.new_clause) then raise exception 'HOST_ROSTER_READER_POSTIMAGE_CHANGED: %',r.signature;end if;
 end loop;
end $guard$;
