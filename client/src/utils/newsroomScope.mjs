// NW01: retain archived source and data; never register archived public pages.
export const ARCHIVED_PUBLIC_PREFIXES = Object.freeze([
  '/cong-dong', '/bat-dong-san', '/nha-dat', '/viec-lam', '/thanh-vien', '/dang-bai', '/studio',
  '/tu-van', '/tu-van-kien-truc', '/uoc-tinh-chi-phi-xay-dung', '/tim-homestay', '/dat-villa',
]);
export const PUBLIC_STATIC_SLUGS = Object.freeze(['gioi-thieu','dieu-khoan-su-dung','chinh-sach-quyen-rieng-tu','quy-dinh-dang-bai']);
const under = (path, prefix) => path === prefix || path.startsWith(prefix + '/');
export const isPublicStaticSlug = slug => PUBLIC_STATIC_SLUGS.includes(String(slug || '').toLowerCase());
export function isArchivedPath(pathname) {
  let path;
  try { path = decodeURIComponent(String(pathname || '')).toLowerCase().replace(/\/+$/, '') || '/'; }
  catch { return true; }
  return ARCHIVED_PUBLIC_PREFIXES.some(prefix => under(path, prefix)) || (under(path, '/trang') && !isPublicStaticSlug(path.slice('/trang/'.length)));
}
export const NEWSROOM_NAV_ITEMS = Object.freeze([
  { key:'home',label:'Trang chủ',to:'/' }, { key:'news',label:'Mới nhất',to:'/tin-tuc' },
  { key:'planning',label:'Quy hoạch',to:'/tin-tuc?category=quy-hoach' },
  { key:'search',label:'Tìm kiếm',to:'/tim-kiem' }, { key:'account',label:'Tài khoản',to:'/tai-khoan' },
]);
export function isNewsroomNavActive(key, pathname, search = '') {
  const path = pathname.replace(/\/+$/, '') || '/';
  const planning = path === '/tin-tuc' && new URLSearchParams(search).get('category') === 'quy-hoach';
  switch (key) {
    case 'home': return path === '/';
    case 'news': return under(path, '/tin-tuc') && !planning;
    case 'planning': return planning || path === '/quy-hoach';
    case 'search': return path === '/tim-kiem';
    case 'account': return under(path, '/tai-khoan');
    default: return false;
  }
}
export function newsSearchLocation(search = '') {
  const source = new URLSearchParams(search);
  const next = new URLSearchParams();
  for (const key of ['q','category','area','date','page']) {
    const value = source.get(key);
    if (value) next.set(key,value);
  }
  if (source.get('sort') === 'popular') next.set('sort','popular');
  return { pathname:'/tin-tuc', search:next.size ? '?' + next.toString() : '' };
}
