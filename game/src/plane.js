// The aircraft and flight objects, drawn as detailed vector art:
// a diagonal-rear 1918 mail biplane (linen wings with ribbing, struts
// and rigging, prop blur, pilot with fluttering scarf, mail sacks,
// tricolour fin, canvas tear), a wood-and-brass cockpit, golden rings,
// observation balloon, thermals and the parachute mail sack.

import { project, groundHeight } from "./world.js";

function roundel(ctx, x, y, r) {
  for (const [rr, col] of [[r, "#2c4a8a"], [r * 0.66, "#f2ead8"], [r * 0.36, "#b23a30"]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill();
  }
}

function wing(ctx, cx, cy, span, chord, colTop, colBot, time) {
  const g = ctx.createLinearGradient(0, cy - chord / 2, 0, cy + chord / 2);
  g.addColorStop(0, colTop); g.addColorStop(1, colBot);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - span / 2 + 18, cy - chord / 2);
  ctx.lineTo(cx + span / 2 - 18, cy - chord / 2);
  ctx.quadraticCurveTo(cx + span / 2 + 8, cy, cx + span / 2 - 18, cy + chord / 2);
  ctx.lineTo(cx - span / 2 + 18, cy + chord / 2);
  ctx.quadraticCurveTo(cx - span / 2 - 8, cy, cx - span / 2 + 18, cy - chord / 2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,205,140,0.9)"; ctx.lineWidth = 2.4; // dawn rim light
  ctx.beginPath(); ctx.moveTo(cx - span / 2 + 18, cy - chord / 2);
  ctx.lineTo(cx + span / 2 - 18, cy - chord / 2); ctx.stroke();
  // canvas ribbing + aileron hinge
  ctx.strokeStyle = "rgba(120,96,64,0.4)"; ctx.lineWidth = 1.4;
  for (let x = -span / 2 + 30; x < span / 2 - 20; x += 27) {
    ctx.beginPath(); ctx.moveTo(cx + x, cy - chord / 2 + 3);
    ctx.lineTo(cx + x + 4, cy + chord / 2 - 3); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(90,70,46,0.55)";
  ctx.beginPath(); ctx.moveTo(cx - span / 2 + 26, cy + chord * 0.22);
  ctx.lineTo(cx + span / 2 - 26, cy + chord * 0.22); ctx.stroke();
}

export function drawBiplane(ctx, x, y, s, bank, time, opts = {}) {
  const rival = opts.rival;
  const linen = rival ? ["#7fb5ad", "#4d7d78"] : ["#f0dfba", "#c9ab7c"];
  const linenLo = rival ? ["#6ba39b", "#40665f"] : ["#e2cda2", "#b08f5e"];
  ctx.save(); ctx.translate(x, y); ctx.rotate(bank); ctx.scale(s, s);
  // exhaust haze trailing from the rotary
  for (let i = 0; i < 6; i++) {
    const t = ((time * 1.6 + i / 6) % 1);
    ctx.fillStyle = `rgba(210,200,190,${0.2 * (1 - t)})`;
    ctx.beginPath();
    ctx.ellipse(16 + t * 60, -96 + t * 130, 9 + t * 26, 6 + t * 15, 0.4, 0, 7); ctx.fill();
  }
  const borrowed = opts.borrowed || [];
  // lower wing (nearer, shorter), then tailplane
  wing(ctx, 0, 56, 528, 46, linenLo[0], linenLo[1], time);
  roundel(ctx, -196, 56, 21); roundel(ctx, 196, 56, 21);
  wing(ctx, 0, 152, 252, 34, linenLo[0], linenLo[1], time);
  if (borrowed.includes("btail")) { // rival's teal tailplane, bolted on
    wing(ctx, 0, 152, 252, 34, "#7fb5ad", "#4d7d78", time);
    ctx.fillStyle = "#2c4a44"; ctx.font = "bold 13px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText("HIS", 72, 157);
  }
  // fuselage: nose far and small, tail near the camera
  const fg = ctx.createLinearGradient(-30, 0, 30, 0);
  fg.addColorStop(0, rival ? "#3c5f5a" : "#8a6b44");
  fg.addColorStop(0.45, rival ? "#5d8a82" : "#c8a26c");
  fg.addColorStop(1, rival ? "#79a89f" : "#e6c98f");
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-17, -118); ctx.quadraticCurveTo(-30, -20, -24, 60);
  ctx.quadraticCurveTo(-20, 130, -11, 166); ctx.lineTo(11, 166);
  ctx.quadraticCurveTo(20, 130, 24, 60); ctx.quadraticCurveTo(30, -20, 17, -118);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(70,50,30,0.5)"; ctx.lineWidth = 1.6; ctx.stroke();
  // longeron stitching lines
  ctx.strokeStyle = "rgba(90,66,40,0.45)";
  for (const sx of [-15, 15]) {
    ctx.beginPath(); ctx.moveTo(sx * 0.7, -104); ctx.quadraticCurveTo(sx, 30, sx * 0.55, 158); ctx.stroke();
  }
  if (!rival) {
    ctx.save(); ctx.translate(19, 92); ctx.rotate(Math.PI / 2);
    ctx.fillStyle = "#4a3826"; ctx.font = "bold 15px Georgia, serif";
    ctx.textAlign = "center"; ctx.fillText("N·1918", 0, 5); ctx.restore();
  }
  // tricolour fin + rudder above the tail
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-4, 92); ctx.quadraticCurveTo(2, 138, -2, 172); ctx.lineTo(30, 172);
  ctx.quadraticCurveTo(34, 126, 16, 100); ctx.closePath(); ctx.clip();
  ctx.fillStyle = "#2c4a8a"; ctx.fillRect(-6, 88, 15, 88);
  ctx.fillStyle = "#f2ead8"; ctx.fillRect(9, 88, 12, 88);
  ctx.fillStyle = "#b23a30"; ctx.fillRect(21, 88, 16, 88);
  ctx.restore();
  ctx.strokeStyle = "rgba(60,44,30,0.6)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-4, 92); ctx.quadraticCurveTo(2, 138, -2, 172);
  ctx.lineTo(30, 172); ctx.quadraticCurveTo(34, 126, 16, 100); ctx.closePath(); ctx.stroke();
  // mail sacks lashed behind the cockpit
  for (const [sx, sy] of [[-34, 34], [30, 40]]) {
    ctx.fillStyle = "#b99a68";
    ctx.beginPath(); ctx.ellipse(sx, sy, 17, 22, sx < 0 ? 0.25 : -0.25, 0, 7); ctx.fill();
    ctx.strokeStyle = "#7d6238"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#8a2f28"; ctx.font = "bold 10px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText("MAIL", sx, sy + 3);
  }
  // cockpit, pilot, fluttering scarf
  ctx.fillStyle = "#33261a";
  ctx.beginPath(); ctx.ellipse(0, 6, 21, 27, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "#6d4f30"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 6, 21, 27, 0, 0, 7); ctx.stroke();
  const flap = Math.sin(time * 9) * 7;
  ctx.fillStyle = rival ? "#b23a30" : "#e8e2d2";
  ctx.beginPath();
  ctx.moveTo(-8, -2); ctx.quadraticCurveTo(-52, -14 + flap, -88, 2 + flap * 1.6);
  ctx.quadraticCurveTo(-50, 8 + flap, -10, 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#d9a37e"; ctx.beginPath(); ctx.arc(0, -6, 13.5, 0, 7); ctx.fill();
  ctx.fillStyle = "#5d4030"; // leather helmet
  ctx.beginPath(); ctx.arc(0, -8, 14, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(-14, -10, 28, 5);
  ctx.fillStyle = "#2c241c"; // goggle strap
  ctx.fillRect(-13, -8, 26, 3.4);
  // upper wing, struts, rigging
  wing(ctx, 0, -44, 648, 54, linen[0], linen[1], time);
  roundel(ctx, -258, -44, 24); roundel(ctx, 258, -44, 24);
  if (borrowed.includes("bwing")) { // rival's teal wing on the right side
    ctx.save();
    ctx.beginPath(); ctx.roundRect(46, -71, 272, 54, 24); ctx.clip();
    const tg = ctx.createLinearGradient(0, -71, 0, -17);
    tg.addColorStop(0, "#8fc4bb"); tg.addColorStop(1, "#4d7d78");
    ctx.fillStyle = tg; ctx.fillRect(46, -71, 272, 54);
    ctx.strokeStyle = "rgba(30,60,56,0.45)"; ctx.lineWidth = 1.4;
    for (let x = 66; x < 312; x += 27) {
      ctx.beginPath(); ctx.moveTo(x, -68); ctx.lineTo(x + 4, -20); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = "#33544e"; ctx.lineWidth = 2.6; // splice line + bolts
    ctx.beginPath(); ctx.moveTo(46, -71); ctx.lineTo(46, -17); ctx.stroke();
    ctx.fillStyle = "#22332f";
    for (const by of [-62, -44, -26]) { ctx.beginPath(); ctx.arc(46, by, 3.4, 0, 7); ctx.fill(); }
    roundel(ctx, 258, -44, 24);
    ctx.fillStyle = "#17352f"; ctx.font = "bold 15px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText("BORROWED", 158, -39);
  }
  if (!rival && opts.damage > 0 && !borrowed.includes("bwing")) {
    // torn canvas, right wing: the hole grows with tear % and the
    // ripped strip streams in the slipstream — the mechanic, visible
    const k = 0.55 + Math.min(1.6, opts.damage / 14);
    ctx.fillStyle = "#4a3826";
    ctx.beginPath();
    ctx.moveTo(168, -44 - 16 * k); ctx.lineTo(168 + 34 * k, -52 - 6 * k);
    ctx.lineTo(176 + 22 * k, -44); ctx.lineTo(172 + 46 * k, -44 + 12 * k);
    ctx.lineTo(166 + 16 * k, -44 + 20 * k); ctx.lineTo(160, -44 + 4 * k);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#8a2f28"; ctx.lineWidth = 2.6; ctx.stroke();
    // exposed ribs inside the hole
    ctx.strokeStyle = "rgba(240,223,186,0.75)"; ctx.lineWidth = 2.2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(170 + i * 13 * k, -44 - 13 * k);
      ctx.lineTo(174 + i * 13 * k, -44 + 15 * k); ctx.stroke();
    }
    const fl = Math.sin(time * 13) * 8;
    ctx.fillStyle = "rgba(240,223,186,0.95)"; // streaming ripped strip
    ctx.beginPath();
    ctx.moveTo(172 + 30 * k, -40);
    ctx.quadraticCurveTo(228 + 30 * k, -30 + fl, 274 + 36 * k, -8 + fl * 1.7);
    ctx.quadraticCurveTo(226 + 26 * k, -20 + fl, 174 + 24 * k, -30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#8a2f28"; ctx.lineWidth = 2.2; ctx.stroke();
  }
  ctx.strokeStyle = "#5d4630"; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (const sx of [-196, -96, 96, 196]) {
    ctx.beginPath(); ctx.moveTo(sx, -20); ctx.lineTo(sx * 0.92, 36); ctx.stroke();
  }
  for (const sx of [-20, 20]) { // cabane struts
    ctx.beginPath(); ctx.moveTo(sx, -18); ctx.lineTo(sx * 0.6, 22); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(50,40,30,0.65)"; ctx.lineWidth = 1.3; // rigging wires
  for (const [a, b] of [[-196, -96], [-96, -196], [96, 196], [196, 96], [-96, 96], [96, -96]]) {
    ctx.beginPath(); ctx.moveTo(a, -20); ctx.lineTo(b * 0.92, 36); ctx.stroke();
  }
  // engine cowling + prop blur disc at the nose (teal if his rotary)
  ctx.fillStyle = borrowed.includes("bmotor") ? "#3f6d66" : "#3a3a42";
  ctx.beginPath(); ctx.ellipse(0, -120, 30, 24, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#565660";
  ctx.beginPath(); ctx.ellipse(0, -124, 19, 15, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(0, -122);
  ctx.fillStyle = "rgba(60,50,44,0.16)";
  ctx.beginPath(); ctx.ellipse(0, 0, 104, 78, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(90,74,58,0.4)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 104, 78, 0, 0, 7); ctx.stroke();
  ctx.rotate(time * 34);
  ctx.fillStyle = "rgba(70,52,36,0.75)";
  for (const a of [0, Math.PI]) {
    ctx.save(); ctx.rotate(a);
    ctx.beginPath(); ctx.ellipse(52, 0, 54, 9, 0, 0, 7); ctx.fill(); ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = "#c8a24a"; ctx.beginPath(); ctx.arc(0, -122, 7, 0, 7); ctx.fill();
  ctx.restore();
}

// ---- cockpit ---------------------------------------------------------------
export function drawGauge(ctx, x, y, r, label, frac, text, warn) {
  ctx.fillStyle = "#141c2e";
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = warn ? "#e05545" : "#c8a24a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r - 1.5, 0, 7); ctx.stroke();
  ctx.strokeStyle = "rgba(240,230,205,0.75)"; ctx.lineWidth = 1.6;
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 8), y + Math.sin(a) * (r - 8));
    ctx.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4)); ctx.stroke();
  }
  const na = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = "#ffb84d"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(na) * (r - 10), y + Math.sin(na) * (r - 10)); ctx.stroke();
  ctx.fillStyle = "#f0e6cd"; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = "#d8c9a3"; ctx.font = `bold ${Math.max(9, r * 0.3)}px Georgia, serif`;
  ctx.fillText(label, x, y + r * 0.62);
  if (text) {
    ctx.font = `bold ${Math.max(10, r * 0.36)}px Georgia, serif`;
    const tw = ctx.measureText(text).width + 10;
    ctx.fillStyle = "rgba(10,18,36,0.85)";
    ctx.beginPath(); ctx.roundRect(x - tw / 2, y - r * 0.62, tw, r * 0.44, 5); ctx.fill();
    ctx.fillStyle = "#fff3d0";
    ctx.fillText(text, x, y - r * 0.28);
  }
}

