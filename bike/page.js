/* Settings for the Bike page only. */
window.LINEUP_PAGE = {
  ind: 'bike',
  // Choices in this page's sport filter
  sports: ["Street", "Park", "Vert", "Slopestyle and dirt", "Mountain", "Downhill", "BMX racing"]
};
/* The same choices for the Add event form and profiles */
{ const b = (window.LINEUP_INDUSTRIES || []).find(i => i.key === 'bike'); if (b) b.sports = window.LINEUP_PAGE.sports.slice(); }
