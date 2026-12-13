-- Staging review only; do not apply automatically. Additive; no legacy flags, tickets or profile writes.
do $stage_precondition$ begin
if to_regclass('private.country_official_contacts_v1') is not null or to_regclass('private.country_official_contact_changes_v1') is not null or
   to_regprocedure('public.read_country_official_contacts_v1(text)') is not null or
   to_regprocedure('private.is_founder(uuid)') is null or to_regclass('private.role_assignments') is null or to_regclass('private.admin_roles') is null then
 raise exception 'Country official contacts Stage precondition did not match';
end if;
end $stage_precondition$;
create table private.country_official_contacts_v1 (
 id uuid primary key default pg_catalog.gen_random_uuid(),
 country_code text not null check (country_code=any(pg_catalog.string_to_array('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VG VI VN VU WF WS YE YT ZA ZM ZW',' '))),
 member_public_id bigint not null references public.profiles(public_id) on delete cascade,
 contact_role text not null check (contact_role in ('official','country_manager','support')),
 display_name text not null check (char_length(display_name) between 1 and 64 and display_name !~ '[@[:cntrl:]]|://'),
 official_phone text check (official_phone ~ '^[+][1-9][0-9]{6,14}$'),
 phone_publish_approved boolean not null default false,
 allows_call boolean not null default false,
 allows_whatsapp boolean not null default false,
 published boolean not null default false,
 archived_at timestamptz,
 revision integer not null default 1 check (revision > 0),
 updated_at timestamptz not null default now(),
 check (official_phone is not null or (not phone_publish_approved and not allows_whatsapp and not allows_call)),
 check (official_phone is null or allows_whatsapp or allows_call),
 check (not published or (archived_at is null and (official_phone is null or phone_publish_approved))),
 check (published or not phone_publish_approved),
 check (archived_at is null or (official_phone is null and not published))
);
create unique index country_official_contacts_v1_active_key on private.country_official_contacts_v1
 (country_code,member_public_id,contact_role) where archived_at is null;
create index country_official_contacts_v1_public_lookup on private.country_official_contacts_v1
 (country_code,contact_role,display_name,id) where published and archived_at is null;
create table private.country_official_contact_changes_v1 (
 contact_id uuid not null,
 revision integer not null,
 actor_id uuid not null,
 action text not null check (action in ('create','edit','show','hide','archive')),
 at timestamptz not null default now(),
 primary key(contact_id,revision)
);
alter table private.country_official_contacts_v1 enable row level security;
alter table private.country_official_contact_changes_v1 enable row level security;
revoke all on table private.country_official_contacts_v1,private.country_official_contact_changes_v1 from public,anon,authenticated,service_role;

-- Existing canonical authority plus rejection of temporary, suspended, revoked and future Founder grants.
create function private.can_manage_country_official_contacts_v1(p_actor uuid)
returns boolean language sql stable security invoker set search_path=''
as $$
 select p_actor is not null and private.is_founder(p_actor)
 and exists(select 1 from public.profiles p where p.id=p_actor and p.status='active')
 and (
   exists(select 1 from private.admin_roles a where a.user_id=p_actor and a.role='owner' and a.protected)
   or exists(select 1 from private.role_assignments a where a.user_id=p_actor and a.role_key='root_founder'
     and a.status='active' and a.suspended_at is null and a.revoked_at is null
     and (a.starts_at is null or a.starts_at<=now()) and (a.expires_at is null or a.expires_at>now()))
 );
$$;
revoke all on function private.can_manage_country_official_contacts_v1(uuid) from public,anon,authenticated,service_role;

-- The private schema is not granted USAGE to API roles. Carefully scoped public definer
-- endpoints leave that isolation intact; owner endpoints verify auth.uid() server-side.
-- Public projection means approved fields only, not anonymous API access.
create function public.read_country_official_contacts_v1(p_country_code text)
returns table(country_code text,display_name text,contact_role text,member_public_id text,official_phone text,allows_call boolean,allows_whatsapp boolean)
language sql stable security definer set search_path=''
as $$
 select c.country_code,c.display_name,c.contact_role,c.member_public_id::text,
        case when c.phone_publish_approved then c.official_phone end,
        c.phone_publish_approved and c.allows_call,c.phone_publish_approved and c.allows_whatsapp
 from private.country_official_contacts_v1 c
 join public.profiles p on p.public_id=c.member_public_id and p.status='active'
 where auth.uid() is not null and c.country_code=p_country_code and c.published and c.archived_at is null
 order by c.contact_role,c.display_name,c.id limit 50;
$$;
revoke all on function public.read_country_official_contacts_v1(text) from public,anon,authenticated,service_role;
grant execute on function public.read_country_official_contacts_v1(text) to authenticated;

