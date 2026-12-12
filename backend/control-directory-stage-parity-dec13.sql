CREATE OR REPLACE FUNCTION private.control_center_has_position_v1(p_user uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select (private.is_founder(p_user) is true) or exists(select 1 from private.role_assignments a join private.role_definitions d using(role_key)
 where a.user_id=p_user and a.role_key<>'user' and d.active and a.status in('active','temporary')
 and(a.starts_at is null or a.starts_at<=now()) and(a.expires_at is null or a.expires_at>now()))
 or exists(select 1 from private.admin_roles a where a.user_id=p_user);
$function$
;
CREATE OR REPLACE FUNCTION public.load_owner_control_directory_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid:=auth.uid();rows jsonb;identity jsonb;
begin
 if me is null or not exists(select 1 from auth.users u join public.profiles p on p.id=u.id where u.id=me and u.deleted_at is null and p.status::text<>'deleted') or private.has_staff_access(me) is not true then raise exception using errcode='42501',message='STAFF_ACCESS_REQUIRED';end if;
 with visible as(select p.id from public.profiles p join auth.users u on u.id=p.id
 where p.status::text<>'deleted' and u.deleted_at is null and private.can_view_user(p.id,me)),
 definitions as(
 select d.role_key,d.display_name,d.active as authority_ready from private.role_definitions d where d.role_key<>'moderator'
 union all select 'assistant_manager','Assistant Manager',false where not exists(select 1 from private.role_definitions where role_key='assistant_manager')
 ), counts as(
 select d.role_key,d.display_name,d.authority_ready,
 (d.role_key<>'user' or private.is_founder(me) is true) as can_list,
 case when d.role_key='user' then(select count(*) from visible v where not private.control_center_has_position_v1(v.id))
 else (select count(distinct a.user_id) from private.role_assignments a join visible v on v.id=a.user_id
 where a.role_key=d.role_key and d.authority_ready and a.status in('active','temporary')
 and(a.starts_at is null or a.starts_at<=now()) and(a.expires_at is null or a.expires_at>now())) end as member_count
 from definitions d
 )select coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb) into rows from counts c;
 if private.is_founder(me) then
 select jsonb_build_object('total_accounts',count(*),'first_public_id',coalesce(min(public_id),0),'highest_public_id',coalesce(max(public_id),0),'permanent',true)
 into identity from public.profiles p join auth.users u on u.id=p.id
 where p.status::text<>'deleted' and u.deleted_at is null;
 end if;
 return jsonb_build_object('contract','owner_control_directory_v1','roles',rows,'identity',identity,'server_now',now(),'ordinary_user_definition','no_current_non_user_position');
end $function$
;
CREATE OR REPLACE FUNCTION public.owner_unassigned_users_v1(p_offset integer DEFAULT 0, p_limit integer DEFAULT 50)
 RETURNS TABLE(assignment_id uuid, user_id uuid, public_id bigint, display_name text, role_key text, context_type text, context_id text, status text, expires_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if auth.uid() is null or not exists(select 1 from auth.users u join public.profiles p on p.id=u.id where u.id=auth.uid() and u.deleted_at is null and p.status::text<>'deleted') or private.is_founder(auth.uid()) is not true then raise exception using errcode='42501',message='FOUNDER_REQUIRED';end if;
 return query select null::uuid,p.id,p.public_id,p.display_name,'user'::text,'user'::text,p.public_id::text,'no_active_role'::text,null::timestamptz
 from public.profiles p join auth.users u on u.id=p.id
 where p.status::text<>'deleted' and u.deleted_at is null and not private.control_center_has_position_v1(p.id)
 order by p.public_id limit greatest(1,least(coalesce(p_limit,50),100)) offset greatest(0,coalesce(p_offset,0));
end $function$
;
revoke all on function private.control_center_has_position_v1(uuid) from public,anon,authenticated;
revoke all on function public.load_owner_control_directory_v1(),public.owner_unassigned_users_v1(integer,integer) from public,anon;
grant execute on function public.load_owner_control_directory_v1(),public.owner_unassigned_users_v1(integer,integer) to authenticated;
notify pgrst,'reload schema';

