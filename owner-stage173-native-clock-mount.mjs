// Exact #2889 current Stage173 source and #2891 verified Stage-only backend pins.
// Mount renders only private controls; no current permit or registration. Actual one-use proof required.
import {MOUNT_APPROVED,stage173StaticPins,trustAnchorsReady,runVerifiedRootPermitOnce} from './owner-stage173-native-clock-registration.mjs?v=8d3f6b960821';
import {mountFutureFounderCompactClockInput} from './owner-stage173-compact-mount.mjs?v=c83bea165e50';
export function mountStage173CompactRegistration(args){
 if(MOUNT_APPROVED!==true||!trustAnchorsReady())return;
 const activePinnedContract=Object.freeze({mountApproved:true,staticPins:stage173StaticPins(),runVerifiedRootPermitOnce});
 return mountFutureFounderCompactClockInput({...args,activePinnedContract});
}
