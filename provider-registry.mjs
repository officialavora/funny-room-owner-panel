// Disposable review only; not wired to the app, payment API or hosted backend.
// Server supplies verified config/entitlement and atomic budget reservation; no client inputs or secrets.
export const providers=Object.freeze({
  "agora": {
    "label": "Agora"
  },
  "cloudflare": {
    "label": "Cloudflare RealtimeKit"
  },
  "tencent": {
    "label": "Tencent RTC"
  },
  "zegocloud": {
    "label": "ZEGOCLOUD"
  }
});
export function selectConfiguredVoiceProvider(ctx, rawNow){
 const fail=reason=>({ok:false,reason});
 if(!ctx||!["staging","production"].includes(ctx.environment)||!Number.isSafeInteger(rawNow))return fail("invalid_environment_or_clock");
 if(ctx.admissionVerified!==true||typeof ctx.roomId!=="string"||ctx.roomId.length===0||typeof ctx.epoch!=="string"||ctx.epoch.length===0)return fail("room_access_denied");
 const p=ctx.policy;
 if(p?.environment!==ctx.environment||p?.enabled!==true||!Number.isSafeInteger(p.revision)||p.revision<1)return fail("policy_unavailable");
 const lease=ctx.roomLease;
 if(lease!=null&&(lease.environment!==ctx.environment||lease.roomId!==ctx.roomId||lease.epoch!==ctx.epoch||!Number.isSafeInteger(lease.revision)||lease.revision<1))return fail("room_epoch_mismatch");
 const key=lease?.provider??p.provider;
 if(!Object.hasOwn(providers,key))return fail("unknown_provider");
 const r=Object.hasOwn(ctx.profiles??{},key)?ctx.profiles[key]:null;
 if(r?.environment!==ctx.environment||r?.configured!==true||r?.verified!==true)return fail("provider_not_ready");
 if(!Array.isArray(ctx.nativeProviders)||!ctx.nativeProviders.includes(key))return fail("native_build_required");
 const q=r.entitlement;
 if(q?.provider!==key||q?.environment!==ctx.environment||q.active!==true)return fail("provider_plan_inactive");
 if(!Number.isSafeInteger(q.observedAt)||q.observedAt>rawNow||rawNow-q.observedAt>300000||!Number.isSafeInteger(q.windowStartsAt)||!Number.isSafeInteger(q.windowEndsAt)||rawNow<q.windowStartsAt||rawNow>=q.windowEndsAt)return fail("plan_expired_or_stale");
 if(q.mode!=="free"&&!(q.mode==="paid"&&r.paidUseExplicitlyApproved===true))return fail("payment_not_authorized");
 const v=ctx.trustedReservation;
 if(v?.provider!==key||v?.environment!==ctx.environment||v?.epoch!==ctx.epoch||v?.roomId!==ctx.roomId||v?.windowEndsAt!==q.windowEndsAt||!Number.isSafeInteger(v.validUntil)||v.validUntil<=rawNow||v.validUntil>q.windowEndsAt||v.admitted!==true)return fail("usage_not_reserved");
 return {ok:true,provider:key,revision:lease?.revision??p.revision,keepCurrentRoom:lease!=null};
}
