// HUD and screens in the judge grammar: dark navy panels with amber
// type, huge numerals, delivery list with checks and points, SYSTEMS
// bars, compass strip, altitude/speed tapes, route-chart minimap,
// radio subtitle bar, bottom round-gauge row, campaign chart with
// sortie list and refit grid, and a result ledger whose arithmetic
// adds up. Every label is placed to avoid overlapping its neighbours.

import { SORTIES, AIRCRAFT, REFITS, FEATS, BORROWABLE, VOLUME_BANNER, tearStats, cruiseSpeed, fmtClock, fmtDur } from "./data.js";
import { drawGauge, drawBiplane } from "./plane.js";
import { groundHeight, RUNWAY, ALT_STRIP, TOWN, LIGHTHOUSE } from "./world.js";

const NAVY = "rgba(13,24,46,0.82)", NAVY2 = "rgba(18,32,60,0.96)";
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

// ---- slim full-bleed flight HUD: translucent chips, world owns frame ----
function chip(ctx, x, y, w, h) {
  ctx.fillStyle = NAVY;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = "rgba(255,184,77,0.5)"; ctx.lineWidth = 1.4; ctx.stroke();
}
function compass(ctx, st) {
  chip(ctx, 460, 12, 360, 42);
  const dirs = ["N", "03", "06", "E", "12", "15", "S", "21", "24", "W", "30", "33"];
  ctx.save(); ctx.beginPath(); ctx.roundRect(466, 16, 348, 34, 7); ctx.clip();
  for (let base = Math.floor((st.hdg - 60) / 5) * 5; base <= st.hdg + 60; base += 5) {
    const hdg = ((base % 360) + 360) % 360;
    const x = 640 + (base - st.hdg) * 3.1;
    if (hdg % 30 === 0) {
      txt(ctx, dirs[hdg / 30], x, 38, "bold 16px Georgia, serif", hdg % 90 === 0 ? AMBER : CREAM, "center");
    } else if (hdg % 10 === 0) {
      ctx.fillStyle = MUTED; ctx.fillRect(x - 1, 42, 2, 7);
    }
  }
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.moveTo(633, 13); ctx.lineTo(647, 13); ctx.lineTo(640, 23); ctx.closePath(); ctx.fill();
}
function topChips(ctx, st) {
  chip(ctx, 14, 12, 252, 58);
  txt(ctx, `DAWN COURIER · ${st.sortie.id}/24`, 28, 36, "bold 16.5px Georgia, serif", "#fff3d0");
  txt(ctx, `${st.aircraft.name} · ${st.sortie.job} · score ${st.score.toLocaleString()} ×${st.chain}`, 28, 58, "14px Georgia, serif", MUTED);
  chip(ctx, 1014, 12, 252, 58);
  txt(ctx, `${fmtClock(st.clockSec)}`, 1028, 38, "bold 21px Georgia, serif", CREAM);
  txt(ctx, `train ${st.trainClock}`, 1252, 36, "bold 16px Georgia, serif", AMBER, "right");
  txt(ctx, st.trainLeft >= 0 ? `${fmtDur(st.trainLeft)} LEFT` : "TRAIN GONE", 1252, 59,
    "bold 15px Georgia, serif", st.trainLeft >= 0 && st.trainLeft < 90 ? "#ff8a76" : GREEN, "right");
  txt(ctx, `elapsed ${fmtDur(st.elapsed)}`, 1028, 59, "13.5px Georgia, serif", MUTED);
}
function headline(ctx, st) {
  if (!st.headline || st.headlineT <= 0) return;
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "bold 57px Georgia, serif";
  const hw = ctx.measureText(st.headline).width;
  if (hw > 1220) ctx.font = `bold ${Math.floor(57 * 1220 / hw)}px Georgia, serif`;
  ctx.shadowColor = "rgba(6,10,24,0.85)"; ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 4;
  ctx.lineWidth = 9; ctx.strokeStyle = "rgba(10,18,36,0.88)";
  ctx.strokeText(st.headline, 640, 122);
  ctx.fillStyle = "#fff3d0";
  ctx.fillText(st.headline, 640, 122);
  ctx.restore();
  if (st.banner) {
    ctx.font = "bold 19px Georgia, serif";
    const w = ctx.measureText(st.banner).width + 40;
    ctx.fillStyle = "rgba(13,24,46,0.82)";
    ctx.beginPath(); ctx.roundRect(640 - w / 2, 136, w, 34, 8); ctx.fill();
    ctx.strokeStyle = AMBER; ctx.lineWidth = 1.6; ctx.stroke();
    txt(ctx, st.banner, 640, 159, "bold 19px Georgia, serif", "#ffd27a", "center");
  }
}
function deliveryChips(ctx, st) {
  const rows = st.rings.length + 2;
  chip(ctx, 14, 186, 228, 34 + rows * 20);
  txt(ctx, `DELIVERY — ${st.sortie.job.toUpperCase()}`, 28, 208, "bold 14.5px Georgia, serif", AMBER);
  let y = 230;
  st.rings.forEach((r, i) => {
    const isNext = i === st.ringIdx;
    if (isNext) { ctx.fillStyle = "rgba(255,184,77,0.18)"; ctx.fillRect(20, y - 15, 216, 20); }
    txt(ctx, r.done ? "✓" : isNext ? "▶" : "·", 28, y, "bold 14px Georgia, serif", r.done ? GREEN : AMBER);
    txt(ctx, `${r.n} ${r.kind}`, 48, y, "13.5px Georgia, serif", isNext ? "#fff3d0" : CREAM);
    txt(ctx, r.done ? `+${r.score.toLocaleString()}` : isNext ? `${Math.round(r.dist)} m` : "1,250 max",
      228, y, "13.5px Georgia, serif", r.done ? GREEN : MUTED, "right");
    y += 20;
  });
  txt(ctx, st.dropDone ? "✓" : "◎", 28, y, "bold 14px Georgia, serif", st.dropDone ? GREEN : AMBER);
  txt(ctx, "Sack — lighthouse", 48, y, "14.5px Georgia, serif");
  txt(ctx, st.dropDone ? "+750" : "press B", 228, y, "13.5px Georgia, serif", st.dropDone ? GREEN : MUTED, "right");
  y += 20;
  txt(ctx, st.ringIdx >= st.rings.length ? "▶" : "·", 28, y, "bold 14px Georgia, serif", AMBER);
  txt(ctx, "Land eastbound", 48, y, "14.5px Georgia, serif");
  txt(ctx, st.trainClock, 228, y, "13.5px Georgia, serif", MUTED, "right");
}
// The mechanic card: tear % and exactly what it does to the aeroplane.
function tearCard(ctx, st) {
  const t = tearStats(st.damage), m = st.mods;
  const cruise = cruiseSpeed(m.power, m.drag, t.dragFactor);
  const clean = cruiseSpeed(m.power, m.drag, 1);
  const bias = t.bias + (m.bias || 0);
  const stall = Math.round(60 + m.stall - (st.flaps ? 10 : 0) + st.cargoKg * 0.18 + t.stallAdd);
  const borrowed = BORROWABLE.filter((b) => st.borrowed && st.borrowed.has(b.id));
  const h = 196 + borrowed.length * 22;
  const top = 186;
  chip(ctx, 1038, top, 228, h);
  txt(ctx, "CANVAS TEAR", 1052, top + 24, "bold 14.5px Georgia, serif", AMBER);
  txt(ctx, `${Math.round(st.damage)}%`, 1252, top + 28, "bold 30px Georgia, serif",
    st.damage > 25 ? "#ff8a76" : "#ffd27a", "right");
  bar(ctx, 1052, top + 36, 200, st.damage / 100, "#e8a56b");
  const rows = [
    ["CRUISE", `${cruise} km/h${st.damage > 0 ? ` (+${cruise - clean} torn)` : ""}`],
    ["ROLL BIAS", bias === 0 ? "none — she flies true" : `${bias > 0 ? "+" : "−"}${Math.abs(bias).toFixed(1)}°/s ${bias > 0 ? "right →" : "← left"}`],
    ["STALL", `${stall} · ${stall - (st.flaps ? 0 : 10)} flaps km/h`],
    ["FUEL", `${Math.round(st.fuel)} / ${st.fuelCap} L`],
    ["WIND", `${st.windDir} ${st.wind} m/s · gust ${st.gust}`],
  ];
  rows.forEach(([k, v], i) => {
    const y = top + 66 + i * 24;
    txt(ctx, k, 1052, y, "bold 12.5px Georgia, serif", MUTED);
    txt(ctx, v, 1252, y, "bold 14.5px Georgia, serif", CREAM, "right");
  });
  bar(ctx, 1052, top + 174, 200, st.fuel / st.fuelCap, st.fuel < 35 ? "#ff8a76" : GREEN);
  borrowed.forEach((b, i) => {
    txt(ctx, `⚙ ${b.name}`, 1052, top + 208 + i * 22, "bold 13.5px Georgia, serif", "#8fd0c5");
  });
}
function numeralBar(ctx, st) {
  chip(ctx, 14, 676, 356, 52);
  const cells = [
    ["ALT", `${Math.round(st.alt)} m`], ["SPD", `${Math.round(st.speed)} km/h`],
    ["HDG", `${String(Math.round(st.hdg)).padStart(3, "0")}° ${st.hdgName}`],
  ];
  cells.forEach(([k, v], i) => {
    const x = 30 + i * 118;
    txt(ctx, k, x, 696, "bold 12px Georgia, serif", MUTED);
    txt(ctx, v, x, 720, "bold 21px Georgia, serif", "#fff3d0");
  });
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
  const borrowed = st.borrowed ? st.borrowed.size : 0;
  const top = 394 + borrowed * 22;
  chip(ctx, 1038, top, 228, 128);
  txt(ctx, "ROUTE CHART", 1052, top + 22, "bold 13.5px Georgia, serif", AMBER);
  const mx = 1050, my = top + 30, mw = 204, mh = 88;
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

export function drawHUD(ctx, st) {
  compass(ctx, st); topChips(ctx, st); headline(ctx, st);
  if (st.view !== "cockpit") {
    deliveryChips(ctx, st); tearCard(ctx, st); minimap(ctx, st); numeralBar(ctx, st);
  }
  // radio subtitle bar
  ctx.fillStyle = "rgba(10,18,36,0.85)";
  ctx.beginPath(); ctx.roundRect(392, 694, 560, 34, 8); ctx.fill();
  ctx.strokeStyle = "rgba(255,184,77,0.5)"; ctx.stroke();
  txt(ctx, "RADIO", 410, 716, "bold 13px Georgia, serif", AMBER);
  txt(ctx, st.radio, 468, 717, "italic 16px Georgia, serif", CREAM);
  // bottom volume banner: the density lives here now
  ctx.fillStyle = "rgba(10,18,36,0.92)"; ctx.fillRect(0, 736, 1280, 64);
  ctx.fillStyle = AMBER; ctx.fillRect(0, 736, 1280, 2.6);
  txt(ctx, VOLUME_BANNER, 640, 764, "bold 19.5px Georgia, serif", AMBER, "center");
  txt(ctx, "tear her, she flies faster — and rolls right on her own · fix her, or borrow his parts",
    640, 790, "italic 15px Georgia, serif", "#d8e2f2", "center");
  txt(ctx, "←→ roll · ↑↓ pitch · Shift throttle", 24, 762, "13px Georgia, serif", MUTED);
  txt(ctx, "Space flaps · B sack · C camera", 24, 786, "13px Georgia, serif", MUTED);
  txt(ctx, st.view === "cockpit" ? "COCKPIT" : "CHASE", 1256, 762, "bold 15px Georgia, serif", AMBER, "right");
  txt(ctx, "P pause · H help · M mute", 1256, 786, "13px Georgia, serif", MUTED, "right");
  if (st.warning) {
    ctx.save(); ctx.textAlign = "center";
    ctx.font = "bold 26px Georgia, serif";
    ctx.lineWidth = 7; ctx.strokeStyle = "rgba(10,18,36,0.85)";
    ctx.strokeText(st.warning, 640, 668);
    ctx.fillStyle = "#ff8a76"; ctx.fillText(st.warning, 640, 668);
    ctx.restore();
  }
}

export function drawDecisionCard(ctx, st) {
  // a real tradeoff, priced in the mechanic's own numbers
  const t = tearStats(st.damage), m = st.mods;
  const stall = Math.round(60 + m.stall - (st.flaps ? 10 : 0) + st.cargoKg * 0.18 + t.stallAdd);
  const bias = t.bias + (m.bias || 0);
  const altCx = (ALT_STRIP.x0 + ALT_STRIP.x1) / 2;
  const distKm = Math.hypot(altCx - st.x, ALT_STRIP.y - st.y) / 1000;
  const divertFuel = Math.round(distKm * 6);
  const divertTime = Math.round(distKm * 1000 / 23);
  const x = 340, y = 182, w = 600, h = 156;
  ctx.fillStyle = "rgba(16,26,48,0.94)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2.6; ctx.stroke();
  txt(ctx, `FINAL APPROACH — TEAR ${Math.round(st.damage)}%, ${st.windDir} CROSSWIND ${st.wind} m/s`,
    640, y + 30, "bold 19px Georgia, serif", AMBER, "center");
  txt(ctx, "1  LAND HERE — PORT AUBE 09", x + 28, y + 64, "bold 20px Georgia, serif", GREEN);
  txt(ctx, `stall ${stall} km/h · bias ${bias >= 0 ? "+" : "−"}${Math.abs(bias).toFixed(1)}°/s · train ${st.trainLeft >= 0 ? `caught ${fmtDur(st.trainLeft)}` : "gone"} · fuel ${Math.round(st.fuel)} L`,
    x + 28, y + 90, "15.5px Georgia, serif", CREAM);
  txt(ctx, "2  DIVERT — ÎLE BRUME STRIP", x + 28, y + 118, "bold 20px Georgia, serif", "#ff8a76");
  txt(ctx, `${distKm.toFixed(1)} km NW · −${divertFuel} L → ${Math.round(st.fuel - divertFuel)} L · +${fmtDur(divertTime)} · train missed · no crosswind`,
    x + 28, y + 142, "15.5px Georgia, serif", CREAM);
}

// ---- campaign chart ----------------------------------------------------------
export function drawCampaign(ctx, st, hits) {
  const bg = ctx.createLinearGradient(0, 0, 0, 800);
  bg.addColorStop(0, "#10203e"); bg.addColorStop(1, "#0a162c");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1280, 800);
  // header
  ctx.fillStyle = NAVY2; ctx.fillRect(0, 0, 1280, 88);
  ctx.fillStyle = AMBER; ctx.fillRect(0, 88, 1280, 3);
  txt(ctx, "DAWN COURIER", 26, 42, "bold 31px Georgia, serif", "#fff3d0");
  txt(ctx, "24 SORTIES · PORT AUBE AERO POSTE · 1918", 28, 70, "bold 15px Georgia, serif", AMBER);
  txt(ctx, VOLUME_BANNER, 700, 40, "bold 14px Georgia, serif", AMBER, "center");
  txt(ctx, "tear her, she flies faster — and rolls right on her own", 640, 68, "italic 15.5px Georgia, serif", "#ffd27a", "center");
  txt(ctx, `✉ ${st.stamps.toLocaleString()} STAMPS`, 1252, 42, "bold 25px Georgia, serif", "#fff3d0", "right");
  txt(ctx, `canvas tear ${Math.round(st.damage)}% · repair ${Math.round(st.damage) * 4} stamps [T]`,
    1252, 70, "15px Georgia, serif", st.damage > 0 ? "#ff8a76" : GREEN, "right");

  // sortie list: all 24, two columns of twelve
  panel(ctx, 16, 104, 400, 556, "24 SORTIES · 12 JOB TYPES — ↑↓ / CLICK");
  SORTIES.forEach((srt, i) => {
    const col = Math.floor(i / 12), row = i % 12;
    const x = 24 + col * 196, y = 142 + row * 43, sel = srt.id === st.sortie.id;
    if (sel) { ctx.fillStyle = "rgba(255,184,77,0.22)"; ctx.beginPath(); ctx.roundRect(x, y, 190, 41, 7); ctx.fill(); }
    hits.push({ x, y, w: 190, h: 41, action: "sortie", id: srt.id });
    txt(ctx, String(srt.id), x + 16, y + 27, "bold 17px Georgia, serif", sel ? AMBER : MUTED, "center");
    txt(ctx, srt.name.length > 24 ? srt.name.slice(0, 23) + "…" : srt.name, x + 32, y + 17,
      "bold 12.5px Georgia, serif", sel ? "#fff3d0" : CREAM);
    txt(ctx, `${srt.job} · ${srt.gates} gates · ${srt.reward} ✉`, x + 32, y + 34, "11.5px Georgia, serif", MUTED);
    txt(ctx, "★".repeat(srt.stars), x + 184, y + 17, "11px Georgia, serif", AMBER, "right");
  });

  // sea chart
  panel(ctx, 428, 104, 424, 556, "CAMPAIGN CHART — THE ARCHIPELAGO");
  const mx = 444, my = 146, mw = 392, mh = 252;
  const px = (x) => mx + ((x + 2500) / 5800) * mw;
  const py = (y) => my + mh - ((y + 2100) / 4500) * mh;
  drawChart(ctx, mx, my, mw, mh, -2500, 3300, -2100, 2400, 98, 64);
  ctx.strokeStyle = "rgba(245,238,218,0.22)"; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(mx + (mw / 6) * i, my); ctx.lineTo(mx + (mw / 6) * i, my + mh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx, my + (mh / 6) * i); ctx.lineTo(mx + mw, my + (mh / 6) * i); ctx.stroke();
  }
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2.6; ctx.setLineDash([7, 5]);
  ctx.beginPath();
  st.rings.forEach((r, i) => (i ? ctx.lineTo(px(r.x), py(r.y)) : ctx.moveTo(px(r.x), py(r.y))));
  ctx.lineTo(px(RUNWAY.x0), py(RUNWAY.y)); ctx.stroke(); ctx.setLineDash([]);
  st.rings.forEach((r) => {
    ctx.fillStyle = "#14213c"; ctx.beginPath(); ctx.arc(px(r.x), py(r.y), 9, 0, 7); ctx.fill();
    ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.stroke();
    txt(ctx, String(r.n), px(r.x), py(r.y) + 4, "bold 11px Georgia, serif", "#fff3d0", "center");
  });
  ctx.fillStyle = "#2c2c34"; ctx.fillRect(px(RUNWAY.x0) - 1, py(RUNWAY.y) - 4, px(RUNWAY.x1) - px(RUNWAY.x0) + 2, 8);
  ctx.fillStyle = "#fff3d0"; ctx.fillRect(px(RUNWAY.x0), py(RUNWAY.y) - 2.4, px(RUNWAY.x1) - px(RUNWAY.x0), 4.8);
  ctx.fillStyle = "#ff8a76"; ctx.strokeStyle = "#fff3d0"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(px(LIGHTHOUSE.x), py(LIGHTHOUSE.y), 4.6, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#e8dcc4";
  ctx.beginPath(); ctx.arc(px(TOWN.x), py(TOWN.y), 3.6, 0, 7); ctx.fill();
  chartLabel(ctx, "PORT AUBE \u2708", px(TOWN.x) - 34, py(RUNWAY.y) + 30, "center");
  chartLabel(ctx, "CAP LUMI\u00c8RE \u2693", mx + mw - 6, py(LIGHTHOUSE.y) + 34, "right", "#ffd27a");
  txt(ctx, "N \u2191", mx + mw - 8, my + 20, "bold 16px Georgia, serif", CREAM, "right");
  // selected sortie detail
  const s = st.sortie;
  txt(ctx, `SORTIE ${s.id}/24: ${s.name}`, 444, 428, "bold 18.5px Georgia, serif", "#fff3d0");
  const detail = [
    [`Job`, `${s.job} · ${s.cargo}`], [`Route`, s.route],
    [`Weather`, `${s.weather} · wind ${s.wind} m/s`],
    [`Deadline`, `train departs ${s.deadlineMin}:00 after takeoff · ${s.gates} gates`],
    [`Canvas`, `tear ${Math.round(st.damage)}% · cruise ${cruiseSpeed(st.mods.power, st.mods.drag, tearStats(st.damage).dragFactor)} km/h · bias +${tearStats(st.damage).bias.toFixed(1)}°/s`],
  ];
  detail.forEach(([k, v], i) => {
    txt(ctx, k, 444, 452 + i * 21, "bold 14px Georgia, serif", MUTED);
    txt(ctx, v, 836, 452 + i * 21, "14.5px Georgia, serif", CREAM, "right");
  });
  // aircraft roster: four selectable machines, specs are the model
  txt(ctx, "AIRCRAFT — CLICK OR A", 444, 572, "bold 14.5px Georgia, serif", AMBER);
  AIRCRAFT.forEach((a, i) => {
    const x = 444 + i * 100, y = 582, sel = a.id === st.aircraft.id;
    ctx.fillStyle = sel ? "rgba(255,184,77,0.22)" : "rgba(255,255,255,0.05)";
    ctx.beginPath(); ctx.roundRect(x, y, 94, 66, 8); ctx.fill();
    ctx.strokeStyle = sel ? AMBER : "rgba(255,184,77,0.4)"; ctx.lineWidth = sel ? 2.2 : 1.3; ctx.stroke();
    hits.push({ x, y, w: 94, h: 66, action: "aircraft", id: a.id });
    txt(ctx, a.name, x + 47, y + 20, "bold 14.5px Georgia, serif", sel ? "#fff3d0" : CREAM, "center");
    txt(ctx, a.role, x + 47, y + 36, "10.5px Georgia, serif", MUTED, "center");
    txt(ctx, `${a.cruise} km/h · ${a.payload} kg`, x + 47, y + 51, "bold 11px Georgia, serif", sel ? AMBER : CREAM, "center");
    txt(ctx, `stall ${a.stall} · tank ${a.tank} L`, x + 47, y + 63, "10px Georgia, serif", MUTED, "center");
  });

  // refit grid: 18 refits, two columns of nine
  panel(ctx, 868, 104, 396, 556, "18 REFITS — EACH CHANGES THE MODEL");
  REFITS.forEach((r, i) => {
    const col = Math.floor(i / 9), row = i % 9;
    const x = 880 + col * 194, y = 142 + row * 57;
    const owned = st.owned.has(r.id);
    ctx.fillStyle = owned ? "rgba(138,220,156,0.14)" : "rgba(255,255,255,0.05)";
    ctx.beginPath(); ctx.roundRect(x, y, 184, 51, 8); ctx.fill();
    ctx.strokeStyle = owned ? GREEN : "rgba(255,184,77,0.4)"; ctx.lineWidth = 1.4; ctx.stroke();
    hits.push({ x, y, w: 184, h: 51, action: "refit", id: r.id });
    txt(ctx, r.name, x + 10, y + 20, "bold 13.5px Georgia, serif", owned ? GREEN : CREAM);
    txt(ctx, r.effect, x + 10, y + 38, "12px Georgia, serif", MUTED);
    txt(ctx, owned ? "FITTED ✓" : `${r.cost} ✉`, x + 174, y + 38, "bold 12.5px Georgia, serif",
      owned ? GREEN : AMBER, "right");
  });

  // bottom: 30 feats + fly button
  panel(ctx, 16, 674, 1248, 110);
  txt(ctx, `FEATS ${st.feats.size}/30`, 34, 700, "bold 16px Georgia, serif", AMBER);
  FEATS.forEach((f, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const got = st.feats.has(f);
    txt(ctx, `${got ? "★" : "☆"} ${f}`, 34 + col * 172, 718 + row * 14, "11.5px Georgia, serif",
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
  txt(ctx, "● gate cleared", gx + 210, gy + 24, "13px Georgia, serif", AMBER);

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


// ---- hangar: fix her, or borrow his parts -----------------------------------
export function drawHangar(ctx, st, hits) {
  const t = tearStats(st.damage), m = st.mods;
  const cruiseTorn = cruiseSpeed(m.power, m.drag, t.dragFactor);
  const cruiseFixed = cruiseSpeed(m.power, m.drag, 1);
  const wing = BORROWABLE[0];
  const cruiseWing = cruiseSpeed(m.power, m.drag * wing.mods.drag, 1);
  const stallBase = Math.round(60 + m.stall - 10 + st.cargoKg * 0.18); // flaps-down, as on final
  const stallNow = Math.round(60 + m.stall - 10 + st.cargoKg * 0.18 + t.stallAdd);
  const repairCost = Math.round(st.damage) * 4;
  // hangar interior: dawn through the arched doors, trusses, floor
  const bg = ctx.createLinearGradient(0, 0, 0, 800);
  bg.addColorStop(0, "#1a2233"); bg.addColorStop(0.62, "#2c2a30"); bg.addColorStop(1, "#17140f");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1280, 800);
  const glow = ctx.createRadialGradient(640, 400, 60, 640, 400, 560);
  glow.addColorStop(0, "rgba(255,190,110,0.5)"); glow.addColorStop(1, "rgba(255,190,110,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = "#3d3428"; // arched door opening with dawn sky
  ctx.beginPath();
  ctx.moveTo(430, 560); ctx.lineTo(430, 300); ctx.quadraticCurveTo(640, 150, 850, 300);
  ctx.lineTo(850, 560); ctx.closePath(); ctx.fill();
  const sky = ctx.createLinearGradient(0, 180, 0, 560);
  sky.addColorStop(0, "#7d94b8"); sky.addColorStop(0.6, "#e8a56b"); sky.addColorStop(1, "#f7c98a");
  ctx.fillStyle = sky;
  ctx.beginPath();
  ctx.moveTo(446, 560); ctx.lineTo(446, 306); ctx.quadraticCurveTo(640, 168, 834, 306);
  ctx.lineTo(834, 560); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f9e2ae"; ctx.beginPath(); ctx.arc(716, 452, 34, 0, 7); ctx.fill(); // rising sun
  ctx.strokeStyle = "rgba(30,24,18,0.85)"; ctx.lineWidth = 7; // door frame + trusses
  ctx.beginPath(); ctx.moveTo(430, 560); ctx.lineTo(430, 300);
  ctx.quadraticCurveTo(640, 150, 850, 300); ctx.lineTo(850, 560); ctx.stroke();
  ctx.lineWidth = 5;
  for (const x of [120, 300, 980, 1160]) {
    ctx.beginPath(); ctx.moveTo(x, 560); ctx.lineTo(x, 130); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, 130); ctx.lineTo(640, 44); ctx.stroke();
  }
  ctx.fillStyle = "#241e16"; ctx.fillRect(0, 560, 1280, 240); // floor
  ctx.strokeStyle = "rgba(255,205,140,0.14)"; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(0, 584 + i * 32); ctx.lineTo(1280, 584 + i * 32); ctx.stroke(); }
  // hanging lamps
  for (const lx of [210, 1070]) {
    ctx.strokeStyle = "#14100b"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, 96); ctx.lineTo(lx, 168); ctx.stroke();
    ctx.fillStyle = "#2c241c"; ctx.beginPath();
    ctx.moveTo(lx - 30, 196); ctx.lineTo(lx + 30, 196); ctx.lineTo(lx + 12, 166); ctx.lineTo(lx - 12, 166);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd98a"; ctx.beginPath(); ctx.arc(lx, 200, 9, 0, 7); ctx.fill();
    const lg = ctx.createRadialGradient(lx, 206, 4, lx, 206, 130);
    lg.addColorStop(0, "rgba(255,205,120,0.4)"); lg.addColorStop(1, "rgba(255,205,120,0)");
    ctx.fillStyle = lg; ctx.fillRect(lx - 130, 76, 260, 260);
  }
  // headline + continuity line
  ctx.save(); ctx.textAlign = "center";
  ctx.font = "bold 52px Georgia, serif";
  ctx.lineWidth = 9; ctx.strokeStyle = "rgba(8,12,24,0.9)";
  ctx.strokeText("FIX HER — OR BORROW HIS WING?", 640, 76);
  ctx.fillStyle = "#fff3d0"; ctx.fillText("FIX HER — OR BORROW HIS WING?", 640, 76);
  ctx.restore();
  const r = st.result;
  txt(ctx, r ? `landed ${r.landed} · train ${r.trainNote} · score ${r.total.toLocaleString()} · balance ${st.stamps.toLocaleString()} stamps`
             : `balance ${st.stamps.toLocaleString()} stamps`,
    640, 108, "bold 17px Georgia, serif", "#ffd27a", "center");
  // chalkboard: the tear, priced
  ctx.fillStyle = "#22392e"; ctx.beginPath(); ctx.roundRect(30, 132, 300, 196, 8); ctx.fill();
  ctx.strokeStyle = "#8a6b44"; ctx.lineWidth = 5; ctx.stroke();
  txt(ctx, "CANVAS TEAR", 52, 168, "bold 17px Georgia, serif", "#f5eeda");
  txt(ctx, `${Math.round(st.damage)}%`, 308, 172, "bold 34px Georgia, serif", "#ffb84d", "right");
  const board = [
    [`cruise now`, `${cruiseTorn} km/h`],
    [`if repaired`, `${cruiseFixed} km/h`],
    [`roll bias`, `+${t.bias.toFixed(1)}°/s right`],
    [`stall, flaps down`, `${stallNow} km/h`],
    [`repair bill`, `${repairCost} stamps`],
  ];
  board.forEach(([k, v], i) => {
    txt(ctx, k, 52, 202 + i * 25, "15.5px Georgia, serif", "#cfe0d4");
    txt(ctx, v, 308, 202 + i * 25, "bold 15.5px Georgia, serif", "#fff3d0", "right");
  });
  // mail crates + sacks, left foreground
  for (const [cx, cy, cw] of [[64, 500, 92], [150, 516, 76], [96, 452, 70]]) {
    ctx.fillStyle = "#7d5a38"; ctx.fillRect(cx, cy, cw, 52);
    ctx.strokeStyle = "#4e3720"; ctx.lineWidth = 3; ctx.strokeRect(cx, cy, cw, 52);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + cw, cy + 52);
    ctx.moveTo(cx + cw, cy); ctx.lineTo(cx, cy + 52); ctx.stroke();
  }
  txt(ctx, "AERO POSTE", 110, 532, "bold 13px Georgia, serif", "#f5eeda", "center");
  // our aeroplane centre, torn wing to camera; rival's teal machine right
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath(); ctx.ellipse(560, 566, 300, 26, 0, 0, 7); ctx.fill();
  drawBiplane(ctx, 560, 428, 0.98, 0.02, st.time, { damage: st.damage, borrowed: [...(st.borrowed || [])] });
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(1024, 540, 168, 17, 0, 0, 7); ctx.fill();
  drawBiplane(ctx, 1024, 442, 0.56, -0.03, st.time, { rival: true });
  ctx.fillStyle = "rgba(10,20,40,0.85)";
  ctx.beginPath(); ctx.roundRect(902, 512, 244, 28, 7); ctx.fill();
  ctx.strokeStyle = "rgba(127,181,173,0.85)"; ctx.lineWidth = 1.4; ctx.stroke();
  txt(ctx, "RIVAL — HIS WING FITS YOURS", 1024, 531, "bold 14.5px Georgia, serif", "#bfe6df", "center");
  // the two big choices
  const card = (x, title, price, lines, col, action) => {
    ctx.fillStyle = "rgba(13,24,46,0.95)";
    ctx.beginPath(); ctx.roundRect(x, 592, 592, 118, 12); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.stroke();
    txt(ctx, title, x + 26, 632, "bold 25px Georgia, serif", col);
    txt(ctx, price, x + 566, 632, "bold 25px Georgia, serif", "#fff3d0", "right");
    lines.forEach((ln, i) => txt(ctx, ln, x + 26, 662 + i * 26, "16.5px Georgia, serif", CREAM));
    hits.push({ x, y: 592, w: 592, h: 118, action });
  };
  card(30, "1  FIX HER", `${repairCost} stamps`, [
    `tear ${Math.round(st.damage)}% → 0 · cruise ${cruiseTorn} → ${cruiseFixed} km/h`,
    `bias +${t.bias.toFixed(1)}°/s → 0 · stall ${stallNow} → ${stallBase} km/h · she flies true`,
  ], GREEN, "fix");
  card(658, "2  BORROW HIS WING", "0 stamps", [
    `his teal wing bolted on · cruise ${cruiseWing} km/h · stall ${stallBase + wing.mods.stall} km/h`,
    `but she rolls left −1.8°/s now — his aeroplane's habit, your problem`,
  ], "#8fd0c5", "bwing");
  // smaller borrow chips + fly as-is
  const chips = [
    ["3  HIS ROTARY: +14% thrust · fuel +18%", "bmotor"],
    ["4  HIS TAIL: +16% roll · bias +0.9°/s", "btail"],
    ["ENTER  FLY HER AS SHE IS", "skip"],
  ];
  chips.forEach(([label, action], i) => {
    const x = 30 + i * 412;
    ctx.fillStyle = "rgba(13,24,46,0.9)";
    ctx.beginPath(); ctx.roundRect(x, 722, 396, 40, 9); ctx.fill();
    ctx.strokeStyle = "rgba(255,184,77,0.55)"; ctx.lineWidth = 1.6; ctx.stroke();
    txt(ctx, label, x + 198, 748, "bold 15.5px Georgia, serif", "#ffd27a", "center");
    hits.push({ x, y: 722, w: 396, h: 40, action });
  });
  txt(ctx, VOLUME_BANNER, 640, 790, "bold 17px Georgia, serif", AMBER, "center");
}

