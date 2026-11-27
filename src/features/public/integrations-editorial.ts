export const integrationsEditorial: [string,string[]][] = [
  [
    "Workflow integrations that preserve the context behind work",
    [
      "Most teams already have a collection of tools for communication, delivery and planning. Microsoft Teams or Slack may hold the discussion, Outlook may contain the customer's confirmation, and a project board may show what needs to happen. Yet the reason behind an action can disappear when responsibility moves from one tool or person to another. Workflow integration software is useful when it helps preserve that connection without requiring everyone to copy the same information into several systems.",
      "Vimbre brings selected information into Capture so that you can review proposed tasks and decision records before saving them. Available sources depend on your workspace settings, provider configuration and permissions. A connection is not a promise to synchronise every resource or write changes back to the provider. Read [how Vimbre works](/how-it-works) to understand the distinction between selecting a source, reviewing its contents and confirming a record that will support your work."
    ]
  ],
  [
    "Microsoft Teams integration for meeting follow-up",
    [
      "A Microsoft Teams discussion may contain decisions about a delivery date, a request for a colleague to review a document and several suggestions that were never approved. A meeting transcript or channel history can provide useful context, but the follow-up should distinguish confirmed actions from proposals. When a Teams connection is available in your Vimbre workspace, select the relevant conversation rather than assuming the entire channel should become a task list.",
      "For example, an implementation team agrees to wait for a customer's approval before migrating an account. The reviewed decision should explain the approval condition, and the task should name the person responsible for obtaining it. Keep the source discussion available in its approved location. If the particular resource is not supported by your connection, paste an authorised excerpt into Capture manually. Consult [Microsoft Teams help](https://support.microsoft.com/en-us/teams) for provider-specific features and use the [meeting minutes template](/meeting-minutes-template) to structure the follow-up."
    ]
  ],
  [
    "Slack task management and decisions from conversations",
    [
      "Slack is often where short decisions happen between scheduled meetings. Someone may confirm a change in a thread, provide a reason for postponing an action or ask a colleague to investigate an issue. A message saying “can we do this next week?” is not necessarily an approved change. Before recording it as a commitment, check the subsequent discussion and identify whether the person with authority confirmed the new date.",
      "A Slack connection, where available, provides a way to bring selected conversation information into Capture. Review the proposed records, correct ownership and dates, and discard irrelevant suggestions. Keep the original message in Slack according to your organisation's retention rules. The [Slack Help Center](https://slack.com/help) explains how the provider handles conversations and workspace administration. For a longer-lived record of an agreement and its reasoning, see the [decision records guide](/use-cases/decisions). Do not grant a connection broader access merely to capture a single useful exchange."
    ]
  ],
  [
    "Outlook email integration for customer commitments",
    [
      "Email frequently contains a customer's final approval after several rounds of discussion. An account manager may receive a revised deadline, a confirmed change of scope or a request to prepare new information. Saving a task without that context can lead to an incorrect delivery promise. Where the Outlook connection is supported and configured, select the relevant email and inspect the information before using it to prepare work.",
      "For example, a customer confirms that an optional deliverable is postponed until a second phase. Capture the approved change and create a follow-up task to update the appropriate project documentation. Do not rely on a generated summary as proof that a contract was changed; preserve the actual correspondence in its approved location. Avoid importing unrelated attachments, private messages and confidential material. [Microsoft Outlook support](https://support.microsoft.com/en-us/outlook) provides guidance on the email application itself. If the connection cannot access the required message, an authorised text excerpt is another way to begin."
    ]
  ],
  [
    "Trello integration for context beyond the card",
    [
      "A Trello card may describe a piece of work and its current stage, while comments explain why the card was moved or why an earlier approach was rejected. Those details become important when a different person takes over. When a Trello connection is available, select the card or supported resource that contains the relevant information. Review the proposed action rather than creating a second copy of every card on the board.",
      "Imagine a design card is waiting for customer feedback before implementation begins. A Vimbre decision record can preserve that condition and the responsible person's next step. The original card can remain the delivery team's source of truth for execution. Agree which application owns the current status and avoid assuming that a change in one tool automatically updates the other. For provider-specific guidance, use the [Trello documentation](https://support.atlassian.com/trello/). For a structured transfer of project context, use the [project handover template](/project-handover-template)."
    ]
  ],
  [
    "Asana integration for task ownership and dependencies",
    [
      "An Asana project may already contain assignments, due dates and dependencies. The reason a task has a particular priority might come from a conversation or an approval that is not obvious from its title. When a supported Asana connection is configured, choose the relevant task information and consider whether the work needs a decision record or a handover rather than another duplicated assignment.",
      "Suppose a marketing campaign cannot launch until the legal team approves a particular claim. The approval requirement is the condition governing the work; requesting the review is the next action. Keep the campaign plan in its existing project system and preserve the relevant reasoning where it can help authorised colleagues understand the next step. See the [Asana Help Center](https://help.asana.com/) for its task and project capabilities. Use Vimbre's [daily work planner](/use-cases/workday-planner) to organise confirmed responsibilities, without assuming all changes are automatically synchronised between applications."
    ]
  ],
  [
    "GitHub integration for software project decisions",
    [
      "Software teams often make decisions through issues, pull requests and their associated discussions. The code or issue title may show the outcome but not fully explain a constraint. For instance, a team may agree to delay a feature because a required dependency is unavailable, or to release a smaller change first because a security review is pending. An authorised colleague who takes over needs to understand that decision rather than simply reopen the omitted work.",
      "If the GitHub connection is available, select a supported repository resource and review the proposed records. Keep source code, pull requests and technical approvals in their established system. Capture only the operational context that is relevant to the next action or handover. Do not assume that access to a connection permits access to every repository, private issue or organisation. The [GitHub documentation](https://docs.github.com/) explains provider permissions and repository workflows. Vimbre's decision records can complement these workflows, rather than replace version control or technical review."
    ]
  ],
  [
    "Custom MCP connectors and supported resources",
    [
      "The Model Context Protocol, commonly abbreviated MCP, provides a standard way for applications to connect to external capabilities and information. Vimbre lists custom MCP connection options alongside its provider connections. Whether a particular server or resource can be used depends on its configuration, authentication requirements, the workspace and the capabilities supported by the connection. A server appearing in a directory is not proof that it will work with every application.",
      "Before connecting a custom provider, establish who operates it, which data it can access and whether the organisation has approved its use. Start with a limited source that is appropriate for the work you intend to capture. Review the returned material before creating records. Read the [Model Context Protocol documentation](https://modelcontextprotocol.io/) for background on the protocol. Do not send secrets or unnecessary private information to a custom service. If a connection is unavailable or inappropriate, use a permitted manual capture process rather than trying to bypass its restrictions."
    ]
  ],
  [
    "From connected conversations to reviewed work",
    [
      "The important step comes after selecting a source. A conversation may contain a proposed task, an accepted decision, an unrelated discussion and a question that still needs clarification. Review the generated drafts separately. Correct their wording, check the responsible person and confirm the date only when the source supports it. Discard duplicate or unsupported suggestions rather than saving everything that was extracted.",
      "For example, a project coordinator receives a message confirming a new customer delivery date. They can preserve the reason in a decision record and prepare the action to notify the delivery team. The original source stays in its appropriate application. When a colleague covers the project, the coordinator can include the relevant records in a reviewed handover. The [work handover guide](/use-cases/handover) explains how to select information, prepare a draft and review the context before sharing it with an authorised recipient."
    ]
  ],
  [
    "Protect permissions and avoid unnecessary information transfer",
    [
      "A connected application can contain far more information than a particular task requires. A team channel may include private employee information, a repository may contain sensitive technical discussions and an email thread may include confidential customer details. Before selecting material, check whether you are authorised to use it in the intended workspace and whether it is necessary for the action or decision. Do not paste passwords, access tokens or payment card information into Capture.",
      "Keep access limited to the appropriate people and review the information included in a handover. When a short summary is sufficient, do not copy a complete inbox or channel history. If a connection fails because a resource is restricted, check the approved provider setup with the responsible administrator rather than finding a way around the restriction. Review the [Vimbre privacy policy](/privacy) and your organisation's own policies. For company-wide context, explore [Vimbre for companies](/for-companies)."
    ]
  ],
  [
    "Choose integrations based on a real workflow",
    [
      "Start with a conversation that contains a meaningful commitment. Identify where the original information lives, who owns the work, which detail needs to survive the discussion and how another authorised person would find it later. Test a supported connection using that example. Can you review the selected source, distinguish a confirmed choice from a suggestion and preserve the next action without duplicating an entire project?",
      "If a connection is not available, selected text can still be pasted into Capture. Keep the original work in the tools that already support it, and use reviewed records to connect decisions to daily planning and handover. Independent professionals may find the [individual workflow guide](/for-individuals) useful; business owners can explore [Vimbre for founders](/for-founders). Compare [plans and allowances](/pricing) before extending the process. The goal is not to connect every possible application. It is to make important commitments and their context available to the people responsible for continuing the work."
    ]
  ]
]
