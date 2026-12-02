type AboutLink = {
  label: string
  href: string
  external?: boolean
}

type AboutContent = {
  hero: {
    kicker: string
    heading: string
    lead: string
    link: AboutLink
    visual: {
      conversationLabel: string
      conversation: readonly [string, string]
      recordLabel: string
      recordTitle: string
      deadline: string
      decisionLabel: string
      decision: string
      caption: string
    }
    facts: readonly { label: string; value: string }[]
  }
  story: {
    kicker: string
    heading: string
    photoCaption: string
    quote: string
    paragraphs: readonly [string, string]
    questions: { heading: string; items: readonly string[] }
  }
  product: {
    kicker: string
    heading: string
    paragraph: string
    steps: readonly [string, string, string]
    link: AboutLink
    captureLabel: string
    handoverLabel: string
  }
  principles: {
    heading: string
    cards: readonly { title: string; description: string }[]
  }
  audiences: {
    heading: string
    cards: readonly { title: string; description: string; href: string }[]
  }
  continuity: {
    heading: string
    paragraph: string
    links: readonly AboutLink[]
  }
  company: {
    heading: string
    paragraph: string
    platforms: readonly AboutLink[]
    contactLabel: string
    contact: AboutLink
  }
  cta: {
    heading: string
    button: string
  }
}

export const aboutContent = {
  hero: {
    kicker: 'About Vimbre',
    heading: "The reasoning behind work shouldn't disappear.",
    lead: 'Keep decisions, owners and next steps clear, so work continues when someone is away or leaves.',
    link: { label: 'Explore how Vimbre works', href: '/how-it-works' },
    visual: {
      conversationLabel: 'Conversation',
      conversation: ["Let's send the revised proposal on Friday.", 'Agreed. Keep the original scope for now.'],
      recordLabel: 'Work record',
      recordTitle: 'Send revised proposal',
      deadline: 'Deadline · Friday',
      decisionLabel: 'Decision',
      decision: 'Keep original scope',
      caption: 'From a conversation to a record that stays useful.',
    },
    facts: [
      { label: 'Product launched', value: 'November 2026' },
      { label: 'Built from', value: 'Glasgow, Scotland' },
      { label: 'Company HQ', value: 'London, England' },
    ],
  },
  story: {
    kicker: 'Our story',
    heading: 'From a lost explanation to a record that lasts',
    photoCaption: 'Favour Dimola-Joshua, Founder & CEO',
    quote: '"A client once asked me when a decision was made and who agreed. I spent the evening digging through emails and chats. Vimbre exists so nobody has to do that again."',
    paragraphs: [
      "A deadline changes during a call, a client approves a revision in an email, and a colleague takes over a follow-up in a chat. Weeks later, the work continues but the explanation often doesn't. Vimbre keeps the reasoning behind work as carefully as the work itself.",
      "Most teams already have places for messages, documents and tasks. What's missing is the connection between them, so that the reason for a task, or the decision behind a change, can be found by whoever needs it next.",
    ],
    questions: {
      heading: 'Every record should answer four questions',
      items: [
        'What was actually agreed?',
        'Who owns the next step?',
        'Is this a confirmed decision or only an idea?',
        'What can the next person do, and what needs approval?',
      ],
    },
  },
  product: {
    kicker: 'What Vimbre does',
    heading: 'From conversation to continuing work',
    paragraph: 'Vimbre turns selected meetings, chats and emails into draft tasks and decision records. A draft is not an approval. A person reviews each item before it is saved, so the record stays accurate.',
    steps: [
      'Capture the conversation and check the suggestions.',
      'Review and confirm what is worth keeping.',
      'Hand over the selected work when responsibility changes.',
    ],
    link: { label: 'how Vimbre works', href: '/how-it-works' },
    captureLabel: 'Live Capture example',
    handoverLabel: 'Live Handover example',
  },
  principles: {
    heading: 'How we build',
    cards: [
      { title: 'Review before saving', description: 'Nothing is saved until a person confirms it.' },
      { title: 'Selective by design', description: 'Vimbre keeps the decisions, reasons and owners that matter, not every message.' },
      { title: 'Alongside your tools', description: 'Vimbre works with the communication and project tools a team already uses.' },
    ],
  },
  audiences: {
    heading: "Who it's for",
    cards: [
      { title: 'Individuals', description: 'Keep your own commitments clear.', href: '/for-individuals' },
      { title: 'Founders', description: 'Preserve client and business context.', href: '/for-founders' },
      { title: 'Companies', description: 'Make changing responsibilities easier.', href: '/for-companies' },
    ],
  },
  continuity: {
    heading: 'What is work continuity software?',
    paragraph: 'Work continuity software keeps the tasks, decisions, reasons and responsibilities people need when circumstances change. It connects everyday work management with knowledge transfer and employee handovers.',
    links: [
      { label: 'decision records', href: '/use-cases/decisions' },
      { label: 'workday planning', href: '/use-cases/workday-planner' },
      { label: 'handover software', href: '/use-cases/handover' },
    ],
  },
  company: {
    heading: 'Company and find us',
    paragraph: 'Vimbre is built by Genade Global Services Ltd, from Glasgow, with headquarters in London.',
    platforms: [
      { label: 'Product Hunt', href: 'https://www.producthunt.com/products/vimbre', external: true },
      { label: 'Crunchbase', href: 'https://www.crunchbase.com/organization/vimbre', external: true },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/company/vimbrehq/', external: true },
    ],
    contactLabel: 'Contact',
    contact: { label: 'support@vimbre.com', href: 'mailto:support@vimbre.com' },
  },
  cta: {
    heading: 'Conversations become work.',
    button: 'Start free',
  },
} as const satisfies AboutContent
