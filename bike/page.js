/* Settings for the Bike page only. */
window.LINEUP_PAGE = {
  ind: 'bike',
  // Choices in this page's sport filter
  sports: ["Street", "Park", "Vert", "Slopestyle and dirt", "Mountain", "Downhill", "BMX racing"]
};
/* The same choices for the Add event form and profiles */
{ const b = (window.LINEUP_INDUSTRIES || []).find(i => i.key === 'bike'); if (b) b.sports = window.LINEUP_PAGE.sports.slice(); }

/* The six stops on the line: the name on the wall and the numbers under it. No explanations: the readers are industry professionals.
   "tag" is the sport filter each one opens. */
window.BIKE_STOPS = [
  { key: 'street', name: 'Street', tag: 'Street', wheel: '20 in', travel: 'None' },
  { key: 'park', name: 'Park', tag: 'Park', wheel: '20 in', travel: 'None' },
  { key: 'vert', name: 'Vert', tag: 'Vert', wheel: '20 in', travel: 'None' },
  { key: 'slopestyle', name: 'Slopestyle', tag: 'Slopestyle and dirt', wheel: '26 in', travel: '100 mm' },
  { key: 'mountain', name: 'Mountain', tag: 'Mountain', wheel: '29 in', travel: '150 mm' },
  { key: 'downhill', name: 'Downhill', tag: 'Downhill', wheel: '29 in', travel: '200 mm' }
];
