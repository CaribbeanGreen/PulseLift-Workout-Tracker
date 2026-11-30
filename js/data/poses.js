/**
 * PulseLift motion data: the pose builders from the old WebGL engine (anatomical3d.js, retired in
 * rebuild step 6). Each builder takes repT (0 = start, 1 = peak of the rep) and returns joint
 * positions in old space (+X forward, +Y up, left at -Z, about 1.1 units tall) plus `props` and
 * `activeMuscles`. prototype/retarget.js plays them on the Three.js Human; js/data/program.js
 * uses the list to decide which exercises have a Human poster.
 */
(function () {
  const DEG2RAD = Math.PI / 180;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function smoothstep(t) {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  }
  function vec3(x, y, z) {
    return { x: x || 0, y: y || 0, z: z || 0 };
  }
  function add3(a, b) {
    return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
  }
  function sub3(a, b) {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
  }
  function scale3(a, s) {
    return { x: a.x * s, y: a.y * s, z: a.z * s };
  }
  function mid3(a, b, t = 0.5) {
    return {
      x: lerp(a.x, b.x, t),
      y: lerp(a.y, b.y, t),
      z: lerp(a.z, b.z, t)
    };
  }
  function norm3(a) {
    const l = Math.hypot(a.x, a.y, a.z) || 1;
    return { x: a.x / l, y: a.y / l, z: a.z / l };
  }
  function len3(a) {
    return Math.hypot(a.x, a.y, a.z);
  }
  function dot3(a, b) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
  }
  function cross3(a, b) {
    return {
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x
    };
  }

  /* ==========================================================================
     Rep Cycle & Biomechanical Pose Builders for All 8 Exercises
     ========================================================================== */
  function evaluateRepCycle(cycle) {
    let repT = 0;
    let phaseName = 'Ready / Setup';
    if (cycle < 0.42) {
      repT = smoothstep(cycle / 0.42);
      phaseName = 'Eccentric / Load';
    } else if (cycle < 0.56) {
      repT = 1.0;
      phaseName = 'Peak Contraction';
    } else if (cycle < 0.92) {
      repT = 1.0 - smoothstep((cycle - 0.56) / 0.36);
      phaseName = 'Concentric Drive';
    } else {
      repT = 0.0;
      phaseName = 'Lockout / Reset';
    }
    return { repT, phaseName };
  }

  /**
   * Analytical 3D Two-Bone Inverse Kinematics solver (Law of Cosines).
   * Guarantees constant upper-arm (len1) and forearm (len2) bone lengths
   * throughout any pressing, pulling, or squatting trajectory so limbs move
   * along natural biomechanical arcs instead of telescoping like a piston.
   */
  function solveTwoBoneIK(rootPos, targetPos, len1, len2, poleDir) {
    const dir = sub3(targetPos, rootPos);
    const rawDist = len3(dir);
    const minReach = Math.abs(len1 - len2) + 0.015;
    const maxReach = (len1 + len2) - 0.008;
    const d = clamp(rawDist, minReach, maxReach);
    const forward = rawDist > 1e-5 ? scale3(dir, 1 / rawDist) : vec3(0, 1, 0);

    // Project poleDir perpendicular to the root->target axis (Gram-Schmidt)
    const proj = dot3(poleDir, forward);
    let bendAxis = sub3(poleDir, scale3(forward, proj));
    const bendLen = len3(bendAxis);
    if (bendLen < 1e-5) {
      bendAxis = norm3(cross3(forward, vec3(1, 0, 0)));
    } else {
      bendAxis = scale3(bendAxis, 1 / bendLen);
    }

    const cosAngle = clamp((len1 * len1 + d * d - len2 * len2) / (2 * len1 * d), -1, 1);
    const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

    return add3(
      rootPos,
      add3(scale3(forward, len1 * cosAngle), scale3(bendAxis, len1 * sinAngle))
    );
  }

  const POSE_BUILDERS = {
    'goblet-squats': (repT) => {
      const hipY = lerp(0.92, 0.48, repT);
      const hipX = lerp(-0.04, -0.22, repT);
      const shoulderY = hipY + lerp(0.50, 0.44, repT);
      const shoulderX = hipX + lerp(0.05, 0.22, repT);
      const kneeX = lerp(0.04, 0.25, repT);
      const kneeY = lerp(0.48, 0.43, repT);
      const kneeZ = lerp(0.18, 0.28, repT);
      const ankleZ = 0.21;

      const pelvis = vec3(hipX, hipY, 0);
      const waist = mid3(pelvis, vec3(shoulderX, shoulderY, 0), 0.38);
      const chest = mid3(pelvis, vec3(shoulderX, shoulderY, 0), 0.78);
      const neck = vec3(shoulderX, shoulderY, 0);
      const head = vec3(shoulderX + 0.05, shoulderY + 0.20, 0);
      const dbCenter = vec3(chest.x + 0.21, chest.y + 0.02, 0);

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(hipX, hipY, -0.13),
        hipR: vec3(hipX, hipY, 0.13),
        kneeL: vec3(kneeX, kneeY, -kneeZ),
        kneeR: vec3(kneeX, kneeY, kneeZ),
        ankleL: vec3(0.02, 0.08, -ankleZ),
        ankleR: vec3(0.02, 0.08, ankleZ),
        toeL: vec3(0.20, 0.04, -ankleZ - 0.05),
        toeR: vec3(0.20, 0.04, ankleZ + 0.05),
        shoulderL: vec3(shoulderX, shoulderY - 0.03, -0.23),
        shoulderR: vec3(shoulderX, shoulderY - 0.03, 0.23),
        elbowL: vec3(chest.x + 0.14, chest.y - 0.17, -0.14),
        elbowR: vec3(chest.x + 0.14, chest.y - 0.17, 0.14),
        wristL: vec3(dbCenter.x, dbCenter.y + 0.04, -0.05),
        wristR: vec3(dbCenter.x, dbCenter.y + 0.04, 0.05),
        props: {
          flatFloorPlatform: true,
          gobletDumbbell: {
            top: vec3(dbCenter.x, dbCenter.y + 0.14, 0),
            bottom: vec3(dbCenter.x, dbCenter.y - 0.14, 0)
          }
        },
        hudTargetRegion: 'legs_front',
        activeMuscles: {
          quads: 1.0,
          glutes: 1.0,
          core: 0.72,
          upperBack: 0.65,
          biceps: 0.45
        }
      };
    },

    'floor-press': (repT) => {
      // Athlete lies completely level and flat on a solid flat floor mat (mat top is Y = 0.03)
      const pressHeight = lerp(0.0, 1.0, 1.0 - repT);

      const spineY = 0.14;
      const pelvis = vec3(0.12, spineY, 0);
      const waist = vec3(-0.07, spineY, 0);
      const chest = vec3(-0.27, spineY + 0.01, 0);
      const neck = vec3(-0.44, spineY, 0);
      const head = vec3(-0.60, spineY + 0.01, 0);

      const shoulderL = vec3(-0.33, spineY + 0.01, -0.23);
      const shoulderR = vec3(-0.33, spineY + 0.01, 0.23);

      // Hands press vertically above chest with forearms stacked; IK keeps bone lengths fixed
      const wristX = lerp(-0.24, -0.31, pressHeight);
      const wristY = lerp(0.37, 0.64, pressHeight);
      const wristZ = lerp(0.41, 0.30, pressHeight * pressHeight);
      const wristL = vec3(wristX, wristY, -wristZ);
      const wristR = vec3(wristX, wristY, wristZ);

      const elbowL = solveTwoBoneIK(shoulderL, wristL, 0.27, 0.26, vec3(0.45, -0.35, -0.82));
      const elbowR = solveTwoBoneIK(shoulderR, wristR, 0.27, 0.26, vec3(0.45, -0.35, 0.82));

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0.12, spineY, -0.13),
        hipR: vec3(0.12, spineY, 0.13),
        kneeL: vec3(0.40, 0.44, -0.16),
        kneeR: vec3(0.40, 0.44, 0.16),
        ankleL: vec3(0.62, 0.07, -0.16),
        ankleR: vec3(0.62, 0.07, 0.16),
        toeL: vec3(0.77, 0.04, -0.17),
        toeR: vec3(0.77, 0.04, 0.17),
        shoulderL,
        shoulderR,
        elbowL,
        elbowR,
        wristL,
        wristR,
        props: {
          flatExerciseMat: true,
          pairDumbbells: {
            leftCenter: vec3(wristX, wristY + 0.02, -wristZ),
            rightCenter: vec3(wristX, wristY + 0.02, wristZ),
            axis: vec3(0, 0, 1)
          }
        },
        hudTargetRegion: 'chest_front',
        activeMuscles: {
          pecs: 1.0,
          triceps: 1.0,
          frontDelts: 0.88,
          core: 0.55
        }
      };
    },

    'bent-over-rows': (repT) => {
      const rowPull = repT;
      const pelvis = vec3(-0.18, 0.78, 0);
      const waist = vec3(-0.03, 0.90, 0);
      const chest = vec3(0.14, 1.03, 0);
      const neck = vec3(0.25, 1.12, 0);
      const head = vec3(0.38, 1.22, 0);

      const shoulderL = vec3(0.20, 1.06, -0.23);
      const shoulderR = vec3(0.20, 1.06, 0.23);

      // Pull dumbbells in a natural arc from below shoulders toward the hip crease
      const wristX = lerp(0.21, -0.02, rowPull);
      const wristY = lerp(0.55, 0.82, rowPull);
      const wristZ = 0.25;
      const wristL = vec3(wristX, wristY, -wristZ);
      const wristR = vec3(wristX, wristY, wristZ);

      const elbowL = solveTwoBoneIK(shoulderL, wristL, 0.27, 0.26, vec3(-0.75, 0.55, -0.35));
      const elbowR = solveTwoBoneIK(shoulderR, wristR, 0.27, 0.26, vec3(-0.75, 0.55, 0.35));

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(-0.18, 0.78, -0.13),
        hipR: vec3(-0.18, 0.78, 0.13),
        kneeL: vec3(0.02, 0.44, -0.15),
        kneeR: vec3(0.02, 0.44, 0.15),
        ankleL: vec3(-0.04, 0.08, -0.15),
        ankleR: vec3(-0.04, 0.08, 0.15),
        toeL: vec3(0.13, 0.04, -0.16),
        toeR: vec3(0.13, 0.04, 0.16),
        shoulderL,
        shoulderR,
        elbowL,
        elbowR,
        wristL,
        wristR,
        props: {
          flatFloorPlatform: true,
          pairDumbbells: {
            leftCenter: vec3(wristX, wristY - 0.02, -wristZ),
            rightCenter: vec3(wristX, wristY - 0.02, wristZ),
            axis: vec3(1, 0, 0)
          }
        },
        hudTargetRegion: 'back_posterior',
        activeMuscles: {
          lats: 1.0,
          upperBack: 1.0,
          rearDelts: 0.88,
          biceps: 0.75,
          lowerBack: 0.60
        }
      };
    },

    'core-decompression': (repT, rawCycle) => {
      // Athlete lies completely flat on a wide, solid rectangular exercise mat on the floor!
      const isRightSide = rawCycle < 0.5;
      const localCycle = (rawCycle * 2) % 1;
      const ext = evaluateRepCycle(localCycle).repT;

      const spineY = 0.14;
      const pelvis = vec3(0.10, spineY, 0);
      const waist = vec3(-0.09, spineY, 0);
      const chest = vec3(-0.28, spineY, 0);
      const neck = vec3(-0.44, spineY, 0);
      const head = vec3(-0.60, spineY + 0.01, 0);

      const extL = isRightSide ? ext : 0;
      const extR = isRightSide ? 0 : ext;

      const kneeLX = lerp(0.10, 0.48, extL);
      const kneeLY = lerp(0.48, 0.20, extL);
      const ankleLX = lerp(0.44, 0.82, extL);
      const ankleLY = lerp(0.48, 0.15, extL);

      const kneeRX = lerp(0.10, 0.48, extR);
      const kneeRY = lerp(0.48, 0.20, extR);
      const ankleRX = lerp(0.44, 0.82, extR);
      const ankleRY = lerp(0.48, 0.15, extR);

      const armReachR = extL;
      const armReachL = extR;

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0.10, spineY, -0.13),
        hipR: vec3(0.10, spineY, 0.13),
        kneeL: vec3(kneeLX, kneeLY, -0.15),
        kneeR: vec3(kneeRX, kneeRY, 0.15),
        ankleL: vec3(ankleLX, ankleLY, -0.15),
        ankleR: vec3(ankleRX, ankleRY, 0.15),
        toeL: vec3(ankleLX + 0.05, ankleLY + 0.09, -0.15),
        toeR: vec3(ankleRX + 0.05, ankleRY + 0.09, 0.15),
        shoulderL: vec3(-0.34, spineY + 0.01, -0.22),
        shoulderR: vec3(-0.34, spineY + 0.01, 0.22),
        elbowL: vec3(lerp(-0.34, -0.58, armReachL), lerp(0.44, 0.24, armReachL), -0.21),
        elbowR: vec3(lerp(-0.34, -0.58, armReachR), lerp(0.44, 0.24, armReachR), 0.21),
        wristL: vec3(lerp(-0.34, -0.82, armReachL), lerp(0.68, 0.18, armReachL), -0.21),
        wristR: vec3(lerp(-0.34, -0.82, armReachR), lerp(0.68, 0.18, armReachR), 0.21),
        props: {
          flatExerciseMat: true
        },
        hudTargetRegion: 'core_front',
        activeMuscles: {
          core: 1.0,
          lowerBack: 0.9,
          quads: 0.45
        }
      };
    },

    'rdls': (repT) => {
      const hipX = lerp(-0.02, -0.28, repT);
      const hipY = lerp(0.92, 0.82, repT);
      const shoulderX = lerp(0.02, 0.35, repT);
      const shoulderY = lerp(1.42, 0.91, repT);
      const headX = lerp(0.05, 0.52, repT);
      const headY = lerp(1.63, 0.97, repT);

      const pelvis = vec3(hipX, hipY, 0);
      const neck = vec3(shoulderX, shoulderY, 0);
      const waist = mid3(pelvis, neck, 0.38);
      const chest = mid3(pelvis, neck, 0.76);
      const head = vec3(headX, headY, 0);

      const dbX = lerp(0.11, 0.12, repT);
      const dbY = lerp(0.78, 0.35, repT);

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(hipX, hipY, -0.13),
        hipR: vec3(hipX, hipY, 0.13),
        kneeL: vec3(lerp(0.02, -0.04, repT), 0.48, -0.14),
        kneeR: vec3(lerp(0.02, -0.04, repT), 0.48, 0.14),
        ankleL: vec3(0.0, 0.08, -0.14),
        ankleR: vec3(0.0, 0.08, 0.14),
        toeL: vec3(0.17, 0.04, -0.15),
        toeR: vec3(0.17, 0.04, 0.15),
        shoulderL: vec3(shoulderX, shoulderY - 0.03, -0.23),
        shoulderR: vec3(shoulderX, shoulderY - 0.03, 0.23),
        elbowL: vec3(lerp(0.06, 0.22, repT), lerp(1.08, 0.64, repT), -0.21),
        elbowR: vec3(lerp(0.06, 0.22, repT), lerp(1.08, 0.64, repT), 0.21),
        wristL: vec3(dbX, dbY, -0.19),
        wristR: vec3(dbX, dbY, 0.19),
        props: {
          flatFloorPlatform: true,
          pairDumbbells: {
            leftCenter: vec3(dbX, dbY - 0.02, -0.19),
            rightCenter: vec3(dbX, dbY - 0.02, 0.19),
            axis: vec3(0, 0, 1)
          }
        },
        hudTargetRegion: 'legs_posterior',
        activeMuscles: {
          hamstrings: 1.0,
          glutes: 1.0,
          lowerBack: 0.85,
          lats: 0.58,
          forearms: 0.65
        }
      };
    },

    'overhead-press': (repT) => {
      const press = repT;
      const pelvis = vec3(0, 0.92, 0);
      const waist = vec3(0, 1.10, 0);
      const chest = vec3(0.01, 1.28, 0);
      const neck = vec3(0.01, 1.44, 0);
      const head = vec3(0.03, 1.64, 0);

      const shoulderL = vec3(0.01, 1.41, -0.23);
      const shoulderR = vec3(0.01, 1.41, 0.23);

      // Natural Dumbbell Overhead Press biomechanics:
      // Dumbbells start racked just outside the shoulders with vertical forearms,
      // then drive smoothly overhead as the elbows swing wide in the 30° scapular plane.
      const wristX = lerp(0.08, 0.02, press);
      const wristY = lerp(1.48, 1.91, press);
      const wristZ = lerp(0.41, 0.29, press * press) + Math.sin(press * Math.PI) * 0.025;
      const wristL = vec3(wristX, wristY, -wristZ);
      const wristR = vec3(wristX, wristY, wristZ);

      const elbowL = solveTwoBoneIK(shoulderL, wristL, 0.27, 0.26, vec3(0.32, -0.55, -0.90));
      const elbowR = solveTwoBoneIK(shoulderR, wristR, 0.27, 0.26, vec3(0.32, -0.55, 0.90));

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0, 0.92, -0.13),
        hipR: vec3(0, 0.92, 0.13),
        kneeL: vec3(0.02, 0.49, -0.15),
        kneeR: vec3(0.02, 0.49, 0.15),
        ankleL: vec3(0, 0.08, -0.16),
        ankleR: vec3(0, 0.08, 0.16),
        toeL: vec3(0.17, 0.04, -0.17),
        toeR: vec3(0.17, 0.04, 0.17),
        shoulderL,
        shoulderR,
        elbowL,
        elbowR,
        wristL,
        wristR,
        props: {
          flatFloorPlatform: true,
          pairDumbbells: {
            leftCenter: vec3(wristX, wristY + 0.02, -wristZ),
            rightCenter: vec3(wristX, wristY + 0.02, wristZ),
            axis: vec3(0, 0, 1)
          }
        },
        hudTargetRegion: 'shoulders_front',
        activeMuscles: {
          frontDelts: 1.0,
          sideDelts: 1.0,
          triceps: 0.95,
          pecs: 0.62,
          core: 0.72
        }
      };
    },

    'reverse-lunges': (repT) => {
      const lungeDepth = repT;
      const hipX = lerp(0.0, -0.18, lungeDepth);
      const hipY = lerp(0.92, 0.56, lungeDepth);
      const shoulderX = hipX + lerp(0.02, 0.14, lungeDepth);
      const shoulderY = hipY + 0.49;

      const pelvis = vec3(hipX, hipY, 0);
      const neck = vec3(shoulderX, shoulderY, 0);
      const waist = mid3(pelvis, neck, 0.38);
      const chest = mid3(pelvis, neck, 0.76);
      const head = vec3(shoulderX + 0.04, shoulderY + 0.20, 0);

      const backStepX = lerp(0.0, -0.58, lungeDepth);
      const backKneeX = lerp(0.02, -0.22, lungeDepth);
      const backKneeY = lerp(0.49, 0.15, lungeDepth);

      const wristX = shoulderX - 0.02;
      const wristY = hipY - 0.06;

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(hipX, hipY, -0.13),
        hipR: vec3(hipX, hipY, 0.13),
        kneeL: vec3(lerp(0.03, 0.18, lungeDepth), lerp(0.49, 0.50, lungeDepth), -0.14),
        ankleL: vec3(0.14, 0.08, -0.14),
        toeL: vec3(0.30, 0.04, -0.14),
        kneeR: vec3(backKneeX, backKneeY, 0.14),
        ankleR: vec3(backStepX, lerp(0.08, 0.12, lungeDepth), 0.14),
        toeR: vec3(backStepX + 0.14, 0.04, 0.14),
        shoulderL: vec3(shoulderX, shoulderY - 0.03, -0.23),
        shoulderR: vec3(shoulderX, shoulderY - 0.03, 0.23),
        elbowL: vec3(shoulderX - 0.01, shoulderY - 0.28, -0.23),
        elbowR: vec3(shoulderX - 0.01, shoulderY - 0.28, 0.23),
        wristL: vec3(wristX, wristY, -0.23),
        wristR: vec3(wristX, wristY, 0.23),
        props: {
          flatFloorPlatform: true,
          pairDumbbells: {
            leftCenter: vec3(wristX, wristY - 0.02, -0.23),
            rightCenter: vec3(wristX, wristY - 0.02, 0.23),
            axis: vec3(1, 0, 0)
          }
        },
        hudTargetRegion: 'legs_front',
        activeMuscles: {
          quads: 1.0,
          glutes: 1.0,
          hamstrings: 0.72,
          calves: 0.55
        }
      };
    },

    'core-spinal-hang': (repT) => {
      const tractionDrop = lerp(0.0, 0.07, repT);
      const shoulderY = 1.48 - tractionDrop * 0.45;
      const hipY = 0.94 - tractionDrop;

      const pelvis = vec3(0, hipY, 0);
      const waist = vec3(0, lerp(hipY, shoulderY, 0.36), 0);
      const chest = vec3(0, lerp(hipY, shoulderY, 0.74), 0);
      const neck = vec3(0, shoulderY, 0);
      const head = vec3(0.03, shoulderY + 0.18, 0);

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0, hipY, -0.12),
        hipR: vec3(0, hipY, 0.12),
        kneeL: vec3(0.03, hipY - 0.42, -0.13),
        kneeR: vec3(0.03, hipY - 0.42, 0.13),
        ankleL: vec3(-0.02, hipY - 0.80, -0.13),
        ankleR: vec3(-0.02, hipY - 0.80, 0.13),
        toeL: vec3(0.10, hipY - 0.85, -0.13),
        toeR: vec3(0.10, hipY - 0.85, 0.13),
        shoulderL: vec3(0, shoulderY, -0.21),
        shoulderR: vec3(0, shoulderY, 0.21),
        elbowL: vec3(0.02, 1.73 - tractionDrop * 0.2, -0.23),
        elbowR: vec3(0.02, 1.73 - tractionDrop * 0.2, 0.23),
        wristL: vec3(0, 1.96, -0.24),
        wristR: vec3(0, 1.96, 0.24),
        props: {
          flatFloorPlatform: true,
          pullUpBar: true
        },
        hudTargetRegion: 'back_posterior',
        activeMuscles: {
          lats: 1.0,
          lowerBack: 1.0,
          forearms: 0.88,
          core: 0.65
        }
      };
    },

    'childs-pose-traction': (repT) => {
      // No-Bar Floor Alternative: Kneeling Child's Pose & Overhead Lat Spinal Traction on the flat exercise mat
      const stretch = repT;
      const pelvis = vec3(lerp(-0.06, -0.32, stretch), lerp(0.42, 0.22, stretch), 0);
      const neck = vec3(lerp(0.34, 0.18, stretch), lerp(0.44, 0.25, stretch), 0);
      const waist = mid3(pelvis, neck, 0.38);
      const chest = mid3(pelvis, neck, 0.75);
      const head = vec3(lerp(0.48, 0.33, stretch), lerp(0.44, 0.21, stretch), 0);

      const shoulderL = vec3(neck.x - 0.02, neck.y - 0.01, -0.22);
      const shoulderR = vec3(neck.x - 0.02, neck.y - 0.01, 0.22);
      const wristX = lerp(0.46, 0.66, stretch);
      const wristL = vec3(wristX, 0.06, -0.21);
      const wristR = vec3(wristX, 0.06, 0.21);

      const elbowL = solveTwoBoneIK(shoulderL, wristL, 0.27, 0.26, vec3(0.10, -0.45, -0.88));
      const elbowR = solveTwoBoneIK(shoulderR, wristR, 0.27, 0.26, vec3(0.10, -0.45, 0.88));

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(pelvis.x, pelvis.y, -0.14),
        hipR: vec3(pelvis.x, pelvis.y, 0.14),
        kneeL: vec3(0.08, 0.08, -0.19),
        kneeR: vec3(0.08, 0.08, 0.19),
        ankleL: vec3(-0.34, 0.07, -0.16),
        ankleR: vec3(-0.34, 0.07, 0.16),
        toeL: vec3(-0.48, 0.05, -0.15),
        toeR: vec3(-0.48, 0.05, 0.15),
        shoulderL,
        shoulderR,
        elbowL,
        elbowR,
        wristL,
        wristR,
        props: {
          flatExerciseMat: true
        },
        hudTargetRegion: 'back_posterior',
        activeMuscles: {
          lowerBack: 1.0,
          lats: 1.0,
          core: 0.78,
          glutes: 0.60
        }
      };
    },

    /* ========================================================================
       Interactive GUI Muscle Filter Mannequin Pose (Athletic Anatomical Stance)
       ======================================================================== */
    'anatomical-mannequin': (repT, rawCycle) => {
      const breath = Math.sin(rawCycle * Math.PI * 2) * 0.008;
      const pelvis = vec3(0, 0.92, 0);
      const waist = vec3(0, 1.11 + breath * 0.5, 0);
      const chest = vec3(0.01, 1.30 + breath, 0);
      const neck = vec3(0.01, 1.46 + breath, 0);
      const head = vec3(0.03, 1.66 + breath, 0);

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0, 0.92, -0.135),
        hipR: vec3(0, 0.92, 0.135),
        kneeL: vec3(0.02, 0.49, -0.16),
        kneeR: vec3(0.02, 0.49, 0.16),
        ankleL: vec3(0, 0.08, -0.17),
        ankleR: vec3(0, 0.08, 0.17),
        toeL: vec3(0.17, 0.04, -0.19),
        toeR: vec3(0.17, 0.04, 0.19),
        shoulderL: vec3(0.0, 1.42 + breath, -0.24),
        shoulderR: vec3(0.0, 1.42 + breath, 0.24),
        elbowL: vec3(-0.02, 1.14 + breath * 0.5, -0.34),
        elbowR: vec3(-0.02, 1.14 + breath * 0.5, 0.34),
        wristL: vec3(0.03, 0.86, -0.41),
        wristR: vec3(0.03, 0.86, 0.41),
        props: {
          flatFloorPlatform: true
        },
        hudTargetRegion: 'chest_front',
        activeMuscles: {}
      };
    },

    /* ========================================================================
       Additional Dumbbell Library Exercises
       ======================================================================== */
    'db-lateral-raise': (repT) => {
      const raise = repT;
      const pelvis = vec3(0, 0.92, 0);
      const waist = vec3(0, 1.10, 0);
      const chest = vec3(0.02, 1.29, 0);
      const neck = vec3(0.02, 1.45, 0);
      const head = vec3(0.04, 1.65, 0);

      // True circular shoulder-abduction arc in the 20° scapular plane (fixed bone lengths)
      const abdAngle = lerp(0.18, 1.48, raise);
      const elbowX = 0.02 + Math.sin(abdAngle) * 0.04;
      const elbowY = 1.41 - Math.cos(abdAngle) * 0.265;
      const elbowZ = 0.23 + Math.sin(abdAngle) * 0.265;

      const forearmAngle = abdAngle - 0.12;
      const wristX = elbowX + 0.05;
      const wristY = elbowY - Math.cos(forearmAngle) * 0.255;
      const wristZ = elbowZ + Math.sin(forearmAngle) * 0.255;

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0, 0.92, -0.13),
        hipR: vec3(0, 0.92, 0.13),
        kneeL: vec3(0.02, 0.49, -0.15),
        kneeR: vec3(0.02, 0.49, 0.15),
        ankleL: vec3(0, 0.08, -0.15),
        ankleR: vec3(0, 0.08, 0.15),
        toeL: vec3(0.17, 0.04, -0.16),
        toeR: vec3(0.17, 0.04, 0.16),
        shoulderL: vec3(0.02, 1.41, -0.23),
        shoulderR: vec3(0.02, 1.41, 0.23),
        elbowL: vec3(elbowX, elbowY, -elbowZ),
        elbowR: vec3(elbowX, elbowY, elbowZ),
        wristL: vec3(wristX, wristY, -wristZ),
        wristR: vec3(wristX, wristY, wristZ),
        props: {
          flatFloorPlatform: true,
          pairDumbbells: {
            leftCenter: vec3(wristX, wristY, -wristZ),
            rightCenter: vec3(wristX, wristY, wristZ),
            axis: vec3(1, 0, 0)
          }
        },
        hudTargetRegion: 'shoulders_front',
        activeMuscles: {
          sideDelts: 1.0,
          frontDelts: 0.78,
          upperBack: 0.65,
          forearms: 0.55
        }
      };
    },

    'db-bicep-curl': (repT) => {
      const curl = repT;
      const pelvis = vec3(0, 0.92, 0);
      const waist = vec3(0, 1.10, 0);
      const chest = vec3(0.01, 1.29, 0);
      const neck = vec3(0.01, 1.45, 0);
      const head = vec3(0.03, 1.65, 0);

      // True circular forearm hinge around pinned elbows (constant forearm length 0.26)
      const elbowX = 0.03;
      const elbowY = 1.14;
      const elbowZ = 0.26;
      const curlAngle = lerp(-1.35, 1.05, curl);
      const wristX = elbowX + Math.cos(curlAngle) * 0.26;
      const wristY = elbowY + Math.sin(curlAngle) * 0.26;

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0, 0.92, -0.13),
        hipR: vec3(0, 0.92, 0.13),
        kneeL: vec3(0.02, 0.49, -0.15),
        kneeR: vec3(0.02, 0.49, 0.15),
        ankleL: vec3(0, 0.08, -0.15),
        ankleR: vec3(0, 0.08, 0.15),
        toeL: vec3(0.17, 0.04, -0.16),
        toeR: vec3(0.17, 0.04, 0.16),
        shoulderL: vec3(0.01, 1.41, -0.23),
        shoulderR: vec3(0.01, 1.41, 0.23),
        elbowL: vec3(elbowX, elbowY, -elbowZ),
        elbowR: vec3(elbowX, elbowY, elbowZ),
        wristL: vec3(wristX, wristY, -0.25),
        wristR: vec3(wristX, wristY, 0.25),
        props: {
          flatFloorPlatform: true,
          pairDumbbells: {
            leftCenter: vec3(wristX, wristY, -0.25),
            rightCenter: vec3(wristX, wristY, 0.25),
            axis: vec3(0, 0, 1)
          }
        },
        hudTargetRegion: 'chest_front',
        activeMuscles: {
          biceps: 1.0,
          forearms: 0.88,
          frontDelts: 0.55,
          core: 0.45
        }
      };
    },

    /* ========================================================================
       Barbell Library Exercises
       ======================================================================== */
    'bb-back-squat': (repT) => {
      const hipY = lerp(0.92, 0.47, repT);
      const hipX = lerp(-0.04, -0.24, repT);
      const shoulderY = hipY + lerp(0.50, 0.43, repT);
      const shoulderX = hipX + lerp(0.05, 0.24, repT);
      const kneeX = lerp(0.04, 0.24, repT);
      const kneeY = lerp(0.48, 0.43, repT);
      const kneeZ = lerp(0.18, 0.26, repT);

      const pelvis = vec3(hipX, hipY, 0);
      const waist = mid3(pelvis, vec3(shoulderX, shoulderY, 0), 0.38);
      const chest = mid3(pelvis, vec3(shoulderX, shoulderY, 0), 0.78);
      const neck = vec3(shoulderX, shoulderY, 0);
      const head = vec3(shoulderX + 0.05, shoulderY + 0.20, 0);
      const barCenter = vec3(shoulderX - 0.07, shoulderY - 0.02, 0);

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(hipX, hipY, -0.13),
        hipR: vec3(hipX, hipY, 0.13),
        kneeL: vec3(kneeX, kneeY, -kneeZ),
        kneeR: vec3(kneeX, kneeY, kneeZ),
        ankleL: vec3(0.02, 0.08, -0.20),
        ankleR: vec3(0.02, 0.08, 0.20),
        toeL: vec3(0.20, 0.04, -0.24),
        toeR: vec3(0.20, 0.04, 0.24),
        shoulderL: vec3(shoulderX, shoulderY - 0.03, -0.23),
        shoulderR: vec3(shoulderX, shoulderY - 0.03, 0.23),
        elbowL: vec3(shoulderX - 0.12, shoulderY - 0.22, -0.32),
        elbowR: vec3(shoulderX - 0.12, shoulderY - 0.22, 0.32),
        wristL: vec3(barCenter.x, barCenter.y, -0.38),
        wristR: vec3(barCenter.x, barCenter.y, 0.38),
        props: {
          flatFloorPlatform: true,
          barbell: { center: barCenter, halfWidth: 0.75 }
        },
        hudTargetRegion: 'legs_front',
        activeMuscles: {
          quads: 1.0,
          glutes: 1.0,
          hamstrings: 0.75,
          lowerBack: 0.80,
          core: 0.78
        }
      };
    },

    'bb-bench-press': (repT) => {
      const pressHeight = lerp(0.0, 1.0, 1.0 - repT);
      const benchY = 0.42;
      const pelvis = vec3(0.16, benchY, 0);
      const waist = vec3(-0.04, benchY, 0);
      const chest = vec3(-0.25, benchY + 0.02, 0);
      const neck = vec3(-0.42, benchY, 0);
      const head = vec3(-0.58, benchY + 0.01, 0);

      const shoulderL = vec3(-0.30, benchY + 0.01, -0.23);
      const shoulderR = vec3(-0.30, benchY + 0.01, 0.23);

      // Fixed grip width on barbell; 2-bone IK keeps upper-arm and forearm lengths exact
      const wristX = lerp(-0.21, -0.29, pressHeight);
      const wristY = lerp(0.58, 0.90, pressHeight);
      const wristZ = 0.37;
      const wristL = vec3(wristX, wristY, -wristZ);
      const wristR = vec3(wristX, wristY, wristZ);

      const elbowL = solveTwoBoneIK(shoulderL, wristL, 0.27, 0.26, vec3(0.45, -0.45, -0.80));
      const elbowR = solveTwoBoneIK(shoulderR, wristR, 0.27, 0.26, vec3(0.45, -0.45, 0.80));

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0.16, benchY, -0.13),
        hipR: vec3(0.16, benchY, 0.13),
        kneeL: vec3(0.46, 0.40, -0.22),
        kneeR: vec3(0.46, 0.40, 0.22),
        ankleL: vec3(0.44, 0.08, -0.24),
        ankleR: vec3(0.44, 0.08, 0.24),
        toeL: vec3(0.58, 0.04, -0.25),
        toeR: vec3(0.58, 0.04, 0.25),
        shoulderL,
        shoulderR,
        elbowL,
        elbowR,
        wristL,
        wristR,
        props: {
          flatFloorPlatform: true,
          flatBench: true,
          barbell: { center: vec3(wristX, wristY + 0.02, 0), halfWidth: 0.76 }
        },
        hudTargetRegion: 'chest_front',
        activeMuscles: {
          pecs: 1.0,
          triceps: 0.95,
          frontDelts: 0.90,
          core: 0.55
        }
      };
    },

    'bb-deadlift': (repT) => {
      const hipX = lerp(-0.02, -0.26, repT);
      const hipY = lerp(0.92, 0.64, repT);
      const shoulderX = lerp(0.02, 0.30, repT);
      const shoulderY = lerp(1.42, 0.88, repT);
      const kneeX = lerp(0.02, 0.16, repT);
      const kneeY = lerp(0.48, 0.42, repT);

      const pelvis = vec3(hipX, hipY, 0);
      const neck = vec3(shoulderX, shoulderY, 0);
      const waist = mid3(pelvis, neck, 0.38);
      const chest = mid3(pelvis, neck, 0.76);
      const head = vec3(lerp(0.05, 0.46, repT), lerp(1.63, 0.98, repT), 0);

      const barX = 0.12;
      const barY = lerp(0.78, 0.22, repT);

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(hipX, hipY, -0.13),
        hipR: vec3(hipX, hipY, 0.13),
        kneeL: vec3(kneeX, kneeY, -0.14),
        kneeR: vec3(kneeX, kneeY, 0.14),
        ankleL: vec3(0.0, 0.08, -0.14),
        ankleR: vec3(0.0, 0.08, 0.14),
        toeL: vec3(0.17, 0.04, -0.15),
        toeR: vec3(0.17, 0.04, 0.15),
        shoulderL: vec3(shoulderX, shoulderY - 0.03, -0.23),
        shoulderR: vec3(shoulderX, shoulderY - 0.03, 0.23),
        elbowL: vec3(lerp(0.06, 0.21, repT), lerp(1.08, 0.54, repT), -0.22),
        elbowR: vec3(lerp(0.06, 0.21, repT), lerp(1.08, 0.54, repT), 0.22),
        wristL: vec3(barX, barY, -0.22),
        wristR: vec3(barX, barY, 0.22),
        props: {
          flatFloorPlatform: true,
          barbell: { center: vec3(barX, barY - 0.02, 0), halfWidth: 0.78 }
        },
        hudTargetRegion: 'legs_posterior',
        activeMuscles: {
          hamstrings: 1.0,
          glutes: 1.0,
          lowerBack: 1.0,
          lats: 0.78,
          quads: 0.75,
          forearms: 0.85
        }
      };
    },

    'bb-bent-row': (repT) => {
      const pull = repT;
      const pelvis = vec3(-0.20, 0.78, 0);
      const waist = vec3(-0.04, 0.88, 0);
      const chest = vec3(0.14, 0.99, 0);
      const neck = vec3(0.26, 1.07, 0);
      const head = vec3(0.40, 1.15, 0);

      const shoulderL = vec3(0.20, 1.02, -0.23);
      const shoulderR = vec3(0.20, 1.02, 0.23);

      const barX = lerp(0.20, -0.02, pull);
      const barY = lerp(0.52, 0.80, pull);
      const wristZ = 0.28;
      const wristL = vec3(barX, barY, -wristZ);
      const wristR = vec3(barX, barY, wristZ);

      const elbowL = solveTwoBoneIK(shoulderL, wristL, 0.27, 0.26, vec3(-0.70, 0.55, -0.45));
      const elbowR = solveTwoBoneIK(shoulderR, wristR, 0.27, 0.26, vec3(-0.70, 0.55, 0.45));

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(-0.20, 0.78, -0.13),
        hipR: vec3(-0.20, 0.78, 0.13),
        kneeL: vec3(0.02, 0.44, -0.15),
        kneeR: vec3(0.02, 0.44, 0.15),
        ankleL: vec3(-0.04, 0.08, -0.15),
        ankleR: vec3(-0.04, 0.08, 0.15),
        toeL: vec3(0.13, 0.04, -0.16),
        toeR: vec3(0.13, 0.04, 0.16),
        shoulderL,
        shoulderR,
        elbowL,
        elbowR,
        wristL,
        wristR,
        props: {
          flatFloorPlatform: true,
          barbell: { center: vec3(barX, barY - 0.02, 0), halfWidth: 0.74 }
        },
        hudTargetRegion: 'back_posterior',
        activeMuscles: {
          lats: 1.0,
          upperBack: 1.0,
          rearDelts: 0.88,
          biceps: 0.78,
          lowerBack: 0.82
        }
      };
    },

    'bb-overhead-press': (repT) => {
      const press = repT;
      const pelvis = vec3(0, 0.92, 0);
      const waist = vec3(0, 1.10, 0);
      const chest = vec3(0.01, 1.28, 0);
      const neck = vec3(0.01, 1.44, 0);
      const head = vec3(lerp(0.01, 0.04, press), 1.64, 0);

      const shoulderL = vec3(0.01, 1.41, -0.23);
      const shoulderR = vec3(0.01, 1.41, 0.23);

      // Fixed grip width on barbell shaft (wristZ = 0.36); 2-bone IK keeps bone lengths fixed
      const barX = lerp(0.10, 0.02, press) + Math.sin(press * Math.PI) * 0.03;
      const barY = lerp(1.46, 1.90, press);
      const wristZ = 0.36;
      const wristL = vec3(barX, barY, -wristZ);
      const wristR = vec3(barX, barY, wristZ);

      const elbowL = solveTwoBoneIK(shoulderL, wristL, 0.27, 0.26, vec3(0.42, -0.55, -0.75));
      const elbowR = solveTwoBoneIK(shoulderR, wristR, 0.27, 0.26, vec3(0.42, -0.55, 0.75));

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0, 0.92, -0.13),
        hipR: vec3(0, 0.92, 0.13),
        kneeL: vec3(0.02, 0.49, -0.15),
        kneeR: vec3(0.02, 0.49, 0.15),
        ankleL: vec3(0, 0.08, -0.16),
        ankleR: vec3(0, 0.08, 0.16),
        toeL: vec3(0.17, 0.04, -0.17),
        toeR: vec3(0.17, 0.04, 0.17),
        shoulderL,
        shoulderR,
        elbowL,
        elbowR,
        wristL,
        wristR,
        props: {
          flatFloorPlatform: true,
          barbell: { center: vec3(barX, barY + 0.02, 0), halfWidth: 0.74 }
        },
        hudTargetRegion: 'shoulders_front',
        activeMuscles: {
          frontDelts: 1.0,
          sideDelts: 0.92,
          triceps: 0.95,
          upperBack: 0.70,
          core: 0.80
        }
      };
    },

    /* ========================================================================
       Kettlebell Library Exercises
       ======================================================================== */
    'kb-swing': (repT) => {
      // repT=1 is hip hinge back; repT=0 is explosive hip lockout with KB at chest height
      const hinge = repT;
      const hipX = lerp(0.0, -0.26, hinge);
      const hipY = lerp(0.92, 0.76, hinge);
      const shoulderX = lerp(0.01, 0.28, hinge);
      const shoulderY = lerp(1.42, 0.98, hinge);

      const pelvis = vec3(hipX, hipY, 0);
      const neck = vec3(shoulderX, shoulderY, 0);
      const waist = mid3(pelvis, neck, 0.38);
      const chest = mid3(pelvis, neck, 0.76);
      const head = vec3(lerp(0.04, 0.44, hinge), lerp(1.63, 1.08, hinge), 0);

      const wristX = lerp(0.48, -0.14, hinge);
      const wristY = lerp(1.26, 0.46, hinge);

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(hipX, hipY, -0.15),
        hipR: vec3(hipX, hipY, 0.15),
        kneeL: vec3(lerp(0.02, 0.08, hinge), lerp(0.49, 0.45, hinge), -0.20),
        kneeR: vec3(lerp(0.02, 0.08, hinge), lerp(0.49, 0.45, hinge), 0.20),
        ankleL: vec3(0.0, 0.08, -0.22),
        ankleR: vec3(0.0, 0.08, 0.22),
        toeL: vec3(0.17, 0.04, -0.24),
        toeR: vec3(0.17, 0.04, 0.24),
        shoulderL: vec3(shoulderX, shoulderY - 0.03, -0.23),
        shoulderR: vec3(shoulderX, shoulderY - 0.03, 0.23),
        elbowL: vec3(lerp(0.26, 0.08, hinge), lerp(1.32, 0.72, hinge), -0.14),
        elbowR: vec3(lerp(0.26, 0.08, hinge), lerp(1.32, 0.72, hinge), 0.14),
        wristL: vec3(wristX, wristY, -0.05),
        wristR: vec3(wristX, wristY, 0.05),
        props: {
          flatFloorPlatform: true,
          kettlebell: { pos: vec3(wristX + lerp(0.10, -0.08, hinge), wristY - 0.11, 0) }
        },
        hudTargetRegion: 'legs_posterior',
        activeMuscles: {
          glutes: 1.0,
          hamstrings: 1.0,
          lowerBack: 0.90,
          core: 0.85,
          frontDelts: 0.65,
          forearms: 0.75
        }
      };
    },

    'kb-goblet-squat': (repT) => {
      const base = POSE_BUILDERS['goblet-squats'](repT);
      const kbPos = vec3(base.chest.x + 0.20, base.chest.y - 0.02, 0);
      base.props = {
        flatFloorPlatform: true,
        kettlebell: { pos: kbPos }
      };
      return base;
    },

    'kb-clean-press': (repT) => {
      const press = repT;
      const pelvis = vec3(0, 0.92, 0);
      const waist = vec3(0, 1.10, 0);
      const chest = vec3(0.01, 1.28, 0);
      const neck = vec3(0.01, 1.44, 0);
      const head = vec3(0.03, 1.64, 0);

      const shoulderL = vec3(0.01, 1.41, -0.23);
      const shoulderR = vec3(0.01, 1.41, 0.23);

      // Right arm presses kettlebell from front-rack to overhead lockout using 2-bone IK
      const rWristX = lerp(0.10, 0.03, press);
      const rWristY = lerp(1.44, 1.90, press);
      const rWristZ = lerp(0.32, 0.27, press * press) + Math.sin(press * Math.PI) * 0.035;
      const wristR = vec3(rWristX, rWristY, rWristZ);
      const elbowR = solveTwoBoneIK(shoulderR, wristR, 0.27, 0.26, vec3(0.38, -0.55, 0.80));

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0, 0.92, -0.13),
        hipR: vec3(0, 0.92, 0.13),
        kneeL: vec3(0.02, 0.49, -0.16),
        kneeR: vec3(0.02, 0.49, 0.16),
        ankleL: vec3(0, 0.08, -0.17),
        ankleR: vec3(0, 0.08, 0.17),
        toeL: vec3(0.17, 0.04, -0.18),
        toeR: vec3(0.17, 0.04, 0.18),
        shoulderL,
        shoulderR,
        elbowL: vec3(0.02, 1.16, -0.32),
        elbowR,
        wristL: vec3(0.08, 0.98, -0.38),
        wristR,
        props: {
          flatFloorPlatform: true,
          kettlebell: { pos: vec3(rWristX - 0.02, rWristY - 0.06, rWristZ + 0.04) }
        },
        hudTargetRegion: 'shoulders_front',
        activeMuscles: {
          frontDelts: 1.0,
          sideDelts: 1.0,
          triceps: 0.92,
          core: 0.88,
          glutes: 0.65
        }
      };
    },

    'kb-row': (repT) => {
      const base = POSE_BUILDERS['bent-over-rows'](repT);
      base.props = {
        flatFloorPlatform: true,
        kettlebell: { pos: vec3(base.wristR.x, base.wristR.y - 0.12, base.wristR.z) }
      };
      return base;
    },

    /* ========================================================================
       Bodyweight Library Exercises
       ======================================================================== */
    'bw-pushup': (repT) => {
      const depth = repT;
      const shoulderY = lerp(0.54, 0.24, depth);
      const hipY = lerp(0.35, 0.16, depth);

      const ankleL = vec3(-0.68, 0.12, -0.14);
      const ankleR = vec3(-0.68, 0.12, 0.14);
      const pelvis = vec3(-0.08, hipY, 0);
      const neck = vec3(0.46, shoulderY, 0);
      const waist = mid3(pelvis, neck, 0.38);
      const chest = mid3(pelvis, neck, 0.76);
      const head = vec3(0.64, shoulderY + 0.06, 0);

      const shoulderL = vec3(0.44, shoulderY - 0.02, -0.22);
      const shoulderR = vec3(0.44, shoulderY - 0.02, 0.22);
      const wristL = vec3(0.44, 0.05, -0.29);
      const wristR = vec3(0.44, 0.05, 0.29);

      const elbowL = solveTwoBoneIK(shoulderL, wristL, 0.27, 0.26, vec3(-0.65, 0.20, -0.75));
      const elbowR = solveTwoBoneIK(shoulderR, wristR, 0.27, 0.26, vec3(-0.65, 0.20, 0.75));

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(-0.08, hipY, -0.12),
        hipR: vec3(-0.08, hipY, 0.12),
        kneeL: mid3(vec3(-0.08, hipY, -0.13), ankleL, 0.52),
        kneeR: mid3(vec3(-0.08, hipY, 0.13), ankleR, 0.52),
        ankleL,
        ankleR,
        toeL: vec3(-0.72, 0.03, -0.14),
        toeR: vec3(-0.72, 0.03, 0.14),
        shoulderL,
        shoulderR,
        elbowL,
        elbowR,
        wristL,
        wristR,
        props: {
          flatExerciseMat: true
        },
        hudTargetRegion: 'chest_front',
        activeMuscles: {
          pecs: 1.0,
          triceps: 0.95,
          frontDelts: 0.88,
          core: 0.85
        }
      };
    },

    'bw-pullup': (repT) => {
      const pull = repT;
      const bodyLift = lerp(0.0, 0.42, pull);
      const shoulderY = 1.46 + bodyLift;
      const hipY = 0.94 + bodyLift;

      const pelvis = vec3(0, hipY, 0);
      const waist = vec3(0, lerp(hipY, shoulderY, 0.36), 0);
      const chest = vec3(0.02, lerp(hipY, shoulderY, 0.74), 0);
      const neck = vec3(0.02, shoulderY, 0);
      const head = vec3(0.05, shoulderY + 0.19, 0);

      const shoulderL = vec3(0.01, shoulderY, -0.22);
      const shoulderR = vec3(0.01, shoulderY, 0.22);
      const wristL = vec3(0, 1.96, -0.34);
      const wristR = vec3(0, 1.96, 0.34);

      const elbowL = solveTwoBoneIK(shoulderL, wristL, 0.27, 0.26, vec3(0.20, -0.55, -0.82));
      const elbowR = solveTwoBoneIK(shoulderR, wristR, 0.27, 0.26, vec3(0.20, -0.55, 0.82));

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0, hipY, -0.12),
        hipR: vec3(0, hipY, 0.12),
        kneeL: vec3(0.02, hipY - 0.40, -0.13),
        kneeR: vec3(0.02, hipY - 0.40, 0.13),
        ankleL: vec3(-0.08, hipY - 0.72, -0.13),
        ankleR: vec3(-0.08, hipY - 0.72, 0.13),
        toeL: vec3(0.02, hipY - 0.78, -0.13),
        toeR: vec3(0.02, hipY - 0.78, 0.13),
        shoulderL,
        shoulderR,
        elbowL,
        elbowR,
        wristL,
        wristR,
        props: {
          flatFloorPlatform: true,
          pullUpBar: true
        },
        hudTargetRegion: 'back_posterior',
        activeMuscles: {
          lats: 1.0,
          biceps: 0.95,
          upperBack: 0.92,
          rearDelts: 0.78,
          forearms: 0.85,
          core: 0.70
        }
      };
    },

    'bw-squat': (repT) => {
      const base = POSE_BUILDERS['goblet-squats'](repT);
      // Reach arms forward for counterbalance during bodyweight squat
      const reachX = lerp(0.12, 0.44, repT);
      const reachY = lerp(0.95, 0.96, repT);
      base.elbowL = vec3(lerp(0.04, 0.24, repT), lerp(1.12, 0.92, repT), -0.22);
      base.elbowR = vec3(lerp(0.04, 0.24, repT), lerp(1.12, 0.92, repT), 0.22);
      base.wristL = vec3(reachX, reachY, -0.18);
      base.wristR = vec3(reachX, reachY, 0.18);
      base.props = { flatFloorPlatform: true };
      return base;
    },

    /* ========================================================================
       Other Equipment Library Exercises (Dip Station, Cable, Med Ball, Carry)
       ======================================================================== */
    'other-dips': (repT) => {
      const dip = repT;
      const drop = lerp(0.0, 0.28, dip);
      const shoulderY = 1.42 - drop;
      const hipY = 0.90 - drop * 0.85;
      const leanX = lerp(0.02, 0.12, dip);

      const pelvis = vec3(-0.06, hipY, 0);
      const neck = vec3(leanX, shoulderY, 0);
      const waist = mid3(pelvis, neck, 0.38);
      const chest = mid3(pelvis, neck, 0.76);
      const head = vec3(leanX + 0.05, shoulderY + 0.19, 0);

      const shoulderL = vec3(leanX, shoulderY - 0.02, -0.22);
      const shoulderR = vec3(leanX, shoulderY - 0.02, 0.22);
      const wristL = vec3(0.02, 0.96, -0.27);
      const wristR = vec3(0.02, 0.96, 0.27);

      const elbowL = solveTwoBoneIK(shoulderL, wristL, 0.27, 0.26, vec3(-0.85, 0.25, -0.45));
      const elbowR = solveTwoBoneIK(shoulderR, wristR, 0.27, 0.26, vec3(-0.85, 0.25, 0.45));

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(-0.06, hipY, -0.12),
        hipR: vec3(-0.06, hipY, 0.12),
        kneeL: vec3(-0.04, hipY - 0.36, -0.13),
        kneeR: vec3(-0.04, hipY - 0.36, 0.13),
        ankleL: vec3(-0.22, hipY - 0.56, -0.13),
        ankleR: vec3(-0.22, hipY - 0.56, 0.13),
        toeL: vec3(-0.14, hipY - 0.64, -0.13),
        toeR: vec3(-0.14, hipY - 0.64, 0.13),
        shoulderL,
        shoulderR,
        elbowL,
        elbowR,
        wristL,
        wristR,
        props: {
          flatFloorPlatform: true,
          dipBars: true
        },
        hudTargetRegion: 'chest_front',
        activeMuscles: {
          pecs: 1.0,
          triceps: 1.0,
          frontDelts: 0.90,
          core: 0.68
        }
      };
    },

    'other-face-pull': (repT) => {
      const pull = repT;
      const pelvis = vec3(-0.04, 0.92, 0);
      const waist = vec3(-0.03, 1.10, 0);
      const chest = vec3(-0.02, 1.29, 0);
      const neck = vec3(-0.02, 1.45, 0);
      const head = vec3(0.01, 1.65, 0);

      const shoulderL = vec3(-0.02, 1.41, -0.23);
      const shoulderR = vec3(-0.02, 1.41, 0.23);

      const wristX = lerp(0.46, 0.06, pull);
      const wristY = lerp(1.46, 1.60, pull);
      const wristZ = lerp(0.14, 0.26, pull);
      const wristL = vec3(wristX, wristY, -wristZ);
      const wristR = vec3(wristX, wristY, wristZ);

      const elbowL = solveTwoBoneIK(shoulderL, wristL, 0.27, 0.26, vec3(-0.45, 0.20, -0.88));
      const elbowR = solveTwoBoneIK(shoulderR, wristR, 0.27, 0.26, vec3(-0.45, 0.20, 0.88));

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(-0.04, 0.92, -0.13),
        hipR: vec3(-0.04, 0.92, 0.13),
        kneeL: vec3(0.0, 0.49, -0.15),
        kneeR: vec3(0.0, 0.49, 0.15),
        ankleL: vec3(-0.02, 0.08, -0.16),
        ankleR: vec3(-0.02, 0.08, 0.16),
        toeL: vec3(0.15, 0.04, -0.17),
        toeR: vec3(0.15, 0.04, 0.17),
        shoulderL,
        shoulderR,
        elbowL,
        elbowR,
        wristL,
        wristR,
        props: {
          flatFloorPlatform: true,
          cableRig: { anchor: vec3(0.68, 1.56, 0), handL: wristL, handR: wristR }
        },
        hudTargetRegion: 'back_posterior',
        activeMuscles: {
          rearDelts: 1.0,
          upperBack: 1.0,
          sideDelts: 0.78,
          forearms: 0.65
        }
      };
    },

    'other-farmers-carry': (repT, rawCycle) => {
      const stride = Math.sin(rawCycle * Math.PI * 2);
      const pelvis = vec3(0, 0.92, 0);
      const waist = vec3(0, 1.11, 0);
      const chest = vec3(0.01, 1.30, 0);
      const neck = vec3(0.01, 1.46, 0);
      const head = vec3(0.03, 1.66, 0);

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0, 0.92, -0.13),
        hipR: vec3(0, 0.92, 0.13),
        kneeL: vec3(stride * 0.14, 0.49 + Math.max(0, stride) * 0.06, -0.15),
        kneeR: vec3(-stride * 0.14, 0.49 + Math.max(0, -stride) * 0.06, 0.15),
        ankleL: vec3(stride * 0.20, 0.08 + Math.max(0, stride) * 0.04, -0.15),
        ankleR: vec3(-stride * 0.20, 0.08 + Math.max(0, -stride) * 0.04, 0.15),
        toeL: vec3(stride * 0.20 + 0.16, 0.04, -0.16),
        toeR: vec3(-stride * 0.20 + 0.16, 0.04, 0.16),
        shoulderL: vec3(0.01, 1.42, -0.24),
        shoulderR: vec3(0.01, 1.42, 0.24),
        elbowL: vec3(0.0, 1.12, -0.26),
        elbowR: vec3(0.0, 1.12, 0.26),
        wristL: vec3(0.01, 0.84, -0.27),
        wristR: vec3(0.01, 0.84, 0.27),
        props: {
          flatFloorPlatform: true,
          pairDumbbells: {
            leftCenter: vec3(0.01, 0.80, -0.27),
            rightCenter: vec3(0.01, 0.80, 0.27),
            axis: vec3(1, 0, 0)
          }
        },
        hudTargetRegion: 'back_posterior',
        activeMuscles: {
          forearms: 1.0,
          upperBack: 1.0,
          core: 0.92,
          glutes: 0.78,
          quads: 0.75,
          calves: 0.72
        }
      };
    },

    'other-medball-slam': (repT) => {
      const slam = repT;
      const hipY = lerp(0.94, 0.68, slam);
      const shoulderX = lerp(-0.02, 0.22, slam);
      const shoulderY = lerp(1.46, 0.98, slam);

      const pelvis = vec3(lerp(0.0, -0.16, slam), hipY, 0);
      const neck = vec3(shoulderX, shoulderY, 0);
      const waist = mid3(pelvis, neck, 0.38);
      const chest = mid3(pelvis, neck, 0.76);
      const head = vec3(shoulderX + 0.06, shoulderY + 0.19, 0);

      const wristX = lerp(0.04, 0.32, slam);
      const wristY = lerp(1.92, 0.38, slam);

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(pelvis.x, hipY, -0.13),
        hipR: vec3(pelvis.x, hipY, 0.13),
        kneeL: vec3(lerp(0.02, 0.14, slam), lerp(0.49, 0.44, slam), -0.16),
        kneeR: vec3(lerp(0.02, 0.14, slam), lerp(0.49, 0.44, slam), 0.16),
        ankleL: vec3(0, 0.08, -0.16),
        ankleR: vec3(0, 0.08, 0.16),
        toeL: vec3(0.17, 0.04, -0.17),
        toeR: vec3(0.17, 0.04, 0.17),
        shoulderL: vec3(shoulderX, shoulderY - 0.02, -0.23),
        shoulderR: vec3(shoulderX, shoulderY - 0.02, 0.23),
        elbowL: vec3(lerp(0.04, 0.24, slam), lerp(1.68, 0.68, slam), -0.18),
        elbowR: vec3(lerp(0.04, 0.24, slam), lerp(1.68, 0.68, slam), 0.18),
        wristL: vec3(wristX, wristY, -0.11),
        wristR: vec3(wristX, wristY, 0.11),
        props: {
          flatFloorPlatform: true,
          medBall: { center: vec3(wristX, Math.max(0.16, wristY - 0.04), 0) }
        },
        hudTargetRegion: 'core_front',
        activeMuscles: {
          core: 1.0,
          lats: 0.95,
          pecs: 0.82,
          frontDelts: 0.85,
          triceps: 0.80
        }
      };
    },

    'db-bench-press': (repT) => {
      const base = POSE_BUILDERS['bb-bench-press'](repT);
      const pressHeight = lerp(0.0, 1.0, 1.0 - repT);
      const wristX = lerp(-0.21, -0.29, pressHeight);
      const wristY = lerp(0.58, 0.90, pressHeight);
      const wristZ = lerp(0.40, 0.29, pressHeight * pressHeight);
      base.wristL = vec3(wristX, wristY, -wristZ);
      base.wristR = vec3(wristX, wristY, wristZ);
      base.elbowL = solveTwoBoneIK(base.shoulderL, base.wristL, 0.27, 0.26, vec3(0.45, -0.45, -0.80));
      base.elbowR = solveTwoBoneIK(base.shoulderR, base.wristR, 0.27, 0.26, vec3(0.45, -0.45, 0.80));
      base.props = {
        flatFloorPlatform: true,
        flatBench: true,
        pairDumbbells: {
          leftCenter: vec3(wristX, wristY + 0.02, -wristZ),
          rightCenter: vec3(wristX, wristY + 0.02, wristZ),
          axis: vec3(0, 0, 1)
        }
      };
      return base;
    },

    'db-chest-fly': (repT) => {
      const base = POSE_BUILDERS['bb-bench-press'](repT);
      const open = repT;
      // Wide circular chest-fly hug arc around shoulders (constant L1=0.27, L2=0.26)
      const flyAngle = lerp(0.18, 1.32, open);
      const elbowAngle = flyAngle + 0.18;
      const elbowY = 0.43 + Math.cos(elbowAngle) * 0.27;
      const elbowZ = 0.23 + Math.sin(elbowAngle) * 0.27;
      const wristAngle = flyAngle - 0.18;
      const wristY = elbowY + Math.cos(wristAngle) * 0.26;
      const wristZ = elbowZ + Math.sin(wristAngle) * 0.26;

      base.elbowL = vec3(-0.26, elbowY, -elbowZ);
      base.elbowR = vec3(-0.26, elbowY, elbowZ);
      base.wristL = vec3(-0.26, wristY, -wristZ);
      base.wristR = vec3(-0.26, wristY, wristZ);
      base.props = {
        flatFloorPlatform: true,
        flatBench: true,
        pairDumbbells: {
          leftCenter: vec3(-0.26, wristY + 0.02, -wristZ),
          rightCenter: vec3(-0.26, wristY + 0.02, wristZ),
          axis: vec3(1, 0, 0)
        }
      };
      return base;
    },

    'tricep-overhead': (repT) => {
      const ext = 1.0 - repT;
      const pelvis = vec3(0, 0.92, 0);
      const waist = vec3(0, 1.10, 0);
      const chest = vec3(0.01, 1.29, 0);
      const neck = vec3(0.01, 1.45, 0);
      const head = vec3(0.04, 1.65, 0);

      // True circular forearm hinge around overhead elbows (constant forearm length 0.26)
      const elbowX = 0.03;
      const elbowY = 1.67;
      const extAngle = lerp(-2.15, 1.45, ext);
      const wristX = elbowX + Math.cos(extAngle) * 0.25;
      const wristY = elbowY + Math.sin(extAngle) * 0.25;

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0, 0.92, -0.13),
        hipR: vec3(0, 0.92, 0.13),
        kneeL: vec3(0.02, 0.49, -0.15),
        kneeR: vec3(0.02, 0.49, 0.15),
        ankleL: vec3(0, 0.08, -0.15),
        ankleR: vec3(0, 0.08, 0.15),
        toeL: vec3(0.17, 0.04, -0.16),
        toeR: vec3(0.17, 0.04, 0.16),
        shoulderL: vec3(0.01, 1.41, -0.22),
        shoulderR: vec3(0.01, 1.41, 0.22),
        elbowL: vec3(elbowX, elbowY, -0.17),
        elbowR: vec3(elbowX, elbowY, 0.17),
        wristL: vec3(wristX, wristY, -0.05),
        wristR: vec3(wristX, wristY, 0.05),
        props: {
          flatFloorPlatform: true,
          gobletDumbbell: {
            top: vec3(wristX, wristY + 0.11, 0),
            bottom: vec3(wristX, wristY - 0.11, 0)
          }
        },
        hudTargetRegion: 'shoulders_front',
        activeMuscles: { triceps: 1.0, core: 0.55, frontDelts: 0.45 }
      };
    },

    'shrug-upright': (repT) => {
      const pull = repT;
      const shY = lerp(1.40, 1.49, pull);
      const pelvis = vec3(0, 0.92, 0);
      const waist = vec3(0, 1.10, 0);
      const chest = vec3(0.01, 1.29, 0);
      const neck = vec3(0.01, 1.46, 0);
      const head = vec3(0.03, 1.66, 0);

      const shoulderL = vec3(0.01, shY, -0.23);
      const shoulderR = vec3(0.01, shY, 0.23);
      const wrY = lerp(0.89, 1.28, pull);
      const wristL = vec3(0.08, wrY, -0.22);
      const wristR = vec3(0.08, wrY, 0.22);

      const elbowL = solveTwoBoneIK(shoulderL, wristL, 0.27, 0.26, vec3(0.15, 0.40, -0.90));
      const elbowR = solveTwoBoneIK(shoulderR, wristR, 0.27, 0.26, vec3(0.15, 0.40, 0.90));

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0, 0.92, -0.13),
        hipR: vec3(0, 0.92, 0.13),
        kneeL: vec3(0.02, 0.49, -0.15),
        kneeR: vec3(0.02, 0.49, 0.15),
        ankleL: vec3(0, 0.08, -0.15),
        ankleR: vec3(0, 0.08, 0.15),
        toeL: vec3(0.17, 0.04, -0.16),
        toeR: vec3(0.17, 0.04, 0.16),
        shoulderL,
        shoulderR,
        elbowL,
        elbowR,
        wristL,
        wristR,
        props: {
          flatFloorPlatform: true,
          pairDumbbells: {
            leftCenter: vec3(0.08, wrY - 0.02, -0.22),
            rightCenter: vec3(0.08, wrY - 0.02, 0.22),
            axis: vec3(0, 0, 1)
          }
        },
        hudTargetRegion: 'back_posterior',
        activeMuscles: { upperBack: 1.0, sideDelts: 0.85, forearms: 0.72 }
      };
    },

    'hip-thrust': (repT) => {
      const thrust = 1.0 - repT;
      const hipY = lerp(0.16, 0.44, thrust);
      const pelvis = vec3(0.06, hipY, 0);
      const neck = vec3(-0.42, 0.40, 0);
      const waist = mid3(pelvis, neck, 0.38);
      const chest = mid3(pelvis, neck, 0.76);
      const head = vec3(-0.56, 0.48, 0);

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0.06, hipY, -0.13),
        hipR: vec3(0.06, hipY, 0.13),
        kneeL: vec3(0.44, 0.44, -0.16),
        kneeR: vec3(0.44, 0.44, 0.16),
        ankleL: vec3(0.46, 0.08, -0.16),
        ankleR: vec3(0.46, 0.08, 0.16),
        toeL: vec3(0.60, 0.04, -0.17),
        toeR: vec3(0.60, 0.04, 0.17),
        shoulderL: vec3(-0.34, 0.40, -0.22),
        shoulderR: vec3(-0.34, 0.40, 0.22),
        elbowL: vec3(-0.16, hipY + 0.06, -0.26),
        elbowR: vec3(-0.16, hipY + 0.06, 0.26),
        wristL: vec3(0.06, hipY + 0.10, -0.24),
        wristR: vec3(0.06, hipY + 0.10, 0.24),
        props: {
          flatFloorPlatform: true,
          flatBench: true,
          barbell: { center: vec3(0.06, hipY + 0.11, 0), halfWidth: 0.74 }
        },
        hudTargetRegion: 'legs_posterior',
        activeMuscles: { glutes: 1.0, hamstrings: 0.88, core: 0.65, quads: 0.55 }
      };
    },

    'calf-raise': (repT) => {
      const lift = repT * 0.09;
      const pelvis = vec3(0, 0.92 + lift, 0);
      const waist = vec3(0, 1.11 + lift, 0);
      const chest = vec3(0.01, 1.30 + lift, 0);
      const neck = vec3(0.01, 1.46 + lift, 0);
      const head = vec3(0.03, 1.66 + lift, 0);

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(0, 0.92 + lift, -0.13),
        hipR: vec3(0, 0.92 + lift, 0.13),
        kneeL: vec3(0.02, 0.49 + lift, -0.15),
        kneeR: vec3(0.02, 0.49 + lift, 0.15),
        ankleL: vec3(0.02, 0.08 + lift, -0.15),
        ankleR: vec3(0.02, 0.08 + lift, 0.15),
        toeL: vec3(0.17, 0.04, -0.16),
        toeR: vec3(0.17, 0.04, 0.16),
        shoulderL: vec3(0.01, 1.42 + lift, -0.23),
        shoulderR: vec3(0.01, 1.42 + lift, 0.23),
        elbowL: vec3(0.0, 1.12 + lift, -0.26),
        elbowR: vec3(0.0, 1.12 + lift, 0.26),
        wristL: vec3(0.01, 0.84 + lift, -0.27),
        wristR: vec3(0.01, 0.84 + lift, 0.27),
        props: {
          flatFloorPlatform: true,
          pairDumbbells: {
            leftCenter: vec3(0.01, 0.82 + lift, -0.27),
            rightCenter: vec3(0.01, 0.82 + lift, 0.27),
            axis: vec3(1, 0, 0)
          }
        },
        hudTargetRegion: 'legs_posterior',
        activeMuscles: { calves: 1.0, forearms: 0.65, glutes: 0.45 }
      };
    },

    'cable-pulldown': (repT) => {
      const pull = repT;
      const pelvis = vec3(-0.04, 0.92, 0);
      const waist = vec3(-0.03, 1.10, 0);
      const chest = vec3(-0.01, 1.29, 0);
      const neck = vec3(-0.01, 1.45, 0);
      const head = vec3(0.02, 1.65, 0);

      const shoulderL = vec3(-0.01, 1.41, -0.23);
      const shoulderR = vec3(-0.01, 1.41, 0.23);
      const wrY = lerp(1.88, 1.36, pull);
      const wrZ = 0.34;
      const wristL = vec3(0.10, wrY, -wrZ);
      const wristR = vec3(0.10, wrY, wrZ);

      const elbowL = solveTwoBoneIK(shoulderL, wristL, 0.27, 0.26, vec3(0.15, -0.60, -0.78));
      const elbowR = solveTwoBoneIK(shoulderR, wristR, 0.27, 0.26, vec3(0.15, -0.60, 0.78));

      return {
        pelvis, waist, chest, neck, head,
        hipL: vec3(-0.04, 0.92, -0.13),
        hipR: vec3(-0.04, 0.92, 0.13),
        kneeL: vec3(0.0, 0.49, -0.15),
        kneeR: vec3(0.0, 0.49, 0.15),
        ankleL: vec3(-0.02, 0.08, -0.16),
        ankleR: vec3(-0.02, 0.08, 0.16),
        toeL: vec3(0.15, 0.04, -0.17),
        toeR: vec3(0.15, 0.04, 0.17),
        shoulderL,
        shoulderR,
        elbowL,
        elbowR,
        wristL,
        wristR,
        props: {
          flatFloorPlatform: true,
          cableRig: { anchor: vec3(0.24, 1.96, 0), handL: wristL, handR: wristR }
        },
        hudTargetRegion: 'back_posterior',
        activeMuscles: { lats: 1.0, biceps: 0.85, upperBack: 0.88, rearDelts: 0.72 }
      };
    },

    'plank-rollout': (repT) => {
      const reach = repT;
      const base = POSE_BUILDERS['bw-pushup'](0.25);
      const wrX = lerp(0.42, 0.78, reach);
      const elX = lerp(0.38, 0.62, reach);
      base.elbowL = vec3(elX, 0.18, -0.20);
      base.elbowR = vec3(elX, 0.18, 0.20);
      base.wristL = vec3(wrX, 0.08, -0.16);
      base.wristR = vec3(wrX, 0.08, 0.16);
      base.hudTargetRegion = 'core_front';
      base.activeMuscles = { core: 1.0, lats: 0.85, frontDelts: 0.75, triceps: 0.65, glutes: 0.65 };
      return base;
    }
  };

  window.PulseLiftPoses = { poseBuilders: POSE_BUILDERS, evaluateRepCycle };
})();
