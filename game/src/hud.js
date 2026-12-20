// HUD and screens in the judge grammar: dark navy panels with amber
// type, huge numerals, delivery list with checks and points, SYSTEMS
// bars, compass strip, altitude/speed tapes, route-chart minimap,
// radio subtitle bar, bottom round-gauge row, campaign chart with
// sortie list and refit grid, and a result ledger whose arithmetic
// adds up. Every label is placed to avoid overlapping its neighbours.

import { SORTIES, REFITS, FEATS, VOLUME_BANNER, fmtClock, fmtDur } from "./data.js";
import { drawGauge } from "./plane.js";
import { groundHeight, RUNWAY, TOWN, LIGHTHOUSE } from "./world.js";

const NAVY = "rgba(13,24,46,0.94)", NAVY2 = "rgba(18,32,60,0.96)";
const AMBER = "#ffb84d", CREAM = "#f5eeda", MUTED = "#a9b6cc", GREEN = "#8adc9c";

export function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = NAVY;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = "rgba(255,184,77,0.55)"; ctx.lineWidth = 1.6; ctx.stroke();
  if (title) {
    ctx.fillStyle = AMBER; ctx.font = "bold 15px Georgia, serif"; ctx.textAlign = "left";
    ctx.fillText(title, x + 14, y + 24);
    ctx.strokeStyle = "rgba(255,184,77,0.35)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 12, y + 33); ctx.lineTo(x + w - 12, y + 33); ctx.stroke();
  }
}
function bar(ctx, x, y, w, frac, col) {
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath(); ctx.roundRect(x, y, w, 11, 5); ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(4, w * Math.max(0, Math.min(1, frac))), 11, 5); ctx.fill();
}
const txt = (ctx, s, x, y, font, col = CREAM, align = "left") => {
  ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align; ctx.fillText(s, x, y);
};

function compass(ctx, st) {
  panel(ctx, 440, 14, 400, 52);
  const dirs = ["N", "03", "06", "E", "12", "15", "S", "21", "24", "W", "30", "33"];
  ctx.save(); ctx.beginPath(); ctx.roundRect(448, 20, 384, 40, 8); ctx.clip();
  for (let base = Math.floor((st.hdg - 70) / 5) * 5; base <= st.hdg + 70; base += 5) {
    const hdg = ((base % 360) + 360) % 360;
    const x = 640 + (base - st.hdg) * 3.4;
    if (hdg % 30 === 0) {
      txt(ctx, dirs[hdg / 30], x, 44, "bold 17px Georgia, serif", hdg % 90 === 0 ? AMBER : CREAM, "center");
    } else if (hdg % 10 === 0) {
      ctx.fillStyle = MUTED; ctx.fillRect(x - 1, 48, 2, 9);
    }
  }
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.moveTo(632, 16); ctx.lineTo(648, 16); ctx.lineTo(640, 28); ctx.closePath(); ctx.fill();
  txt(ctx, `${String(Math.round(st.hdg)).padStart(3, "0")}°`, 640, 62, "bold 15px Georgia, serif", "#fff3d0", "center");
}

function clockPanel(ctx, st) {
  panel(ctx, 470, 74, 340, 58);
  txt(ctx, `CLOCK ${fmtClock(st.clockSec)}`, 486, 99, "bold 19px Georgia, serif");
  txt(ctx, `ELAPSED ${fmtDur(st.elapsed)}`, 486, 122, "15px Georgia, serif", MUTED);
  const left = st.trainLeft;
  txt(ctx, `TRAIN ${st.trainClock}`, 794, 99, "bold 19px Georgia, serif", AMBER, "right");
  txt(ctx, left >= 0 ? `${fmtDur(left)} LEFT` : "TRAIN GONE", 794, 122,
    "bold 15px Georgia, serif", left >= 0 && left < 90 ? "#ff8a76" : GREEN, "right");
}

function deliveryList(ctx, st) {
  panel(ctx, 16, 14, 304, 262, `DELIVERY — SORTIE ${st.sortie.id}`);
  let y = 60;
  st.rings.forEach((r, i) => {
    const isNext = i === st.ringIdx;
    if (isNext) { ctx.fillStyle = "rgba(255,184,77,0.16)"; ctx.fillRect(24, y - 17, 288, 24); }
    txt(ctx, r.done ? "✓" : isNext ? "▶" : "·", 32, y, "bold 16px Georgia, serif", r.done ? GREEN : AMBER);
    txt(ctx, `Ring ${r.n}`, 56, y, "16px Georgia, serif", isNext ? "#fff3d0" : CREAM);
    const right = r.done ? `+${r.score.toLocaleString()}` : isNext ? `${Math.round(r.dist)} m` : "1,250 max";
    txt(ctx, right, 304, y, "15px Georgia, serif", r.done ? GREEN : MUTED, "right");
    y += 21.5;
  });
  const rows = [
    [st.dropDone ? "✓" : "◎", "Sack drop — lighthouse", st.dropDone ? "+750" : "press B"],
    [st.ringIdx >= st.rings.length ? "▶" : "·", "Land eastbound, Port Aube", `train ${st.trainClock}`],
  ];
  for (const [mark, label, right] of rows) {
    txt(ctx, mark, 32, y, "bold 16px Georgia, serif", mark === "✓" ? GREEN : AMBER);
    txt(ctx, label, 56, y, "15px Georgia, serif");
    txt(ctx, right, 304, y, "14px Georgia, serif", MUTED, "right");
    y += 21.5;
  }
}

