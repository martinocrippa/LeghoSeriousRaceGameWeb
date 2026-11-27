import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { getTrack } from '../src/track.js';
import { RaceSimulation } from '../src/race.js';
import '../src/scenery/all.js';
import { createLocalScenery } from '../src/local-scenery.js';
import { FLOCK_MAX, FLOCK_SLOT, FLOCK_TIME, flockPlan } from '../src/scenery/arcobaleno.js';

/**
 * The Rainbow Planet's flocks of the wind: now and then 10 to 25 coloured birds cross the road low, at moments that
 * depend only on the race seed and clock. Graphics only: the race never sees them.
 */
test('a flock comes in about three stretches in five, the same for the same seed, and is over before the next', () => {
  let flocks = 0, stretches = 0;
  const seeds = new Set();
  for (let seed = 1; seed <= 60; seed += 1) {
    for (let slot = 0; slot < 10; slot += 1) {
      stretches += 1;
      const plan = flockPlan(seed, slot);
      assert.deepEqual(flockPlan(seed, slot), plan, 'stesso seed, stesso stormo');
      if (!plan) continue;
      flocks += 1;
      seeds.add(seed);
      assert.ok(plan.count >= 10 && plan.count <= FLOCK_MAX, `${plan.count} uccelli`);
      assert.ok(plan.at >= slot * FLOCK_SLOT && plan.at + FLOCK_TIME < (slot + 1) * FLOCK_SLOT, `parte a ${plan.at}`);
      assert.ok(plan.side === 1 || plan.side === -1);
    }
  }
  assert.ok(flocks > stretches * 0.45 && flocks < stretches * 0.75, `${flocks} stormi su ${stretches}`);
  assert.equal(seeds.size, 60, 'ogni gara ha i suoi stormi');
  assert.equal(flockPlan(5, -1), null);
});

test('in a race the flock crosses the road low, just ahead of the pilot, and is hidden the rest of the time', () => {
  const track = getTrack('arcobaleno');
  const scene = createLocalScenery(track);
  const flock = scene.getObjectByName('arcobaleno-stormo');
  assert.ok(flock, 'lo stormo esiste');
  flock.traverse((object) => { if (object.isMesh) assert.ok(object.userData.dynamic, 'si muove: fuori dal batch statico'); });
  const race = new RaceSimulation({ track, seed: 11 });
  let slot = 0;
  while (!flockPlan(race.seed, slot)) slot += 1;
  const plan = flockPlan(race.seed, slot);
  const pilot = race.racers[0];
  Object.assign(pilot, { progress: 500, speed: 22 });
  race.time = plan.at - 0.5;
  scene.userData.animate(race.time, 1 / 60, race.racers, track, race);
  assert.equal(flock.visible, false, 'prima di partire non si vede');
  race.time = plan.at + 0.1;
  scene.userData.animate(race.time, 1 / 60, race.racers, track, race);
  race.time = plan.at + FLOCK_TIME / 2;
  scene.userData.animate(race.time, 1 / 60, race.racers, track, race);
  assert.equal(flock.visible, true);
  const [bodies] = flock.children;
  assert.equal(bodies.count, plan.count);
  // Halfway through its crossing the flock is over the road, about where the pilot gets to, low over the cars.
  const ahead = track.frame(500 + 22 * FLOCK_TIME / 2);
  const matrix = new THREE.Matrix4(), at = new THREE.Vector3();
  let near = 0;
  for (let i = 0; i < bodies.count; i += 1) {
    bodies.getMatrixAt(i, matrix);
    at.setFromMatrixPosition(matrix);
    if (Math.hypot(at.x - ahead.x, at.z - ahead.z) < 25) near += 1;
    assert.ok(at.y > 1.2 && at.y < 12, `quota ${at.y.toFixed(1)}`);
  }
  assert.ok(near >= plan.count / 2, `${near} uccelli sopra la strada`);
  race.time = plan.at + FLOCK_TIME + 0.2;
  scene.userData.animate(race.time, 1 / 60, race.racers, track, race);
  assert.equal(flock.visible, false, 'passato, sparisce');
});
