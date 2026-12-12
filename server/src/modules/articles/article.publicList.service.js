import mongoose from 'mongoose';

import Content from '../contents/content.model.js';
import Category from '../taxonomy/category.model.js';
import Area from '../taxonomy/area.model.js';
import Tag from '../taxonomy/tag.model.js';

import {
  parsePagination,
  buildPaginationMeta,
} from '../../utils/pagination.js';

import { planArticleSearch, articleKeywordClauses, articleRelevanceExpression } from './articleSearch.js';
import ApiError from '../../utils/ApiError.js';

const PUBLIC_PREVIEW_MAX_CHARS = 280;

function normalize(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizePreviewText(value) {
  return normalize(value).replace(/\s+/g, ' ');
}

function publicPreviewFor(item) {
  const summary = normalizePreviewText(item?.summary);
  if (summary) return summary.slice(0, PUBLIC_PREVIEW_MAX_CHARS);

  const title = normalizePreviewText(item?.title);
  let body = normalizePreviewText(item?.bodyText);

  // Một số dữ liệu cũ có thể chứa lại tiêu đề ở đầu bodyText. Không để phần
  // xem trước trên card lặp nguyên tiêu đề ngay bên dưới headline.
  if (
    title &&
    body.toLocaleLowerCase('vi-VN').startsWith(title.toLocaleLowerCase('vi-VN'))
  ) {
    body = body
      .slice(title.length)
      .replace(/^[\s:;,.!–—-]+/, '')
      .trim();
  }

  return body.slice(0, PUBLIC_PREVIEW_MAX_CHARS);
}

function toPublicListItem(item) {
  const preview = publicPreviewFor(item);
  const publicItem = { ...item };
  delete publicItem.bodyText;

  return {
    ...publicItem,
    // Chỉ ở API danh sách: nếu biên tập viên chưa nhập sapo thì dùng một
    // đoạn thân bài ngắn làm preview. Không ghi ngược fallback này vào DB.
    summary: normalizePreviewText(item?.summary) || preview,
  };
}

function splitValues(value) {
  return [
    ...new Set(
      normalize(value)
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
}

async function resolveTaxonomyIds(Model, values, extraFilter = {}) {
  const normalized = splitValues(values);
  if (!normalized.length) return [];

  const objectIds = normalized.filter((value) =>
    mongoose.isValidObjectId(value),
  );

  const slugs = normalized
    .filter((value) => !mongoose.isValidObjectId(value))
    .map((value) => value.toLowerCase());

  const clauses = [];
  if (objectIds.length) clauses.push({ _id: { $in: objectIds } });
  if (slugs.length) clauses.push({ slug: { $in: slugs } });

  const documents = await Model.find({
    isActive: true,
    ...extraFilter,
    ...(clauses.length ? { $or: clauses } : {}),
  })
    .select('_id')
    .lean();

  return documents.map((item) => item._id);
}

function parseOptionalDate(value, fieldName) {
  const normalized = normalize(value);
  if (!normalized) return null;

  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(
      422,
      `${fieldName} không hợp lệ.`,
      'INVALID_DATE',
      { field: fieldName, value },
    );
  }

  return date;
}

export async function listPublicArticles(query = {}) {
  const { page, limit, skip } = parsePagination(query);

  const categoryValues = query.categories || query.category || '';
  const areaValues = query.areas || query.area || '';

  const [categoryIds, areaIds, tagIds] = await Promise.all([
    resolveTaxonomyIds(Category, categoryValues, {
      contentScope: { $in: ['article', 'all'] },
    }),
    resolveTaxonomyIds(Area, areaValues),
    resolveTaxonomyIds(Tag, query.tag || ''),
  ]);

  if (splitValues(categoryValues).length && !categoryIds.length) {
    return {
      items: [],
      meta: buildPaginationMeta({ page, limit, total: 0 }),
    };
  }

  if (splitValues(areaValues).length && !areaIds.length) {
    return {
      items: [],
      meta: buildPaginationMeta({ page, limit, total: 0 }),
    };
  }

  if (splitValues(query.tag).length && !tagIds.length) {
    return { items: [], meta: buildPaginationMeta({ page, limit, total: 0 }) };
  }

  const filter = {
    contentType: 'article',
    status: 'published',
    visibility: 'public',
    deletedAt: null,
    ...(query.sort === 'popular' ? { viewCount: { $gt: 0 } } : {}),
  };

  const and = [];

  if (categoryIds.length) {
    and.push({
      $or: [
        { primaryCategoryId: { $in: categoryIds } },
        { categoryIds: { $in: categoryIds } },
      ],
    });
  }

  if (areaIds.length) {
    and.push({
      $or: [
        { primaryAreaId: { $in: areaIds } },
        { areaIds: { $in: areaIds } },
      ],
    });
  }

  if (tagIds.length) {
    and.push({ tagIds: { $in: tagIds } });
  }

  const keyword = normalize(query.q);
  const searchPlan = planArticleSearch(keyword);
  if(searchPlan.invalid)return {items:[],meta:buildPaginationMeta({page,limit,total:0})};
  and.push(...articleKeywordClauses(searchPlan));

  const publishedFrom = parseOptionalDate(
    query.publishedFrom,
    'publishedFrom',
  );

  const publishedTo = parseOptionalDate(
    query.publishedTo,
    'publishedTo',
  );

  if (publishedFrom && publishedTo && publishedFrom > publishedTo) {
    throw new ApiError(
      422,
      'Khoảng ngày đăng không hợp lệ.',
      'INVALID_DATE_RANGE',
    );
  }

  // An explicit date range takes precedence over the natural-language date.
  const from=publishedFrom||(!publishedTo?searchPlan.range?.from:null);
  const to=publishedTo||(!publishedFrom?searchPlan.range?.to:null);
  if(from||to){
    filter.publishedAt={};
    if(from)filter.publishedAt.$gte=from;
    if(to)filter.publishedAt.$lte=to;
  }

  if (and.length) filter.$and = and;

  const sort =
    query.sort === 'popular'
      ? { viewCount: -1, publishedAt: -1, _id: -1 }
      : { publishedAt: -1, createdAt: -1, _id: -1 };

  const ranked=query.sort==='relevance'&&searchPlan.terms.length>0&&!searchPlan.latest;
  const populateList = cursor => cursor
      // bodyText được select tạm ở server chỉ để tạo excerpt. Dữ liệu đầy đủ
      // này bị loại trước khi trả response, tránh làm payload public phình to.
      .select('+bodyText')
      .populate({
        path: 'authorId',
        select: 'username displayName status',
      })
      .populate({
        path: 'primaryCategoryId',
        select: 'name slug contentScope description',
      })
      .populate({
        path: 'primaryAreaId',
        select: 'name slug areaType description',
      })
      .populate({
        path: 'thumbnailMediaId',
        match: { status: 'active', deletedAt: null },
        select: 'provider publicId assetId url secureUrl resourceType format width height fileSize altText status',
      })
      .lean();

  async function findPage(){
    if(!ranked){
      const cursor=Content.find(filter).sort(sort).skip(skip).limit(limit);
      if(keyword)cursor.maxTimeMS(8000);
      return populateList(cursor);
    }
    const ids=await Content.aggregate([
      {$match:filter},
      {$set:{__newsSearchRank:articleRelevanceExpression(searchPlan)}},
      {$sort:{__newsSearchRank:-1,publishedAt:-1,createdAt:-1,_id:-1}},
      {$skip:skip},{$limit:limit},{$project:{_id:1}},
    ]).allowDiskUse(true).option({maxTimeMS:8000});
    if(!ids.length)return [];
    // Hydrate only the page through the original safe projection/population.
    // Recheck public and selected filters in case an article was changed.
    const items=await populateList(Content.find({...filter,_id:{$in:ids.map(row=>row._id)}}).maxTimeMS(8000));
    const byId=new Map(items.map(item=>[String(item._id),item]));
    return ids.map(row=>byId.get(String(row._id))).filter(Boolean);
  }
  const count=Content.countDocuments(filter);
  if(keyword)count.maxTimeMS(8000);
  const [items,total]=await Promise.all([findPage(),count]);

  return {
    items: items.map(toPublicListItem),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}
