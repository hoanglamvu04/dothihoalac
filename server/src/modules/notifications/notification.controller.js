import * as s from './newsroomNotification.service.js';
import { sendSuccess } from '../../utils/apiResponse.js';
const noStore = res => res.set('Cache-Control', 'private, no-store');
export async function list(req, res) {
  noStore(res);
  const r = await s.listNewsroomNotifications(req.user._id, req.query);
  return sendSuccess(res, { data: r.items, meta: r.meta });
}
export async function count(req, res) {
  noStore(res);
  return sendSuccess(res, { data: { count: await s.newsroomUnreadCount(req.user._id) } });
}
export async function read(req, res) {
  noStore(res);
  return sendSuccess(res, { data: await s.readNewsroomNotification(req.user._id, req.params.id) });
}
export async function readAll(req, res) {
  noStore(res);
  return sendSuccess(res, { data: await s.readAllNewsroomNotifications(req.user._id) });
}
export async function remove(req, res) {
  noStore(res);
  return sendSuccess(res, { data: await s.removeNewsroomNotification(req.user._id, req.params.id) });
}
export async function prefs(req, res) {
  noStore(res);
  return sendSuccess(res, { data: await s.newsroomPreferences(req.user._id) });
}
export async function updatePrefs(req, res) {
  noStore(res);
  return sendSuccess(res, { data: await s.updateNewsroomPreferences(req.user._id, req.body.preferences), message: 'Đã cập nhật cài đặt thông báo.' });
}
