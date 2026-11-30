# To be continued — human-model update

> **30 November 2026: priority changed.** Rebuild the tracker first; characters and the character selector come later. Start from `HANDOFF.md`. This file is now background on the prototype.

Last updated: 16 November 2026. Branch: `feature/human-model` (not complete; do not merge into `main`).

## Done

- Proposal agreed in outline. **Decision: smooth grey faceless mannequin** (not the skinless anatomy figure).
- Snapshot of v19: `docs/snapshot-v19-2026-11-16/` (screenshots of every view, capture script).
- Detailed report: `docs/REPORT.md` (current code, problems found, proposed update).

## Prototype (built 16 November 2026, awaiting review)

`prototype/index.html`, `proto.css`, `proto.js` — a standalone page; the existing app is untouched.

Working and checked in the browser:

- Rigged muscular mannequin lying on a bench, pressing two dumbbells.
- Heat glow on pectorals (strong), front delts and triceps (fainter); tap a muscle chip to isolate it.
- Four phases with cues, scrubber, play/pause, 1× / ½× / ¼× speed, breathing indicator.
- Correct form / common mistake toggle: elbows at 45° (green wedge) versus flared to 90° (red wedge and banner).
- Camera presets, drag to rotate, callouts pinned to the body.
- Phone width (375 px): no sideways overflow.

First full version of the form-guide site (17 November 2026):

- **Start page:** `prototype/library.html` lists the exercises with search and body-area filters; each card opens `prototype/index.html?exercise=<id>`.
- **Eight exercises**, all defined as data plus small pose functions in `prototype/exercises.js`: dumbbell bench press, overhead press, lateral raise, bent-over row, biceps curl, squat, Romanian deadlift, reverse lunge. Each has four phases with cues, muscles, one demonstrated mistake and a list of others. Adding an exercise means adding one entry there.
- **Engine generalised** (`proto.js`): `placement` is `bench` or `stand`; `pctx.pelvis()` and `pctx.spine()` move the torso; `EX.arm()` and `EX.leg()` return wrist and ankle targets for the two-bone IK. `upFirst` exercises (curl, row, raise, overhead press) run the same timing curve backwards through `EP()`. `twist` turns the palm up for curls.
- **All 15 muscles** are drawn per pixel on the human model (`muscleAt` in the shader, order in `MUSCLE_KEYS`). `?debug=tpose` lights them all; `&m=quads,glutes` lights a subset.
- Checked on the Human for every exercise and on Claret for the squat (MMD pelvis is the `センター` bone).
- **Tracker and guide linked (17 November 2026).** The user pointed out the guide did not include the old main features (exercise tracker, weekly plan). Those still live in the root app, untouched. Now: the tracker nav has a "Form Guide" entry; tracker and library cards show a "Form guide" link where one exists (`FORM_GUIDES`, now in `js/data/program.js`, maps old ids to guide ids); the guide pages have a shared nav (Tracker, Weekly plan, Form guide, History) and a "Log this in the tracker" link. Still two separate designs: the tracker keeps the old look and the old shape-built 3D viewer.
- **Joint safety rule (user feedback, 17 November 2026):** the user found the forms exaggerated and said a pushing arm or leg must never go fully straight. The rep value is now clamped so no style travels past an end position (`STYLE.low`..1 in `applyPose`), standing poses start with soft knees (`setupTorso` lowers the hips about 1%), and the textbook style's kicks are reduced. Measured over a full rep in all four styles on all eight exercises: elbows and knees never get straighter than about 20° of bend. Keep this rule for every new exercise.
- Not done: more exercises (the old library has 165), floor exercises such as push-ups and planks (needs a face-down placement), linking the tracker to the guide, trainer review of the text.

Character setting (added 16 November 2026):

