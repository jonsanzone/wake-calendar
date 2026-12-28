/* Settings for the Snow page only. */
window.LINEUP_PAGE = {
  ind: 'snow',
  // Choices in this page's sport filter
  sports: ["Snowboard", "Ski", "Freeride", "Alpine", "Cross", "Moguls", "Aerials", "Slopestyle", "Halfpipe", "Big air"]
};
/* The same choices for the Add event form and profiles */
{ const b = (window.LINEUP_INDUSTRIES || []).find(i => i.key === 'snow'); if (b) b.sports = window.LINEUP_PAGE.sports.slice(); }

/* The stops on the way down: name only. The people using this page work in the industry, so nothing is explained here.
   "tag" is the sport filter each one opens. "at" is the spot on the mountain, in meters, that the name in the list jumps to. */
window.SNOW_STOPS = [
  { key: 'freeride', name: 'Freeride', tag: 'Freeride', at: 76 },
  { key: 'alpine', name: 'Alpine', tag: 'Alpine', at: 205 },
  { key: 'cross', name: 'Cross', tag: 'Cross', at: 352 },
  { key: 'moguls', name: 'Moguls', tag: 'Moguls', at: 470 },
  { key: 'aerials', name: 'Aerials', tag: 'Aerials', at: 592 },
  { key: 'slopestyle', name: 'Slopestyle', tag: 'Slopestyle', at: 709 },
  { key: 'halfpipe', name: 'Halfpipe', tag: 'Halfpipe', at: 905 },
  { key: 'bigair', name: 'Big air', tag: 'Big air', at: 1068 }
];
