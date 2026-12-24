import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { admin, consumeProduct, getProductPurchase, getGoogleOrder, json, normalizePurchase } from "../_shared/google-play.ts";
import { FIRST_RECHARGE_SERVER_READY, firstRechargeGoogleEvidence } from "../_shared/first-recharge-evidence.mjs";

Deno.serve(async(req)=>{ try {
  if(req.method!=="POST") return json({error:"METHOD_NOT_ALLOWED"},405);
  const auth=req.headers.get("authorization")??""; const db=admin();
  const {data:{user}}=await db.auth.getUser(auth.replace(/^Bearer\s+/i,"")); if(!user) return json({error:"UNAUTHORIZED"},401);
  const {purchaseToken,intentId,receiptContract}=await req.json(); if(!purchaseToken||!intentId) return json({error:"INVALID_REQUEST"},400);
  // Recovery uses the original server-owned intent, including when its catalog item is now OFF.
  // No client-provided user/product/coin values are accepted.
  const {data:pkg,error:pe}=await db.rpc("resolve_google_play_recovery_intent",{p_user:user.id,p_intent:intentId}); if(pe) throw pe;
  if(!pkg?.package_id||!pkg?.product_id) return json({error:"PURCHASE_RECOVERY_INTENT_INVALID"},409);
  const packageId=pkg.package_id;
  // A previous APK may supply an active-catalog packageId after a version change. Ignore it; authenticated intent and provider-bound profile are authoritative.
  const rawPurchase=await getProductPurchase(purchaseToken);
  // This app sells a single consumable per intent. Ambiguous quantity/refund/time evidence is held, never estimated.
  const lines=rawPurchase.productLineItem;
  const details=lines?.[0]?.productOfferDetails;
  if(!Array.isArray(lines)||lines.length!==1||details?.quantity!==1||details?.refundableQuantity!==1||!['CONSUMPTION_STATE_YET_TO_BE_CONSUMED','CONSUMPTION_STATE_CONSUMED'].includes(details?.consumptionState)||!rawPurchase.orderId||typeof rawPurchase.purchaseCompletionTime!=='string'||!Number.isFinite(Date.parse(rawPurchase.purchaseCompletionTime)))return json({error:'PURCHASE_PROVIDER_EVIDENCE_REVIEW'},409);
  const verified=normalizePurchase(rawPurchase,pkg.product_id);
  if(rawPurchase.obfuscatedExternalProfileId!==intentId) return json({error:'PURCHASE_PROVIDER_IDENTITY_MISMATCH'},409);
  const consumptionState=rawPurchase.productLineItem?.[0]?.productOfferDetails?.consumptionState;
  const {data,error}=await db.rpc("finalize_verified_google_play_purchase",{p:{user_id:user.id,package_id:packageId,intent_id:intentId,purchase_token:purchaseToken,
    product_id:verified.productId,order_id:verified.orderId,purchase_state:verified.state,purchased_at:verified.purchasedAt,google_consumption_state:consumptionState,first_recharge_evidence:{is_test:rawPurchase.testPurchaseContext!=null,paid_verified:false}}}); if(error) throw error;
  if(data?.schema!==2 || data?.status!=='credited' || data?.intent_id!==intentId || !data?.payment_order_id || !(data.credited===true || data.duplicate===true)) throw new Error('CREDIT_RECEIPT_INVALID');
  // Evidence failure cannot undo confirmed base credit or suppress consumption.
  let firstRecharge=data?.first_recharge??{state:"pending",reason:"PAID_ORDER_EVIDENCE_PENDING"};
  if(FIRST_RECHARGE_SERVER_READY && rawPurchase.testPurchaseContext==null){
    try {
      const order=await getGoogleOrder(verified.orderId);
      const evidence=await firstRechargeGoogleEvidence(rawPurchase,order,purchaseToken);
      const synced=await db.rpc("sync_first_recharge_google_v1",{p_order:data.payment_order_id,p_evidence:evidence});
      firstRecharge=synced.error?{state:"pending",reason:"FIRST_RECHARGE_SYNC_PENDING"}:synced.data;
    } catch(_){firstRecharge={state:"pending",reason:"FIRST_RECHARGE_SYNC_PENDING"};}
  }
  // Consumption is deliberately after the atomic credit. A retry safely completes consumption.
  let consumptionPending=false;
  if(consumptionState!=='CONSUMPTION_STATE_CONSUMED') {
    try {await consumeProduct(verified.productId,purchaseToken);} catch(_) {consumptionPending=true;}
  }
  // Confirmed credit is not undone by provider cleanup failure. Recovery stays on client.
  if(consumptionPending&&receiptContract!==2)return json({error:"PURCHASE_CONSUMPTION_PENDING"},503);
  return json({...data,ok:true,consumption_pending:consumptionPending,first_recharge:firstRecharge});
} catch(e){ console.error("Google Play verification requires recovery"); return json({error:e instanceof Error?e.message:"VERIFY_FAILED"},500); }});


