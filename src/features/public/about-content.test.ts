import {describe,it,expect} from 'vitest'
import {aboutContent} from './about-content'

const sectionKeys = ['hero','story','product','principles','audiences','continuity','company','cta'] as const

describe('About Vimbre content',()=>{
  it('has every named section',()=>{
    expect(Object.keys(aboutContent)).toEqual(sectionKeys)
  })

  it('has no empty paragraph',()=>{
    const paragraphs = [
      aboutContent.hero.lead,
      ...aboutContent.story.paragraphs,
      aboutContent.product.paragraph,
      ...aboutContent.principles.cards.map(card=>card.description),
      ...aboutContent.audiences.cards.map(card=>card.description),
      aboutContent.continuity.paragraph,
      aboutContent.company.paragraph,
    ]
    expect(paragraphs.length).toBeGreaterThan(0)
    for(const paragraph of paragraphs)expect(paragraph.trim()).not.toBe('')
  })

  it('uses the approved product wording',()=>{
    const content=JSON.stringify(aboutContent)
    expect(content).not.toContain('VimbreAI')
    expect(content.toLowerCase()).not.toContain('ai work management software')
    expect(content).toContain('work continuity software')
  })
})
