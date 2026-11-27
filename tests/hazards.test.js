import test from 'node:test';
import assert from 'node:assert/strict';
import { HAZARD_KINDS, hazardState, hazardHits, hazardStrikesDuring, normalizeHazard } from '../src/hazards.js';
import { createTrack, getTrack } from '../src/track.js';
import { RaceSimulation } from '../src/race.js';

/**
 * The Rainbow Planet's giant statues: they strike on a fixed beat across half the road, so a child can learn the
 * rhythm, and the other half is always free. Caught under the blow you are knocked out of it, never damaged.
 */
const statue = (extra = {}) => normalizeHazard({ id: 's', kind: 'halberd', distance: 100, side: 1, ...extra }, 0, 14);

test('a statue rests, warns, then strikes, on the same beat every cycle', () => {
  const h = statue();
  const { period, windup, strike } = HAZARD_KINDS.halberd;
  assert.equal(hazardState(h, 0.5).state, 'rest');
  assert.equal(hazardState(h, period - strike - windup / 2).state, 'windup');
  assert.equal(hazardState(h, period - strike / 2).state, 'strike');
  assert.equal(hazardState(h, period - strike / 2).swing, 1);
  assert.deepEqual(hazardState(h, 3 * period + 0.5), hazardState(h, 0.5), 'stesso ritmo a ogni giro');
});

test('the blow covers its own half of the road and leaves the other half free', () => {
  for (const side of [1, -1]) {
    const h = statue({ side });
    const t = HAZARD_KINDS.halberd.period - 0.3;
    assert.ok(hazardHits(h, t, side * 5, 0, 0), 'il lato della statua viene colpito');
    assert.ok(!hazardHits(h, t, -side * 5, 0, 0), 'l’altra metà è libera');
    assert.ok(!hazardHits(h, t, side * 5, 6, 0), 'lontano lungo la strada non tocca');
    assert.ok(!hazardHits(h, t, side * 5, 0, 4), 'in volo ci si passa sopra');
    assert.ok(!hazardHits(h, 0.5, side * 5, 0, 0), 'a riposo non colpisce');
  }
});

test('hazardStrikesDuring tells whether a blow lands in a stretch of time, on any cycle', () => {
  const h = statue({ offset: 1.1 });
  for (let from = -3; from < 12; from += 0.05) {
    for (const span of [0, 0.1, 0.4, 1.5]) {
      let expected = false;
      for (let t = from; t <= from + span + 1e-9; t += 0.01) if (hazardState(h, t).state === 'strike') expected = true;
      const got = hazardStrikesDuring(h, from, from + span);
      // Sampling every 0.01 s can miss a blow that only touches the edge of the stretch.
      if (got !== expected) {
        const edge = [from - 0.02, from + span + 0.02].some((t) => hazardState(h, t).state === 'strike');
        assert.ok(got && edge, `da ${from.toFixed(2)} per ${span} s`);
      }
    }
  }
});

test('a track refuses a statue in a ramp landing or on a crate row', () => {
  const base = { id: 'prova', name: 'Prova', length: 600, controlPoints: [[0, -80], [80, 0], [0, 80], [-80, 0]], ramps: [{ id: 'r', distance: 100, length: 12, height: 2 }] };
  assert.throws(() => createTrack({ ...base, hazards: [{ id: 'x', kind: 'spear', distance: 130 }] }), /ramp/);
  assert.throws(() => createTrack({ ...base, boxes: [{ id: 'b', distance: 300, lane: 0 }], hazards: [{ id: 'x', kind: 'spear', distance: 305 }] }), /crate/);
  assert.doesNotThrow(() => createTrack({ ...base, hazards: [{ id: 'x', kind: 'spear', distance: 300 }] }));
});

test('in a race a car under the blow is knocked out of it, slowed, and keeps all its pieces', () => {
  const track = getTrack('arcobaleno');
  const race = new RaceSimulation({ track, opponents: 0, seed: 7 });
  const [h] = track.hazards;
  const racer = race.racers[0];
  race.countdown = 0;
  race.time = h.period - h.strike / 2 - h.offset;
  racer.progress = h.distance;
  racer.lane = h.side * 4;
  racer.speed = 20;
  race._hitHazards(racer);
  assert.ok(Math.sign(racer.lane) !== h.side || Math.abs(racer.lane) < Math.abs(h.from), `spinta fuori dal colpo (corsia ${racer.lane})`);
  assert.ok(racer.speed < 20, 'rallentata');
  assert.equal(racer.damage, 0, 'nessun danno');
  assert.ok(race.events.some((e) => e.type === 'statue-hit'));
});

