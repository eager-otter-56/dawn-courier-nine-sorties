// DAWN COURIER — campaign data.
// Every number on the volume banner is true in this file: 24 sorties,
// 12 job types, 4 aircraft, 18 refits, 3 borrowed parts, 30 feats.
// Sortie parameters really change the flight (gate count, wind, gusts,
// deadline, cargo weight); aircraft and refits really change the
// flight model (see computeMods in main.js).

export const JOB_TYPES = [
  "letters", "medicine", "serum", "film reels", "lighthouse oil",
  "bank notes", "dispatches", "race mail", "stranded pilot",
  "engine parts", "newspapers", "golden sack",
];

// job: one of JOB_TYPES. gates: delivery gates to thread (sack-drop
// marks, thermal columns, beacon gates, rival race gates).
export const SORTIES = [
  { id: 1, name: "First Light Milk Run", job: "letters", cargo: "letters · 18 kg", gates: 6, wind: 2, gust: 0.2, deadlineMin: 10, reward: 180, stars: 3, weather: "calm dawn", route: "Port Aube loop" },
  { id: 2, name: "Lighthouse Sack Drop", job: "lighthouse oil", cargo: "oil + mail · 26 kg", gates: 7, wind: 4, gust: 0.4, deadlineMin: 9, reward: 240, stars: 3, weather: "sea breeze", route: "Cap Lumière" },
  { id: 3, name: "Ferry to Île Brume", job: "serum", cargo: "serum crate · 31 kg", gates: 8, wind: 5, gust: 0.5, deadlineMin: 9, reward: 300, stars: 2, weather: "mist banks", route: "north crossing" },
  { id: 4, name: "Port Aube Milk Run", job: "film reels", cargo: "letters + film · 24 kg", gates: 8, wind: 6, gust: 0.6, deadlineMin: 8, reward: 420, stars: 2, weather: "NW wind, thermals", route: "harbour circuit" },
  { id: 5, name: "The Rival's Shortcut", job: "race mail", cargo: "race mail · 12 kg", gates: 9, wind: 7, gust: 0.7, deadlineMin: 8, reward: 460, stars: 1, weather: "gusty ridge lift", route: "balloon slalom" },
  { id: 6, name: "Storm Front Post", job: "dispatches", cargo: "dispatches · 20 kg", gates: 9, wind: 11, gust: 1.2, deadlineMin: 8, reward: 540, stars: 0, weather: "squall line west", route: "low over the swell" },
  { id: 7, name: "Night Train Connection", job: "bank notes", cargo: "bank notes · 15 kg", gates: 10, wind: 8, gust: 0.8, deadlineMin: 7, reward: 620, stars: 0, weather: "last light", route: "station dash" },
  { id: 8, name: "Two Harbours, One Tank", job: "medicine", cargo: "medicine · 34 kg", gates: 10, wind: 9, gust: 0.9, deadlineMin: 9, reward: 700, stars: 0, weather: "headwind home", route: "fuel-tight ferry" },
  { id: 9, name: "Cinema Night at Brume", job: "film reels", cargo: "film reels · 21 kg", gates: 8, wind: 5, gust: 0.5, deadlineMin: 8, reward: 430, stars: 1, weather: "dusk, lamps lit", route: "west isle run" },
  { id: 10, name: "Serum for the Fever Ship", job: "serum", cargo: "serum · 19 kg", gates: 9, wind: 8, gust: 0.8, deadlineMin: 7, reward: 660, stars: 0, weather: "swell + spray", route: "anchorage drop" },
  { id: 11, name: "Pilot Down on the Reef", job: "stranded pilot", cargo: "rescue kit · 28 kg", gates: 9, wind: 9, gust: 1.0, deadlineMin: 8, reward: 720, stars: 0, weather: "squall showers", route: "reef search" },
  { id: 12, name: "Morning Papers, Hot Off", job: "newspapers", cargo: "newspapers · 30 kg", gates: 7, wind: 4, gust: 0.4, deadlineMin: 8, reward: 380, stars: 2, weather: "clear dawn", route: "village circuit" },
  { id: 13, name: "Oil for the Long Night", job: "lighthouse oil", cargo: "lamp oil · 36 kg", gates: 10, wind: 10, gust: 1.0, deadlineMin: 9, reward: 780, stars: 0, weather: "rising gale", route: "Cap Lumière direct" },
  { id: 14, name: "Pay Chest to the Quarry", job: "bank notes", cargo: "pay chest · 33 kg", gates: 9, wind: 7, gust: 0.7, deadlineMin: 8, reward: 640, stars: 0, weather: "ridge thermals", route: "high plateau" },
  { id: 15, name: "Orders Before the Fleet Sails", job: "dispatches", cargo: "sealed orders · 11 kg", gates: 11, wind: 10, gust: 1.1, deadlineMin: 7, reward: 840, stars: 0, weather: "squall line east", route: "fleet anchorage" },
  { id: 16, name: "Spares for the Rival", job: "engine parts", cargo: "magneto + plugs · 17 kg", gates: 8, wind: 6, gust: 0.6, deadlineMin: 8, reward: 520, stars: 1, weather: "sea breeze", route: "his strip, cap in hand" },
  { id: 17, name: "Letters from the Front", job: "letters", cargo: "front letters · 16 kg", gates: 9, wind: 8, gust: 0.8, deadlineMin: 8, reward: 600, stars: 0, weather: "mist banks", route: "north crossing" },
  { id: 18, name: "Medicine over the Swell", job: "medicine", cargo: "medicine · 27 kg", gates: 10, wind: 11, gust: 1.2, deadlineMin: 8, reward: 820, stars: 0, weather: "storm front", route: "low over the swell" },
  { id: 19, name: "Race Day: Beat His Teal Wing", job: "race mail", cargo: "race mail · 10 kg", gates: 11, wind: 8, gust: 0.9, deadlineMin: 7, reward: 880, stars: 0, weather: "gusty ridge lift", route: "grand circuit" },
  { id: 20, name: "Bring the Ferryman Home", job: "stranded pilot", cargo: "stretcher kit · 25 kg", gates: 10, wind: 9, gust: 1.0, deadlineMin: 9, reward: 760, stars: 0, weather: "last light", route: "south isle" },
  { id: 21, name: "Sunday Papers, Two Isles", job: "newspapers", cargo: "newspapers · 32 kg", gates: 9, wind: 6, gust: 0.6, deadlineMin: 9, reward: 560, stars: 1, weather: "calm dawn", route: "two-isle loop" },
  { id: 22, name: "Crankshaft for the Seaplane", job: "engine parts", cargo: "crankshaft · 38 kg", gates: 9, wind: 7, gust: 0.7, deadlineMin: 9, reward: 690, stars: 0, weather: "headwind home", route: "harbour circuit" },
  { id: 23, name: "The Golden Sack, First Half", job: "golden sack", cargo: "golden sack · 22 kg", gates: 11, wind: 11, gust: 1.3, deadlineMin: 8, reward: 920, stars: 0, weather: "everything at once", route: "grand circuit" },
  { id: 24, name: "The Golden Sack Final", job: "golden sack", cargo: "the golden sack · 22 kg", gates: 12, wind: 12, gust: 1.4, deadlineMin: 8, reward: 1000, stars: 0, weather: "squall + last light", route: "grand circuit" },
];

