export function WorkspaceIcon({
  name = 'record',
}: {
  name?: string
}) {
  const paths: Record<string, string> = {
    'sun': 'M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
    'user-round': 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2a8 8 0 0 1 16 0v2',
    'chevron-down': 'M6 9l6 6 6-6',
    'globe': 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M2 12h20 M12 2c5 5 5 15 0 20 M12 2c-5 5-5 15 0 20',
    'badge': 'M4 4h16v16H4z M11 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M6 17c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5 M15 9h3 M15 13h3',
    'checklist': 'M4 3h16v18H4z M7 9l1.5 1.5L11 8 M13 9h4 M7 15l1.5 1.5L11 14 M13 15h4',
    'shield-alert': 'M12 2l8 4v6c0 5-3.2 8.4-8 10-4.8-1.6-8-5-8-10V6z M12 7v6 M12 17h.01',
    'store': 'M3 10h18l-1.5-6h-15z M5 10v10h14V10 M9 20v-6h6v6 M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0',
    'clipboard-check': 'M9 5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2 M9 5a3 3 0 0 1 6 0v2H9z M9 14l2 2 4-4',
    'triangle-alert': 'M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0z M12 9v4 M12 17h.01',
    'plug': 'M9 3v5 M15 3v5 M6 8h12v3a6 6 0 0 1-12 0V8 M12 17v4',
    'chart': 'M4 4v16h16 M8 16v-5 M13 16V7 M18 16V9',
    'activity': 'M2 12h5l3-7 4 14 3-7h5',
    'sparkles': 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',
    star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z',
    support: 'M4 14v-3a8 8 0 0 1 16 0v3 M4 12H3v6h4v-6H4 M20 12h1v6h-4v-6h3 M19 18c0 3-3 3-7 3 M10 20h4v2h-4z',
    sidebar: 'M3 4h18v16H3z M9 4v16 M14 9l-3 3 3 3',
    chat: 'M4 4h16v12H9l-5 4z M8 8h8 M8 12h5',
    bell: 'M6 9a6 6 0 0 1 12 0v6l2 3H4l2-3z M10 21h4',
    home: 'M3 10l9-7 9 7 M5 9v12h14V9 M9 21v-8h6v8',
    capture: 'M12 3v12 M8 11l4 4 4-4 M4 16v5h16v-5',
    record:
      'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h6',
    handover:
      'M4 7h15 M15 3l4 4-4 4 M20 17H5 M9 13l-4 4 4 4',
    people:
      'M15 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M5 21v-3a7 7 0 0 1 14 0v3 M19 5a3 3 0 0 1 0 6 M22 21v-3a6 6 0 0 0-3-5',
    cover: 'M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6z M8 12l3 3 5-6',
    departments: 'M9 3h6v5H9z M3 16h6v5H3z M15 16h6v5h-6z M12 8v4 M6 16v-4h12v4',
    projects: 'M3 7h7l2-3h9v17H3z M3 10h18',
    tick: 'M5 12l4 4L19 6',
    settings:
      'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z',
    exit: 'M10 3H4v18h6 M10 12h11 M17 8l4 4-4 4',
    arrow: 'M4 12h16 M14 6l6 6-6 6',
    plus: 'M12 5v14 M5 12h14',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    calendar: 'M4 5h16v16H4z M8 3v5 M16 3v5 M4 10h16',
    check: 'M4 7l2 2 4-5 M13 7h7 M4 15l2 2 4-5 M13 15h7',
  }

  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name] ?? paths.record} />
    </svg>
  )
}

