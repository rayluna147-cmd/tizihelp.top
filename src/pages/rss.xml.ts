import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getAllDocs } from '@utils/content';
import { SITE } from '@utils/site';

export async function GET(context: APIContext) {
  const docs = await getAllDocs();

  return rss({
    title: `${SITE.brandZh}｜${SITE.brandEn} — 中文网络帮助中心`,
    description: SITE.descriptionDefault,
    site: context.site ?? SITE.domain,
    items: docs.map((doc) => ({
      title: doc.data.title,
      description: doc.data.description,
      pubDate: new Date(doc.data.publishedAt),
      link: doc.data.targetUrl,
    })),
    customData: `<language>zh-cn</language>`,
  });
}
