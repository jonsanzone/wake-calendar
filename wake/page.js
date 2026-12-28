/* Settings for the Wake page only. */
window.LINEUP_PAGE = {
  ind: 'wake',
  // Choices in this page's sport filter
  sports: ["Wakeboard", "Wake surf", "Foil", "Water ski", "Show ski", "Barefoot", "Water ski racing", "General boating"]
};
/* The same choices for the Add event form and profiles */
{ const b = (window.LINEUP_INDUSTRIES || []).find(i => i.key === 'wake'); if (b) b.sports = window.LINEUP_PAGE.sports.slice(); }

/* The stops, in the order you scroll: name and one or two sentences.
   "tag" is the sport filter each one opens. What each board does on the water is set in sports.js. */
window.WAKE_STOPS = [
  { key: 'surf', name: 'Wake surf', tag: 'Wake surf', text: 'No rope. White wash on one side, a clean hollow wall on the other, and a wave that never reaches the shore.' },
  { key: 'foil', name: 'Foil', tag: 'Foil', text: 'The board flies above the water. A wing below it turns the smallest wave into lift.' },
  { key: 'trick', name: 'Tricks', tag: 'Water ski', next: 'Next water ski events', text: 'One short, finless ski and two passes of twenty seconds. Turns, flips and spins off the wake.' },
  { key: 'wakeboard', name: 'Wakeboard', tag: 'Wakeboard', text: 'Two ramps of water, peeling white along the top. Leave from one, land past the other.' },
  { key: 'slalom', name: 'Slalom', tag: 'Water ski', next: 'Next water ski events', text: 'Six buoys, one ski, and a wall of water thrown up at every turn. Then the rope gets shorter.' },
  { key: 'jump', name: 'Jump', tag: 'Water ski', next: 'Next water ski events', text: 'Swing wide, cut across both wakes, hit the ramp. The best fly more than 200 feet.' },
  { key: 'show', name: 'Show ski', tag: 'Show ski', text: 'Many skis, one line. Show teams build whole routines on top of it.' },
  { key: 'dock', name: 'Boat shows', tag: 'General boating', text: 'Flat water. Boat shows, dealer days and demo rides, from every maker.' }
];
