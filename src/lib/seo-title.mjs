// Keep the terminal brand suffix idempotent across published templates, CMS and browser navigation.
export function formatSeoTitle(value, template) {
  const title=String(value??'').trim().replace(/(?:\s*\|\s*Vimbre)+$/i,' | Vimbre')
  if(typeof template!=='string'||!template.includes('{title}'))return title
  const base=/^\s*\{title\}\s*\|\s*Vimbre\s*$/i.test(template)?title.replace(/\s*\|\s*Vimbre$/i,''):title
  return template.replaceAll('{title}',()=>base).trim().replace(/(?:\s*\|\s*Vimbre)+$/i,' | Vimbre')
}
