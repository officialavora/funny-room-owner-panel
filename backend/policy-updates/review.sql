-- Staging review. Keeps the currently approved policy pages unchanged.
create table private.public_policy_updates_v1(
 key text primary key check(key ~ '^[a-z0-9-]{2,50}$'),
 draft_title text not null, draft_body text not null,
 revision int not null check(revision>=1),
 public_title text,public_body text,published_at timestamptz,
 updated_at timestamptz not null default clock_timestamp()
);
create table private.public_policy_updates_audit_v1(
 key text not null references private.public_policy_updates_v1(key), revision int not null,
 actor uuid not null, action text not null check(action in ('draft','publish')),
 title text not null,body text not null,recorded_at timestamptz not null default clock_timestamp(),
 primary key(key,revision)
);
alter table private.public_policy_updates_v1 enable row level security;
alter table private.public_policy_updates_audit_v1 enable row level security;
revoke all on private.public_policy_updates_v1,private.public_policy_updates_audit_v1 from public,anon,authenticated;

create function public.owner_list_public_policy_updates_v1() returns jsonb
 language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or private.is_founder(auth.uid()) is distinct from true then raise exception 'Founder required' using errcode='42501'; end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('key',key,'title',draft_title,'body',draft_body,'revision',revision,'published',published_at is not null) order by key),'[]'::jsonb)
  from private.public_policy_updates_v1);
end $$;

create function public.owner_save_public_policy_draft_v1(p_key text,p_title text,p_body text,p_revision int) returns int
 language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); next_rev int;
begin
 if actor is null or private.is_founder(actor) is distinct from true then raise exception 'Founder required' using errcode='42501'; end if;
 if p_key is null or p_key !~ '^[a-z0-9-]{2,50}$' or p_revision is null or p_revision<0
   or p_title is null or char_length(btrim(p_title)) not between 1 and 120
   or p_body is null or char_length(btrim(p_body)) not between 1 and 5000
   or concat_ws(' ',p_title,p_body) ~* 'https?://|www[.]'
 then raise exception 'Valid key, revision and plain text required' using errcode='22023'; end if;
 if p_revision=0 then
  insert into private.public_policy_updates_v1(key,draft_title,draft_body,revision)
   values(p_key,btrim(p_title),btrim(p_body),1)
   on conflict(key) do nothing returning revision into next_rev;
 else
  update private.public_policy_updates_v1 set draft_title=btrim(p_title),draft_body=btrim(p_body),revision=revision+1,updated_at=clock_timestamp()
  where key=p_key and revision=p_revision returning revision into next_rev;
 end if;
 if next_rev is null then raise exception 'Draft changed; reload' using errcode='40001'; end if;
 insert into private.public_policy_updates_audit_v1(key,revision,actor,action,title,body)
 values(p_key,next_rev,actor,'draft',btrim(p_title),btrim(p_body));
 return next_rev;
end $$;

create function public.owner_publish_public_policy_update_v1(p_key text,p_revision int) returns int
 language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); saved private.public_policy_updates_v1%rowtype;
begin
 if actor is null or private.is_founder(actor) is distinct from true then raise exception 'Founder required' using errcode='42501'; end if;
 update private.public_policy_updates_v1 set public_title=draft_title,public_body=draft_body,published_at=clock_timestamp(),
 revision=revision+1,updated_at=clock_timestamp() where key=p_key and revision=p_revision returning * into saved;
 if not found then raise exception 'Draft changed; reload' using errcode='40001'; end if;
 insert into private.public_policy_updates_audit_v1(key,revision,actor,action,title,body)
 values(saved.key,saved.revision,actor,'publish',saved.public_title,saved.public_body);
 return saved.revision;
end $$;

create function public.load_public_policy_updates_v1() returns jsonb
 language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('title',public_title,'body',public_body,'publishedAt',published_at) order by published_at desc,key),'[]'::jsonb)
 from (select key,public_title,public_body,published_at from private.public_policy_updates_v1
 where published_at is not null order by published_at desc,key limit 30) p;
$$;
revoke all on function public.owner_list_public_policy_updates_v1(),public.owner_save_public_policy_draft_v1(text,text,text,int),public.owner_publish_public_policy_update_v1(text,int),public.load_public_policy_updates_v1() from public,anon,authenticated;
grant execute on function public.owner_list_public_policy_updates_v1(),public.owner_save_public_policy_draft_v1(text,text,text,int),public.owner_publish_public_policy_update_v1(text,int) to authenticated;
grant execute on function public.load_public_policy_updates_v1() to anon,authenticated;