export function drawCockpit(ctx, st) {
  // upper wing strip + cabane frame across the top
  ctx.fillStyle = "#d9c08e"; ctx.fillRect(0, 0, 1280, 44);
  ctx.fillStyle = "rgba(120,96,64,0.5)";
  for (let x = 20; x < 1280; x += 42) ctx.fillRect(x, 0, 3, 44);
  ctx.fillStyle = "#4a3826"; ctx.fillRect(0, 42, 1280, 7);
  // windscreen posts
  ctx.strokeStyle = "#3c2c1e"; ctx.lineWidth = 13;
  for (const [x0, x1] of [[210, 330], [1070, 950]]) {
    ctx.beginPath(); ctx.moveTo(x0, 800); ctx.lineTo(x1, 120); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(200,225,235,0.16)"; ctx.lineWidth = 3;
  ctx.strokeRect(330, 120, 620, 330);
  // cracked windscreen: a stone strike star, upper right of the glass
  if (st.damage > 4) {
    const cx = 296, cy = 258;
    ctx.strokeStyle = "rgba(235,245,250,0.85)"; ctx.lineWidth = 1.8;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.4, len = 34 + (i % 3) * 22;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len * 0.78); ctx.stroke();
    }
    for (const rr of [16, 34, 54]) {
      ctx.beginPath(); ctx.ellipse(cx, cy, rr, rr * 0.78, 0, 0.3, 5.6); ctx.stroke();
    }
    ctx.fillStyle = "rgba(235,245,250,0.9)";
    ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, 7); ctx.fill();
  }
  // nose cowling + prop blur ahead
  ctx.fillStyle = "#45454e";
  ctx.beginPath(); ctx.ellipse(640, 560, 118, 74, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "rgba(70,58,48,0.14)";
  ctx.beginPath(); ctx.ellipse(640, 486, 252, 196, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(90,74,58,0.35)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(640, 486, 252, 196, 0, 0, 7); ctx.stroke();
  // wood panel
  const g = ctx.createLinearGradient(0, 540, 0, 800);
  g.addColorStop(0, "#7d5a38"); g.addColorStop(1, "#4e3720");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(60, 800); ctx.lineTo(120, 566); ctx.quadraticCurveTo(640, 512, 1160, 566);
  ctx.lineTo(1220, 800); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#2e2013"; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = "rgba(46,32,19,0.45)"; ctx.lineWidth = 1.6;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.moveTo(90, 606 + i * 24);
    ctx.quadraticCurveTo(640, 566 + i * 24, 1190, 606 + i * 24); ctx.stroke();
  }
  const gauges = [
    ["ALT m", st.alt / 800, String(Math.round(st.alt))],
    ["SPD", st.speed / 200, String(Math.round(st.speed))],
    ["RPM", st.rpm / 1400, String(Math.round(st.rpm))],
    ["FUEL L", st.fuel / st.fuelCap, String(Math.round(st.fuel))],
    ["VARIO", 0.5 + st.vspeed / 24, (st.vspeed >= 0 ? "+" : "") + st.vspeed.toFixed(1)],
    ["TEAR %", st.damage / 100, String(Math.round(st.damage))],
  ];
  gauges.forEach(([label, frac, text], i) => {
    drawGauge(ctx, 262 + i * 152, 640, 56, label, frac, text, label === "TEAR %" && st.damage > 25);
  });
  // artificial horizon ball + compass card above the panel
  ctx.fillStyle = "#141c2e"; ctx.beginPath(); ctx.arc(640, 530, 40, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(640, 530, 36, 0, 7); ctx.clip();
  ctx.translate(640, 530); ctx.rotate(-st.roll * 0.9);
  ctx.fillStyle = "#7fa8c9"; ctx.fillRect(-46, -46 + st.pitch * 1.6, 92, 46);
  ctx.fillStyle = "#8a6b44"; ctx.fillRect(-46, st.pitch * 1.6, 92, 46);
  ctx.restore();
  ctx.strokeStyle = "#c8a24a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, 530, 40, 0, 7); ctx.stroke();
  ctx.strokeStyle = "#ffb84d"; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(614, 530); ctx.lineTo(632, 530); ctx.lineTo(640, 538);
  ctx.lineTo(648, 530); ctx.lineTo(666, 530); ctx.stroke();
  // brass placard + throttle quadrant + stick
  ctx.strokeStyle = "#2c241c"; ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(640, 800); ctx.lineTo(640 - st.roll * 60, 648); ctx.stroke();
  ctx.fillStyle = "#5d4030"; ctx.beginPath(); ctx.arc(640 - st.roll * 60, 644, 13, 0, 7); ctx.fill();
  // gloved hands gripping the stick, sleeves into frame
  const hx = 640 - st.roll * 60;
  for (const s of [-1, 1]) {
    ctx.strokeStyle = "#54402c"; ctx.lineWidth = 34; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(hx + s * 190, 812);
    ctx.quadraticCurveTo(hx + s * 110, 740, hx + s * 20, 660); ctx.stroke();
    ctx.fillStyle = "#7a5636"; // leather glove
    ctx.beginPath(); ctx.ellipse(hx + s * 13, 652, 22, 17, s * 0.5, 0, 7); ctx.fill();
    ctx.strokeStyle = "#4e3720"; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = "rgba(46,32,19,0.7)"; ctx.lineWidth = 2;
    for (let f = 0; f < 3; f++) {
      ctx.beginPath(); ctx.moveTo(hx + s * (2 + f * 8), 642 + f * 3);
      ctx.lineTo(hx + s * (6 + f * 8), 658 + f * 2); ctx.stroke();
    }
  }
  // warning lamp row across the coaming
  const lamps = [
    ["TEAR", st.damage > 4, "#ffb84d"],
    ["STALL", st.speed < 66, "#e05545"],
    ["TRAIN", st.trainLeft < 120, Math.floor(st.time * 2) % 2 ? "#e05545" : "#7a2c22"],
    ["FLAPS", st.flaps, "#8adc9c"],
    ["FUEL", st.fuel < 35, "#e05545"],
  ];
  lamps.forEach(([label, lit, col], i) => {
    const lx = [408, 518, 762, 872, 982][i], ly = 560;
    ctx.fillStyle = "#241a10"; ctx.beginPath(); ctx.arc(lx, ly, 17, 0, 7); ctx.fill();
    ctx.strokeStyle = "#c8a24a"; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = lit ? col : "#3a3428";
    ctx.beginPath(); ctx.arc(lx, ly, 11.5, 0, 7); ctx.fill();
    if (lit) {
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.beginPath(); ctx.arc(lx - 4, ly - 4, 4, 0, 7); ctx.fill();
    }
    ctx.font = "bold 12.5px Georgia, serif"; ctx.textAlign = "center";
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(20,14,8,0.9)";
    ctx.strokeText(label, lx, ly + 32);
    ctx.fillStyle = "#fff3d0"; ctx.fillText(label, lx, ly + 32);
  });
}

// ---- rings, balloon, thermal, sack -----------------------------------------
export function drawRing(ctx, cam, ring, st, isNext) {
  const p = project(cam, ring.x, ring.y, ring.z);
  if (!p) return;
  const r = Math.max(7, 27 * p.scale);
  const ground = project(cam, ring.x, ring.y, Math.max(groundHeight(ring.x, ring.y), 0));
  if (ground && isNext) { // light pillar guiding the eye
    const lg = ctx.createLinearGradient(0, p.y, 0, ground.y);
    lg.addColorStop(0, "rgba(255,205,110,0.4)"); lg.addColorStop(1, "rgba(255,205,110,0.02)");
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.moveTo(p.x - r * 0.24, p.y); ctx.lineTo(p.x + r * 0.24, p.y);
    ctx.lineTo(ground.x + r * 0.5, ground.y); ctx.lineTo(ground.x - r * 0.5, ground.y);
    ctx.closePath(); ctx.fill();
  }
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.strokeStyle = ring.done ? "rgba(140,220,160,0.85)" : "#ffbe4d";
  ctx.lineWidth = Math.max(3, r * 0.1);
  ctx.shadowColor = "rgba(255,180,70,0.8)"; ctx.shadowBlur = isNext ? 18 : 6;
  ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.94, 0, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,243,208,0.85)"; ctx.lineWidth = Math.max(1.4, r * 0.03);
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.9, r * 0.85, 0, 0, 7); ctx.stroke();
  // garland pennants around the hoop
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + st.time * 0.15;
    ctx.fillStyle = i % 2 ? "#b23a30" : "#2c4a8a";
    const gx = Math.cos(a) * r, gy = Math.sin(a) * r * 0.94;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 9, gy + 5); ctx.lineTo(gx, gy + 11);
    ctx.closePath(); ctx.fill();
  }
  // number medallion
  ctx.fillStyle = "#14213c"; ctx.beginPath(); ctx.arc(0, -r * 0.94, Math.max(11, r * 0.2), 0, 7); ctx.fill();
  ctx.strokeStyle = "#ffbe4d"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = "#fff3d0"; ctx.textAlign = "center";
  ctx.font = `bold ${Math.max(12, r * 0.24)}px Georgia, serif`;
  ctx.fillText(ring.done ? "✓" : String(ring.n), 0, -r * 0.94 + Math.max(4, r * 0.085));
  ctx.restore();
  if (isNext) {
    ctx.fillStyle = "rgba(10,20,40,0.78)";
    const label = `${ring.kind.toUpperCase()} ${ring.n} · ${Math.round(ring.dist)} m`;
    ctx.font = "bold 16px Georgia, serif";
    const w = ctx.measureText(label).width + 22;
    // label up-left of the hoop, clear of the next ring's medallion below
    const lx = p.x - w / 2 - 72, ly = p.y - r - 46;
    ctx.beginPath(); ctx.roundRect(lx, ly, w, 28, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,190,77,0.65)"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = "#ffd27a"; ctx.textAlign = "center";
    ctx.fillText(label, lx + w / 2, ly + 19);
  }
}

