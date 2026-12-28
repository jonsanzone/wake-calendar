/* Settings for the Wake page only. */
window.LINEUP_PAGE = {
  ind: 'wake',
  // Choices in this page's sport filter
  sports: ["Wakeboard", "Wake surf", "Foil", "Water ski", "Show ski", "Barefoot", "Water ski racing", "General boating"]
};
/* The same choices for the Add event form and profiles */
{ const b = (window.LINEUP_INDUSTRIES || []).find(i => i.key === 'wake'); if (b) b.sports = window.LINEUP_PAGE.sports.slice(); }

/* The eight stops on the throttle, slowest first: name, one or two sentences, and four facts.
   "tag" is the sport filter each one opens. The speed the boat really runs at each stop is set in speeds.js. */
window.WAKE_STOPS = [
  { key: 'boats', name: 'Boats', tag: 'General boating', text: 'It all starts at the dock. Boat shows, dealer days and demo rides, on flat water.', facts: [['Boat speed', 'At rest'], ['Rope', 'Coiled'], ['Wake', 'None yet'], ['You ride', 'Shotgun']] },
  { key: 'surf', name: 'Wake surf', tag: 'Wake surf', text: 'The boat leans to one side and drags up a wave that never ends. Get up, then throw the rope back.', facts: [['Boat speed', '9 to 12 mph'], ['Rope', 'Thrown back'], ['Wake', '1 to 3 ft or more'], ['You ride', 'A short surfboard']] },
  { key: 'foil', name: 'Foil', tag: 'Foil', text: 'A wing under the board lifts it clear of the water. Barely faster than surfing, and good riders use the second wave back.', facts: [['Boat speed', '11 to 13 mph'], ['Rope', 'Hold it or drop it'], ['Wake', 'Second wave back'], ['You ride', 'A board on a wing']] },
  { key: 'wakeboard', name: 'Wakeboard', tag: 'Wakeboard', text: 'Cut in hard, hit the wake and land on the other side. The wake is the ramp.', facts: [['Boat speed', '18 to 24 mph'], ['Rope', '75 to 85 ft'], ['Wake', '1 to 3 ft or more'], ['You ride', 'Board and bindings']] },
  { key: 'show', name: 'Show ski', tag: 'Show ski', text: 'One boat, a fan of ropes, and people standing on shoulders. In 2018, 80 skiers rode in pyramids behind a single boat.', facts: [['Boat speed', '22 to 24 mph'], ['Rope', 'About 90 ft'], ['Up top', 'No skis at all'], ['You ride', 'Two skis, or a friend']] },
  { key: 'slalom', name: 'Water ski', tag: 'Water ski', text: 'Six buoys, one ski, and a rope that gets shorter every pass. The pros usually start at 43 feet.', facts: [['Boat speed', 'Up to 36 mph'], ['Rope', '43 ft, then shorter'], ['Wake', '3 to 4 in'], ['Buoys', '38 ft from center']] },
  { key: 'barefoot', name: 'Barefoot', tag: 'Barefoot', text: 'No board, no skis. Take a tenth of your weight in pounds, add 18, and that is roughly the speed that holds you up.', facts: [['Boat speed', '35 to 45 mph'], ['Rope', '75 ft'], ['Wake', 'A 5 in curl'], ['You ride', 'Your own feet']] },
  { key: 'race', name: 'Ski racing', tag: 'Water ski racing', text: 'Flat out, lap after lap. Most racers run between 35 and 70 mph. The very best reach 100.', facts: [['Boat speed', '35 to 100 mph'], ['Time', '20 min to an hour'], ['Boat', '19 to 21 ft'], ['Outboard', 'Commonly 300 hp']] }
];
