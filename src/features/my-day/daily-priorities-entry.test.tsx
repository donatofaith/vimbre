import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {describe, expect, it, vi} from 'vitest'

vi.mock('../../lib/supabase',()=>({supabase:{rpc:vi.fn()}}))
import {DailyPriorities} from './DailyPriorities'

describe('My Day planning actions',()=>{
  it('keeps AI priority review separate from the single Plan my day action',()=>{
    const markup=renderToStaticMarkup(createElement(DailyPriorities,{
      owner:'owner-id',openTask:async()=>{}
    }))
    expect(markup).toContain('Priorities for today')
    expect(markup).toContain('Review priorities with AI')
    expect(markup.match(/Review priorities with AI/g)).toHaveLength(1)
    expect(markup).not.toContain('Plan my day')
  })
})