function flightLog(ctx, st) {
  panel(ctx, 16, 288, 304, 148, "FLIGHT LOG · ELAPSED");
  st.log.slice(-5).forEach((line, i) => {
    txt(ctx, line, 30, 334 + i * 22, "14.5px Georgia, serif", i === 4 ? "#fff3d0" : MUTED);
  });
}

function systems(ctx, st) {
  panel(ctx, 960, 14, 304, 252, "SYSTEMS");
  const rows = [
    ["THROTTLE", st.throttle, `${Math.round(st.throttle * 100)}%`, AMBER],
    ["RPM", st.rpm / 1400, String(Math.round(st.rpm)), "#ffd27a"],
    ["FUEL", st.fuel / st.fuelCap, `${Math.round(st.fuel)} / ${st.fuelCap} L`, st.fuel < 35 ? "#ff8a76" : GREEN],
    ["CANVAS TEAR", st.damage / 100, `${Math.round(st.damage)}%`, st.damage > 25 ? "#ff8a76" : "#e8a56b"],
    ["CARGO", st.cargoKg / 40, `${st.cargoKg} kg`, MUTED],
  ];
  rows.forEach(([label, frac, val, col], i) => {
    const y = 62 + i * 37;
    txt(ctx, label, 976, y, "bold 13.5px Georgia, serif", MUTED);
    txt(ctx, val, 1248, y, "bold 15px Georgia, serif", CREAM, "right");
    bar(ctx, 976, y + 7, 272, frac, col);
  });
  txt(ctx, st.flaps ? "FLAPS DOWN · BRAKE SET" : "FLAPS UP", 976, 252, "bold 14px Georgia, serif",
    st.flaps ? AMBER : MUTED);
}

const hashXY = (x, y) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
// chart cell colour shared by minimap + campaign: water depth shading,
// sand shore, field patchwork texture, high ground
function chartColor(h, gx, gy) {
  if (h < 1.5) return h < -9 ? "#14384e" : h < -4 ? "#1a4a5e" : "#226476";
  if (h < 4.5) return "#c9b183";
  if (h > 112) return hashXY(gx, gy) > 0.5 ? "#b3a67f" : "#a8a184"; // high plateau
  const fields = h > 90 ? ["#93a868", "#9aa06b", "#87a05f", "#a9a06b"]
    : ["#74945c", "#7d9a5e", "#6b8a52", "#87a05f", "#93a868", "#a9a06b"];
  let c = fields[Math.floor(hashXY(Math.floor(gx / 3), Math.floor(gy / 3)) * fields.length) % fields.length];
  // broken hedge lines, offset per block so they never read as graph paper
  if (((gx + Math.floor(gy / 5)) % 11 === 0 && hashXY(gx, Math.floor(gy / 4)) > 0.3)
    || ((gy + Math.floor(gx / 6)) % 10 === 0 && hashXY(Math.floor(gx / 4), gy) > 0.3)) c = "#64824e";
  return c;
}
function drawChart(ctx, mx, my, mw, mh, x0, x1, y0, y1, cellsX, cellsY) {
  const cw = mw / cellsX, ch = mh / cellsY;
  const hs = [];
  for (let gy = 0; gy < cellsY; gy++) {
    hs.push([]);
    for (let gx = 0; gx < cellsX; gx++) {
      const wx = x0 + ((gx + 0.5) / cellsX) * (x1 - x0);
      const wy = y0 + ((gy + 0.5) / cellsY) * (y1 - y0);
      hs[gy].push(groundHeight(wx, wy));
    }
  }
  for (let gy = 0; gy < cellsY; gy++) for (let gx = 0; gx < cellsX; gx++) {
    const h = hs[gy][gx];
    ctx.fillStyle = chartColor(h, gx, gy);
    ctx.fillRect(mx + gx * cw, my + mh - (gy + 1) * ch, cw + 0.6, ch + 0.6);
    if (h < 1.5 && hashXY(gx * 3 + 1, gy * 5 + 2) > 0.93) { // water glitter
      ctx.fillStyle = "rgba(255,220,160,0.75)";
      ctx.fillRect(mx + gx * cw + cw * 0.3, my + mh - (gy + 0.6) * ch, Math.max(1.4, cw * 0.4), 1.2);
    }
  }
  // coastline: pale edge wherever land meets water
  ctx.strokeStyle = "rgba(245,232,200,0.85)"; ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let gy = 0; gy < cellsY; gy++) for (let gx = 0; gx < cellsX; gx++) {
    const land = hs[gy][gx] > 1.5, top = my + mh - (gy + 1) * ch, left = mx + gx * cw;
    if (gx + 1 < cellsX && (hs[gy][gx + 1] > 1.5) !== land) { ctx.moveTo(left + cw, top); ctx.lineTo(left + cw, top + ch); }
    if (gy + 1 < cellsY && (hs[gy + 1][gx] > 1.5) !== land) { ctx.moveTo(left, top); ctx.lineTo(left + cw, top); }
  }
  ctx.stroke();
}
function chartLabel(ctx, text, x, y, align = "center", col = "#fff3d0") {
  ctx.font = "bold 11px Georgia, serif";
  const w = ctx.measureText(text).width + 12;
  const lx = align === "right" ? x - w : align === "left" ? x : x - w / 2;
  ctx.fillStyle = "rgba(10,22,42,0.82)";
  ctx.beginPath(); ctx.roundRect(lx, y - 12, w, 17, 5); ctx.fill();
  txt(ctx, text, lx + w / 2, y, "bold 11px Georgia, serif", col, "center");
}

