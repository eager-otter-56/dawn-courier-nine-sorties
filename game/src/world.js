// The archipelago: analytic heightfield islands, a harbour town with
// lighthouse and eastbound runway, hedged fields, teal water with dawn
// glitter. Software-3D canvas: terrain quads in camera space, objects
// as depth-sorted billboards. No assets, everything drawn from code.

export const RUNWAY = { x0: 1120, x1: 1880, y: -650, halfWid: 46 };
export const TOWN = { x: 1620, y: -240 };
export const LIGHTHOUSE = { x: 2100, y: -300 };
export const DROP_ZONE = { x: 2030, y: -200, r: 130 };
// Île Brume alternate grass strip, NW of Port Aube: the divert option
// on the final-approach decision card. No crosswind, no train.
export const ALT_STRIP = { x0: -1450, x1: -950, y: 900, halfWid: 40 };

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash2 = (x, y) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function mixc(c1, c2, t) {
  return [lerp(c1[0], c2[0], t) | 0, lerp(c1[1], c2[1], t) | 0, lerp(c1[2], c2[2], t) | 0];
}
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

const ISLANDS = [
  { x: -250, y: 150, rx: 3050, ry: 1950, h: 126 },   // main island
  { x: 2650, y: 2250, rx: 1500, ry: 1050, h: 148 },  // north-east isle
  { x: 250, y: -2750, rx: 1900, ry: 950, h: 94 },   // south isle
  { x: -3550, y: -750, rx: 1350, ry: 1100, h: 118 }, // west isle
  { x: 2130, y: -280, rx: 280, ry: 320, h: 46 },      // lighthouse point
  { x: -900, y: 2450, rx: 1200, ry: 800, h: 88 },   // north-west isle
];

export function groundHeight(x, y) {
  let h = -16;
  for (const i of ISLANDS) {
    const dx = (x - i.x) / i.rx, dy = (y - i.y) / i.ry;
    const d2 = dx * dx + dy * dy;
    if (d2 < 4) h = Math.max(h, -16 + (i.h + 16) * Math.exp(-d2 * 1.55));
  }
  // rolling relief so slopes shade and fields are not a billiard table
  if (h > 0) h += 9 * Math.sin(x * 0.0016 + y * 0.0009) + 6 * Math.sin(y * 0.0023 - x * 0.0007);
  // harbour inlet carved in from the east, past the town
  const inletD = Math.abs(y - (-340 + (x - 1900) * 0.1));
  if (x > 1550 && inletD < 440) h = Math.min(h, lerp(-12, h, clamp(inletD / 440, 0, 1)));
  // flatten town + airfield terrace
  const tx = (x - 1450) / 640, ty = (y + 450) / 400;
  const td = tx * tx + ty * ty;
  if (td < 1.6) h = lerp(9, h, clamp((td - 0.55) / 1.05, 0, 1));
  return h;
}
export const isWater = (x, y) => groundHeight(x, y) < 1.5;

// ---- camera + projection -------------------------------------------------
export function makeCamera(st) {
  const h = (st.hdg * Math.PI) / 180;
  const fx = Math.sin(h), fy = Math.cos(h);
  const back = st.view === "cockpit" ? 0 : 58;
  return {
    x: st.x - fx * back, y: st.y - fy * back,
    z: st.alt + (st.view === "cockpit" ? 2 : 26),
    fx, fy, rx: Math.cos(h), ry: -Math.sin(h),
    horizon: 372 + st.pitch * 3.2, focal: 900, hdg: st.hdg,
  };
}
export function project(cam, x, y, z) {
  const dx = x - cam.x, dy = y - cam.y;
  const depth = dx * cam.fx + dy * cam.fy;
  if (depth < 9) return null;
  const lat = dx * cam.rx + dy * cam.ry;
  return {
    x: 640 + (lat / depth) * cam.focal,
    y: cam.horizon - ((z - cam.z) / depth) * cam.focal,
    depth, scale: cam.focal / depth,
  };
}

