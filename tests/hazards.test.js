import test from 'node:test';
import assert from 'node:assert/strict';
import { HAZARD_KINDS, hazardState, hazardHits, normalizeHazard } from '../src/hazards.js';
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
