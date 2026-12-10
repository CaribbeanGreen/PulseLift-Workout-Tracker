/* ==========================================================================
   Written guide for every library exercise that has no full 3D form guide (js/data/form-guides.js)
   ==========================================================================
   Shown in the Studio side panel (fillHumanStudioInfo in js/tracker.js). The four steps follow the
   rep the Human plays (prototype/retarget.js reportPhase): 0 = from the start position to the far end,
   1 = hold at the far end, 2 = back, 3 = reset at the start.

   Per exercise: p = 4 × [step name, breath, cue]; m = [common mistake, fix]; x = other mistakes.
   breath: 'in' (breathe in), 'out' (breathe out), 'hold' (hold the breath, braced), 'easy' (breathe steadily).

   Coaching follows standard guidance and has not yet been reviewed by a qualified trainer.
   Joint rule for every exercise: elbows and knees never lock fully straight.
*/
const EXERCISE_GUIDE_BREATH = {
  in: 'Breathe in',
  out: 'Breathe out',
  hold: 'Hold, braced',
  easy: 'Breathe steadily'
};

const EXERCISE_GUIDES = {
  /* ---------------- Dumbbell ---------------- */
  'db-incline-press': {
    p: [
      ['Lower', 'in', 'Bench at 30°. Lower the dumbbells slowly to the upper chest, elbows about 45° from your sides.'],
      ['Bottom', 'hold', 'Dumbbells level with the upper chest, wrists stacked over elbows. No bounce.'],
      ['Press', 'out', 'Press up and slightly in over the collarbones. Keep the shoulder blades pinned to the bench.'],
      ['Top', 'in', 'Stop just short of locking the elbows. Reset your brace before the next rep.']
    ],
    m: ['Bench set too steep', 'keep it at about 30°; steeper turns it into a shoulder press.'],
    x: ['Elbows flared straight out to the sides.', 'Lower back arching off the pad to push the weight.']
  },
  'db-decline-press': {
    p: [
      ['Lower', 'in', 'Legs hooked under the roller. Lower the dumbbells to the lower chest with elbows about 45° out.'],
      ['Bottom', 'hold', 'Pause with the dumbbells beside the lower chest, forearms upright.'],
      ['Press', 'out', 'Press up over the lower chest, following a slight arc toward your hips.'],
      ['Top', 'in', 'Soft elbows at the top. Keep your head on the bench and the shoulder blades tucked.']
    ],
    m: ['Too steep a decline', 'a slight decline (15–30°) is enough and keeps blood from rushing to the head.'],
    x: ['Lowering to the neck instead of the lower chest.', 'Sitting up between reps; rack the dumbbells on the thighs safely at the end.']
  },
  'db-flat-fly': {
    p: [
      ['Open', 'in', 'Lie flat, dumbbells over the chest, palms facing. With a fixed soft bend in the elbows, open the arms wide in an arc.'],
      ['Stretch', 'hold', 'Stop when the upper arms reach about the level of the bench and you feel a stretch across the chest.'],
      ['Close', 'out', 'Bring the dumbbells back up along the same arc, as if hugging a barrel.'],
      ['Top', 'in', 'Dumbbells meet over the chest without clanking. Keep the elbow bend the same throughout.']
    ],
    m: ['Turning it into a press', 'keep the elbow angle fixed; only the shoulders move.'],
    x: ['Lowering far below the bench, which strains the front of the shoulder.', 'Locking the elbows straight.']
  },
  'db-incline-fly': {
    p: [
      ['Open', 'in', 'Bench at 30°. From over the upper chest, open the arms wide in an arc with soft elbows.'],
      ['Stretch', 'hold', 'Pause with the upper arms about level with the bench and a stretch in the upper chest.'],
      ['Close', 'out', 'Sweep the dumbbells back up and together over the collarbones.'],
      ['Top', 'in', 'Squeeze the chest briefly. Keep the shoulder blades back on the pad.']
    ],
    m: ['Dropping too deep', 'stop at bench level; going lower loads the shoulder, not the chest.'],
    x: ['Bending and straightening the elbows during the rep.', 'Using weights too heavy to control the arc.']
  },
  'db-crush-press': {
    p: [
      ['Lower', 'in', 'Press the two dumbbells hard together over the chest, then lower them as one, touching the chest.'],
      ['Bottom', 'hold', 'Keep squeezing the dumbbells together at the chest; elbows stay close to the body.'],
      ['Press', 'out', 'Press straight up while still squeezing them together.'],
      ['Top', 'in', 'Soft elbows at the top. Keep the squeeze on for the whole set.']
    ],
    m: ['Letting the dumbbells drift apart', 'the inward squeeze is what works the inner chest.'],
    x: ['Elbows flaring wide.', 'Bouncing the dumbbells off the chest.']
  },
  'db-pullover': {
    p: [
      ['Lower', 'in', 'Hold one dumbbell over the chest with both hands. With soft elbows, lower it back over and behind the head.'],
      ['Stretch', 'hold', 'Stop when the arms are about in line with the body and you feel the lats and chest stretch. Ribs stay down.'],
      ['Pull over', 'out', 'Pull the dumbbell back up over the chest along the same arc.'],
      ['Top', 'in', 'Pause over the chest. Keep the hips and lower back still.']
    ],
    m: ['Ribs flaring and back arching', 'brace the abs so the stretch comes from the shoulders.'],
    x: ['Bending the elbows more to cheat the weight up.', 'Lowering further than the shoulders comfortably allow.']
  },
  'db-single-arm-row': {
    p: [
      ['Row', 'out', 'One hand and knee on the bench, back flat. Pull the dumbbell toward the hip, elbow close to the body.'],
      ['Top', 'hold', 'Elbow just past the torso, shoulder blade squeezed back. Do not twist the torso open.'],
      ['Lower', 'in', 'Lower slowly until the arm hangs with a soft elbow and the shoulder stretches forward.'],
      ['Reset', 'in', 'Keep the back flat and hips square before the next pull.']
    ],
    m: ['Rotating the torso to lift the weight', 'keep both shoulders level and pull with the back.'],
    x: ['Pulling toward the chest instead of the hip.', 'Shrugging the shoulder up toward the ear.']
  },
  'db-chest-supported-row': {
    p: [
      ['Row', 'out', 'Chest on an incline bench, arms hanging. Pull both dumbbells up toward the lower ribs.'],
      ['Top', 'hold', 'Squeeze the shoulder blades together; chest stays on the pad.'],
      ['Lower', 'in', 'Lower under control until the arms hang with soft elbows.'],
      ['Reset', 'in', 'Let the shoulder blades spread slightly before the next rep.']
    ],
    m: ['Lifting the chest off the pad', 'the pad is there so the back does the work, not momentum.'],
    x: ['Shrugging the shoulders up.', 'Short, jerky reps.']
  },
  'db-renegade-row': {
    p: [
      ['Row', 'out', 'High plank on two dumbbells, feet wide. Row one dumbbell to the hip while the other arm holds you up.'],
      ['Top', 'hold', 'Hips stay level and square to the floor. Brace the abs and squeeze the glutes.'],
      ['Lower', 'in', 'Place the dumbbell down quietly under the shoulder.'],
      ['Switch', 'easy', 'Reset the plank, then row the other side.']
    ],
    m: ['Hips twisting toward the rowing side', 'widen the feet and squeeze the glutes.'],
    x: ['Hips sagging or piked up high.', 'Dropping the dumbbell back down.']
  },
  'db-shrug': {
    p: [
      ['Shrug', 'out', 'Stand tall with dumbbells at your sides. Lift the shoulders straight up toward the ears.'],
      ['Top', 'hold', 'Hold the squeeze for a second. Arms stay long; no bending at the elbows.'],
      ['Lower', 'in', 'Lower the shoulders slowly to a full stretch.'],
      ['Reset', 'in', 'Stand tall, chin level, before the next rep.']
    ],
    m: ['Rolling the shoulders in circles', 'move straight up and down.'],
    x: ['Pushing the head forward.', 'Using the legs to bounce the weight.']
  },
  'db-seated-ohp': {
    p: [
      ['Press', 'out', 'Sit with back against an upright bench. Press the dumbbells from shoulder height up over the head.'],
      ['Top', 'hold', 'Dumbbells over the shoulders, elbows just short of locked, ribs down.'],
      ['Lower', 'in', 'Lower slowly to about ear or shoulder height, elbows slightly in front of the body.'],
      ['Reset', 'in', 'Forearms upright under the dumbbells. Brace before the next press.']
    ],
    m: ['Arching the lower back off the pad', 'keep the ribs down and back against the bench.'],
    x: ['Elbows flared directly out to the sides.', 'Banging the dumbbells together at the top.']
  },
  'db-arnold-press': {
    p: [
      ['Press and turn', 'out', 'Start with palms facing you at chin height. Press up while turning the palms forward.'],
      ['Top', 'hold', 'Palms face forward over the shoulders, soft elbows.'],
      ['Lower and turn', 'in', 'Lower while turning the palms back toward you.'],
      ['Reset', 'in', 'Elbows in front, dumbbells at chin height, palms facing you.']
    ],
    m: ['Turning the dumbbells too early or late', 'make the turn smooth through the whole press.'],
    x: ['Leaning back to finish the press.', 'Using a weight too heavy to control the rotation.']
  },
  'db-rear-delt-fly': {
    p: [
      ['Raise', 'out', 'Hinge forward with a flat back, arms hanging. Lift the dumbbells out to the sides with soft elbows.'],
      ['Top', 'hold', 'Arms about level with the shoulders, thumbs slightly down. Feel the back of the shoulders.'],
      ['Lower', 'in', 'Lower slowly under the chest.'],
      ['Reset', 'in', 'Keep the hinge and flat back before the next rep.']
    ],
    m: ['Squeezing the shoulder blades hard together', 'keep them still so the rear delts do the work, not the upper back.'],
    x: ['Swinging the torso up.', 'Bending the elbows more as you lift.']
  },
  'db-front-raise': {
    p: [
      ['Raise', 'out', 'Stand tall. Lift one dumbbell straight in front, soft elbow, palm down.'],
      ['Top', 'hold', 'Stop at shoulder height. Torso stays still.'],
      ['Lower', 'in', 'Lower slowly back to the thigh.'],
      ['Switch', 'easy', 'Alternate arms each rep.']
    ],
    m: ['Leaning back and swinging', 'use a lighter weight and keep the ribs down.'],
    x: ['Raising above shoulder height.', 'Shrugging the shoulder up.']
  },
  'db-upright-row': {
    p: [
      ['Pull', 'out', 'Dumbbells in front of the thighs. Lead with the elbows and pull them up and out.'],
      ['Top', 'hold', 'Elbows reach about shoulder height, a little higher than the wrists. No higher.'],
      ['Lower', 'in', 'Lower slowly back to the thighs.'],
      ['Reset', 'in', 'Stand tall, shoulders down.']
    ],
    m: ['Pulling the elbows above shoulder height', 'stop at shoulder level to avoid pinching the shoulder.'],
    x: ['Hands too close together.', 'Using momentum from the hips.']
  },
  'db-hammer-curl': {
    p: [
      ['Curl', 'out', 'Palms face each other. Curl the dumbbells up, upper arms still at your sides.'],
      ['Top', 'hold', 'Squeeze with the thumbs up near the shoulders.'],
      ['Lower', 'in', 'Lower slowly until the arms are nearly straight.'],
      ['Reset', 'in', 'Keep a slight bend at the bottom before the next curl.']
    ],
    m: ['Elbows drifting forward', 'keep them pinned at your sides.'],
    x: ['Swinging the body.', 'Turning the palms up during the curl.']
  },
  'db-incline-curl': {
    p: [
      ['Curl', 'out', 'Lie back on an incline bench with arms hanging behind the body. Curl up, palms up.'],
      ['Top', 'hold', 'Squeeze the biceps; upper arms stay hanging straight down.'],
      ['Lower', 'in', 'Lower slowly to a full stretch with a soft elbow.'],
      ['Reset', 'in', 'Shoulders stay back on the pad.']
    ],
    m: ['Bringing the elbows forward', 'the stretch from the arms hanging behind is the point of this curl.'],
    x: ['Lifting the head and shoulders off the pad.', 'Dropping into a locked elbow at the bottom.']
  },
  'db-concentration-curl': {
    p: [
      ['Curl', 'out', 'Seated, elbow braced on the inside of the thigh. Curl the dumbbell toward the shoulder.'],
      ['Top', 'hold', 'Squeeze hard with the palm turned slightly out.'],
      ['Lower', 'in', 'Lower slowly until the arm is nearly straight.'],
      ['Reset', 'in', 'Keep the elbow on the thigh.']
    ],
    m: ['Lifting the elbow off the thigh', 'keep it braced so only the forearm moves.'],
    x: ['Rocking the torso back.', 'Rushing the lowering.']
  },
  'db-zottman-curl': {
    p: [
      ['Curl', 'out', 'Curl up with palms facing up, elbows at your sides.'],
      ['Top and turn', 'hold', 'At the top, turn the palms to face down.'],
      ['Lower', 'in', 'Lower slowly with palms down to work the forearms.'],
      ['Reset', 'in', 'At the bottom turn the palms back up. (The 3D figure shows the curl only.)']
    ],
    m: ['Lowering fast with palms down', 'the slow lowering is what works the forearms.'],
    x: ['Turning the palms mid-curl instead of at the top.', 'Swinging the elbows forward.']
  },
  'db-wrist-curl': {
    p: [
      ['Curl', 'out', 'Seated, forearms on the thighs, wrists past the knees, palms up. Curl the wrists up.'],
      ['Top', 'hold', 'Squeeze the forearms for a second.'],
      ['Lower', 'in', 'Lower slowly, letting the dumbbell roll toward the fingertips.'],
      ['Reset', 'in', 'Curl the fingers back around the handle. For reverse curls, palms face down.']
    ],
    m: ['Lifting the forearms off the thighs', 'only the wrists move.'],
    x: ['Going too heavy and jerking.', 'Bending the wrists further than is comfortable.']
  },
  'db-overhead-tricep': {
    p: [
      ['Lower', 'in', 'Hold one dumbbell overhead with both hands. Bend the elbows to lower it behind the head.'],
      ['Stretch', 'hold', 'Elbows point up and stay close to the head. Ribs down.'],
      ['Extend', 'out', 'Straighten the elbows to lift the dumbbell back overhead.'],
      ['Top', 'in', 'Stop just short of locking the elbows.']
    ],
    m: ['Elbows flaring wide', 'keep them close to the head.'],
    x: ['Arching the lower back.', 'Lowering too far, past what the shoulders allow.']
  },
  'db-skullcrusher': {
    p: [
      ['Lower', 'in', 'Lying flat, arms over the shoulders. Bend only the elbows to lower the dumbbells beside the head.'],
      ['Bottom', 'hold', 'Dumbbells beside the temples, upper arms still and angled slightly back.'],
      ['Extend', 'out', 'Straighten the elbows to lift the dumbbells back up.'],
      ['Top', 'in', 'Soft elbows; keep the upper arms angled slightly back to keep tension.']
    ],
    m: ['Upper arms moving with the forearms', 'fix the elbows in place; only the forearms move.'],
    x: ['Elbows flaring out.', 'Dropping the dumbbells fast toward the head.']
  },
  'db-tricep-kickback': {
    p: [
      ['Extend', 'out', 'Hinge forward, upper arm level with the torso. Straighten the elbow to push the dumbbell back.'],
      ['Top', 'hold', 'Squeeze the triceps, arm nearly straight, upper arm still.'],
      ['Bend', 'in', 'Bend the elbow slowly to bring the dumbbell back under the elbow.'],
      ['Reset', 'in', 'Upper arm stays level with the torso.']
    ],
    m: ['Upper arm dropping', 'keep it level with the back so the triceps work against gravity.'],
    x: ['Swinging the weight.', 'Rounding the back.']
  },
  'db-tate-press': {
    p: [
      ['Lower', 'in', 'Lying flat, dumbbells over the chest, ends touching. Bend the elbows out to lower the dumbbells to the chest.'],
      ['Bottom', 'hold', 'Dumbbells touch the chest, elbows pointing out.'],
      ['Press', 'out', 'Straighten the elbows to press the dumbbells back up.'],
      ['Top', 'in', 'Soft elbows at the top.']
    ],
    m: ['Upper arms moving', 'keep them still; only the elbows bend.'],
    x: ['Going too heavy for the elbows.', 'Dropping onto the chest.']
  },
  'db-walking-lunge': {
    p: [
      ['Step and lower', 'in', 'Step forward and lower until both knees are bent about 90°.'],
      ['Bottom', 'hold', 'Front knee over the foot, back knee just above the floor, torso tall.'],
      ['Drive', 'out', 'Push through the front heel to stand and bring the back foot forward.'],
      ['Stand', 'in', 'Stand tall and balanced, then step with the other leg.']
    ],
    m: ['Front knee caving in', 'keep it in line with the toes.'],
    x: ['Steps too short so the heel lifts.', 'Leaning the torso far forward.']
  },
  'db-bulgarian-split-squat': {
    p: [
      ['Lower', 'in', 'Rear foot on a bench. Lower straight down until the front thigh is about level.'],
      ['Bottom', 'hold', 'Front knee over the foot, torso slightly forward, hips square.'],
      ['Drive', 'out', 'Push through the front foot to rise.'],
      ['Top', 'in', 'Stop just short of a locked front knee. Finish all reps, then switch legs.']
    ],
    m: ['Front foot too close to the bench', 'step out far enough that the knee does not shoot past the toes.'],
    x: ['Pushing off the back foot.', 'Hips twisting.']
  },
  'db-step-up': {
    p: [
      ['Step up', 'out', 'Whole foot on the box. Drive through that heel to stand on top.'],
      ['Top', 'hold', 'Stand tall on the box with a soft knee and control.'],
      ['Step down', 'in', 'Lower back down slowly with the same leg working.'],
      ['Reset', 'in', 'Both feet on the floor; repeat or switch legs.']
    ],
    m: ['Pushing off the bottom foot', 'let the top leg do the work.'],
    x: ['Box too high so the hips sink below the knee.', 'Knee caving in.']
  },
  'db-sumo-squat': {
    p: [
      ['Lower', 'in', 'Wide stance, toes out, one dumbbell hanging between the legs. Sit straight down.'],
      ['Bottom', 'hold', 'Thighs about level, knees pushed out over the toes, chest up.'],
      ['Stand', 'out', 'Drive through the heels to stand.'],
      ['Top', 'in', 'Squeeze the glutes; soft knees.']
    ],
    m: ['Knees falling inward', 'push them out in line with the toes.'],
    x: ['Leaning forward.', 'Heels lifting.']
  },
  'db-single-leg-rdl': {
    p: [
      ['Hinge', 'in', 'Stand on one leg with a soft knee. Hinge at the hip while the other leg reaches back.'],
      ['Bottom', 'hold', 'Torso and back leg form a line about level with the floor; hips square.'],
      ['Stand', 'out', 'Drive the hip forward to stand back up.'],
      ['Top', 'in', 'Find balance before the next rep.']
    ],
    m: ['Hips opening toward the ceiling', 'keep both hip bones pointing at the floor.'],
    x: ['Rounding the back.', 'Locking the standing knee.']
  },
  'db-hip-thrust': {
    p: [
      ['Thrust', 'out', 'Upper back on a bench, dumbbell on the hips. Drive through the heels to lift the hips.'],
      ['Top', 'hold', 'Hips level with the knees and shoulders. Squeeze the glutes, chin tucked.'],
      ['Lower', 'in', 'Lower the hips slowly.'],
      ['Bottom', 'in', 'Hips just above the floor; keep tension.']
    ],
    m: ['Arching the lower back at the top', 'tuck the ribs and finish with the glutes.'],
    x: ['Feet too far out, which shifts the work to the hamstrings.', 'Pushing through the toes.']
  },
  'db-calf-raise': {
    p: [
      ['Rise', 'out', 'Stand tall with dumbbells. Rise onto the balls of the feet as high as you can.'],
      ['Top', 'hold', 'Pause for a second at the top.'],
      ['Lower', 'in', 'Lower slowly, heels to the floor or below a step.'],
      ['Stretch', 'in', 'Short pause in the stretch; no bouncing.']
    ],
    m: ['Bouncing', 'pause at the top and bottom.'],
    x: ['Rolling onto the outer edge of the feet.', 'Bending the knees to help.']
  },
  'db-thruster': {
    p: [
      ['Squat and press', 'out', 'Dumbbells at the shoulders. Squat, then drive up and use that drive to press them overhead.'],
      ['Overhead', 'hold', 'Arms overhead with soft elbows, ribs down.'],
      ['Lower', 'in', 'Bring the dumbbells back to the shoulders.'],
      ['Rack', 'in', 'Elbows forward, brace for the next squat.']
    ],
    m: ['Pressing before standing up', 'let the leg drive start the press.'],
    x: ['Elbows dropping in the squat.', 'Arching the back overhead.']
  },
  'db-devils-press': {
    p: [
      ['Down, up, swing', 'out', 'Hands on the dumbbells: jump back, chest to the floor, push up, jump the feet in, hinge and swing both dumbbells overhead in one move.'],
      ['Overhead', 'hold', 'Stand tall with the dumbbells overhead, soft elbows, ribs down.'],
      ['Return', 'in', 'Lower the dumbbells to the shoulders, then hinge and place them on the floor.'],
      ['Plank', 'in', 'Hands on the dumbbells, back in a strong plank for the next rep.']
    ],
    m: ['Rounding the back in the hinge', 'keep the chest up and back flat.'],
    x: ['Pressing with the arms instead of driving with the hips.', 'Landing the feet too far from the dumbbells.']
  },
  'db-russian-twist': {
    p: [
      ['Turn', 'out', 'Sit leaning back, chest up. Turn the shoulders to bring the dumbbell beside one hip.'],
      ['Side', 'hold', 'Pause; the turn comes from the ribs, not just the arms.'],
      ['Turn back', 'in', 'Rotate through the middle.'],
      ['Other side', 'out', 'Turn to the other hip.']
    ],
    m: ['Moving only the arms', 'turn the whole chest.'],
    x: ['Rounding the lower back.', 'Going fast and loose.']
  },
  'db-side-bend': {
    p: [
      ['Bend', 'in', 'One dumbbell at your side. Bend sideways toward it.'],
      ['Stretch', 'hold', 'Feel a stretch on the other side; no twisting or leaning forward.'],
      ['Rise', 'out', 'Pull back up with the obliques on the other side.'],
      ['Tall', 'in', 'Stand tall; finish the set, then switch.']
    ],
    m: ['Leaning forward or back', 'move only sideways.'],
    x: ['Holding a dumbbell in each hand (they cancel out).', 'Bending too far.']
  },
  'db-woodchopper': {
    p: [
      ['Chop', 'out', 'Dumbbell high over one shoulder. Rotate and pull it down across the body to the opposite knee.'],
      ['Low', 'hold', 'Hips and knees bend; pivot the back foot. Back stays straight.'],
      ['Return', 'in', 'Rotate back up along the same path.'],
      ['High', 'in', 'Arms high over the shoulder; finish the set and switch sides.']
    ],
    m: ['Twisting only the lower back', 'turn the hips and pivot the feet.'],
    x: ['Rounding the back at the bottom.', 'Using a weight too heavy to control.']
  },

  /* ---------------- Barbell ---------------- */
  'bb-back-squat': {
    p: [
      ['Lower', 'in', 'Bar on the upper traps, feet shoulder width, toes out a little. Break at hips and knees together and sit down.'],
      ['Bottom', 'hold', 'Thighs about level or lower, knees over the toes, chest up, back flat.'],
      ['Stand', 'out', 'Drive up through the whole foot; hips and chest rise together.'],
      ['Top', 'in', 'Stand tall with soft knees; take a fresh breath and brace.']
    ],
    m: ['Knees caving in', 'push them out in line with the toes.'],
    x: ['Hips shooting up first so the chest drops.', 'Heels lifting.']
  },
  'bb-low-bar-squat': {
    p: [
      ['Lower', 'in', 'Bar lower on the back of the shoulders. Push the hips back and sit down with more forward lean.'],
      ['Bottom', 'hold', 'Thighs about level, back flat and angled forward, knees out.'],
      ['Stand', 'out', 'Drive the hips up and forward, keeping the back angle.'],
      ['Top', 'in', 'Stand tall; wrists straight under the bar.']
    ],
    m: ['Bending the wrists to hold the bar', 'keep wrists straight; the back holds the bar.'],
    x: ['Chest collapsing at the bottom.', 'Bar rolling up the neck.']
  },
  'bb-front-squat': {
    p: [
      ['Lower', 'in', 'Bar on the front of the shoulders, elbows high. Sit straight down between the heels.'],
      ['Bottom', 'hold', 'Torso upright, elbows up, knees forward over the toes.'],
      ['Stand', 'out', 'Drive up, leading with the elbows.'],
      ['Top', 'in', 'Stand tall, elbows still high.']
    ],
    m: ['Elbows dropping', 'lift them so the bar stays on the shoulders.'],
    x: ['Rounding the upper back.', 'Gripping the bar too tightly; fingertips are enough.']
  },
  'bb-zercher-squat': {
    p: [
      ['Lower', 'in', 'Bar in the crooks of the elbows, held against the body. Sit down, torso upright.'],
      ['Bottom', 'hold', 'Thighs level, elbows inside the knees, bar close.'],
      ['Stand', 'out', 'Drive up keeping the bar against you.'],
      ['Top', 'in', 'Stand tall; use a pad or sleeve on the arms if the bar hurts.']
    ],
    m: ['Letting the bar drift away from the body', 'keep it tight against the torso.'],
    x: ['Rounding the upper back.', 'Starting too heavy before the arms are used to it.']
  },
  'bb-box-squat': {
    p: [
      ['Sit back', 'in', 'Box behind you at parallel. Push the hips back and sit down onto it under control.'],
      ['On the box', 'hold', 'Sit briefly, staying tight; do not relax or rock back.'],
      ['Stand', 'out', 'Drive up off the box through the heels.'],
      ['Top', 'in', 'Stand tall and re-brace.']
    ],
    m: ['Dropping onto the box', 'touch it softly; a hard landing jars the spine.'],
    x: ['Rocking back on the box.', 'Losing tension while seated.']
  },
  'bb-overhead-squat': {
    p: [
      ['Lower', 'in', 'Bar locked out overhead in a wide grip. Sit down with the bar over the middle of the feet.'],
      ['Bottom', 'hold', 'Arms active and nearly straight, chest up, bar over the heels-to-toes middle.'],
      ['Stand', 'out', 'Drive up keeping the bar steady overhead.'],
      ['Top', 'in', 'Push up into the bar, ribs down.']
    ],
    m: ['Bar drifting forward', 'keep it over the middle of the feet; start with an empty bar or a dowel.'],
    x: ['Bending the arms.', 'Heels lifting.']
  },
  'bb-hack-squat': {
    p: [
      ['Lower', 'in', 'Bar held behind the legs. Squat down with the chest up, bar sliding along the back of the legs.'],
      ['Bottom', 'hold', 'Thighs near level, bar near the calves.'],
      ['Stand', 'out', 'Drive up through the heels.'],
      ['Top', 'in', 'Stand tall; arms stay long.']
    ],
    m: ['Rounding the back to reach the bar', 'keep the chest up; a lighter bar helps.'],
    x: ['Bar scraping the legs hard.', 'Heels lifting.']
  },
  'bb-lunge': {
    p: [
      ['Step back', 'in', 'Bar on the back. Step one foot back and lower until both knees bend about 90°.'],
      ['Bottom', 'hold', 'Torso tall, front knee over the foot.'],
      ['Drive', 'out', 'Push through the front heel to bring the back foot in.'],
      ['Stand', 'in', 'Stand tall and steady before the next rep.']
    ],
    m: ['Wobbling sideways', 'step back on a line hip-width apart, not on a tightrope.'],
    x: ['Back knee slamming the floor.', 'Leaning forward.']
  },
  'bb-split-squat': {
    p: [
      ['Lower', 'in', 'Bar on the back, rear foot on a bench. Lower straight down.'],
      ['Bottom', 'hold', 'Front thigh about level, hips square.'],
      ['Drive', 'out', 'Push through the front foot to rise.'],
      ['Top', 'in', 'Soft front knee; finish the set, then switch.']
    ],
    m: ['Front foot too close to the bench', 'step out far enough to keep the heel down.'],
    x: ['Twisting the hips.', 'Going too heavy for balance.']
  },
  'bb-deadlift': {
    p: [
      ['Lower', 'in', 'From standing, push the hips back and bend the knees to lower the bar along the legs to the floor.'],
      ['Set', 'hold', 'Bar over mid-foot, shins near the bar, back flat, take a big breath and brace.'],
      ['Pull', 'out', 'Push the floor away; the bar stays in contact with the legs.'],
      ['Lockout', 'in', 'Stand tall with hips through; do not lean back.']
    ],
    m: ['Rounding the lower back', 'brace hard and keep the chest up before the bar leaves the floor.'],
    x: ['Bar drifting away from the legs.', 'Leaning back at the top.']
  },
  'bb-sumo-deadlift': {
    p: [
      ['Lower', 'in', 'Wide stance, toes out, hands inside the knees. Sit down to the bar.'],
      ['Set', 'hold', 'Knees out over the toes, chest up, back flat, brace.'],
      ['Pull', 'out', 'Push the knees out and the floor away to stand.'],
      ['Lockout', 'in', 'Hips through, shoulders over the bar.']
    ],
    m: ['Knees caving in', 'push them out to the sides throughout.'],
    x: ['Hips rising first.', 'Stance so wide the shins tilt inward.']
  },
  'bb-rdl': {
    p: [
      ['Hinge', 'in', 'Soft knees. Push the hips back and slide the bar down the thighs.'],
      ['Bottom', 'hold', 'Bar just below the knees, back flat, feel the hamstrings stretch.'],
      ['Stand', 'out', 'Drive the hips forward to stand.'],
      ['Top', 'in', 'Stand tall; glutes squeezed, no lean back.']
    ],
    m: ['Squatting instead of hinging', 'the knees barely bend; the hips go back.'],
    x: ['Rounding the back to go lower.', 'Bar drifting away from the legs.']
  },
  'bb-stiff-leg-dl': {
    p: [
      ['Hinge', 'in', 'Knees only slightly bent and fixed. Hinge at the hips and lower the bar along the legs.'],
      ['Bottom', 'hold', 'Go as low as the back stays flat, often mid-shin.'],
      ['Stand', 'out', 'Drive the hips forward.'],
      ['Top', 'in', 'Stand tall without locking the knees.']
    ],
    m: ['Rounding to reach the floor', 'stop where the hamstrings stop you.'],
    x: ['Locking the knees fully.', 'Jerking the bar up.']
  },
  'bb-rack-pull': {
    p: [
      ['Lower', 'in', 'From standing, hinge and lower the bar to the pins just below the knees.'],
      ['Set', 'hold', 'Bar on the pins, back flat, shoulders over the bar, brace.'],
      ['Pull', 'out', 'Drive the hips forward to stand.'],
      ['Lockout', 'in', 'Stand tall; shoulders back, no lean.']
    ],
    m: ['Leaning back at the top', 'finish by standing straight with the glutes.'],
    x: ['Bouncing the bar off the pins.', 'Shrugging the bar up.']
  },
  'bb-hip-thrust': {
    p: [
      ['Thrust', 'out', 'Upper back on the bench, padded bar on the hips. Drive through the heels to lift.'],
      ['Top', 'hold', 'Hips level with knees and shoulders, chin tucked, glutes squeezed.'],
      ['Lower', 'in', 'Lower the hips slowly.'],
      ['Bottom', 'in', 'Hover the hips just above the floor.']
    ],
    m: ['Arching the lower back at the top', 'tuck the ribs and squeeze the glutes.'],
    x: ['Pushing through the toes.', 'Bench too high so the hips cannot sink.']
  },
  'bb-glute-bridge': {
    p: [
      ['Bridge', 'out', 'Lie on the floor, padded bar on the hips, feet flat. Drive the hips up.'],
      ['Top', 'hold', 'Line from knees to shoulders; squeeze the glutes.'],
      ['Lower', 'in', 'Lower slowly to the floor.'],
      ['Bottom', 'in', 'Touch lightly; keep tension.']
    ],
    m: ['Pushing with the lower back', 'tilt the pelvis back and lift with the glutes.'],
    x: ['Feet too close or too far.', 'Bar rolling; hold it steady with both hands.']
  },
  'bb-good-morning': {
    p: [
      ['Hinge', 'in', 'Light bar on the upper back, soft knees. Push the hips back and lower the chest.'],
      ['Bottom', 'hold', 'Torso near level with the floor or as far as the back stays flat.'],
      ['Stand', 'out', 'Drive the hips forward to stand.'],
      ['Top', 'in', 'Stand tall, brace again.']
    ],
    m: ['Rounding the back', 'use a light bar and stop before the back rounds.'],
    x: ['Bending the knees a lot.', 'Bar rolling onto the neck.']
  },
  'bb-bench-press': {
    p: [
      ['Lower', 'in', 'Shoulder blades pinned, feet flat. Lower the bar to the lower chest, elbows about 45°.'],
      ['Bottom', 'hold', 'Touch the chest lightly, forearms upright.'],
      ['Press', 'out', 'Press up and slightly back over the shoulders.'],
      ['Top', 'in', 'Stop just short of locking; keep the shoulder blades back.']
    ],
    m: ['Bouncing the bar off the chest', 'touch and press under control.'],
    x: ['Elbows flaring to 90°.', 'Hips lifting off the bench.']
  },
  'bb-incline-bench': {
    p: [
      ['Lower', 'in', 'Bench at 30°. Lower the bar to the upper chest below the collarbones.'],
      ['Bottom', 'hold', 'Light touch; forearms upright, elbows about 45°.'],
      ['Press', 'out', 'Press up over the shoulders.'],
      ['Top', 'in', 'Soft elbows; shoulder blades stay back.']
    ],
    m: ['Lowering to the neck', 'touch just below the collarbones.'],
    x: ['Arching the back off the pad.', 'Bench too steep.']
  },
  'bb-decline-bench': {
    p: [
      ['Lower', 'in', 'Legs hooked under the roller. Lower the bar to the lower chest.'],
      ['Bottom', 'hold', 'Light touch, elbows about 45°.'],
      ['Press', 'out', 'Press up over the lower chest.'],
      ['Top', 'in', 'Soft elbows; always use a spotter or safeties on a decline.']
    ],
    m: ['Lowering to the face or neck', 'the bar path ends low on the chest.'],
    x: ['Too steep a decline.', 'Bouncing the bar.']
  },
  'bb-close-grip-bench': {
    p: [
      ['Lower', 'in', 'Hands about shoulder width. Lower the bar to the lower chest, elbows tucked close.'],
      ['Bottom', 'hold', 'Light touch; elbows at your sides, wrists over elbows.'],
      ['Press', 'out', 'Press up with the triceps.'],
      ['Top', 'in', 'Soft elbows at the top.']
    ],
    m: ['Grip too narrow', 'shoulder width is enough; narrower strains the wrists.'],
    x: ['Elbows flaring.', 'Bouncing.']
  },
  'bb-floor-press': {
    p: [
      ['Lower', 'in', 'Lie on the floor, knees bent. Lower the bar until the upper arms touch the floor.'],
      ['Bottom', 'hold', 'Pause with the arms resting lightly; elbows about 45°.'],
      ['Press', 'out', 'Press up from the dead stop.'],
      ['Top', 'in', 'Soft elbows at the top.']
    ],
    m: ['Slamming the elbows down', 'touch the floor softly and pause.'],
    x: ['Elbows flared out.', 'Lifting the hips.']
  },
  'bb-bent-row': {
    p: [
      ['Row', 'out', 'Hinge with a flat back, bar hanging. Pull it to the lower ribs.'],
      ['Top', 'hold', 'Bar touches the body, shoulder blades squeezed.'],
      ['Lower', 'in', 'Lower under control to arm length (Pendlay: back to the floor).'],
      ['Reset', 'in', 'Keep the back angle; brace again.']
    ],
    m: ['Standing up as you row', 'keep the torso angle fixed.'],
    x: ['Rounding the back.', 'Jerking the bar with the legs.']
  },
  'bb-yates-row': {
    p: [
      ['Row', 'out', 'Underhand grip, torso about 30° forward. Pull the bar to the belly button.'],
      ['Top', 'hold', 'Elbows back close to the body, squeeze.'],
      ['Lower', 'in', 'Lower slowly to arm length.'],
      ['Reset', 'in', 'Back flat and steady.']
    ],
    m: ['Rocking the torso up and down', 'keep it still.'],
    x: ['Curling with the biceps.', 'Shrugging.']
  },
  'bb-landmine-row': {
    p: [
      ['Row', 'out', 'Straddle the bar, hinge with a flat back, hands on the handle. Pull it to the chest.'],
      ['Top', 'hold', 'Elbows back, shoulder blades squeezed.'],
      ['Lower', 'in', 'Lower slowly to arm length.'],
      ['Reset', 'in', 'Hold the hinge, back flat.']
    ],
    m: ['Standing up to lift it', 'keep the hinge fixed.'],
    x: ['Rounding the back.', 'Using too many plates for the range.']
  },
  'bb-shrug': {
    p: [
      ['Shrug', 'out', 'Bar in front of the thighs. Lift the shoulders straight up.'],
      ['Top', 'hold', 'Hold the squeeze for a second.'],
      ['Lower', 'in', 'Lower slowly to a full stretch.'],
      ['Reset', 'in', 'Arms stay long.']
    ],
    m: ['Rolling the shoulders', 'go straight up and down.'],
    x: ['Bending the elbows.', 'Bouncing the bar.']
  },
  'bb-overhead-press': {
    p: [
      ['Press', 'out', 'Bar on the front shoulders, glutes squeezed. Press straight up, moving the head back slightly.'],
      ['Top', 'hold', 'Bar over the middle of the head and feet, soft elbows, ribs down.'],
      ['Lower', 'in', 'Lower the bar to the shoulders.'],
      ['Rack', 'in', 'Forearms upright; brace.']
    ],
    m: ['Leaning back', 'squeeze the glutes and abs to stay stacked.'],
    x: ['Bar travelling forward around the face.', 'Elbows behind the bar at the start.']
  },
  'bb-push-press': {
    p: [
      ['Dip and drive', 'out', 'Bar on the shoulders. Dip the knees a little, then drive up and press the bar overhead.'],
      ['Top', 'hold', 'Bar overhead, soft elbows.'],
      ['Lower', 'in', 'Lower to the shoulders, bending the knees slightly to absorb it.'],
      ['Rack', 'in', 'Reset the stance.']
    ],
    m: ['Dipping forward onto the toes', 'dip straight down, weight on the whole foot.'],
    x: ['Dipping too deep.', 'Pressing before the legs finish.']
  },
  'bb-upright-row': {
    p: [
      ['Pull', 'out', 'Shoulder-width overhand grip. Lead with the elbows and pull the bar up close to the body.'],
      ['Top', 'hold', 'Elbows at about shoulder height, a little above the wrists.'],
      ['Lower', 'in', 'Lower slowly to the thighs.'],
      ['Reset', 'in', 'Shoulders down, stand tall.']
    ],
    m: ['Pulling too high', 'stop at shoulder level.'],
    x: ['Grip too narrow.', 'Swinging the hips.']
  },
  'bb-bicep-curl': {
    p: [
      ['Curl', 'out', 'Underhand grip at shoulder width, elbows at the sides. Curl the bar up toward the chest.'],
      ['Top', 'hold', 'Squeeze the biceps; elbows still at the sides.'],
      ['Lower', 'in', 'Lower slowly, about two seconds.'],
      ['Reset', 'in', 'Stop with a soft elbow; stand tall.']
    ],
    m: ['Swinging the body', 'use a weight you can curl with the torso still.'],
    x: ['Elbows moving forward.', 'Wrists bending back.']
  },
  'bb-reverse-curl': {
    p: [
      ['Curl', 'out', 'Overhand grip at shoulder width, elbows at the sides. Curl the bar up.'],
      ['Top', 'hold', 'Squeeze; wrists stay straight with the forearms.'],
      ['Lower', 'in', 'Lower slowly, about two seconds.'],
      ['Reset', 'in', 'Stop with a soft elbow at the bottom.']
    ],
    m: ['Wrists bending', 'keep them straight with the forearms.'],
    x: ['Swinging.', 'Too heavy.']
  },
  'bb-skullcrusher': {
    p: [
      ['Lower', 'in', 'Lying, bar over the shoulders. Bend the elbows to lower it toward the forehead or just behind.'],
      ['Bottom', 'hold', 'Upper arms still, elbows pointing up.'],
      ['Extend', 'out', 'Straighten the elbows to lift the bar.'],
      ['Top', 'in', 'Soft elbows; upper arms angled slightly back.']
    ],
    m: ['Elbows flaring', 'keep them shoulder width.'],
    x: ['Moving the upper arms.', 'Dropping the bar fast.']
  },
  'bb-power-clean': {
    p: [
      ['Pull and catch', 'out', 'From the floor, push the bar past the knees, jump onto the toes with a shrug, then pull under and catch it on the front shoulders in a quarter squat.'],
      ['Rack', 'hold', 'Elbows high, bar resting on the shoulders, stand up tall.'],
      ['Return', 'in', 'Lower the bar to the thighs, then hinge it back to the floor under control.'],
      ['Set', 'hold', 'Bar over mid-foot, back flat, brace before the next pull.']
    ],
    m: ['Pulling with the arms early', 'the legs and hips move the bar; arms guide.'],
    x: ['Bar swinging away from the body.', 'Catching with low elbows.']
  },
  'bb-calf-raise': {
    p: [
      ['Rise', 'out', 'Bar on the upper back, feet hip width. Rise onto the balls of the feet as high as you can.'],
      ['Top', 'hold', 'Pause high for a second.'],
      ['Lower', 'in', 'Lower slowly, heels to the floor or below a plate edge.'],
      ['Stretch', 'in', 'Brief pause in the stretch before the next rep.']
    ],
    m: ['Bouncing', 'pause at top and bottom.'],
    x: ['Bending the knees.', 'Losing balance; stand near a rack.']
  },
  'bb-ab-rollout': {
    p: [
      ['Roll out', 'in', 'Kneel, hands on the bar. Roll it forward while the abs keep the back flat.'],
      ['Far', 'hold', 'Go as far as you can keep the back flat.'],
      ['Pull back', 'out', 'Pull the bar back with the abs.'],
      ['Reset', 'in', 'Hips over the knees.']
    ],
    m: ['Lower back sagging', 'shorten the range.'],
    x: ['Hips staying back as you roll.', 'Holding the breath for many reps.']
  },

  /* ---------------- Kettlebell ---------------- */
  'kb-swing': {
    p: [
      ['Drive', 'out', 'From the hike between the legs, snap the hips forward so the bell floats up to chest height. The arms only guide it.'],
      ['Float', 'hold', 'Stand tall like a standing plank: glutes and abs tight, arms long, bell at chest height.'],
      ['Hike', 'in', 'Let the bell fall. Hinge back late, so the forearms meet the inner thighs.'],
      ['Load', 'in', 'Bell behind the knees, back flat, hips loaded for the next snap.']
    ],
    m: ['Squatting the swing', 'it is a hinge: the hips go back and the shins stay nearly upright.'],
    x: ['Lifting the bell with the arms or shoulders.', 'Leaning back at the top instead of standing straight.']
  },
  'kb-single-arm-swing': {
    p: [
      ['Drive', 'out', 'One hand on the handle. Snap the hips so the bell floats to chest height; the free arm swings with it.'],
      ['Float', 'hold', 'Stand tall with the shoulders square; do not let the bell pull you round.'],
      ['Hike', 'in', 'Hinge as the bell drops, forearm against the inner thigh.'],
      ['Load', 'in', 'Back flat, weight in the heels, ready for the next snap.']
    ],
    m: ['Torso twisting toward the bell', 'brace the abs and keep both shoulders square.'],
    x: ['Shrugging the working shoulder up.', 'Lifting the bell with the arm.']
  },
  'kb-american-swing': {
    p: [
      ['Drive', 'out', 'From the hike, snap the hips and guide the bell in an arc all the way overhead.'],
      ['Top', 'hold', 'Bell bottom points at the ceiling, arms by the ears, ribs down.'],
      ['Drop', 'in', 'Let the bell fall back along the arc and hinge late.'],
      ['Load', 'in', 'Back flat, bell behind the knees.']
    ],
    m: ['Arching the back to get the bell overhead', 'if the shoulders lack the range, stop at eye level (Russian swing).'],
    x: ['Pulling the bell up with the arms.', 'Letting the bell flip over at the top.']
  },
  'kb-sumo-deadlift': {
    p: [
      ['Lower', 'in', 'Wide stance, toes out. Sit the hips down and back to set the bell on the floor between the feet.'],
      ['Set', 'hold', 'Chest up, back flat, knees pushed out over the toes. Brace.'],
      ['Stand', 'out', 'Push the floor away to stand up with the bell close.'],
      ['Top', 'in', 'Hips through, glutes squeezed, arms long.']
    ],
    m: ['Rounding the back to reach the bell', 'bend the knees more and keep the chest up.'],
    x: ['Knees caving inward.', 'Leaning back at the top.']
  },
  'kb-single-leg-rdl': {
    p: [
      ['Hinge', 'in', 'Bell in the hand opposite the standing leg, soft knee. Hinge as the free leg reaches back.'],
      ['Bottom', 'hold', 'Hips square to the floor, back flat, bell near the standing foot.'],
      ['Stand', 'out', 'Drive the hip forward to stand.'],
      ['Top', 'in', 'Find your balance before the next rep.']
    ],
    m: ['Hips opening toward the ceiling', 'point the back toes at the floor.'],
    x: ['Rounding the back.', 'Locking the standing knee.']
  },
  'kb-goblet-squat': {
    p: [
      ['Lower', 'in', 'Hold the bell by the horns against the chest. Sit down between the heels.'],
      ['Bottom', 'hold', 'Elbows inside the knees, chest up, heels down.'],
      ['Stand', 'out', 'Drive up through the whole foot.'],
      ['Top', 'in', 'Stand tall with soft knees.']
    ],
    m: ['Bell drifting away from the chest', 'keep it close; it pulls you forward when it drifts.'],
    x: ['Heels lifting.', 'Knees caving inward.']
  },
  'kb-front-rack-squat': {
    p: [
      ['Lower', 'in', 'Two bells resting on the forearms at the chest, elbows tucked. Sit down between the heels.'],
      ['Bottom', 'hold', 'Torso upright, elbows in, back flat.'],
      ['Stand', 'out', 'Drive up through the whole foot.'],
      ['Top', 'in', 'Wrists straight, bells resting on the backs of the forearms.']
    ],
    m: ['Elbows flaring so the bells pull you forward', 'keep the elbows in against the ribs.'],
    x: ['Bent wrists.', 'Rounding the upper back.']
  },
  'kb-cossack-squat': {
    p: [
      ['Shift', 'in', 'Very wide stance. Sit down over one leg while the other stays long with the toes up.'],
      ['Bottom', 'hold', 'Heel of the bent leg flat, chest up, bell at the chest.'],
      ['Rise', 'out', 'Push back up to the middle.'],
      ['Middle', 'in', 'Stand tall, then shift to the other side.']
    ],
    m: ['Heel of the bent leg lifting', 'go only as deep as the heel stays down.'],
    x: ['Rounding forward.', 'Bent knee caving inward.']
  },
  'kb-tactical-lunge': {
    p: [
      ['Lunge', 'in', 'Step back into a lunge and pass the bell under the front thigh to the other hand.'],
      ['Bottom', 'hold', 'Torso tall, back knee just above the floor.'],
      ['Stand', 'out', 'Drive up through the front heel.'],
      ['Switch', 'in', 'Stand tall, then lunge with the other leg and pass the bell back.']
    ],
    m: ['Leaning to reach the pass', 'stay tall and bring the bell to the leg.'],
    x: ['Rushing the hand-over.', 'Back knee hitting the floor.']
  },
  'kb-overhead-squat': {
    p: [
      ['Lower', 'in', 'Bell locked out overhead in one hand. Sit down with eyes forward.'],
      ['Bottom', 'hold', 'Arm vertical, bell over the middle of the foot.'],
      ['Stand', 'out', 'Drive up keeping the arm steady.'],
      ['Top', 'in', 'Push up into the bell, ribs down.']
    ],
    m: ['Arm drifting forward', 'keep the bell over the mid-foot and go lighter.'],
    x: ['Bending the arm.', 'Twisting toward the bell.']
  },
  'kb-clean-press': {
    p: [
      ['Press', 'out', 'Bell racked at the shoulder (cleaned up from a hike). Press it straight overhead.'],
      ['Top', 'hold', 'Arm by the ear, soft elbow, wrist straight.'],
      ['Lower', 'in', 'Pull it back down to the rack.'],
      ['Rack', 'in', 'Forearm vertical, bell resting on the back of the forearm.']
    ],
    m: ['Leaning away from the bell', 'squeeze the glutes and abs to stay stacked.'],
    x: ['Bell banging the forearm in the clean.', 'Wrist bent back.']
  },
  'kb-double-press': {
    p: [
      ['Press', 'out', 'Two bells racked. Press both overhead together.'],
      ['Top', 'hold', 'Arms by the ears, ribs down.'],
      ['Lower', 'in', 'Lower both back to the rack.'],
      ['Rack', 'in', 'Elbows in, wrists straight.']
    ],
    m: ['Arching the lower back', 'brace the abs and squeeze the glutes.'],
    x: ['Bells crashing together overhead.', 'One arm finishing well before the other.']
  },
  'kb-push-press': {
    p: [
      ['Dip and drive', 'out', 'Bell racked. Dip the knees slightly, then drive up and press it overhead.'],
      ['Top', 'hold', 'Arm by the ear, soft elbow.'],
      ['Lower', 'in', 'Lower to the rack, knees soft to absorb it.'],
      ['Rack', 'in', 'Reset the stance and brace.']
    ],
    m: ['Dipping forward onto the toes', 'dip straight down with weight on the whole foot.'],
    x: ['Pressing first, legs late.', 'Leaning away from the bell.']
  },
  'kb-snatch': {
    p: [
      ['Snatch', 'out', 'From the hike, drive the hips; let the bell float close to the body and punch the hand up to lockout.'],
      ['Top', 'hold', 'Bell resting on the back of the forearm, arm by the ear.'],
      ['Drop', 'in', 'Turn the bell over and let it fall back into the hike.'],
      ['Hike', 'in', 'Hinge with a flat back, ready for the next drive.']
    ],
    m: ['Bell slamming onto the forearm', 'punch the hand through as the bell turns over.'],
    x: ['Pulling with the arm.', 'Wide arc away from the body.']
  },
  'kb-bottoms-up-press': {
    p: [
      ['Press', 'out', 'Bell upside down, bottom up. Grip hard and press slowly.'],
      ['Top', 'hold', 'Balance the bell overhead, wrist straight.'],
      ['Lower', 'in', 'Lower slowly to the shoulder.'],
      ['Rack', 'in', 'Forearm vertical, grip still hard.']
    ],
    m: ['Loose grip so the bell tips', 'squeeze hard and go lighter.'],
    x: ['Elbow flaring out.', 'Rushing the press.']
  },
  'kb-row': {
    p: [
      ['Row', 'out', 'Wide-stance hinge, bells between the feet. Row one to the hip.'],
      ['Top', 'hold', 'Elbow back, hips and shoulders square.'],
      ['Lower', 'in', 'Lower slowly to the floor or a hang.'],
      ['Switch', 'in', 'Alternate sides; back stays flat.']
    ],
    m: ['Twisting toward the rowing side', 'keep the hips and shoulders square.'],
    x: ['Rounding the back.', 'Yanking the bell.']
  },
  'kb-renegade-row': {
    p: [
      ['Row', 'out', 'High plank on two bells, feet wide. Row one bell to the hip.'],
      ['Top', 'hold', 'Hips level and square to the floor.'],
      ['Lower', 'in', 'Set it down quietly under the shoulder.'],
      ['Switch', 'easy', 'Reset the plank, then row the other side.']
    ],
    m: ['Hips rotating toward the rowing side', 'widen the feet and squeeze the glutes.'],
    x: ['Hips sagging.', 'Bells tipping: use a flat floor and flat-sided bells.']
  },
  'kb-halo': {
    p: [
      ['Circle', 'easy', 'Hold the bell by the horns, upside down at the chest. Circle it around the head, close to it.'],
      ['Behind', 'easy', 'Pass behind the head at neck height.'],
      ['Round', 'easy', 'Bring it back round to the chest.'],
      ['Reverse', 'easy', 'Alternate the direction each rep.']
    ],
    m: ['Ribs flaring and back arching', 'brace; only the arms and shoulders move.'],
    x: ['Circle too wide.', 'Going too heavy.']
  },
  'kb-turkish-getup': {
    p: [
      ['Roll up', 'out', 'Lying, bell pressed up over the shoulder. Roll to the elbow, then up onto the hand.'],
      ['Bridge', 'hold', 'Lift the hips high; eyes on the bell, arm vertical.'],
      ['Lower', 'in', 'Reverse each step back down, slowly.'],
      ['Lie', 'in', 'Back on the floor, bell still over the shoulder. (The 3D figure shows the first half.)']
    ],
    m: ['Arm drifting off vertical', 'keep the bell stacked over the shoulder the whole time.'],
    x: ['Rushing the steps.', 'Looking away from the bell.']
  },
  'kb-windmill': {
    p: [
      ['Hinge', 'in', 'Bell locked out overhead. Push the hips toward the bell side and hinge down toward the front foot.'],
      ['Bottom', 'hold', 'Eyes on the bell, arm vertical.'],
      ['Rise', 'out', 'Drive the hips to stand.'],
      ['Top', 'in', 'Stand tall, arm steady overhead.']
    ],
    m: ['Bending sideways instead of hinging', 'push the hips out first.'],
    x: ['Arm wobbling.', 'Locking the knees.']
  },
  'kb-floor-press': {
    p: [
      ['Lower', 'in', 'Lying, bells over the chest. Lower until the upper arms touch the floor.'],
      ['Bottom', 'hold', 'Pause, elbows about 45° from the sides.'],
      ['Press', 'out', 'Press back up from the dead stop.'],
      ['Top', 'in', 'Soft elbows, wrists straight.']
    ],
    m: ['Slamming the elbows down', 'touch the floor softly.'],
    x: ['Wrists bent back.', 'Hips lifting.']
  },
  'kb-horn-curl': {
    p: [
      ['Curl', 'out', 'Hold the bell by the horns. Curl it up, elbows at the sides.'],
      ['Top', 'hold', 'Squeeze the biceps.'],
      ['Lower', 'in', 'Lower slowly.'],
      ['Reset', 'in', 'Soft elbows at the bottom.']
    ],
    m: ['Swinging the body', 'keep the torso still.'],
    x: ['Elbows moving forward.', 'Bent wrists.']
  },
  'kb-overhead-tricep': {
    p: [
      ['Lower', 'in', 'Bell held overhead by the horns. Bend the elbows to lower it behind the head.'],
      ['Stretch', 'hold', 'Elbows point up and stay close to the head.'],
      ['Extend', 'out', 'Straighten the elbows to lift it.'],
      ['Top', 'in', 'Stop just short of locking.']
    ],
    m: ['Elbows flaring', 'keep them close to the head.'],
    x: ['Arching the back.', 'Going too heavy.']
  },
  'kb-farmers-carry': {
    p: [
      ['Walk', 'easy', 'Bell in one hand at your side (suitcase) or racked. Walk tall with short steps.'],
      ['Stride', 'easy', 'Do not lean toward or away from the bell.'],
      ['Walk', 'easy', 'Shoulders level, abs braced.'],
      ['Turn', 'easy', 'Switch hands at each length.']
    ],
    m: ['Leaning sideways', 'the obliques keep you upright; that is the point.'],
    x: ['Shrugging the shoulder.', 'Rushing the steps.']
  },
  'kb-waiter-carry': {
    p: [
      ['Walk', 'easy', 'Bell locked out overhead. Walk tall with short steps.'],
      ['Stride', 'easy', 'Arm by the ear, ribs down.'],
      ['Walk', 'easy', 'Steady pace, eyes forward.'],
      ['Turn', 'easy', 'Switch arms at each length.']
    ],
    m: ['Arching the lower back', 'brace hard and go lighter.'],
    x: ['Bent elbow.', 'Leaning away from the bell.']
  },
  'kb-thruster': {
    p: [
      ['Squat and press', 'out', 'Bells racked. Squat, then drive up and use that drive to press them overhead.'],
      ['Overhead', 'hold', 'Arms by the ears, ribs down.'],
      ['Lower', 'in', 'Bring the bells back to the rack.'],
      ['Rack', 'in', 'Elbows in, brace for the next squat.']
    ],
    m: ['Pressing before standing', 'let the legs start the press.'],
    x: ['Elbows dropping in the squat.', 'Arching the back overhead.']
  },

  /* ---------------- Bodyweight ---------------- */
  'bw-pushup': {
    p: [
      ['Lower', 'in', 'Hands under the shoulders, body straight from head to heels. Lower the chest, elbows about 45°.'],
      ['Bottom', 'hold', 'Chest just above the floor; hips stay in line.'],
      ['Push', 'out', 'Push the floor away.'],
      ['Top', 'in', 'Soft elbows; abs and glutes stay tight.']
    ],
    m: ['Hips sagging', 'squeeze the glutes and abs to hold a straight line.'],
    x: ['Elbows flared straight out.', 'Half reps.']
  },
  'bw-diamond-pushup': {
    p: [
      ['Lower', 'in', 'Hands together under the chest. Lower with the elbows close to the sides.'],
      ['Bottom', 'hold', 'Chest near the hands, body straight.'],
      ['Push', 'out', 'Push up with the triceps.'],
      ['Top', 'in', 'Soft elbows.']
    ],
    m: ['Elbows flaring', 'keep them back along the sides.'],
    x: ['Hips sagging.', 'Wrist pain: move the hands slightly apart.']
  },
  'bw-decline-pushup': {
    p: [
      ['Lower', 'in', 'Feet on a bench, hands under the shoulders. Lower the chest toward the floor.'],
      ['Bottom', 'hold', 'Body straight, elbows about 45°.'],
      ['Push', 'out', 'Push back up.'],
      ['Top', 'in', 'Soft elbows.']
    ],
    m: ['Hips piking up', 'keep one straight line.'],
    x: ['Head dropping first.', 'Hips sagging.']
  },
  'bw-wide-pushup': {
    p: [
      ['Lower', 'in', 'Hands a little wider than the shoulders, body straight. Lower the chest toward the floor.'],
      ['Bottom', 'hold', 'Chest just above the floor, elbows about 60° from the sides.'],
      ['Push', 'out', 'Push the floor away.'],
      ['Top', 'in', 'Soft elbows; abs and glutes tight.']
    ],
    m: ['Hands far too wide', 'a little wider than the shoulders is enough.'],
    x: ['Hips sagging.', 'Elbows at 90° to the body.']
  },
  'bw-archer-pushup': {
    p: [
      ['Lower', 'in', 'Very wide hands. Lower toward one hand while the other arm stays nearly straight.'],
      ['Bottom', 'hold', 'Chest by the working hand, hips square.'],
      ['Push', 'out', 'Push back up.'],
      ['Middle', 'in', 'Alternate sides each rep.']
    ],
    m: ['Hips twisting', 'keep them square to the floor.'],
    x: ['Locking the straight arm.', 'Rushing.']
  },
  'bw-pike-pushup': {
    p: [
      ['Lower', 'in', 'Hips high, body an upside-down V. Lower the head toward the floor just in front of the hands.'],
      ['Bottom', 'hold', 'Head and hands form a triangle.'],
      ['Push', 'out', 'Press back up.'],
      ['Top', 'in', 'Hips stay high.']
    ],
    m: ['Lowering the head straight between the hands', 'aim slightly in front of them.'],
    x: ['Hips dropping.', 'Elbows flaring wide.']
  },
  'bw-handstand-pushup': {
    p: [
      ['Lower', 'in', 'Handstand with the heels against the wall or bars. Lower the head under control.'],
      ['Bottom', 'hold', 'Head lightly touches a pad.'],
      ['Press', 'out', 'Press back up.'],
      ['Top', 'in', 'Soft elbows, body stacked.']
    ],
    m: ['Crashing down onto the head', 'lower slowly and use a pad; master pike push-ups first.'],
    x: ['Elbows flaring wide.', 'Arching the back.']
  },
  'bw-bench-dip': {
    p: [
      ['Lower', 'in', 'Hands on a bench behind you, hips close to it. Bend the elbows to lower.'],
      ['Bottom', 'hold', 'Upper arms about level; shoulders down.'],
      ['Push', 'out', 'Press back up.'],
      ['Top', 'in', 'Soft elbows.']
    ],
    m: ['Going too deep', 'stop when the upper arms are level to protect the shoulders.'],
    x: ['Hips drifting away from the bench.', 'Shoulders shrugging up.']
  },
  'bw-pullup': {
    p: [
      ['Pull', 'out', 'Overhand, hands a bit wider than the shoulders. Pull the chest toward the bar.'],
      ['Top', 'hold', 'Chin over the bar, shoulders down.'],
      ['Lower', 'in', 'Lower slowly.'],
      ['Hang', 'in', 'Arms nearly straight, shoulders engaged.']
    ],
    m: ['Kicking and swinging', 'keep the legs still and the body tight.'],
    x: ['Half reps.', 'Poking the chin up to reach the bar.']
  },
  'bw-chinup': {
    p: [
      ['Pull', 'out', 'Palms facing you, hands shoulder width. Pull the chest toward the bar, elbows driving down.'],
      ['Top', 'hold', 'Chin over the bar, shoulders down and back.'],
      ['Lower', 'in', 'Lower slowly, about two seconds.'],
      ['Hang', 'in', 'Arms nearly straight, shoulders still engaged, legs still.']
    ],
    m: ['Swinging', 'stay still.'],
    x: ['Half reps.', 'Shrugging.']
  },
  'bw-neutral-pullup': {
    p: [
      ['Pull', 'out', 'Palms facing each other on parallel handles. Pull the chest up to the handles.'],
      ['Top', 'hold', 'Elbows down by the sides.'],
      ['Lower', 'in', 'Lower slowly.'],
      ['Hang', 'in', 'Soft elbows.']
    ],
    m: ['Swinging', 'brace the whole body.'],
    x: ['Half reps.', 'Shoulders shrugged up.']
  },
  'bw-inverted-row': {
    p: [
      ['Pull', 'out', 'Under a bar, body straight, heels on the floor. Pull the chest to the bar.'],
      ['Top', 'hold', 'Shoulder blades squeezed.'],
      ['Lower', 'in', 'Lower slowly.'],
      ['Hang', 'in', 'Body stays straight.']
    ],
    m: ['Hips sagging', 'squeeze the glutes.'],
    x: ['Leading with the chin.', 'Short reps.']
  },
  'bw-muscle-up': {
    p: [
      ['Pull', 'out', 'From a hang, pull hard and high toward the lower chest.'],
      ['Transition', 'hold', 'Lean the chest over the bar as the wrists turn over.'],
      ['Press out', 'out', 'Press to nearly straight arms on top of the bar.'],
      ['Return', 'in', 'Lower back to the hang under control.']
    ],
    m: ['One arm getting over before the other', 'build strict pull-ups and straight-bar dips first.'],
    x: ['Pulling too low.', 'Kipping wildly.']
  },
  'bw-squat': {
    p: [
      ['Lower', 'in', 'Feet shoulder width. Sit down slowly (about three seconds), arms forward for balance.'],
      ['Bottom', 'hold', 'Thighs about level, heels down, chest up.'],
      ['Stand', 'out', 'Drive up.'],
      ['Top', 'in', 'Soft knees.']
    ],
    m: ['Knees caving', 'push them out in line with the toes.'],
    x: ['Heels lifting.', 'Rounding the back.']
  },
  'bw-bulgarian-split': {
    p: [
      ['Lower', 'in', 'Rear foot on a bench. Lower straight down.'],
      ['Bottom', 'hold', 'Front thigh about level, hips square.'],
      ['Drive', 'out', 'Push through the front foot.'],
      ['Top', 'in', 'Soft knee; switch after the set.']
    ],
    m: ['Front foot too close to the bench', 'step out further.'],
    x: ['Hips twisting.', 'Pushing off the back foot.']
  },
  'bw-pistol-squat': {
    p: [
      ['Lower', 'in', 'One leg held out in front. Sit down on the other leg, arms forward.'],
      ['Bottom', 'hold', 'Heel down, chest over the knee.'],
      ['Stand', 'out', 'Drive up through the heel.'],
      ['Top', 'in', 'Find your balance.']
    ],
    m: ['Knee caving inward', 'keep it over the toes; hold a support while learning.'],
    x: ['Heel lifting.', 'Dropping into the bottom.']
  },
  'bw-sissy-squat': {
    p: [
      ['Lower', 'in', 'On the toes, holding a support. Knees travel forward while the body leans back in one line.'],
      ['Bottom', 'hold', 'Knees well forward, hips still straight.'],
      ['Rise', 'out', 'Push back up with the quads.'],
      ['Top', 'in', 'Stand tall.']
    ],
    m: ['Bending at the hips', 'keep a straight line from knees to head.'],
    x: ['Going too deep too soon.', 'Letting go of the support.']
  },
  'bw-lunge': {
    p: [
      ['Step and lower', 'in', 'Step forward or back and lower both knees to about 90°.'],
      ['Bottom', 'hold', 'Torso tall, front knee over the foot.'],
      ['Drive', 'out', 'Push back up.'],
      ['Stand', 'in', 'Switch legs.']
    ],
    m: ['Front knee caving', 'keep it over the toes.'],
    x: ['Steps too short.', 'Leaning forward.']
  },
  'bw-nordic-curl': {
    p: [
      ['Lower', 'in', 'Kneel tall on a pad, heels held down. Lower forward as slowly as you can in one line from knees to head.'],
      ['Catch', 'hold', 'Catch yourself with the hands near the floor.'],
      ['Push back', 'out', 'Push off with the hands and pull up with the hamstrings.'],
      ['Tall', 'in', 'Kneel tall again.']
    ],
    m: ['Bending at the hips', 'keep the hips straight so the hamstrings work.'],
    x: ['Dropping fast.', 'No pad under the knees.']
  },
  'bw-glute-bridge': {
    p: [
      ['Bridge', 'out', 'On the back, one foot flat, other leg up. Drive the hips up through the heel.'],
      ['Top', 'hold', 'Hips level, glute squeezed.'],
      ['Lower', 'in', 'Lower slowly.'],
      ['Bottom', 'in', 'Switch legs after the set.']
    ],
    m: ['Hips tilting to one side', 'keep them level.'],
    x: ['Arching the lower back.', 'Pushing through the toes.']
  },
  'bw-calf-raise': {
    p: [
      ['Rise', 'out', 'Ball of one foot on a step, heel hanging, fingertips on a rail. Rise as high as you can.'],
      ['Top', 'hold', 'Pause high.'],
      ['Lower', 'in', 'Let the heel sink below the step.'],
      ['Stretch', 'in', 'Pause in the stretch.']
    ],
    m: ['Bouncing', 'pause at both ends.'],
    x: ['Bending the knee.', 'Rolling the ankle outward.']
  },
  'bw-jump-squat': {
    p: [
      ['Jump', 'out', 'From a quarter squat, swing the arms and jump up explosively.'],
      ['Air', 'hold', 'Body tall and straight.'],
      ['Land', 'in', 'Land softly on the balls of the feet, then the heels, knees bending.'],
      ['Load', 'in', 'Sink into the next jump.']
    ],
    m: ['Landing stiff-legged', 'land quietly with bent knees.'],
    x: ['Knees caving on landing.', 'Rushing reps when tired.']
  },
  'bw-burpee': {
    p: [
      ['Down and up', 'out', 'Squat, hands down, jump back to a plank, chest to the floor, push up, jump the feet in and jump up.'],
      ['Jump', 'hold', 'Arms overhead at the top of the jump.'],
      ['Land', 'in', 'Land softly with bent knees.'],
      ['Stand', 'in', 'Stand tall, ready for the next rep.']
    ],
    m: ['Plank sagging', 'keep the body straight when you land in the plank.'],
    x: ['Landing stiff.', 'Feet landing far from the hands.']
  },
  'core-decompression': {
    p: [
      ['Reach', 'out', 'Dead bug: on the back, knees over the hips. Reach one arm overhead and the opposite leg out.'],
      ['Long', 'hold', 'Lower back stays pressed to the floor.'],
      ['Return', 'in', 'Bring them back.'],
      ['Switch', 'in', 'Then the other side. Finish with slow breaths in the 90/90 position.']
    ],
    m: ['Lower back arching off the floor', 'shorten the reach.'],
    x: ['Holding the breath.', 'Rushing.']
  },
  'core-spinal-hang': {
    p: [
      ['Hang', 'easy', 'Hang from a bar with feet off the floor or lightly touching.'],
      ['Relax', 'easy', 'Let the spine lengthen; shoulders relaxed but not painful.'],
      ['Breathe', 'easy', 'Breathe slowly into the belly.'],
      ['Down', 'easy', 'Step down gently to a box.']
    ],
    m: ['Dropping off the bar', 'step down onto a box.'],
    x: ['Swinging.', 'Hanging past what the grip and shoulders allow.']
  },
  'bw-hanging-leg-raise': {
    p: [
      ['Raise', 'out', 'Hang, shoulders active. Raise the legs (or knees) to hip height or higher.'],
      ['Top', 'hold', 'Pelvis tilted up toward the ribs.'],
      ['Lower', 'in', 'Lower slowly.'],
      ['Hang', 'in', 'Stop the swing before the next rep.']
    ],
    m: ['Swinging the legs up', 'lower slowly and pause.'],
    x: ['Arching the back.', 'Using momentum.']
  },
  'bw-rkc-plank': {
    p: [
      ['Brace', 'easy', 'Forearm plank. Squeeze the glutes, quads and abs as hard as you can.'],
      ['Pull', 'easy', 'Pull the elbows toward the toes without moving them.'],
      ['Hold', 'easy', 'Short holds of 10–20 seconds; breathe behind the brace.'],
      ['Rest', 'easy', 'Relax, then repeat or switch to a side plank.']
    ],
    m: ['Hips sagging', 'tuck the pelvis and squeeze the glutes.'],
    x: ['Holding the breath.', 'Hips piked high.']
  },
  'bw-hollow-hold': {
    p: [
      ['Lift', 'out', 'On the back, lower back pressed down. Lift arms and legs into a V-up.'],
      ['Top', 'hold', 'Hold the hollow shape briefly.'],
      ['Lower', 'in', 'Lower slowly back to the hollow hold.'],
      ['Hollow', 'easy', 'Arms and legs hover; back stays down.']
    ],
    m: ['Lower back lifting off the floor', 'bend the knees or raise the legs higher.'],
    x: ['Chin jutting forward.', 'Holding the breath.']
  },
  'bw-bicycle-crunch': {
    p: [
      ['Twist', 'out', 'Bring one elbow toward the opposite knee as the other leg extends.'],
      ['Squeeze', 'hold', 'Pause with the shoulder off the floor.'],
      ['Switch', 'out', 'Slowly rotate to the other side.'],
      ['Squeeze', 'hold', 'Pause again.']
    ],
    m: ['Pulling on the neck', 'keep the hands light behind the head.'],
    x: ['Going fast.', 'Lower back arching.']
  },
  'bw-superman-hold': {
    p: [
      ['Lift', 'out', 'Face down. Lift the arms, chest and legs a little off the floor.'],
      ['Hold', 'hold', 'Squeeze the glutes, look at the floor.'],
      ['Lower', 'in', 'Lower slowly.'],
      ['Rest', 'in', 'Relax before the next lift.']
    ],
    m: ['Cranking the neck back', 'keep looking at the floor.'],
    x: ['Lifting too high.', 'Holding the breath.']
  },

  /* ---------------- Cables, machines and other gear ---------------- */
  'other-dips': {
    p: [
      ['Lower', 'in', 'Support on the bars, chest slightly forward. Bend the elbows to lower.'],
      ['Bottom', 'hold', 'Upper arms about level, shoulders down.'],
      ['Press', 'out', 'Press back up.'],
      ['Top', 'in', 'Soft elbows, shoulders away from the ears.']
    ],
    m: ['Sinking too deep', 'stop at level upper arms to protect the shoulders.'],
    x: ['Shrugging up at the top.', 'Swinging the legs.']
  },
  'other-ring-dips': {
    p: [
      ['Lower', 'in', 'Support on the rings, rings turned out slightly. Lower with the rings close to the body.'],
      ['Bottom', 'hold', 'Upper arms about level, rings still.'],
      ['Press', 'out', 'Press up.'],
      ['Top', 'in', 'Turn the rings out slightly, soft elbows.']
    ],
    m: ['Rings drifting wide', 'keep them pressed against the sides.'],
    x: ['Going too deep.', 'Starting before bar dips are solid.']
  },
  'other-face-pull': {
    p: [
      ['Pull', 'out', 'Rope at face height. Pull toward the face, hands apart, elbows high.'],
      ['Top', 'hold', 'Hands beside the ears, thumbs back; squeeze the back of the shoulders.'],
      ['Return', 'in', 'Let the arms extend forward slowly.'],
      ['Reach', 'in', 'Soft elbows, shoulders stay down.']
    ],
    m: ['Pulling to the chest with low elbows', 'keep the elbows high and pull to the face.'],
    x: ['Leaning back.', 'Using too much weight.']
  },
  'other-lat-pulldown': {
    p: [
      ['Pull', 'out', 'Thighs under the pad. Pull the bar down to the upper chest, chest up.'],
      ['Bottom', 'hold', 'Elbows down and back, shoulder blades squeezed down.'],
      ['Return', 'in', 'Let the bar rise slowly.'],
      ['Top', 'in', 'Arms nearly straight; feel the lats stretch.']
    ],
    m: ['Leaning far back', 'a slight lean is enough; pull with the back.'],
    x: ['Pulling behind the neck.', 'Shrugging.']
  },
  'other-seated-cable-row': {
    p: [
      ['Row', 'out', 'Sit tall, knees soft. Pull the handle to the lower ribs.'],
      ['Squeeze', 'hold', 'Shoulder blades back, chest up.'],
      ['Return', 'in', 'Reach forward slowly, letting the shoulders stretch.'],
      ['Reach', 'in', 'Back stays straight.']
    ],
    m: ['Rocking the torso', 'keep it upright; the arms and back move the weight.'],
    x: ['Rounding forward at the reach.', 'Shrugging.']
  },
  'other-straight-arm-pulldown': {
    p: [
      ['Sweep down', 'out', 'Slight forward lean, arms long. Sweep the bar down in an arc to the thighs.'],
      ['Bottom', 'hold', 'Squeeze the lats.'],
      ['Return', 'in', 'Let it rise slowly to about head height.'],
      ['Top', 'in', 'Elbows soft but fixed.']
    ],
    m: ['Bending the elbows', 'keep them fixed; it is not a pushdown.'],
    x: ['Bobbing the torso.', 'Too heavy.']
  },
  'other-cable-crossover': {
    p: [
      ['Hug', 'out', 'Cables high, slight lean. Bring the hands together in front of the chest in an arc.'],
      ['Squeeze', 'hold', 'Hands meet, chest squeezed.'],
      ['Open', 'in', 'Let the arms open slowly.'],
      ['Stretch', 'in', 'Feel the chest stretch; elbows soft.']
    ],
    m: ['Pressing instead of hugging', 'keep the elbow angle fixed.'],
    x: ['Arms going too far back.', 'Shrugging.']
  },
  'other-tricep-pushdown': {
    p: [
      ['Push down', 'out', 'Elbows at the sides. Push the rope down and apart.'],
      ['Bottom', 'hold', 'Squeeze the triceps.'],
      ['Return', 'in', 'Let the forearms rise slowly.'],
      ['Top', 'in', 'Forearms just above level, elbows still.']
    ],
    m: ['Elbows moving forward', 'pin them to the sides.'],
    x: ['Leaning over the rope.', 'Shrugging.']
  },
  'other-cable-overhead-tricep': {
    p: [
      ['Extend', 'out', 'Facing away, rope behind the head. Straighten the elbows forward and up.'],
      ['Top', 'hold', 'Squeeze the triceps.'],
      ['Return', 'in', 'Bend the elbows slowly.'],
      ['Stretch', 'in', 'Elbows point forward, stretch the triceps.']
    ],
    m: ['Elbows flaring', 'keep them close.'],
    x: ['Arching.', 'Moving the upper arms.']
  },
  'other-cable-curl': {
    p: [
      ['Curl', 'out', 'Facing away from a low cable, arm slightly behind. Curl up.'],
      ['Top', 'hold', 'Squeeze.'],
      ['Lower', 'in', 'Lower slowly into the stretch.'],
      ['Stretch', 'in', 'Arm behind the body, soft elbow.']
    ],
    m: ['Elbow moving forward', 'keep it behind the body.'],
    x: ['Swinging.', 'Locking the elbow.']
  },
  'other-cable-lateral-raise': {
    p: [
      ['Raise', 'out', 'Side-on to a low cable, handle in the far hand across the body. Raise the arm out to the side, elbow soft.'],
      ['Top', 'hold', 'Hand at about shoulder height, elbow level with the wrist.'],
      ['Lower', 'in', 'Lower slowly against the cable.'],
      ['Reset', 'in', 'Hand in front of the hip, tension kept on.']
    ],
    m: ['Shrugging', 'lead with the elbow.'],
    x: ['Leaning away.', 'Too high.']
  },
  'other-pallof-press': {
    p: [
      ['Press out', 'out', 'Side-on to the cable, handle at the chest. Press straight out.'],
      ['Hold', 'hold', 'Resist the twist; hips and shoulders square.'],
      ['Return', 'in', 'Bring it back to the chest.'],
      ['Reset', 'in', 'Brace again.']
    ],
    m: ['Rotating toward the cable', 'step further away only if you can stay square.'],
    x: ['Arching.', 'Rushing.']
  },
  'other-cable-pullthrough': {
    p: [
      ['Hinge', 'in', 'Facing away from a low cable, rope between the legs. Push the hips back with a flat back and soft knees.'],
      ['Bottom', 'hold', 'Hands between the thighs, hamstrings stretched, back still flat.'],
      ['Drive', 'out', 'Snap the hips forward to stand; the arms only hold the rope.'],
      ['Top', 'in', 'Stand tall with the glutes squeezed; do not lean back.']
    ],
    m: ['Squatting down instead of hinging', 'the hips go back and the shins stay nearly upright.'],
    x: ['Pulling the rope with the arms.', 'Leaning back at the top.']
  },
  'other-cable-crunch': {
    p: [
      ['Crunch', 'out', 'Kneel facing the cable, rope held beside the head. Curl the ribs down toward the hips.'],
      ['Bottom', 'hold', 'Back rounded, abs squeezed hard.'],
      ['Return', 'in', 'Uncurl slowly against the cable.'],
      ['Top', 'in', 'Hips stay over the knees throughout.']
    ],
    m: ['Sitting the hips back onto the heels', 'keep the hips still so the abs do the work.'],
    x: ['Pulling with the arms.', 'Using so much weight that the hips move.']
  },
  'other-leg-press': {
    p: [
      ['Lower', 'in', 'Back and hips flat on the pad, feet hip width on the plate. Bend the knees to lower the sled.'],
      ['Bottom', 'hold', 'Knees about 90°, lower back still on the pad.'],
      ['Press', 'out', 'Press through the whole foot.'],
      ['Top', 'in', 'Stop just before the knees lock.']
    ],
    m: ['Lower back curling off the pad at the bottom', 'stop the descent before the hips roll up.'],
    x: ['Locking the knees at the top.', 'Knees caving inward.']
  },
  'other-hack-squat': {
    p: [
      ['Lower', 'in', 'Back on the pad, shoulders under the pads, feet hip width. Squat down.'],
      ['Bottom', 'hold', 'Thighs about level, heels down.'],
      ['Drive', 'out', 'Press up through the whole foot.'],
      ['Top', 'in', 'Soft knees.']
    ],
    m: ['Heels lifting', 'place the feet a little higher on the plate.'],
    x: ['Knees caving inward.', 'Locking the knees at the top.']
  },
  'other-leg-extension': {
    p: [
      ['Extend', 'out', 'Back against the pad, roller on the lower shins, knees in line with the pivot. Straighten the knees.'],
      ['Top', 'hold', 'Squeeze the quads just short of locking.'],
      ['Lower', 'in', 'Lower slowly.'],
      ['Bottom', 'in', 'Keep tension; do not let the stack rest.']
    ],
    m: ['Kicking the weight up', 'move slowly and pause at the top.'],
    x: ['Hips lifting off the seat.', 'Locking the knees hard.']
  },
  'other-leg-curl': {
    p: [
      ['Curl', 'out', 'Roller just above the heels, thigh pad snug. Curl the heels down and back.'],
      ['Squeeze', 'hold', 'Squeeze the hamstrings.'],
      ['Return', 'in', 'Straighten slowly.'],
      ['Stretch', 'in', 'Stop with a soft knee.']
    ],
    m: ['Hips lifting off the seat or bench', 'keep them pressed down.'],
    x: ['Jerking the weight.', 'Locking the knees at the end.']
  },
  'other-machine-fly': {
    p: [
      ['Close', 'out', 'Back on the pad, arms out at chest height, soft elbows. Bring the handles together in an arc.'],
      ['Squeeze', 'hold', 'Squeeze the chest.'],
      ['Open', 'in', 'Open slowly.'],
      ['Stretch', 'in', 'Stop with the arms about in line with the body.']
    ],
    m: ['Letting the arms go far behind the body', 'stop at the body line to protect the shoulders.'],
    x: ['Shoulders rolling forward off the pad.', 'Bending the elbows more to push.']
  },
  'other-reverse-pec-deck': {
    p: [
      ['Open', 'out', 'Chest against the pad, arms forward at shoulder height. Sweep the arms out and back.'],
      ['Squeeze', 'hold', 'Feel the back of the shoulders.'],
      ['Return', 'in', 'Bring the arms forward slowly.'],
      ['Reset', 'in', 'Soft elbows, shoulders down.']
    ],
    m: ['Shrugging the shoulders', 'keep them down and away from the ears.'],
    x: ['Swinging the weight.', 'Using so much weight that the back takes over.']
  },
  'other-back-extension': {
    p: [
      ['Lower', 'in', 'Hips on the pad, heels locked, arms crossed. Hinge down with a flat back.'],
      ['Bottom', 'hold', 'Pause with the hamstrings stretched.'],
      ['Rise', 'out', 'Lift with the glutes and hamstrings until the body is in a straight line.'],
      ['Top', 'in', 'Straight line, not arched.']
    ],
    m: ['Over-arching at the top', 'stop when the body is straight.'],
    x: ['Rounding the back.', 'Swinging up fast.']
  },
  'other-farmers-carry': {
    p: [
      ['Walk', 'easy', 'Heavy dumbbells or handles in each hand. Walk tall with short, quick steps.'],
      ['Stride', 'easy', 'Shoulders back and down, abs braced.'],
      ['Walk', 'easy', 'Grip hard; do not let the weights swing.'],
      ['Turn', 'easy', 'Turn or set down with a flat back.']
    ],
    m: ['Shoulders rounding forward', 'stand tall and pull them back.'],
    x: ['Long, bouncy steps.', 'Dropping the weights at the end.']
  },
  'other-trap-bar-dl': {
    p: [
      ['Lower', 'in', 'Stand in the middle of the bar. Sit down and back to lower it to the floor.'],
      ['Set', 'hold', 'Hands on the handles, back flat, chest up, brace.'],
      ['Stand', 'out', 'Push the floor away to stand.'],
      ['Top', 'in', 'Stand tall, hips through, no lean back.']
    ],
    m: ['Rounding the back', 'keep the chest up and brace before lifting.'],
    x: ['Hips rising faster than the chest.', 'Leaning back at the top.']
  },
  'other-medball-slam': {
    p: [
      ['Slam', 'out', 'Ball overhead, up on the toes. Slam it down hard in front of the feet, hinging with it.'],
      ['Bottom', 'hold', 'Hinged with a flat back.'],
      ['Pick up', 'in', 'Squat to pick the ball up.'],
      ['Reach', 'in', 'Stand and reach it overhead again.']
    ],
    m: ['Rounding the back to pick the ball up', 'squat down to it.'],
    x: ['Using a bouncy ball that rebounds into the face.', 'Arching the back overhead.']
  },
  'other-wall-ball': {
    p: [
      ['Squat and throw', 'out', 'Ball at the chest. Squat to parallel, then drive up and throw the ball to the target.'],
      ['Release', 'hold', 'Arms follow through, body tall.'],
      ['Catch', 'in', 'Catch the ball at the chest and sink straight into the next squat.'],
      ['Chest', 'in', 'Ball at the chest, elbows under it.']
    ],
    m: ['Throwing with the arms only', 'let the legs drive the ball.'],
    x: ['Half squats.', 'Catching with straight arms.']
  },
  'other-battle-ropes': {
    p: [
      ['Wave', 'easy', 'Athletic half squat, chest up, one rope end in each hand. Alternate the arms up and down.'],
      ['Wave', 'easy', 'Keep the waves travelling all the way to the anchor.'],
      ['Wave', 'easy', 'Stay low; the hips and legs stay still.'],
      ['Wave', 'easy', 'Work in short rounds, then rest.']
    ],
    m: ['Standing up tall as you tire', 'stay in the half squat.'],
    x: ['Moving only the hands.', 'Holding the breath.']
  },
  'other-band-pullapart': {
    p: [
      ['Pull apart', 'out', 'Arms straight forward at shoulder height. Pull the band apart toward the chest.'],
      ['Open', 'hold', 'Squeeze the shoulder blades together briefly.'],
      ['Return', 'in', 'Bring the hands back slowly.'],
      ['Reset', 'in', 'Arms forward, shoulders down.']
    ],
    m: ['Shrugging', 'keep the shoulders down.'],
    x: ['Arching the back.', 'Bending the elbows to make it easier.']
  },
  'other-box-jump': {
    p: [
      ['Jump', 'out', 'Swing the arms back, load the hips, then jump up onto the box.'],
      ['Land', 'hold', 'Land softly on both feet in a half squat, knees over the toes, then stand.'],
      ['Step down', 'in', 'Step down one foot at a time.'],
      ['Reset', 'in', 'Stand tall facing the box.']
    ],
    m: ['Jumping down off the box', 'step down to protect the Achilles tendons.'],
    x: ['A box so high you land in a deep squat.', 'Stiff, loud landings.']
  },
  'other-ab-wheel': {
    p: [
      ['Roll out', 'in', 'Kneel, hands on the wheel under the shoulders, glutes squeezed. Roll forward.'],
      ['Far', 'hold', 'Go only as far as the lower back stays flat.'],
      ['Pull back', 'out', 'Pull the wheel back with the abs and lats.'],
      ['Reset', 'in', 'Hips over the knees.']
    ],
    m: ['Lower back sagging', 'shorten the range until the abs are stronger.'],
    x: ['Hips staying back as you roll.', 'Holding the breath for the whole set.']
  }
};

