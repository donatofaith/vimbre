/** Keep contextual actions within the screen on narrow and scrolled chat views. */
export function placeChatMessageMenu(
  anchor:{top:number;bottom:number;right:number},
  menu:{width:number;height:number},
  viewport:{width:number;height:number;left?:number;top?:number},
){
  const padding=8,gap=8
  const leftEdge=viewport.left??0,topEdge=viewport.top??0
  const rightEdge=leftEdge+viewport.width,bottomEdge=topEdge+viewport.height
  const maxHeight=Math.max(0,viewport.height-2*padding)
  const height=Math.min(menu.height,maxHeight)
  const width=Math.min(menu.width,Math.max(0,viewport.width-2*padding))
  const below=anchor.bottom+gap,above=anchor.top-height-gap
  const top=below+height<=bottomEdge-padding?below:
    above>=topEdge+padding?above:Math.max(topEdge+padding,bottomEdge-padding-height)
  const left=Math.max(leftEdge+padding,Math.min(anchor.right-width,rightEdge-padding-width))
  return {top,left,maxHeight}
}
