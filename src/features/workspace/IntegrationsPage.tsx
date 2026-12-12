import {ConnectionSettings} from '../capture/ConnectionSettings'
import {PlanningCalendarSettings} from '../my-day/PlanningCalendarSettings'
import {CalendarSyncPanel} from '../my-day/CalendarSyncPanel'
export function IntegrationsPage(){
 return <section className="vw-page vw-integrations" aria-labelledby="integrations-heading">
  <h1 id="integrations-heading" className="sr-only">Integrations</h1>
  <ConnectionSettings/>
  <CalendarSyncPanel/>
  <PlanningCalendarSettings/>
 </section>
}
