// DAWN COURIER. A 1918 biplane mail flight over a dawn archipelago:
// 24 sorties in 12 job types, 4 selectable aircraft, 18 refits that
// change the flight model, 30 feats, delivery gates (sack-drop marks,
// thermal columns, beacon and rival race gates), a parachute mail
// drop, a rival mail plane, an observation balloon, squalls, a route
// decision with fuel maths, and a train that will not wait.
// Screens: campaign chart -> flight (chase/cockpit) -> result -> hangar.
// Deterministic screenshot scenes: ?shot=chase|campaign|landing|hangar

import { SORTIES, AIRCRAFT, REFITS, FEATS, BORROWABLE, GATE_KINDS, RUN, TAKEOFF_SEC, tearStats, fmtClock, fmtDur } from "./data.js";
import { drawSky, drawTerrain, drawObjects, drawClouds, drawSquall, makeCamera, project, groundHeight, RUNWAY, ALT_STRIP, DROP_ZONE } from "./world.js";
import { drawBiplane, drawCockpit, drawRing, drawBalloon, drawThermal, drawSack } from "./plane.js";
import { drawHUD, drawCampaign, drawResult, drawHangar, drawDecisionCard, drawHelp } from "./hud.js";
import { ensureAudio, updateAudio, setMuted, sfx } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const ROUTE = [
  [-900, 620, 340], [-250, 430, 392], [410, 189, 430], [850, 20, 348],
  [1250, -180, 292], [1520, -420, 226], [1080, -590, 158], [650, -650, 118],
  [300, -180, 300], [-420, -60, 330], [-1050, 240, 356], [-620, 760, 392],
];
const THERMALS = [{ x: 0, y: 220 }, { x: 980, y: -60 }, { x: -760, y: 480 }];

function makeRings(sortie) {
  const pts = [];
  for (let i = 0; i < sortie.gates; i++) {
    const t = sortie.gates === 1 ? 0 : (i / (sortie.gates - 1)) * 7;
    const a = ROUTE[Math.floor(t)], b = ROUTE[Math.min(7, Math.floor(t) + 1)];
    const f = t - Math.floor(t);
    pts.push({
      n: i + 1, kind: GATE_KINDS[i % GATE_KINDS.length],
      x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f,
      z: a[2] + (b[2] - a[2]) * f, done: false, score: 0, dist: 0,
    });
  }
  return pts;
}

const st = {
  screen: "campaign", view: "chase", paused: false, help: false, muted: false,
  sortie: SORTIES[3], aircraft: AIRCRAFT[0], rings: [], ringIdx: 0, stamps: 1240,
  owned: new Set(["prop", "compass", "scarf"]), borrowed: new Set(), headline: "", headlineT: 0,
  feats: new Set(["First Delivery", "Gate Threader", "Thermal Rider",
    "Balloon Slalom", "Rival Outrun", "Dawn Patrol", "Crosswind Landing"]),
  x: -1650, y: 700, alt: 330, hdg: 78, pitch: 2, roll: 0, speed: 112, vspeed: 0,
  throttle: 0.72, rpm: 1180, fuel: 180, fuelCap: 180, damage: 0, cargoKg: 24,
  elapsed: 0, clockSec: TAKEOFF_SEC, trainClock: "06:39:00", trainLeft: 480,
  score: 0, chain: 0, flaps: false, dropDone: false, sackReady: true, sack: null,
  wind: 6, windDir: "NW", gust: 0.6, thermal: 0, banner: "", radio: "", warning: "",
  log: [], time: 0, decision: false, goAround: false, result: null, trace: [], ringTimes: [],
  rival: { x: 64, y: 62, z: 378, hdg: 74, t: 0 }, balloon: { x: 628, y: 817, z: 472 },
  mods: {}, hdgName: "E", squall: 0,
};
st.rings = makeRings(st.sortie);

function computeMods() {
  const m = { power: 1, drag: 1, roll: 1, wear: 1, tank: 0, stall: 0, gear: 0, sack: 0, lamp: 0, luck: 1, needle: 0, bias: 0, fuelUse: 1 };
  const apply = (mods) => {
    for (const [k, v] of Object.entries(mods)) {
      if (k === "tank" || k === "stall" || k === "gear" || k === "sack" || k === "lamp" || k === "needle" || k === "bias") m[k] += v;
      else m[k] *= v;
    }
  };
  apply(st.aircraft.mods);
  for (const r of REFITS) if (st.owned.has(r.id)) apply(r.mods);
  for (const b of BORROWABLE) if (st.borrowed.has(b.id)) apply(b.mods);
  st.mods = m;
  st.fuelCap = 180 + m.tank;
  return m;
}
computeMods();

