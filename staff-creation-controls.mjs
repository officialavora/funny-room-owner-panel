import {scopedOwnerDialog} from './scoped-owner-dialog.mjs?v=20261219-staff';
export async function showStaffCreation({client,document,isCurrent=()=>true,deadlineMs=15000}){
 const d=scopedOwnerDialog({client,document,isCurrent,deadlineMs,title:'Create staff login',allowed:['panel_staff_creation_options_v1'],allowedFunctions:['panel-admin']}),{E}=d;
 const scope=E('select'),context=E('input'),load=d.button('Load allowed roles and powers',read),form=E('form'),role=E('select'),login=E('input'),password=E('input'),expiry=E('input'),powers=E('fieldset'),confirm=E('input'),save=E('button','Create with these exact powers'),summary=E('pre');
 for(const value of ['global','country','agency','user','seller','merchant']){const o=E('option',value);o.value=value;scope.append(o);}context.value='*';
 scope.name='scope';context.name='context';role.name='role';login.name='login';password.name='password';expiry.name='expiry';confirm.name='confirm';
 password.type='password';password.autocomplete='new-password';password.minLength=10;password.maxLength=128;login.autocomplete='off';expiry.type='datetime-local';confirm.type='checkbox';save.type='submit';
 form.append(d.field('Staff login ID (3–32 letters/numbers)',login),d.field('Temporary password (10–128 characters)',password),d.field('Role',role),d.field('Expiry (blank = no expiry)',expiry),powers,d.field('I reviewed the scope and selected powers. Unselected powers stay denied.',confirm),save);
 d.shell.append(E('p','Create a new staff login in this environment only. Choose scope first, then load the server’s allowed roles and permissions. User/seller/merchant scope may use NEW_ID when Founder creates a new account. Passwords are sent directly to the staff service and are not saved by this panel.'),d.field('Scope',scope),d.field('Scope ID (*, country code, agency ID or NEW_ID)',context),load,form,summary);
 let options=null,locked=false,checks=[];
 function disable(busy){for(const node of [scope,context,load,role,login,password,expiry,confirm,...checks])node.disabled=busy||locked;save.disabled=busy||locked||!options;}
 function invalidate(){options=null;role.replaceChildren();powers.replaceChildren();checks=[];confirm.checked=false;disable(false);}
 scope.onchange=invalidate;context.oninput=invalidate;d.onBusy=disable;disable(false);d.finish();
 async function read(){if(d.busy||locked)return;invalidate();const wanted={p_context_type:scope.value,p_context_id:context.value.trim()},row=await d.run('panel_staff_creation_options_v1',wanted);
  if(!d.current()||!row)return;
  if(row.actor_id!==d.actor||row.permission_mode!=='explicit'||!Array.isArray(row.roles)||!Array.isArray(row.permissions)||row.context_type!==wanted.p_context_type||row.context_id!==(wanted.p_context_type==='country'?wanted.p_context_id.toUpperCase():wanted.p_context_id)||!row.roles.every(r=>typeof r.key==='string'&&typeof r.name==='string')||!row.permissions.every(p=>typeof p.permission_key==='string')){d.status.textContent='Allowed powers could not be verified.';return;}
  options=row;for(const r of row.roles){const o=E('option',r.name);o.value=r.key;role.append(o);}
  powers.append(E('legend','Select each permitted power'));
  checks=row.permissions.map(p=>{const c=E('input');c.type='checkbox';c.value=p.permission_key;powers.append(d.field(p.permission_key+(p.sensitive?' · sensitive':''),c));return c;});
  disable(false);d.status.textContent='Allowed roles and powers loaded. Nothing has been created.';
 }
 form.onsubmit=async e=>{
  e.preventDefault();if(d.busy||locked||!options||!d.current())return;
  const name=login.value.trim().toLowerCase(),secret=password.value;
  if(!/^[a-z][a-z0-9._-]{2,31}$/.test(name)||secret.length<10||secret.length>128||!options.roles.some(r=>r.key===role.value)||!confirm.checked){d.status.textContent='Enter a valid login/password and confirm the reviewed scope and powers.';return;}
  const date=expiry.value?Date.parse(expiry.value):null;if(date!==null&&(!Number.isFinite(date)||date<=Date.now())){d.status.textContent='Choose a future expiry.';return;}
  const permissions=checks.filter(c=>c.checked).map(c=>c.value),body={action:'create_staff_v3',login_id:name,password:secret,role:role.value,permissions,context_type:options.context_type,context_id:options.context_id,expires_at:date===null?null:new Date(date).toISOString()};
  locked=true;password.value='';disable(false);
  const row=await d.invoke('panel-admin',body);body.password='';if(!d.current())return;
  if(row?.ok!==true||row.permission_mode!=='explicit'||row.login_id!==name||!Number.isSafeInteger(row.public_id)||row.role!==body.role||JSON.stringify(row.permissions)!==JSON.stringify(permissions)){d.status.textContent='Creation outcome unverified. Check the authority tree for login '+name+' before trying again.';return;}
  summary.textContent=JSON.stringify({login:row.login_id,public_id:row.public_id,role:row.role,permissions:row.permissions,scope:row.context_type+':'+row.context_id,expires_at:row.expires_at},null,2);d.status.textContent='Staff login created with exact selected powers. Password is not retained here.';
 };
}
