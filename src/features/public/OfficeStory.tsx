import './office-story.css'

const steps = [
  {
    number: '01',
    label: 'Conversation',
    title: 'Start with the conversation.',
    detail: 'Bring in the chat, email or meeting note where the work was agreed.',
    screen: 'conversation',
  },
  {
    number: '02',
    label: 'Task and decision',
    title: 'Vimbre drafts the work.',
    detail: 'The task and decision stay connected to the conversation they came from.',
    screen: 'drafts',
  },
  {
    number: '03',
    label: 'Review',
    title: 'Check it before saving.',
    detail: 'Confirm the wording, owner, date and reason.',
    screen: 'review',
  },
  {
    number: '04',
    label: 'Handover',
    title: 'Pass on the work with its context.',
    detail: 'Choose what Jordan needs, then send the handover for approval.',
    screen: 'handover',
  },
]

function ScreenContent({screen}:{screen:string}) {
  if (screen === 'conversation') return <div className="story-ui story-conversation">
    <div className="story-ui-heading"><span>Conversation</span><span>Today · 10:24</span></div>
    <div className="story-message"><b>Alex</b><p>The revised project brief is ready. Please review it before Thursday’s planning meeting.</p></div>
    <div className="story-message story-message-soft"><b>Sam</b><p>I’ll review it Wednesday. Keep the current launch date while we check the final figures.</p></div>
    <div className="story-source"><span>Source</span><strong>Project planning · Team chat</strong></div>
  </div>
  if (screen === 'drafts') return <div className="story-ui story-records">
    <div className="story-ui-heading"><span>Drafts from this conversation</span><span>2 found</span></div>
    <article className="story-ui-record"><span className="story-record-type">Task</span><strong>Review the revised project brief</strong><small>Alex · Due Wednesday</small></article>
    <article className="story-ui-record"><span className="story-record-type">Decision</span><strong>Keep the current launch date</strong><small>Reason: final figures are still being checked</small></article>
    <div className="story-linked-source">Linked to the original conversation</div>
  </div>
  if (screen === 'review') return <div className="story-ui story-review">
    <div className="story-ui-heading"><span>Review drafts</span><span>Before saving</span></div>
    <div className="story-review-row"><span>Task</span><strong>Review the revised project brief</strong><small>Owner · Alex　 Due · Wednesday</small></div>
    <div className="story-review-row"><span>Decision</span><strong>Keep the current launch date</strong><small>Reason · Final figures are being checked</small></div>
    <div className="story-save-state"><i>✓</i> Ready to save</div>
  </div>
  return <div className="story-ui story-handover">
    <div className="story-ui-heading"><span>Prepare a handover</span><span>For approval</span></div>
    <div className="story-handover-person"><span className="story-avatar">J</span><div><strong>Jordan Lee</strong><small>Covering the project</small></div></div>
    <div className="story-handover-item"><i>✓</i><div><strong>Review the revised project brief</strong><small>Alex · Due Wednesday</small></div></div>
    <div className="story-handover-item"><i>✓</i><div><strong>Keep the current launch date</strong><small>Includes the reason and source</small></div></div>
    <div className="story-approval-line"><span>Manager approval</span><strong>Ready to send</strong></div>
  </div>
}

/** A 2D animated view of Vimbre's conversation-to-handover workflow. */
export function OfficeStory() {
  return <section className="office-story" aria-label="How Vimbre turns conversations into reviewed work and handovers">
    <div className="story-stage">
      <div className="story-kicker"><span className="story-kicker-dot" /> Vimbre workflow</div>
      {steps.map((step, index) => <article className={`story-scene story-scene-${index + 1}`} key={step.number} aria-hidden="true">
        <div className="story-scene-body">
          <div className="story-context">
            <div className="story-person" aria-hidden="true">
              <span className="story-person-hair" /><span className="story-person-face"><i /><i /><b /></span><span className="story-person-body" />
            </div>
            <div className="story-person-label"><strong>{index === 3 ? 'Jordan' : 'Alex'}</strong><span>{index === 3 ? 'Covering the work' : 'Project team'}</span></div>
          </div>
          <figure className="story-product">
            <div className="story-product-bar"><span className="story-product-mark">V</span><strong>Vimbre</strong><span>{step.label}</span></div>
            <ScreenContent screen={step.screen} />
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
