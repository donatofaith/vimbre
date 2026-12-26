const common=new Set('about after and are before best between does example examples for free from guide have how into most most step teams template that the their this what when which with work your vimbre'.split(' '))
const words=post=>new Set(String(post.title+' '+(post.description??'')).toLowerCase().match(/[a-z]{4,}/g)?.filter(word=>!common.has(word))??[])
/** The closest articles first, by shared words. Newer articles win a tie. */
export function relatedPosts(posts,post,count=5){
  const mine=words(post)
  return posts.filter(item=>item.slug!==post.slug)
    .map(item=>({item,score:[...words(item)].filter(word=>mine.has(word)).length}))
    .sort((a,b)=>b.score-a.score||String(b.item.published).localeCompare(String(a.item.published)))
    .slice(0,count).map(entry=>entry.item)
}
