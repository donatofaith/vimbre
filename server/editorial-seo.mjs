// Compatibility for the exact pre-editorial SEO settings published before the seven guides.
// Preserve every explicit new Console edit and all unrelated marketing settings.
export const legacyEditorialSeo = {
  "/for-individuals": {
    "oldTitle": "AI work management for individuals",
    "oldDescription": "Turn your own chats, emails and meetings into tasks and decisions, and plan your day by priority. Free for up to 3 people.",
    "title": "Personal Task Management Software for Individuals | Vimbre",
    "description": "Organise personal tasks, capture client commitments, track decisions and review daily priorities with Vimbre's individual workspace."
  },
  "/for-founders": {
    "oldTitle": "AI work management for founders",
    "oldDescription": "Keep decisions, tasks and handovers in one place as your team grows. Free for up to 3 people.",
    "title": "Startup Management & Client Workflow Software | Vimbre",
    "description": "Keep client commitments, business decisions, daily priorities and contractor handovers connected in a sole founder workspace."
  },
  "/for-companies": {
    "oldTitle": "AI work management for company teams",
    "oldDescription": "Give every team tasks, decisions and handovers from the chats, emails and meetings they already have. Plans from £29 for up to 10 people.",
    "title": "Team Work Management & Business Continuity | Vimbre",
    "description": "Preserve team decisions, task ownership and employee knowledge transfer with reviewed handovers and company workspace permissions."
  },
  "/use-cases/handover": {
    "oldTitle": "How to hand over work when someone is away",
    "oldDescription": "Give the person covering your work its priorities, decisions and next steps. How Vimbre drafts a handover for leave, leaving or sudden absence.",
    "title": "Work Handover Software & Employee Handover Guide | Vimbre",
    "description": "Prepare employee, project and annual leave handovers with reviewed tasks, decision records, named owners and clear next steps. Explore practical templates and a handover checklist."
  },
  "/use-cases/decisions": {
    "oldTitle": "How to keep a record of decisions and their reasons",
    "oldDescription": "Keep what was decided, who agreed and why. Vimbre builds a record of decisions from your chats, emails and meetings.",
    "title": "Decision Management Software & Decision Log Guide | Vimbre",
    "description": "Record meeting decisions, client approvals, reasoning and next actions. Learn what to include in a decision log and how to keep it useful."
  },
  "/use-cases/workday-planner": {
    "oldTitle": "AI workday planner that explains each priority",
    "oldDescription": "Vimbre plans your day by priority and gives a reason for each one, using your chats, emails and meetings.",
    "title": "Daily Work Planner & AI Task Prioritisation | Vimbre",
    "description": "Plan your workday around deadlines, overdue tasks and reviewed AI priority suggestions. Keep the context behind your daily commitments."
  },
  "/integrations": {
    "oldTitle": "Integrations: Outlook, Teams, Slack, Gmail and more",
    "oldDescription": "Vimbre works with Outlook, Teams, Slack, Gmail, Yahoo Mail, Trello, Asana, Notion, GitHub and Drive. See which connections are available now.",
    "title": "Workflow Integrations for Teams, Slack & More | Vimbre",
    "description": "Explore selected conversation and task capture from Microsoft Teams, Slack, Outlook, Trello, Asana, GitHub and configured MCP connections."
  }
}

export function effectiveSeoPage(path, configuration) {
  const page=Object.hasOwn(configuration?.pages??{},path)?configuration.pages[path]:undefined
  const legacy=Object.hasOwn(legacyEditorialSeo,path)?legacyEditorialSeo[path]:undefined
  if(!page||!legacy)return page
  return {...page,
    ...(page.title===legacy.oldTitle?{title:legacy.title}:{}),
    ...(page.description===legacy.oldDescription?{description:legacy.description}:{}),
    ...(page.ogTitle===legacy.oldTitle?{ogTitle:legacy.title}:{}),
    ...(page.ogDescription===legacy.oldDescription?{ogDescription:legacy.description}:{})
  }
}