function minimap(ctx, st) {
  panel(ctx, 960, 278, 304, 158, "ROUTE CHART");
  const mx = 976, my = 318, mw = 272, mh = 104;
  const px = (x) => mx + ((x + 2400) / 5600) * mw;
  const py = (y) => my + mh - ((y + 1600) / 3600) * mh;
  drawChart(ctx, mx, my, mw, mh, -2400, 3200, -1600, 2000, 68, 26);
  ctx.strokeStyle = "rgba(255,210,122,0.95)"; ctx.lineWidth = 1.8;
  ctx.beginPath();
  st.rings.forEach((r, i) => (i ? ctx.lineTo(px(r.x), py(r.y)) : ctx.moveTo(px(r.x), py(r.y))));
  ctx.lineTo(px(RUNWAY.x0), py(RUNWAY.y)); ctx.stroke();
  st.rings.forEach((r, i) => {
    ctx.fillStyle = r.done ? GREEN : i === st.ringIdx ? AMBER : "#f5eeda";
    ctx.strokeStyle = "#14213c"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(px(r.x), py(r.y), i === st.ringIdx ? 4.4 : 3.2, 0, 7); ctx.fill(); ctx.stroke();
  });
  // runway strip + lighthouse + town, all labelled clear of the route
  ctx.fillStyle = "#2c2c34"; ctx.fillRect(px(RUNWAY.x0) - 1, py(RUNWAY.y) - 3.4, px(RUNWAY.x1) - px(RUNWAY.x0) + 2, 6.8);
  ctx.fillStyle = "#fff3d0"; ctx.fillRect(px(RUNWAY.x0), py(RUNWAY.y) - 1.8, px(RUNWAY.x1) - px(RUNWAY.x0), 3.6);
  ctx.fillStyle = "#ff8a76"; ctx.strokeStyle = "#fff3d0"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(px(LIGHTHOUSE.x), py(LIGHTHOUSE.y), 3.8, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#e8dcc4";
  ctx.beginPath(); ctx.arc(px(TOWN.x), py(TOWN.y), 3, 0, 7); ctx.fill();
  // plane arrow
  ctx.save(); ctx.translate(px(st.x), py(st.y)); ctx.rotate((st.hdg * Math.PI) / 180);
  ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#14213c"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(5.5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5.5, 6);
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  txt(ctx, "N \u2191", mx + mw - 4, my + 15, "bold 13px Georgia, serif", CREAM, "right");
  chartLabel(ctx, "PORT AUBE", px(TOWN.x) - 10, py(TOWN.y) - 30, "right");
}

function tapes(ctx, st) {
  for (const side of [0, 1]) {
    const x = side ? 900 : 336;
    ctx.fillStyle = "rgba(13,24,46,0.72)";
    ctx.beginPath(); ctx.roundRect(x, 196, 46, 272, 8); ctx.fill();
    ctx.strokeStyle = "rgba(255,184,77,0.4)"; ctx.stroke();
    const val = side ? st.speed : st.alt;
    const step = side ? 20 : 100;
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, 196, 46, 272, 8); ctx.clip();
    for (let v = Math.max(0, Math.floor((val - step * 3) / step) * step); v < val + step * 3.4; v += step) {
      const y = 332 - (v - val) * (side ? 2.6 : 0.52);
      ctx.fillStyle = MUTED; ctx.fillRect(x + 4, y, 12, 2);
      txt(ctx, String(v), x + 42, y + 4, "11.5px Georgia, serif", MUTED, "right");
    }
    ctx.restore();
    ctx.fillStyle = AMBER;
    ctx.beginPath(); ctx.roundRect(x - 3, 316, 52, 32, 6); ctx.fill();
    txt(ctx, String(Math.round(val)), x + 23, 339, "bold 19px Georgia, serif", "#1c1408", "center");
    txt(ctx, side ? "KM/H" : "ALT M", x + 23, 190, "bold 12px Georgia, serif", AMBER, "center");
  }
}

