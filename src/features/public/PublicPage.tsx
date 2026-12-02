import {useState} from 'react'
import {Link,useLocation} from 'react-router-dom'
import {useAuth} from '../auth/AuthProvider'
import {PublicFrame} from './PublicFrame'
import {FAQ,IntegrationList,Pricing} from './PublicSections'
import {publicPages} from './public-content'
import {aboutContent} from './about-content'
import {HowItWorksScene} from './HowItWorks'
import {handoverEditorial} from './handover-editorial'
import {individualsEditorial} from './individuals-editorial'
import {foundersEditorial} from './founders-editorial'
import {companiesEditorial} from './companies-editorial'
import {decisionsEditorial} from './decisions-editorial'
import {workdayEditorial} from './workday-editorial'
import {integrationsEditorial} from './integrations-editorial'
import {signupUrl} from './marketing-analytics'
import {homeSections} from './public-navigation'
export const editorialGuides: Record<string,{id:string;sections:[string,string[]][]}> = {
  '/for-individuals': {id:'individuals',sections:individualsEditorial},
  '/for-founders': {id:'founders',sections:foundersEditorial},
  '/for-companies': {id:'companies',sections:companiesEditorial},
  '/use-cases/decisions': {id:'decisions',sections:decisionsEditorial},
  '/use-cases/workday-planner': {id:'workday',sections:workdayEditorial},
  '/integrations': {id:'integrations',sections:integrationsEditorial},
  '/use-cases/handover': {id:'handover',sections:handoverEditorial},
}

export function PublicPage(){
  const {session,loading}=useAuth()
  return <PublicPageContent authenticated={Boolean(session)} loading={loading}/>
}
export function PublicPageContent({path:given,authenticated=false,loading=false}:{path?:string;authenticated?:boolean;loading?:boolean}){
 const {pathname}=useLocation(),path=given??pathname,page=publicPages[path]
 if(!page)return null
 if(path==='/about')return <PublicFrame authenticated={authenticated} loading={loading}><AboutContent authenticated={authenticated}/></PublicFrame>
 const audience=audiences[path]
 if(audience)return <PublicFrame authenticated={authenticated} loading={loading}><AudiencePage audience={audience} authenticated={authenticated} path={path}/></PublicFrame>
 const hasEditorialOpening=Boolean(editorialGuides[path])
 return <PublicFrame authenticated={authenticated} loading={loading}><section className="rs-section public-page-intro"><div className="rs-container"><div className={'public-page-opening'+(hasEditorialOpening?' public-page-opening--editorial':'')}><p className="rs-eyebrow">Vimbre</p><h1 tabIndex={-1}>{page.heading}</h1><p className="public-lead">{page.intro}</p></div>{path==='/pricing'?<Pricing/>:path==='/faq'?<FAQ/>:path==='/integrations'?<><IntegrationList authenticated={authenticated}/><EditorialGuide path={path}/></>:editorialGuides[path]?<EditorialGuide path={path}/>:<div className={"public-page-sections"+(path.startsWith("/use-cases/")?" public-editorial-sections":"")}>{page.sections.map(([title,body])=><section key={title}><h2>{title}</h2><p>{body}</p></section>)}</div>}{path==='/use-cases/handover'&&<div className="rs-actions public-handover-cta"><Link className="rs-button" to={authenticated?'/app':signupUrl()}>Start free</Link></div>}</div></section>{path==='/integrations'&&<section className="public-integrations-close" aria-labelledby="integrations-close-title"><div className="rs-container"><h2 id="integrations-close-title">See how Vimbre keeps work moving</h2><p>Try the interactive demo, then connect the tools your workspace uses.</p><div className="rs-actions"><Link className="rs-button" to={homeSections.product}>Try the demo</Link><Link className="rs-button rs-button-outline" to={authenticated?'/app/capture':signupUrl()}>{authenticated?'Open Capture':'Start free'}</Link></div></div></section>}</PublicFrame>
}