create function public.owner_read_country_official_contacts_v1(p_country_code text,p_include_archived boolean default false)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
begin
 if not private.can_manage_country_official_contacts_v1(auth.uid()) then
   raise exception 'Founder access required' using errcode='42501';
 end if;
 return coalesce((select jsonb_agg(to_jsonb(t) order by t.display_name,t.id) from (
   select c.id,c.country_code,c.display_name,c.contact_role,c.member_public_id::text,c.official_phone,
          c.allows_call,c.allows_whatsapp,c.published,c.archived_at,c.revision,c.updated_at
   from private.country_official_contacts_v1 c
   where c.country_code=p_country_code and (c.archived_at is null or p_include_archived is true)
   order by c.display_name,c.id limit 200
 ) t),'[]'::jsonb);
end;
$$;
revoke all on function public.owner_read_country_official_contacts_v1(text,boolean) from public,anon,authenticated,service_role;
grant execute on function public.owner_read_country_official_contacts_v1(text,boolean) to authenticated;

create function public.owner_manage_country_official_contact_v1(
 p_action text,p_id uuid default null,p_expected_revision integer default null,
 p_country_code text default null,p_member_public_id bigint default null,p_contact_role text default null,
 p_display_name text default null,p_official_phone text default null,
 p_allows_call boolean default false,p_allows_whatsapp boolean default false,
 p_confirm_public_phone boolean default false
)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 actor uuid:=auth.uid(); rowval private.country_official_contacts_v1%rowtype;
begin
 if not private.can_manage_country_official_contacts_v1(actor) then
   raise exception 'Founder access required' using errcode='42501';
 end if;
 if p_action is null or p_action not in ('create','edit','show','hide','archive') then
   raise exception 'Invalid contact action' using errcode='22023';
 end if;
 if p_action in ('create','edit') then
   if not exists(select 1 from public.profiles p where p.public_id=p_member_public_id and p.status='active') then
     raise exception 'An active permanent app ID is required' using errcode='22023';
   end if;
 end if;
 if p_action='create' then
   if p_id is not null or p_expected_revision is not null then
     raise exception 'New contact does not accept a revision' using errcode='22023';
   end if;
   insert into private.country_official_contacts_v1
     (country_code,member_public_id,contact_role,display_name,official_phone,allows_call,allows_whatsapp)
   values(p_country_code,p_member_public_id,p_contact_role,btrim(p_display_name),p_official_phone,
          coalesce(p_allows_call,false),coalesce(p_allows_whatsapp,false))
   returning * into rowval;
 else
   select * into rowval from private.country_official_contacts_v1 c where c.id=p_id for update;
   if not found or rowval.archived_at is not null then
     raise exception 'Contact no longer available' using errcode='P0002';
   end if;
   if p_expected_revision is distinct from rowval.revision then
     raise exception 'Contact changed; reload it first' using errcode='40001';
   end if;
   if p_action='show' then
     if rowval.official_phone is not null and p_confirm_public_phone is distinct from true then
       raise exception 'Confirm this is an approved public official number before publishing' using errcode='22023';
     end if;
     if not exists(select 1 from public.profiles p where p.public_id=rowval.member_public_id and p.status='active') then
       raise exception 'An active permanent app ID is required' using errcode='22023';
     end if;
   end if;
   -- Edits always return to draft and invalidate earlier publication consent.
   if p_action='edit' then
     update private.country_official_contacts_v1 c set
       country_code=p_country_code,member_public_id=p_member_public_id,contact_role=p_contact_role,
       display_name=btrim(p_display_name),official_phone=p_official_phone,
       allows_call=coalesce(p_allows_call,false),allows_whatsapp=coalesce(p_allows_whatsapp,false),
       published=false,phone_publish_approved=false,revision=c.revision+1,updated_at=now()
     where c.id=p_id returning * into rowval;
   else
     update private.country_official_contacts_v1 c set
       published=(p_action='show'),phone_publish_approved=(p_action='show' and c.official_phone is not null),
       official_phone=case when p_action='archive' then null else c.official_phone end,
       allows_call=(p_action<>'archive' and c.allows_call),allows_whatsapp=(p_action<>'archive' and c.allows_whatsapp),
       archived_at=case when p_action='archive' then now() else null end,
       revision=c.revision+1,updated_at=now()
     where c.id=p_id returning * into rowval;
   end if;
 end if;
 insert into private.country_official_contact_changes_v1 (contact_id,revision,actor_id,action)
 values (rowval.id,rowval.revision,actor,p_action);
 return jsonb_build_object('id',rowval.id,'revision',rowval.revision,'published',rowval.published,
                           'archived',rowval.archived_at is not null,'country_code',rowval.country_code);
end;
$$;
revoke all on function public.owner_manage_country_official_contact_v1(text,uuid,integer,text,bigint,text,text,text,boolean,boolean,boolean) from public,anon,authenticated,service_role;
grant execute on function public.owner_manage_country_official_contact_v1(text,uuid,integer,text,bigint,text,text,text,boolean,boolean,boolean) to authenticated;