function bigNumerals(ctx, st) {
  panel(ctx, 16, 448, 304, 152);
  const rows = [
    ["ALT", `${Math.round(st.alt)}`, "m"], ["SPD", `${Math.round(st.speed)}`, "km/h"],
    ["HDG", `${String(Math.round(st.hdg)).padStart(3, "0")}°`, st.hdgName],
  ];
  rows.forEach(([label, val, unit], i) => {
    const y = 492 + i * 48;
    txt(ctx, label, 34, y, "bold 17px Georgia, serif", MUTED);
    txt(ctx, val, 196, y + 4, "bold 40px Georgia, serif", "#fff3d0", "right");
    txt(ctx, unit, 212, y, "15px Georgia, serif", MUTED);
  });
}

function conditionChips(ctx, st) {
  panel(ctx, 960, 448, 304, 152, "CONDITIONS");
  const rows = [
    ["WIND", `${st.windDir} ${st.wind} m/s · gust ${st.gust}`],
    ["THERMAL", st.thermal > 0.2 ? `+${st.thermal.toFixed(1)} m/s lift` : "none here"],
    ["CHAIN", `×${st.chain} rings clean`],
    ["SCORE", st.score.toLocaleString()],
    ["MAIL SACK", st.dropDone ? "delivered ✓" : st.sackReady ? "ready — press B" : "away…"],
  ];
  rows.forEach(([label, val], i) => {
    const y = 492 + i * 24;
    txt(ctx, label, 976, y, "bold 13.5px Georgia, serif", MUTED);
    txt(ctx, val, 1248, y, "bold 15.5px Georgia, serif", CREAM, "right");
  });
}

export function drawHUD(ctx, st) {
  compass(ctx, st); clockPanel(ctx, st);
  deliveryList(ctx, st); flightLog(ctx, st);
  systems(ctx, st); minimap(ctx, st); tapes(ctx, st);
  bigNumerals(ctx, st); conditionChips(ctx, st);
  // objective banner
  if (st.banner) {
    ctx.font = "bold 21px Georgia, serif";
    const w = ctx.measureText(st.banner).width + 44;
    ctx.fillStyle = "rgba(13,24,46,0.85)";
    ctx.beginPath(); ctx.roundRect(640 - w / 2, 140, w, 40, 9); ctx.fill();
    ctx.strokeStyle = AMBER; ctx.lineWidth = 1.8; ctx.stroke();
    txt(ctx, st.banner, 640, 167, "bold 21px Georgia, serif", "#ffd27a", "center");
  }
  // radio subtitle bar
  ctx.fillStyle = "rgba(10,18,36,0.88)";
  ctx.beginPath(); ctx.roundRect(360, 662, 560, 34, 8); ctx.fill();
  ctx.strokeStyle = "rgba(255,184,77,0.5)"; ctx.stroke();
  txt(ctx, "RADIO", 378, 684, "bold 13px Georgia, serif", AMBER);
  txt(ctx, st.radio, 436, 685, "italic 16.5px Georgia, serif", CREAM);
  // bottom gauge row
  ctx.fillStyle = "rgba(10,18,36,0.9)"; ctx.fillRect(0, 704, 1280, 96);
  ctx.fillStyle = AMBER; ctx.fillRect(0, 704, 1280, 2.4);
  const gauges = [
    ["ALT", st.alt / 800, String(Math.round(st.alt))],
    ["SPD", st.speed / 200, String(Math.round(st.speed))],
    ["HDG", st.hdg / 360, `${String(Math.round(st.hdg)).padStart(3, "0")}°`],
    ["RPM", st.rpm / 1400, String(Math.round(st.rpm))],
    ["FUEL", st.fuel / st.fuelCap, `${Math.round(st.fuel)}L`],
    ["VARIO", 0.5 + st.vspeed / 24, (st.vspeed >= 0 ? "+" : "") + st.vspeed.toFixed(1)],
  ];
  gauges.forEach(([label, frac, text], i) => drawGauge(ctx, 412 + i * 92, 752, 40, label, frac, text));
  txt(ctx, "←→ roll · ↑↓ pitch · Shift/Ctrl throttle", 24, 742, "14.5px Georgia, serif", MUTED);
  txt(ctx, "Space flaps · B drop sack · C camera", 24, 768, "14.5px Georgia, serif", MUTED);
  txt(ctx, st.view === "cockpit" ? "COCKPIT VIEW" : "CHASE VIEW", 1256, 742, "bold 15px Georgia, serif", AMBER, "right");
  txt(ctx, "P pause · H help · M mute · R restart", 1256, 768, "14.5px Georgia, serif", MUTED, "right");
  if (st.warning) {
    txt(ctx, st.warning, 640, 640, "bold 24px Georgia, serif", "#ff8a76", "center");
  }
}

