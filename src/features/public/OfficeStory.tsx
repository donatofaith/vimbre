import './office-story.css'

const steps = [
  { number: '01', title: 'Alex adds the supplier conversation' },
  { number: '02', title: 'Vimbre drafts a task and decision' },
  { number: '03', title: 'Alex checks both drafts and saves' },
  { number: '04', title: 'A manager approves Jordan’s handover' },
]

/** A plain-language infographic of the supplier workflow shown in the demo workspace. */
export function OfficeStory() {
  return <section className="office-story" aria-labelledby="supplier-infographic-title">
    <header className="infographic-heading">
      <p className="infographic-eyebrow">Supplier launch example</p>
      <h2 id="supplier-infographic-title">From one conversation to an approved handover</h2>
      <p>See what Vimbre captures, what Alex confirms, and what Jordan receives.</p>
    </header>

    <ol className="infographic-steps">
      <li className="infographic-step">
        <div className="infographic-step-marker"><span>01</span></div>
        <div className="infographic-step-content">
          <div className="infographic-step-heading"><h3>{steps[0].title}</h3><p>Alex pastes the launch update into Vimbre.</p></div>
          <div className="infographic-source">
            <div className="infographic-source-label"><span className="infographic-avatar">A</span><span>Alex · Supplier launch conversation</span></div>
            <blockquote>“Please confirm the supplier delivery slot today.”</blockquote>
            <div className="infographic-source-label"><span className="infographic-avatar infographic-avatar-muted">S</span><span>Sam</span></div>
            <blockquote>“I will check the launch checklist. We agreed to review suppliers monthly to reduce meetings and keep delivery risks visible.”</blockquote>
          </div>
        </div>
      </li>

      <li className="infographic-step">
        <div className="infographic-step-marker"><span>02</span></div>
        <div className="infographic-step-content">
          <div className="infographic-step-heading"><h3>{steps[1].title}</h3><p>Both suggestions stay linked to the conversation.</p></div>
          <div className="infographic-records">
            <article className="infographic-record infographic-task">
              <span className="infographic-record-type"><i className="infographic-type-icon">T</i> Task draft</span>
              <h4>Confirm the supplier delivery slot</h4>
            </article>
            <article className="infographic-record infographic-decision">
              <span className="infographic-record-type"><i className="infographic-type-icon">D</i> Decision draft</span>
              <h4>Review suppliers monthly</h4>
              <p>Reason: reduce meetings and keep delivery risks visible.</p>
            </article>
          </div>
        </div>
      </li>

      <li className="infographic-step">
        <div className="infographic-step-marker"><span>03</span></div>
        <div className="infographic-step-content">
          <div className="infographic-step-heading"><h3>{steps[2].title}</h3><p>Suggestions are only saved after Alex confirms them.</p></div>
          <div className="infographic-review">
            <div className="infographic-review-row"><span className="infographic-check">✓</span><div><strong>Task details</strong><p>Confirm the supplier delivery slot</p><small>Owner: Alex · Due: today</small></div></div>
            <div className="infographic-review-row"><span className="infographic-check">✓</span><div><strong>Decision and reason</strong><p>Review suppliers monthly</p><small>Reduce meetings; keep delivery risks visible</small></div></div>
            <span className="infographic-saved">Saved by Alex</span>
          </div>
        </div>
      </li>

      <li className="infographic-step">
        <div className="infographic-step-marker"><span>04</span></div>
        <div className="infographic-step-content">
          <div className="infographic-step-heading"><h3>{steps[3].title}</h3><p>Jordan receives the selected work after approval.</p></div>
          <div className="infographic-handover">
            <div className="infographic-handover-head"><span>Handover</span><span className="infographic-approved"><i>✓</i> Approved</span></div>
            <div className="infographic-cover-person"><span className="infographic-avatar infographic-avatar-jordan">J</span><span><strong>Jordan Ellis</strong><small>Cover person</small></span></div>
            <div className="infographic-included"><span>Included</span><strong>Supplier delivery task</strong><strong>Monthly review decision and reason</strong></div>
            <p className="infographic-approval-note">Manager approval comes before Jordan receives the handover.</p>
          </div>
        </div>
      </li>
    </ol>
  </section>
}
