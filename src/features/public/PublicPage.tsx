import {Link,useLocation} from 'react-router-dom'
import {useAuth} from '../auth/AuthProvider'
import {PublicFrame} from './PublicFrame'
import {FAQ,IntegrationList,Pricing} from './PublicSections'
import {publicPages} from './public-content'
import {signupUrl} from './marketing-analytics'
import {SampleConversation} from './SampleConversation'
export function PublicPage(){
  const {session,loading}=useAuth()
  return <PublicPageContent authenticated={Boolean(session)} loading={loading}/>
}
export function PublicPageContent({path:given,authenticated=false,loading=false}:{path?:string;authenticated?:boolean;loading?:boolean}){
 const {pathname}=useLocation(),path=given??pathname,page=publicPages[path]
 if(!page)return null
 const audience=audiences[path]
 if(audience)return <PublicFrame authenticated={authenticated} loading={loading}><AudiencePage audience={audience} authenticated={authenticated}/></PublicFrame>
 if(path==='/how-it-works')return <PublicFrame authenticated={authenticated} loading={loading}>
  <section className="rs-section public-page-intro"><div className="rs-container"><p className="rs-eyebrow">Vimbre</p><h1 tabIndex={-1}>{page.heading}</h1><p className="public-lead">{page.intro}</p></div></section>
  <SampleConversation signup={authenticated?'/app':signupUrl()}/>
  <section className="rs-section public-page-intro"><div className="rs-container"><div className="public-page-sections">{page.sections.map(([title,body])=><section key={title}><h2>{title}</h2><p>{body}</p></section>)}</div></div></section>
 </PublicFrame>
 return <PublicFrame authenticated={authenticated} loading={loading}><section className="rs-section public-page-intro"><div className="rs-container"><p className="rs-eyebrow">Vimbre</p><h1 tabIndex={-1}>{page.heading}</h1><p className="public-lead">{page.intro}</p>{path==='/pricing'?<Pricing/>:path==='/faq'?<FAQ/>:path==='/integrations'?<IntegrationList authenticated={authenticated}/>:<div className="public-page-sections">{page.sections.map(([title,body])=><section key={title}><h2>{title}</h2><p>{body}</p></section>)}</div>}{path==='/use-cases/handover'&&<div className="rs-actions public-handover-cta"><Link className="rs-button" to={authenticated?'/app':signupUrl()}>Start free</Link></div>}</div></section></PublicFrame>
}

type Audience = {
  label: string
  account: 'individual' | 'sole_founder' | 'company'
  heading: string
  intro: string
  uses: [string, string][]
  useHeading: string
  closeHeading: string
  example: string
  steps: [string, string][]
}

const audiences: Record<string, Audience> = {
  '/for-individuals': {
    label: 'For individuals',
    account: 'individual',
    heading: 'Keep your work and next steps in one place',
    intro: 'Turn scattered notes into tasks, plan what to do next, and keep a record of the decisions behind your work.',
    uses: [
      ['Capture a next step', 'Turn an action from a conversation into a task. Review the details before adding it to your workspace.'],
      ['Plan your day', 'Use My Day to organise tasks by due date, see what is overdue, and mark work complete.'],
      ['Review your progress', 'See what you finished and what is still open in Your day in review. Use your weekly summary to look back across the week.'],
    ],
    useHeading: 'A personal system for getting work done',
    closeHeading: 'Start with one task today',
    example: 'A Monday plan for a freelancer',
    steps: [
      ['Capture the follow-up', 'Capture the edits from Friday’s client call while they are still fresh.'],
      ['Give it a date', 'Save “Send revised proposal” as a task and set its due date.'],
      ['Close the loop', 'Mark it done when you send it. It appears in your day review.'],
    ],
  },
  '/for-founders': {
    label: 'For founders',
    account: 'sole_founder',
    heading: 'Keep a record of the decisions that shape your business',
    intro: 'When you run the business yourself, decisions can disappear into calls and messages. Keep the agreement, the reasoning, and the next commitment together.',
    uses: [
      ['Track what you promised', 'Keep the delivery date and scope changes close to the conversation where you agreed to them.'],
      ['Keep the reasoning', 'Record what you decided and why so you can revisit a commitment when plans change.'],
      ['Prepare work for handover', 'Gather relevant tasks, decisions, and notes in a handover when someone else needs to pick up the work.'],
    ],
    useHeading: 'Run client work without losing the thread',
    closeHeading: 'Keep your next client commitment in view',
    example: 'When a client changes the scope',
    steps: [
      ['Record the agreement', 'Save the change and the reason you agreed to it.'],
      ['Schedule the follow-up', 'Add a task to send the revised scope by the agreed date.'],
      ['Prepare the handover', 'Include the decision and open tasks when someone else takes over the project.'],
    ],
  },
  '/for-companies': {
    label: 'For companies',
    account: 'company',
    heading: 'Give the next person enough context to take over',
    intro: 'Plan coverage before leave or a role change. Share the open work, its owners, and the decisions the covering teammate needs to know.',
    uses: [
      ['Capture decisions across teams', 'Review suggested decisions and tasks before saving them from a conversation.'],
      ['Make ownership clear', 'Assign follow-up tasks and track acceptance. Use role records to document ongoing responsibilities.'],
      ['Review handovers before sharing', 'Choose the tasks and records to include, then send the handover through the review process.'],
    ],
    useHeading: 'Keep responsibilities clear across your team',
    closeHeading: 'Give your team a clearer way to hand over work',
    example: 'Before a team member goes on leave',
    steps: [
      ['Select what matters', 'Include the open tasks and decisions the covering teammate needs.'],
      ['Send for review', 'Check dates, responsibilities, and context with the reviewer.'],
      ['Pass on the work', 'The covering teammate can see the selected work once access is approved.'],
    ],
  },
}

function AudiencePage({audience, authenticated}: {audience: Audience; authenticated: boolean}) {
  const destination = authenticated ? '/app' : signupUrl(undefined,audience.account)
  const action = authenticated ? 'Go to workspace' : 'Start free'
  return <>
    <section className="rs-section audience-hero">
      <div className="rs-container">
        <p className="rs-eyebrow audience-label">{audience.label}</p>
        <h1 tabIndex={-1}>{audience.heading}</h1>
        <p className="rs-hero-subhead">{audience.intro}</p>
        <div className="rs-actions"><Link className="rs-button" to={destination}>{action}</Link></div>
      </div>
    </section>
    <section className={"rs-section audience-uses audience-uses--" + audience.account} aria-labelledby="audience-uses-title">
      <div className="rs-container">
        <h2 id="audience-uses-title">{audience.useHeading}</h2>
        <div className="audience-use-grid">
          {audience.uses.map(([title, body]) => <article key={title}><h3>{title}</h3><p>{body}</p></article>)}
        </div>
      </div>
    </section>
    <section className="rs-section audience-example" aria-labelledby="audience-example-title">
      <div className="rs-container audience-workflow">
        <div><p className="rs-eyebrow">{audience.account === 'individual' ? 'A week in practice' : audience.account === 'sole_founder' ? 'A client scenario' : 'A coverage scenario'}</p><h2 id="audience-example-title">{audience.example}</h2></div>
        <ol>{audience.steps.map(([title, body], i) => <li key={title}><span aria-hidden="true">{i + 1}</span><div><h3>{title}</h3><p>{body}</p></div></li>)}</ol>
      </div>
    </section>
    <section className="rs-section audience-close">
      <div className="rs-container"><h2>{audience.closeHeading}</h2><Link className="rs-button" to={destination}>{action}</Link></div>
    </section>
  </>
}
