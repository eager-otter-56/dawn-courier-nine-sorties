# DAWN COURIER — Tear Her, She Flies Faster

[![Make the best flight game on make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/competitions/best-flight-game-20261220-1200)
[![Rank on make.fun](https://make.fun/badge/best-flight-game-20261220-1200/eager-otter-56/dawn-courier-nine-sorties/rank.svg)](https://make.fun/competitions/best-flight-game-20261220-1200)
[![Reward on make.fun](https://make.fun/badge/best-flight-game-20261220-1200/eager-otter-56/dawn-courier-nine-sorties/reward.svg)](https://make.fun/competitions/best-flight-game-20261220-1200)

1918. You fly the Port Aube Aero Poste mail run in a linen-and-wire
biplane over a dawn archipelago — **24 sorties in 12 job types · 4 aircraft · 18 refits ·
3 borrowed parts · 30 feats**. Clear the delivery gates — sack-drop
marks, thermal columns, beacon and rival race gates — drop
the mail sack by parachute onto the lighthouse mark, mind the rival
mail plane and the observation balloon, ride the thermals, and land
eastbound on the Port Aube strip before the train departs. It will
not wait.

**Tear her, she flies faster.** Torn canvas strips drag, so cruise
speed rises — at 12% tear, 162 → 175 km/h — but the ripped right wing
lifts less: she rolls right on her own (+2.6°/s) and stalls earlier
(54 → 60 km/h, flaps down). Every HUD and decision card prints the
exact numbers the flight model is using. After landing, the hangar
asks the only question that matters: **fix her, or borrow his wing?**
The rival's teal wing, rotary and tailplane bolt straight on — each
with his aeroplane's habits attached.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080). No network, no assets — the whole archipelago
is drawn from code.

1. **Campaign chart** — pick one of 24 sorties in 12 job types (letters,
   medicine, serum, film reels, lighthouse oil, bank notes, dispatches,
   race mail, stranded pilots, engine parts, newspapers, the golden
   sack; each changes gate count, wind, gusts, cargo, deadline and
   reward), pick one of 4 aircraft (AUBE-9 mail biplane, MOUETTE light
   scout, BŒUF heavy freighter, ÉCLAIR race monoplane — cruise, stall,
   payload, tank and canvas wear all differ in the flight model), buy refits
   with stamps (each one really changes the flight model: thrust,
   drag, tank size, stall speed, canvas wear…), repair canvas tear
   with `T`, then press **Enter** to fly.
2. **Flight** — full-bleed chase view with slim translucent chips:
   delivery list, canvas-tear mechanic card, route chart, radio
   subtitles, volume banner. Clear each delivery gate, press `B` over
   the lighthouse to drop the sack. On final approach the decision
   card prices the tradeoff: `1` land torn in the NW crosswind and
   catch the train, or `2` divert to the Île Brume grass strip —
   safer, and the train leaves without you.
3. **Result ledger, then the hangar** — flight-recorder graph and a
   pay ledger whose arithmetic adds up, then fix her (`1`, 4 stamps
   per % tear) or borrow the rival's wing (`2`), rotary (`3`) or
   tailplane (`4`). Borrowed parts stay fitted, quirks and all, and
   show on the airframe in teal.

## Controls

| Key | Action |
|---|---|
| ← → / A D | roll |
| ↑ ↓ / W S | pitch (mouse drag also steers) |
| Shift / Ctrl | throttle up / down |
| Space | flaps + brake |
| B | drop the parachute mail sack |
| C | chase view ⇄ cockpit view |
| 1 / 2 | final approach: land torn / divert Île Brume |
| 1–4 | hangar: fix / borrow wing / rotary / tail |
| P / H / M | pause / help / mute |
| R / Esc | restart sortie / back to campaign chart |

Physics include inertia, stall, ground effect, NW wind drift, gust
canvas wear, thermal lift and graded touchdown (sink rate, speed and
centreline decide the feather bonus). Sound is synthesised WebAudio:
rotary engine tied to RPM, wind tied to airspeed, gate chimes and a
delivery fanfare.

## Screenshots

Deterministic scenes via `?shot=chase|campaign|landing|hangar&seed=1`,
all four telling one consistent run: airborne 06:31:00, train 06:39:00,
touchdown 06:37:52 — caught by 1:08.
