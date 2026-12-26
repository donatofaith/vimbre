export function relatedPosts<T extends { slug: string; title: string; description?: string; published: string }>(posts: T[], post: T, count?: number): T[]