function AboutContent({authenticated}:{authenticated:boolean}){
 const {hero,story,product,principles,audiences,continuity,company,cta}=aboutContent
 return <article className="vabout" data-editorial="about">
 <section className="vabout-hero"><div className="vabout-wrap"><div className="vabout-hero-copy"><p className="vabout-kicker">{hero.kicker}</p><h1 tabIndex={-1}>{hero.heading}</h1><p className="vabout-lead">{hero.lead}</p><Link className="vabout-textlink" to={hero.link.href}>{hero.link.label} <span aria-hidden="true">↗</span></Link></div><div className="vabout-visual" aria-label={hero.visual.caption}><div className="vabout-conversation"><span>{hero.visual.conversationLabel}</span>{hero.visual.conversation.map(message=><p key={message}>{message}</p>)}</div><div className="vabout-connection" aria-hidden="true"><span></span><span></span><span></span></div><div className="vabout-record"><span>{hero.visual.recordLabel}</span><strong>{hero.visual.recordTitle}</strong><small>{hero.visual.deadline}</small><div>{hero.visual.decisionLabel} <b>{hero.visual.decision}</b></div></div><p className="vabout-visual-caption">{hero.visual.caption}</p></div></div></section>
 <section className="vabout-facts"><div className="vabout-wrap">{hero.facts.map(fact=><div key={fact.label}><span>{fact.label}</span><strong>{fact.value}</strong></div>)}</div></section>
 <section className="vabout-story"><div className="vabout-wrap vabout-story-grid"><figure><img src="/product/favour-founder.webp" alt={story.photoCaption} width={640} height={850} loading="lazy" decoding="async"/><figcaption>{story.photoCaption}</figcaption></figure><div className="vabout-story-copy"><p className="vabout-kicker">{story.kicker}</p><h2>{story.heading}</h2><blockquote>{story.quote}</blockquote><div className="vabout-prose">{story.paragraphs.map(paragraph=><p key={paragraph}>{paragraph}</p>)}</div><div className="vabout-questions"><h3>{story.questions.heading}</h3><ol>{story.questions.items.map(question=><li key={question}>{question}</li>)}</ol></div></div></div></section>
 <section className="vabout-section vabout-panel" aria-labelledby="vabout-product-title"><div className="vabout-wrap"><div className="vabout-split"><div><p className="vabout-kicker">{product.kicker}</p><h2 id="vabout-product-title">{product.heading}</h2></div><div className="vabout-prose"><p>{product.paragraph}</p><ol className="vabout-steps">{product.steps.map(step=><li key={step}>{step}</li>)}</ol><Link className="vabout-textlink" to={product.link.href}>{product.link.label} <span aria-hidden="true">↗</span></Link></div></div><AboutProductVisuals/></div></section>
 <section className="vabout-section" aria-labelledby="vabout-principles-title"><div className="vabout-wrap"><h2 id="vabout-principles-title">{principles.heading}</h2><div className="vabout-principles">{principles.cards.map(card=><article key={card.title}><h3>{card.title}</h3><p>{card.description}</p></article>)}</div></div></section>
 <section className="vabout-section vabout-panel" aria-labelledby="vabout-audiences-title"><div className="vabout-wrap"><h2 id="vabout-audiences-title">{audiences.heading}</h2><div className="vabout-audience">{audiences.cards.map(card=><Link key={card.href} to={card.href}><h3>{card.title} <span aria-hidden="true">↗</span></h3><p>{card.description}</p></Link>)}</div></div></section>
 <section className="vabout-section" aria-labelledby="vabout-continuity-title"><div className="vabout-wrap vabout-split"><h2 id="vabout-continuity-title">{continuity.heading}</h2><div className="vabout-prose"><p>{continuity.paragraph}</p><nav className="vabout-related" aria-label={continuity.heading}>{continuity.links.map(link=><Link key={link.href} to={link.href}>{link.label}</Link>)}</nav></div></div></section>
 <section className="vabout-company" aria-labelledby="vabout-company-title"><div className="vabout-wrap"><div><h2 id="vabout-company-title">{company.heading}</h2><p>{company.paragraph}</p><p className="vabout-contact"><span>{company.contactLabel}</span><a href={company.contact.href}>{company.contact.label}</a></p></div><div className="vabout-platforms">{company.platforms.map(platform=><a key={platform.href} href={platform.href} target={platform.external?'_blank':undefined} rel={platform.external?'noopener noreferrer':undefined}><strong>{platform.label} <span aria-hidden="true">↗</span></strong></a>)}</div></div></section>
 <section className="vabout-end"><div className="vabout-wrap"><h2>{cta.heading}</h2><Link className="rs-button" to={authenticated?'/app':signupUrl()}>{cta.button}</Link></div></section>
 </article>
}

