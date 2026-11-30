import {describe,it,expect} from 'vitest'
import {aboutSections} from './about-content'
import {publicPages} from './public-content'
describe('About Vimbre',()=>{it('includes the company facts and meets the long-form editorial requirement',()=>{const content=aboutSections.flatMap(([heading,paragraphs])=>[heading,...paragraphs]).join(' ');const count=content.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').split(/\s+/).length;expect(count).toBeGreaterThanOrEqual(1500);expect(count).toBeLessThanOrEqual(1900);for(const fact of ['Favour Dimola-Joshua','Glasgow, Scotland','London, England','November 2026','work continuity software','Product Hunt','Crunchbase','LinkedIn'])expect(content).toContain(fact);expect(publicPages['/about'].heading).toBe('About Vimbre')})})

