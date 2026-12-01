import test from 'node:test';
import assert from 'node:assert/strict';
import { isPortalNavActive, legacyPropertyLocation, PORTAL_LINKS, PORTAL_NAV_ITEMS, PROPERTY_HOME_TABS } from '../src/utils/portalNavigation.mjs';

test('news and planning have mutually exclusive active state', () => {
  assert.equal(isPortalNavActive('news', '/tin-tuc', '?category=quy-hoach'), false);
  assert.equal(isPortalNavActive('planning', '/tin-tuc', '?category=quy-hoach'), true);
  assert.equal(isPortalNavActive('news', '/tin-tuc/bai-viet', ''), true);
  assert.equal(isPortalNavActive('planning', '/tin-tuc/bai-viet', ''), false);
});
test('property alias preserves query and hash', () => {
  assert.deepEqual(legacyPropertyLocation('?propertyType=house&page=2', '#ket-qua'), { pathname: '/bat-dong-san', search: '?propertyType=house&page=2', hash: '#ket-qua' });
  assert.ok(isPortalNavActive('property', '/nha-dat/can-ho'));
  assert.ok(isPortalNavActive('property', '/bat-dong-san/can-ho'));
  assert.equal(isPortalNavActive('property', '/bat-dong-san-khac'), false);
});
test('home links use canonical property route and real filter parameter', () => {
  assert.deepEqual(PROPERTY_HOME_TABS.map(({ to }) => new URL(to, 'https://dothihoalac.vn').pathname), Array(5).fill('/bat-dong-san'));
  assert.equal(new URL(PROPERTY_HOME_TABS[1].to, 'https://dothihoalac.vn').searchParams.get('propertyType'), 'house');
  assert.equal(new Set(PORTAL_NAV_ITEMS.map(({ key }) => key)).size, PORTAL_NAV_ITEMS.length);
  assert.equal(new URL(PORTAL_LINKS.maps).hostname, 'maps.dothihoalac.vn');
  assert.equal(new URL(PORTAL_LINKS.architecture).protocol, 'https:');
});
