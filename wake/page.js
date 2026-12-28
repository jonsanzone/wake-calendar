/* Settings for the Wake page only. */
window.LINEUP_PAGE = {
  ind: 'wake',
  // Choices in this page's sport filter
  sports: ["Wakeboard", "Wake surf", "Foil", "Water ski", "Show ski", "Barefoot", "Water ski racing", "General boating"]
};
/* The same choices for the Add event form and profiles */
{ const b = (window.LINEUP_INDUSTRIES || []).find(i => i.key === 'wake'); if (b) b.sports = window.LINEUP_PAGE.sports.slice(); }

/* The stops, in the order you scroll: name and one or two sentences.
   "tag" is the sport filter each one opens. What each rider does on the water is set in sports.js. */
window.WAKE_STOPS = [
  { key: 'surf', name: 'Wake surf', tag: 'Wake surf', text: 'No rope. The rider pumps for speed, climbs to the lip, snaps back down and spins, all on one wave that never breaks for shore.' },
  { key: 'foil', name: 'Foil', tag: 'Foil', text: 'Press down, rise up, glide. Riders pump the wing underneath to stay up, then carve out to the next wave back.' },
  { key: 'trick', name: 'Tricks', tag: 'Water ski', next: 'Next water ski events', text: 'Twenty seconds, two passes. In one the rope is in the hands. In the other it is strapped to a foot.' },
  { key: 'wakeboard', name: 'Wakeboard', tag: 'Wakeboard', text: 'Load the edge, leave the water at one wake, land past the other. A raley, a tantrum, a grab.' },
  { key: 'slalom', name: 'Slalom', tag: 'Water ski', next: 'Next water ski events', text: 'Two hands on the pull, one hand around the buoy, six times over. Then the rope gets shorter.' },
  { key: 'jump', name: 'Jump', tag: 'Water ski', next: 'Next water ski events', text: 'Swing wide, cut across both wakes, hit the ramp and lean out over the skis. The best fly more than 200 feet.' },
  { key: 'show', name: 'Show ski', tag: 'Show ski', text: 'Four on skis, three on their shoulders, then two, then one. Skiers have been stacking pyramids since 1928.' },
  { key: 'barefoot', name: 'Barefoot', tag: 'Barefoot', text: 'Two feet, then one, then a tumble turn: down on the back, one full spin and up again.' },
  { key: 'dock', name: 'Boat shows', tag: 'General boating', text: 'Flat water. Boat shows, dealer days and demo rides, from every maker.' }
];