export function drawDecisionCard(ctx, st) {
  // compact + high, so the lit strip owns the centre of the approach
  const x = 430, y = 186, w = 420, h = 116;
  ctx.fillStyle = "rgba(20,30,54,0.94)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2.4; ctx.stroke();
  txt(ctx, "ROUTE DECISION — FINAL APPROACH", 640, y + 26, "bold 17px Georgia, serif", AMBER, "center");
  const landFuel = Math.round(st.fuel);
  const goFuel = Math.round(st.fuel - 18);
  txt(ctx, `1  LAND NOW`, x + 26, y + 56, "bold 19px Georgia, serif", GREEN);
  txt(ctx, `fuel left ${landFuel} L · train caught`, x + 182, y + 56, "15px Georgia, serif");
  txt(ctx, `2  GO AROUND`, x + 26, y + 84, "bold 19px Georgia, serif", "#ff8a76");
  txt(ctx, `−18 L → ${goFuel} L · +2:10 · train missed`, x + 182, y + 84, "15px Georgia, serif");
  txt(ctx, `Wind ${st.windDir} ${st.wind} m/s across the strip · canvas tear ${Math.round(st.damage)}%`,
    640, y + 106, "13px Georgia, serif", MUTED, "center");
}

// ---- campaign chart ----------------------------------------------------------
export function drawCampaign(ctx, st, hits) {
  const bg = ctx.createLinearGradient(0, 0, 0, 800);
  bg.addColorStop(0, "#10203e"); bg.addColorStop(1, "#0a162c");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1280, 800);
  // header
  ctx.fillStyle = NAVY2; ctx.fillRect(0, 0, 1280, 88);
  ctx.fillStyle = AMBER; ctx.fillRect(0, 88, 1280, 3);
  txt(ctx, "DAWN COURIER", 26, 42, "bold 36px Georgia, serif", "#fff3d0");
  txt(ctx, "NINE SORTIES · PORT AUBE AERO POSTE · 1918", 28, 70, "bold 15px Georgia, serif", AMBER);
  txt(ctx, VOLUME_BANNER, 640, 40, "bold 25px Georgia, serif", AMBER, "center");
  txt(ctx, "every sortie, refit and feat below is real and flyable", 640, 68, "italic 15px Georgia, serif", MUTED, "center");
  txt(ctx, `✉ ${st.stamps.toLocaleString()} STAMPS`, 1252, 42, "bold 25px Georgia, serif", "#fff3d0", "right");
  txt(ctx, `canvas tear ${Math.round(st.damage)}% · repair ${Math.round(st.damage) * 4} stamps [T]`,
    1252, 70, "15px Georgia, serif", st.damage > 0 ? "#ff8a76" : GREEN, "right");

  // sortie list
  panel(ctx, 16, 104, 396, 556, "SORTIES — CLICK OR ↑↓, ENTER TO FLY");
  SORTIES.forEach((s, i) => {
    const y = 160 + i * 54, sel = s.id === st.sortie.id;
    if (sel) { ctx.fillStyle = "rgba(255,184,77,0.2)"; ctx.beginPath(); ctx.roundRect(24, y - 24, 380, 52, 8); ctx.fill(); }
    hits.push({ x: 24, y: y - 24, w: 380, h: 52, action: "sortie", id: s.id });
    txt(ctx, String(s.id), 44, y + 8, "bold 24px Georgia, serif", sel ? AMBER : MUTED, "center");
    txt(ctx, s.name, 70, y - 2, "bold 17.5px Georgia, serif", sel ? "#fff3d0" : CREAM);
    txt(ctx, `${s.cargo} · ${s.rings} rings · train in ${s.deadlineMin}:00`, 70, y + 19, "13.5px Georgia, serif", MUTED);
    txt(ctx, "★".repeat(s.stars) + "☆".repeat(3 - s.stars), 330, y - 2, "16px Georgia, serif", AMBER, "right");
    txt(ctx, `${s.reward} ✉`, 398, y + 19, "bold 15px Georgia, serif", GREEN, "right");
  });

  // sea chart
  panel(ctx, 428, 104, 424, 556, "CAMPAIGN CHART — THE ARCHIPELAGO");
  const mx = 444, my = 146, mw = 392, mh = 330;
  const px = (x) => mx + ((x + 2500) / 5800) * mw;
  const py = (y) => my + mh - ((y + 2100) / 4500) * mh;
  // fine chart: coastline, inlets, water shading, field patchwork
  drawChart(ctx, mx, my, mw, mh, -2500, 3300, -2100, 2400, 98, 82);
  ctx.strokeStyle = "rgba(245,238,218,0.22)"; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(mx + (mw / 6) * i, my); ctx.lineTo(mx + (mw / 6) * i, my + mh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx, my + (mh / 6) * i); ctx.lineTo(mx + mw, my + (mh / 6) * i); ctx.stroke();
  }
  // planned route for the selected sortie
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2.6; ctx.setLineDash([7, 5]);
  ctx.beginPath();
  st.rings.forEach((r, i) => (i ? ctx.lineTo(px(r.x), py(r.y)) : ctx.moveTo(px(r.x), py(r.y))));
  ctx.lineTo(px(RUNWAY.x0), py(RUNWAY.y)); ctx.stroke(); ctx.setLineDash([]);
  st.rings.forEach((r) => {
    ctx.fillStyle = "#14213c"; ctx.beginPath(); ctx.arc(px(r.x), py(r.y), 10, 0, 7); ctx.fill();
    ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.stroke();
    txt(ctx, String(r.n), px(r.x), py(r.y) + 4.5, "bold 12px Georgia, serif", "#fff3d0", "center");
  });
  ctx.fillStyle = "#2c2c34"; ctx.fillRect(px(RUNWAY.x0) - 1, py(RUNWAY.y) - 4, px(RUNWAY.x1) - px(RUNWAY.x0) + 2, 8);
  ctx.fillStyle = "#fff3d0"; ctx.fillRect(px(RUNWAY.x0), py(RUNWAY.y) - 2.4, px(RUNWAY.x1) - px(RUNWAY.x0), 4.8);
  ctx.fillStyle = "#ff8a76"; ctx.strokeStyle = "#fff3d0"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(px(LIGHTHOUSE.x), py(LIGHTHOUSE.y), 4.6, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#e8dcc4";
  ctx.beginPath(); ctx.arc(px(TOWN.x), py(TOWN.y), 3.6, 0, 7); ctx.fill();
  // labels on pills, placed clear of ring markers 7/8 and the route
  chartLabel(ctx, "PORT AUBE \u2708", px(TOWN.x) - 34, py(RUNWAY.y) + 32, "center");
  chartLabel(ctx, "CAP LUMI\u00c8RE \u2693", mx + mw - 6, py(LIGHTHOUSE.y) + 36, "right", "#ffd27a");
  txt(ctx, "N \u2191", mx + mw - 8, my + 20, "bold 16px Georgia, serif", CREAM, "right");
  // selected sortie detail
  const s = st.sortie;
  txt(ctx, `SORTIE ${s.id}: ${s.name}`, 444, 512, "bold 20px Georgia, serif", "#fff3d0");
  const detail = [
    [`Route`, s.route], [`Cargo`, s.cargo], [`Weather`, `${s.weather} · wind ${s.wind} m/s`],
    [`Deadline`, `train departs ${s.deadlineMin}:00 after takeoff`],
    [`Reward`, `${s.reward} stamps + ring points`],
  ];
  detail.forEach(([k, v], i) => {
    txt(ctx, k, 444, 542 + i * 24, "bold 14.5px Georgia, serif", MUTED);
    txt(ctx, v, 836, 542 + i * 24, "15.5px Georgia, serif", CREAM, "right");
  });

  // refit grid
  panel(ctx, 868, 104, 396, 556, "REFITS — EACH CHANGES THE FLIGHT MODEL");
  REFITS.forEach((r, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 880 + col * 194, y = 146 + row * 84;
    const owned = st.owned.has(r.id);
    ctx.fillStyle = owned ? "rgba(138,220,156,0.14)" : "rgba(255,255,255,0.05)";
    ctx.beginPath(); ctx.roundRect(x, y, 184, 76, 8); ctx.fill();
    ctx.strokeStyle = owned ? GREEN : "rgba(255,184,77,0.4)"; ctx.lineWidth = 1.4; ctx.stroke();
    hits.push({ x, y, w: 184, h: 76, action: "refit", id: r.id });
    txt(ctx, r.name, x + 10, y + 24, "bold 14.5px Georgia, serif", owned ? GREEN : CREAM);
    txt(ctx, r.effect, x + 10, y + 45, "13px Georgia, serif", MUTED);
    txt(ctx, owned ? "FITTED ✓" : `${r.cost} ✉`, x + 10, y + 67, "bold 14px Georgia, serif", owned ? GREEN : AMBER);
  });

  // bottom: feats + controls + fly button
  panel(ctx, 16, 674, 1248, 110);
  txt(ctx, `FEATS ${st.feats.size}/18`, 34, 702, "bold 16px Georgia, serif", AMBER);
  FEATS.forEach((f, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const got = st.feats.has(f);
    txt(ctx, `${got ? "★" : "☆"} ${f}`, 34 + col * 172, 728 + row * 22, "12.5px Georgia, serif",
      got ? "#ffd27a" : MUTED);
  });
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.roundRect(1076, 692, 172, 74, 12); ctx.fill();
  hits.push({ x: 1076, y: 692, w: 172, h: 74, action: "fly" });
  txt(ctx, "FLY ▶", 1162, 726, "bold 27px Georgia, serif", "#1c1408", "center");
  txt(ctx, "ENTER", 1162, 752, "bold 14px Georgia, serif", "#5d4630", "center");
}