export function drawBalloon(ctx, cam, b, time) {
  const p = project(cam, b.x, b.y, b.z);
  if (!p) return;
  const s = p.scale, w = 34 * s, h = 44 * s;
  if (w < 4) return;
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.beginPath(); ctx.ellipse(0, 0, w, h, 0, 0, 7); ctx.clip();
  for (let i = -3; i < 4; i++) {
    ctx.fillStyle = i % 2 ? "#b23a30" : "#f0dfba";
    ctx.fillRect(i * w * 0.34, -h, w * 0.34, h * 2);
  }
  ctx.fillStyle = "rgba(255,196,140,0.35)";
  ctx.beginPath(); ctx.ellipse(w * 0.4, -h * 0.3, w * 0.5, h * 0.7, 0, 0, 7); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(70,50,30,0.7)"; ctx.lineWidth = Math.max(1, 1.6 * s);
  for (const sx of [-0.6, 0.6]) {
    ctx.beginPath(); ctx.moveTo(p.x + sx * w, p.y + h * 0.82);
    ctx.lineTo(p.x + sx * w * 0.4, p.y + h + 16 * s); ctx.stroke();
  }
  ctx.fillStyle = "#7d5a38";
  ctx.fillRect(p.x - 11 * s, p.y + h + 16 * s, 22 * s, 15 * s);
  ctx.fillStyle = "#2c4a8a"; // pennant
  const fl = Math.sin(time * 6) * 3 * s;
  ctx.beginPath(); ctx.moveTo(p.x + 11 * s, p.y + h + 16 * s);
  ctx.lineTo(p.x + 30 * s, p.y + h + 21 * s + fl);
  ctx.lineTo(p.x + 11 * s, p.y + h + 27 * s); ctx.closePath(); ctx.fill();
}

