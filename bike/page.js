/* Settings for the Bike page only. */
window.LINEUP_PAGE = {
  ind: 'bike',
  // Choices in this page's sport filter
  sports: ["Street", "Park", "Vert", "Slopestyle and dirt", "Mountain", "Downhill", "BMX racing"]
};
/* The same choices for the Add event form and profiles */
{ const b = (window.LINEUP_INDUSTRIES || []).find(i => i.key === 'bike'); if (b) b.sports = window.LINEUP_PAGE.sports.slice(); }

/* The six stops on the line: the name on the wall, one sentence, and the numbers under it.
   "tag" is the sport filter each one opens. */
window.BIKE_STOPS = [
  { key: 'street', name: 'Street', tag: 'Street', text: 'Stairs, rails and ledges that were never built for bikes. Twenty inch wheels, pegs for grinding, and usually no brakes.', wheel: '20 in', travel: 'None' },
  { key: 'park', name: 'Park', tag: 'Park', text: 'Box jumps, spines and quarter pipes, linked into one run. The bikes are light, and pegs often come off.', wheel: '20 in', travel: 'None' },
  { key: 'vert', name: 'Vert', tag: 'Vert', text: 'A halfpipe 11 to 14 feet tall whose walls finish straight up. All the height comes from the wall.', wheel: '20 in', travel: 'None' },
  { key: 'slopestyle', name: 'Slopestyle', tag: 'Slopestyle and dirt', text: 'Dirt lips and wooden features with a trick on every one. Small, stiff frames with a short fork to save the landing.', wheel: '26 in', travel: '100 mm' },
  { key: 'mountain', name: 'Mountain', tag: 'Mountain', text: 'Cross-country, trail and enduro. Climb it first, then ride back down over the same roots and rock.', wheel: '29 in', travel: '150 mm' },
  { key: 'downhill', name: 'Downhill', tag: 'Downhill', text: 'One rider, one clock, straight down. Two hundred millimeters of travel and the slackest fork in the sport.', wheel: '29 in', travel: '200 mm' }
];
