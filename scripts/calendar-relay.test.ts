import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest'
// @ts-expect-error Node function is intentionally dependency-free JavaScript.
import handler from '../api/calendar.mjs'
const token='a'.repeat(64)
async function call(method='GET') {const headers:Record<string,string>={};let body='';const res={statusCode:0,setHeader:(k:string,v:string)=>{headers[k]=v},end:(value?:string)=>{body=value||''}};await handler({url:'/api/calendar?token='+token,method},res);return {status:res.statusCode,headers,body}}
beforeEach(()=>{vi.stubEnv('SUPABASE_URL','https://preview-project.supabase.co');vi.stubEnv('VITE_SUPABASE_URL','')})
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs()})
describe('calendar relay backend configuration',()=>{
 it('uses the configured Supabase project',async()=>{const fetch=vi.fn().mockResolvedValue(new Response('BEGIN:VCALENDAR\\r\\nEND:VCALENDAR',{status:200,headers:{'content-type':'text/calendar; charset=utf-8'}}));vi.stubGlobal('fetch',fetch);const result=await call();expect(result.status).toBe(200);const url=fetch.mock.calls[0][0] as URL;expect(url.origin).toBe('https://preview-project.supabase.co');expect(url.pathname).toBe('/functions/v1/myday-calendar');expect(url.searchParams.get('token')).toBe(token)})
 it('fails closed when no Supabase URL is configured',async()=>{vi.stubEnv('SUPABASE_URL','');vi.stubEnv('VITE_SUPABASE_URL','');const fetch=vi.fn();vi.stubGlobal('fetch',fetch);expect((await call()).status).toBe(503);expect(fetch).not.toHaveBeenCalled()})
 it('falls back to the public URL only when the server URL is absent',async()=>{vi.stubEnv('SUPABASE_URL','');vi.stubEnv('VITE_SUPABASE_URL','https://preview-fallback.supabase.co');const fetch=vi.fn().mockResolvedValue(new Response('BEGIN:VCALENDAR\\r\\nEND:VCALENDAR',{status:200,headers:{'content-type':'text/calendar'}}));vi.stubGlobal('fetch',fetch);await call();expect((fetch.mock.calls[0][0] as URL).origin).toBe('https://preview-fallback.supabase.co')})
})
