// Blueprint Builder — Daily Dream House themes and once-per-day availability.
// Deterministic by UTC day so the same day's theme is stable across sessions.

const THEMES = [
  {
    id: 'candy', title: 'daily_candy',
    palette: { k: 'Candy Cottage', sky: ['#ff9fce','#ffd9ec','#fff5fa'], lawn: '#83d777', base: '#d99569', wall: '#fff1dc', wall2: '#ffd5e5', roof: '#ff5e9c', door: '#8e5cd9', trim: '#fff8dc', glass: '#9feaff', chim: '#cf665d' },
  },
  {
    id: 'snow', title: 'daily_snow',
    palette: { k: 'Snow Cabin', sky: ['#5c9cdd','#cdeeff','#f5fcff'], lawn: '#c6e6f5', base: '#879cad', wall: '#f2f8ff', wall2: '#c9e0ef', roof: '#46a8d8', door: '#d95757', trim: '#fff', glass: '#b8f4ff', chim: '#8697aa' },
  },
  {
    id: 'tree', title: 'daily_tree',
    palette: { k: 'Treehouse', sky: ['#62bd70','#c3ebae','#efffe2'], lawn: '#45a44d', base: '#724729', wall: '#c58b50', wall2: '#a96d3a', roof: '#45a849', door: '#ffcf4d', trim: '#f4d59a', glass: '#b8ecff', chim: '#6e4a30' },
  },
  {
    id: 'light', title: 'daily_light',
    palette: { k: 'Lighthouse', sky: ['#36b8eb','#b9efff','#fff1d1'], lawn: '#75c979', base: '#d5d1c8', wall: '#fff9ed', wall2: '#efded0', roof: '#e75349', door: '#2e6c91', trim: '#e64f49', glass: '#ffe987', chim: '#c65e4b' },
  },
];

export function dailySpec(day) {
  const d = Math.max(0, Math.floor(Number(day) || 0));
  const x = THEMES[d % THEMES.length];
  return { id: x.id, title: x.title, palette: { ...x.palette, sky: x.palette.sky.slice() }, bonus: 100 };
}

export function dailyAvailable(day, completedDay) {
  const d = Math.max(0, Math.floor(Number(day) || 0));
  return d > 0 && Math.floor(Number(completedDay) || 0) !== d;
}

/** Only untouched brand-new saves auto-start. Existing progress is never redirected. */
export function shouldAutoStart(s) {
  return !!s && !s.autoStarted && !(s.level || s.houses || s.stars || s.best || s.coins);
}
