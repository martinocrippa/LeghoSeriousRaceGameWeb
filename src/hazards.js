/**
 * Giant statues beside the road that strike across it on a fixed beat: the skeleton brings its halberd down, the
 * knight lunges with his spear, the prisoner swings his ball and chain (the Rainbow Planet, from the children's
 * minifigures). Pure and without randomness, like critters.js: where the weapon is depends only on the race clock,
 * so the race and the renderer agree, and a child can learn the rhythm and time the pass.
 *
 * A statue always strikes the half of the road on its own side, a little past the middle: the other half is always
 * free. A car caught under it is shoved off and slowed, like a hard bump; never damaged.
 */

export const HAZARD_KINDS = Object.freeze({
  // period: seconds per cycle; windup: the warning before the blow (the weapon shakes, high); strike: how long the
  // blow covers the road; reach: metres of road it covers from the kerb inwards.
  halberd: { period: 4.4, windup: 0.8, strike: 0.8, reach: 7.8 },
  spear: { period: 3.6, windup: 0.6, strike: 0.7, reach: 7.6 },
  ball: { period: 5, windup: 0.5, strike: 1.1, reach: 8 },
});
/** Metres along the road the blow covers, either side of the statue. */
export const HAZARD_DEPTH = 2.4;
/** A car higher than this in the air passes over the blow. */
export const HAZARD_HEIGHT = 2.6;

export function normalizeHazard(item, index, roadWidth) {
  const kind = HAZARD_KINDS[item?.kind] ? item.kind : 'halberd';
  const preset = HAZARD_KINDS[kind];
  const side = item?.side < 0 ? -1 : 1;
  const edge = roadWidth / 2;
  return {
    id: typeof item?.id === 'string' && item.id ? item.id : `hazard-${index}`,
    kind, side,
    distance: item?.distance,
    period: preset.period, windup: preset.windup, strike: preset.strike,
    offset: Number.isFinite(item?.offset) ? item.offset : 0,
    // The lanes the blow covers: from the kerb on its side to `reach` metres in.
    from: side > 0 ? edge - preset.reach : -edge - 0.5,
    to: side > 0 ? edge + 0.5 : -edge + preset.reach,
    edge,
  };
}

/**
 * Where a statue is in its cycle at `time`: `phase` 0→1 over the period; `state` is 'rest', 'windup' (the
 * warning) or 'strike' (the weapon is on the road), and `swing` 0→1 how far the weapon has come down/in/across.
 */
export function hazardState(hazard, time) {
  const t = (((time + hazard.offset) % hazard.period) + hazard.period) % hazard.period;
  const strikeAt = hazard.period - hazard.strike;
  const windAt = strikeAt - hazard.windup;
  if (t >= strikeAt) {
    const k = (t - strikeAt) / hazard.strike;
    return { phase: t / hazard.period, state: 'strike', swing: k < 0.2 ? k / 0.2 : k > 0.8 ? (1 - k) / 0.2 : 1 };
  }
  if (t >= windAt) return { phase: t / hazard.period, state: 'windup', swing: 0 };
  return { phase: t / hazard.period, state: 'rest', swing: 0 };
}

/** Whether a car at `lane`, `along` metres from the statue and `y` up, is under the blow at `time`. */
export function hazardHits(hazard, time, lane, along, y) {
  if (y > HAZARD_HEIGHT || Math.abs(along) > HAZARD_DEPTH) return false;
  if (lane < hazard.from || lane > hazard.to) return false;
  return hazardState(hazard, time).state === 'strike';
}

/** Whether the statue's blow is on the road at any moment between `from` and `to` (race clock, from <= to). */
export function hazardStrikesDuring(hazard, from, to) {
  const strikeAt = hazard.period - hazard.strike;
  // The start of the latest blow that began at or before `from`, then every blow after it until `to`.
  let start = Math.floor((from + hazard.offset - strikeAt) / hazard.period) * hazard.period + strikeAt - hazard.offset;
  for (; start < to; start += hazard.period) if (start + hazard.strike > from) return true;
  return false;
}

/**
 * Rules a circuit's statues must follow: on the lap, not in a ramp's run or landing (a car in the air would be
 * swatted as it comes down), not on a crate row (nobody should have to choose between a bonus and a halberd), not
 * in a bridge or loop section. `report(message)` is called for each broken rule, as in checkCritters.
 */
export function checkHazards(hazards, { length, ramps = [], boxes = [], sections = [] }, report) {
  const seen = new Set();
  const ahead = (from, to) => ((to - from) % length + length) % length;
  for (const hazard of hazards) {
    if (seen.has(hazard.id)) report(`hazard "${hazard.id}" is declared twice`);
    seen.add(hazard.id);
    if (!Number.isFinite(hazard.distance) || hazard.distance < 0 || hazard.distance >= length) report(`hazard "${hazard.id}" is off the circuit`);
    for (const ramp of ramps) {
      if (ahead(ramp.distance, hazard.distance) <= 60 || ahead(hazard.distance, ramp.distance) <= 6) report(`hazard "${hazard.id}" strikes into the run of ramp "${ramp.id}"`);
    }
    for (const box of boxes) {
      if (Math.min(ahead(box.distance, hazard.distance), ahead(hazard.distance, box.distance)) < 12) report(`hazard "${hazard.id}" strikes on crate "${box.id}"`);
    }
    for (const section of sections) {
      const from = section.from, to = section.from + (section.span ?? 0);
      if (hazard.distance > from - 10 && hazard.distance < to + 10) report(`hazard "${hazard.id}" stands in section "${section.id}"`);
    }
  }
}