/** A racer parked under the first statue of the Rainbow Planet at the middle of its blow. */
function underTheBlow(extra = {}) {
  const track = getTrack('arcobaleno');
  const race = new RaceSimulation({ track, opponents: 0, seed: 7 });
  const [h] = track.hazards;
  const racer = race.racers[0];
  race.countdown = 0;
  race.time = h.period - h.strike / 2 - h.offset;
  Object.assign(racer, { progress: h.distance, lane: h.side * 4, speed: 20, ...extra });
  return { race, racer, h };
}

test('a shield takes the blow instead of the car, and a rainbow car is not touched at all', () => {
  const shielded = underTheBlow({ shield: 5, immunity: 0 });
  shielded.race._hitHazards(shielded.racer);
  assert.equal(shielded.racer.shield, 0, 'lo scudo se ne va');
  assert.equal(shielded.racer.speed, 20, 'la macchina non rallenta');
  assert.equal(shielded.racer.lane, shielded.h.side * 4, 'e non viene spostata');
  assert.ok(shielded.race.events.some((e) => e.type === 'shield-hit' && e.source === shielded.h.kind));
  assert.ok(!shielded.race.events.some((e) => e.type === 'statue-hit'));

  const rainbow = underTheBlow({ rainbow: 4 });
  rainbow.race._hitHazards(rainbow.racer);
  assert.equal(rainbow.racer.speed, 20);
  assert.equal(rainbow.racer.lane, rainbow.h.side * 4);
  assert.ok(!rainbow.race.events.some((e) => e.type === 'statue-hit' || e.type === 'shield-hit'));
});

test('a car flying over the statue is not swatted', () => {
  const { race, racer } = underTheBlow({ y: 3, _airborne: true });
  race._hitHazards(racer);
  assert.equal(racer.speed, 20);
  assert.ok(!race.events.some((e) => e.type === 'statue-hit'));
});

/**
 * Runs whole races on the Rainbow Planet and gathers what the opponents did under the statues: every pass on which
 * a statue was about to strike, whether the opponent chose to dodge, and whether it was swatted.
 */
function opponentsUnderStatues({ seeds, difficulty = 'normal', neverDodge = false }) {
  const track = getTrack('arcobaleno');
  const passes = new Map();
  let hits = 0, dodgerHits = 0;
  for (const seed of seeds) {
    const race = new RaceSimulation({ track, difficulty, seed });
    if (neverDodge) race._dodgesStatue = () => false;
    race.countdown = 0;
    for (let frame = 0; frame < 60 * 150 && !race.racers[0].finished; frame += 1) {
      race.update(1 / 60, [{ steer: 0 }]);
      for (const racer of race.racers) {
        const memo = racer._statueChoice;
        if (!racer.isPlayer && memo) passes.set(`${seed}:${racer.id}:${memo.id}:${memo.pass}`, memo.dodge);
      }
      for (const event of race.events) {
        if (event.type !== 'statue-hit' || !event.racerId.startsWith('ai')) continue;
        hits += 1;
        const memo = race.racers.find((racer) => racer.id === event.racerId)._statueChoice;
        if (memo?.id === event.hazardId && memo.dodge) dodgerHits += 1;
      }
      race.events.length = 0;   // the game drains them every frame too
    }
  }
  const choices = [...passes.values()];
  return { hits, dodgerHits, dodged: choices.filter(Boolean).length, ignored: choices.filter((dodge) => !dodge).length };
}

test('opponents mostly dodge a statue about to strike, but now and then one drives on and is swatted', () => {
  const seeds = [1, 2, 3, 4, 5, 6];
  const run = opponentsUnderStatues({ seeds });
  assert.ok(run.dodged > 0, 'qualcuno si sposta dalla parte libera');
  assert.ok(run.ignored > 0 && run.hits > 0, `qualcuno non la vede e la prende (${run.hits} colpi)`);
  assert.ok(run.dodged > run.ignored, `di solito la scansa (${run.dodged} contro ${run.ignored})`);
  assert.equal(run.dodgerHits, 0, 'chi decide di scansarla non viene colpito');
  // Without dodging the same races see many more blows.
  const blind = opponentsUnderStatues({ seeds, neverDodge: true });
  assert.ok(blind.hits > run.hits * 2, `${blind.hits} colpi senza schivare, ${run.hits} schivando`);
  // Deterministic: the same seeds give the same story.
  assert.deepEqual(opponentsUnderStatues({ seeds: [3] }), opponentsUnderStatues({ seeds: [3] }));
});

test('better drivers on faster levels dodge more often', () => {
  const easy = opponentsUnderStatues({ seeds: [1, 2, 3, 4], difficulty: 'easy' });
  const crazy = opponentsUnderStatues({ seeds: [1, 2, 3, 4], difficulty: 'crazy' });
  const share = (run) => run.dodged / (run.dodged + run.ignored);
  assert.ok(share(crazy) > share(easy), `${share(easy).toFixed(2)} → ${share(crazy).toFixed(2)}`);
});
