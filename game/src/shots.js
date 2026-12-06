// The screenshot scenes behind ?shot=start|play|discovery|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (point at the target, burn until close, brake to arrive, scan when a site
// is in range, refuel when the tank runs low), so the frame is what a real game looks
// like and the same seed always gives the same frame.
import { SHIP, STATION, STEP } from './config.js';
import { EVENT_LOSE, EVENT_SURVEY, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const LIMIT_SECONDS = 1200;
const SAMPLE = 1 / 30;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function angleTo(from, to) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * One control decision for the autopilot: pick a target (the nearest unsurveyed
 * site, the station when the tank is low, the station again to dock once the
 * survey is done), steer at it, burn only when roughly lined up, and brake to
 * arrive slow enough to survey — or to dock — instead of sailing past.
 */
function pilot(state) {
  const ship = state.ship;
  const speed = Math.hypot(ship.vx, ship.vy);
  let target;
  let dock = false;
  if (state.surveyed >= state.sites.length) {
    target = STATION;
    dock = true;
  } else if (ship.fuel < 40) {
    target = STATION;
  } else {
    let best = null;
    let bestD = Infinity;
    for (const site of state.sites) {
      if (site.surveyed) continue;
      const d = dist(ship.x, ship.y, site.x, site.y);
      if (d < bestD) {
        bestD = d;
        best = site;
      }
    }
    target = best;
  }
  const d = dist(ship.x, ship.y, target.x, target.y);
  const want = Math.atan2(target.y - ship.y, target.x - ship.x);
  const diff = angleTo(ship.angle, want);
  const turn = Math.abs(diff) < 0.08 ? 0 : diff > 0 ? 1 : -1;
  const wantSpeed = dock ? Math.min(70, Math.max(25, d * 0.45)) : Math.min(360, Math.max(45, d * 0.8));
  const brake = speed > wantSpeed;
  const thrust = !brake && Math.abs(diff) < 0.7;
  let scan = false;
  if (state.scanCooldown === 0) {
    for (const site of state.sites) {
      if (!site.revealed && dist(ship.x, ship.y, site.x, site.y) <= SHIP.scanRange) {
        scan = true;
        break;
      }
    }
  }
  return { thrust, brake, turn, scan, waypoint: null };
}

/** Run the pilot for up to `seconds`, stopping early when `done` says so. */
function runPilot(world, seconds, done) {
  let events = 0;
  for (let t = 0; t < seconds; t += STEP) {
    events = world.step(STEP, pilot(world.state), false);
    if (done !== null && done(world.state, events)) break;
  }
  return events;
}

/**
 * Set `world` to the named scene (start, play, discovery or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'discovery' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, {}, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Fly out toward the first site, then fire a fresh scan at the final position
    // so the frame shows the ship under way with the scan pulse answering.
    runPilot(world, 14, null);
    world.state.scanCooldown = 0;
    world.step(STEP, { thrust: false, brake: false, turn: 0, scan: true, waypoint: null }, false);
    for (let index = 0; index < 0.35 / STEP; index += 1) world.step(STEP, pilot(world.state), false);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'discovery') {
    runPilot(world, 300, (state, events) => (events & EVENT_SURVEY) !== 0);
    // Let the discovery banner sit for a beat so the frame shows it.
    for (let index = 0; index < 0.6 / STEP; index += 1) world.step(STEP, pilot(world.state), false);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // end: the whole survey, refuelling on the way, then the docking run home.
  runPilot(world, LIMIT_SECONDS, (state, events) => (events & (EVENT_WIN | EVENT_LOSE)) !== 0);
  return { screen: SCREEN_OVER, best: world.state.score };
}
