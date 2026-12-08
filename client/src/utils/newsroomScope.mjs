// NW01: retain archived source and data; never register archived public pages.
export const ARCHIVED_PUBLIC_PREFIXES = Object.freeze([
  '/cong-dong', '/bat-dong-san', '/nha-dat', '/viec-lam', '/thanh-vien', '/dang-bai', '/studio',
  '/tu-van', '/tu-van-kien-truc', '/uoc-tinh-chi-phi-xay-dung', '/tim-homestay', '/dat-villa',
]);
export const ARCHIVED_ADMIN_PREFIXES = Object.freeze(['/quan-tri/cong-dong','/quan-tri/nha-dat','/quan-tri/viec-lam']);
export const PUBLIC_STATIC_SLUGS = Object.freeze(['gioi-thieu','dieu-khoan-su-dung','chinh-sach-quyen-rieng-tu','quy-dinh-dang-bai']);
const under = (path, prefix) => path === prefix || path.startsWith(prefix + '/');
export const isPublicStaticSlug = slug => PUBLIC_STATIC_SLUGS.includes(String(slug || '').toLowerCase());
export function isArchivedPath(pathname) {
  let path;
  try { path = decodeURIComponent(String(pathname || '')).toLowerCase().replace(/\/+$/, '') || '/'; }
  catch { return true; }
  return [...ARCHIVED_PUBLIC_PREFIXES, ...SUSPENDED_ACCOUNT_PREFIXES, ...ARCHIVED_ADMIN_PREFIXES].some(prefix => under(path, prefix)) || (under(path, '/trang') && !isPublicStaticSlug(path.slice('/trang/'.length)));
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

export const SUSPENDED_ACCOUNT_PREFIXES = Object.freeze([
  '/tai-khoan/noi-dung','/tai-khoan/bai-viet','/tai-khoan/tin-nha-dat',
  '/tai-khoan/tim-kiem-da-luu','/tai-khoan/hoat-dong','/tai-khoan/bao-cao',
]);
export function newsroomNotificationDestination(value) {
  const fallback = '/tai-khoan/thong-bao';
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') ||
      value.includes('\\') || value.length > 1024 || /[\u0000-\u001f\u007f]/.test(value)) return fallback;
  try {
    const url = new URL(value,'https://dothihoalac.vn');
    if (url.origin !== 'https://dothihoalac.vn' || isArchivedPath(url.pathname)) return fallback;
    const path = url.pathname.toLowerCase();
    if (!under(path,'/tin-tuc') && !under(path,'/gui-tin') && path !== fallback) return fallback;
    return url.pathname + url.search + url.hash;
  } catch { return fallback; }
}

const NEWSROOM_SITE = 'https://dothihoalac.vn';
const NEWSROOM_HOSTS = new Set(['dothihoalac.vn', 'www.dothihoalac.vn', 'dothihoalac.com', 'www.dothihoalac.com']);
export function isArchivedInternalHref(value, basePath = '/') {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const base = new URL(basePath, NEWSROOM_SITE);
    const url = new URL(value.trim(), base);
    if (url.origin !== base.origin && !NEWSROOM_HOSTS.has(url.hostname.toLowerCase())) return false;
    const pathname = decodeURIComponent(url.pathname).replace(/\\/g, '/').replace(/\/{2,}/g, '/');
    return isArchivedPath(new URL(pathname, NEWSROOM_SITE).pathname);
  } catch { return true; }
}