// ---- sky -----------------------------------------------------------------
export function drawSky(ctx, st, cam) {
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, "#27406e"); g.addColorStop(0.34, "#6d7fae");
  g.addColorStop(0.52, "#e8a56b"); g.addColorStop(0.62, "#f7c98a");
  g.addColorStop(0.72, "#caa27a"); g.addColorStop(1, "#5d6a72");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 800);
  // sun low in the east-south-east; slides across as you turn
  let rel = ((108 - st.hdg + 540) % 360) - 180;
  if (Math.abs(rel) < 85) {
    const sx = 640 + Math.tan((rel * Math.PI) / 180) * cam.focal;
    const sy = cam.horizon - 118;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 330);
    glow.addColorStop(0, "rgba(255,236,190,0.95)");
    glow.addColorStop(0.12, "rgba(255,196,110,0.55)");
    glow.addColorStop(1, "rgba(255,170,90,0)");
    ctx.fillStyle = glow; ctx.fillRect(sx - 340, sy - 340, 680, 680);
    ctx.fillStyle = "#fff3d0";
    ctx.beginPath(); ctx.arc(sx, sy, 26, 0, 7); ctx.fill();
  }
  // distant island silhouettes in the haze
  ctx.fillStyle = "rgba(84,92,128,0.5)";
  for (const [bx, bw, bh] of [[-60, 430, 54], [880, 520, 66], [420, 300, 34]]) {
    ctx.beginPath();
    ctx.moveTo(bx, cam.horizon + 26);
    ctx.quadraticCurveTo(bx + bw * 0.4, cam.horizon + 26 - bh, bx + bw, cam.horizon + 26);
    ctx.closePath(); ctx.fill();
  }
}

// ---- terrain -------------------------------------------------------------
const FIELDS = [
  [92, 142, 62], [122, 164, 70], [198, 170, 88], [146, 184, 92],
  [104, 152, 80], [220, 192, 104], [80, 130, 66], [176, 154, 82],
  [130, 174, 104], [210, 176, 76],
];
function cellColor(wx, wy, h, depth) {
  let c;
  if (h < 1.5) { // teal water, dawn glitter cells
    const spark = hash2(Math.floor(wx / 26), Math.floor(wy / 26));
    c = mixc([24, 96, 110], [38, 138, 146], hash2(Math.floor(wx / 300), Math.floor(wy / 300)));
    if (spark > 0.8) c = mixc(c, [255, 224, 168], Math.min(0.8, (spark - 0.8) * 4.2));
    // dawn reflection lane running east from the harbour mouth
    const lane = Math.exp(-Math.pow((wy + 340) / 260, 2)) * (wx > 1500 ? 1 : 0.35);
    if (lane > 0.25 && spark > 0.55) c = mixc(c, [255, 206, 140], lane * 0.45);
    if (spark < 0.06) c = mixc(c, [16, 70, 92], 0.6);
  } else if (h < 4.5) c = [222, 198, 150]; // sand
  else if (h > 102) c = mixc([112, 126, 92], [168, 166, 132], clamp((h - 102) / 60, 0, 1));
  else {
    // irregular hedged fields: warped cells, dark hedge borders
    const cx = Math.floor((wx + 110 * Math.sin(wy * 0.0016)) / 215);
    const cy = Math.floor((wy + 80 * Math.sin(wx * 0.0013)) / 185);
    c = FIELDS[Math.floor(hash2(cx, cy) * FIELDS.length) % FIELDS.length].slice();
    const fx = ((wx + 110 * Math.sin(wy * 0.0016)) / 215) % 1;
    const fy = ((wy + 80 * Math.sin(wx * 0.0013)) / 185) % 1;
    const edge = Math.min(Math.abs(fx), Math.abs(fy), Math.abs(1 - fx), Math.abs(1 - fy));
    if (edge < 0.045) c = mixc(c, [52, 84, 48], 0.75); // hedge line
    if (hash2(cx * 7 + 1, cy * 7 + 3) > 0.86) c = mixc(c, [226, 196, 120], 0.35); // stubble
    const jit = 0.94 + hash2(Math.floor(wx / 64), Math.floor(wy / 64)) * 0.12;
    c = [c[0] * jit, c[1] * jit, c[2] * jit];
  }
  // slope shading: sun from the east, long dawn shadows to the west
  if (h > 1.5) {
    const slope = (groundHeight(wx + 34, wy) - groundHeight(wx - 34, wy)) / 68;
    const shade = clamp(0.9 + slope * 1.3, 0.62, 1.16);
    c = [c[0] * shade, c[1] * shade, c[2] * shade];
  }
  // distance haze toward peach
  const hz = clamp((depth - 1100) / 3600, 0, 0.56);
  return css(mixc(c, [238, 196, 152], hz));
}

