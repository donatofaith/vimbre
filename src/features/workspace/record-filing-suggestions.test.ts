import {describe,it,expect} from 'vitest'
import {parseFilingSuggestions} from './record-filing-suggestions'
const visible=[{kind:'task' as const,id:'1',title:'Review SEO keywords'},{kind:'decision' as const,id:'2',title:'Agree SEO titles'},{kind:'task' as const,id:'3',title:'Update supplier'}]
describe('AI suggested Record filing',()=>{
 it('accepts only known visible items with user-facing evidence',()=>{
  const result=parseFilingSuggestions(JSON.stringify({groups:[{name:'SEO setup',reason:'Two entries address SEO planning.',items:['task:1','decision:2','task:999','task:1']},{name:'Misc',reason:'One item only.',items:['task:3']}] }),visible)
  expect(result).toHaveLength(1)
  expect(result[0].items.map(x=>x.id)).toEqual(['1','2'])
 })
 it('does not fabricate groups from invalid output or unknown references',()=>{
  expect(parseFilingSuggestions('not JSON',visible)).toEqual([])
  expect(parseFilingSuggestions(JSON.stringify({groups:[{name:'Invented',reason:'AI guess',items:['task:999','decision:998']}]}),visible)).toEqual([])
 })
 it('never counts the same item in different suggested groups',()=>{
  const output={groups:[{name:'First group',reason:'Shared work',items:['task:1','decision:2']},{name:'Second group',reason:'Shared work again',items:['task:1','task:3']}]}
  const result=parseFilingSuggestions(JSON.stringify(output),visible)
  expect(result).toHaveLength(1)
 })
})
