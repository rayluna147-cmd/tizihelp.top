import { defineCollection, z } from 'astro:content';

const faqItemSchema = z.object({
  q: z.string(),
  a: z.string(),
});

const sourceItemSchema = z.object({
  label: z.string(),
  type: z.enum([
    '官方资料',
    '用户提供资料',
    '本站独立测试',
    '历史测试资料',
    '第三方资料',
    '待核实信息',
  ]),
  url: z.string().optional(),
  note: z.string().optional(),
});

const baseArticleSchema = z.object({
  title: z.string(),
  description: z.string(),
  slug: z.string().optional(),
  section: z.enum([
    'airport',
    'clients',
    'platform',
    'subscription',
    'help',
    'routes',
    'ip',
    'protocol',
    'guides',
    'knowledge',
    'reviews',
  ]),
  categoryLabel: z.string(),
  contentType: z.enum(['教程', '故障解决', '品牌档案', '技术百科', '选型指南']),
  directAnswer: z.string(),
  keywords: z.array(z.string()).default([]),
  updatedAt: z.string(),
  publishedAt: z.string(),
  readingTime: z.string().optional(),
  manualCode: z.string(),
  featured: z.boolean().default(false),
  order: z.number().default(100),
  draft: z.boolean().default(false),
  schemaType: z.enum(['Article', 'TechArticle', 'HowTo', 'BlogPosting']).default('Article'),
  faqs: z.array(faqItemSchema).default([]),
  sources: z.array(sourceItemSchema).default([]),
  relatedUrls: z.array(z.object({ title: z.string(), url: z.string() })).default([]),
  prevUrl: z.object({ title: z.string(), url: z.string() }).optional(),
  nextUrl: z.object({ title: z.string(), url: z.string() }).optional(),
  targetUrl: z.string(),
});

export const collections = {
  articles: defineCollection({ type: 'content', schema: baseArticleSchema }),
  guides: defineCollection({ type: 'content', schema: baseArticleSchema }),
  help: defineCollection({ type: 'content', schema: baseArticleSchema }),
  knowledge: defineCollection({ type: 'content', schema: baseArticleSchema }),
  reviews: defineCollection({ type: 'content', schema: baseArticleSchema }),
};
