import ApiError from '../../utils/ApiError.js';
export function canonicalEditorialVideo(value) {
  if(typeof value!=='string'||!value.trim()||value.length>2000)return '';
  try {
    const u=new URL(value.trim());
    if(u.protocol!=='https:'||u.username||u.password||u.port)return '';
    const host=u.hostname.toLowerCase();
    let id='';
    if(host==='youtu.be')id=u.pathname.split('/').filter(Boolean)[0]||'';
    else if(['www.youtube.com','youtube.com','m.youtube.com'].includes(host)){
      if(u.pathname==='/watch')id=u.searchParams.get('v')||'';
      else if(/^\/shorts\/[A-Za-z0-9_-]{11}\/?$/.test(u.pathname))id=u.pathname.split('/')[2];
    }
    if(/^[A-Za-z0-9_-]{11}$/.test(id))return 'https://www.youtube.com/watch?v='+id;
    if(['vimeo.com','www.vimeo.com'].includes(host)&&/^\/\d{1,12}\/?$/.test(u.pathname))return 'https://vimeo.com/'+u.pathname.split('/')[1];
    return '';
  } catch{return '';}
}

export function normalizePresentation(value={}) {
  const format=value?.format||'standard';
  if(!['standard','longform','photo','video'].includes(format))throw new ApiError(422,'Định dạng bài không hợp lệ.','EDITORIAL_FORMAT_INVALID');
  const credit=String(value?.credit||'').trim();
  const rightsConfirmed=value?.rightsConfirmed===true;
  if(credit.length>500)throw new ApiError(422,'Nguồn media quá dài.','EDITORIAL_MEDIA_CREDIT_INVALID');
  if(['photo','video'].includes(format)&&(!rightsConfirmed||!credit))throw new ApiError(422,'Cần ghi nguồn và xác nhận quyền sử dụng ảnh/video.','EDITORIAL_MEDIA_RIGHTS_REQUIRED');
  const videoUrl=format==='video'?canonicalEditorialVideo(value?.videoUrl):'';
  if(format==='video'&&!videoUrl)throw new ApiError(422,'Chỉ hỗ trợ liên kết video YouTube/Vimeo công khai hợp lệ.','EDITORIAL_VIDEO_URL_INVALID');
  return {format,credit,rightsConfirmed,videoUrl};
}
export function publicPresentation(value) {
  try {
    const {format,credit,rightsConfirmed,videoUrl}=normalizePresentation(value||{});
    return {format,...(rightsConfirmed&&credit?{credit}:{}),...(videoUrl?{videoUrl}:{})};
  } catch{return {format:'standard'};}
}
