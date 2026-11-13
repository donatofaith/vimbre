export const validNoticeId=(id:unknown):id is string=>typeof id==='string'&&/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(id)
export const noticePath=(id:string)=>validNoticeId(id)?'/app/updates?notice='+encodeURIComponent(id):'/app/updates'
export function announcementActionPath(path:string):string|null{
 if(typeof path!=='string'||!path.startsWith('/app/')||/[?#\\]|\/\//.test(path)||/[\u0000-\u001f\u007f]/.test(path))return null
 if(['/app/updates','/app/my-day'].includes(path))return null
 return ['/app/settings','/app/billing','/app/help','/app/chat','/app/capture','/app/handovers','/app/my-cover-duties','/app/team','/app/role-record','/app/team-activity','/app/departments','/app/weekly-summary'].some(prefix=>path===prefix||path.startsWith(prefix+'/'))?path:null
}
