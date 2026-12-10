export const navigation = [
  { label: 'My day', path: '/app', end: true },
  { label: 'Team activity', path: '/app/team-activity', available: true, leaders: true },
  { label: 'Capture', path: '/app/capture' },
  { label: 'Records', path: '/app/records', available: true },
  { label: 'Calendar', path: '/app/calendar', available: true },
  { label: 'My role', path: '/app/role-record', available: true },
  { label: 'Decision log', path: '/app/decision-log', available: true },
  { label: 'Handovers', path: '/app/handovers' },
  { label: 'Weekly summary', path: '/app/weekly-summary', available: true },
  { label: 'Cover duties', path: '/app/my-cover-duties' },
  { label: 'Team', path: '/app/team', available: true, leaders: true },
  { label: 'Knowledge risks', path: '/app/knowledge-risks', available: true, leaders: true },
  { label: 'Integrations', path: '/app/integrations', available: true, leaders: true },
  { label: 'Departments', path: '/app/departments', available: true, leaders: true },
  { available: true, label: 'Settings', path: '/app/settings' },
  { label: 'Chat', path: '/app/chat', available: true },
  { available: true, label: 'Help and support', path: '/app/help' },
] as const


