import {copyFile, readFile, rm} from 'node:fs/promises'
// Vercel resolves a filesystem match before rewrites. Keep the SPA fallback,
// and let the public routes read their original prerendered HTML in the function.
if (process.env.VERCEL === '1') {
  const pages = JSON.parse(await readFile('api/generated/public-pages.json', 'utf8'))
  await copyFile('dist/index.html', 'dist/app-shell.html')
  const slugs = await import('node:fs/promises').then(fs=>fs.readdir('dist/blog'))
  for (const path of [...Object.keys(pages), ...slugs.map(slug=>'/blog/'+slug), '/blog', '/robots.txt', '/sitemap.xml']) {
    const file = path==='/'?'dist/index.html':path.endsWith('.txt')||path.endsWith('.xml')?'dist'+path:'dist'+path+'/index.html'
    await rm(file, {force:true})
  }
}
