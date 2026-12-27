// HELD: this exact prospective Stage173 module has verified #2876 source pins only.
// Actor/key/nonce/backend/owner approval are not yet qualified and mount remains literal OFF.
import {MOUNT_APPROVED,stage173StaticPins,trustAnchorsReady,runVerifiedRootPermitOnce} from './owner-stage173-native-clock-registration.mjs?v=3115bf1a2694';
import {mountFutureFounderCompactClockInput} from './owner-stage173-compact-mount.mjs?v=c83bea165e50';
export function mountStage173CompactRegistration(args){
 if(MOUNT_APPROVED!==true||!trustAnchorsReady())return;
 const activePinnedContract=Object.freeze({mountApproved:true,staticPins:stage173StaticPins(),runVerifiedRootPermitOnce});
 return mountFutureFounderCompactClockInput({...args,activePinnedContract});
}
