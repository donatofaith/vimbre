import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {describe,expect,it,vi} from 'vitest'
vi.mock('../../lib/supabase',()=>({supabase:{from:vi.fn()}}))
import {RecordNotes} from './RecordNotes'

describe('Records Notes UI',()=>{
 const props={
  recordId:'record-1',companyId:'company-1',authorId:'owner-1',
  people:[{id:'owner-1',full_name:'Ada'}],
  onSaved:()=>{},
  notes:[{id:'note-1',record_id:'record-1',author_id:'owner-1',body:'Meeting brief\n\nDelivery agreed',source_kind:'manual',is_private:false,created_at:'2026-12-10T12:00:00Z'}]
 }
 it('keeps Notes inside an existing Record with Add and Word import',()=>{
  const markup=renderToStaticMarkup(createElement(RecordNotes,props))
  expect(markup).toContain('Record notes')
  expect(markup).toContain('Add note')
  expect(markup).toContain('Import Word document')
  expect(markup).toContain('Meeting brief')
  expect(markup).toContain('Delivery agreed')
 })
 it('does not render notes from other Record IDs or other source kinds',()=>{
  const markup=renderToStaticMarkup(createElement(RecordNotes,{...props,notes:[
    {...props.notes[0],record_id:'record-2'},
    {...props.notes[0],id:'note-2',source_kind:'summary'}
  ]}))
  expect(markup).not.toContain('Meeting brief')
  expect(markup).toContain('No notes yet')
 })
})
