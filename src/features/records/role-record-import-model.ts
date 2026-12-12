export type RoleImportTask={id:string;title:string;details:string|null;record_id:string|null;due_date:string|null}
export function makeRoleImportCandidates(rows:RoleImportTask[],existing:{title:string}[]):RoleImportTask[]{
 const known=new Set(existing.map(r=>r.title.trim().toLocaleLowerCase()))
 const seen=new Set<string>()
 return rows.filter(r=>{
   const name=r.title.trim().toLocaleLowerCase()
   if(!name||known.has(name)||seen.has(name))return false
   seen.add(name);return true
 })
}