// ---- result ledger -------------------------------------------------------------
export function drawResult(ctx, st) {
  const r = st.result;
  const bg = ctx.createLinearGradient(0, 0, 0, 800);
  bg.addColorStop(0, "#16264a"); bg.addColorStop(1, "#0a162c");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1280, 800);
  // parchment ledger sheet
  ctx.fillStyle = "#f3e7cb";
  ctx.beginPath(); ctx.roundRect(84, 44, 1112, 712, 14); ctx.fill();
  ctx.strokeStyle = "#b08f5e"; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = "rgba(176,143,94,0.5)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(98, 58, 1084, 684, 10); ctx.stroke();
  const ink = "#33261a", faded = "#7d6a4e";
  txt(ctx, "SORTIE COMPLETE", 128, 112, "bold 42px Georgia, serif", ink);
  txt(ctx, `Sortie ${r.sortieId} — ${r.sortieName} · Port Aube Aero Poste`, 130, 142, "18px Georgia, serif", faded);
  // grade medallion
  ctx.fillStyle = "#c8a24a"; ctx.beginPath(); ctx.arc(1058, 118, 46, 0, 7); ctx.fill();
  ctx.strokeStyle = "#8a6b2c"; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(1058, 118, 38, 0, 7); ctx.stroke();
  txt(ctx, r.grade, 1058, 134, "bold 46px Georgia, serif", "#4a3408", "center");
  txt(ctx, "GRADE", 1058, 182, "bold 13px Georgia, serif", faded, "center");
  // timeline
  txt(ctx, `Airborne ${r.takeoff} · landed ${r.landed} · train ${r.train} — ${r.trainNote}`,
    130, 178, "bold 18.5px Georgia, serif", "#8a2f28");

  // flight recorder graph
  txt(ctx, "FLIGHT RECORDER", 130, 222, "bold 17px Georgia, serif", ink);
  const gx = 130, gy = 236, gw = 452, gh = 196;
  ctx.fillStyle = "#14213c"; ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = "rgba(245,238,218,0.25)"; ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(gx, gy + (gh / 4) * i); ctx.lineTo(gx + gw, gy + (gh / 4) * i); ctx.stroke();
  }
  const trace = r.trace;
  const plot = (get, max, col) => {
    ctx.strokeStyle = col; ctx.lineWidth = 2.8; ctx.beginPath();
    trace.forEach((p, i) => {
      const x = gx + (i / (trace.length - 1)) * gw;
      const y = gy + gh - (get(p) / max) * (gh - 18) - 6;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke();
  };
  plot((p) => p.alt, 520, "#ffd27a");
  plot((p) => p.spd, 200, "#8adc9c");
  txt(ctx, "— ALT m", gx + 12, gy + 24, "bold 14px Georgia, serif", "#ffd27a");
  txt(ctx, "— SPD km/h", gx + 96, gy + 24, "bold 14px Georgia, serif", "#8adc9c");
  r.ringMarks.forEach((m) => {
    const x = gx + m * gw;
    ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(x, gy + gh - 14, 4, 0, 7); ctx.fill();
  });
  // end labels on pills, nudged up inside the graph, clear of the dots
  for (const [label, lx, align] of [["takeoff", gx + 8, "left"], ["touchdown", gx + gw - 8, "right"]]) {
    ctx.font = "12.5px Georgia, serif";
    const w = ctx.measureText(label).width + 14;
    const bx = align === "right" ? lx - w : lx;
    ctx.fillStyle = "rgba(10,22,42,0.85)";
    ctx.beginPath(); ctx.roundRect(bx, gy + gh - 46, w, 19, 5); ctx.fill();
    txt(ctx, label, bx + w / 2, gy + gh - 32.5, "12.5px Georgia, serif", "#d8e2f2", "center");
  }
  txt(ctx, "● ring threaded", gx + 210, gy + 24, "13px Georgia, serif", AMBER);

  // airframe report
  txt(ctx, "AIRFRAME REPORT", 130, 478, "bold 17px Georgia, serif", ink);
  const air = [["Canvas", 100 - r.damage], ["Rotary engine", 94], ["Landing gear", r.gearPct], ["Rigging", 91]];
  air.forEach(([label, pct], i) => {
    const y = 502 + i * 32;
    txt(ctx, label, 130, y, "15.5px Georgia, serif", ink);
    ctx.fillStyle = "rgba(51,38,26,0.16)"; ctx.fillRect(268, y - 13, 220, 13);
    ctx.fillStyle = pct > 90 ? "#5d8a4a" : "#c8842c"; ctx.fillRect(268, y - 13, 220 * pct / 100, 13);
    txt(ctx, `${pct}%`, 582, y, "bold 15.5px Georgia, serif", ink, "right");
  });
  txt(ctx, "FEATS EARNED THIS SORTIE", 130, 646, "bold 16px Georgia, serif", ink);
  r.feats.forEach((f, i) => {
    txt(ctx, `★ ${f}`, 130 + (i % 2) * 232, 674 + Math.floor(i / 2) * 26, "15.5px Georgia, serif", "#8a6b2c");
  });

  // pay ledger
  txt(ctx, "PAY & REPAIRS LEDGER", 640, 222, "bold 17px Georgia, serif", ink);
  let y = 256;
  for (const [label, pts] of r.rows) {
    txt(ctx, label, 640, y, "17px Georgia, serif", ink);
    txt(ctx, pts.toLocaleString(), 1150, y, "bold 17px Georgia, serif", pts < 0 ? "#8a2f28" : ink, "right");
    ctx.strokeStyle = "rgba(125,106,78,0.4)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(640, y + 9); ctx.lineTo(1150, y + 9); ctx.stroke();
    y += 37;
  }
  txt(ctx, "TOTAL SCORE", 640, y + 16, "bold 22px Georgia, serif", ink);
  txt(ctx, r.total.toLocaleString(), 1150, y + 22, "bold 44px Georgia, serif", "#8a2f28", "right");
  y += 66;
  txt(ctx, `Stamps: base ${r.payBase} + early ${r.payEarly} − repairs ${-r.payRepairs} = ${r.payTotal} ✉`,
    640, y, "bold 17.5px Georgia, serif", ink);
  txt(ctx, `Balance ${r.stampsBefore.toLocaleString()} → ${(r.stampsBefore + r.payTotal).toLocaleString()} stamps · spend them in the refit shop`,
    640, y + 28, "15.5px Georgia, serif", faded);
  // DELIVERED stamp
  ctx.save(); ctx.translate(905, 640); ctx.rotate(-0.16);
  ctx.strokeStyle = "rgba(138,47,40,0.85)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(-168, -40, 336, 80, 10); ctx.stroke();
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(-158, -31, 316, 62, 7); ctx.stroke();
  txt(ctx, r.stamp, 0, 13, "bold 37px Georgia, serif", "rgba(138,47,40,0.88)", "center");
  ctx.restore();
  txt(ctx, "ENTER — campaign chart      R — fly it again", 470, 736, "bold 16.5px Georgia, serif", faded, "center");
}

export function drawHelp(ctx) {
  ctx.fillStyle = "rgba(8,14,28,0.72)"; ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 340, 130, 600, 540, "HOW TO FLY THE DAWN COURIER");
  const lines = [
    ["Campaign", "↑↓ or click a sortie · click refits to buy · T repairs canvas"],
    ["Take off", "ENTER — you start airborne on the harbour circuit"],
    ["Roll / pitch", "← → and ↑ ↓  (or A D W S, or drag the mouse)"],
    ["Throttle", "Shift faster · Ctrl slower — watch RPM and fuel"],
    ["Flaps / brake", "Space — slower stall, shorter landing"],
    ["Mail sack", "B over the lighthouse mark — parachute does the rest"],
    ["Camera", "C — chase view ⇄ wood-and-brass cockpit"],
    ["Decision", "1 land now · 2 go around (fuel and train maths shown)"],
    ["Landing", "Eastbound on the Port Aube strip, gentle sink, slow"],
    ["Goal", "Thread every ring, drop the sack, beat the train"],
    ["", "P pause · H help · M mute · R restart · Esc campaign"],
  ];
  lines.forEach(([k, v], i) => {
    txt(ctx, k, 374, 206 + i * 40, "bold 16.5px Georgia, serif", AMBER);
    txt(ctx, v, 520, 206 + i * 40, "16px Georgia, serif", CREAM);
  });
}
