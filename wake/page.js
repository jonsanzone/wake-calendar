/* Settings for the Wake page only. */
window.LINEUP_PAGE = {
  ind: 'wake',
  // Choices in this page's sport filter
  sports: ["Wakeboard", "Wake surf", "Foil", "Water ski", "Show ski", "Barefoot", "Water ski racing", "General boating"]
};
/* The same choices for the Add event form and profiles */
{ const b = (window.LINEUP_INDUSTRIES || []).find(i => i.key === 'wake'); if (b) b.sports = window.LINEUP_PAGE.sports.slice(); }

/* The stops, in the order you scroll: name, one or two sentences, and four facts.
   "tag" is the sport filter each one opens. What each rider does on the water is set in sports.js. */
window.WAKE_STOPS = [
  { key: 'surf', name: 'Wake surf', tag: 'Wake surf', text: 'A wave that never ends. Get up, then throw the rope back.', facts: [['Boat speed', '9 to 12 mph'], ['Rope', 'Thrown back'], ['Wave', '1 to 3 ft or more'], ['You ride', 'A short surfboard']] },
  { key: 'foil', name: 'Foil', tag: 'Foil', text: 'A wing under the board lifts it clear of the water. All it leaves is a thread.', facts: [['Boat speed', '11 to 13 mph'], ['Rope', 'Hold it or drop it'], ['Wave', 'Even the second one back'], ['You ride', 'A board on a wing']] },
  { key: 'trick', name: 'Tricks', tag: 'Water ski', next: 'Next water ski events', text: 'One short, wide ski with no fin. Every spin leaves a knot in the line.', facts: [['Time', 'Two 20-second runs'], ['Runs', 'One hands, one toes'], ['Judges', 'Five'], ['Repeats', 'Never count twice']] },
  { key: 'wakeboard', name: 'Wakeboard', tag: 'Wakeboard', text: 'Cut in hard, leave the water at one wake and land past the other. The gap in the line is the trick.', facts: [['Boat speed', '18 to 24 mph'], ['Rope', '75 to 85 ft'], ['Wake', '1 to 3 ft or more'], ['You ride', 'Board and bindings']] },
  { key: 'slalom', name: 'Slalom', tag: 'Water ski', next: 'Next water ski events', text: 'Six buoys, one ski, and a rope that gets shorter every pass. Skiers can top 70 mph between turns.', facts: [['Boat speed', 'Up to 36 mph'], ['Rope', '43 ft, then shorter'], ['Buoys', '38 ft from center'], ['Force', 'About 4 g per turn']] },
  { key: 'jump', name: 'Jump', tag: 'Water ski', next: 'Next water ski events', text: 'Swing wide, cut hard at the ramp and fly. The best land more than 200 feet away.', facts: [['Boat speed', 'Up to 35 mph'], ['Ramp', '5 to 6 ft high'], ['Attempts', 'Three'], ['Winner', 'Longest jump']] },
  { key: 'show', name: 'Show ski', tag: 'Show ski', text: 'People standing on shoulders, at speed. In 2018, 80 skiers rode in pyramids at once.', facts: [['Boat speed', '22 to 24 mph'], ['Rope', 'About 90 ft'], ['Up top', 'No skis at all'], ['You ride', 'Two skis, or a friend']] },
  { key: 'barefoot', name: 'Barefoot', tag: 'Barefoot', text: 'No board, no skis, just your own two feet and a lot of speed.', facts: [['Boat speed', '35 to 45 mph'], ['Rope', '75 ft'], ['Your speed', 'Pounds / 10, plus 18'], ['You ride', 'Your own feet']] },
  { key: 'dock', name: 'Boat shows', tag: 'General boating', text: 'Flat water. Boat shows, dealer days and demo rides, from every maker.', facts: [['Where', 'Halls, docks and lakes'], ['Who', 'Every maker'], ['Good for', 'Trying before buying'], ['Clashes', 'Flagged below']] }
];
