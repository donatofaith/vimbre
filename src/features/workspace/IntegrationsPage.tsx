import {ConnectionSettings} from '../capture/ConnectionSettings'
import {PlanningCalendarSettings} from '../my-day/PlanningCalendarSettings'
import {CalendarSyncPanel} from '../my-day/CalendarSyncPanel'
export function IntegrationsPage(){
 return <section className="vw-page" style={{width:'min(100%,1120px)',marginInline:'auto'}}>
  <header className="vw-page-heading"><div><h1 tabIndex={-1}>Integrations</h1><p>Manage the tools you use with Vimbre.</p></div></header>
  <ConnectionSettings/>
  <CalendarSyncPanel/>
  <PlanningCalendarSettings/>
 </section>
}
