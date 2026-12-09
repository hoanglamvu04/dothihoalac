import Area from '../modules/taxonomy/area.model.js';
import {ensureNewsroomCommunes,readNewsroomCommunePlan} from '../modules/taxonomy/newsroomCommune.service.js';

const rootItems = [
  {
    name: 'Hòa Lạc',
    slug: 'hoa-lac',
    areaType: 'functional_zone',
    description: 'Khu vực trung tâm của nền tảng Đô Thị Hòa Lạc.',
    location: { type: 'Point', coordinates: [105.525, 21.01] },
  },
];

const childItems = [
  ['Thạch Hòa', 'thach-hoa', 'commune'],
  ['Bình Yên', 'binh-yen', 'commune'],
  ['Tân Xã', 'tan-xa', 'commune'],
  ['Hạ Bằng', 'ha-bang', 'commune'],
  ['Tây Phương', 'tay-phuong', 'commune'],
  ['Thạch Thất', 'thach-that', 'district'],
  ['Yên Xuân', 'yen-xuan', 'commune'],
  ['Đồng Trúc', 'dong-truc', 'commune'],
  ['Tiến Xuân', 'tien-xuan', 'commune'],
  ['Yên Bình', 'yen-binh', 'commune'],
  ['Phú Cát', 'phu-cat', 'commune'],
  ['Khu Công nghệ cao Hòa Lạc', 'khu-cong-nghe-cao-hoa-lac', 'functional_zone'],
  ['Đại học Quốc gia Hà Nội', 'dai-hoc-quoc-gia-ha-noi', 'functional_zone'],
  ['Khu đô thị Hòa Lạc', 'khu-do-thi-hoa-lac', 'urban_area'],
  ['Đại lộ Thăng Long', 'dai-lo-thang-long', 'project'],
];

export async function seedAreas() {
  // Fresh core seed creates the legacy catalog only when absent; never retype
  // an already configured commune or overwrite existing production metadata.
  await Area.init();
  const roots = {};
  for (const item of rootItems) {
    roots[item.slug] = await Area.findOneAndUpdate(
      { slug: item.slug },
      { $setOnInsert: { ...item, parentId: null, isActive: true, createdAt:new Date(), updatedAt:new Date() } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true, timestamps:false },
    );
  }

  const root = roots['hoa-lac'];
  const items = { ...roots };
  const communePlan=await readNewsroomCommunePlan();
  for (const [name, slug, areaType] of childItems) {
    const existing=communePlan.items.find(item=>item.key===slug&&item.area?.id);
    if(areaType==='commune'&&existing){items[slug]=await Area.findById(existing.area.id);continue;}
    if(areaType==='commune'&&communePlan.items.some(item=>item.key===slug&&['ambiguous','conflict'].includes(item.status)))continue;
    items[slug] = await Area.findOneAndUpdate(
      { slug },
      {
        $setOnInsert: {
          name,
          areaType,
          parentId: root._id,
          description: `Thông tin, nội dung và dữ liệu liên quan đến ${name}.`,
          isActive: true,
          createdAt:new Date(),updatedAt:new Date(),
        },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true, timestamps:false },
    );
  }
  const catalog=await ensureNewsroomCommunes();
  for(const entry of catalog.items.filter(item=>item.status==='ready')){
    if(!items[entry.area.slug])items[entry.area.slug]=await Area.findById(entry.area.id);
  }
  return items;
}