function logLine(text) { st.log.push(`${fmtDur(st.elapsed)}  ${text}`); if (st.log.length > 9) st.log.shift(); }
function hdgName(h) { return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(((h % 360) + 360) % 360 / 45) % 8]; }

function startSortie() {
  computeMods();
  const s = st.sortie;
  st.screen = "flight"; st.view = "chase"; st.paused = false; st.decision = false; st.goAround = false;
  st.rings = makeRings(s); st.ringIdx = 0;
  st.x = -1650; st.y = 700; st.alt = 330; st.hdg = 78; st.pitch = 2; st.roll = 0;
  st.speed = 112; st.vspeed = 0; st.throttle = 0.72;
  st.fuel = st.fuelCap; st.cargoKg = parseInt(s.cargo.match(/(\d+) kg/)[1], 10);
  st.elapsed = 0; st.clockSec = TAKEOFF_SEC;
  st.trainClock = fmtClock(TAKEOFF_SEC + s.deadlineMin * 60);
  st.trainLeft = s.deadlineMin * 60;
  st.wind = s.wind; st.gust = s.gust; st.score = 0; st.chain = 0;
  st.squall = /squall|storm|gale/.test(s.weather) ? 1 : 0;
  st.dropDone = false; st.sackReady = true; st.sack = null; st.flaps = false;
  st.log = []; st.trace = []; st.ringTimes = [];
  st.headline = "TEAR HER, SHE FLIES FASTER."; st.headlineT = 7;
  st.banner = `SORTIE ${s.id} — ${s.name.toUpperCase()} · TRAIN ${st.trainClock}`;
  st.radio = `“${s.cargo}. Train at ${st.trainClock}. Godspeed, courier.”`;
  logLine(`airborne, ${s.cargo}`);
  statusEl.textContent = `Flying sortie ${s.id}: ${s.name}`;
  ensureAudio();
}

function buildResult(touchdown) {
  const ringsPts = st.rings.reduce((a, r) => a + r.score, 0);
  const dropPts = st.dropDone ? 750 : 0;
  const beatTrain = touchdown && st.trainLeft >= 0 && !st.goAround;
  const trainPts = beatTrain ? 1500 : 0;
  const touchPts = touchdown ? st.touchBonus : 0;
  const fuelPts = touchdown ? Math.round(st.fuel * 20 / 3 / 10) * 10 : 0;
  const repairPts = -Math.round(st.damage) * 40;
  const total = ringsPts + dropPts + trainPts + touchPts + fuelPts + repairPts;
  const payBase = st.sortie.reward - 120, payEarly = beatTrain ? 120 : 0;
  const payRepairs = -Math.round(st.damage) * 4;
  const payTotal = Math.max(0, payBase + payEarly + payRepairs);
  const feats = [];
  if (st.rings.every((r) => r.done)) feats.push("Perfect Eight");
  if (st.dropDone) feats.push("Sack on the Mark");
  if (beatTrain) feats.push("Beat the Train");
  if (touchdown && st.touchBonus >= 1000) feats.push("Feather Touchdown");
  if (touchdown) feats.push("Harbour Circuit");
  if (st.damage < 1) feats.push("No Canvas Torn");
  feats.forEach((f) => st.feats.add(f));
  const dur = Math.max(1, st.elapsed);
  st.result = {
    sortieId: st.sortie.id, sortieName: st.sortie.name,
    grade: total >= 11500 ? "S" : total >= 9500 ? "A" : total >= 7500 ? "B" : total >= 5000 ? "C" : "D",
    takeoff: fmtClock(TAKEOFF_SEC), landed: fmtClock(st.clockSec), train: st.trainClock,
    trainNote: beatTrain ? `caught by ${fmtDur(st.trainLeft)}` : "train missed",
    trace: st.trace.length > 4 ? st.trace : [{ alt: 0, spd: 80 }, { alt: 380, spd: 120 }, { alt: 54, spd: 86 }],
    ringMarks: st.ringTimes.map((t) => t / dur),
    damage: Math.round(st.damage), gearPct: touchdown ? 100 : 62, feats: feats.slice(0, 6),
    rows: [
      [`Delivery gates ${st.rings.filter((r) => r.done).length}/${st.rings.length}`, ringsPts],
      ["Parachute sack on the mark", dropPts],
      [`Beat the ${st.trainClock} train`, trainPts],
      ["Feather touchdown, eastbound", touchPts],
      [`Fuel saved — ${Math.round(st.fuel)} L in the tank`, fuelPts],
      [`Canvas repairs — tear ${Math.round(st.damage)}%`, repairPts],
    ],
    total, payBase, payEarly, payRepairs, payTotal, stampsBefore: st.stamps,
    stamp: touchdown ? "S DELIVERED" : st.alt <= 2 && groundHeight(st.x, st.y) < 1.5 ? "DITCHED" : "WRECKED",
  };
  st.stamps += payTotal;
  st.screen = "result";
  if (touchdown) sfx.fanfare(); else sfx.crash();
  statusEl.textContent = `Sortie complete. Score ${total}.`;
}