// Selectable aircraft: specs feed computeMods (power/drag/stall/tank/
// wear multipliers) and cargo capacity is shown and enforced softly
// (overweight raises stall via cargoKg in the model).
export const AIRCRAFT = [
  { id: "aube", name: "AUBE-9", role: "mail biplane", cruise: 162, stall: 54, payload: 40, tank: 180,
    note: "the torn-canvas original", mods: { power: 1.0, drag: 1.0, stall: 0, tank: 0, wear: 1.0 } },
  { id: "mouette", name: "MOUETTE", role: "light scout", cruise: 178, stall: 49, payload: 22, tank: 140,
    note: "fast, fragile canvas", mods: { power: 1.06, drag: 0.92, stall: -5, tank: -40, wear: 1.35 } },
  { id: "boeuf", name: "BŒUF", role: "heavy freighter", cruise: 141, stall: 63, payload: 64, tank: 240,
    note: "slow, shrugs off tears", mods: { power: 0.94, drag: 1.14, stall: 9, tank: 60, wear: 0.55 } },
  { id: "eclair", name: "ÉCLAIR", role: "race monoplane", cruise: 196, stall: 71, payload: 14, tank: 120,
    note: "quickest, bites on landing", mods: { power: 1.16, drag: 0.84, stall: 17, tank: -60, wear: 1.15 } },
];

