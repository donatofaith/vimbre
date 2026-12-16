const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const {createServer}=await import('vite');
 const server=await createServer({server:{host:'127.0.0.1',port:5173,strictPort:true}});await server.listen();
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();page.setDefaultTimeout(10000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const user={id:'11111111-1111-4111-8111-111111111111',aud:'authenticated',role:'authenticated',email:'admin@example.invalid',email_confirmed_at:new Date().toISOString(),created_at:new Date().toISOString(),app_metadata:{provider:'email'},user_metadata:{}};
  const calls=[];
  await page.route('https://*.supabase.co/**',async route=>{
   const req=route.request(),url=new URL(req.url());let data=null;try{data=req.postDataJSON()}catch{};calls.push({path:url.pathname,method:req.method(),data});
   let body={},status=200;
   if(url.pathname.endsWith('/token'))body={access_token:'browser-test-access',refresh_token:'browser-test-refresh',token_type:'bearer',expires_in:3600,user};
   else if(url.pathname.endsWith('/signup'))body={user,session:null};
   else if(url.pathname.endsWith('/user'))body=user;
   await route.fulfill({status,headers:{'x-supabase-api-version':'2024-01-01','access-control-expose-headers':'x-supabase-api-version'},contentType:'application/json',body:JSON.stringify(body)});
  });
  await page.goto('http://127.0.0.1:5173/signup');
  await page.getByRole('heading',{name:'Create account',exact:true}).waitFor();
  const accountTypes=page.locator('input[name="signup_mode"]');
  assert.equal(await accountTypes.count(),3,'All three signup account types are available');
  await page.locator('input[name="signup_mode"][value="company"]').check();
  assert(await page.getByText('For teams that work together.',{exact:true}).isVisible());
  await page.getByLabel('Full name',{exact:true}).fill('Test Admin');
  await page.getByLabel('Company name',{exact:true}).fill('New company');
  await page.getByLabel('Email address',{exact:true}).fill(user.email);
  await page.getByLabel('Password',{exact:true}).fill('safe-test-password-123');
  assert.equal(await page.getByLabel('Confirm password').count(),0,'Signup uses the approved single-password flow');
  await page.getByRole('button',{name:'Create account',exact:true}).click();
  await page.getByRole('heading',{name:'Confirm your Vimbre account',exact:true}).waitFor();
  const signup=calls.find(x=>x.path.endsWith('/signup'));
  assert(signup,'Signup request was submitted');
  assert.equal(signup.data.data.company_name,'New company');
  assert.equal(signup.data.data.name,'Test Admin');
  assert(!('role' in signup.data.data),'Role is not client-controlled');
  assert.equal(errors.length,0,JSON.stringify(errors));
  console.log(JSON.stringify({signupAccountTypes:'passed',companySignupMetadata:'passed',singlePasswordFlow:'passed',pageErrors:errors,network:'mocked only; no email sent'}));
 }finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
