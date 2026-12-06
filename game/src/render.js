// Drawing only: the world's state and the current screen in, pixels out. A 1280x720
// window onto the 3600x2400 system follows the ship; the HUD, the log, the minimap
// and the panels are drawn in window space on top. Canvas shapes and text only —
// every planet, the ship and the station are drawn, nothing is loaded.

import { ASTEROIDS, FONT, PALETTE, SHIP, STAR, STATION, VIEW, WORLD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 32, bottom: 76 };
const MAP = { w: 224, h: 150, x: VIEW.width - 224 - 18, y: 18 };
const LOG_LINES = 5;

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const camera = { x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, baseline) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = baseline || 'alphabetic';
    context.fillText(value, x, y);
  }

  function bar(x, y, w, h, fraction, color, label, valueText) {
    context.fillStyle = 'rgba(0,0,0,0.55)';
    context.fillRect(x - 1, y - 1, w + 2, h + 2);
    context.fillStyle = '#1a2238';
    context.fillRect(x, y, w, h);
    context.fillStyle = color;
    context.fillRect(x, y, Math.max(0, Math.min(1, fraction)) * w, h);
    text(label, x, y - 8, 15, PALETTE.muted, 'left', 'alphabetic');
    text(valueText, x + w, y - 8, 15, PALETTE.text, 'right', 'alphabetic');
  }

  function drawBackdrop(state) {
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    for (const n of state.nebulae) {
      const g = context.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, n.color);
      g.addColorStop(1, 'rgba(5, 7, 15, 0)');
      context.globalAlpha = 0.35;
      context.fillStyle = g;
      context.beginPath();
      context.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    const t = state.elapsed;
    for (const s of state.stars) {
      const a = 0.45 + 0.4 * Math.sin(t * 1.4 + s.tw);
      context.globalAlpha = a;
      context.fillStyle = s.warm ? '#ffd9a0' : '#dfe8ff';
      context.beginPath();
      context.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawStar() {
    const g = context.createRadialGradient(STAR.x, STAR.y, 10, STAR.x, STAR.y, 320);
    g.addColorStop(0, 'rgba(255, 200, 90, 0.5)');
    g.addColorStop(0.35, 'rgba(255, 160, 60, 0.16)');
    g.addColorStop(1, 'rgba(255, 160, 60, 0)');
    context.fillStyle = g;
    context.beginPath();
    context.arc(STAR.x, STAR.y, 320, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.star;
    context.beginPath();
    context.arc(STAR.x, STAR.y, STAR.radius, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.starCore;
    context.beginPath();
    context.arc(STAR.x, STAR.y, STAR.radius * 0.62, 0, Math.PI * 2);
    context.fill();
    text('EMBER', STAR.x, STAR.y + STAR.radius + 24, 16, PALETTE.muted, 'center');
  }

  function drawPlanet(p) {
    if (p.ring) {
      context.strokeStyle = p.ring;
      context.globalAlpha = 0.75;
      context.lineWidth = 7;
      context.beginPath();
      context.ellipse(p.x, p.y, p.radius * 1.7, p.radius * 0.42, -0.32, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
    }
    const g = context.createRadialGradient(p.x - p.radius * 0.35, p.y - p.radius * 0.35, p.radius * 0.1, p.x, p.y, p.radius);
    g.addColorStop(0, p.color);
    g.addColorStop(1, p.dark);
    context.fillStyle = g;
    context.beginPath();
    context.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    context.fill();
    // Craters and bands, placed by a fixed golden-angle spiral so they never move.
    context.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 7; i += 1) {
      const a = i * 2.399;
      const r = p.radius * 0.62 * Math.sqrt((i + 1) / 7);
      context.beginPath();
      context.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, p.radius * 0.09, 0, Math.PI * 2);
      context.fill();
    }
    text(p.name.toUpperCase(), p.x, p.y + p.radius + 24, 17, PALETTE.text, 'center');
    text(p.note, p.x, p.y + p.radius + 44, 13, PALETTE.muted, 'center');
  }

  function drawStation() {
    context.strokeStyle = PALETTE.station;
    context.lineWidth = 2.5;
    context.beginPath();
    context.arc(STATION.x, STATION.y, STATION.radius, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.arc(STATION.x, STATION.y, STATION.radius * 0.55, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.station;
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2 + 0.4;
      context.fillRect(STATION.x + Math.cos(a) * STATION.radius - 3, STATION.y + Math.sin(a) * STATION.radius - 3, 6, 6);
    }
    text('MERIDIAN GATE', STATION.x, STATION.y + STATION.radius + 24, 16, PALETTE.text, 'center');
    text('home station — refuel here', STATION.x, STATION.y + STATION.radius + 44, 13, PALETTE.muted, 'center');
  }

  function drawSite(site, state) {
    const x = site.x;
    const y = site.y;
    if (!site.revealed) {
      context.fillStyle = 'rgba(232, 236, 245, 0.5)';
      context.beginPath();
      context.arc(x, y, 4, 0, Math.PI * 2);
      context.fill();
      text('?', x, y - 14, 16, PALETTE.dim, 'center');
      return;
    }
    const color = site.surveyed ? PALETTE.hull : PALETTE.warn;
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, y, 26, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, 5, 0, Math.PI * 2);
    context.fill();
    if (site.kind === 'comet') {
      context.strokeStyle = 'rgba(127, 196, 232, 0.7)';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x - 10, y + 8);
      context.lineTo(x - 70, y + 46);
      context.stroke();
    }
    if (site.kind === 'field') {
      context.strokeStyle = 'rgba(232, 236, 245, 0.45)';
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(x, y, ASTEROIDS.fieldR, 0, Math.PI * 2);
      context.stroke();
    }
    text(site.surveyed ? `✓ ${site.name}` : site.name, x, y - 36, 15, site.surveyed ? PALETTE.hull : PALETTE.text, 'center');
    if (state.surveying === site) {
      const p = site.progress;
      context.strokeStyle = PALETTE.scan;
      context.lineWidth = 4;
      context.beginPath();
      context.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
      context.stroke();
      text(`SURVEYING ${Math.round(p * 100)}%`, x, y + 52, 14, PALETTE.scan, 'center');
    }
  }

  function drawRocks(state) {
    context.fillStyle = '#8a7f74';
    for (const rock of state.rocks) {
      context.save();
      context.translate(rock.x, rock.y);
      context.rotate(rock.rot);
      context.beginPath();
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        const r = rock.radius * (0.82 + 0.18 * Math.sin(i * 2.7 + rock.rot));
        if (i === 0) context.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else context.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      context.closePath();
      context.fill();
      context.restore();
    }
  }

  function drawShip(state, thrusting) {
    const s = state.ship;
    // Engine trail and flame.
    if (thrusting) {
      const bx = s.x - Math.cos(s.angle) * 16;
      const by = s.y - Math.sin(s.angle) * 16;
      context.fillStyle = PALETTE.trail;
      context.beginPath();
      context.moveTo(bx, by);
      context.lineTo(bx - Math.cos(s.angle) * 26 + Math.cos(s.angle + Math.PI / 2) * 5, by - Math.sin(s.angle) * 26 + Math.sin(s.angle + Math.PI / 2) * 5);
      context.lineTo(bx - Math.cos(s.angle) * 26 - Math.cos(s.angle + Math.PI / 2) * 5, by - Math.sin(s.angle) * 26 - Math.sin(s.angle + Math.PI / 2) * 5);
      context.closePath();
      context.fill();
    }
    context.save();
    context.translate(s.x, s.y);
    context.rotate(s.angle);
    context.fillStyle = PALETTE.ship;
    context.beginPath();
    context.moveTo(18, 0);
    context.lineTo(-12, 11);
    context.lineTo(-6, 0);
    context.lineTo(-12, -11);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.shipAccent;
    context.beginPath();
    context.arc(4, 0, 4, 0, Math.PI * 2);
    context.fill();
    context.restore();
    // Scan pulse.
    if (state.scanPulse > 0) {
      const f = 1 - state.scanPulse / 0.9;
      context.strokeStyle = `rgba(142, 246, 255, ${0.85 * (1 - f)})`;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(s.x, s.y, 40 + f * state.scanRangeShown, 0, Math.PI * 2);
      context.stroke();
    }
    // Waypoint marker.
    if (state.waypoint) {
      const w = state.waypoint;
      context.strokeStyle = PALETTE.scan;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(w.x - 9, w.y);
      context.lineTo(w.x + 9, w.y);
      context.moveTo(w.x, w.y - 9);
      context.lineTo(w.x, w.y + 9);
      context.stroke();
      context.strokeStyle = 'rgba(142, 246, 255, 0.35)';
      context.beginPath();
      context.moveTo(s.x, s.y);
      context.lineTo(w.x, w.y);
      context.stroke();
    }
  }

  function drawMinimap(state) {
    const sx = MAP.w / WORLD.width;
    const sy = MAP.h / WORLD.height;
    context.fillStyle = PALETTE.panel;
    context.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(MAP.x, MAP.y, MAP.w, MAP.h);
    const px = (x) => MAP.x + x * sx;
    const py = (y) => MAP.y + y * sy;
    context.fillStyle = PALETTE.star;
    context.beginPath();
    context.arc(px(STAR.x), py(STAR.y), 5, 0, Math.PI * 2);
    context.fill();
    for (const p of state.planets) {
      context.fillStyle = p.color;
      context.beginPath();
      context.arc(px(p.x), py(p.y), Math.max(3, p.radius * sx), 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = PALETTE.station;
    context.fillRect(px(STATION.x) - 3, py(STATION.y) - 3, 6, 6);
    for (const site of state.sites) {
      context.fillStyle = site.surveyed ? PALETTE.hull : site.revealed ? PALETTE.warn : PALETTE.dim;
      context.beginPath();
      context.arc(px(site.x), py(site.y), 3, 0, Math.PI * 2);
      context.fill();
    }
    const s = state.ship;
    context.fillStyle = PALETTE.ship;
    context.save();
    context.translate(px(s.x), py(s.y));
    context.rotate(s.angle);
    context.beginPath();
    context.moveTo(7, 0);
    context.lineTo(-5, 4);
    context.lineTo(-5, -4);
    context.closePath();
    context.fill();
    context.restore();
    text('EMBERLINE REACH', MAP.x + 6, MAP.y + MAP.h + 18, 13, PALETTE.muted, 'left');
  }

  function drawHud(state, objective) {
    const s = state.ship;
    bar(18, 44, 220, 14, s.fuel / SHIP.startFuel, s.fuel < 25 ? PALETTE.danger : PALETTE.fuel, 'FUEL', `${Math.round(s.fuel)}%${state.refuelling ? ' — REFUELLING' : ''}`);
    bar(18, 88, 220, 14, s.hull / SHIP.startHull, s.hull < 30 ? PALETTE.danger : PALETTE.hull, 'HULL', `${Math.round(s.hull)}%`);
    if (state.heatWarning) text('⚠ STAR HEAT — PULL AWAY', 18, 122, 16, PALETTE.danger, 'left');
    text(`SALVAGE  ${state.salvage}`, MAP.x, MAP.y + MAP.h + 40, 17, PALETTE.salvage, 'left');
    text(`DATA  ${state.data}`, MAP.x, MAP.y + MAP.h + 62, 17, PALETTE.data, 'left');
    text(`SURVEY  ${state.surveyed} / ${state.sites.length}`, MAP.x, MAP.y + MAP.h + 84, 17, PALETTE.text, 'left');
    text(`SCORE  ${state.score}`, MAP.x, MAP.y + MAP.h + 106, 17, PALETTE.text, 'left');
    text(objective, VIEW.width / 2, 30, 18, PALETTE.text, 'center');
    text(`T+${String(Math.floor(state.elapsed / 60)).padStart(2, '0')}:${String(Math.floor(state.elapsed % 60)).padStart(2, '0')}`, VIEW.width / 2, 54, 15, PALETTE.muted, 'center');
  }

  function drawLog(state) {
    const entries = state.log.slice(-LOG_LINES);
    const x = 18;
    const lineH = 22;
    // The last entry sits near the bottom; the rest stack upward from it.
    const lastY = VIEW.height - 30;
    const firstY = lastY - (entries.length - 1) * lineH;
    const panelTop = firstY - 30;
    context.fillStyle = 'rgba(5, 7, 15, 0.6)';
    context.fillRect(x - 8, panelTop, 560, lastY - panelTop + 10);
    text('— SHIP LOG —', x, firstY - 10, 13, PALETTE.dim, 'left');
    for (let i = 0; i < entries.length; i += 1) {
      const e = entries[i];
      const stamp = `T+${String(Math.floor(e.t / 60)).padStart(2, '0')}:${String(Math.floor(e.t % 60)).padStart(2, '0')}`;
      text(`${stamp}  ${e.text}`, x, firstY + i * lineH, 15, PALETTE.text, 'left');
    }
  }

  function drawBanner(state) {
    if (!state.banner) return;
    const remain = state.bannerUntil - state.elapsed;
    context.globalAlpha = Math.min(1, remain);
    text(state.banner, VIEW.width / 2, 150, 34, PALETTE.scan, 'center');
    context.globalAlpha = 1;
  }

  function drawControlsHint() {
    // Bottom-right, clear of the ship's log on the left.
    text('W thrust · A/D steer · S brake · E scan · click map to set course · P pause', VIEW.width - 18, VIEW.height - 14, 14, PALETTE.muted, 'right');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (VIEW.width - PANEL.width) / 2;
    const y = (VIEW.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, VIEW.width / 2, y + 78, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], VIEW.width / 2, y + PANEL.top + index * PANEL.line, 20, PALETTE.muted, 'center');
    }
    text(prompt, VIEW.width / 2, y + height - 38, 22, PALETTE.salvage, 'center');
  }

  /** Paint one frame: the system through the camera, then the HUD, log and panels. */
  function draw(state, screen, best, flags, objective) {
    const s = state.ship;
    camera.x = Math.min(WORLD.width - VIEW.width, Math.max(0, s.x - VIEW.width / 2));
    camera.y = Math.min(WORLD.height - VIEW.height, Math.max(0, s.y - VIEW.height / 2));
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    // World space, translated by the camera.
    context.save();
    context.translate(-camera.x, -camera.y);
    drawBackdrop(state);
    drawStar();
    for (const p of state.planets) drawPlanet(p);
    drawStation();
    for (const site of state.sites) drawSite(site, state);
    drawRocks(state);
    drawShip(state, flags.thrust);
    context.restore();
    // Window space: HUD, minimap, log, banner.
    if (screen !== SCREEN_TITLE) {
      drawHud(state, objective);
      drawMinimap(state);
      drawLog(state);
      drawBanner(state);
      drawControlsHint();
    }
    if (screen === SCREEN_TITLE) {
      drawPanel('FARLIGHT', [
        'Survey of the Emberline Reach',
        'Six sites wait out there. Fuel is short, the star is hot,',
        'and the far dark pays best. Chart them all, then bring',
        'the survey home to Meridian Gate.',
        '',
        'W thrust · A/D steer · S brake · E scan · click to set course',
        `Best survey score: ${best}`,
      ], 'Press Space or click to launch');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The Reach will wait for you.'], 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      if (state.won) {
        drawPanel('SURVEY COMPLETE', [
          `The Emberline Reach is charted. Score ${state.score}.`,
          `Salvage ${state.salvage} · Data ${state.data} · Best ${best}`,
          '',
          'The Kestrel comes home with a full hold and a full chart.',
        ], 'Press Space or click to fly again');
      } else {
        const reason = state.loseReason === 'adrift'
          ? 'Out of fuel, adrift in the dark.'
          : 'Hull failure — the Kestrel breaks apart.';
        drawPanel('LOST IN THE REACH', [
          reason,
          `Surveyed ${state.surveyed} of ${state.sites.length} sites · Score ${state.score}`,
          '',
          'Fuel is a decision. The far dark pays best — if you get home.',
        ], 'Press Space or click to try again');
      }
    }
  }

  /**
   * A click in canvas CSS pixels to a point in the world: undo the window fit,
   * then add the camera's offset.
   */
  function toWorld(cssX, cssY) {
    const rect = canvas.getBoundingClientRect();
    const deviceX = cssX * (canvas.width / rect.width);
    const deviceY = cssY * (canvas.height / rect.height);
    return {
      x: (deviceX - view.x) / view.scale + camera.x,
      y: (deviceY - view.y) / view.scale + camera.y,
    };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, camera, toWorld };
}
