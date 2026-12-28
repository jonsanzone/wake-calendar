/* Settings for the Skate page only. */
window.LINEUP_PAGE = {
  ind: 'skate',
  // Choices in this page's sport filter
  sports: ["Bowl", "Street", "Park", "Vert", "Freestyle", "Downhill"]
};
/* The same choices for the Add event form and profiles */
{ const b = (window.LINEUP_INDUSTRIES || []).find(i => i.key === 'skate'); if (b) b.sports = window.LINEUP_PAGE.sports.slice(); }
/* Where each name is pressed into the concrete: spot [x, z], angle, width in meters, height of the ground there */
window.SKATE_TEXT = [
  {at: [-1.5, 3.62], a: 0, w: 2.4, y: 0}, {at: [3.6, 1.5], a: 0, w: 3.7, y: -1.35}, {at: [2.0, 1.1], a: 0, w: 3.8, y: -1.75}, {at: [0, 1.6], a: 0, w: 2.9, y: -3.5}, {at: [0, 1.0], a: 0, w: 2.9, y: 0}, {at: [.2, 1.55], a: 0, w: 4.6, y: 0.14}
];
