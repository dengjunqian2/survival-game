# Emberfall Vale — verification record

Game: **Emberfall Vale** — a complete 2D survival game for the make.fun bounty
`best-survival-game-20261130-2200` ($100 USDC on Solana, deadline 2026-12-02 06:00 Beijing).
Built 2026-12-01, work directory `~/workspace/survival-game/`.

## 1. Bounty checks (from the bounty page, official kit, requirements API)

| Item | Result |
|---|---|
| Free entry | Yes — no fee |
| AI allowed | Yes — page says "Enter with your agent" |
| Deadline | 2026-12-02 06:00 Beijing (2026-12-01 22:00 UTC) |
| Age | 18+; user is 19 |
| Prize | $100 escrowed on Solana (escrow `D212yd12Sm866HieTF3QDher1Vc2MgLN6HTWkY1hNzS4`, funded 2026-11-29 22:06:42 UTC) |
| Places | 50 paid: 1st $20, 2nd $11, 3rd $7, 4th $5, 5th $3, 6–14th $2, 15–50th $1 |
| Deliverable | Public GitHub repo created after the competition opened (2026-11-30 22:00 UTC), OSI licence, root `main.ts` (Node 22), `vendor/makefun-game.ts` copied unchanged, `game/` static files, 3–4 screenshots, AI build record |
| Judging | AI judges pairwise on screenshots + source outline; warm-up vs 4 house games, final top 200 Swiss + top-40 playoff; top 3 human-reviewed within 30 min |

## 2. What was built

Asha, a lone forager, in a seeded 2600×1900 vale. 150-second days (dawn/day/dusk/night/late night).
Gather wood/stone/berries/mushrooms/fiber with E; craft campfire (wards wolves), torch (portable light),
spike wall (blocks wolves), spear (26 dmg vs 10 fists); health + hunger; eating (Q/F/G); wolves spawn at
dusk and hunt at night; night cold without fire; score; survive 3 days to win. Synthesised WebAudio
(chop/pickup/craft/howl/crackle/chime), day–night lighting with firelight holes, drifting clouds,
particles, floating text, off-screen wolf warnings, screen shake, camera lead. No network requests:
every asset is drawn on canvas or synthesised.

