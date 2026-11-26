import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SAMPLE_CARS, CITY_TRACKS, specForTrack, createCarModel } from '../src/cars.js';
import { TRACKS, getTrack } from '../src/track.js';
import { RaceSimulation, slopeFactor } from '../src/race.js';

/**
 * The Trasformer, as its builder explained it: a six-wheeled van that drives into a red monster base when there are
 * mountains to climb, and whose engine and fan then push hard uphill. In town it races as the van alone.
 */
const trasformer = SAMPLE_CARS.find((spec) => spec.id === 'sample-trasformer');

function build(spec) {
  const model = createCarModel(spec);
  const bounds = new THREE.Box3().setFromObject(model);
  const out = { wheels: model.userData.wheels.length, floor: bounds.min.y, drone: model.userData.drone, spinners: model.userData.spinners.length };
  model.traverse((object) => { object.geometry?.dispose(); });
  return out;
}

test('every city track the Trasformer knows exists', () => {
  const ids = new Set(TRACKS.map((track) => track.id));
  for (const id of CITY_TRACKS) assert.ok(ids.has(id), `${id}: pista sconosciuta`);
});

test('in town only the van races; everywhere else it rides in the monster base', () => {
  const town = specForTrack(trasformer, 'milano');
  const hills = specForTrack(trasformer, 'bernina');
  assert.equal(town.form, 'van');
  assert.equal(town.climber, false);
  assert.equal(hills, trasformer, 'fuori città resta la stessa auto');
  assert.equal(hills.form, 'monster');
  assert.equal(build(town).wheels, 6, 'il furgoncino ha sei ruote');
  assert.equal(build(hills).wheels, 4, 'la base ha quattro ruotoni');
  for (const spec of [town, hills]) {
    const model = build(spec);
    assert.ok(model.floor >= -0.025 && model.floor < 0.025, `${spec.form}: gomme per terra`);
    assert.ok(model.drone, `${spec.form}: il drone c'è sempre`);
    assert.equal(model.spinners, 2, `${spec.form}: due eliche che girano`);
  }
  // Any other car is the same object whatever the track.
  for (const spec of SAMPLE_CARS.filter((car) => car !== trasformer)) assert.equal(specForTrack(spec, 'milano'), spec);
});

test('the race gives the Trasformer its town form, and the climber barely slows uphill', () => {
  const race = new RaceSimulation({ cars: [trasformer], track: getTrack('roma'), opponents: 0 });
  assert.equal(race.racers[0].spec.form, 'van');
  const hills = new RaceSimulation({ cars: [trasformer], track: getTrack('crete'), opponents: 0 });
  assert.equal(hills.racers[0].spec.climber, true);
  assert.ok(slopeFactor(0.12, true) > slopeFactor(0.12, false) + 0.1, 'in salita spinge più degli altri');
  assert.equal(slopeFactor(-0.1, true), slopeFactor(-0.1, false), 'in discesa è come tutti');
  assert.equal(slopeFactor(0, true), 1);
});
