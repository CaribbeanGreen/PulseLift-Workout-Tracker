# Handoff: rebuild the workout tracker first

Written 30 November 2026, last updated 30 November 2026 during step 6c (cards and Studio use the Human for 161 of 165 exercises).

## Next action

**Continue step 6c** (see step 6 below). Session of 30 Nov stopped at about 81% of the 5-hour limit with everything committed and pushed. Concretely, next:
1. Fix the last 3 skipped poses (`cable-pulldown` needs a seat or kneeling setup; `childs-pose-traction`; `anatomical-mannequin` is a display pose and can probably be dropped), then empty `HUMAN_RETARGET_SKIP`.
2. Retire `anatomical3d.js` drawing: keep `POSE_BUILDERS` and `evaluateRepCycle` as data (perhaps move them to `js/data/poses.js`), and remove the old WebGL viewer, the old Studio modal and the card toolbar code.
3. Replace the beta "360° Studio" for unguided exercises with a proper page like the guide (phases, muscles, cues).
4. Unify the tracker and guide nav labels.
Then step 7 (exercise coverage) and step 8 (offline: vendor Three.js). Steps 1–5, 6a and 6b are done, committed and pushed. The user wants steps run back to back without asking, until usage reaches about 90%. Optional follow-ups to step 4 are listed under step 4 below. Commits and pushes to `feature/human-model` happen without asking the user.

## App file map (after step 3)

`script.js` no longer exists. The app code lives in `js/` as **classic scripts sharing one global scope**, loaded by `index.html` in this order (the order matters; `sw.js` lists the same files):

| File | Holds |
|---|---|
| `js/data/form-guides.js` | **Single source of coaching text**: `FORM_GUIDE_CONTENT` (8 guides: summary, rx, muscles, 4 phases with cue and breath, demonstrated mistake, other mistakes, callouts), `FORM_GUIDE_LINKS` (exercise id → guide id), `FORM_GUIDES`, `getFormGuide(exId)`. Also loaded by `prototype/index.html` and `prototype/library.html` |
| `js/data/program.js` | `WORKOUT_PROGRAM` (Day A/B), `formGuideLinkHtml`, `getResolvedExerciseData` |
| `js/data/library-data.js` | `MUSCLE_FRIENDLY_LABELS`, `EXERCISE_LIBRARY_SECTIONS`, `makeEx`, `EXERCISE_LIBRARY_DATA` (165). Entries with a guide carry `guideId` and a non-enumerable `guide` (never saved to backups) |
| `js/storage.js` | Storage keys, `appState`, `workoutHistory`, all four backup layers, export/import, snapshots |
| `js/sound.js` | Web Audio chimes |
| `js/ui.js` | Shared DOM refs (tracker and page views), `showToast`, `escapeHtml` |
| `js/planner.js` | Moderate-plan coach, equipment filter, routine reorder/swap (`handleRoutineRearrangeClick`) |
| `js/tracker.js` | Day stats, exercise cards, 360° Studio modal, tracker event handlers |
| `js/history.js` | History drawer and page, backfill ("Forgot to key in data?") modal |
| `js/timer.js` | Rest timer |
| `js/pwa.js` | Service worker registration, install prompt |
| `js/tutorial.js` | Tutorial modal and guided tour |
| `js/library.js` | Library page, mannequin muscle filter |
| `js/nav.js` | `switchPageView`, page nav buttons, `hashchange` |
| `js/main.js` | First render and backup recovery (must load last) |

Rules for these files: function declarations can live in any file. A top-level statement that *runs at load time* may only use things from files loaded before it (or earlier in the same file). Converting to ES modules would be a later, separate change.

Branch: `feature/human-model` (never merge into `main` until the rebuild is finished and reviewed).

## Decision (30 November 2026)

**Priority changed.** Finish rebuilding the workout tracker itself before doing any more work on characters.

- **Now:** the tracker app (routine, plan builder, library, history, rest timer, backup), rebuilt on the new design and the new 3D engine, using only the **Human** model (the grey muscular figure).
- **Later:** the character selector and ZZZ characters, including making them realistic (custom styles per character, goofy animations, physics checks on the other 68 models). Leave that code in `prototype/proto.js` as it is: don't extend it, and don't delete it.

The background (v19 code, problems found, design goals) is in `docs/REPORT.md`. The prototype's history and how it works are in `TO-BE-CONTINUED.md`.

## Where things stand