- The side panel has a **Character** selector, remembered in `localStorage` (`pulselift_character`); `?character=<id>` overrides it.
- `human` (default) and `mannequin` (X Bot, loaded from the Three.js CDN) are built in (`CHARACTERS` in `proto.js`).
- Extra characters are MMD `.pmx` files listed in `prototype/models/zzz/manifest.json`. 71 Zenless Zone Zero models are installed (versions 1.1 to 3.2, including alternate outfits), downloaded on 16 November 2026 from the official Bilibili creator pages. All were load-tested. Not installed: the 1.0 launch page is empty; Remielle (3.1) was unpacked by the user and added afterwards as six entries (white, black, swimsuit, each with and without wings), bringing the total to 71. Pan Yinhu loads but his proportions do not suit the pose. Original archives are kept in `_zips/` (about 1 GB) and can be deleted. `boneOpt` maps Mixamo, Unreal and MMD bone names; legs use the MMD "D" bones.
- **`prototype/models/zzz/` is local-only.** The models are miHoYo's, not open source: their readme forbids redistribution and commercial use. Never commit that folder or serve it from a public site. Add `prototype/models/zzz/` to `.gitignore` in the GitHub clone before copying the prototype across.
- Game characters get no muscle glow (they keep their own materials), and hair, coats and skirts stay rigid because there is no cloth simulation.

Liveliness layer (added 16 November 2026, "Lively" checkbox in the stage, on by default):

