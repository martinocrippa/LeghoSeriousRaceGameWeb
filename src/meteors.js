/**
 * Asteroids falling on the road (the Moon). Pure, like hazards.js: no three.js, no DOM, no randomness of its own.
 *
 * A circuit opts in with `meteors: { every, warn, radius, ahead }`. During a race (race.js, `_updateMeteors`) an
 * asteroid is called down every `every[0]`–`every[1]` seconds on a spot of road `ahead[0]`–`ahead[1]` metres in front
 * of some racer. For `warn` seconds a glowing target grows on the road while the rock falls out of the sky with its
 * fiery tail; then it hits, and every car within `radius` metres of the spot is shoved aside and spun. Long enough to
 * steer away, short enough to keep a child's eyes on the road.
 *
 * Every number that decides where and when comes from the race seed through `meteorDraws` (random.js), never from
 * the race's own random stream: a circuit without asteroids replays exactly as before.
 */
import { seeded } from './random.js';

export const METEOR_DEFAULTS = Object.freeze({ every: [8, 14], warn: 2, radius: 4.5, ahead: [40, 90], first: 7 });
/** Seconds the explosion lasts on screen, and the scorch mark after the hit. */
export const METEOR_BOOM = 1;
export const METEOR_SCORCH = 6;
/** A car higher than this in the air when the rock lands flies over the blast. */
export const METEOR_HEIGHT = 3;
/** How high up the rock starts its fall, and how far behind the spot (along the road) it comes from. */
export const METEOR_SKY = 70;
export const METEOR_SLANT = 35;

const pair = (value, fallback) => (Array.isArray(value) && value.length === 2 && value.every(Number.isFinite) ? [value[0], value[1]] : fallback);

/**
 * A circuit's `meteors` block, filled in and checked. `report(message)` is called for each broken rule (track.js
 * turns those into errors). Returns null when the circuit has no asteroids.
 */
export function normalizeMeteors(spec, report = () => {}) {
  if (spec === undefined || spec === null || spec === false) return null;
  if (typeof spec !== 'object') { report('meteors must be an object'); return null; }
  const every = pair(spec.every, METEOR_DEFAULTS.every);
  const ahead = pair(spec.ahead, METEOR_DEFAULTS.ahead);
  const warn = Number.isFinite(spec.warn) ? spec.warn : METEOR_DEFAULTS.warn;
  const radius = Number.isFinite(spec.radius) ? spec.radius : METEOR_DEFAULTS.radius;
  const first = Number.isFinite(spec.first) ? spec.first : METEOR_DEFAULTS.first;
  if (!(every[0] >= 4 && every[1] >= every[0] && every[1] <= 60)) report('meteors.every must be [min, max] seconds between 4 and 60');
  // Under a second and a half nobody can steer away; past four the target sits on the road like a decoration.
  if (!(warn >= 1.5 && warn <= 4)) report('meteors.warn must be between 1.5 and 4 seconds');
  if (!(radius >= 2 && radius <= 6)) report('meteors.radius must be between 2 and 6 metres');
  if (!(ahead[0] >= 20 && ahead[1] >= ahead[0] && ahead[1] <= 150)) report('meteors.ahead must be [min, max] metres between 20 and 150');
  if (!(first >= 3 && first <= 60)) report('meteors.first must be between 3 and 60 seconds');
  return Object.freeze({ every: Object.freeze(every), ahead: Object.freeze(ahead), warn, radius, first });
}

/**
 * The draws of the `index`-th asteroid of the race started from `seed`, each in [0, 1): `gap` (the wait before it),
 * `who` (whose road it falls on), `human` (whether it picks among the pilots), `ahead`, `lane`, and `dodge(i)`, the
 * draw of the i-th car for steering away.
 */
export function meteorDraws(seed, index) {
  const random = seeded(((Number(seed) >>> 0) ^ 0x5bd1e995) + Math.imul(index + 1, 0x9e3779b1) >>> 0);
  // The LCG's first draws barely move between neighbouring seeds (as in cup.js and rocketPlan).
  random(); random(); random();
  const draws = { gap: random(), who: random(), human: random(), ahead: random(), lane: random() };
  // One more draw per car (up to six) for whether that opponent steers away. Drawn in a row: neighbouring seeds of
  // this LCG would give every opponent nearly the same number.
  const dodges = [random(), random(), random(), random(), random(), random()];
  draws.dodge = (racerIndex) => dodges[racerIndex % dodges.length];
  return draws;
}

/**
 * How far ahead of its target an asteroid falls: about where the car will be when it lands (its speed times the
 * warning, give or take), kept within the circuit's `ahead` range. Falling there, it is a threat to steer round, not
 * a crater to admire in the mirror.
 */
export function meteorAhead(config, speed, draw) {
  const reach = Math.max(0, speed) * config.warn * (0.8 + draw * 0.5);
  return Math.min(config.ahead[1], Math.max(config.ahead[0], reach));
}

/** When the warning of asteroid `index` starts, given when the previous one's did (null for the first). */
export function meteorWarnAt(config, draws, previous) {
  const span = config.every[1] - config.every[0];
  return previous === null ? config.first + draws.gap * span * 0.5 : previous + config.every[0] + draws.gap * span;
}

/**
 * Where an asteroid is at `time`: 'warning' while it falls (`fall` 0→1, the target growing), 'boom' for METEOR_BOOM
 * seconds after it lands (`boom` 0→1), 'scorch' until METEOR_SCORCH (`fade` 0→1), then 'gone'.
 */
export function meteorPhase(meteor, time) {
  if (time < meteor.warnAt) return { state: 'waiting', fall: 0, boom: 0, fade: 0 };
  if (time < meteor.at) return { state: 'warning', fall: (time - meteor.warnAt) / (meteor.at - meteor.warnAt), boom: 0, fade: 0 };
  const since = time - meteor.at;
  if (since < METEOR_BOOM) return { state: 'boom', fall: 1, boom: since / METEOR_BOOM, fade: since / METEOR_SCORCH };
  if (since < METEOR_SCORCH) return { state: 'scorch', fall: 1, boom: 1, fade: since / METEOR_SCORCH };
  return { state: 'gone', fall: 1, boom: 1, fade: 1 };
}

/** Whether a car `along` metres from the spot (signed, along the road), at `lane` and `y` up, is inside the blast. */
export function meteorHits(meteor, along, lane, y) {
  if (y > METEOR_HEIGHT) return false;
  return Math.hypot(along, lane - meteor.lane) <= meteor.radius;
}

/**
 * The chance that an opponent steers away from a warned spot: the better the driver (`pace`, the share of the cruise
 * speed it races at, 0.88–1.02), the likelier. A slow opponent on easy dodges about one in three, a quick one about
 * four in five — so the asteroids still catch somebody now and then.
 */
export function dodgeChance(pace) {
  return Math.min(0.85, Math.max(0.3, 0.3 + (pace - 0.88) * 4));
}
