import {describe,it,expect} from 'vitest'
import {draftIssues} from './capture-validation'
import type {CaptureDraft} from './capture-types'
const make=(kind:string,payload:Record<string,string|null>):CaptureDraft=>({id:'draft-1',kind,status:'pending',version:1,payload})
describe('draft save errors',()=>{
 it('identifies a missing decision explanation',()=>expect(draftIssues([make('decision',{title:'Approve redesign',reason:''})])[0]).toEqual({id:'draft-1',field:'reason',message:'Approve redesign: Fill in Why to explain the decision.'}))
 it('accepts explained decisions',()=>expect(draftIssues([make('decision',{title:'Approved',reason:'Meets requirements'})])).toEqual([]))
 it('identifies dates needed for times',()=>expect(draftIssues([make('action',{title:'Client call',due_time:'09:00'})])[0].field).toBe('due_date'))
 it('allows undated tasks',()=>expect(draftIssues([make('action',{title:'Review draft'})])).toEqual([]))
})