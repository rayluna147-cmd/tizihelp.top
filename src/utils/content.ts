import { getCollection, type CollectionEntry } from 'astro:content';

export type AnyDoc =
  | CollectionEntry<'articles'>
  | CollectionEntry<'guides'>
  | CollectionEntry<'help'>
  | CollectionEntry<'knowledge'>
  | CollectionEntry<'reviews'>;

export async function getAllDocs(): Promise<AnyDoc[]> {
  const [articles, guides, help, knowledge, reviews] = await Promise.all([
    getCollection('articles', ({ data }) => !data.draft),
    getCollection('guides', ({ data }) => !data.draft),
    getCollection('help', ({ data }) => !data.draft),
    getCollection('knowledge', ({ data }) => !data.draft),
    getCollection('reviews', ({ data }) => !data.draft),
  ]);

  return [...articles, ...guides, ...help, ...knowledge, ...reviews].sort(
    (a, b) => a.data.order - b.data.order
  );
}

export async function getDocByTargetUrl(targetUrl: string): Promise<AnyDoc | undefined> {
  const normalized = targetUrl.endsWith('/') ? targetUrl : `${targetUrl}/`;
  const docs = await getAllDocs();
  return docs.find((d) => {
    const u = d.data.targetUrl.endsWith('/') ? d.data.targetUrl : `${d.data.targetUrl}/`;
    return u === normalized;
  });
}

export async function getDocsBySection(section: AnyDoc['data']['section']): Promise<AnyDoc[]> {
  const docs = await getAllDocs();
  return docs.filter((d) => d.data.section === section);
}