- A set is 10 reps; fatigue rises from rep 1 to rep 10 (`live` in `proto.js`), then the set restarts.
- Breathing moves the chest bone; tired reps slow down, one arm lags, both arms tremble, and rep 10 nearly stalls halfway.
- Game characters use their built-in face shapes (`FACE_MORPHS`): strain and gritted teeth on the press, panting, blinking, a happy face after the last rep. The Human and Mannequin have no face shapes.
- Sweat droplets appear on the face as fatigue rises, slide and drip (`pickSweatAnchors`, `updateSweat`). On game models they are placed on the face material so they avoid the hair.
- Game-model colours were washed out because the loader adds each material's ambient colour as a flat glow. `fixToonMaterials` zeroes it, skips tone mapping and adds a white ambient light instead.
- **Rebuilt after researching how the game animates** (hand-keyed poses, follow-through, clear silhouettes, personality, camera as a "second animator"; main source: GCORES interview with the action-design lead, https://www.gcores.com/articles/209117):
  - The rep is now key poses with easing (`STYLES[...].lift` via `makeTrack`): anticipation dips before lowering and before the press, overshoot at the bottom and at lockout.
  - Follow-through springs (`spring`, `kick`, `onBeat`): chest, head, dumbbell wobble and knee flare arrive late and settle after each beat of the rep.
  - Four movement styles: Steady (textbook), Powerhouse, Clumsy, Sleepy. "Auto" picks one per game character from its id; the Human and Mannequin use Steady. Stored in `localStorage` (`pulselift_style`), `?style=` overrides.
  - Cinematic camera (`applyCineCamera`, "Camera" checkbox): leans in with effort, shakes on hard reps, closes in on the face when rep 10 stalls, pulls back at the finish. It is applied for the render only, on top of the user's camera.
  - Rep counter pops on each rep; rep 10 lockout freezes briefly and shows "Set complete".
- **Physics (added 16 November 2026, "Physics" checkbox, game models only):** each model's own rigid bodies and joints, simulated with ammo.js through Three.js `MMDPhysics` (`setupPhysics` in `proto.js`). Tested on Claret (741 bodies, about 8 ms per step on this PC), Yanagi and Zhao.
  - Gravity is turned into the model's own space so "down" matches the body lying on the bench; the bench is a static box so hair and cloth rest on it.
  - `MMDPhysics` must be constructed with the mesh detached, unscaled and in its rest pose, then `reset()` after posing. Building it on the posed, scaled mesh makes sleeves and skirts fly apart.
  - "Hair and cloth movement" slider (`phys.amount`, default 30%, stored as `pulselift_physics_amount`, `?hair=` overrides). The user found full real-world physics unnatural: with the body lying down, every strand hangs straight off the bench. Below 100% gravity leans toward the direction the model was styled for and the simulated bones are blended back toward their rest shape (`physicsGravity`, `stepPhysics`), leaving a light sway.
  - Characters under 1.52 m keep chest and hip soft-body parts rigid (`SMALL_CHARACTER_HEIGHT`).
  - Ammo loads from a CDN; vendor it for offline or NAS use.
- Not done: full goofy animations (celebrations and the like), per-character style assignment by personality, and checking physics on the other 68 characters.

Known limits:

- **Model changed to a muscular human figure**: "Superhero Male" from Quaternius's Universal Base Characters pack (CC0, https://quaternius.com/packs/universalbasecharacters.html). Hair, brows and eyes are hidden, the skin is grey, shorts are drawn in the shader. The first attempt used the robot-style X Bot, which the user rejected as "a puppet with no muscles".
- Muscles are now drawn per pixel in the shader from rest-pose position (`pecMuscle`, `deltMuscle`, `triMuscle` in `proto.js`; outline numbers in `MUSCLE`), so outlines are sharp and fibres are visible.
- The model files are stored in `prototype/models/superhero-male/` (mesh, binary and normal map, about 5 MB), copied from a public GitHub mirror of the CC0 pack; see `SOURCE.md` there.
- Three.js also loads from a CDN, so the prototype needs internet. Vendor it locally before launch.
- Smooth real-time playback was not timed (the test browser ran in the background). Each frame was verified step by step.
- The grip is approximate: fingers curl round the handle but the thumb does not wrap fully.
- Form notes are not yet reviewed by a trainer.

## Not done

- Decision on the final mannequin model.
- Scope: all 165 exercises at launch, or a core set of 30–40 first (recommended).
- Step 2 onward in `docs/REPORT.md`: convert the existing pose builders, form layer for every exercise, site restructure.

### How the prototype works (for the next session)

- Body laid down by rotating the model root −90° about X; back depth measured from the mesh so it rests on the bench.
- Arms and legs: analytic two-bone IK, then each bone's world orientation is set by mapping its rest frame (bone axis + hinge axis) onto the target frame (`aimLimb` in `proto.js`). Rest hinge axes in character space: left arm −Y, right arm +Y, legs +X.
- Elbow angle is measured from the torso line: pole = lateral·sin θ + feet·cos θ (45° correct, 88° mistake).
- Muscle glow: per-vertex weights computed once in the rest pose (`computeMuscleWeights`), blended in the shader through `onBeforeCompile`.
- `?debug=tpose` shows the standing rest pose with all muscles lit, for tuning muscle regions.
- The existing pose builders in `anatomical3d.js` return joint positions per rep fraction and can feed the same IK.

## Pitfall: the tracker's service worker

`sw.js` (scope `/`) used to cache every request and, when the server was unreachable, serve the oldest cached copy that matched while ignoring the query string. That served a stale, broken `proto.js` to the guide pages and left them stuck on "Loading 3D model". Fixed on 17 November 2026: `sw.js` now skips anything under `/prototype/` and its cache name was bumped to v20. The preview server started by Claude stops when its turn ends; run the server yourself (below) when testing.

## Running locally

```bash
python server.py 8765
```

Then open `http://localhost:8765/`. The prototype is at `http://localhost:8765/prototype/`.

## Notes

- The working copy is `D:\CODES\workout-tracker` (not a git folder). The GitHub clone is `C:\Users\Administrator\GitHub\PulseLift-Workout-Tracker`. Copy changes across before committing.
- `workout-backup.json` and `backups/` are personal data and are git-ignored. Screenshots that show logged history are kept out of the repository for the same reason.
- Opening the app rewrites `workout-backup.json` (start-up sync). History content is preserved.
- Changes are tried locally first and pushed only to this branch, never straight to `main`.
