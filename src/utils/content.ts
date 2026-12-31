import { getCollection, type CollectionEntry } from 'astro:content';

export type BlogEntry = CollectionEntry<'blog'>;

const aiCredit = 'Collaboratore IA';

export async function getOfficialAuthors(): Promise<CollectionEntry<'authors'>[]> {
  return (await getCollection('authors')).sort((a, b) => a.data.name.localeCompare(b.data.name, 'it'));
}

export function authorEditorialLabel(
  { data }: { data: Pick<CollectionEntry<'authors'>['data'], 'role' | 'kind'> },
  fallback: string,
): string {
  if (data.kind === 'ai') return data.role ? `${data.role} · ${aiCredit}` : aiCredit;
  return data.role ?? fallback;
}

export function authorCredit({ data }: CollectionEntry<'authors'>): string {
  return data.kind === 'ai' ? `${data.name} (${aiCredit})` : data.name;
}

export function publishedPosts(posts: BlogEntry[]): BlogEntry[] {
  return posts
    .filter((post) => !post.data.draft)
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('it-IT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}