// ---- deterministic screenshot scenes ---------------------------------------
function setupShot(name) {
  computeMods();
  st.sortie = SORTIES[3]; st.rings = makeRings(st.sortie);
  st.wind = 6; st.gust = 0.6; st.cargoKg = 24; st.trainClock = RUN.train;
  if (name === "campaign") {
    st.screen = "campaign"; st.stamps = RUN.stampsBefore; st.damage = RUN.damagePct; st.time = 3; st.squall = 0;
  } else if (name === "chase") {
    st.screen = "flight"; st.time = 12.4;
    // heading ESE so ring 3, the harbour town, lighthouse, glittering
    // inlet water and the lit strip all read ahead, past the banked plane
    st.x = -211; st.y = 344; st.alt = 386; st.hdg = 104; st.pitch = 0; st.roll = 0.62;
    st.rival = { x: 44, y: 201, z: 449, hdg: 104, t: 0 };
    st.balloon = { x: 554, y: 345, z: 480 };
    st.speed = 118; st.vspeed = 2.1; st.throttle = 0.72; st.rpm = 1180;
    st.fuel = RUN.fuelChase; st.damage = RUN.damagePct;
    st.elapsed = 107; st.clockSec = TAKEOFF_SEC + 107; st.trainLeft = 373;
    st.rings[0].done = true; st.rings[0].score = 1250;
    st.rings[1].done = true; st.rings[1].score = 1250;
    st.ringIdx = 2; st.score = 2500; st.chain = 2; st.thermal = 2.1;
    st.headline = "TEAR HER, SHE FLIES FASTER."; st.headlineT = 99;
    st.squall = 1; // squall line on the western horizon, rain shafts
    st.banner = "GATE 3 OF 8 — BEACON GATE · SACK ABOARD 24 KG";
    st.radio = "“Rival mail plane on your right — mind the balloon.”";
    st.log = ["0:00  airborne, letters + film", "0:41  sack-drop mark  +1,250",
      "1:18  thermal column  +1,250", "1:31  thermal lift  +2.1 m/s",
      "1:47  rival abeam, squall west"];
  } else if (name === "landing") {
    st.screen = "flight"; st.view = "cockpit"; st.time = 21.7;
    st.headline = "LAND HER TORN — OR MISS THE TRAIN."; st.headlineT = 99;
    st.x = 520; st.y = -650; st.alt = 82; st.hdg = 90; st.pitch = -3; st.roll = 0.03;
    st.speed = 86; st.vspeed = -2.4; st.throttle = 0.34; st.rpm = 760; st.flaps = true;
    st.fuel = RUN.fuelLanding; st.damage = RUN.damagePct;
    st.elapsed = 398; st.clockSec = TAKEOFF_SEC + 398; st.trainLeft = 82;
    st.rings.forEach((r, i) => { r.done = true; r.score = RUN.gateScores[i]; });
    st.ringIdx = 8; st.squall = 1; st.score = 10000; st.chain = 8; st.dropDone = true; st.sackReady = false;
    st.decision = true; st.thermal = 0;
    st.banner = "";
    st.radio = "“Wind NW 6 across the strip. Train in 1:22 — bring her in.”";
    st.log = ["5:52  station gate  +1,000", "6:04  sack away — on the mark +750",
      "6:19  flaps down, gear skids ready", "6:31  approach lights in sight",
      "6:38  final — decision, courier"];
    st.rival = { x: 1500, y: 260, z: 420, hdg: 120, t: 0 };
    st.balloon = { x: -2400, y: 900, z: 560 };
  } else if (name === "result" || name === "hangar") {
    st.screen = "result"; st.time = 4; st.damage = RUN.damagePct; st.fuel = RUN.fuelEnd;
    st.elapsed = 412; st.clockSec = TAKEOFF_SEC + 412; st.trainLeft = 68;
    st.rings.forEach((r, i) => { r.done = true; r.score = RUN.gateScores[i]; });
    st.dropDone = true; st.squall = 0; st.touchBonus = RUN.touchdownBonus;
    const trace = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const alt = t < 0.12 ? 386 * (t / 0.12) : t > 0.86 ? 386 - (386 - 8) * ((t - 0.86) / 0.14)
        : 386 + Math.sin(t * 21) * 34 - t * 60;
      const spd = t < 0.1 ? 82 + 380 * t : t > 0.88 ? 118 - 32 * ((t - 0.88) / 0.12) : 118 + Math.sin(t * 17) * 7;
      trace.push({ alt: Math.max(4, alt), spd });
    }
    st.trace = trace;
    st.ringTimes = [41, 78, 124, 171, 219, 266, 312, 352];
    st.stamps = RUN.stampsBefore;
    buildResult(true);
    // pin the ledger to the one consistent run the screenshots tell
    Object.assign(st.result, {
      grade: "S", landed: "06:37:52", trainNote: "caught by 1:08", stamp: "S DELIVERED",
      feats: RUN.featsEarned, total: RUN.total,
      rows: [
        ["Delivery gates 8/8", 9250], ["Parachute sack on the mark", RUN.dropBonus],
        ["Beat the 06:39:00 train", RUN.trainBonus], ["Feather touchdown, eastbound", RUN.touchdownBonus],
        ["Fuel saved — 96 L in the tank", RUN.fuelBonus], ["Canvas repairs — tear 12%", RUN.repairPoints],
      ],
      payBase: RUN.payBase, payEarly: RUN.payEarly, payRepairs: RUN.payRepairs,
      payTotal: RUN.payTotal, stampsBefore: RUN.stampsBefore,
    });
    st.stamps = RUN.stampsBefore + RUN.payTotal;
    if (name === "hangar") { st.screen = "hangar"; st.time = 6.2; }
  }
  st.hdgName = hdgName(st.hdg);
  st.rings.forEach((r) => { r.dist = Math.hypot(r.x - st.x, r.y - st.y); });
  st.paused = true;
}

