import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrack, getTrack } from '../src/track.js';
import { RaceSimulation } from '../src/race.js';
import { rocketPlan } from '../src/scenery/luna.js';

/**
 * The Moon: a little over half the Earth's gravity, so every jump lasts longer and nothing else changes; and the
 * rocket, which leaves in about two races in three, always at the same moment for the same seed.
 */
const base = { id: 'prova', name: 'Prova', length: 600, controlPoints: [[0, -80], [80, 0], [0, 80], [-80, 0]] };

test('a track only accepts a gravity between 0.3 and 1, and the Moon has 0.55', () => {
  assert.throws(() => createTrack({ ...base, gravity: 0.2 }), /gravity/);
  assert.throws(() => createTrack({ ...base, gravity: 1.2 }), /gravity/);
  assert.equal(createTrack(base).gravity, 1);
  assert.equal(getTrack('luna').gravity, 0.55);
});

/** Seconds from a jump at `speed` m/s straight up to the first touch of the road. */
function flight(gravity) {
  const race = new RaceSimulation({ track: createTrack({ ...base, gravity }), opponents: 0, seed: 3 });
  const racer = race.racers[0];
  Object.assign(racer, { y: 0.01, _airborne: true, _verticalVelocity: 8 });
  let time = 0;
  while (!race.events.some((e) => e.type === 'land') && time < 10) {
    race._elevation(racer, racer.progress, 1 / 120);
    time += 1 / 120;
  }
  return time;
}

test('on the Moon the same jump stays in the air longer, in proportion to the gravity', () => {
  const earth = flight(1), moon = flight(0.55);
  assert.ok(earth > 0.6 && earth < 0.8, `sulla Terra ${earth.toFixed(2)} s`);
  assert.ok(Math.abs(moon / earth - 1 / 0.55) < 0.05, `sulla Luna ${moon.toFixed(2)} s contro ${earth.toFixed(2)} s`);
});

test('the rocket leaves in about two races in three, on lap 1 or 2, lit 70-110 m before the first pilot, the same for the same seed', () => {
  // Race seeds are clock readings (Date.now() in the browser), so the sample is spread like them: neighbouring
  // seeds share their first draw too closely to say anything about the rate.
  let launches = 0, first = 0;
  for (let i = 0; i < 400; i += 1) {
    const seed = 1_764_000_000_000 + i * 37_311;
    const plan = rocketPlan(seed);
    assert.deepEqual(rocketPlan(seed), plan, 'stesso seed, stesso lancio');
    if (!plan) continue;
    launches += 1;
    if (plan.lap === 1) first += 1;
    assert.ok(plan.lap === 1 || plan.lap === 2, `parte al giro ${plan.lap}`);
    assert.ok(plan.lead >= 70 && plan.lead <= 110, `parte a ${plan.lead} m`);
  }
  assert.ok(launches > 220 && launches < 300, `${launches} lanci su 400`);
  assert.ok(first > 40 && first < launches - 100, `${first} al primo giro su ${launches}`);
});
