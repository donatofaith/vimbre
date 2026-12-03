import {describe,expect,it} from 'vitest'
import {publicRobots} from '../server/public-robots.mjs'

describe('public robots policy',()=>{
 it('lets crawlers read noindex account pages and the noindex template endpoint',()=>{
  const result=publicRobots('User-agent: *\nDisallow: /api/\nDisallow: /login$\nDisallow: /signup$\nAllow: /')
  expect(result).toContain('Disallow: /api/')
  expect(result).toContain('Allow: /api/blog')
  expect(result).not.toMatch(/Disallow: \/(?:login|signup)/)
 })
})
