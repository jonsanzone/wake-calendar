/* Settings for the Surf page only. */
window.LINEUP_PAGE = {
  ind: 'surf',
  // Choices in this page's sport filter
  sports: ["Shortboard", "Bodyboard", "Big wave", "Longboard", "Stand up paddle", "Para surf", "Foil", "Juniors", "Trade"]
};
/* The same choices for the Add event form and profiles */
{ const b = (window.LINEUP_INDUSTRIES || []).find(i => i.key === 'surf'); if (b) b.sports = window.LINEUP_PAGE.sports.slice(); }

/* The stops, in the order you scroll: name only, because the people using this page work in the industry.
   "tag" is the sport filter each one opens. The wave, light, camera and board of each stop are in breaks.js. */
window.SURF_STOPS = [
  { key: 'short', name: 'Shortboard', tag: 'Shortboard' },
  { key: 'body', name: 'Bodyboard', tag: 'Bodyboard' },
  { key: 'big', name: 'Big wave', tag: 'Big wave' },
  { key: 'long', name: 'Longboard', tag: 'Longboard' },
  { key: 'sup', name: 'Stand up paddle', tag: 'Stand up paddle' },
  { key: 'para', name: 'Para surf', tag: 'Para surf' },
  { key: 'foil', name: 'Foil', tag: 'Foil' },
  { key: 'show', name: 'Trade shows', tag: 'Trade' }
];
