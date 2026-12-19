create table if not exists private.explicit_staff_authority_v153 (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 created_by uuid references public.profiles(id),created_at timestamptz not null default now()
);
alter table private.explicit_staff_authority_v153 enable row level security;
revoke all on private.explicit_staff_authority_v153 from public,anon,authenticated;

create or replace function private.explicit_staff_chain_active_v1(p_user uuid)
returns boolean language sql stable security definer set search_path='' as $$
 with recursive chain(id,parent,path,cycle) as (
  select m.user_id,m.created_by,array[m.user_id],false from private.explicit_staff_authority_v153 m where m.user_id=p_user
  union all
  select m.user_id,m.created_by,c.path||m.user_id,m.user_id=any(c.path)
  from chain c join private.explicit_staff_authority_v153 m on m.user_id=c.parent
  where not c.cycle and cardinality(c.path)<32
 )
 select coalesce(bool_and(not cycle and cardinality(path)<32 and private.active_role_rank(id)>0
   and parent is not null and (private.is_founder(parent) or private.active_role_rank(parent)>0)),false) from chain;
$$;
revoke all on function private.explicit_staff_chain_active_v1(uuid) from public,anon,authenticated;

-- Existing legacy policy remains the fallback. Explicit accounts never inherit presets.
do $fix$ declare body text; start_at integer; end_at integer; begin
 select pg_get_functiondef('private.has_permission(text,text,text,uuid)'::regprocedure) into body;
 if position('explicit_staff_chain_active_v1' in body)=0 then
  start_at:=position('BEGIN' in body);if start_at=0 then start_at:=position('begin' in body);end if;
  if start_at=0 then raise exception 'Permission implementation not recognized';end if;
  body:=overlay(body placing E'\n IF p_user IS NOT NULL AND NOT private.is_founder(p_user) AND EXISTS(SELECT 1 FROM private.explicit_staff_authority_v153 WHERE user_id=p_user) THEN\n  IF NOT private.explicit_staff_chain_active_v1(p_user) OR private.has_permission_denial(p_permission,p_context_type,p_context_id,p_user) THEN RETURN false;END IF;\n  RETURN EXISTS(SELECT 1 FROM private.permission_overrides po JOIN private.explicit_staff_authority_v153 mode ON mode.user_id=po.user_id WHERE po.user_id=p_user AND po.permission_key=p_permission AND po.allowed AND po.status=\'active\' AND (po.expires_at IS NULL OR po.expires_at>now()) AND (po.context_type=\'global\' OR (po.context_type=p_context_type AND (po.context_id=\'*\' OR po.context_id=p_context_id))) AND EXISTS(SELECT 1 FROM private.role_assignments ra JOIN private.role_definitions rd ON rd.role_key=ra.role_key WHERE ra.user_id=p_user AND ra.granted_by=mode.created_by AND rd.active AND ra.status IN(\'active\',\'temporary\') AND (ra.starts_at IS NULL OR ra.starts_at<=now()) AND (ra.expires_at IS NULL OR ra.expires_at>now()) AND ra.context_type=po.context_type AND ra.context_id=po.context_id));\n END IF;\n' from start_at+5 for 0);
  execute body;
 end if;
end $fix$;

create or replace function public.panel_staff_creation_options_v1(p_context_type text,p_context_id text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid();ctx text;rank_now integer;ceiling integer;roles jsonb;powers jsonb;
begin
 if actor is null then raise exception using errcode='42501',message='AUTH_REQUIRED';end if;
 if p_context_type not in ('global','country','agency','user','seller','merchant') or nullif(btrim(p_context_id),'') is null then raise exception 'INVALID_SCOPE';end if;
 ctx:=case when p_context_type='country' then upper(btrim(p_context_id)) else btrim(p_context_id) end;
 if not private.is_founder(actor) and (ctx='NEW_ID' or not private.has_permission('roles.assign',p_context_type,ctx,actor) or not private.has_permission('permissions.assign',p_context_type,ctx,actor)) then raise exception using errcode='42501',message='SCOPED_DELEGATION_REQUIRED';end if;
 rank_now:=case when private.is_founder(actor) then 100 else private.active_role_rank(actor) end;
 select case when private.is_founder(actor) then 99 else coalesce(max(rd.delegation_ceiling),0) end into ceiling from private.role_assignments ra join private.role_definitions rd on rd.role_key=ra.role_key where ra.user_id=actor and rd.active and ra.status in ('active','temporary') and (ra.starts_at is null or ra.starts_at<=now()) and (ra.expires_at is null or ra.expires_at>now());
 select coalesce(jsonb_agg(jsonb_build_object('key',role_key,'name',display_name,'rank',rank) order by rank desc),'[]') into roles from private.role_definitions where active and rank<rank_now and rank<=ceiling and role_key in ('co_owner','country_manager','manager','super_admin','admin','bd_leader','cs_leader','bd','moderator','cs','event_manager','coin_seller','merchant','agency_owner','host');
 select coalesce(jsonb_agg(to_jsonb(p)),'[]') into powers from public.panel_assignable_permissions(p_context_type,ctx) p;
 return jsonb_build_object('actor_id',actor,'roles',roles,'permissions',powers,'context_type',p_context_type,'context_id',ctx,'permission_mode','explicit');
end $$;
revoke all on function public.panel_staff_creation_options_v1(text,text) from public,anon;
grant execute on function public.panel_staff_creation_options_v1(text,text) to authenticated;
