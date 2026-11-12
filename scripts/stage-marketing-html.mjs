import {readFile, readdir, rm, writeFile} from 'node:fs/promises'

// Vercel resolves files before rewrites. Keep a SPA fallback and serve the
// original prerendered public HTML from the corresponding functions.
if (process.env.VERCEL === '1') {
  const pages = JSON.parse(await readFile('api/generated/public-pages.json', 'utf8'))
  const posts = (await readdir('dist/blog', {withFileTypes: true}))
    .filter(entry => entry.isDirectory())
    .map(entry => '/blog/' + entry.name)
  const shell = (await readFile('dist/index.html', 'utf8')).replace(/<!--VIMBRE_HOME_HEAD_START-->[\s\S]*?<!--VIMBRE_HOME_HEAD_END-->/, '')
  await writeFile('dist/app-shell.html', shell)
  for (const path of [...Object.keys(pages), ...posts, '/blog']) {
    await rm(path === '/' ? 'dist/index.html' : 'dist' + path + '/index.html', {force: true})
  }
  for (const file of ['dist/robots.txt', 'dist/sitemap.xml']) await rm(file, {force: true})
}