All game code was written by the agent in this session (10 modules under `game/src/`, ~2,250 lines after the
optimization pass of 2026-12-01 morning — see §6).
`vendor/makefun-game.ts` is the kit file copied byte-identical (sha256 verified); `main.ts` is a
compact hand-in program written for this entry (it does not copy the starter's rejection-report code).

## 3. Local verification (all run 2026-12-01, after the final fixes)

### Playwright play-test — 16/16 checks passed (`devtools/test.mjs`)
- Title screen shows; click starts the game.
- Gathering yields wood (tree 3 hits → +3 wood, stump left behind).
- WASD moves the player (dx=122 in 0.7 s).
- Campfire crafts and costs resources (10 wood → 5); torch crafts; spear crafts.
- Wolves spawn at dusk (2 on night 1); spear kills a wolf, drops +2 meat.
- Eating a berry restores hunger (40 → 58).
- Surviving day 3 wins the game (state `win`).
- Four staged screenshots render in `play` state.
- No console or page errors.

### Screenshots — inspected by eye, then re-shot after fixes
- `1-dawn.jpg` (61,878 B), `2-gather.jpg` (63,496 B), `3-dusk.jpg` (60,017 B), `4-night.jpg` (55,898 B);
  all 1280×800 JPEG, each ≤ 256 KiB. Real renders of the game in headless Chromium 131.
- Fixes made after the first look: trees/rocks were invisible (missing `regrow: 0` on tree/rock nodes —
  the render filter dropped them); top-right panel text overflowed; bottom hints overlapped the craft
  panel; "Day 1 ☀ Day" relabelled "Day 1 ☀ Midday"; spawn dirt patch softened; dawn cover composed
  (tree + berry bush placed beside the player). Re-ran the full test after every fix: 16/16.
- The optimization pass (§6) re-shot all four after visual review; sizes above are the final ones.

### Submission gates (self-check)
- game_files: 11 files, 66,760 bytes; index.html 651 bytes — PASS.
- references: no http(s), no absolute/parent paths — PASS.
- screenshots: 4 files, sizes/dimensions above — PASS.
- dossier_matches: `main.ts` run twice → byte-identical `out/`; independent `buildDossier` rebuild
  matches `out/dossier.json` byte-for-byte (385,736 bytes; text 67,539 bytes ≤ 163,840) — PASS.
- js_parses: `node --check` clean on all 10 modules; `main.ts` runs and writes the dossier — PASS.

### Official kit check (`makefun check --kit . --repo ~/workspace/survival-game --worktree`)
- 4 passed: competition_open, snapshot (38 files, 1,055,064 bytes, within caps), license_osi (MIT), entrypoint (main.ts → node22).
- 1 failed: **transcripts_present** — no transcripts uploaded. Expected: the transcript bundle is made
  by the parent agent from this session (bundle must run from the top-level agent once subagents finish).
  Note: with no transcripts the check also reports authorship as 0/3332 lines; the bundle is what
  establishes that the ~1,900 game lines were authored in-session.
- 5 "at submission" items (repo_public, repo_owner, repo_created_after_open, commit_in_repo,
  duplicate_snapshot) — all expected: the GitHub repo does not exist yet; they are resolved by creating
  the public repo, pushing, and submitting.

## 4. Files

```
~/workspace/survival-game/
  main.ts                  hand-in program (copies game/ + screenshots/ to /output, writes dossier.json)
  serve.ts                 local play-test server (http://localhost:8080)
  shots.json               4 screenshot definitions (1-dawn, 2-gather, 3-dusk, 4-night)
  README.md                badges + how to run + how to play
  LICENSE                  MIT
  .gitignore               out/, devtools/, requirements.json
  requirements.json        fetched competition requirements (local reference, not committed)
  vendor/makefun-game.ts   kit file, byte-identical copy
  game/index.html          canvas + module entry
  game/src/config.js       tuning constants
  game/src/random.js       seeded RNG
  game/src/world.js        world generation, nodes, collision
  game/src/input.js        keyboard/mouse (edge-triggered presses)
  game/src/entities.js     player + wolves
  game/src/craft.js        gathering + crafting
  game/src/audio.js        synthesised WebAudio sounds
  game/src/render.js       all drawing: world, creatures, lighting, HUD, screens
  game/src/shots.js        deterministic staged screenshot scenes
  game/src/main.js         game loop, state machine, camera, spawning
  screenshots/1-dawn.jpg 2-gather.jpg 3-dusk.jpg 4-night.jpg
  devtools/test.mjs        Playwright play-test + screenshot harness
  devtools/ (node_modules) Playwright + Chromium Headless Shell 131 (gitignored)
  out/                     last main.ts output (dossier.json + game/ + screenshots/)
  VERIFICATION.md          this file
```

## 5. Still to do (not this agent's job)

1. The GitHub repo `dengjunqian2/survival-game` exists (created 2026-12-01 07:37, latest commit
   `067b1341183cef8260f12203bdea904e31caac85`). **The §6 changes below are NOT yet in it** — re-upload
   the 12 changed files (§6 file list) and set About if it is not already set.
2. Re-bundle the build transcripts (`makefun bundle`, from the top-level agent, whole sessions incl.
   subagents) — the existing bundle predates the §6 changes — and re-run
   `makefun check --transcripts <bundle>` until it passes.
3. Submit the entry on make.fun before 2026-12-02 06:00 Beijing (daily max 10 submissions, 20 total;
   the last submission is the final entry).
4. The user signs the entry on his phone in Phantom — only he can do this.

## 6. Optimization pass — 2026-12-01 morning (before the noon signature)

Goal: raise the judging rank. The judge sees screenshots + source outline first, so most of the
work is visual; the rest is gameplay depth that reads in the outline. Every change was verified
with the full Playwright suite (16/16, no console/page errors) after each round of edits.

### What changed and why it is better

**Visuals (screenshots are the first thing the judge sees)**
- **The dawn cover shot is actually dawn now.** It was staged at day-fraction 0.12, which is
  midday — the "dawn" screenshot showed flat daylight and the label read "Midday". It is now
  0.04, inside the dawn phase: the label reads "Dawn", the purple dawn tint applies, and a warm
  sunrise glow sits in the top-right corner. Dusk got the matching sunset glow (top-left).
  Dawn lighting deepened slightly (0.14 → 0.18, warmer purple tint).
- **The world is grounded.** Trees and rocks now cast soft shade discs on the pre-rendered
  ground, so nothing floats; a fine speckle pass stops the grass being one flat wash.
- **The pond is dressed.** Lily pads on the water, reed tufts along the near edge — the biggest
  flat shape in the frame now has detail.
- **Tree variety.** About a third of the trees are now pines (stacked triangles, darker green),
  seeded per world, so the vale is not one repeated lollipop silhouette.
- **Clouds are shade now, not stains.** They were white 0.10 ellipses that read as fog patches;
  they are dark 0.10 shade, which is what the code comment always said they were.
- **Wolves read against the grass.** Dark outlines on body and head, bigger brighter eyes with
  a highlight — the threat is visible at a glance instead of grey-on-green.
- **Ambient life.** Fireflies drift and pulse after dark; leaves and pollen drift through the
  daylight. Both are cheap screen-space draws, seeded by index.
- **The gather shot's wolf was off-frame.** It was placed at a world-anchored spot that landed
  at screen y = −216 (verified with a Playwright probe — the staged tree can sit anywhere in a
  400 px radius). It is now placed relative to the player, at screen (940, 180), clearly visible
  watching from the trees. All dusk/night wolves were probe-verified in-frame too.

**Gameplay depth (reads in the source outline)**
- **Alpha wolf.** From night 2 the pack has one alpha: 85 HP (vs 55), +12 speed, 12 bite damage
  (vs 9), drops +3 meat (vs 2), drawn 20% larger with darker fur and a pale chest, worth double
  score. The night screenshot's lead wolf is the alpha.
- **Nights escalate.** Every wolf gains +5 speed per night beyond the first, so night 3 is
  genuinely harder than night 1 instead of just more numerous.
- **Ambient audio.** A soft wind bed (looping filtered noise with a slow breathing LFO) starts
  on first user gesture; a few birds chirp at each new dawn. Both respect mute.

### Verification after the pass (2026-12-01, ~07:50)
- Playwright play-test: **16/16 passed** (run twice after the edits; the second run followed the
  wolf-placement and glow-strength fixes). No console or page errors.
- Screenshots re-shot by the test harness (real renders, 1280×800 JPEG, all ≤ 256 KiB) and
  inspected by eye: dawn reads as dawn with the sunrise glow, pines and shade discs visible,
  gather wolf in-frame, alpha wolf prominent in the night shot, fireflies visible at night.
- `node --check` clean on all 10 game modules. No http(s) references in `game/` or `main.ts`.
- `main.ts` run twice (`MAKEFUN_OUTPUT_DIR`): **byte-identical** `out/` (dossier 400,989 bytes);
  independent `buildDossier` rebuild from the kit's starter vendor matches `dossier.json`
  byte-for-byte.
- Official kit check (no transcripts — the bundle predates these edits): 4 passed
  (competition_open, snapshot, license_osi, entrypoint), 1 failed (`transcripts_present`,
  expected; the parent re-bundles after syncing), 5 "at submission" items.
- game/ is still 11 files (75,547 bytes); no file was added or removed.

### Files changed by this pass (parent: re-upload these 12 to the GitHub repo)
- `README.md` (alpha wolf + ambient lines)
- `game/src/config.js` (alpha + per-night speed tuning)
- `game/src/world.js` (pine flag on trees)
- `game/src/entities.js` (wolf alpha/speed/bite/meat fields, `spd` getter)
- `game/src/main.js` (alpha spawn + speed scaling, per-wolf bite/meat, birdsong on new day)
- `game/src/render.js` (ground shade/speckle/reeds/lily pads, pines, wolf outlines/eyes/alpha,
  cloud shade, dawn/dusk horizon glow, fireflies + drifting leaves)
- `game/src/shots.js` (dawn at 0.04, gather wolf relative to player, alpha in the night shot)
- `game/src/audio.js` (wind bed, birdsong)
- `screenshots/1-dawn.jpg`, `2-gather.jpg`, `3-dusk.jpg`, `4-night.jpg` (all re-shot)
- Not changed: `main.ts` (output format untouched), `vendor/makefun-game.ts`, `game/index.html`,
  `game/src/craft.js`, `game/src/input.js`, `game/src/random.js`, `serve.ts`, `LICENSE`, `.gitignore`.

## 7. Second optimization pass — 2026-12-01 late morning (before the noon signature)

Goal: same as §6 — raise the judging rank by making the first thing the judge sees
(the screenshots) read instantly, and the first 30 seconds of play clearer. Visual-only
changes this time; no mechanic, balance, or audio change. Everything is additive drawing
or staging; no module was rewritten.

### What changed and why it is better

**Sky — the night and dawn shots now read at a glance**
- **Stars and a moon at night.** The night shot used to be dark green with a fire hole;
  it now has ~70 twinkling stars over the upper screen and a pale cratered moon with a
  soft halo (top-right, just below the score panel). Dusk gets a faint version of both.
  Drawn on the main canvas after the dark overlay, so the firelight holes never eat them.
- **A visible sun disc at dawn and dusk.** The horizon glow alone read as haze; there is
  now a solid warm disc with a bright core — sunrise top-right in the dawn cover,
  sunset top-left in the dusk shot.

**Fire and water — the two focal points have life**
- **Embers rise off every campfire.** Five deterministic drifting embers per fire
  (pure function of game time, no state), visible in the dusk and night shots.
- **Sun glints on the pond.** Five pulsing sparkle crosses on the water in daylight
  (dawn/day/dusk only), so the pond catches the eye in the dawn cover.

**Framing**
- **A soft vignette** (radial, 0 at centre → 0.16 at the corners) pulls the eye to the
  middle of the vale in every shot; HUD panels are drawn after it, so they stay crisp.
- **Dawn cover staging:** a mushroom now sits in the near foreground
  (screen (718, 518)) beside the tree and berry bush already placed by §6.
- **Dusk staging:** a third wolf now stands at the far tree line (screen (190, 100)),
  near the setting sun, so the shot has depth behind the fire.

**First 30 seconds**
- The start toast now tells the player exactly what to do first:
  "Day 1 — chop a tree with E, then build a campfire (key 1)" instead of the generic
  "gather, build, survive". String change only; no logic touched.

### Verification after the pass (2026-12-01, ~11:00)
- Playwright play-test: **16/16 passed, run twice** (second run after all edits).
  No console or page errors.
- Screenshots re-shot by the test harness (real renders, 1280×800 JPEG, all ≤ 256 KiB)
  and inspected by eye: sunrise disc + pond glints in the dawn cover; gather wolf
  in-frame watching from the trees; sunset disc + three wolves + fire glow at dusk;
  stars, moon, alpha wolf and spear swing at night.
- Staged-element probe (`devtools/probe-shots.mjs`, Playwright): every wolf, fire,
  wall and the dawn foreground mushroom verified in-frame with screen coordinates —
  dawn mushroom (718, 518); gather wolf (940, 180); dusk wolves (800, 230), (350, 550),
  (190, 100), fire (550, 450), wall (760, 480); night alpha (750, 330), wolves
  (360, 280), (980, 580), fire (570, 480), wall (830, 510).
- `node --check` clean on all three edited modules. No http(s) references in `game/`
  or `main.ts`.
- `main.ts` run twice (`MAKEFUN_OUTPUT_DIR`): **byte-identical** `out/`
  (dossier 411,987 bytes, up from 400,989 because the game source and screenshots grew).
- game/ is still 11 files; no file was added or removed.

### Files changed by this pass (parent: re-upload these 9 to the GitHub repo)
- `README.md` (sky/atmosphere line)
- `game/src/main.js` (start toast wording only)
- `game/src/render.js` (sun disc, stars + moon, embers, pond sparkles, vignette)
- `game/src/shots.js` (dawn mushroom, dusk third wolf)
- `screenshots/1-dawn.jpg`, `2-gather.jpg`, `3-dusk.jpg`, `4-night.jpg` (all re-shot)
- Not changed: `main.ts`, `vendor/makefun-game.ts`, `game/index.html`, `game/src/config.js`,
  `game/src/world.js`, `game/src/entities.js`, `game/src/craft.js`, `game/src/input.js`,
  `game/src/random.js`, `game/src/audio.js`, `serve.ts`, `LICENSE`, `.gitignore`.
- Note: §5 item 2 still applies — the transcript bundle predates this pass too, so the
  parent re-bundles before submitting; the bundle must cover this session as well.

## §8 Third optimization — warm sun, butterflies, pond light, craft readability (2026-12-01)

Round 3, visual/presentation only — no mechanics, tuning values, or audio changed.
All six changes are in `game/src/render.js`; no other source file touched.

### What changed and why it is better

**Sun — the disc now reads as a low sun, not a white ball**
- The dawn/dusk disc was a flat pale-yellow circle with a white core; in both
  shots it read as a white blob. It is now a radial gradient: bright core,
  gold middle, orange rim (dawn gold, dusk deeper orange). Dawn and dusk shots
  both show a warm golden sun at a glance.

**Daylight life — butterflies**
- The midday (gather) shot was the flattest of the four: a big green field with
  little moving in it. Six deterministic butterflies now drift through the
  daylight (dawn/day phases), two flapping wings each, in pale yellow, cream
  and blue. Pure functions of game time and index, like the fireflies and
  leaves — no state, no randomness at draw time.

**Pond — low-sun streak**
- The pond dominates the dawn cover but was flat blue. At dawn and dusk a warm
  translucent streak now lies across the water toward the sun side (gold at
  dawn, orange at dusk), so the cover has a second warm focal point.

**Moon — craters you can actually see**
- The night moon's craters were nearly invisible at JPEG quality. They are now
  larger, darker (grey-blue) and one more was added; the craters read clearly
  in the night shot.

**Fire — the glow breathes**
- The warm firelight glow in the dark overlay had a fixed radius; it now
  pulses gently with the flame (`190 + sin(time*9 + x)*14`), so dusk and night
  fires feel alive.

**Readability — affordable crafts are underlined**
- The craft strip already coloured affordable recipes gold, which is easy to
  miss in a screenshot. Affordable recipes now also get a gold underline.
  Verified against the dawn shot by cropping the strip: Campfire (4 wood /
  2 stone, needs 5 / 3) correctly grey with no underline; Torch, Spike Wall
  and Spear correctly gold with underlines.

### Considered and not done
- A persistent objective checklist in the HUD: the toast + objective line
  already cover the first 30 seconds; a checklist would crowd the top bar.
- Moving the gather-shot wolf closer: it is already in-frame and readable at
  (940, 180); moving it would only re-stage a shot that already works.
- Title-screen polish: the judge sees the four staged screenshots + source,
  so title-screen work would be invisible to the pairwise comparison.

### Verification after the pass (2026-12-01, ~12:00)
- Playwright play-test: **16/16 pass, run twice**, no console/page errors.
- Screenshots re-shot by the test harness (real renders, 1280×800 JPEG, all
  ≤256 KiB) and inspected by eye: warm golden sun + pond streak + butterflies
  in the dawn cover; butterflies and all-four craft underlines in the gather
  shot; warm sunset disc + fire glow at dusk; cratered moon, stars, alpha wolf
  and spear swing at night.
- Staged-element probe (`devtools/probe-shots.mjs`): every wolf, fire, wall
  and the dawn foreground mushroom verified in-frame — dawn mushroom
  (718, 518); gather wolf (940, 180); dusk wolves (800, 230), (350, 550),
  (190, 100), fire (550, 450), wall (760, 480); night alpha (750, 330),
  wolves (360, 280), (980, 580), fire (570, 480), wall (830, 510). Same
  coordinates as round 2; staging untouched.
- `node --check` clean on render.js. No http(s) in `game/` or `main.ts`.
- `main.ts` run twice (`MAKEFUN_OUTPUT_DIR`): **byte-identical** `out/`
  (dossier 420,325 bytes, up from 411,987 because the screenshots grew);
  independent `buildDossier` rebuild byte-identical to the shipped dossier.

### Files changed by this pass (parent: re-upload these 7 to the GitHub repo)
- `README.md` (sky line)
- `VERIFICATION.md` (§8 added)
- `game/src/render.js` (sun gradient, butterflies, pond streak, moon craters,
  fire flicker, craft underline)
- `screenshots/1-dawn.jpg`, `2-gather.jpg`, `3-dusk.jpg`, `4-night.jpg` (all re-shot)
- Not changed: `main.ts`, `vendor/makefun-game.ts`, `game/index.html`,
  `game/src/config.js`, `game/src/world.js`, `game/src/entities.js`,
  `game/src/craft.js`, `game/src/input.js`, `game/src/random.js`,
  `game/src/audio.js`, `serve.ts`, `LICENSE`, `.gitignore`.
- Note: §5 item 2 still applies — the transcript bundle predates this pass
  too, so the parent re-bundles before submitting; the bundle must cover this
  session as well.
