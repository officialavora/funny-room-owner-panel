-- Private proof storage. Users may insert/read only their own prefix; Founder may review.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 VALUES('task-evidence','task-evidence',false,5242880,ARRAY['image/jpeg','image/png','image/webp','image/gif'])
 ON CONFLICT(id) DO NOTHING;
CREATE POLICY task_evidence_insert_v1 ON storage.objects FOR INSERT TO authenticated
 WITH CHECK(bucket_id='task-evidence' AND (storage.foldername(name))[1]=(select auth.uid())::text);
CREATE POLICY task_evidence_read_v1 ON storage.objects FOR SELECT TO authenticated
 USING(bucket_id='task-evidence' AND ((storage.foldername(name))[1]=(select auth.uid())::text OR private.is_founder((select auth.uid()))));
CREATE TABLE private.task_social_claims_v1 (
 user_id uuid NOT NULL REFERENCES public.profiles,channel text NOT NULL CHECK(channel IN ('Facebook','X','TikTok','Instagram')),
 week text NOT NULL,claim_day date NOT NULL,participation_id uuid NOT NULL UNIQUE REFERENCES private.task_participations_v1,
 PRIMARY KEY(user_id,channel,week),UNIQUE(user_id,claim_day)
);
ALTER TABLE private.task_social_claims_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.task_social_claims_v1 FROM PUBLIC,anon,authenticated;
CREATE FUNCTION private.task_validate_social_proof_v1(u uuid,e text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE j jsonb;
BEGIN
 BEGIN j:=e::jsonb;EXCEPTION WHEN invalid_text_representation THEN RAISE EXCEPTION 'SOCIAL_CHANNEL_LINK_AND_SCREENSHOT_REQUIRED';END;
 IF jsonb_typeof(j) IS DISTINCT FROM 'object' OR coalesce(j->>'channel','') NOT IN ('Facebook','X','TikTok','Instagram') OR coalesce(j->>'post_url','') !~ '^https://[^/@[:space:]]+([/:?#][^[:space:]]*)?$' OR length(coalesce(j->>'post_url',''))>2000 THEN RAISE EXCEPTION 'SOCIAL_CHANNEL_LINK_AND_SCREENSHOT_REQUIRED';END IF;
 IF left(coalesce(j->>'proof_path',''),length(u::text)+1)<>u::text||'/' OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='task-evidence' AND name=j->>'proof_path') THEN RAISE EXCEPTION 'PRIVATE_SCREENSHOT_REQUIRED';END IF;
 RETURN j;
END $$;
REVOKE ALL ON FUNCTION private.task_validate_social_proof_v1(uuid,text) FROM PUBLIC,anon,authenticated;

