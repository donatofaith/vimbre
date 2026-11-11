import './office-story.css'

const steps = [
  { n: '01', title: 'Capture the conversation', copy: 'Add the conversation that contains the supplier update.', image: '/product/capture-source.webp', alt: 'Vimbre capture screen with the original supplier conversation' },
  { n: '02', title: 'Review the task and decision', copy: 'Vimbre drafts the delivery task and the monthly review decision from that source.', image: '/product/capture-review.webp', alt: 'Vimbre showing suggested task and decision drafts' },
  { n: '03', title: 'Check, then save', copy: 'Confirm the wording, owner and date. Nothing is saved until you approve it.', image: '/product/capture-check.webp', alt: 'Vimbre review screen for checking a suggested record' },
  { n: '04', title: 'Prepare the handover', copy: 'Choose what to include, check the cover details and send the handover for approval.', image: '/product/handover-sheet.webp', alt: 'Vimbre handover details and included work' },
]

/** A silent visual walkthrough of Vimbre's real capture and handover flow. */
export function OfficeStory() {
  return <section className="office-story" aria-label="See how Vimbre works">
    <div className="office-story-intro">
      <span className="office-story-eyebrow">A supplier update, carried through</span>
      <h2>From conversation to clear handover</h2>
      <p>See how one conversation becomes reviewed work with its context intact.</p>
    </div>
    <div className="office-story-steps">
      {steps.map((step, index) => <article className="office-story-step" key={step.n} style={{ '--step-index': index } as React.CSSProperties}>
        <div className="office-story-step-copy">
          <span className="office-story-number">{step.n}</span>
          <div><h3>{step.title}</h3><p>{step.copy}</p></div>
        </div>
        <div className="office-story-screen">
          <img src={step.image} alt={step.alt} loading={index === 0 ? 'eager' : 'lazy'} />
        </div>
      </article>)}
    </div>
  </section>
}
