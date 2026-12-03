BEGIN;
DO $$
DECLARE u uuid:=gen_random_uuid();v uuid:=gen_random_uuid();w uuid:=gen_random_uuid();package uuid;gift uuid;sent uuid:=gen_random_uuid();received uuid:=gen_random_uuid();self_gift uuid:=gen_random_uuid();reversed uuid:=gen_random_uuid();t private.task_definitions_v1;n bigint;
BEGIN
 INSERT INTO auth.users(id,email,raw_user_meta_data) SELECT x,'metric-test-'||x::text||'@example.invalid','{"display_name":"Metric Test"}' FROM unnest(ARRAY[u,v,w]) x;
 UPDATE public.profiles SET created_at=now()-interval '3 days' WHERE id=u;
 INSERT INTO private.payment_packages(internal_code,provider_product_id,coin_amount,version,active) VALUES('fixture-'||u::text,'fixture-only-'||u::text,7,1,false) RETURNING id INTO package;SELECT id INTO gift FROM public.gift_catalog LIMIT 1;
 IF package IS NULL OR gift IS NULL THEN RAISE EXCEPTION 'Required staging catalogue fixture missing';END IF;
 INSERT INTO private.payment_orders(user_id,package_id,provider,provider_token_hash,provider_token,product_id,package_version,coin_amount,amount_micros,currency,status,verified_at,credited_at,purchased_at)
 SELECT u,package,'google_play',repeat('0',32)||replace(gen_random_uuid()::text,'-',''),'synthetic-test-not-a-real-receipt-'||gen_random_uuid()::text,'fixture-only',1,coins,900000000,'USD',state,CASE WHEN verified THEN now() END,CASE WHEN credited THEN now() END,now()-age
 FROM (VALUES(7::bigint,'paid',true,true,interval '1 minute'),(10,'settled',true,true,interval '1 minute'),(900,'refunded',true,true,interval '1 minute'),(800,'chargeback',true,true,interval '1 minute'),(700,'paid',false,true,interval '1 minute'),(600,'paid',true,false,interval '1 minute'),(500,'paid',true,true,interval '2 days')) x(coins,state,verified,credited,age);
 t:=jsonb_populate_record(NULL::private.task_definitions_v1,jsonb_build_object('metric','recharge-coins','target',1000000000,'cadence','daily','verification','automatic','starts_at',now()-interval '1 hour'));
 IF private.task_progress_v1(t,u)<>17 THEN RAISE EXCEPTION 'Verified coin units/settlement/refund/window filters failed';END IF;
 t.metric:='single-recharge-coins';IF private.task_progress_v1(t,u)<>10 THEN RAISE EXCEPTION 'Single recharge max/unit failed';END IF;
 t.metric:='recharge-count';IF private.task_progress_v1(t,u)<>2 THEN RAISE EXCEPTION 'Valid payment count failed';END IF;
 INSERT INTO public.gift_transactions(id,gift_id,sender_id,receiver_id,quantity,total_coins,is_self_gift) VALUES(sent,gift,u,v,1,100,false),(received,gift,v,u,1,200,false),(self_gift,gift,u,u,1,3000,true),(reversed,gift,u,w,1,400,false);
 INSERT INTO private.gift_transaction_reversal_markers_v1(gift_transaction_id,lucky_request_id,reversal_operation_id,status,reason) VALUES(reversed,gen_random_uuid(),gen_random_uuid(),'manual_review','Synthetic reversed fixture');
 INSERT INTO public.wallet_entries(user_id,kind,coin_delta,earned_delta,reference_type,reference_id) VALUES(u,'gift_received',0,150,'gift',received::text);
 t.metric:='gift-coins-sent';IF private.task_progress_v1(t,u)<>100 THEN RAISE EXCEPTION 'Self/reversed gifts counted';END IF;
 t.metric:='gift-count';IF private.task_progress_v1(t,u)<>1 THEN RAISE EXCEPTION 'Gift count failed';END IF;
 t.metric:='gift-recipients';IF private.task_progress_v1(t,u)<>1 THEN RAISE EXCEPTION 'Valid distinct recipient count failed';END IF;
 t.metric:='gift-diamonds-received';IF private.task_progress_v1(t,u)<>150 THEN RAISE EXCEPTION 'Diamonds inferred from sent coins';END IF;
END $$;
SELECT 'PASS verified/credited paid+settled recharge coins, not money micros; refund/chargeback/unverified/uncredited/out-of-window denial; self/reversed gifts excluded; distinct recipients; received diamonds from canonical earned ledger. Synthetic uncommitted rollback only.' AS result;
ROLLBACK;