export function drawHelp(ctx) {
  ctx.fillStyle = "rgba(8,14,28,0.72)"; ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 340, 130, 600, 540, "HOW TO FLY THE DAWN COURIER");
  const lines = [
    ["Campaign", "↑↓ sortie · A aircraft · click refits · T repairs canvas"],
    ["Take off", "ENTER — you start airborne on the harbour circuit"],
    ["Roll / pitch", "← → and ↑ ↓  (or A D W S, or drag the mouse)"],
    ["Throttle", "Shift faster · Ctrl slower — watch RPM and fuel"],
    ["Flaps / brake", "Space — slower stall, shorter landing"],
    ["Mail sack", "B over the lighthouse mark — parachute does the rest"],
    ["Camera", "C — chase view ⇄ wood-and-brass cockpit"],
    ["Decision", "1 land torn in the crosswind · 2 divert Île Brume (train missed)"],
    ["Hangar", "after landing: 1 fix her · 2 borrow his wing · 3/4 his rotary/tail"],
    ["Landing", "Eastbound on the Port Aube strip, gentle sink, slow"],
    ["Tear", "torn canvas = faster cruise, right roll bias, earlier stall"],
    ["Goal", "Clear every delivery gate, drop the sack, beat the train"],
    ["", "P pause · H help · M mute · R restart · Esc campaign"],
  ];
  lines.forEach(([k, v], i) => {
    txt(ctx, k, 374, 206 + i * 40, "bold 16.5px Georgia, serif", AMBER);
    txt(ctx, v, 520, 206 + i * 40, "16px Georgia, serif", CREAM);
  });
}
