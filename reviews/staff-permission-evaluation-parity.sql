CREATE OR REPLACE FUNCTION private.has_permission(p_permission text, p_context_type text DEFAULT 'global'::text, p_context_id text DEFAULT '*'::text, p_user uuid DEFAULT auth.uid())
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
 IF p_user IS NOT NULL AND NOT private.is_founder(p_user) AND EXISTS(SELECT 1 FROM private.explicit_staff_authority_v153 WHERE user_id=p_user) THEN
  IF NOT private.explicit_staff_chain_active_v1(p_user) OR private.has_permission_denial(p_permission,p_context_type,p_context_id,p_user) THEN RETURN false;END IF;
  RETURN EXISTS(SELECT 1 FROM private.permission_overrides po JOIN private.explicit_staff_authority_v153 mode ON mode.user_id=po.user_id WHERE po.user_id=p_user AND po.permission_key=p_permission AND po.allowed AND po.status='active' AND (po.expires_at IS NULL OR po.expires_at>now()) AND (po.context_type='global' OR (po.context_type=p_context_type AND (po.context_id='*' OR po.context_id=p_context_id))) AND EXISTS(SELECT 1 FROM private.role_assignments ra JOIN private.role_definitions rd ON rd.role_key=ra.role_key WHERE ra.user_id=p_user AND ra.granted_by=mode.created_by AND rd.active AND ra.status IN('active','temporary') AND (ra.starts_at IS NULL OR ra.starts_at<=now()) AND (ra.expires_at IS NULL OR ra.expires_at>now()) AND ra.context_type=po.context_type AND ra.context_id=po.context_id));
 END IF;

 IF p_user IS NULL THEN RETURN false;END IF;
 IF private.is_founder(p_user) THEN RETURN true;END IF;
 IF private.has_permission_denial(p_permission,p_context_type,p_context_id,p_user) THEN RETURN false;END IF;
 RETURN EXISTS(
  SELECT 1 FROM private.permission_overrides po
  WHERE po.user_id=p_user AND po.permission_key=p_permission AND po.allowed
   AND po.status='active' AND (po.expires_at IS NULL OR po.expires_at>now())
   AND (po.context_type='global' OR (po.context_type=p_context_type AND (po.context_id='*' OR po.context_id=p_context_id)))
 ) OR (NOT EXISTS(SELECT 1 FROM private.explicit_staff_authority_v153 mode WHERE mode.user_id=p_user) AND EXISTS(
  SELECT 1 FROM private.role_assignments ra JOIN private.role_permissions rp ON rp.role_key=ra.role_key
  WHERE ra.user_id=p_user AND rp.permission_key=p_permission
   AND ra.status IN('active','temporary') AND (ra.starts_at IS NULL OR ra.starts_at<=now())
   AND EXISTS(SELECT 1 FROM private.role_definitions definition WHERE definition.role_key=ra.role_key AND definition.active)
   AND (ra.expires_at IS NULL OR ra.expires_at>now())
   AND (ra.context_type='global' OR (ra.context_type=p_context_type AND (ra.context_id='*' OR ra.context_id=p_context_id)))
 ));
END $function$
;
