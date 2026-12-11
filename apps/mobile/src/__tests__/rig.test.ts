import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BODY, POSES, mixPose, solve, track, type Pose, type XY } from '../features/demo/rig.ts';

const gap = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pairs: [string, Pose, Pose][] = [
  ['standing to bowing', POSES.belowNavel, POSES.bow],
  ['standing to kneeling', POSES.sides, POSES.kneel],
  ['standing to hands first', POSES.sides, POSES.handsFirst],
  ['hands first to the floor', POSES.handsFirst, POSES.prostrateShoulders],
  ['kneeling to the floor', POSES.kneel, POSES.prostrateEars],
  ['the floor to sitting', POSES.prostrateShoulders, POSES.sit],
  ['the floor to sitting, kept close', POSES.prostrateClose, POSES.sit],
];

describe('the demonstration figure', () => {
  it('keeps its legs, back and neck the same length through every movement', () => {
    for (const [name, from, to] of pairs)
      for (let t = 0; t <= 1; t += 0.1) {
        const pose = mixPose(from, to, t);
        const s = solve(pose);
        assert.ok(Math.abs(gap(s.hip, s.knee) - BODY.thigh) < 0.5, `${name} thigh at ${t}`);
        assert.ok(Math.abs(gap(s.knee, pose.ankle) - BODY.shin) < 1.5, `${name} shin at ${t}`);
        assert.ok(Math.abs(gap(s.hip, s.shoulder) - BODY.torso) < 0.01, `${name} back at ${t}`);
      }
  });

  it('puts the forehead, hands, knees and toes on the floor when prostrating', () => {
    for (const pose of [POSES.prostrateEars, POSES.prostrateShoulders, POSES.prostrateClose]) {
      const s = solve(pose);
      assert.ok(Math.abs(s.head[1] - BODY.headR) < 3, `forehead ${s.head[1]}`);
      assert.ok(pose.hand[1] < 8 && pose.toe[1] < 4);
      assert.ok(s.knee[1] < 15, `knee ${s.knee[1]}`);
      assert.ok(s.elbow[1] > 14, `elbow off the floor ${s.elbow[1]}`);
    }
  });

  it('bows with a level back and straight legs, hands on the knees', () => {
    const s = solve(POSES.bow);
    assert.ok(Math.abs(s.shoulder[1] - s.hip[1]) < 3);
    assert.ok(gap(s.hip, POSES.bow.ankle) > BODY.thigh + BODY.shin - 2);
    assert.ok(gap(s.knee, POSES.bow.hand) < 10);
  });

  it('reaches the floor with the hands before the knees, the Maliki way down', () => {
    const s = solve(POSES.handsFirst);
    assert.ok(POSES.handsFirst.hand[1] < 8);
    assert.ok(s.knee[1] > 25, `knee ${s.knee[1]}`);
  });

  it('plays keys in order and holds at both ends', () => {
    const keys = [
      [0.2, 0],
      [0.6, 10],
    ] as const;
    assert.equal(track(keys, 0), 0);
    assert.ok(Math.abs(track(keys, 0.4) - 5) < 1e-6);
    assert.equal(track(keys, 1), 10);
  });
});
