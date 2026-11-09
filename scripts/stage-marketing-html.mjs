import {copyFile, readFile, readdir, rm} from 'node:fs/promises'

// Vercel resolves files before rewrites. Keep a SPA fallback and serve the
// original prerendered public HTML from the corresponding functions.
if (process.env.VERCEL === '1') {
  const pages = JSON.parse(await readFile('api/generated/public-pages.json', 'utf8'))
  const posts = (await readdir('dist/blog', {withFileTypes: true}))
    .filter(entry => entry.isDirectory())
    .map(entry => '/blog/' + entry.name)
  await copyFile('dist/index.html', 'dist/app-shell.html')
  for (const path of [...Object.keys(pages), ...posts, '/blog']) {
    await rm(path === '/' ? 'dist/index.html' : 'dist' + path + '/index.html', {force: true})
  }
  for (const file of ['dist/robots.txt', 'dist/sitemap.xml']) await rm(file, {force: true})
}