/* Guide for an exercise (library id, or the movement id it plays), or null */
function getExerciseGuide(ex) {
  if (!ex) return null;
  return EXERCISE_GUIDES[ex.id] || EXERCISE_GUIDES[ex.poseId] || null;
}

/* Mistake demo: which bend of the pose (MISTAKES in js/data/motion.js) acts out each exercise's common mistake.
   Exercises not listed have no demo (their mistake is about timing, range or grip, which the pose can't show). */
const EXERCISE_GUIDE_DEMO = {
  kneesIn: ['db-walking-lunge', 'db-sumo-squat', 'bb-back-squat', 'bb-sumo-deadlift', 'bw-squat', 'bw-pistol-squat', 'bw-lunge'],
  roundBack: ['db-devils-press', 'bb-hack-squat', 'bb-deadlift', 'bb-stiff-leg-dl', 'bb-good-morning', 'kb-sumo-deadlift',
    'other-trap-bar-dl', 'other-medball-slam', 'other-farmers-carry'],
  archHips: ['db-pullover', 'db-hip-thrust', 'bb-hip-thrust', 'bb-glute-bridge'],
  leanBack: ['db-seated-ohp', 'bb-overhead-press',
    'kb-american-swing', 'kb-double-press', 'kb-waiter-carry', 'kb-halo', 'other-back-extension', 'other-lat-pulldown', 'bb-rack-pull'],
  swing: ['db-front-raise', 'bb-bicep-curl', 'kb-horn-curl', 'bb-bent-row', 'bb-yates-row', 'bb-landmine-row',
    'other-seated-cable-row', 'db-chest-supported-row'],
  foldHips: ['bw-sissy-squat', 'bw-nordic-curl'],
  twist: ['db-single-arm-row', 'db-renegade-row', 'kb-single-arm-swing', 'kb-row', 'kb-renegade-row', 'bw-archer-pushup',
    'other-pallof-press', 'db-single-leg-rdl', 'kb-single-leg-rdl'],
  leanSide: ['kb-farmers-carry', 'kb-windmill', 'kb-clean-press'],
  elbowsFlare: ['db-overhead-tricep', 'bb-skullcrusher', 'kb-overhead-tricep', 'bw-diamond-pushup', 'other-cable-overhead-tricep',
    'kb-front-rack-squat', 'other-ring-dips'],
  elbowsForward: ['db-hammer-curl', 'db-incline-curl', 'other-tricep-pushdown', 'other-cable-curl', 'db-skullcrusher', 'db-tate-press'],
  elbowsDown: ['bb-front-squat', 'other-face-pull', 'db-tricep-kickback'],
  armsForward: ['bb-overhead-squat', 'kb-overhead-squat', 'kb-goblet-squat', 'bb-zercher-squat', 'kb-turkish-getup'],
  hipsSag: ['bw-pushup', 'bw-inverted-row', 'bw-rkc-plank', 'bb-ab-rollout', 'other-ab-wheel', 'bw-burpee'],
  hipsPike: ['bw-decline-pushup'],
  heelsUp: ['other-hack-squat', 'kb-cossack-squat', 'bb-push-press', 'kb-push-press'],
  squatHinge: ['bb-rdl', 'other-cable-pullthrough', 'kb-swing'],
  shrug: ['other-cable-lateral-raise', 'other-reverse-pec-deck', 'other-band-pullapart'],
  headDown: ['bw-bicycle-crunch'],
  headUp: ['bw-superman-hold']
};
const EXERCISE_GUIDE_DEMO_BY_ID = Object.fromEntries(
  Object.entries(EXERCISE_GUIDE_DEMO).flatMap(([kind, ids]) => ids.map((id) => [id, kind]))
);
