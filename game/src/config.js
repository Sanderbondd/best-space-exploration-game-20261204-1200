// Every tuning number, colour and place in one place. The world is a 3600x2400 star
// system; the camera follows the ship and shows a 1280x720 window of it, so no rule
// below depends on the screen size.

export const WORLD = { width: 3600, height: 2400 };
export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  turn: 3.4,
  thrust: 300,
  maxSpeed: 430,
  brake: 1.6,
  drag: 0.02,
  thrustFuel: 3.0,
  scanFuel: 2,
  scanRange: 760,
  scanCooldown: 5,
  surveyRange: 150,
  surveyTime: 2.5,
  dockRange: 150,
  startFuel: 80,
  startHull: 100,
};

/** The star at the system's heart: its pull and its heat. */
export const STAR = { x: 1800, y: 1200, radius: 92, gravity: 26000, heatRange: 260, heatDamage: 5 };

export const STATION = { x: 1800, y: 1960, radius: 46, refuelRate: 30 };

/** Planets: name, position, radius, colour, ring or none, and one line of fiction. */
export const PLANETS = [
  { name: 'Cinder', x: 880, y: 640, radius: 74, color: '#c65a3a', dark: '#7e2f1d', ring: null, note: 'a rust-red rock, old lava seas frozen mid-flow' },
  { name: 'Halcyon', x: 2840, y: 560, radius: 110, color: '#d9a75e', dark: '#8a6a33', ring: '#e8cf9a', note: 'a ringed giant, its storms older than the Reach' },
  { name: 'Vesper', x: 2920, y: 1820, radius: 66, color: '#7fc4e8', dark: '#3a6f92', ring: null, note: 'an ice world, its seas locked under white plains' },
  { name: 'Tessell', x: 640, y: 1840, radius: 58, color: '#d8c27a', dark: '#96792f', ring: null, note: 'a desert of glass dunes that sing at dusk' },
];

/**
 * Survey sites: name, kind, position, what surveying it pays, and the log line the
 * discovery writes. The comet drifts, so its position is a starting point only.
 */
export const SITES = [
  { id: 'freighter', name: 'Derelict freighter Albatross', kind: 'wreck', x: 1080, y: 820, salvage: 14, data: 3, log: 'Derelict freighter Albatross: crew long gone, holds intact' },
  { id: 'shatter', name: 'The Shatter asteroid field', kind: 'field', x: 1500, y: 420, salvage: 9, data: 5, log: 'The Shatter: a broken moon, rich in ore and old beacons' },
  { id: 'depot', name: 'Depot 9 fuel cache', kind: 'cache', x: 2620, y: 780, salvage: 4, data: 2, fuel: 50, log: 'Depot 9: a fuel cache, tanks still three-quarters full' },
  { id: 'archive', name: 'Archive Spire', kind: 'vault', x: 2720, y: 1620, salvage: 6, data: 12, log: 'Archive Spire: a data vault, star charts of the far dark' },
  { id: 'monolith', name: 'The Choir Stone', kind: 'relic', x: 3260, y: 2120, salvage: 2, data: 18, log: 'The Choir Stone: a monolith humming one low note' },
  { id: 'comet', name: 'Comet Long Song', kind: 'comet', x: 900, y: 1620, salvage: 8, data: 8, log: 'Comet Long Song: ice and organics, a traveller from beyond' },
];

export const ASTEROIDS = { count: 26, fieldX: 1500, fieldY: 420, fieldR: 260, minR: 10, maxR: 26, speed: 14, damage: 12 };

export const SCORE = { salvage: 10, data: 25, survey: 100, win: 500 };

/** Seconds of survey per site before it counts, and the scan's visible pulse. */
export const SURVEY = { seconds: 2.5 };
export const SCAN = { pulseSeconds: 0.9 };

export const PALETTE = {
  backdrop: '#05070f',
  deep: '#0a0f22',
  nebula1: '#1b2350',
  nebula2: '#3a1f4d',
  star: '#ffb347',
  starCore: '#fff3c4',
  text: '#e8ecf5',
  muted: '#9aa5bd',
  dim: '#5d6a85',
  fuel: '#4fc3f7',
  hull: '#7ee081',
  warn: '#f2c94c',
  danger: '#e5534b',
  panel: 'rgba(10, 15, 34, 0.94)',
  panelEdge: '#2a3550',
  salvage: '#f2c94c',
  data: '#7fd4ff',
  scan: '#8ef6ff',
  ship: '#e8ecf5',
  shipAccent: '#ff8a5c',
  station: '#8ef6ff',
  trail: 'rgba(255, 138, 92, 0.55)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'farlight.best';
