# DAWN COURIER — Nine Sorties

[![Make the best flight game on make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/competitions/best-flight-game-20261220-1200)
[![Rank on make.fun](https://make.fun/badge/best-flight-game-20261220-1200/eager-otter-56/dawn-courier-nine-sorties/rank.svg)](https://make.fun/competitions/best-flight-game-20261220-1200)
[![Reward on make.fun](https://make.fun/badge/best-flight-game-20261220-1200/eager-otter-56/dawn-courier-nine-sorties/reward.svg)](https://make.fun/competitions/best-flight-game-20261220-1200)

1918. You fly the Port Aube Aero Poste mail run in a linen-and-wire
biplane over a dawn archipelago — **9 sorties · 12 refits · 18 feats**,
every one of them real. Thread the golden rings in order, drop the
mail sack by parachute onto the lighthouse mark, mind the rival mail
plane and the observation balloon, ride the thermals, and land
eastbound on the Port Aube strip before the train departs. It will
not wait.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080). No network, no assets — the whole archipelago
is drawn from code.

1. **Campaign chart** — pick one of 9 sorties (each changes ring
   count, wind, gusts, cargo weight, deadline and reward), buy refits
   with stamps (each one really changes the flight model: thrust,
   drag, tank size, stall speed, canvas wear…), repair canvas tear
   with `T`, then press **Enter** to fly.
2. **Flight** — chase view with a full HUD: delivery list, SYSTEMS
   bars, compass, altitude/speed tapes, route chart, radio subtitles,
   bottom gauge row. Thread each golden ring, press `B` over the
   lighthouse to drop the sack, and when the route-decision card
   appears choose `1` land now or `2` go around — the fuel and train
   maths are printed on the card.
3. **Result ledger** — flight-recorder graph, airframe report, feats,
   and a pay-and-repairs ledger whose arithmetic adds up. Stamps carry
   back into the refit shop.

## Controls

| Key | Action |
|---|---|
| ← → / A D | roll |
| ↑ ↓ / W S | pitch (mouse drag also steers) |
| Shift / Ctrl | throttle up / down |
| Space | flaps + brake |
| B | drop the parachute mail sack |
| C | chase view ⇄ cockpit view |
| 1 / 2 | route decision: land now / go around |
| P / H / M | pause / help / mute |
| R / Esc | restart sortie / back to campaign chart |

Physics include inertia, stall, ground effect, NW wind drift, gust
canvas wear, thermal lift and graded touchdown (sink rate, speed and
centreline decide the feather bonus). Sound is synthesised WebAudio:
rotary engine tied to RPM, wind tied to airspeed, ring chimes and a
delivery fanfare.

## Screenshots

Deterministic scenes via `?shot=chase|campaign|landing|result&seed=1`,
all four telling one consistent run: airborne 06:31:00, train 06:39:00,
touchdown 06:37:52 — caught by 1:08.
