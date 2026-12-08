export function editorialPermissions(user) {
  const permissions=new Set(Array.isArray(user?.permissions)?user.permissions:[]);
  const system=permissions.has('manage_system');
  const create=system||permissions.has('create_article');
  const edit=system||permissions.has('edit_article');
  const publish=system||permissions.has('publish_article');
  const approve=publish||permissions.has('approve_article');
  return {create,edit,publish,approve,sync:create||edit,metadata:edit||approve,read:create||edit||approve};
}
export function editorialStatusAllowed(status,current,permissions) {
  if(status===current)return true;
  if(!permissions.metadata)return false;
  if(['scheduled','published'].includes(current)&&!permissions.publish)return false;
  if(['scheduled','published'].includes(status))return permissions.publish;
  if(['approved','needs_revision','rejected'].includes(status))return permissions.approve;
  return ['draft','pending_review'].includes(status);
}
export function vietnamScheduleInput(value) {
  if(!value)return '';
  const time=Date.parse(value);
  return Number.isFinite(time)?new Date(time+7*3600000).toISOString().slice(0,16):'';
}
export function vietnamScheduleIso(value) {
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value||''))return null;
  const date=new Date(value+':00+07:00');
  if(!Number.isFinite(date.getTime())||vietnamScheduleInput(date.toISOString())!==value)return null;
  return date.toISOString();
}
