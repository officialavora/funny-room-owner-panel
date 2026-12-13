CREATE OR REPLACE FUNCTION public.load_task_reward_catalog_v1()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with actor as (
    select id from public.profiles where id=auth.uid() and status='active'
  ), visible as (
    select d.id,d.title,d.category,d.reward_kind,d.reward_code,d.reward_days,d.sort_order,d.task_key,
           private.task_reward_amount_v1(d,a.id) as reward_amount
    from private.task_definitions_v1 d cross join actor a
    where d.state='active' and d.starts_at<=now() and (d.ends_at is null or d.ends_at>now())
    order by d.sort_order,d.task_key limit 100
  )
  select jsonb_build_object('actor_id',a.id,'rows',coalesce(
    (select jsonb_agg(jsonb_build_object('id',v.id,'title',v.title,'category',v.category,
           'reward_kind',v.reward_kind,'reward_code',v.reward_code,'reward_days',v.reward_days,
           'reward_amount',v.reward_amount) order by v.sort_order,v.task_key) from visible v),
    '[]'::jsonb))
  from actor a;
$function$

;
REVOKE ALL ON FUNCTION public.load_task_reward_catalog_v1() FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.load_task_reward_catalog_v1() TO authenticated;
