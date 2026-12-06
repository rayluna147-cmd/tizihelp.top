import type { APIRoute } from 'astro';
import { getAllDocs } from '@utils/content';
import { ALL_BRANDS } from '@data/brands/index';

export const GET: APIRoute = async () => {
  const docs = await getAllDocs();

  const docItems = docs.map((d) => ({
    title: d.data.title,
    description: d.data.description,
    url: d.data.targetUrl,
    type: d.data.contentType,
    category: d.data.categoryLabel,
    code: d.data.manualCode,
    keywords: d.data.keywords,
  }));

  const brandItems = ALL_BRANDS.map((b) => ({
    title: b.brandName,
    description: b.description,
    url: `/brands/${b.slug}/`,
    type: '品牌档案',
    category: '品牌数据库',
    code: b.brandId,
    keywords: [...b.aliases, ...b.routes, ...b.protocols],
  }));

  return new Response(JSON.stringify([...docItems, ...brandItems]), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
