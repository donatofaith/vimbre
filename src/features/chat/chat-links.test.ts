import { describe, expect, it } from 'vitest'
import { chatLinkFromPart, extractChatLinks, splitChatLinkParts } from './chat-links'

describe('chat message link detection', () => {
  it('does not show Copy link on ordinary messages', () => {
    expect(extractChatLinks('Send the October invoice, please.')).toEqual([])
    expect(extractChatLinks('www.example.com without protocol')).toEqual([])
    expect(extractChatLinks('javascript:alert(1)')).toEqual([])
  })
  it('detects only HTTP(S) URLs present in message text', () => {
    expect(extractChatLinks('Please check https://vimbre.com/blog and http://example.org/a')).toEqual([
      'https://vimbre.com/blog', 'http://example.org/a',
    ])
  })
  it('trims sentence punctuation and unmatched closing parentheses', () => {
    expect(extractChatLinks('See (https://example.com/report).')).toEqual(['https://example.com/report'])
    expect(extractChatLinks('https://example.com/file(2)')).toEqual(['https://example.com/file(2)'])
  })
  it('rejects malformed links and URLs containing embedded credentials', () => {
    expect(extractChatLinks('https://')).toEqual([])
    expect(extractChatLinks('https://user:secret@example.com/path')).toEqual([])
  })
  it('uses the same parser for rendered and copied links', () => {
    const text='View https://example.com/report.'
    const segment=splitChatLinkParts(text).find(part => chatLinkFromPart(part))
    expect(segment).toBeDefined()
    expect(chatLinkFromPart(segment!)?.url).toBe(extractChatLinks(text)[0])
  })
})
