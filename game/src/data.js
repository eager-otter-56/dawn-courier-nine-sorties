// DAWN COURIER — NINE SORTIES: campaign data.
// Every number on the volume banner is true in this file: 9 sorties,
// 12 refits, 18 feats. Sortie parameters really change the flight
// (ring count, wind, gusts, deadline, cargo weight); refits really
// change the flight model (see applyRefits in main.js).

export const SORTIES = [
  { id: 1, name: "First Light Milk Run", cargo: "letters · 18 kg", rings: 6, wind: 2, gust: 0.2,
    deadlineMin: 10, reward: 180, stars: 3, weather: "calm dawn", route: "Port Aube loop" },
  { id: 2, name: "Lighthouse Sack Drop", cargo: "oil + mail · 26 kg", rings: 7, wind: 4, gust: 0.4,
    deadlineMin: 9, reward: 240, stars: 3, weather: "sea breeze", route: "Cap Lumière" },
  { id: 3, name: "Ferry to Île Brume", cargo: "serum crate · 31 kg", rings: 8, wind: 5, gust: 0.5,
    deadlineMin: 9, reward: 300, stars: 2, weather: "mist banks", route: "north crossing" },
  { id: 4, name: "Port Aube Milk Run", cargo: "letters + film · 24 kg", rings: 8, wind: 6, gust: 0.6,
    deadlineMin: 8, reward: 420, stars: 2, weather: "NW wind, thermals", route: "harbour circuit" },
  { id: 5, name: "The Rival's Shortcut", cargo: "race mail · 12 kg", rings: 9, wind: 7, gust: 0.7,
    deadlineMin: 8, reward: 460, stars: 1, weather: "gusty ridge lift", route: "balloon slalom" },
  { id: 6, name: "Storm Front Post", cargo: "dispatches · 20 kg", rings: 9, wind: 11, gust: 1.2,
    deadlineMin: 8, reward: 540, stars: 0, weather: "squall line west", route: "low over the swell" },
  { id: 7, name: "Night Train Connection", cargo: "bank notes · 15 kg", rings: 10, wind: 8, gust: 0.8,
    deadlineMin: 7, reward: 620, stars: 0, weather: "last light", route: "station dash" },
  { id: 8, name: "Two Harbours, One Tank", cargo: "medicine · 34 kg", rings: 10, wind: 9, gust: 0.9,
    deadlineMin: 9, reward: 700, stars: 0, weather: "headwind home", route: "fuel-tight ferry" },
  { id: 9, name: "The Nine-Sortie Final", cargo: "the golden sack · 22 kg", rings: 12, wind: 12, gust: 1.4,
    deadlineMin: 8, reward: 900, stars: 0, weather: "everything at once", route: "grand circuit" },
];

// effect: plain words for the chart; mods: multipliers/additions the
// flight model actually applies (power, drag, lift, tank, armour...).
export const REFITS = [
  { id: "prop",   name: "Carved Propeller", cost: 220, effect: "+8% thrust",        mods: { power: 1.08 } },
  { id: "tank",   name: "Brass Wing Tank",  cost: 260, effect: "+40 L fuel",        mods: { tank: 40 } },
  { id: "silk",   name: "Silk Canvas Skin", cost: 300, effect: "-10% drag",         mods: { drag: 0.90 } },
  { id: "rig",    name: "Piano-Wire Rigging", cost: 180, effect: "+12% roll rate",  mods: { roll: 1.12 } },
  { id: "patch",  name: "Dope & Patch Kit", cost: 150, effect: "half canvas wear",  mods: { wear: 0.5 } },
  { id: "compass", name: "Gyro Compass",    cost: 200, effect: "ring bearing needle", mods: { needle: 1 } },
  { id: "flaps",  name: "Split Flaps",      cost: 240, effect: "stall 12 km/h later", mods: { stall: -12 } },
  { id: "skids",  name: "Sprung Skids",     cost: 170, effect: "forgiving touchdown", mods: { gear: 1 } },
  { id: "motor",  name: "Tuned Rotary",     cost: 420, effect: "+14% thrust, +wear", mods: { power: 1.14, wear: 1.25 } },
  { id: "sack",   name: "Guided Mail Sack", cost: 210, effect: "drop drifts to mark", mods: { sack: 1 } },
  { id: "lamp",   name: "Landing Lamp",     cost: 130, effect: "runway lit farther", mods: { lamp: 1 } },
  { id: "scarf",  name: "Lucky Scarf",      cost: 90,  effect: "+5% feat points",   mods: { luck: 1.05 } },
];

