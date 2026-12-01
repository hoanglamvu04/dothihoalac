// A decorative category illustration is not a photo of the story or property.
const normalize = (value) => String(value ?? '').normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd')
  .replace(/[^a-z0-9]+/g, ' ').trim();

export function homeMediaFallback(item = {}, kind = 'news') {
  if (kind === 'property') return { theme: 'property', label: 'Bất động sản' };
  if (kind === 'community') return { theme: 'community', label: 'Cộng đồng' };
  const category = item?.primaryCategoryId;
  const label = typeof category?.name === 'string' ? category.name.trim() : '';
  const key = normalize([category?.slug, label].filter(Boolean).join(' '));
  if (/\b(quy hoach|do thi|ban do)\b/.test(key)) return { theme: 'planning', label: label || 'Quy hoạch' };
  if (/\b(ha tang|giao thong|du an|xay dung|dtxd)\b/.test(key)) return { theme: 'infrastructure', label: label || 'Hạ tầng & dự án' };
  if (/\b(giao duc|truong hoc|dao tao)\b/.test(key)) return { theme: 'education', label: label || 'Giáo dục' };
  if (/\b(kinh te|thuong mai|doanh nghiep|viec lam)\b/.test(key)) return { theme: 'economy', label: label || 'Kinh tế' };
  return { theme: 'news', label: label || 'Tin Hòa Lạc' };
}