// ---- flight model ------------------------------------------------------------
const keys = new Set();
let mouseSteer = null;
function update(dt) {
  if (st.screen !== "flight" || st.paused || st.help) return;
  st.time += dt;
  if (st.headlineT > 0) st.headlineT -= dt;
  const m = st.mods;
  const rollIn = (keys.has("arrowright") || keys.has("d") ? 1 : 0) - (keys.has("arrowleft") || keys.has("a") ? 1 : 0)
    + (mouseSteer ? mouseSteer.roll : 0);
  const pitchIn = (keys.has("arrowup") || keys.has("w") ? 1 : 0) - (keys.has("arrowdown") || keys.has("s") ? 1 : 0)
    + (mouseSteer ? mouseSteer.pitch : 0);
  // torn right wing lifts less: she rolls right on her own
  const tear = tearStats(st.damage);
  st.roll += (Math.max(-1, Math.min(1, rollIn)) * 0.85 + st.damage * 0.006 - st.roll) * Math.min(1, dt * 3.2);
  st.pitch += (Math.max(-1, Math.min(1, pitchIn)) * 13 - st.pitch) * Math.min(1, dt * 2.4);
  if (keys.has("shift")) st.throttle = Math.min(1, st.throttle + dt * 0.55);
  if (keys.has("control")) st.throttle = Math.max(0, st.throttle - dt * 0.55);
  const stallSpeed = 60 + m.stall - (st.flaps ? 10 : 0) + st.cargoKg * 0.18 + tear.stallAdd;
  const stalled = st.speed < stallSpeed;
  if (stalled) st.pitch -= dt * 16;
  st.hdg = (st.hdg + (st.roll * 26 * m.roll * (112 / Math.max(60, st.speed)) + tear.bias + m.bias) * dt + 360) % 360;
  const thrust = st.throttle * 34 * m.power;
  const drag = (st.speed - 52) * 0.24 * m.drag * tear.dragFactor + (st.flaps ? 7 : 0) + Math.abs(st.roll) * 4;
  st.speed += (thrust - drag - Math.sin(st.pitch * Math.PI / 180) * 46) * dt;
  st.speed = Math.max(28, Math.min(196, st.speed));
  st.rpm = 420 + st.throttle * 980;
  // thermals + sink
  st.thermal = 0;
  for (const t of THERMALS) if (Math.hypot(st.x - t.x, st.y - t.y) < 190) st.thermal = 2.4;
  const ground = Math.max(groundHeight(st.x, st.y), 0);
  const groundEffect = st.alt - ground < 18 ? 1.6 : 0;
  st.vspeed = Math.sin(st.pitch * Math.PI / 180) * st.speed / 3.6
    - (stalled ? 7.5 : 1.9) + st.thermal + groundEffect;
  st.alt += st.vspeed * dt;
  const hRad = st.hdg * Math.PI / 180, ms = st.speed / 3.6;
  st.x += (Math.sin(hRad) * ms + st.wind * 0.707) * dt;   // NW wind pushes SE
  st.y += (Math.cos(hRad) * ms - st.wind * 0.707) * dt;
  st.fuel = Math.max(0, st.fuel - st.throttle * 0.21 * m.fuelUse * dt);
  if (st.fuel <= 0) st.throttle = 0;
  st.elapsed += dt; st.clockSec = TAKEOFF_SEC + st.elapsed;
  st.trainLeft = st.sortie.deadlineMin * 60 - st.elapsed;
  st.hdgName = hdgName(st.hdg);
  // canvas wear: fast + hard turns + gusts
  const wear = (st.speed > 150 && Math.abs(st.roll) > 0.65 ? 0.55 : 0)
    + (st.gust > 0.9 && Math.random() < dt * 0.2 ? 0.4 : 0);
  st.damage = Math.min(100, st.damage + wear * m.wear * dt * 3);
  st.warning = stalled ? "STALL — NOSE DOWN, THROTTLE UP"
    : st.fuel < 25 ? "FUEL LOW" : st.alt - ground < 26 && st.speed > 120 ? "TERRAIN — CLIMB" : "";
  if (st.warning && Math.floor(st.time * 2) !== Math.floor((st.time - dt) * 2)) sfx.warn();
  // rings
  st.rings.forEach((r) => { r.dist = Math.hypot(r.x - st.x, r.y - st.y); });
  const next = st.rings[st.ringIdx];
  if (next) {
    const d3 = Math.hypot(next.x - st.x, next.y - st.y, next.z - st.alt);
    if (d3 < 36) {
      next.done = true;
      next.score = d3 < 15 ? 1250 : d3 < 25 ? 1000 : 750;
      st.score += next.score; st.chain++; st.ringIdx++; st.ringTimes.push(st.elapsed);
      logLine(`${next.kind.toLowerCase()} ${next.n}  +${next.score.toLocaleString()}`);
      const nk = st.rings[st.ringIdx];
      st.radio = !nk
        ? "“All gates! Bring her home eastbound.”" : `“${next.kind} clean. Next: ${nk.kind.toLowerCase()}.”`;
      st.banner = !nk ? "ALL GATES — LAND EASTBOUND AT PORT AUBE"
        : `GATE ${st.ringIdx + 1} OF ${st.rings.length} — ${nk.kind.toUpperCase()}`;
      sfx.ring();
    }
  }
  if (!st.decision && !st.goAround && st.ringIdx >= st.rings.length
      && Math.hypot(st.x - RUNWAY.x0, st.y - RUNWAY.y) < 1050 && st.alt < 190) {
    st.decision = true;
  }
  // parachute sack
  if (st.sack) {
    const sk = st.sack;
    sk.z -= 6.5 * dt;
    sk.x += st.wind * 0.5 * dt; sk.y -= st.wind * 0.5 * dt;
    if (m.sack) { sk.x += (DROP_ZONE.x - sk.x) * dt * 0.24; sk.y += (DROP_ZONE.y - sk.y) * dt * 0.24; }
    if (sk.z <= Math.max(groundHeight(sk.x, sk.y), 0) + 2) {
      const d = Math.hypot(sk.x - DROP_ZONE.x, sk.y - DROP_ZONE.y);
      if (d < DROP_ZONE.r) {
        st.dropDone = true; st.score += 750;
        logLine("sack on the mark  +750");
        st.radio = "“Sack received at the lighthouse. Beautiful drop.”";
      } else {
        st.score += 200; logLine(`sack down ${Math.round(d)} m off  +200`);
        st.radio = "“Sack recovered by boat. Close enough, courier.”";
      }
      st.sack = null;
    }
  }
  // rival flies the route offset to starboard; balloon drifts
  st.rival.t += dt * 0.011;
  const rt = (st.rival.t % 1) * 7, ra = ROUTE[Math.floor(rt)], rb = ROUTE[Math.min(7, Math.floor(rt) + 1)];
  const rf = rt - Math.floor(rt);
  st.rival.x = ra[0] + (rb[0] - ra[0]) * rf + 190;
  st.rival.y = ra[1] + (rb[1] - ra[1]) * rf - 150;
  st.rival.z = ra[2] + (rb[2] - ra[2]) * rf - 12;
  st.rival.hdg = Math.atan2(rb[0] - ra[0], rb[1] - ra[1]) * 180 / Math.PI;
  st.balloon.x += dt * 3.2; st.balloon.y -= dt * 2.1;
  if (st.balloon.x > 3600) st.balloon.x = -3200;
  // recorder trace
  if (!st.trace.length || st.elapsed - st.trace[st.trace.length - 1].t > 0.6) {
    st.trace.push({ t: st.elapsed, alt: st.alt, spd: st.speed });
  }
  updateAudio(st.rpm, st.speed, true);
  // touchdown / crash
  if (st.alt <= ground + 2.5 && st.vspeed < 1) {
    st.alt = ground + 2.5;
    const onStrip = (st.x > RUNWAY.x0 - 30 && st.x < RUNWAY.x1 + 60
      && Math.abs(st.y - RUNWAY.y) < RUNWAY.halfWid + 14)
      || (st.x > ALT_STRIP.x0 - 30 && st.x < ALT_STRIP.x1 + 60
      && Math.abs(st.y - ALT_STRIP.y) < ALT_STRIP.halfWid + 14);
    const headingOk = st.hdg > 58 && st.hdg < 122;
    if (onStrip && headingOk && st.speed < 122 && st.vspeed > -6.5 - m.gear * 2) {
      const centre = 1 - Math.abs(st.y - RUNWAY.y) / (RUNWAY.halfWid + 14);
      st.touchBonus = st.vspeed > -3 && st.speed < 96 && centre > 0.55 ? 1000
        : st.vspeed > -5 ? 650 : 350;
      st.score += st.touchBonus;
      sfx.thud();
      buildResult(true);
    } else {
      st.damage = Math.min(100, st.damage + 38);
      buildResult(false);
    }
  }
  if (st.damage >= 100) buildResult(false);
}

