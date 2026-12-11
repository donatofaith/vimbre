import {describe,it,expect} from 'vitest'
import {strToU8,zipSync} from 'fflate'
import {extractWordNote} from './record-word-import'

const docx=(body:string)=>zipSync({
 'word/document.xml':strToU8('<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'</w:body></w:document>')
})
describe('Word import into Record Notes',()=>{
 it('imports paragraphs and decodes entities as plain text',()=>{
  const bytes=docx('<w:p><w:r><w:t>Client &amp; scope</w:t></w:r></w:p><w:p><w:r><w:t>Decision &lt;agreed&gt;</w:t></w:r></w:p>')
  expect(extractWordNote(bytes)).toBe('Client & scope\nDecision <agreed>')
 })
 it('rejects unsupported file content',()=>{
  expect(()=>extractWordNote(strToU8('not a docx'))).toThrow(/valid/)
  expect(()=>extractWordNote(zipSync({'other.xml':strToU8('hello')}))).toThrow(/too large or unsupported/)
 })
 it('ignores embedded HTML or scripts (imports text only)',()=>{
  const bytes=docx('<w:p><w:r><w:t>&lt;script&gt;evil()&lt;/script&gt;</w:t></w:r></w:p>')
  expect(extractWordNote(bytes)).toBe('<script>evil()</script>')
 })
 it('refuses uncompressed XML larger than the permitted limit',()=>{
  const bytes=docx('<w:p><w:r><w:t>'+('a'.repeat(201_000))+'</w:t></w:r></w:p>')
  expect(()=>extractWordNote(bytes)).toThrow(/too large|unsupported/)
 })
})
