export const PAGE_READ_RPCS=Object.freeze(['current_staff_access','current_authority_contexts','owner_active_bans','owner_ban_history_v1','owner_evidence_vault','owner_finance_activity_report','owner_load_payment_controls','owner_moderation_queue','owner_operation_history','owner_ops_dashboard','owner_role_summary','owner_settlement_queue','owner_withdrawal_history','panel_staff_tree','staff_dashboard_counts','staff_list_organizations','staff_list_rooms','staff_list_users_v2']);
export async function readPanelData(client,name,args={}, {timeoutMs=15000,setTimer=setTimeout,clearTimer=clearTimeout,isCurrent=()=>true}={}){
 if(!PAGE_READ_RPCS.includes(name)&&name!=='owner_read_backend_inventory_v1'&&name!=='owner_read_operational_readiness_v1')throw Error('Unsupported page read');
 if(!Number.isInteger(timeoutMs)||timeoutMs<1||timeoutMs>15000)throw Error('Invalid read deadline');
 const controller=new AbortController();let timer;
 const retired=()=>{controller.abort();return Object.assign(Error('Page read retired'),{code:'OWNER_PAGE_READ_RETIRED'})};
 try{
  const response=await Promise.race([
   Promise.resolve().then(()=>{if(!isCurrent())throw retired();const query=client.rpc(name,args);return typeof query?.abortSignal==='function'?query.abortSignal(controller.signal):query}),
   new Promise((_,reject)=>{timer=setTimer(()=>{reject(Object.assign(Error('Page read timed out. Retry when connected.'),{code:'OWNER_PAGE_READ_TIMEOUT'}));controller.abort();},timeoutMs)}),
  ]);
  if(!isCurrent())throw retired();
  if(response?.error)throw response.error;
  if(!response||!Object.prototype.hasOwnProperty.call(response,'data'))throw Error('Page response could not be verified');
  return response.data;
 }finally{clearTimer(timer)}
}