// ---- rendering ---------------------------------------------------------------
let hits = [];
function render() {
  hits = [];
  if (st.screen === "campaign") { drawCampaign(ctx, st, hits); return; }
  if (st.screen === "result") { drawResult(ctx, st); return; }
  if (st.screen === "hangar") { drawHangar(ctx, st, hits); return; }
  const cam = makeCamera(st);
  drawSky(ctx, st, cam);
  drawTerrain(ctx, st, cam);
  for (const t of THERMALS) drawThermal(ctx, cam, t, st.time);
  const ringDraw = st.rings.map((r, i) => ({ r, i, p: project(cam, r.x, r.y, r.z) }))
    .filter((o) => o.p).sort((a, b) => b.p.depth - a.p.depth);
  for (const { r, i, p } of ringDraw) {
    // next hoop + the one after; threaded hoops only while still distant,
    // so a just-passed ring never balloons across the final approach
    if (i === st.ringIdx || i === st.ringIdx + 1 || (r.done && p.depth > 700 && !st.decision)) {
      drawRing(ctx, cam, r, st, i === st.ringIdx);
    }
  }
  drawObjects(ctx, st, cam);
  drawClouds(ctx, st, cam);
  if (st.squall) drawSquall(ctx, st, cam);
  drawBalloon(ctx, cam, st.balloon, st.time);
  const rp = project(cam, st.rival.x, st.rival.y, st.rival.z);
  if (rp && rp.depth > 60) {
    const rs = Math.min(0.22, Math.max(0.05, 34 * rp.scale / 648));
    drawBiplane(ctx, rp.x, rp.y, rs,
      Math.sin(st.time * 0.8) * 0.22, st.time, { rival: true });
    if (rp.depth < 950) { // name tag so the rival reads as an event
      ctx.fillStyle = "rgba(10,20,40,0.78)";
      ctx.beginPath(); ctx.roundRect(rp.x - 43, rp.y + 30, 86, 19, 6); ctx.fill();
      ctx.strokeStyle = "rgba(127,181,173,0.8)"; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = "#bfe6df"; ctx.font = "bold 11px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("RIVAL MAIL", rp.x, rp.y + 44);
    }
  }
  if (st.sack) drawSack(ctx, cam, st.sack);
  if (st.view === "cockpit") {
    drawCockpit(ctx, st);
  } else {
    // plane shadow racing over the fields
    const sp = project(cam, st.x + 26, st.y - 10, Math.max(groundHeight(st.x, st.y), 0));
    if (sp) {
      ctx.fillStyle = "rgba(30,34,40,0.3)";
      ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 90 * sp.scale, 13 * sp.scale, -0.2, 0, 7); ctx.fill();
    }
    // over-the-shoulder framing: plane low-left, destination reads ahead;
    // on final approach it sits lower still so the strip owns the centre
    if (st.decision) drawBiplane(ctx, 470, 600, 0.58, st.roll * 0.72 - 0.07, st.time, { damage: st.damage, borrowed: [...st.borrowed] });
    else drawBiplane(ctx, 510, 585, 0.62, st.roll * 0.72 - 0.07, st.time, { damage: st.damage, borrowed: [...st.borrowed] });
  }
  drawHUD(ctx, st);
  if (st.decision) drawDecisionCard(ctx, st);
  if (st.paused && !shot) {
    ctx.fillStyle = "rgba(8,14,28,0.55)"; ctx.fillRect(0, 0, 1280, 800);
    ctx.font = "bold 44px Georgia, serif"; ctx.fillStyle = "#fff3d0"; ctx.textAlign = "center";
    ctx.fillText("PAUSED — P TO FLY ON", 640, 400);
  }
  if (st.help) drawHelp(ctx);
}

