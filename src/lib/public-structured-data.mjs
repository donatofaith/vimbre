import { blogAuthor } from './blog-author.mjs'
import { blogImage } from './blog-image.mjs'

export const origin = 'https://vimbre.com'
export const organizationId = origin + '/#org'

export function serializeStructuredData(value) {
  return JSON.stringify({ '@context': 'https://schema.org', ...value }).replaceAll('<', '\\u003c')
}

export function structuredData(value) {
  return '<script type="application/ld+json">' + serializeStructuredData(value) + '</script>'
}

export function breadcrumbs(...pages) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [['Home', '/'], ...pages].map(([name, path], index) => ({
      '@type': 'ListItem', position: index + 1, name, item: origin + path,
    })),
  }
}

export function faqData(entries) {
  return {
    '@type': 'FAQPage',
    mainEntity: entries.map(([name, text]) => ({
      '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text },
    })),
  }
}

export function publicPageData(path, page, faq = []) {
  const url = origin + path
  const workflow = path === '/how-it-works' || path.startsWith('/use-cases/')
  return structuredData({
    '@graph': [
      {
        '@type': 'WebPage',
        url,
        name: page.heading,
        description: page.description,
        ...(workflow ? { mainEntity: { '@id': url + '#workflow' } } : {}),
      },
      breadcrumbs([page.title.replace(/ \| Vimbre$/, ''), path]),
      ...(workflow ? [{
        '@type': 'HowTo', '@id': url + '#workflow', name: page.heading, description: page.intro,
        step: page.sections.map(([name, text], index) => ({
          '@type': 'HowToStep', position: index + 1, name, text,
        })),
      }] : []),
      ...(faq.length ? [faqData(faq)] : []),
    ],
  })
}

export function blogIndexData() {
  return { '@graph': [
    { '@type': 'Blog', name: 'Vimbre Blog', url: origin + '/blog' },
    breadcrumbs(['Blog', '/blog']),
  ] }
}

export function articleData(post) {
  const path = '/blog/' + post.slug
  const url = origin + path
  return { '@graph': [
    {
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.description,
      author: { '@type': 'Person', name: blogAuthor.name, url: blogAuthor.url },
      publisher: { '@id': organizationId },
      datePublished: post.published,
      dateModified: post.modified || post.published,
      mainEntityOfPage: url,
      url,
      image: blogImage(post.featuredImage)?.url ?? origin + '/vimbre-work-context-og-1200.png',
    },
    breadcrumbs(['Blog', '/blog'], [post.title, path]),
    ...(post.faq?.length ? [faqData(post.faq.map(({ question, answer }) => [question, answer]))] : []),
  ] }
}

/** Exactly one managed JSON-LD graph for each blog document. */
export function blogStructuredDataScript(post) {
  return '<script id="vimbre-blog-schema" type="application/ld+json">' + serializeStructuredData(post ? articleData(post) : blogIndexData()) + '</script>'
}