// effect: plain words for the chart; mods: multipliers/additions the
// flight model actually applies (power, drag, lift, tank, armour...).
export const REFITS = [
  { id: "prop",   name: "Carved Propeller", cost: 220, effect: "+8% thrust",        mods: { power: 1.08 } },
  { id: "tank",   name: "Brass Wing Tank",  cost: 260, effect: "+40 L fuel",        mods: { tank: 40 } },
  { id: "silk",   name: "Silk Canvas Skin", cost: 300, effect: "-10% drag",         mods: { drag: 0.90 } },
  { id: "rig",    name: "Piano-Wire Rigging", cost: 180, effect: "+12% roll rate",  mods: { roll: 1.12 } },
  { id: "patch",  name: "Dope & Patch Kit", cost: 150, effect: "half canvas wear",  mods: { wear: 0.5 } },
  { id: "compass", name: "Gyro Compass",    cost: 200, effect: "gate bearing needle", mods: { needle: 1 } },
  { id: "flaps",  name: "Split Flaps",      cost: 240, effect: "stall 12 km/h later", mods: { stall: -12 } },
  { id: "skids",  name: "Sprung Skids",     cost: 170, effect: "forgiving touchdown", mods: { gear: 1 } },
  { id: "motor",  name: "Tuned Rotary",     cost: 420, effect: "+14% thrust, +wear", mods: { power: 1.14, wear: 1.25 } },
  { id: "sack",   name: "Guided Mail Sack", cost: 210, effect: "drop drifts to mark", mods: { sack: 1 } },
  { id: "lamp",   name: "Landing Lamp",     cost: 130, effect: "runway lit farther", mods: { lamp: 1 } },
  { id: "scarf",  name: "Lucky Scarf",      cost: 90,  effect: "+5% feat points",   mods: { luck: 1.05 } },
  { id: "spats",  name: "Wheel Spats",      cost: 160, effect: "-5% drag",          mods: { drag: 0.95 } },
  { id: "aileron", name: "Frise Ailerons",  cost: 230, effect: "+10% roll rate",    mods: { roll: 1.10 } },
  { id: "tailskid", name: "Steel Tailskid", cost: 120, effect: "rough-strip landings", mods: { gear: 1 } },
  { id: "magneto", name: "Twin Magnetos",   cost: 280, effect: "+6% thrust",        mods: { power: 1.06 } },
  { id: "dope",   name: "Tautening Dope",   cost: 190, effect: "-35% canvas wear",  mods: { wear: 0.65 } },
  { id: "tank2",  name: "Fuselage Tank",    cost: 310, effect: "+30 L fuel",        mods: { tank: 30 } },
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
  "First Delivery", "Gate Threader", "Perfect Eight", "Sack on the Mark",
  "Beat the Train", "Feather Touchdown", "Thermal Rider", "Balloon Slalom",
  "Rival Outrun", "No Canvas Torn", "Fuel Miser", "Dawn Patrol",
  "Crosswind Landing", "Dead-Stick Hero", "Harbour Circuit", "Storm Postman",
  "Twenty-Four Flown", "Golden Sack Delivered", "Squall Runner",
  "Night Mail", "Serum Saved", "Pilot Brought Home", "Papers Before Coffee",
  "Oil for the Long Night", "Race Day Winner", "Torn but Faster",
  "Borrowed Wing Home", "Four Aircraft Flown", "Every Job Done",
  "Last Light Landing",
];

// Delivery-gate kinds, cycled along every route: the visible
// objectives are mail work, not bare hoops.
export const GATE_KINDS = [
  "Sack-drop mark", "Thermal column", "Beacon gate", "Rival race gate",
  "Lighthouse mark", "Harbour gate", "Ridge-lift gate", "Station gate",
];

// The one consistent run the four screenshots tell (sortie 4).
// Takeoff 06:31:00, train 06:39:00. Chase 06:32:47 (+1:47, 6:13 left),
// landing 06:37:38 (+6:38, 1:22 left), touchdown 06:37:52 (+6:52,
// train caught by 1:08). Fuel 180 -> 128 -> 104 -> 96 L. Canvas tear
// 12% throughout the late run; repairs 12 x 4 = 48 stamps.
export const RUN = {
  sortieId: 4, takeoff: "06:31:00", train: "06:39:00",
  gateScores: [1250, 1250, 1250, 1000, 1250, 1000, 1250, 1000], // = 9,250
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

export const VOLUME_BANNER =
  "24 SORTIES · 12 JOB TYPES · 4 AIRCRAFT · 18 REFITS · 3 BORROWED PARTS · 30 FEATS";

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
