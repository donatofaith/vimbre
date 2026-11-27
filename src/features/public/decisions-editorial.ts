export const decisionsEditorial: [string,string[]][] = [
  [
    "Decision management software: keep the agreement and its reasoning",
    [
      "A decision is not the same thing as a task. A decision explains a choice that an authorised person or group has made; a task describes an action that someone needs to perform. When a delivery team decides to delay a release until a security review is complete, the decision explains the condition that governs the release. The task might be to arrange the review or fix an identified issue. Keeping only the task removes the reason for it, while keeping only the decision does not establish who is responsible for following through.",
      "Vimbre helps connect decisions and tasks that originate in conversations. Bring a relevant discussion into Capture, review the suggested record and confirm what was actually agreed. You can also create a decision manually when a conversation is not available or when a concise written record is more appropriate. Explore [how Vimbre works](/how-it-works) for the capture and review process. The goal is to make the choice understandable to an authorised colleague who was not present when it was made."
    ]
  ],
  [
    "What is a decision log and when should you use one?",
    [
      "A decision log is a collection of records explaining significant choices over the course of a project or an operational process. It is especially useful when a choice affects scope, cost, deadlines, responsibilities, customer commitments or the way future work should be performed. A meeting may produce ten suggestions and only one confirmed decision. A useful log preserves the confirmed outcome without treating every suggestion as binding.",
      "Consider a customer onboarding team that agrees not to migrate an account until its administrator confirms the data mapping. The decision should describe that approval condition and why the team considers it necessary. It should identify who confirmed the condition and what will happen next. The decision log is not a replacement for the migration plan or the signed agreement. It provides the reasoning that allows someone reading those documents to understand why the work is proceeding in a particular order."
    ]
  ],
  [
    "Decision log template: the information worth recording",
    [
      "Start with a concise title describing the choice. Record the date, the person or group responsible for confirming it, the decision itself, and the reason. Include relevant constraints, alternatives or assumptions when they affect the outcome. Identify the next action, owner and deadline where applicable. If the choice requires later review, record the condition that would trigger reconsideration rather than presenting it as permanent.",
      "For a decision to reduce the scope of a customer delivery, the record might state that the customer confirmed two priority features for the initial launch, with a third feature to be considered after acceptance. The reason could be an agreed budget limit. The next task might be to issue the revised delivery document by Friday. Keep the original confirmation in the approved source system. For a complementary documentation approach, see the [Atlassian decision documentation template](https://www.atlassian.com/software/confluence/templates/decision), which includes decision status, participants and action items. Adapt the structure to the importance of the decision rather than forcing unnecessary fields into every record."
    ]
  ],
  [
    "Extract meeting decisions without mistaking discussion for agreement",
    [
      "Meeting participants often use tentative language: “we could,” “let us investigate,” or “I think this might work.” Those statements are not evidence that a decision has been approved. A decision record should distinguish a suggestion, an unresolved question, an agreed outcome and a change awaiting sign-off. When the transcript is ambiguous, ask the person with authority to confirm the outcome rather than guessing.",
      "Use the [meeting minutes template](/meeting-minutes-template) to structure a discussion, or bring selected conversation text into Vimbre Capture. AI can draft a decision from that source, but the person reviewing it must check the wording, date, reasoning and relevant participants. Remove invented details and mark uncertainty explicitly. If there is no reliable evidence that the group made a choice, do not create a confirmed decision merely because a draft was suggested. Keep an open task to obtain clarification instead."
    ]
  ],
  [
    "Track project decisions when requirements change",
    [
      "Imagine that a product team is building an account settings page. The original release includes a reporting feature, but a dependency becomes unavailable. The team decides to release the settings functionality first and return to reporting later. Without a decision log, a colleague who joins after the meeting may believe the reporting feature was accidentally omitted. They may reopen completed work or promise the feature to a customer without understanding the dependency.",
      "A record should explain the revised scope, the reason for the change, the authority behind it and any conditions for revisiting the deferred feature. Keep a follow-up task to investigate the dependency. If the choice affects another team, communicate the impact through the appropriate channel. A project decision log does not automatically update contracts, roadmaps or specialist issue trackers; those records must also be maintained by their owners. The [project handover template](/project-handover-template) helps preserve this context when a project changes hands."
    ]
  ],
  [
    "Preserve client approvals and commercial commitments",
    [
      "For a service business, many significant decisions are made outside formal team meetings. A client may approve a revised proposal by email, agree to move a delivery date on a call, or request that part of the work be removed. Keep the confirmed choice separate from the initial request. State what was approved, when it was approved and which person had authority to confirm it. Where the commercial consequences are important, refer back to the actual agreement rather than relying only on a short summary.",
      "Vimbre's reviewed records can help a [sole founder](/for-founders) keep the next task connected to this history. For example, record the customer's decision to remove a deliverable and create a task to issue the revised scope. Do not use a decision log as a substitute for legal approval, a signed change order or the appropriate billing record. It is an operational reference that helps the responsible person understand what needs to happen next."
    ]
  ],
  [
    "Review assumptions and superseded decisions",
    [
      "The right decision at one point in time may become unsuitable when circumstances change. A supplier may no longer be available, a customer may approve a different budget, or an investigation may reveal that a technical assumption was incorrect. Preserve the earlier reasoning where it remains relevant and create a clear record of the revised choice. Explain what changed rather than quietly rewriting history to make the original decision look inevitable.",
      "When reviewing an old record, distinguish the facts known at the time from information learned later. That distinction helps the team understand why a previous approach was reasonable and why it now needs replacing. A new decision should identify the affected tasks and any people who need to be informed. The purpose of decision tracking is not to prevent a team from changing its mind. It is to make changes deliberate and understandable."
    ]
  ],
  [
    "Connect decisions to daily work and responsibility",
    [
      "A decision record becomes particularly useful when it changes the work that someone is expected to do. If the team agrees to wait for approval before dispatching a delivery, identify the action required to obtain that approval. Give it a responsible person and an appropriate due date. If a task is blocked by the decision, make that condition visible to the people who need to act.",
      "Use the [workday planner](/use-cases/workday-planner) to organise the resulting actions and review competing priorities. An urgent-looking task may need to wait because the original decision required a particular review. Conversely, obtaining that review might be the highest-value action because it unblocks several colleagues. Keep the reason accessible so the person planning the day can make an informed judgement. Do not assume an AI priority suggestion knows about every external obligation or contractual consequence."
    ]
  ],
  [
    "Keep decision history useful during an employee handover",
    [
      "A covering colleague does not necessarily need to read every decision a person has made. They need the decisions that govern the work they will handle. Before an absence or role change, identify active tasks and the relevant agreements, constraints and approvals. Include the decisions that explain why a task has a particular deadline, why an option was ruled out or which circumstances require escalation.",
      "The [work handover guide](/use-cases/handover) describes how to prepare selected responsibilities and records for review. The [employee handover template](/blog/employee-handover-template) provides a starting point for the document itself. Make sure the recipient understands the boundary of their authority, especially when a customer request could change scope or cost. A reviewed handover should give the next person enough context to continue safely without exposing unrelated information."
    ]
  ],
  [
    "Decide which records belong in a team workspace",
    [
      "A decision log should contain operationally useful information, not every private comment made during a meeting. Some discussions include personal, commercial or legal details that require special handling. Before capturing source text, consider whether the workspace is an approved location and whether the recipient is authorised to read the material. Use the minimum relevant context and avoid storing credentials, sensitive unrelated details or information that the company requires to remain elsewhere.",
      "Vimbre's permissions determine which workspace records a person can access. A team member's ability to ask questions about accessible records does not imply access to every private conversation. When using [integrations](/integrations), check the connection and its permissions before selecting information. A short, accurately reviewed summary can be preferable to an entire thread. Read the [privacy policy](/privacy) and follow the organisation's own data handling requirements."
    ]
  ],
  [
    "Evaluate decision tracking software using an actual project",
    [
      "Choose a recent decision that had a visible effect on work. Ask someone who was not in the meeting to read the record and explain the choice, its reason, the responsible person and the next action. Can they distinguish an approved commitment from an unresolved proposal? Can they find the source if clarification is necessary? Can they identify a later change without confusing it with the original agreement?",
      "This is a more useful evaluation than counting how many decision entries a product can store. A good process should reduce the effort required to reconstruct a significant choice while remaining manageable during normal work. Start with one recurring team meeting or client workflow. Review the records after a few weeks, remove unnecessary duplication and improve the way decisions and actions are confirmed. Compare [Vimbre plans](/pricing) if you need different workspace arrangements or AI allowances. The right system helps people understand the work, not merely produce more documentation."
    ]
  ]
]
