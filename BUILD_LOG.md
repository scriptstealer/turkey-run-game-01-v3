# GOBBLE OR BE GOBBLED — Farmyard to Freedom — build log

- Competition: turkey-run-game-01, $250 pot, 20 places. Window verified from
  the kit's competition.yaml / kit CLI rounds: opens 2026-11-27T02:00:00Z,
  closes 2026-11-29T02:00:00Z (Sun Nov 29 10:00 WITA). Round 3 cutoff Sat
  Nov 28 22:00 WITA (2026-11-28T14:00:00Z); final round 4 Sun 10:00 WITA.
- v2 "HIDE & GOBBLE" (sub 01a21f9f-44f8-74df-a1bb-20e743a05163) ranked 1278
  of 6,307 in round 2 (score 442449) — outside the top 20, so this v3 is a
  genuine rework, not a reskin. v1 was a 2D canvas runner (round 1: 4105 of
  4,864). v3 is neither: a top-down, three-stage chase escape.
- Game: original top-down chase escape, all art drawn in code, WebAudio
  synth sounds, no files loaded at run time, no network. Farmyard → Barn →
  Kitchen, each harder: the farmer patrols, chases on sight (vision cone
  blocked by hay bales and walls), searches the last place you were seen,
  and speeds up when you are cornered; the cook joins the hunt in the
  kitchen with the carving knife. Grab 5 golden corn cobs per stage to
  unlock the exit gate; the oven burns and sliding carving knives cut.
  Dash (SPACE), sneak (SHIFT, shrinks the vision cone), click to walk,
  3 lives, near-miss bonus, stage-clear time bonus, HUD (score, stage,
  corn, lives, alert meter), title, pause, caught and escaped screens.
- Deterministic: `?seed=N` fixes runs; `?shot=start|play|danger|end`
  stages screenshot scenes; `?autopilot=1` plays itself (grid-BFS
  pathing, flee + dash, knife sidestep, oven avoidance).
- Source split by job, named for what it does: main.js (loop/states/
  autopilot), stages.js (stage data), turkey.js (player), farmer.js
  (chaser AI), hazards.js (oven + knives), art.js (all drawing),
  audio.js (WebAudio synth), input.js (keyboard + mouse), hud.js
  (HUD + screens), utils.js (RNG + geometry).
- Balance: dash cooldown 0.9 s; stage-3 farmer chase 215, cook 220
  (player walk 205), cook vision 230 — chasers stay faster than a walk,
  so a chase still threatens, but a dash breaks it.
- Playtests (headless Chromium, CDP driver /tmp/cdp.mjs):
  - Clean-load copy (game/ copied alone, served on its own port):
    title -> playing, zero console errors.
  - Autopilot seed 1: ESCAPED in 46 s, score 3675 — winnable.
  - Autopilot seed 2 (before final tuning): reached stage 3, CAUGHT at
    44 s, score 2860. Traced: the kitchen's two chasers converged on the
    bot. Tuning: dash cooldown 1.1 → 0.9 s, stage-3 farmer chase 230 →
    215, cook chase 240 → 220, cook vision 250 → 230.
  - After final tuning: autopilot seed 1 ESCAPED in 46 s, score 3675;
    seed 2 ESCAPED in 43 s, score 3695. Zero console errors on all runs.
- Screenshots: 4 real renders, 1280x800 JPEG, quality 82, each <=256 KiB
  (77,401 / 54,345 / 55,686 / 45,660 bytes).
- main.ts proof run: exit 0 twice, outputs byte-identical; dossier.json
  373,753 B.
- (kit check + submission results go here)
