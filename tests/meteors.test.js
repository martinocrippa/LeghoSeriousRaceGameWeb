import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrack, getTrack } from '../src/track.js';
import { RaceSimulation } from '../src/race.js';
import { METEOR_HEIGHT, dodgeChance, meteorPhase } from '../src/meteors.js';

/**
 * The asteroids of the Moon (meteors.js): called down from the race seed every 8–14 s ahead of somebody, warned for
 * two seconds, and only then a blast that knocks aside and spins the cars inside it — unless a shield takes it.
 */
const base = { id: 'prova', name: 'Prova', length: 600, controlPoints: [[0, -80], [80, 0], [0, 80], [-80, 0]] };

/** Runs a Moon race for `seconds` and returns its meteor events. */
function meteorEvents(seed, seconds = 60) {
  const race = new RaceSimulation({ track: getTrack('luna'), seed, difficulty: 'normal' });
  const events = [];
  for (let i = 0; i < seconds * 60 && race.state !== 'finished'; i += 1) {
    race.update(1 / 60, [{ steer: 0 }]);
    for (const event of race.drainEvents()) if (event.type.startsWith('meteor')) events.push(event);
  }
  return events;
}

/** A Moon race run up to its first warning, with the warned meteor. */
function firstMeteor(seed = 4242) {
  const race = new RaceSimulation({ track: getTrack('luna'), seed, opponents: 0 });
  while (!race.meteors.length) race.update(1 / 60, [{ steer: 0 }]);
  return { race, meteor: race.meteors[0], player: race.racers[0] };
}

test('a circuit only takes sensible asteroids, and none unless it asks', () => {
  assert.equal(createTrack(base).meteors, null);
  assert.throws(() => createTrack({ ...base, meteors: { warn: 0.5 } }), /warn/);
  assert.throws(() => createTrack({ ...base, meteors: { every: [2, 3] } }), /every/);
  assert.throws(() => createTrack({ ...base, meteors: { radius: 12 } }), /radius/);
  const moon = getTrack('luna').meteors;
  assert.deepEqual([...moon.every], [8, 14]);
  assert.equal(moon.warn, 2);
  // Without them nothing is ever called down.
  const race = new RaceSimulation({ track: createTrack(base), seed: 7 });
  for (let i = 0; i < 60 * 40; i += 1) race.update(1 / 60, []);
  assert.equal(race.meteors.length, 0);
});

test('the same seed calls down the same asteroids, at the same places, every 8 to 14 seconds', () => {
  const a = meteorEvents(31337), b = meteorEvents(31337), c = meteorEvents(31338);
  const warns = (events) => events.filter((e) => e.type === 'meteor-warn').map((e) => [e.time.toFixed(3), e.distance.toFixed(2), e.lane.toFixed(2)].join(' '));
  assert.deepEqual(warns(a), warns(b));
  assert.notDeepEqual(warns(a), warns(c));
  const times = a.filter((e) => e.type === 'meteor-warn').map((e) => e.time);
  assert.ok(times.length >= 4, `${times.length} asteroidi in un minuto`);
  for (let i = 1; i < times.length; i += 1) {
    const gap = times[i] - times[i - 1];
    assert.ok(gap >= 8 - 0.02 && gap <= 14 + 0.02, `${gap.toFixed(2)} s tra due asteroidi`);
  }
});

test('every asteroid is warned two seconds before it lands, where it was warned', () => {
  const events = meteorEvents(2024);
  const warns = events.filter((e) => e.type === 'meteor-warn');
  for (const warn of warns) {
    const impact = events.find((e) => e.type === 'meteor-impact' && e.meteorId === warn.meteorId);
    if (!impact) continue;   // the last one may still be falling when the clock stops
    assert.ok(Math.abs(impact.time - warn.time - 2) < 0.02, `avviso ${warn.time}, impatto ${impact.time}`);
    assert.equal(impact.distance, warn.distance);
    assert.equal(impact.lane, warn.lane);
  }
  const { meteor } = firstMeteor();
  assert.equal(meteorPhase(meteor, meteor.warnAt + 1).state, 'warning');
  assert.equal(meteorPhase(meteor, meteor.at + 0.5).state, 'boom');
  assert.equal(meteorPhase(meteor, meteor.at + 3).state, 'scorch');
  assert.equal(meteorPhase(meteor, meteor.at + 7).state, 'gone');
});

test('a car inside the blast is knocked aside and spun, one outside or high in the air is not', () => {
  const { race, meteor, player } = firstMeteor();
  Object.assign(player, { progress: meteor.distance + 1, lane: meteor.lane + (meteor.lane > 0 ? -1.5 : 1.5), immunity: 0, _bumped: 0, shield: 0 });
  const before = player.lane;
  race._meteorImpact(meteor);
  assert.ok(race.events.some((e) => e.type === 'meteor-hit' && e.racerId === player.id));
  assert.ok(player.spinning > 0, 'gira su se stessa');
  assert.ok(Math.abs(player.lane - meteor.lane) > Math.abs(before - meteor.lane), 'spinta via dal cratere');
  assert.equal(player.damage, 0, 'nessun danno');

  const outside = firstMeteor();
  Object.assign(outside.player, { progress: outside.meteor.distance + outside.meteor.radius + 1.5, lane: outside.meteor.lane, immunity: 0 });
  outside.race._meteorImpact(outside.meteor);
  assert.equal(outside.player.spinning, 0);

  const flying = firstMeteor();
  Object.assign(flying.player, { progress: flying.meteor.distance, lane: flying.meteor.lane, y: METEOR_HEIGHT + 0.5, immunity: 0 });
  flying.race._meteorImpact(flying.meteor);
  assert.equal(flying.player.spinning, 0);
});

test('a shield takes the blast instead of the car', () => {
  const { race, meteor, player } = firstMeteor();
  Object.assign(player, { progress: meteor.distance, lane: meteor.lane, shield: 5, immunity: 0 });
  const lane = player.lane;
  race._meteorImpact(meteor);
  assert.equal(player.shield, 0);
  assert.equal(player.spinning, 0);
  assert.equal(player.lane, lane);
  assert.ok(race.events.some((e) => e.type === 'shield-hit' && e.source === 'meteor'));
  assert.ok(!race.events.some((e) => e.type === 'meteor-hit'));
});

test('better opponents steer away from a warned spot more often, never always, never never', () => {
  assert.ok(dodgeChance(0.88) < dodgeChance(0.95) && dodgeChance(0.95) < dodgeChance(1.01));
  assert.ok(dodgeChance(0.8) >= 0.3 && dodgeChance(1.2) <= 0.85);
  // Over a few races some opponents decide to dodge and some do not.
  let yes = 0, no = 0;
  for (const seed of [11, 222, 3333]) {
    const race = new RaceSimulation({ track: getTrack('luna'), seed });
    for (let i = 0; i < 60 * 45; i += 1) {
      race.update(1 / 60, [{ steer: 0 }]);
      for (const event of race.drainEvents()) {
        if (event.type !== 'meteor-warn') continue;
        const meteor = race.meteors.find((m) => m.id === event.meteorId);
        const opponents = race.racers.filter((r) => !r.isPlayer).length;
        yes += meteor.dodgers.length;
        no += opponents - meteor.dodgers.length;
      }
    }
  }
  assert.ok(yes > 0 && no > 0, `${yes} schivano, ${no} no`);
});
