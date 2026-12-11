import {unzipSync,strFromU8} from 'fflate'

const MAX_ZIP=2_000_000
const MAX_XML=200_000
const MAX_TEXT=10_000
function xmlEntities(text:string):string{
 return text.replace(/&(#x[0-9a-f]+|#[0-9]+|amp|lt|gt|quot|apos);/gi,(_,entity:string)=>{
  if(entity.startsWith('#')){
   const code=entity[1].toLowerCase()==='x'?Number.parseInt(entity.slice(2),16):Number.parseInt(entity.slice(1),10)
   return Number.isInteger(code)&&code>0&&code<=0x10ffff&&!(code>=0xd800&&code<=0xdfff)?String.fromCodePoint(code):''
  }
  return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"} as Record<string,string>)[entity.toLowerCase()]??''
 })
}
/** Extracts plain paragraph text from OOXML, never rendering document markup. */
export function extractWordNote(bytes:Uint8Array):string{
 if(bytes.byteLength<4||bytes.byteLength>MAX_ZIP||bytes[0]!==0x50||bytes[1]!==0x4b)throw Error('Choose a valid .docx file smaller than 2 MB.')
 let files:Record<string,Uint8Array>
 try{files=unzipSync(bytes,{filter:f=>f.name==='word/document.xml'&&f.originalSize<=MAX_XML&&f.size<=MAX_XML})}
 catch{throw Error('This Word document could not be read.')}
 const xmlFile=files['word/document.xml']
 if(!xmlFile||xmlFile.byteLength>MAX_XML)throw Error('This Word document is too large or unsupported.')
 const xml=strFromU8(xmlFile)
 if(/<!DOCTYPE|<!ENTITY/i.test(xml)||!/<w:document\b/.test(xml)||!/<w:body\b/.test(xml))throw Error('This is not a supported Word document.')
 const paragraphs=xml.match(/<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>/g)??[]
 const text=paragraphs.map(paragraph=>{
  const cleaned=paragraph.replace(/<w:tab\s*\/>/g,'\t').replace(/<w:br\s*\/>/g,'\n')
  return [...cleaned.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)]
   .map(m=>xmlEntities(m[1])).join('')
 }).filter(Boolean).join('\n').trim()
 if(!text)throw Error('No readable text was found. Scanned pages, images and older .doc files are not supported.')
 if(text.length>MAX_TEXT)throw Error('The document is too long for a note. Shorten it and import again.')
 return text
}
