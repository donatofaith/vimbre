const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {chromium}=require('playwright');

(async()=>{
 const {preview}=await import('vite');
 const server=await preview({preview:{host:'127.0.0.1',port:5174,strictPort:true}});
 let browser;
 try {
  browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{})});
  const context=await browser.newContext({reducedMotion:'reduce',viewport:{width:1440,height:900}});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  for(const url of ['https://www.googletagmanager.com/**','https://www.google-analytics.com/**','https://stats.g.doubleclick.net/**']){
   await page.route(url,route=>route.fulfill({status:200,contentType:'application/javascript',body:''}));
  }
  const html=await readFile('dist/index.html','utf8');
  assert(html.includes('Your tools track the what. Vimbre keeps the why.'),'Prerendered homepage matches the current headline');
  assert.equal((html.match(/<h1\b/g)||[]).length,1);
  assert(html.includes('application/ld+json'),'Structured data included');
  await page.goto('http://127.0.0.1:5174/');
  const heading=page.getByRole('heading',{name:'Your tools track the what. Vimbre keeps the why.'});
  await heading.waitFor();
  assert.equal(await page.locator('h1').count(),1);
  assert.match(await page.title(),/Vimbre/);
  assert.equal(await page.getByRole('link',{name:'Log in',exact:true}).first().getAttribute('href'),'/login');
  assert.equal(await page.locator('.vh-hero').getByRole('link',{name:'Start free',exact:true}).getAttribute('href'),'/signup');
  assert.equal(await page.locator('.story-scene').count(),0,'Unapproved illustrated story is absent');
  assert.equal(await page.locator('.vh-hero .vh-story-panel').count(),3,'Three live story panels follow the hero copy');
  assert.equal(await page.locator('.vh-hero img').count(),0);
  const heroTabs=page.locator('.vh-hero').getByRole('tab');
  assert.deepEqual(await heroTabs.allTextContents(), ['Meetings. Captured.', 'Reasons. Kept.', 'Handovers. Ready.']);
  await heroTabs.first().press('ArrowRight');
  assert.equal(await heroTabs.nth(1).getAttribute('aria-selected'),'true');
  assert.equal(await page.locator('.vh-story-caption p[data-current="true"]').innerText(),'The decision is saved with its reason: the supplier already confirmed the price.');
  assert.equal(await page.locator('.vh-tool-cluster .vc-source-logo').count(),6,'Six supported built-in providers have coloured logos');
  assert.equal(await page.locator('.vh-tool-hub').count(),1,'One central Vimbre mark');
  assert.equal(await page.locator('.vh-tool-connections line').count(),6,'A connection for each provider');
  for (const name of ['Microsoft Teams','Trello','Slack','Outlook','GitHub','Asana']) assert.equal(await page.locator('.vh-tool-cluster').getByRole('link',{name:name+' integration'}).count(),1);
  assert.equal(await page.locator('.vh-tool-cluster').getByText('Notion').count(),0);
  assert.equal(await page.locator('.vh-tool-cluster').getByText('Yahoo Mail').count(),0);
  assert.equal(await page.locator('.vh-tool-cluster').getByRole('link',{name:'MCP connector'}).getAttribute('href'),'/signup');
  assert.equal(await page.locator('.vh-tool-cluster').getByRole('link',{name:'MCP connector'}).count(),1);
  assert.equal(await page.locator('#walkthrough').count(),0,'Removed the unapproved workspace walkthrough');
  assert.equal(await page.getByText('Explore the workspace').count(),0);
  assert.equal(await page.locator('.vh-trust-actions .vh-button').count(),2,'Mid-page CTAs are styled as buttons');
  assert.equal(await page.locator('.vh-founder-editorial .vh-founder-portrait img').count(),1,'Founder image leads the editorial story');
  assert.equal(await page.locator('.vh-founder-editorial .vh-founder-message blockquote').count(),1,'Founder quote is separate from privacy details');
  assert.equal(await page.locator('.vh-founder-attribution').count(),0,'Founder name is shown only on the portrait');
  assert.equal(await page.locator('.vh-data-trust li').count(),5,'All five original data statements remain');
  assert.equal(await page.locator('.vh-enterprise').getByRole('link',{name:'Talk to our team'}).getAttribute('href'),'mailto:hello@vimbre.com?subject=Vimbre%20Enterprise');
  assert.equal(await page.locator('#pricing .vh-note').count(),3,'The pricing section only shows brief trial notes inside paid cards');
  assert.equal(await page.locator('#how-it-works .vh-feature').count(),3,'Three-step overview retained');
  assert.match(await page.locator('#how-it-works .vh-feature').first().evaluate(el=>getComputedStyle(el,'::before').content), /vh-step|"01"/, 'Three-step story is numbered');
  assert.equal(await page.locator('#pricing .vh-pricing article[data-popular="true"]').count(),1,'One recommended plan remains');

  await page.locator('#product-demo').getByRole('button',{name:'Extract this'}).click();
  await page.getByRole('heading',{name:'Review drafts'}).waitFor();
  assert.equal(await page.locator('.vh-results > div').count(),4);
  assert.equal(await page.locator('#product-demo .vh-demo-action').count(),2);
  const actionTops=await page.locator('#product-demo .vh-demo-action .vh-button').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().top));
  assert(Math.abs(actionTops[0]-actionTops[1])<=2,'Sample action buttons align on desktop');
  const plans=page.locator('.vh-pricing > article');
  assert.equal(await plans.count(),4);
  assert((await plans.first().locator('li').allInnerTexts()).includes('3 AI requests per day'));
  assert((await plans.first().locator('li').allInnerTexts()).includes('15 AI requests per month'));
  assert.equal(await plans.nth(1).getByRole('link',{name:'Start 7-day trial'}).getAttribute('href'),'/signup?plan=starter');
  assert((await page.locator('#pricing').innerText()).includes('7-day trial'));
  for(const width of [320,360,390,430,640,768,834,1024,1440,1920]){
   await page.setViewportSize({width,height:900});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal overflow at '+width);
   const closing=await page.locator('.vh-closing h2').evaluate(element=>({center:element.getBoundingClientRect().x+element.getBoundingClientRect().width/2,alignment:getComputedStyle(element).textAlign}));
   assert(Math.abs(closing.center-width/2)<4&&closing.alignment==='center','Closing headline centered at '+width);
   const order=await plans.evaluateAll(cards=>cards.map(card=>({name:card.querySelector('h3').textContent,r:card.getBoundingClientRect()})).sort((a,b)=>Math.abs(a.r.y-b.r.y)>2?a.r.y-b.r.y:a.r.x-b.r.x).map(card=>card.name));
   assert.deepEqual(order,['Free','Starter','Growth','Business']);
   if (width === 390 || width === 1440) {
    const clusterFits=await page.locator('.vh-tool-cluster').evaluate(cluster=>{
     const bounds=cluster.getBoundingClientRect();
     const connections=cluster.querySelector('.vh-tool-connections').getBoundingClientRect();
     return connections.width>=bounds.width-2 && [...cluster.querySelectorAll('.vh-tool-glass,.vh-tool-mcp,.vh-tool-hub')].every(tile=>{
      const box=tile.getBoundingClientRect();
      return box.left>=bounds.left && box.right<=bounds.right && box.top>=bounds.top && box.bottom<=bounds.bottom;
     });
    });
    assert(clusterFits,'Integration tiles and connection drawing fit at '+width+'px');
   }
   if (width <= 767) {
    const login=page.locator('.rs-header .rs-login');
    assert(await login.isVisible(),'Log in must be visible at '+width+'px');
    assert.equal(await login.getAttribute('href'),'/login');
    const actions=await page.locator('.rs-header .rs-brand, .rs-header .rs-login, .rs-header .rs-header-cta, .rs-header .rs-menu').evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return {x:r.x,right:r.right,width:r.width};}));
    assert(actions.every(a=>a.x>=-1&&a.right<=width+1),'Header fits at '+width+'px');
    assert(actions.every((a,i)=>i===0||a.x>=actions[i-1].right-1),'Header links do not overlap at '+width+'px');
   }
  }
  await page.setViewportSize({width:390,height:844});
  const menu=page.locator('.rs-menu');
  await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'true');
  await page.keyboard.press('Escape');assert.equal(await menu.getAttribute('aria-expanded'),'false');
  await page.waitForFunction(()=>typeof window.gtag==='function');
  const defaults=await page.evaluate(()=>{const command=window.dataLayer.find(item=>item[0]==='consent'&&item[1]==='default');return command?.[2]&&Object.fromEntries(['analytics_storage','ad_storage','ad_user_data','ad_personalization'].map(key=>[key,command[2][key]]))});
  assert.deepEqual(defaults,{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  assert.equal(await page.locator('script[src*="googletagmanager.com/gtag/js"]').count(),1);
  await page.addScriptTag({url:'/vimbre-analytics.js'});
  assert.equal(await page.locator('script[src*="googletagmanager.com/gtag/js"]').count(),1);
  assert.deepEqual(errors,[]);
  await context.close();
  const noJs=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  const staticPage=await noJs.newPage();
  await staticPage.goto('http://127.0.0.1:5174/');
  await staticPage.getByRole('heading',{name:'Your tools track the what. Vimbre keeps the why.'}).waitFor();
  assert.equal(await staticPage.locator('h1').count(),1);
  await noJs.close();
  console.log('Landing browser checks passed: interactive scroll-story hero, integrations, CTA styling, sample demo, pricing, mobile, analytics and static rendering.');
 }finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
 }
})().catch(error=>{console.error(error);process.exitCode=1});
