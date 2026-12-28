/* Settings for the Wake page only. */
window.LINEUP_PAGE = {
  ind: 'wake',
  // Choices in this page's sport filter
  sports: ["Wakeboard", "Wake surf", "Foil", "Water ski", "Show ski", "Barefoot", "Water ski racing", "General boating"]
};
/* The same choices for the Add event form and profiles */
{ const b = (window.LINEUP_INDUSTRIES || []).find(i => i.key === 'wake'); if (b) b.sports = window.LINEUP_PAGE.sports.slice(); }

/* The stops, in the order you scroll: name only. The people using this page work in the industry, so no sport is explained here.
   "tag" is the sport filter each one opens. What each board does on the water is set in sports.js. */
window.WAKE_STOPS = [
  { key: 'surf', name: 'Wake surf', tag: 'Wake surf' },
  { key: 'foil', name: 'Foil', tag: 'Foil' },
  { key: 'wakeboard', name: 'Wakeboard', tag: 'Wakeboard' },
  { key: 'slalom', name: 'Slalom', tag: 'Water ski', next: 'Next water ski events' },
  { key: 'jump', name: 'Jump', tag: 'Water ski', next: 'Next water ski events' },
  { key: 'show', name: 'Show ski', tag: 'Show ski' },
  { key: 'dock', name: 'Boat shows', tag: 'General boating' }
];
