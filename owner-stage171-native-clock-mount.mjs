// HELD: this exact prospective Stage171 module has verified #2838 source pins only.
// Actor/key/nonce/backend/owner approval are not yet qualified and mount remains literal OFF.
import {MOUNT_APPROVED,stage171StaticPins,trustAnchorsReady,runVerifiedRootPermitOnce} from './owner-stage171-native-clock-registration.mjs?v=2759c44c7c5e';
import {mountFutureFounderCompactClockInput} from './owner-stage171-compact-mount.mjs?v=fac4c89d3c65';
export function mountStage171CompactRegistration(args){
 if(MOUNT_APPROVED!==true||!trustAnchorsReady())return;
 const activePinnedContract=Object.freeze({mountApproved:true,staticPins:stage171StaticPins(),runVerifiedRootPermitOnce});
 return mountFutureFounderCompactClockInput({...args,activePinnedContract});
}
