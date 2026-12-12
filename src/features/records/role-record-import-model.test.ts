import {describe,it,expect} from 'vitest'
import {makeRoleImportCandidates} from './role-record-import-model'
const task={id:'1',title:'Review SEO setup',details:'Inspect relevant sitemap',record_id:null,due_date:null}
describe('Import Records into My role',()=>{
 it('excludes responsibilities already in the role',()=>{expect(makeRoleImportCandidates([task],[{title:'review seo setup'}])).toEqual([])})
 it('deduplicates tasks without touching the source rows',()=>{
  const rows=[task,{...task,id:'2',title:' REVIEW SEO SETUP '}]
  expect(makeRoleImportCandidates(rows,[])).toHaveLength(1)
  expect(rows).toHaveLength(2)
 })
})
