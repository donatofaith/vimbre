import { publicTemplatePaths, sitemapXml } from '../server/public-sitemap.mjs'
import { structuredData, publicPageData, organizationId } from '../src/lib/public-structured-data.mjs'
import { createServer } from 'vite'
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises'
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
try {
  const { renderLanding, renderBlog, renderLegal,renderCareers, blogPosts,renderPublic,renderAccount,publicPages,metaFor,continuityDefinition,homepageFaq,homepageTitle,faq,plans,socialProfiles } = await server.ssrLoadModule('/src/features/public/prerender.tsx')
  let html = await readFile('dist/index.html', 'utf8')
  const rendered = renderLanding()
  if (!rendered.includes("WORK CONTINUITY SOFTWARE") || !rendered.includes("Your team") || !rendered.includes("turned into tasks, decisions and handovers.") || !rendered.includes("Extract this")) throw new Error("Landing prerender is incomplete")
  const sharedHead = structuredData({
    '@type': 'Organization', '@id': organizationId, name: 'Vimbre',
    legalName: 'Genade Global Services Ltd', url: 'https://vimbre.com',
    logo: 'https://vimbre.com/vimbre-icon-512.png', foundingDate: '2026',
    address: { '@type': 'PostalAddress', addressLocality: 'Glasgow', addressCountry: 'GB' },
    founder: { '@type': 'Person', name: 'Favour Dimola-Joshua' },
    contactPoint: { '@type': 'ContactPoint', email: 'hello@vimbre.com', contactType: 'customer support' },
    sameAs: socialProfiles.map(profile => profile.url),
  }) + structuredData({ '@type': 'WebSite', name: 'Vimbre', url: 'https://vimbre.com', publisher: { '@id': organizationId } })
  const paidAndFree = plans.filter(plan => plan.amount !== null)
  const homeHead = [
    '<!--VIMBRE_HOME_HEAD_START-->',
    structuredData({
      '@type': 'SoftwareApplication', '@id': 'https://vimbre.com/#software', name: 'Vimbre', applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web', url: 'https://vimbre.com', description: continuityDefinition,
      publisher: { '@id': organizationId },
      featureList: 'Meeting transcription with consent, task and decision extraction from chats and emails, AI day planning with reasons, handovers for leave and exits, weekly summaries',
      offers: paidAndFree.map(plan => ({ '@type': 'Offer', name: plan.name, price: plan.amount.toFixed(2), priceCurrency: 'GBP', url: 'https://vimbre.com/pricing#plan-' + plan.name.toLowerCase() })),
    }),
    structuredData({
      '@type': 'FAQPage', '@id': 'https://vimbre.com/#faq',
      mainEntity: homepageFaq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })),
    }),
    '<!--VIMBRE_HOME_HEAD_END-->',
  ].join('\n')
  if (!html.includes(homepageTitle)) throw new Error('Homepage metadata is incomplete')
  html = html.replace('</head>', () => sharedHead + '\n</head>')
  html = html.replace('<div id="root"></div>', '<div id="root">' + rendered + '</div>')
  const manifest = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'))
  const css = new Set()
  const visited = new Set()
  const visit = (key) => {
    if (visited.has(key)) return
    visited.add(key)
    const item = manifest[key]
    if (!item) return
    for (const file of item.css ?? []) css.add(file)
    for (const dependency of item.imports ?? []) visit(dependency)
  }
  for (const key of Object.keys(manifest)) if (key.includes('HomePage') || key.includes('LandingPage')) visit(key)
  const allCss = new Set(Object.values(manifest).flatMap(item => item.css ?? []))
  const replayCss = (await Promise.all([...allCss].map(file => readFile('dist/' + file, 'utf8')))).join('\n')
  await writeFile('dist/vimbre-replay.css', replayCss)
  const fonts = await readdir('dist/assets')
  const heading = fonts.find(name => /^plus-jakarta-sans-latin-wght-normal-.*\.woff2$/.test(name))
  html = html.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']\/assets\/[\w.-]+\.css["'][^>]*>/gi, '')
  const links = ['<link rel="stylesheet" href="/vimbre-replay.css">']
  if (heading) links.push('<link rel="preload" as="font" type="font/woff2" href="/assets/' + heading + '" crossorigin>')
  html = html.replace('</head>', links.join('\n') + '\n</head>')
  if ((rendered.match(/<h1(?:\s|>)/g) ?? []).length !== 1) throw new Error('Homepage must have exactly one H1')
  const homepage = html
    .replace('<html lang="en" class="vimbre-booting">', '<html lang="en">')
    .replace(/(<body>)\s*<div id="vimbre-boot"[\s\S]*?(?=\s*<div id="root">)/, '$1')
    .replace(/<script src="\/(workspace-theme|vimbre-analytics|vimbre-meta|vimbre-clarity)\.js"><\/script>/g, '<script defer src="/$1.js"></script>')
    .replace('</head>', () => homeHead + '\n</head>')
  await writeFile('dist/index.html', homepage)
  // Preserve the branded boot screen on app routes, where content needs authentication.
  await writeFile('dist/app-shell.html', html)
  const escape = value => value.replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]))
  const slugs = new Set()
  for (const post of blogPosts) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug) || slugs.has(post.slug) || !/^\d{4}-\d{2}-\d{2}$/.test(post.published) || !post.title || !post.description || !post.author || !post.sections.length) throw new Error('Invalid or duplicate published blog article')
    slugs.add(post.slug)
  }
  const template = html
  for(const path of [...Object.keys(publicPages),'/login','/signup','/forgot','/reset-password']){
    const meta=metaFor(path),canonical='https://vimbre.com'+path
    let page=template.replace('<div id="root">'+rendered+'</div>','<div id="root">'+(['/login','/signup','/forgot','/reset-password'].includes(path)?renderAccount(path):renderPublic(path))+'</div>')
    page=page.replace(/<title>.*?<\/title>/,()=>'<title>'+escape(meta.title)+'</title>').replace(/<link rel="canonical"[^>]*>/,'<link rel="canonical" href="'+canonical+'" />').replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*/g,(_,prefix)=>prefix+escape(meta.description)).replace(/(<meta (?:name|property)="(?:og:title|twitter:title)" content=")[^"]*/g,(_,prefix)=>prefix+escape(meta.title)).replace(/(<meta property="og:url" content=")[^"]*/,'$1'+canonical)
    if (publicPages[path]) page = page.replace('</head>', () => publicPageData(path, meta, path === '/faq' ? faq : []) + '</head>')
    else page = page.replace('</head>', '<meta name="robots" content="noindex, nofollow" /></head>')
    if((page.match(/<h1(?:\s|>)/g)??[]).length!==1)throw Error('Expected one H1: '+path)
    await mkdir('dist'+path,{recursive:true});await writeFile('dist'+path+'/index.html',page)
  }
  await writeFile('dist/llms.txt', [
    '# Vimbre', '', continuityDefinition, '', '## Pricing', '',
    '- Free: £0 per workspace per month, for up to 3 people.',
    '- Starter: £29 per month or £348 billed yearly, for up to 10 people.',
    '- Growth: £99 per month or £1,188 billed yearly, for up to 50 people.',
    '- Business: £249 per month or £2,988 billed yearly, for up to 250 people.',
    '- Enterprise: custom pricing for teams with more than 250 people.',
    '- Starter, Growth and Business include a 14-day free trial. No card is required to start.',
    '', '## Connections', '',
    '- [Integrations](https://vimbre.com/integrations): See the tools currently supported by Vimbre.',
    '- MCP connector: Add a custom MCP server URL, choose a resource and review it in Capture.',
    '', '## Templates', '',
    '- [Annual leave handover template](https://vimbre.com/annual-leave-handover-template)',
    '- [Handover form template](https://vimbre.com/handover-form-template)',
    '- [Meeting minutes template](https://vimbre.com/meeting-minutes-template)',
    '- [Project handover template](https://vimbre.com/project-handover-template)',
    '- [Work handover template](https://vimbre.com/work-handover-template)',
    '', '## Learn more', '',
    '- [Homepage](https://vimbre.com/)', '- [Pricing](https://vimbre.com/pricing)',
    '- [About Vimbre](https://vimbre.com/about)', '- [FAQ](https://vimbre.com/faq)', '- [Blog](https://vimbre.com/blog)', '',
  ].join('\n'))

  for (const post of [null,...blogPosts]) {
    const path = '/blog'+(post?'/'+post.slug:'')
    const canonical = 'https://vimbre.com'+path
    const title = post?post.title+' | Vimbre':'Blog | Vimbre'
    const description = post?.description ?? 'Articles on decisions, work context and handovers from Vimbre.'
    let page = template.replace('<div id="root">'+rendered+'</div>','<div id="root">'+renderBlog(post?.slug)+'</div>')
    page=page.replace(/<title>.*?<\/title>/, ()=>'<title>'+escape(title)+'</title>').replace(/<link rel="canonical"[^>]*>/,'<link rel="canonical" href="'+canonical+'" />')
    page=page.replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*/g, (_,prefix)=>prefix+escape(description)).replace(/(<meta (?:name|property)="(?:og:title|twitter:title)" content=")[^"]*/g,(_,prefix)=>prefix+escape(title)).replace(/(<meta property="og:url" content=")[^"]*/,'$1'+canonical).replace(/(<meta property="og:type" content=")[^"]*/,'$1'+(post?'article':'website'))
    await mkdir('dist'+path,{recursive:true});await writeFile('dist'+path+'/index.html',page)
  }
  await mkdir('dist/careers',{recursive:true})
  const careerPage=template.replace('<div id="root">'+rendered+'</div>','<div id="root">'+renderCareers()+'</div>').replace(/<title>.*?<\/title>/,'<title>Work with Vimbre | Careers and Future Opportunities</title>').replace(/(<link rel="canonical" href=")[^"]*/,'$1https://vimbre.com/careers').replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*/g,'$1Explore job openings and future career opportunities at Vimbre.').replace(/(<meta (?:name|property)="(?:og:title|twitter:title)" content=")[^"]*/g,'$1Careers at Vimbre').replace(/(<meta property="og:url" content=")[^"]*/,'$1https://vimbre.com/careers')
  await writeFile('dist/careers/index.html', careerPage.replace('</head>', () => publicPageData('/careers', { title: 'Work with Vimbre | Careers and Future Opportunities', heading: 'Careers at Vimbre', description: 'Careers and future opportunities at Vimbre.' }) + '</head>'))
  await mkdir('api/generated',{recursive:true})
  const shell=(await readFile('dist/blog/index.html','utf8')).replace(/<main class="rs-section">[\s\S]*?<\/main>/,'<main class="rs-section"><div class="rs-container rf-blog"><!--VIMBRE_BLOG_CONTENT--></div></main>')
  if(!shell.includes('<!--VIMBRE_BLOG_CONTENT-->'))throw Error('Blog shell marker missing')
  await writeFile('api/generated/blog-shell.html',shell)
  const cmsShell=shell.replace('<!--VIMBRE_BLOG_CONTENT-->','<!--VIMBRE_CMS_CONTENT-->').replace('class="rs-container rf-blog"','class="rs-container cms-container"')
  if(!cmsShell.includes('<!--VIMBRE_CMS_CONTENT-->'))throw Error('CMS shell marker missing')
  await writeFile('api/generated/cms-shell.html',cmsShell)
  await writeFile('api/generated/blog-preview-posts.json', JSON.stringify(blogPosts))
  await writeFile('api/generated/sitemap-base.json',JSON.stringify(['/',...Object.keys(publicPages),'/blog',...publicTemplatePaths,'/careers','/privacy','/terms','/competition-terms']))
  const legalStyles=Object.entries(manifest).filter(([key])=>key.includes('LegalPage')).flatMap(([,item])=>item.css??[]).map(file=>'<link rel="stylesheet" href="/'+file+'">').join('')
  for (const [name,title] of [['privacy','Vimbre Privacy Policy'],['terms','Vimbre Terms and Conditions'],['competition','Stars and competition terms']]) {
    const path = name==='competition'?'/competition-terms':'/'+name
    const canonical = 'https://vimbre.com'+path
    let page = template.replace('<div id="root">'+rendered+'</div>','<div id="root">'+renderLegal(name)+'</div>')
    page=page.replace('</head>',legalStyles+'</head>').replace(/<title>.*?<\/title>/,()=>'<title>'+escape(title)+'</title>').replace(/<link rel="canonical"[^>]*>/,'<link rel="canonical" href="'+canonical+'" />').replace(/(<meta property="og:url" content=")[^"]*/,'$1'+canonical).replace(/(<meta (?:name|property)="(?:og:title|twitter:title)" content=")[^"]*/g,(_,prefix)=>prefix+escape(title)).replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*/g,(_,prefix)=>prefix+escape(title+' for the Vimbre service.'))
    page = page.replace('</head>', () => publicPageData(path, { title, heading: title, description: title + ' for the Vimbre service.' }) + '</head>')
    await mkdir('dist'+path,{recursive:true});await writeFile('dist'+path+'/index.html',page)
  }
  const urls=['/',...Object.keys(publicPages),'/blog','/careers','/privacy','/terms','/competition-terms']
  await writeFile('dist/sitemap.xml', sitemapXml([...urls,...publicTemplatePaths], blogPosts))
  // Keep a normal stylesheet link in the pre-rendered HTML for browsers and replay tools.
  const home = await readFile('dist/index.html', 'utf8')
  const publicHtml = {};
  for (const path of [...new Set([...urls, '/competition-terms'])]) {
    if(path.startsWith('/blog'))continue;
    publicHtml[path] = path==='/' ? home : await readFile('dist'+path+'/index.html','utf8');
  }
  await writeFile('api/generated/public-pages.json', JSON.stringify(publicHtml));
  await writeFile('api/generated/robots-base.txt', await readFile('dist/robots.txt','utf8'));
  // Vite copies public/robots.txt; preserve its AI crawler and private-route rules.
  console.log('Homepage prerendered with full content, FAQs and matching JSON LD.')
} finally { await server.close() }


