export const organizationId = 'https://vimbre.com/#org'
const origin = 'https://vimbre.com'

export function structuredData(value) {
  return '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', ...value }).replaceAll('<', '\\u003c') + '</script>'
}

export function articleStructuredData(post) {
  const url = origin + '/blog/' + post.slug
  return structuredData({
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    author: { '@type': 'Person', name: 'Favour Dimola-Joshua' },
    publisher: { '@id': organizationId },
    datePublished: post.published,
    dateModified: post.modified || post.published,
    mainEntityOfPage: url,
  }) + structuredData({
    '@type': 'BreadcrumbList',
    itemListElement: [['Home', origin + '/'], ['Blog', origin + '/blog'], [post.title, url]].map(([name, item], index) => ({
      '@type': 'ListItem', position: index + 1, name, item,
    })),
  })
}
