// The game's rules and state, with no drawing and no browser in it: the ship and its
// drift, the star's pull and heat, the planets, the six survey sites, the asteroid
// field, fuel and hull, scanning, surveying, the discovery log and the win and loss.
// step() advances one fixed step and returns what happened as bit flags, so the caller
// can react without the world knowing about screens or sound.

import { ASTEROIDS, PALETTE, PLANETS, SCORE, SHIP, SITES, STAR, STATION, SURVEY, WORLD } from './config.js';

export const EVENT_SURVEY = 1;
export const EVENT_SCAN = 2;
export const EVENT_HIT = 4;
export const EVENT_WIN = 8;
export const EVENT_LOSE = 16;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Shortest signed turn from `from` to `to`, in (-PI, PI]. */
function angleTo(from, to) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

function formatTime(seconds) {
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `T+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function createWorld(random) {
  // The backdrop: seeded stars and nebula blobs, fixed for the seed.
  const stars = [];
  for (let i = 0; i < 260; i += 1) {
    stars.push({
      x: random() * WORLD.width,
      y: random() * WORLD.height,
      r: 0.6 + random() * 1.6,
      tw: random() * Math.PI * 2,
      warm: random() < 0.25,
    });
  }
  const nebulae = [];
  for (let i = 0; i < 9; i += 1) {
    nebulae.push({
      x: random() * WORLD.width,
      y: random() * WORLD.height,
      r: 260 + random() * 420,
      color: random() < 0.5 ? PALETTE.nebula1 : PALETTE.nebula2,
    });
  }

  const planets = PLANETS.map((p) => ({
    ...p,
    x: p.x + (random() - 0.5) * 60,
    y: p.y + (random() - 0.5) * 60,
  }));
  const sites = SITES.map((s) => ({
    ...s,
    x: s.x + (random() - 0.5) * 40,
    y: s.y + (random() - 0.5) * 40,
    revealed: false,
    progress: 0,
    surveyed: false,
  }));
  const comet = sites.find((s) => s.id === 'comet');
  const cometOrbit = { cx: comet.x, cy: comet.y, rx: 300, ry: 170, rate: 0.021, phase: random() * Math.PI * 2 };

  const rocks = [];
  for (let i = 0; i < ASTEROIDS.count; i += 1) {
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(random()) * ASTEROIDS.fieldR;
    rocks.push({
      x: ASTEROIDS.fieldX + Math.cos(a) * r,
      y: ASTEROIDS.fieldY + Math.sin(a) * r,
      vx: (random() - 0.5) * 2 * ASTEROIDS.speed,
      vy: (random() - 0.5) * 2 * ASTEROIDS.speed,
      radius: ASTEROIDS.minR + random() * (ASTEROIDS.maxR - ASTEROIDS.minR),
      spin: (random() - 0.5) * 0.8,
      rot: random() * Math.PI * 2,
    });
  }

  const ship = { x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: SHIP.startFuel, hull: SHIP.startHull };
  const state = {
    ship, stars, nebulae, planets, sites, rocks, cometOrbit,
    salvage: 0, data: 0, score: 0, elapsed: 0,
    surveyed: 0, scanCooldown: 0, scanPulse: 0, scanRangeShown: 0,
    waypoint: null, banner: null, bannerUntil: 0,
    log: [], over: false, won: false, loseReason: '',
    heatWarning: false, refuelling: false, surveying: null,
  };

  function log(text) {
    state.log.push({ t: state.elapsed, text });
    if (state.log.length > 40) state.log.shift();
  }

  function announce(text, seconds) {
    state.banner = text;
    state.bannerUntil = state.elapsed + seconds;
  }

  function reset() {
    ship.x = STATION.x;
    ship.y = STATION.y + 190;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.fuel = SHIP.startFuel;
    ship.hull = SHIP.startHull;
    state.salvage = 0;
    state.data = 0;
    state.score = 0;
    state.elapsed = 0;
    state.surveyed = 0;
    state.scanCooldown = 0;
    state.scanPulse = 0;
    state.waypoint = null;
    state.banner = null;
    state.log = [];
    state.over = false;
    state.won = false;
    state.loseReason = '';
    state.heatWarning = false;
    state.refuelling = false;
    state.surveying = null;
    for (const site of sites) {
      site.revealed = false;
      site.progress = 0;
      site.surveyed = false;
    }
    log('Departed Meridian Gate. Six sites to survey in the Emberline Reach.');
  }

  function liveScore() {
    return state.salvage * SCORE.salvage + state.data * SCORE.data + state.surveyed * SCORE.survey;
  }

  function nextObjective() {
    if (state.surveyed >= sites.length) return 'Survey complete — return to Meridian Gate';
    const next = sites.find((s) => !s.surveyed);
    return next.revealed ? `Survey: ${next.name}` : 'Scan (E) to find the next survey site';
  }

  /**
   * One fixed step. `control` is { thrust, brake, turn, scan, waypoint } where
   * waypoint is a world point or null. With `harmless` set (the title screen's
   * backdrop) the ship cruises in a slow circle, nothing is surveyed and nothing
   * can hurt it, but the system itself — asteroids, the comet — keeps moving.
   */
  function step(dt, control, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.scanCooldown > 0) state.scanCooldown = Math.max(0, state.scanCooldown - dt);
    if (state.scanPulse > 0) state.scanPulse = Math.max(0, state.scanPulse - dt);
    if (state.banner !== null && state.elapsed > state.bannerUntil) state.banner = null;

    // The comet travels its ellipse; everything else in the system is fixed.
    const ca = cometOrbit.phase + cometOrbit.rate * state.elapsed;
    comet.x = cometOrbit.cx + Math.cos(ca) * cometOrbit.rx;
    comet.y = cometOrbit.cy + Math.sin(ca) * cometOrbit.ry;

    for (const rock of rocks) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.rot += rock.spin * dt;
      const d = dist(rock.x, rock.y, ASTEROIDS.fieldX, ASTEROIDS.fieldY);
      if (d > ASTEROIDS.fieldR) {
        const nx = (rock.x - ASTEROIDS.fieldX) / d;
        const ny = (rock.y - ASTEROIDS.fieldY) / d;
        const dot = rock.vx * nx + rock.vy * ny;
        rock.vx -= 2 * dot * nx;
        rock.vy -= 2 * dot * ny;
        rock.x = ASTEROIDS.fieldX + nx * ASTEROIDS.fieldR;
        rock.y = ASTEROIDS.fieldY + ny * ASTEROIDS.fieldR;
      }
    }

    // Steering: manual keys win; otherwise a clicked waypoint is steered toward.
    let thrust = control.thrust;
    let turn = control.turn;
    if (!harmless && control.waypoint) state.waypoint = control.waypoint;
    if (state.waypoint !== null) {
      if (control.turn !== 0 || control.thrust || control.brake) {
        state.waypoint = null;
      } else if (!harmless) {
        const wp = state.waypoint;
        const d = dist(ship.x, ship.y, wp.x, wp.y);
        const speed = Math.hypot(ship.vx, ship.vy);
        if (d < 60) {
          state.waypoint = null;
        } else {
          const want = Math.atan2(wp.y - ship.y, wp.x - ship.x);
          const diff = angleTo(ship.angle, want);
          turn = Math.abs(diff) < 0.08 ? 0 : diff > 0 ? 1 : -1;
          thrust = Math.abs(diff) < 0.7 && !(d < 160 && speed > 130);
        }
      }
    }
    if (harmless) {
      // A slow ceremonial circuit around the home station for the title screen.
      const cx = STATION.x;
      const cy = STATION.y - 260;
      const want = Math.atan2(cy - ship.y, cx - ship.x);
      const diff = angleTo(ship.angle, want);
      turn = Math.abs(diff) < 0.08 ? 0 : diff > 0 ? 1 : -1;
      thrust = Math.abs(diff) < 0.9;
    }

    if (turn !== 0) ship.angle += turn * SHIP.turn * dt;
    if (control.brake && !harmless) {
      const damp = Math.max(0, 1 - SHIP.brake * dt);
      ship.vx *= damp;
      ship.vy *= damp;
    }
    if (thrust && ship.fuel > 0) {
      ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
      ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
      if (!harmless) ship.fuel = Math.max(0, ship.fuel - SHIP.thrustFuel * dt);
    }
    // The star pulls; the ship's own drag is slight, so it drifts.
    const sd = dist(ship.x, ship.y, STAR.x, STAR.y);
    if (sd > STAR.radius + 20) {
      const pull = Math.min(90, STAR.gravity / (sd * sd));
      ship.vx += ((STAR.x - ship.x) / sd) * pull * dt;
      ship.vy += ((STAR.y - ship.y) / sd) * pull * dt;
    }
    const drag = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.x = Math.min(WORLD.width - 20, Math.max(20, ship.x));
    ship.y = Math.min(WORLD.height - 20, Math.max(20, ship.y));

    // Heat near the star.
    state.heatWarning = sd < STAR.heatRange;
    if (state.heatWarning && !harmless) {
      ship.hull = Math.max(0, ship.hull - STAR.heatDamage * dt);
    }

    // Asteroid strikes: a knock, hull damage, and the rock is shoved away.
    if (!harmless) {
      for (const rock of rocks) {
        const d = dist(ship.x, ship.y, rock.x, rock.y);
        if (d < ship.radius + rock.radius) {
          const nx = (ship.x - rock.x) / (d || 1);
          const ny = (ship.y - rock.y) / (d || 1);
          ship.vx += nx * 170;
          ship.vy += ny * 170;
          ship.x += nx * 4;
          ship.y += ny * 4;
          ship.hull = Math.max(0, ship.hull - ASTEROIDS.damage);
          rock.vx -= nx * 30;
          rock.vy -= ny * 30;
          events |= EVENT_HIT;
          log(`Hull strike in The Shatter — hull ${Math.round(ship.hull)}%.`);
          break;
        }
      }
    }

    // Refuel at the home station.
    const stationD = dist(ship.x, ship.y, STATION.x, STATION.y);
    state.refuelling = !harmless && stationD < STATION.radius + 110 && ship.fuel < SHIP.startFuel;
    if (state.refuelling) ship.fuel = Math.min(SHIP.startFuel, ship.fuel + STATION.refuelRate * dt);

    // Scan: a pulse that names every site it reaches.
    if (control.scan && !harmless && state.scanCooldown === 0 && ship.fuel >= SHIP.scanFuel) {
      ship.fuel -= SHIP.scanFuel;
      state.scanCooldown = SHIP.scanCooldown;
      state.scanPulse = 0.9;
      state.scanRangeShown = SHIP.scanRange;
      let found = 0;
      for (const site of sites) {
        if (!site.revealed && dist(ship.x, ship.y, site.x, site.y) <= SHIP.scanRange) {
          site.revealed = true;
          found += 1;
        }
      }
      events |= EVENT_SCAN;
      log(found === 0 ? 'Scan complete — nothing new in range.' : `Scan complete — ${found === 1 ? 'one site' : `${found} sites`} charted.`);
    }

    // Surveying: hold close to a site and its story comes out.
    state.surveying = null;
    if (!harmless && !state.over) {
      for (const site of sites) {
        if (site.surveyed) continue;
        const d = dist(ship.x, ship.y, site.x, site.y);
        if (d <= SHIP.surveyRange) {
          site.revealed = true;
          site.progress += dt / SURVEY.seconds;
          state.surveying = site;
          if (site.progress >= 1) {
            site.surveyed = true;
            site.progress = 1;
            state.surveyed += 1;
            state.salvage += site.salvage;
            state.data += site.data;
            if (site.fuel) ship.fuel = Math.min(SHIP.startFuel, ship.fuel + site.fuel);
            events |= EVENT_SURVEY;
            log(`${site.log} (+${site.salvage} salvage, +${site.data} data${site.fuel ? `, +${site.fuel} fuel` : ''}).`);
            announce(`DISCOVERY — ${site.name}`, 4);
          }
          break;
        }
      }
    }

    state.score = liveScore();

    // Winning: every site surveyed, then dock at Meridian Gate, slow and close.
    if (!harmless && !state.over && state.surveyed >= sites.length && stationD <= SHIP.dockRange && speed < 90) {
      state.over = true;
      state.won = true;
      state.score = liveScore() + SCORE.win + Math.max(0, Math.round(900 - state.elapsed));
      events |= EVENT_WIN;
      log(`Survey filed at Meridian Gate. The Emberline Reach is charted — score ${state.score}.`);
    }
    // Losing: hull gone, or out of fuel and barely moving, far from help.
    if (!harmless && !state.over && ship.hull <= 0) {
      state.over = true;
      state.won = false;
      state.loseReason = 'hull';
      events |= EVENT_LOSE;
      log('Hull failure. The Kestrel breaks apart in the dark.');
    }
    if (!harmless && !state.over && ship.fuel <= 0 && speed < 10 && stationD > STATION.radius + 110) {
      state.over = true;
      state.won = false;
      state.loseReason = 'adrift';
      events |= EVENT_LOSE;
      log('Fuel exhausted, drifting. The rescue beacon is the only voice left.');
    }
    return events;
  }

  reset();
  return { state, reset, step, nextObjective, formatTime };
}
