import {describe,expect,it} from 'vitest'
import {homeSections} from './public-navigation'

describe('public navigation destinations',()=>{
 it('routes Product to the interactive demo',()=>expect(homeSections.product).toBe('/#product-demo'))
 it('routes How it works to the homepage process steps',()=>expect(homeSections.howItWorks).toBe('/#how-it-works'))
 it('routes Pricing to the homepage plans',()=>expect(homeSections.pricing).toBe('/#pricing'))
 it('routes Integrations to its standalone public page',()=>expect(homeSections.integrations).toBe('/integrations'))
 it('routes FAQ to the homepage questions',()=>expect(homeSections.faq).toBe('/#questions'))
 it('keeps Product and How it works separate',()=>expect(homeSections.product).not.toBe(homeSections.howItWorks))
})