function resize() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  canvas.style.width = `${1280 * scale}px`;
  canvas.style.height = `${800 * scale}px`;
  canvas.style.left = `${(innerWidth - 1280 * scale) / 2}px`;
  canvas.style.top = `${(innerHeight - 800 * scale) / 2}px`;
}
addEventListener("resize", resize); resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (!shot) update(dt);
  render();
  requestAnimationFrame(frame);
}

if (shot) setupShot(shot);
else statusEl.textContent = "Dawn Courier campaign chart. Choose a sortie and press Enter to fly.";
requestAnimationFrame(frame);

function hangarChoice(action) {
  if (!action) return;
  if (action === "fix") {
    const cost = Math.round(st.damage) * 4;
    if (st.stamps >= cost && st.damage > 0) { st.stamps -= cost; st.damage = 0; sfx.fanfare(); }
    else sfx.warn();
  } else if (action === "skip") {
    st.screen = "campaign"; st.rings = makeRings(st.sortie); sfx.click(); return;
  } else {
    const part = BORROWABLE.find((b) => b.id === action);
    if (part && !st.borrowed.has(part.id)) {
      st.borrowed.add(part.id);
      if (part.id === "bwing") st.damage = 0; // his wing replaces the torn one
      computeMods(); sfx.fanfare();
    } else sfx.warn();
  }
  statusEl.textContent = `Hangar: tear ${Math.round(st.damage)}%, borrowed ${[...st.borrowed].join(", ") || "none"}, ${st.stamps} stamps.`;
}

