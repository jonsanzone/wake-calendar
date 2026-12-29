/* Settings for the Surf page only. */
window.LINEUP_PAGE = {
  ind: 'surf',
  // Choices in this page's sport filter
  sports: ["Shortboard", "Bodyboard", "Big wave", "Longboard", "Stand up paddle", "Para surf", "Foil", "Juniors", "Trade"]
};
/* The same choices for the Add event form and profiles */
{ const b = (window.LINEUP_INDUSTRIES || []).find(i => i.key === 'surf'); if (b) b.sports = window.LINEUP_PAGE.sports.slice(); }
