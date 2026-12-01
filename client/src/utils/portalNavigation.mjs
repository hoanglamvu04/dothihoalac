// Central public destinations: keep aliases, navigation and Home filters consistent.
export const PORTAL_LINKS = Object.freeze({
  maps: 'https://maps.dothihoalac.vn/',
  architecture: 'https://www.kientruchoalac.com/',
});
export const PORTAL_NAV_ITEMS = Object.freeze([
  { key: 'home', to: '/', label: 'Trang chủ' },
  { key: 'news', to: '/tin-tuc', label: 'Tin tức' },
  { key: 'planning', to: '/tin-tuc?category=quy-hoach', label: 'Quy hoạch' },
  { key: 'property', to: '/bat-dong-san', label: 'Bất động sản' },
  { key: 'jobs', to: '/viec-lam', label: 'Việc làm' },
  { key: 'community', to: '/cong-dong', label: 'Cộng đồng' },
  { key: 'account', to: '/tai-khoan', label: 'Tài khoản' },
]);
export const PROPERTY_HOME_TABS = Object.freeze([
  { label: 'Tất cả', to: '/bat-dong-san' },
  { label: 'Nhà ở', to: '/bat-dong-san?propertyType=house' },
  { label: 'Đất nền', to: '/bat-dong-san?propertyType=land' },
  { label: 'Căn hộ', to: '/bat-dong-san?propertyType=apartment' },
  { label: 'Shophouse', to: '/bat-dong-san?propertyType=shophouse' },
]);
export function isPortalNavActive(key, pathname, search = '') {
  const path = pathname.replace(/\/+$/, '') || '/';
  const under = (base) => path === base || path.startsWith(base + '/');
  const planning = path === '/tin-tuc' && new URLSearchParams(search).get('category') === 'quy-hoach';
  switch (key) {
    case 'home': return path === '/';
    case 'news': return under('/tin-tuc') && !planning;
    case 'planning': return planning || path === '/quy-hoach';
    case 'property': return under('/bat-dong-san') || under('/nha-dat');
    case 'jobs': return under('/viec-lam');
    case 'community': return under('/cong-dong');
    case 'account': return under('/tai-khoan');
    default: return false;
  }
}
export function legacyPropertyLocation(search = '', hash = '') {
  return { pathname: '/bat-dong-san', search, hash };
}
