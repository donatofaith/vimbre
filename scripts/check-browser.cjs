const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
const { createServer } = await import('vite');
const server=await createServer({server:{host:'127.0.0.1',port:5173,strictPort:true}});await server.listen();
const browser=await chromium.launch({headless:true});
try {
const page=await browser.newPage();await page.clock.install();page.setDefaultTimeout(8000); const errors=[];page.on('pageerror',e=>errors.push(e.message));
const user={id:'11111111-1111-4111-8111-111111111111',aud:'authenticated',role:'authenticated',email:'admin@example.invalid',email_confirmed_at:new Date().toISOString(),created_at:new Date().toISOString(),app_metadata:{provider:'email'},user_metadata:{}};
let company={id:'22222222-2222-4222-8222-222222222222',name:'Browser test company',contact_email:'admin@example.invalid',team_mode:'small',updated_at:new Date().toISOString()};
let profile={id:user.id,company_id:company.id,full_name:'Test Admin',role:'hr_admin',active:true,email:user.email};
let calls=[],duplicateSignup=false;
await page.route('https://*.supabase.co/**',async route=>{
 const req=route.request(), url=new URL(req.url());let data=null;try{data=req.postDataJSON()}catch{};calls.push({path:url.pathname,method:req.method(),data});
 let body={};let status=200;
 if(url.pathname.endsWith('/token')) body={access_token:'browser-test-access',refresh_token:'browser-test-refresh',token_type:'bearer',expires_in:3600,user};
 else if(url.pathname.endsWith('/capture_workspace'))body=data?.p_action==='config'?{allowed:[],admin:true}:{rows:[],count:0};
 else if(url.pathname.endsWith('/capture-connect'))body={ok:true,allowed:[],providers:[]};
 else if(url.pathname.endsWith('/capture_list'))body={rows:[],count:0};
 else if(url.pathname.endsWith('/company_active_member_count'))body=2;
 else if(url.pathname.endsWith('/work_notification_inbox'))body={unread:0,count:0,items:[]};
 else if(url.pathname.endsWith('/myday_valid_recurrence'))body=true;
      else if(url.pathname.endsWith('/myday_alerts'))body=[];
      else if(url.pathname.endsWith('/myday_preferences'))body={timezone:'Europe/London',reminder_time:'09:00',email_enabled:true,email_delivery_ready:false};
      else if(url.pathname.endsWith('/myday_notes'))body={rows:[],count:0};
      else if(url.pathname.endsWith('/myday_tasks'))body={rows:[],count:0,today:'2026-10-22',timezone:'Europe/London',counts:{todo:0,progress:0,overdue:0},has_work:false,context_waiting:[]};
      else if(url.pathname.endsWith('/my_day_summary'))body={pending_drafts:0,completed_sections:[],forwarding_address:null};
 else if(url.pathname.endsWith('/user'))body=user;
 else if(url.pathname.endsWith('/profiles'))body=profile;
 else if(url.pathname.endsWith('/companies')){if(req.method()==='PATCH'){company={...company,...req.postDataJSON()};body={id:company.id};}else body=company;}
 else if(url.pathname.endsWith('/signup')){if(duplicateSignup){status=422;body={code:'user_already_exists',msg:'User already registered'};}else body={user,session:null};}
 await route.fulfill({status,headers:{'x-supabase-api-version':'2024-01-01','access-control-expose-headers':'x-supabase-api-version'},contentType:'application/json',body:JSON.stringify(body)});
});
await page.goto('http://127.0.0.1:5173/app/settings');await page.getByRole('heading',{name:'Welcome back'}).waitFor();
await page.getByRole('link',{name:'Create an account',exact:true}).click();await page.getByLabel('As a company',{exact:true}).check();await page.getByLabel('Full name',{exact:true}).fill('Test Admin');await page.getByLabel('Company name',{exact:true}).fill('New company');await page.getByLabel('Email address').fill(user.email);await page.getByLabel('Password',{exact:true}).fill('safe-test-password');await page.getByLabel('Confirm password',{exact:true}).fill('does-not-match');await page.getByRole('button',{name:'Create account',exact:true}).click();await page.getByRole('alert').filter({hasText:'do not match'}).waitFor();assert(!calls.some(x=>x.path.endsWith('/signup')));
await page.getByRole('button',{name:'Show password',exact:true}).click();assert.equal(await page.getByLabel('Password',{exact:true}).getAttribute('type'),'text');assert.equal(await page.getByLabel('Password',{exact:true}).inputValue(),'safe-test-password');await page.getByRole('button',{name:'Hide password',exact:true}).click();assert.equal(await page.getByLabel('Password',{exact:true}).getAttribute('type'),'password');await page.getByRole('button',{name:'Show confirm password',exact:true}).click();assert.equal(await page.getByLabel('Confirm password',{exact:true}).getAttribute('type'),'text');await page.getByRole('button',{name:'Hide confirm password',exact:true}).click();
await page.getByLabel('Confirm password',{exact:true}).fill('safe-test-password');duplicateSignup=true;await page.getByRole('button',{name:'Create account',exact:true}).click();await page.waitForURL(url=>url.pathname==='/verify-email');assert.equal(await page.getByRole('alert').count(),0);assert(!(await page.locator('main').innerText()).includes('already exists'));duplicateSignup=false;await page.goto('http://127.0.0.1:5173/signup');await page.getByLabel('As a company',{exact:true}).check();await page.getByLabel('Full name',{exact:true}).fill('Test Admin');await page.getByLabel('Company name',{exact:true}).fill('New company');await page.getByLabel('Email address',{exact:true}).fill(user.email);await page.getByLabel('Password',{exact:true}).fill('safe-test-password');await page.getByLabel('Confirm password',{exact:true}).fill('safe-test-password');
await page.getByRole('button',{name:'Create account',exact:true}).click();await page.getByRole('heading',{name:'Confirm your Vimbre account',exact:true}).waitFor();const signup=calls.find(x=>x.path.endsWith('/signup'));assert.equal(signup.data.data.company_name,'New company');assert(!('role' in signup.data.data));
const resendButton=page.getByRole('button',{name:'Resend code and link',exact:true});assert(await resendButton.isEnabled());assert(!calls.some(x=>x.path.endsWith('/resend')));await resendButton.click();await page.getByRole('status').filter({hasText:'We sent a new code and sign-in link'}).waitFor();const cooldown=page.getByRole('button',{name:/Send another code in/});assert(await cooldown.isDisabled());const initialCountdown=await cooldown.innerText();await page.clock.runFor(1100);assert.notEqual(await cooldown.innerText(),initialCountdown);for(let second=0;second<61;second++)await page.clock.runFor(1000);await page.getByRole('button',{name:'Resend code and link',exact:true}).click();await page.getByRole('status').filter({hasText:'We sent a new code and sign-in link'}).waitFor();const resent=calls.filter(x=>x.path.endsWith('/resend')).at(-1);assert.equal(resent.data.email,user.email);assert.equal(resent.data.type,'signup');assert(await page.getByRole('button',{name:/Send another code in/}).isDisabled());
await page.getByRole('link',{name:'Back to sign in',exact:true}).click();await page.getByLabel('Email address').fill(user.email);await page.getByLabel('Password',{exact:true}).fill('safe-test-password');await page.getByRole('button',{name:'Log in',exact:true}).click();await page.getByRole('heading',{name:/^Good (morning|afternoon|evening), /}).waitFor();
await page.getByRole('link',{name:'Settings',exact:true}).click();await page.getByRole('heading',{name:'Settings',exact:true}).waitFor();await page.getByLabel('Company name').fill('Updated company');await page.getByRole('button',{name:'Save settings'}).click();await page.getByRole('status').filter({hasText:'settings saved'}).waitFor();assert.equal(company.name,'Updated company');
await page.reload();await page.getByRole('heading',{name:'Settings',exact:true}).waitFor();assert.equal(await page.getByLabel('Company name').inputValue(),'Updated company');
await page.setViewportSize({width:360,height:800});await page.getByRole('button',{name:'Open workspace menu',exact:true}).click();await page.getByRole('navigation',{name:'Workspace'}).getByRole('link',{name:'Capture',exact:true}).click();await page.getByRole('heading',{name:'Capture the conversation.',exact:true}).waitFor();assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
await page.getByRole('button',{name:'Open workspace menu',exact:true}).click();await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.getByRole('heading',{name:'Welcome back'}).waitFor();
await page.getByRole('link',{name:'Forgot password?'}).click();await page.getByRole('heading',{name:'Forgot your password?'}).waitFor();await page.getByLabel('Email address').fill(user.email);await page.getByRole('button',{name:'Send reset link'}).click();await page.getByRole('status').filter({hasText:'If an account exists'}).waitFor();assert(calls.some(x=>x.path.endsWith('/recover')));
await page.goto('http://127.0.0.1:5173/auth/callback?code=browser-test-code&flow=recovery');await page.getByRole('heading',{name:'Choose a new password'}).waitFor();await page.getByLabel('New password',{exact:true}).fill('new-safe-password');await page.getByLabel('Confirm password',{exact:true}).fill('new-safe-password');await page.getByRole('button',{name:'Update password'}).click();await page.getByRole('status').filter({hasText:'Password updated'}).waitFor();assert(calls.some(x=>x.path.endsWith('/user')&&x.method==='PUT'));
await page.goto('http://127.0.0.1:5173/reset-password');await page.getByText('This link is missing or expired.',{exact:false}).waitFor();
await page.goto('http://127.0.0.1:5173/signup');await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('.auth-card').evaluate(el=>getComputedStyle(el).animationName),'none');assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth));assert.equal(errors.length,0,JSON.stringify(errors));
console.log(JSON.stringify({confirmationResendAndCountdown:'passed',passwordVisibility:'passed',protectedRoutes:'passed',signupValidationAndMetadata:'passed',loginAndProfile:'passed',settingsSaveAndReload:'passed',mobileNavigation:'passed',logout:'passed',recoveryRequest:'passed',pkceCallbackAndPasswordUpdate:'passed',resetSessionGuard:'passed',pageErrors:errors,network:'mocked only; no email sent'}));} finally { await browser.close(); await server.close(); }
})().catch(e=>{console.error(e);process.exit(1)});