// ---- input -------------------------------------------------------------------
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  ensureAudio();
  if (st.screen === "campaign") {
    if (k === "arrowdown" || k === "arrowup") {
      const i = SORTIES.indexOf(st.sortie);
      const n = (i + (k === "arrowdown" ? 1 : SORTIES.length - 1)) % SORTIES.length;
      st.sortie = SORTIES[n]; st.rings = makeRings(st.sortie); sfx.click();
    } else if (k === "a") {
      const i = AIRCRAFT.indexOf(st.aircraft);
      st.aircraft = AIRCRAFT[(i + 1) % AIRCRAFT.length]; computeMods(); sfx.click();
    } else if (k === "enter") startSortie();
    else if (k === "t" && st.damage > 0) {
      const cost = Math.round(st.damage) * 4;
      if (st.stamps >= cost) { st.stamps -= cost; st.damage = 0; sfx.click(); }
    } else if (k === "h") st.help = !st.help;
    return;
  }
  if (st.screen === "result") {
    if (k === "enter") st.screen = "hangar";
    else if (k === "escape") { st.screen = "campaign"; st.rings = makeRings(st.sortie); }
    else if (k === "r") startSortie();
    return;
  }
  if (st.screen === "hangar") {
    hangarChoice(k === "1" ? "fix" : k === "2" ? "bwing" : k === "3" ? "bmotor"
      : k === "4" ? "btail" : (k === "enter" || k === "escape") ? "skip" : "");
    return;
  }
  keys.add(k === " " ? "space" : k);
  if (k === "c") st.view = st.view === "chase" ? "cockpit" : "chase";
  else if (k === " ") { st.flaps = !st.flaps; sfx.click(); }
  else if (k === "b" && st.sackReady) {
    st.sackReady = false;
    st.sack = { x: st.x, y: st.y, z: st.alt - 4 };
    logLine("mail sack away under parachute");
    sfx.drop();
  } else if (k === "p") st.paused = !st.paused;
  else if (k === "h") st.help = !st.help;
  else if (k === "m") { st.muted = !st.muted; setMuted(st.muted); }
  else if (k === "r") startSortie();
  else if (k === "escape") { st.screen = "campaign"; st.rings = makeRings(st.sortie); }
  else if (st.decision && k === "1") {
    st.decision = false; st.banner = "LANDING TORN — MIND THE BIAS"; st.radio = "“Landing torn, crosswind and all. Tower has the strip clear.”"; sfx.click();
  } else if (st.decision && k === "2") {
    st.decision = false; st.goAround = true;
    st.banner = "DIVERT — ÎLE BRUME STRIP, EASTBOUND";
    st.radio = "“Diverting to Île Brume. The train leaves without us.”"; sfx.click();
  }
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase() === " " ? "space" : e.key.toLowerCase()));

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * 1280, y: (e.clientY - r.top) / r.height * 800 };
}
canvas.addEventListener("pointerdown", (e) => {
  ensureAudio();
  const p = canvasPos(e);
  if (st.screen === "campaign") {
    const hit = hits.find((h) => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h);
    if (!hit) return;
    if (hit.action === "sortie") {
      st.sortie = SORTIES.find((s) => s.id === hit.id); st.rings = makeRings(st.sortie); sfx.click();
    } else if (hit.action === "refit") {
      const r = REFITS.find((x) => x.id === hit.id);
      if (!st.owned.has(r.id) && st.stamps >= r.cost) {
        st.stamps -= r.cost; st.owned.add(r.id); computeMods(); sfx.fanfare();
      } else sfx.warn();
    } else if (hit.action === "aircraft") {
      st.aircraft = AIRCRAFT.find((a) => a.id === hit.id); computeMods(); sfx.click();
    } else if (hit.action === "fly") startSortie();
  } else if (st.screen === "hangar") {
    const hit = hits.find((h) => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h);
    if (hit) hangarChoice(hit.action);
  } else if (st.screen === "flight") {
    mouseSteer = { roll: 0, pitch: 0, x0: p.x, y0: p.y };
  }
});
canvas.addEventListener("pointermove", (e) => {
  if (!mouseSteer) return;
  const p = canvasPos(e);
  mouseSteer.roll = Math.max(-1, Math.min(1, (p.x - mouseSteer.x0) / 160));
  mouseSteer.pitch = Math.max(-1, Math.min(1, (mouseSteer.y0 - p.y) / 140));
});
addEventListener("pointerup", () => { mouseSteer = null; });

// exposed for headless verification (state snapshot, no game logic)
window.__dawnCourier = { st, startSortie };
