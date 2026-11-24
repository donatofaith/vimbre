import type { BlogPost } from '../features/public/blog-content'
export function serializeStructuredData(value: Record<string, unknown>): string
export function articleData(post: BlogPost): Record<string, unknown>
export function blogIndexData(): Record<string, unknown>

export function faqData(entries: [string, string][]): Record<string, unknown>
