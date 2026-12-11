import FormField from '../common/FormField';
import { useTaxonomy } from '../../context/TaxonomyContext';
import { newsroomCommuneAreas } from '../../utils/newsroomEditorial.mjs';

export default function TaxonomyFields({
  scope,
  categoryId,
  areaId,
  tagIds = [],
  onChange,
  categoryRequired = false,
  areaRequired = false,
  showCategory = true,
  showArea = true,
  showTags = true,
}) {
  const { categoriesFor, areas, tags } = useTaxonomy();
  const categories = categoriesFor(scope);
  const communeOptions=scope==='article'?newsroomCommuneAreas(areas).filter(item=>item.slug).map(item=>({name:'Xã '+item.name,record:areas.find(area=>area.slug===item.slug)})).filter(item=>item.record):[];
  const communeIds=new Set(communeOptions.map(item=>String(item.record._id)));
  const otherAreas=areas.filter(item=>!communeIds.has(String(item._id)));

  const toggleTag = (id) => {
    const next = tagIds.includes(id)
      ? tagIds.filter((value) => value !== id)
      : [...tagIds, id];
    onChange('tagIds', next);
  };

  return (
    <>
      {showCategory || showArea ? (
        <div
          className={
            showCategory && showArea ? 'form-grid form-grid--2' : 'form-grid'
          }
        >
          {showCategory ? (
            <FormField label="Chuyên mục" required={categoryRequired}>
              <select
                value={categoryId || ''}
                onChange={(event) =>
                  onChange('primaryCategoryId', event.target.value || null)
                }
              >
                <option value="">Chọn chuyên mục</option>
                {categories.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </FormField>
          ) : null}

          {showArea ? (
            <FormField label="Khu vực" required={areaRequired}>
              <select
                value={areaId || ''}
                onChange={(event) =>
                  onChange('primaryAreaId', event.target.value || null)
                }
              >
                <option value="">Chọn khu vực</option>
                {communeOptions.length?<optgroup label="9 xã Newsroom">
                  {communeOptions.map(item=><option key={item.record._id} value={item.record._id}>{item.name}</option>)}
                </optgroup>:null}
                {scope==='article'&&communeOptions.length?<optgroup label="Địa bàn khác">
                  {otherAreas.map(item=><option key={item._id} value={item._id}>{item.name} ({item.areaType||'khác'} · {item.slug})</option>)}
                </optgroup>:otherAreas.map(item=><option key={item._id} value={item._id}>{item.name}</option>)}
              </select>
            </FormField>
          ) : null}
        </div>
      ) : null}

      {showTags ? (
        <FormField label="Thẻ chủ đề">
          <div className="tag-selector">
            {tags.slice(0, 30).map((tag) => (
              <button
                type="button"
                key={tag._id}
                className={tagIds.includes(tag._id) ? 'is-active' : ''}
                onClick={() => toggleTag(tag._id)}
              >
                #{tag.name}
              </button>
            ))}
          </div>
        </FormField>
      ) : null}
    </>
  );
}