function AboutProductVisuals(){
 const [captureStep,setCaptureStep]=useState(0)
 return <div className="vabout-product-live hiw">
  <div className="vabout-live-example vabout-live-capture" aria-label={aboutContent.product.captureLabel}>
   <p className="vabout-live-label">Capture</p>
   <HowItWorksScene step={captureStep} pressed={false} saving={false} advance={step=>setCaptureStep(step)}/>
  </div>
  <div className="vabout-live-example vabout-live-handover" aria-label={aboutContent.product.handoverLabel}>
   <p className="vabout-live-label">Handover</p>
   <HowItWorksScene step={2} pressed={false} saving={false} advance={()=>undefined}/>
  </div>
 </div>
}

function EditorialParagraph({value}:{value:string}){
 return <p>{value.split(/(\[[^\]]+\]\([^)]+\))/g).map((part,i)=>{
  const match=part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
  if(!match)return part
  const [,label,href]=match
  if(href.startsWith('/')&&!href.startsWith('//'))return <Link key={i} to={href}>{label}</Link>
  if(href.startsWith('https://'))return <a key={i} href={href} rel="noopener noreferrer">{label}</a>
  return label
 })}</p>
}
function EditorialGuide({path}:{path:string}){
 const guide=editorialGuides[path]
 if(!guide)return null
 return <div className={'public-page-sections public-editorial-sections'+(path==='/integrations'?' public-integration-explainer':'')} data-editorial={guide.id}>{guide.sections.map(([title,paragraphs])=><section key={title}><h2>{title}</h2>{paragraphs.map((paragraph,i)=><EditorialParagraph key={i} value={paragraph}/>)}</section>)}</div>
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
  additional: [string, string][]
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
    additional: [
      ['Keep a record you can trust', 'A personal workspace helps you separate quick notes from commitments you intend to complete. Capture the instruction or conversation, check the suggested task and correct its date before saving. If your plans change, you can update the task while preserving the decision that led to it. The aim is a reliable personal record, not another place to copy every message.'],
      ['A useful end-of-week review', 'At the end of the week, compare completed actions with work still in progress. Look at the decisions you saved, which follow-ups are overdue and what should move into the next week. This is especially useful for independent workers who manage several client requests without a wider team. You choose which information to keep and which actions to take.']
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
    additional: [
      ['When client priorities change', 'A founder may agree to a new delivery date in a call, then discuss implementation in chat and receive a final confirmation by email. Recording the confirmed change, its reason and the follow-up task reduces the chance of giving different answers in different conversations. Check the information before saving; an AI draft is a starting point, not proof that a client approved something.'],
      ['Prepare to delegate without starting over', 'When a contractor or colleague joins a project, gather the selected tasks, agreed decisions, relevant contacts and open questions in one reviewed handover. Explain what the next person may do, when it is due and where an approval is needed. You do not need to share every client conversation or a private note to give someone enough context to continue.']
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
    additional: [
      ['Build a consistent record across changes', 'A team can complete the immediate task yet lose the explanation for a decision when the original owner moves to another project. Save confirmed decisions alongside their reasons, task owners and dates. This helps colleagues who join later understand the context rather than relying on informal recollections. Workspace permissions still determine who can see records and conversations.'],
      ['Cover work with clear limits', 'Before a planned absence, identify the tasks that need attention, the colleagues responsible for cover and the decisions that affect those tasks. Prepare a handover from selected records, check that it is accurate and use the approval process to grant appropriate access. The goal is to continue priority work safely while keeping unrelated or private information out of the handover.']
    ],
  },
}

function AudiencePage({audience, authenticated,path}: {audience: Audience; authenticated: boolean;path:string}) {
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
    <section className="rs-section audience-extra"><div className="rs-container"><EditorialGuide path={path}/></div></section>
    <section className="rs-section audience-close">
      <div className="rs-container"><h2>{audience.closeHeading}</h2><Link className="rs-button" to={destination}>{action}</Link></div>
    </section>
  </>
}

