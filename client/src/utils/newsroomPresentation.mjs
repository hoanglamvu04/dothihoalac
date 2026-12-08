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

export const PRESENTATION_OPTIONS=Object.freeze([
  ['standard','Tin / bài thông thường'],['longform','Longform – bài chuyên đề dài'],['photo','Phóng sự ảnh'],['video','Bài video'],
]);
export function headingOutline(headings=[],limit=16) {
  return headings.map((heading,index)=>({id:'nr-section-'+(index+1),label:String(heading?.label||'').trim().replace(/\s+/g,' ').slice(0,180),level:heading?.level===3?3:2,index})).filter(heading=>heading.label).slice(0,limit);
}
