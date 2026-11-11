import './office-story.css'

const steps = [
  {
    number: '01',
    label: 'Supplier launch conversation',
    title: 'Alex adds the supplier update.',
    detail: '“Please confirm the supplier delivery slot today.”',
    image: '/product/capture-source.webp',
    alt: 'Vimbre capture screen with the supplier launch conversation',
  },
  {
    number: '02',
    label: 'Task and decision drafts',
    title: 'Vimbre drafts the work from that conversation.',
    detail: 'Task: confirm the delivery slot. Decision: review suppliers monthly, with the reason attached.',
    image: '/product/capture-review.webp',
    alt: 'Vimbre draft screen showing the supplier task and monthly review decision',
  },
  {
    number: '03',
    label: 'Review before saving',
    title: 'Alex checks the owner, date and reason.',
    detail: 'He confirms the task and decision, then saves them to Vimbre.',
    image: '/product/capture-check.webp',
    alt: 'Vimbre review screen for confirming the supplier task and decision',
  },
  {
    number: '04',
    label: 'Handover for approval',
    title: 'A manager approves Jordan’s cover.',
    detail: 'Jordan receives the selected task and decision with the dates and reason for the handover.',
    image: '/product/handover-sheet.webp',
    alt: 'Vimbre handover screen showing selected work and cover details',
  },
]

/** A 2D animated explainer built around the verified supplier launch workflow. */
export function OfficeStory() {
  return <section className="office-story" aria-label="Vimbre supplier handover explainer">
    <div className="story-stage">
      <div className="story-kicker"><span className="story-kicker-dot" /> Supplier launch · Vimbre workflow</div>
      {steps.map((step, index) => <article className={`story-scene story-scene-${index + 1}`} key={step.number} aria-hidden="true">
        <div className="story-scene-body">
          <div className="story-context">
            <div className="story-person" aria-hidden="true">
              <span className="story-person-hair" /><span className="story-person-face"><i /><i /><b /></span><span className="story-person-body" />
            </div>
            <div className="story-context-card">
              <span className="story-context-label">{index === 3 ? 'Cover handover' : index === 0 ? 'Original conversation' : 'In this step'}</span>
              <strong>{index === 0 ? 'Alex · Operations' : index === 3 ? 'Jordan · Cover person' : 'Supplier launch'}</strong>
              <span>{index === 0 ? 'Please confirm the delivery slot today.' : index === 1 ? 'Task + decision drafts' : index === 2 ? 'Owner Alex · Due today' : 'Manager approval before Jordan receives it'}</span>
            </div>
          </div>
          <figure className="story-product">
            <div className="story-product-bar"><span className="story-product-mark">V</span><strong>Vimbre</strong><span>{step.label}</span></div>
            <img src={step.image} alt={step.alt} loading={index === 0 ? 'eager' : 'lazy'} />
            {index === 3 && <div className="story-approval-chip"><i>✓</i> Manager approved</div>}
          </figure>
        </div>
        <div className="story-caption">
          <span className="story-caption-number">{step.number}</span>
          <div><strong>{step.title}</strong><p>{step.detail}</p></div>
        </div>
      </article>)}
      <div className="story-progress" aria-hidden="true"><span /></div>
    </div>
  </section>
}
