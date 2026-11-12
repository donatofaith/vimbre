import {expect,it} from 'vitest'
import {renderToString} from 'react-dom/server'
import {BillingPlanCards} from './BillingPlanCards'
const render=(plan?:string,trialAvailable=false,existing=false)=>renderToString(<BillingPlanCards currentPlan={plan} members={2} busy="" ready existing={existing} trialAvailable={trialAvailable} onOpen={()=>{}}/>)
it('marks complimentary Starter active and offers a direct paid plan choice',()=>{
 const html=render('starter')
 expect(html).toContain('data-active="true" aria-label="Starter plan"')
 expect(html.match(/Currently active/g)).toHaveLength(1)
 expect(html).toContain('Choose Growth')
 expect(html).toContain('Choose Business')
 expect(html).toContain('Free plan')
})
it('keeps Free active while allowing an eligible company to select a seven-day paid trial',()=>{
 const html=render('free',true)
 expect(html).toContain('data-active="true" aria-label="Free plan"')
 expect(html.match(/Currently active/g)).toHaveLength(1)
 expect(html).toContain('Start 7-day free trial of Starter')
 expect(html).toContain('Card required')
})
it('keeps existing paid subscriptions on upgrade/downgrade, without promising another trial',()=>{
 const html=render('starter',false,true)
 expect(html).toContain('Upgrade to Growth')
 expect(html).not.toContain('7-day free trial · Card required')
})
it('does not invent an active plan before status loads',()=>expect(render()).not.toContain('Currently active'))