export function drawThermal(ctx, cam, t, time) {
  for (let i = 0; i < 5; i++) {
    const frac = ((time * 0.14 + i / 5) % 1);
    const z = 30 + frac * 430;
    const p = project(cam, t.x + Math.sin(frac * 9 + time) * 18, t.y, z);
    if (!p) continue;
    ctx.strokeStyle = `rgba(255,226,180,${0.34 * (1 - frac)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, (26 + frac * 44) * p.scale, (8 + frac * 13) * p.scale, 0, 0, 7);
    ctx.stroke();
  }
}

export function drawSack(ctx, cam, sack) {
  const p = project(cam, sack.x, sack.y, sack.z);
  if (!p) return;
  const s = Math.max(0.35, p.scale);
  ctx.save(); ctx.translate(p.x, p.y);
  for (let i = -2; i < 3; i++) { // striped canopy
    ctx.fillStyle = i % 2 ? "#f0dfba" : "#b23a30";
    ctx.beginPath();
    ctx.moveTo(i * 13 * s, -26 * s);
    ctx.quadraticCurveTo((i + 0.5) * 13 * s, -44 * s, (i + 1) * 13 * s, -26 * s);
    ctx.lineTo(0, 8 * s); ctx.closePath(); ctx.globalAlpha = 0.92; ctx.fill(); ctx.globalAlpha = 1;
  }
  ctx.fillStyle = "#b99a68";
  ctx.beginPath(); ctx.ellipse(0, 18 * s, 13 * s, 16 * s, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "#7d6238"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#8a2f28"; ctx.font = `bold ${Math.max(8, 10 * s)}px Georgia, serif`;
  ctx.textAlign = "center"; ctx.fillText("MAIL", 0, 21 * s);
  ctx.restore();
}
