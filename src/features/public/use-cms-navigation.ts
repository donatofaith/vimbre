import {useEffect,useState} from 'react'
export interface CmsLink{path:string;label:string;menuPlacement?:'standalone'|'parent'|'child';parentMenu?:string}
interface Nav{header:CmsLink[];footer:CmsLink[]}
let shared:Nav|null=null
export function useCmsNavigation(){
 const [nav,setNav]=useState<Nav>(shared??{header:[],footer:[]})
 useEffect(()=>{
  let mounted=true
  const abort=new AbortController()
  void fetch('/api/cms-pages',{signal:abort.signal}).then(async r=>{if(!r.ok)throw Error();return r.json()})
   .then(data=>{const record=data.navigation as Nav;if(!record||!Array.isArray(record.header)||!Array.isArray(record.footer))return;shared=record;if(mounted)setNav(record)})
   .catch(()=>{})
  return()=>{mounted=false;abort.abort()}
 },[])
 return nav
}