export function drawTerrain(ctx, st, cam) {
  const depths = [];
  for (let d = 48; d < 5200; d *= 1.145) depths.push(d);
  const cols = 56;
  // precompute grid points row by row, far to near
  const rows = depths.map((d) => {
    const pts = [];
    for (let i = 0; i <= cols; i++) {
      const lat = (i / cols - 0.5) * 1.78 * d;
      const wx = cam.x + cam.fx * d + cam.rx * lat;
      const wy = cam.y + cam.fy * d + cam.ry * lat;
      const h = Math.max(groundHeight(wx, wy), 0);
      pts.push({ wx, wy, h, p: project(cam, wx, wy, h) });
    }
    return { d, pts };
  });
  for (let r = rows.length - 2; r >= 0; r--) {
    const far = rows[r + 1], near = rows[r];
    for (let i = 0; i < cols; i++) {
      const a = near.pts[i], b = near.pts[i + 1], c = far.pts[i + 1], e = far.pts[i];
      if (!a.p || !b.p || !c.p || !e.p) continue;
      const mx = (a.wx + c.wx) / 2, my = (a.wy + c.wy) / 2;
      const mh = Math.max(groundHeight(mx, my), 0);
      ctx.fillStyle = cellColor(mx, my, mh, near.d);
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y);
      ctx.lineTo(c.p.x, c.p.y); ctx.lineTo(e.p.x, e.p.y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  // mist bands lying in the valleys
  for (const [my, alpha] of [[cam.horizon + 66, 0.16], [cam.horizon + 128, 0.1]]) {
    const mg = ctx.createLinearGradient(0, my - 26, 0, my + 26);
    mg.addColorStop(0, "rgba(255,226,196,0)");
    mg.addColorStop(0.5, `rgba(255,226,196,${alpha})`);
    mg.addColorStop(1, "rgba(255,226,196,0)");
    ctx.fillStyle = mg; ctx.fillRect(0, my - 26, 1280, 52);
  }
}

// ---- placed objects --------------------------------------------------------
const rng = mulberry(1918);
const HOUSES = [];
for (let i = 0; i < 240; i++) {
  const x = TOWN.x + (rng() - 0.5) * 760, y = TOWN.y + (rng() - 0.5) * 430;
  if (groundHeight(x, y) > 3) HOUSES.push({ x, y, w: 17 + rng() * 15, h: 11 + rng() * 9, tone: rng() });
}
const TREES = [];
for (let i = 0; i < 1600 && TREES.length < 560; i++) {
  const x = -3200 + rng() * 6400, y = -2200 + rng() * 4400;
  const h = groundHeight(x, y);
  const nearStrip = Math.abs(y - RUNWAY.y) < 175 && x > 300 && x < 2100;
  const nearTown = Math.abs(x - TOWN.x) < 480 && Math.abs(y - TOWN.y) < 320;
  if (h > 9 && h < 105 && !nearStrip && !nearTown) TREES.push({ x, y, s: 0.8 + rng() * 0.9, tone: rng() });
}
const BOATS = [];
for (let i = 0; i < 70; i++) {
  const x = 1980 + rng() * 1400, y = -720 + rng() * 700;
  if (isWater(x, y)) BOATS.push({ x, y, s: 0.8 + rng(), sail: rng() > 0.35 });
}
const CLOUDS = [];
for (let i = 0; i < 22; i++) {
  CLOUDS.push({ x: -3800 + rng() * 7600, y: -2800 + rng() * 5600, z: 540 + rng() * 260, s: 90 + rng() * 190, tone: rng() });
}

function drawRunway(ctx, cam, lampLit) {
  const corners = [
    [RUNWAY.x0, RUNWAY.y - RUNWAY.halfWid], [RUNWAY.x1, RUNWAY.y - RUNWAY.halfWid],
    [RUNWAY.x1, RUNWAY.y + RUNWAY.halfWid], [RUNWAY.x0, RUNWAY.y + RUNWAY.halfWid],
  ].map(([x, y]) => project(cam, x, y, 9.5));
  if (corners.some((p) => !p)) return;
  ctx.fillStyle = "#33322e";
  ctx.beginPath();
  corners.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(245,240,220,0.85)"; ctx.lineWidth = 2; ctx.stroke();
  // centreline dashes + threshold bars
  ctx.strokeStyle = "#f5eeda";
  for (let x = RUNWAY.x0 + 40; x < RUNWAY.x1 - 30; x += 90) {
    const a = project(cam, x, RUNWAY.y, 9.7), b = project(cam, x + 44, RUNWAY.y, 9.7);
    if (a && b) { ctx.lineWidth = Math.max(1, a.scale * 2.4); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  for (let i = -2; i <= 2; i++) {
    const a = project(cam, RUNWAY.x0 + 14, RUNWAY.y + i * 12, 9.7);
    const b = project(cam, RUNWAY.x0 + 58, RUNWAY.y + i * 12, 9.7);
    if (a && b) { ctx.lineWidth = Math.max(1, a.scale * 3); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  // edge + approach lights, amber points in the dawn
  ctx.fillStyle = "#ffb84d";
  for (let x = RUNWAY.x0; x <= RUNWAY.x1; x += 95) {
    for (const s of [-1, 1]) {
      const p = project(cam, x, RUNWAY.y + s * (RUNWAY.halfWid + 6), 11);
      if (p) { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.4, p.scale * 1.5), 0, 7); ctx.fill(); }
    }
  }
  const approachN = lampLit ? 7 : 5;
  for (let i = 1; i <= approachN; i++) {
    const p = project(cam, RUNWAY.x0 - i * 62, RUNWAY.y, 10 + i * 1.2);
    if (p) {
      ctx.fillStyle = i % 2 ? "#ffd27a" : "#fff3d0";
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, p.scale * 1.8), 0, 7); ctx.fill();
    }
  }
  // hangar + windsock beside the strip
  const hp = project(cam, 1330, RUNWAY.y - 130, 9);
  if (hp) {
    const w = 92 * hp.scale, h = 30 * hp.scale;
    ctx.fillStyle = "#6d5844"; ctx.fillRect(hp.x - w / 2, hp.y - h, w, h);
    ctx.fillStyle = "#8a4a38";
    ctx.beginPath(); ctx.moveTo(hp.x - w / 2 - 4, hp.y - h); ctx.lineTo(hp.x, hp.y - h - 18 * hp.scale);
    ctx.lineTo(hp.x + w / 2 + 4, hp.y - h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2c241c"; ctx.fillRect(hp.x - w * 0.3, hp.y - h * 0.78, w * 0.6, h * 0.78);
  }
}

function drawAltStrip(ctx, cam) {
  const z = (x, y) => Math.max(groundHeight(x, y), 0) + 0.6;
  const corners = [
    [ALT_STRIP.x0, ALT_STRIP.y - ALT_STRIP.halfWid], [ALT_STRIP.x1, ALT_STRIP.y - ALT_STRIP.halfWid],
    [ALT_STRIP.x1, ALT_STRIP.y + ALT_STRIP.halfWid], [ALT_STRIP.x0, ALT_STRIP.y + ALT_STRIP.halfWid],
  ].map(([x, y]) => project(cam, x, y, z(x, y)));
  if (corners.some((p) => !p)) return;
  ctx.fillStyle = "#8a9455"; // mown grass, paler than the fields
  ctx.beginPath();
  corners.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(245,240,220,0.8)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#fff3d0"; // white threshold boards + edge markers
  for (let i = -2; i <= 2; i++) {
    const p = project(cam, ALT_STRIP.x0 + 16, ALT_STRIP.y + i * 13, z(ALT_STRIP.x0, ALT_STRIP.y) + 0.4);
    if (p) ctx.fillRect(p.x - 3 * p.scale, p.y - 1.4 * p.scale, 26 * p.scale, 2.8 * p.scale);
  }
  for (let x = ALT_STRIP.x0; x <= ALT_STRIP.x1; x += 100) {
    for (const s of [-1, 1]) {
      const p = project(cam, x, ALT_STRIP.y + s * (ALT_STRIP.halfWid + 5), z(x, ALT_STRIP.y) + 1);
      if (p) { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.3, p.scale * 1.4), 0, 7); ctx.fill(); }
    }
  }
}

export function drawObjects(ctx, st, cam) {
  const items = [];
  const add = (x, y, z, draw) => { const p = project(cam, x, y, z); if (p && p.depth < 5200) items.push({ p, draw }); };
  for (const t of TREES) add(t.x, t.y, groundHeight(t.x, t.y), (p) => {
    const s = p.scale * t.s;
    if (s < 0.05 || p.depth < 250) return; // no giant foreground lollipops
    ctx.fillStyle = "rgba(40,60,36,0.3)"; // long dawn shadow westward
    ctx.beginPath(); ctx.ellipse(p.x - 11 * s, p.y, 13 * s, 2.4 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#3d2d1e"; ctx.fillRect(p.x - 0.6 * s, p.y - 5 * s, 1.2 * s, 5 * s);
    // irregular dark canopy: three offset blobs, not a cartoon circle
    const greens = t.tone > 0.5 ? ["#2c4f2e", "#375f34", "#42683a"] : ["#33552f", "#3e6536", "#4a703d"];
    const lean = (t.tone - 0.5) * 3;
    [[-3.4, -8, 4.2], [3.6, -8.8, 4.6], [lean, -12.4, 5.2]].forEach(([ox, oy, r], i) => {
      ctx.fillStyle = greens[i];
      ctx.beginPath(); ctx.ellipse(p.x + ox * s, p.y + oy * s, r * s, r * 0.82 * s, 0, 0, 7); ctx.fill();
    });
    ctx.fillStyle = "rgba(255,190,120,0.16)"; // faint dawn rim
    ctx.beginPath(); ctx.ellipse(p.x + (lean + 2.4) * s, p.y - 14.6 * s, 2.6 * s, 1.7 * s, 0, 0, 7); ctx.fill();
  });
  for (const hs of HOUSES) add(hs.x, hs.y, groundHeight(hs.x, hs.y), (p) => {
    const s = p.scale, w = hs.w * s, h = hs.h * s;
    if (w < 1.2) return;
    ctx.fillStyle = hs.tone > 0.5 ? "#e8dcc4" : "#dcc7a8";
    ctx.fillRect(p.x - w / 2, p.y - h, w, h);
    ctx.fillStyle = hs.tone > 0.4 ? "#9c4a34" : "#7d5a40";
    ctx.beginPath(); ctx.moveTo(p.x - w / 2 - 2, p.y - h); ctx.lineTo(p.x, p.y - h - h * 0.62);
    ctx.lineTo(p.x + w / 2 + 2, p.y - h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffca7a"; // lit windows
    const cols = Math.max(1, Math.floor(w / 7));
    for (let i = 0; i < cols; i++) ctx.fillRect(p.x - w / 2 + 3 + i * 7, p.y - h * 0.62, 2.6, 3.4);
  });
  for (const b of BOATS) add(b.x, b.y, 0, (p) => {
    const s = p.scale * b.s;
    if (s < 0.04) return;
    ctx.fillStyle = "#5d4030";
    ctx.beginPath(); ctx.moveTo(p.x - 11 * s, p.y); ctx.lineTo(p.x + 11 * s, p.y);
    ctx.lineTo(p.x + 7 * s, p.y + 3.4 * s); ctx.lineTo(p.x - 7 * s, p.y + 3.4 * s); ctx.closePath(); ctx.fill();
    if (b.sail) {
      ctx.fillStyle = "rgba(250,244,226,0.95)";
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 24 * s); ctx.lineTo(p.x, p.y - 1 * s);
      ctx.lineTo(p.x + 10 * s, p.y - 1 * s); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "rgba(255,220,170,0.4)";
    ctx.fillRect(p.x - 9 * s, p.y + 4.4 * s, 18 * s, 1.4 * s);
  });
  // lighthouse with rotating beam
  add(LIGHTHOUSE.x, LIGHTHOUSE.y, groundHeight(LIGHTHOUSE.x, LIGHTHOUSE.y), (p) => {
    const s = p.scale, w = 22 * s, h = 104 * s;
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "#f2ead8" : "#b23a30";
      const ww = w * (1 - i * 0.09);
      ctx.fillRect(p.x - ww / 2, p.y - (h / 5) * (i + 1), ww, h / 5);
    }
    ctx.fillStyle = "#2c2c34"; ctx.fillRect(p.x - w * 0.34, p.y - h - 8 * s, w * 0.68, 8 * s);
    ctx.fillStyle = "#ffe9a8";
    ctx.beginPath(); ctx.arc(p.x, p.y - h - 4 * s, Math.max(2, 3.4 * s), 0, 7); ctx.fill();
    const beam = Math.sin(st.time * 0.7) * 0.5;
    const bg = ctx.createLinearGradient(p.x, p.y - h, p.x + 260 * s, p.y - h + beam * 90 * s);
    bg.addColorStop(0, "rgba(255,233,168,0.5)"); bg.addColorStop(1, "rgba(255,233,168,0)");
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(p.x, p.y - h - 4 * s);
    ctx.lineTo(p.x + 270 * s, p.y - h - 26 * s + beam * 90 * s);
    ctx.lineTo(p.x + 270 * s, p.y - h + 20 * s + beam * 90 * s);
    ctx.closePath(); ctx.fill();
  });
  // church spire over the town roofs
  add(TOWN.x - 120, TOWN.y + 60, groundHeight(TOWN.x - 120, TOWN.y + 60), (p) => {
    const s = p.scale; if (s < 0.05) return;
    ctx.fillStyle = "#e8dcc4"; ctx.fillRect(p.x - 9 * s, p.y - 34 * s, 18 * s, 34 * s);
    ctx.fillStyle = "#4a5a6e";
    ctx.beginPath(); ctx.moveTo(p.x - 11 * s, p.y - 34 * s); ctx.lineTo(p.x, p.y - 74 * s);
    ctx.lineTo(p.x + 11 * s, p.y - 34 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffca7a"; ctx.fillRect(p.x - 3 * s, p.y - 26 * s, 6 * s, 12 * s);
  });
  // harbour cranes + pier piles along the inlet
  for (const [cx, cy] of [[1960, -120], [2140, -470], [1820, -560]]) {
    add(cx, cy, 2, (p) => {
      const s = p.scale; if (s < 0.04) return;
      ctx.strokeStyle = "#3c3430"; ctx.lineWidth = Math.max(1, 3 * s);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 62 * s);
      ctx.lineTo(p.x + 48 * s, p.y - 74 * s); ctx.stroke();
      ctx.lineWidth = Math.max(0.8, 1.6 * s);
      ctx.beginPath(); ctx.moveTo(p.x + 44 * s, p.y - 73 * s); ctx.lineTo(p.x + 44 * s, p.y - 34 * s); ctx.stroke();
      ctx.fillStyle = "#7d5a38"; ctx.fillRect(p.x + 38 * s, p.y - 34 * s, 12 * s, 10 * s);
    });
  }
  // the 06:39 train at Port Aube station, steam up — it will not wait
  add(1560, -470, groundHeight(1560, -470), (p) => {
    const s = p.scale; if (s < 0.04) return;
    ctx.fillStyle = "#dcc7a8"; ctx.fillRect(p.x - 70 * s, p.y - 26 * s, 64 * s, 26 * s); // station house
    ctx.fillStyle = "#7d4a34";
    ctx.beginPath(); ctx.moveTo(p.x - 74 * s, p.y - 26 * s); ctx.lineTo(p.x - 38 * s, p.y - 42 * s);
    ctx.lineTo(p.x - 2 * s, p.y - 26 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2e2e36"; // locomotive + tender + two coaches
    ctx.fillRect(p.x + 6 * s, p.y - 20 * s, 46 * s, 15 * s);
    ctx.fillRect(p.x + 40 * s, p.y - 30 * s, 12 * s, 12 * s);
    ctx.fillRect(p.x + 56 * s, p.y - 18 * s, 30 * s, 13 * s);
    ctx.fillStyle = "#5d4030";
    ctx.fillRect(p.x + 90 * s, p.y - 19 * s, 42 * s, 14 * s);
    ctx.fillRect(p.x + 136 * s, p.y - 19 * s, 42 * s, 14 * s);
    ctx.fillStyle = "#ffca7a";
    for (let i = 0; i < 6; i++) ctx.fillRect(p.x + (96 + i * 14) * s, p.y - 15 * s, 6 * s, 6 * s);
    for (let i = 0; i < 5; i++) { // steam plume drifting west
      const t = ((st.time * 0.24 + i / 5) % 1);
      ctx.fillStyle = `rgba(245,240,232,${0.55 * (1 - t)})`;
      ctx.beginPath();
      ctx.ellipse(p.x + (46 - t * 70) * s, p.y - (38 + t * 34) * s, (7 + t * 17) * s, (5 + t * 11) * s, 0, 0, 7);
      ctx.fill();
    }
  });
  items.sort((a, b) => b.p.depth - a.p.depth);
  for (const it of items) it.draw(it.p);
  drawAltStrip(ctx, cam);
  drawRunway(ctx, cam, st.mods && st.mods.lamp);
}

export function drawClouds(ctx, st, cam) {
  const items = [];
  for (const c of CLOUDS) {
    const p = project(cam, c.x, c.y, c.z);
    if (p && p.depth < 6000) items.push({ p, c });
  }
  items.sort((a, b) => b.p.depth - a.p.depth);
  for (const { p, c } of items) {
    const w = c.s * p.scale;
    if (w < 14) continue;
    ctx.fillStyle = "rgba(90,80,110,0.28)"; // cloud shadow side
    for (const [ox, oy, r] of [[-0.4, 0.08, 0.34], [0, 0, 0.44], [0.42, 0.1, 0.32]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * w, p.y + oy * w + w * 0.05, r * w, r * w * 0.42, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = c.tone > 0.5 ? "rgba(255,236,214,0.88)" : "rgba(246,220,205,0.85)";
    for (const [ox, oy, r] of [[-0.4, 0.05, 0.34], [0, -0.03, 0.45], [0.42, 0.07, 0.32]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * w, p.y + oy * w, r * w, r * w * 0.42, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = "rgba(255,196,140,0.5)"; // dawn-lit underside
    ctx.beginPath(); ctx.ellipse(p.x, p.y + w * 0.13, w * 0.46, w * 0.1, 0, 0, 7); ctx.fill();
  }
  // a skein of birds crossing the dawn
  ctx.strokeStyle = "rgba(40,38,54,0.8)"; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const bx = 386 + i * 34 + Math.sin(st.time * 0.3 + i) * 8;
    const by = 116 + Math.abs(i - 3) * 12 + Math.sin(st.time * 2 + i * 1.7) * 3;
    const flap = Math.sin(st.time * 7 + i * 1.3) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by - flap); ctx.quadraticCurveTo(bx, by + 3, bx, by);
    ctx.quadraticCurveTo(bx, by + 3, bx + 9, by - flap); ctx.stroke();
  }
}

// Squall line: a dark rain bank on the western horizon with slanted
// rain shafts and whitecap flecks — the weather variant that makes
// storm sorties read different from the calm dawn run.
export function drawSquall(ctx, st, cam) {
  // squall bank anchored on the left horizon, dawn breaking right:
  // layered soft ellipses, no hard rectangle edge
  const cx = 300 - ((st.hdg % 360) / 360) * 70;
  const horizon = cam.horizon;
  for (const [ox, oy, rx, ry, a] of [
    [-260, -150, 330, 92, 0.5], [-90, -178, 300, 104, 0.62], [90, -158, 260, 88, 0.5],
    [-180, -104, 300, 76, 0.55], [30, -112, 250, 70, 0.45], [-40, -210, 220, 72, 0.55],
  ]) {
    const g = ctx.createRadialGradient(cx + ox, horizon + oy, 10, cx + ox, horizon + oy, rx);
    g.addColorStop(0, `rgba(44,52,78,${a})`);
    g.addColorStop(0.7, `rgba(58,66,94,${a * 0.55})`);
    g.addColorStop(1, "rgba(70,80,104,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx + ox, horizon + oy, rx, ry, 0, 0, 7); ctx.fill();
  }
  // rain shafts slanting under the bank, fading eastward
  ctx.lineWidth = 2;
  for (let i = 0; i < 52; i++) {
    const rx = cx - 430 + hash2(i, 77) * 760;
    const fade = Math.max(0, 1 - (rx - (cx - 430)) / 760);
    const ry = horizon - 92 + hash2(i, 78) * 110;
    const len = 40 + hash2(i, 79) * 62;
    ctx.strokeStyle = `rgba(198,216,234,${0.36 * fade})`;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - len * 0.34, ry + len); ctx.stroke();
  }
  // whitecaps under the squall
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 24; i++) {
    const wx = cx - 420 + hash2(i, 91) * 700;
    const wy = horizon + 118 + hash2(i, 92) * 140;
    ctx.strokeStyle = `rgba(240,246,250,${0.42 * Math.max(0, 1 - (wx - cx + 420) / 700)})`;
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 16 + hash2(i, 93) * 22, wy - 2); ctx.stroke();
  }
}
