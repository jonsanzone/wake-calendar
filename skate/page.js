/* Settings for the Skate page only. */
window.LINEUP_PAGE = {
  ind: 'skate',
  // Choices in this page's sport filter
  sports: ["Bowl", "Street", "Park", "Vert", "Freestyle", "Downhill"]
};
/* The same choices for the Add event form and profiles */
{ const b = (window.LINEUP_INDUSTRIES || []).find(i => i.key === 'skate'); if (b) b.sports = window.LINEUP_PAGE.sports.slice(); }
