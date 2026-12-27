// HELD b240 actual #2902 neutral; no mounting until actual source/backend proof and explicit review.
// Mount renders only private controls; no current permit or registration. Actual one-use proof required.
import {MOUNT_APPROVED,stage173StaticPins,trustAnchorsReady,runVerifiedRootPermitOnce} from './owner-stage173-native-clock-registration.mjs?v=ca5681f1368e';
import {mountFutureFounderCompactClockInput} from './owner-stage173-compact-mount.mjs?v=2171523f31df';
export function mountStage173CompactRegistration(args){
 if(MOUNT_APPROVED!==true||!trustAnchorsReady())return;
 const activePinnedContract=Object.freeze({mountApproved:true,staticPins:stage173StaticPins(),runVerifiedRootPermitOnce});
 return mountFutureFounderCompactClockInput({...args,activePinnedContract});
}
