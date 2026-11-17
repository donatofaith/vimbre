import {describe,it,expect} from 'vitest'
import {announcementActionPath,validNoticeId,noticePath} from './announcement-routes'
const id='12345678-1234-4234-8234-123456789012'
describe('announcement notification routes',()=>{
 it('opens legacy and new announcements by scoped notification ID',()=>{
  expect(noticePath(id)).toBe('/app/updates?notice='+id)
  expect(noticePath('bad-notice')).toBe('/app/updates')
  expect(validNoticeId(id)).toBe(true)
 })
 it('never opens retired pages or untrusted actions',()=>{
  for(const invalid of ['/app/my-day','/app/updates','javascript:alert(1)','//example.com','/app/help?x=y','/app/does-not-exist','/app/../settings'])expect(announcementActionPath(invalid)).toBeNull()
  expect(announcementActionPath('/app/help')).toBe('/app/help')
  expect(announcementActionPath('/app/settings')).toBe('/app/settings')
 })
})