| Part | State |
|---|---|
| Tracker (root `index.html`, `js/`, `style.css`, `anatomical3d.js`) | v19 behaviour, code split into `js/` (step 2), plus "Form guide" links (`FORM_GUIDES` in `js/data/program.js`). Service worker cache is `pulselift-workout-v21` |
| Form guide (`prototype/`) | 8 exercises on the Human model, exercise list page, shared nav. Separate design from the tracker |
| GitHub clone `C:\Users\Administrator\GitHub\PulseLift-Workout-Tracker` | In sync with the working copy. Commit `05a0edd` (17 November work and this handoff) pushed on 30 November |

## Rebuild plan

Steps follow REPORT.md sections 2.6 and 3.4–3.6. Do them in order and check each one in the browser (desktop and a 375 px phone width) before starting the next.

1. **[DONE 30 Nov, `05a0edd`] Sync and safeguard.** `.gitignore` already covered `zzz/`. The snapshot's `source/` folder and the history screenshots stay local on purpose (personal data). Add `prototype/models/zzz/` and `prototype/models/zzz/_zips/` to `.gitignore` in the clone *first*, then copy the 17 November work across and commit it on `feature/human-model`.
2. **[DONE 30 Nov] Split `script.js`** into the 14 files above. It was split mechanically by a parser script: statements are unchanged, function declarations moved between files, and load-time statements kept their original order (only the library data moved earlier). A checker found no new load-order risks, and it did flag a deliberately broken order. Tested on a separate port (8766, so separate browser storage) with a copy of the backup: no console errors, history restored from disk (2 workouts), and set tick → timer, Day B, library search (32/165 for "squat"), history page, drawer, backfill, tutorial and the 360° Studio all work. Old and new versions gave identical results on the same checks. Real data was backed up first to `backups/pre-split-2026-11-30.json`. Not checked: phone width, and the real 8765 origin. Original brief: split into modules: storage/backup, tracker, plan builder, library data, timer, history. Make no behaviour changes in this step, and confirm the backup still merges all four sources (localStorage, IndexedDB, `window.name`, `server.py` disk). Treat workout history as sacred: back up `workout-backup.json` before any test run.
3. **[DONE 30 Nov] Merge exercise data.** The guide's text moved out of `prototype/exercises.js` into `js/data/form-guides.js`. `exercises.js` now keeps only motion (`MOTION`: placement, `timing: downFirst|upFirst`, torso/arm/leg poses) and merges the text in, so its exports are unchanged. A script checked that `EXERCISES` and `FORM_GUIDES` came out identical. Tested on port 8766: tracker 9/9 guide links, library 9 links, guide library 8 cards, squat guide page renders with the Human, and the mistake banner works; no errors except the expected `zzz/manifest.json` 404 in the clone. **Adding a guide now means:** text in `form-guides.js` (plus a `FORM_GUIDE_LINKS` entry), motion in `prototype/exercises.js` `MOTION`, and the id in `EXERCISE_ORDER`. Original brief: merge the guide's `prototype/exercises.js` data model into it so one exercise entry carries both the tracker fields and the form-guide fields.
4. **[4a DONE 30 Nov] Phone overflow fixed:** at 375 px the page used to lay out 1003 px wide (header row could not wrap; the timer bar just followed the page width). A `@media (max-width: 720px)` block at the end of `style.css` now wraps the header, puts the page nav on its own row that scrolls sideways, and lets the plan builder's columns shrink. Measured at 375 px: tracker, planner, library, history, tutorial, backfill, 360° Studio and history drawer are all exactly 375 px wide. Desktop rules are untouched (the block only applies ≤720 px). Seen while testing, for 4b: the fixed rest-timer bar covers about a quarter of a phone screen. **[4b DONE 30 Nov] One design.** The tracker now uses the form guide's dark studio palette: a script mapped every teal and slate colour in `style.css` (239 values), `index.html`, `manifest.json`, `icon.svg` and `js/timer.js` onto the guide's near-black panels and warm heat accent (`#ffb24a` / `#ff6a2b`), and the font stack matches the guide. Rose stays for Day B and warnings, and the red-orange stays for muscles. The header now has the brand on one row and the page nav on its own one-line row at every width (the nav used to squash into two-line labels on desktop). On phones the rest timer is compact (12% of the screen, was about 25%) and the brand subtitle is hidden. In the old 3D viewer (`anatomical3d.js`), only the background and the 2D label accent were recoloured; its body materials are left alone until step 6 replaces it. Checked at 1280 px and 375 px: tracker, planner, library and history all match, nothing is wider than the screen, there are no errors, and set tick, tutorial and backfill still work. **Possible follow-ups:** the tracker and guide navs still use different labels ("2-Day Routine / Plan Builder & Coach / Exercise Library / History & Analysis / Form Guide" vs "Tracker / Weekly plan / Form guide / History"); unify them when the guide becomes the exercise page (step 6). The sticky header is still about 155 px tall on a phone. Use the guide's dark studio look for the tracker, plan builder, library and history. Make it phone-first, and fix the sideways overflow (problem 2: the page lays out 974 px wide on a 390 px screen).
5. **[DONE 30 Nov] Library paging.** `js/library.js`: each section shows its first 6 cards (12 when one section is picked), and a "Show N more (M left)" button appends the next batch without re-rendering, so 3D viewers already on screen keep running. Any filter change starts the paging again, and the "Showing X of 165" count still reports all matches. The card HTML is now `libraryCardHtml(ex)`. Measured with everything shown: 30 cards instead of 165, about 1,400 elements instead of 7,100, page height 25,000 px instead of 120,000 (26,000 instead of 121,000 on a phone), and render time 7 ms instead of 36 ms. Checked: Show more, a whole section to the end (45/45), search, single section, 3D mounting on appended cards, and no errors. Original brief: load exercises in pages or by filter, not all 165 at once.
6. **[6a DONE 30 Nov] Human Studio.** For the 9 exercises with a guide, the tracker's "360° Studio" (from tracker cards and library cards) now opens `#humanStudioModal`: the guide page in an iframe (`prototype/index.html?exercise=<id>&embed=1&character=human`), with an "Open full page" link. `?embed=1` hides the guide's top bar, the "Log this" link and the character/settings card (`.embed` rules at the end of `proto.css`). Closing (button, backdrop or Escape) sets the iframe to `about:blank`, so only one Human view ever runs. Other exercises still open the old Studio. Code: `openHumanStudioModal` / `closeHumanStudioModal` in `js/tracker.js`. Tested at 375 and 1280 px; no errors. **[6b DONE 30 Nov] Posters.** Tracker and library cards for exercises with a guide show a still image of the Human (`prototype/posters/<guide id>.webp`, 600 px wide, about 6 KB each) and a "Play 3D form guide" button that opens the Human Studio. No old viewer is created for those cards (`humanPosterHtml()` in `js/data/program.js`; `FORM_GUIDES[ex.id]` checks in `js/tracker.js` and `js/library.js`). The posters are made by `tools/capture-posters.mjs`: headless Chrome, Lively off, paused at 60% of the rep, overlays hidden. Re-run it when a guide's motion changes or a guide is added. Day A now runs 1 old live viewer instead of 4. **[6c SPIKE DONE 30 Nov] Old poses on the Human.** `prototype/retarget.html?pose=<old pose id>&t=<0..1000>` (code in `prototype/retarget.js`) drives the Human from any of the 36 old pose builders. `anatomical3d.js` now also exports `PulseLift3D.poseBuilders` and `evaluateRepCycle`. Method: retarget by bone direction. Old space (+X forward, left −Z) becomes Three.js space (+Z forward, left +X). Torso and head bones get a frame of spine segment plus hip or shoulder line; arm and leg bones get limb direction plus bend plane, which stays the same when a limb is straight. The pelvis is placed by leg-length scale, and orange dots show the old joints. Results checked: goblet squat good; bent-over row good; push-up gives a working face-down plank (so floor exercises are possible); floor press is lying correctly but the torso looks slightly twisted. **Known gaps:** hands are not rotated; no props (dumbbells, bar, bench); the human's shoulders and hips are wider than the old figure's, so hands land slightly off the old wrist dots; the texture 404s in the console are harmless (hair, eye and skin textures the guide never uses). **6c progress (30 Nov):** (1) `retarget.html?sheet=1` renders a contact sheet of all 36 poses at their peak; open it at a wide window size (about 1800×1600). About 28 look right; 5 look wrong: `anatomical-mannequin` (a display pose, twisted), `bb-deadlift` (odd hunched torso), `childs-pose-traction` (tangled), `core-decompression`, and `cable-pulldown` (no seat). (2) Props are drawn: dumbbell pairs, goblet dumbbell, barbell (with plates), kettlebell and the flat bench (the old renderer's box sizes). They are anchored to the Human's hands, keeping each prop's offset from the old wrists, so they sit in the hands even though the arms land differently. Pull-up bar, dip bars, cable rig and med ball are not drawn yet. Hands do not grip yet (fingers stay open). (3) **Done:** the Studio now shows the Human for exercises *without* a guide too. `openHumanStudioModal` in `js/tracker.js` opens `prototype/retarget.html?pose=<poseId>&embed=1` (badge "3D HUMAN · BETA"); embed mode hides the pose picker and the debug dots. Poses in `HUMAN_RETARGET_SKIP` (the 5 bad ones) still open the old Studio. Tested: incline press (bench-press motion), renegade row (push-up motion), a deadlift-based exercise falls back to the old Studio, and guided exercises still open the full guide. Pull-up bar, dip bars, cable column and med ball are now drawn too; bars snap to the Human's grip height, and cables run from the anchor to the hands. **Next for 6c:** fix the 5 bad poses (then empty `HUMAN_RETARGET_SKIP`) Hand grip done: when any prop is held, finger bones curl about their local Z axis (`setGrip`; `?gripAxis=` / `?gripSign=` exist for tuning), and hands are relaxed otherwise. (4) **Done:** posters for the 31 good poses (`prototype/posters/pose-<pose id>.webp`, made by `retarget.html?poster=1` through `tools/capture-posters.mjs`; set `ONLY_POSES=1` to skip the guide posters). Cards now use `humanCardPosterHtml(ex)` (in `js/data/program.js`, together with `HUMAN_RETARGET_SKIP` and `humanRetargetPoseId`): the guide poster if the exercise has a guide, otherwise the pose poster with "Play 3D (beta)". **Only 4 of 165 exercises still use an old live viewer** (update: `core-decompression` was also checked, with 0° bone error and a valid lying tabletop pose, and taken off the skip list; Day A now has no old viewers at all; skip list = `anatomical-mannequin`, `childs-pose-traction`, `cable-pulldown`). Earlier note: `bb-deadlift` was checked from the side (every bone matched its target; the odd look was the three-quarter camera angle) and taken off the skip list, so its 7 exercises now use the Human. The 4 skipped poses left are `anatomical-mannequin`, `childs-pose-traction`, `core-decompression` (Russian twist, hollow hold, bicycle crunch, decompression) and `cable-pulldown` (lat pulldown, straight-arm pulldown, triceps pushdown, cable crunch; it needs a seat or kneeling setup). Debug helpers: `window.__retarget` exposes `B` (bones), `REST` and `J` (last joints), and `applyPose(id, repT)` works even when the tab is in the background. **Remaining for step 6:** fix those 4 poses, then retire `anatomical3d.js` drawing completely (keep only its pose builders as data); and unify the tracker and guide nav labels. Earlier note: convert the old pose builders to the Human through the two-bone IK, so that every exercise can use it. Original brief: Replace `anatomical3d.js` cards and the 360° Studio with the Three.js Human from the prototype. Show one live viewer at a time, with still images on cards. Reuse the old pose builders through the two-bone IK.
7. **Exercise coverage.** Bring the core set up to 30–40 exercises with full form guides (the recommended scope; the user has not confirmed it yet). Add a face-down placement for push-ups and planks. Keep the joint rule: elbows and knees are never fully straight (about 20° of bend at minimum).
8. **Offline.** Vendor Three.js (and later ammo.js) locally, and update `sw.js` caching to match.

Each step is a separate commit on `feature/human-model`.

## Rules to keep

- Never commit or publish `prototype/models/zzz/`: the models are miHoYo's and cannot be redistributed.
- `workout-backup.json` and `backups/` are personal data and git-ignored. Opening the app rewrites `workout-backup.json`.
- Work in `D:\CODES\workout-tracker` (no git), test locally, then copy to the clone and commit. Never push to `main`.
- `sw.js` must keep skipping `/prototype/` (or whatever path the new 3D files use), or stale files get served.

## Open questions for the user

- Launch scope: a core 30–40 exercises first, or all 165?
- Should the rebuilt app replace the root files directly, or be built in a new folder and switched over at the end? Building in a new folder is safer, because the old tracker keeps working for daily logging.

## Running locally

```bash
python server.py 8765
```

App: `http://localhost:8765/`. Form guide: `http://localhost:8765/prototype/`.