// THE MECHANIC: torn canvas is faster and nastier. A tear strips drag
// (the ripped linen stops catching the wind) so cruise speed rises,
// but the right wing lifts less: she rolls right on her own and the
// stall arrives earlier. tearStats is the single source of truth —
// the flight model applies exactly these numbers and every HUD /
// decision card prints exactly these numbers.
//   tear 12% -> drag x0.892 (cruise 162 -> 175 km/h at sortie-4 trim),
//   roll bias +2.6 deg/s right, stall +5.4 km/h.
export function tearStats(damage) {
  const d = Math.max(0, Math.min(100, damage));
  return { dragFactor: 1 - 0.009 * d, bias: 0.22 * d, stallAdd: 0.45 * d };
}
// Cruise speed at 72% throttle for a given drag factor, from the same
// thrust/drag balance the flight model integrates (thrust 0.72*34*
// power, drag (v-52)*0.24*drag*dragFactor). Display only; the model
// itself never reads this.
export function cruiseSpeed(power, drag, dragFactor) {
  return Math.round(52 + (0.72 * 34 * power) / (0.24 * drag * dragFactor));
}

// Borrowed parts: the rival will lend his teal airframe pieces in the
// hangar. Each really changes the flight model (mods, same shape as
// REFITS plus bias deg/s and fuelUse) and each carries a quirk you
// fly with. Borrowing his wing replaces your torn one (tear -> 0).
export const BORROWABLE = [
  { id: "bwing", name: "Rival's Teal Wing", cost: 0,
    effect: "sleeker wing, rolls left",
    quirk: "cruise 169 km/h · bias −1.8°/s · stall +3",
    mods: { drag: 0.94, bias: -1.8, stall: 3 } },
  { id: "bmotor", name: "Rival's Rotary", cost: 0,
    effect: "+14% thrust, thirsty",
    quirk: "+14% thrust · fuel burn +18% · wear ×1.3",
    mods: { power: 1.14, fuelUse: 1.18, wear: 1.3 } },
  { id: "btail", name: "Rival's Tailplane", cost: 0,
    effect: "sharper roll, kicks right",
    quirk: "+16% roll rate · bias +0.9°/s",
    mods: { roll: 1.16, bias: 0.9 } },
];

export const FEATS = [
  "First Delivery", "Ring Threader", "Perfect Eight", "Sack on the Mark",
  "Beat the Train", "Feather Touchdown", "Thermal Rider", "Balloon Slalom",
  "Rival Outrun", "No Canvas Torn", "Fuel Miser", "Dawn Patrol",
  "Crosswind Landing", "Dead-Stick Hero", "Harbour Circuit", "Storm Postman",
  "Nine Sorties Flown", "Golden Sack Delivered",
];

// The one consistent run the four screenshots tell (sortie 4).
// Takeoff 06:31:00, train 06:39:00. Chase 06:32:47 (+1:47, 6:13 left),
// landing 06:37:38 (+6:38, 1:22 left), touchdown 06:37:52 (+6:52,
// train caught by 1:08). Fuel 180 -> 128 -> 104 -> 96 L. Canvas tear
// 12% throughout the late run; repairs 12 x 4 = 48 stamps.
export const RUN = {
  sortieId: 4, takeoff: "06:31:00", train: "06:39:00",
  ringScores: [1250, 1250, 1250, 1000, 1250, 1000, 1250, 1000], // = 9,250
  dropBonus: 750, trainBonus: 1500, touchdownBonus: 1000,
  fuelBonus: 640, repairPoints: -480,
  // 9250 + 750 + 1500 + 1000 + 640 - 480 = 12,660
  total: 12660,
  payBase: 300, payEarly: 120, payRepairs: -48, // = 372 stamps
  payTotal: 372, stampsBefore: 1240, // 1240 + 372 = 1,612 after
  damagePct: 12, fuelStart: 180, fuelChase: 128, fuelLanding: 104, fuelEnd: 96,
  featsEarned: ["Perfect Eight", "Sack on the Mark", "Beat the Train",
    "Feather Touchdown", "Harbour Circuit"],
};

export const VOLUME_BANNER = "9 SORTIES · 12 REFITS · 3 BORROWED PARTS · 18 FEATS";

export function fmtClock(secOfDay) {
  const s = ((Math.floor(secOfDay) % 86400) + 86400) % 86400;
  const p = (n) => String(n).padStart(2, "0");
  return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}
export function fmtDur(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
export const TAKEOFF_SEC = 6 * 3600 + 31 * 60; // 06:31:00
