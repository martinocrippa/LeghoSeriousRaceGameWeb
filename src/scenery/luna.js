/**
 * The Moon (photos luna*.jpg): grey plates, craters, rocks and little rocks, the rocket on its pad, the moon base,
 * a radar dish. In the sky: the Earth (theme.stars.earth, drawn with the star dome), the Moon's own red satellite
 * — the red brick figure of the photo — going slowly round, and every so often a comet.
 *
 * The rocket does not always leave. `rocketPlan(seed)` decides from the race seed whether it launches in this race
 * and when: about one race in two, once, between 25 and 75 seconds in. It lights up, smoke rolls out over the road
 * like a fog bank, and it climbs out of sight. Graphics only: the same race always shows the same launch.
 */
import * as THREE from 'three';
import { seeded } from '../random.js';

export const streetHouses = 0;
export const RESERVED = { razzo: 30, torre: 26, cratere: 44, rocce: 30, parabola: 24 };

/** Whether and when the rocket leaves in the race started from `seed`: null, or `{ at }` in seconds of race time. */
export function rocketPlan(seed) {
  const random = seeded(((Number(seed) >>> 0) ^ 0x2f6b1d3a) >>> 0);
  // The LCG's first draws barely move between neighbouring seeds (cup.js does the same).
  random(); random();
  if (random() < 0.5) return null;
  return { at: 25 + random() * 50 };
}

const GREY = 0x9aa0a8, DARK = 0x5d636c, LIGHT = 0xc4c8ce, RED = 0xd8262c;
const craterCache = new WeakMap();

/** Craters scattered on the plain, well away from the road and the landmarks. Same every time (seeded). */
function craterLayout(track, layout) {
  if (craterCache.has(track)) return craterCache.get(track);
  const random = seeded(7341);
  const road = track.points(300);
  const { bounds } = track;
  const craters = [];
  for (let i = 0; i < 160 && craters.length < 26; i += 1) {
    const x = bounds.minX - 90 + random() * (bounds.maxX - bounds.minX + 180);
    const z = bounds.minZ - 90 + random() * (bounds.maxZ - bounds.minZ + 180);
    const radius = 4 + random() * 9;
    let gap = Infinity;
    for (const p of road) gap = Math.min(gap, Math.hypot(p.x - x, p.z - z));
    if (gap < track.roadWidth / 2 + radius + 5) continue;
    if (layout.landmarks.some((l) => Math.hypot(l.x - x, l.z - z) < (RESERVED[l.kind] || 23) + radius)) continue;
    if (craters.some((c) => Math.hypot(c.x - x, c.z - z) < c.radius + radius + 2)) continue;
    craters.push({ x, z, radius });
  }
  craterCache.set(track, craters);
  return craters;
}

export function isReserved(track, layout, x, z) {
  return craterLayout(track, layout).some((c) => Math.hypot(c.x - x, c.z - z) < c.radius + 2);
}

export function build(kit, scene, track, layout) {
  const { box, cyl, cone, mesh } = kit;
  /** A crater: a raised rim and a darker floor. */
  const crater = (parent, radius, x, z, y = 0) => {
    const rim = mesh(parent, new THREE.TorusGeometry(radius, radius * 0.22, 6, 20), GREY, x, y + 0.2, z);
    rim.rotation.x = Math.PI / 2;
    rim.scale.z = 0.55;
    rim.castShadow = false;
    const floor = mesh(parent, new THREE.CircleGeometry(radius * 0.95, 20), DARK, x, y + 0.08, z);
    floor.rotation.x = -Math.PI / 2;
    floor.castShadow = false;
    return rim;
  };
  /** A rock: a lumpy grey icosahedron, and a few little rocks around it. */
  const rock = (parent, size, x, z, random) => {
    const lump = mesh(parent, new THREE.IcosahedronGeometry(size, 0), random() < 0.5 ? GREY : LIGHT, x, size * 0.6, z);
    lump.rotation.set(random() * 3, random() * 3, random() * 3);
    lump.scale.y = 0.7 + random() * 0.5;
    for (let i = 0; i < 3; i += 1) {
      const a = random() * Math.PI * 2, d = size * (1.2 + random() * 0.6), s = size * (0.2 + random() * 0.2);
      mesh(parent, new THREE.IcosahedronGeometry(s, 0), DARK, x + Math.cos(a) * d, s * 0.5, z + Math.sin(a) * d);
    }
  };

  let rocket = null;
  const rocketParts = { flame: null, puffs: [] };

  const builders = {
    // The rocket of the photo: grey body, a clear-yellow band, a grey nose with a blue light, four fins, standing on
    // an orange flame over a white pad — here the flame waits until it lights for real.
    razzo(g) {
      box(g, 16, 1.2, 16, DARK, 0, 0.6, -6);
      box(g, 12, 0.8, 12, LIGHT, 0, 1.6, -6);
      // The gantry beside it.
      for (const [x, z] of [[-8, -10], [-8, -2]]) box(g, 1, 22, 1, DARK, x, 11, z);
      for (let y = 4; y < 22; y += 4.5) box(g, 1, 0.5, 9, RED, -8, y, -6);
      rocket = new THREE.Group();
      rocket.position.set(0, 2, -6);
      g.add(rocket);
      cyl(rocket, 2.2, 11, GREY, 0, 6.5, 0, 14);
      const band = cyl(rocket, 2.3, 2.6, 0xf5d84a, 0, 9, 0, 14);
      band.material = new THREE.MeshStandardMaterial({ color: 0xf5d84a, transparent: true, opacity: 0.8, roughness: 0.2 });
      cone(rocket, 2.2, 4.4, GREY, 0, 14.2, 0, 14);
      mesh(rocket, new THREE.SphereGeometry(0.6, 8, 6), 0x3ec1e6, 0, 16.6, 0).material = new THREE.MeshStandardMaterial({ color: 0x3ec1e6, emissive: 0x3ec1e6, emissiveIntensity: 1.2 });
      for (let i = 0; i < 4; i += 1) {
        const fin = box(rocket, 0.4, 4, 2.6, GREY, Math.cos(i * Math.PI / 2) * 2.6, 2.6, Math.sin(i * Math.PI / 2) * 2.6);
        fin.rotation.y = -i * Math.PI / 2 + Math.PI / 2;
      }
      cyl(rocket, 1.6, 1, DARK, 0, 0.5, 0, 12);
      const flame = mesh(rocket, new THREE.ConeGeometry(1.8, 6, 10), 0xff8a1e, 0, -3, 0);
      flame.rotation.x = Math.PI;
      flame.material = new THREE.MeshStandardMaterial({ color: 0xffa21e, emissive: 0xff6a00, emissiveIntensity: 1.6, transparent: true, opacity: 0.85 });
      flame.visible = false;
      rocketParts.flame = flame;
      // The smoke, hidden on the pad until the launch. Each puff has its own material so it can fade on its own.
      for (let i = 0; i < 16; i += 1) {
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 1, transparent: true, opacity: 0, depthWrite: false }));
        puff.position.set(0, 2, -6);
        puff.visible = false;
        puff.castShadow = false;
        g.add(puff);
        rocketParts.puffs.push(puff);
      }
      kit.dynamic(rocket);
      for (const puff of rocketParts.puffs) kit.dynamic(puff);
    },
    // The moon base: the tower of grey blocks with the round target on top, a dome, and the red flag.
    torre(g) {
      box(g, 12, 1, 10, DARK, 0, 0.5, -6);
      box(g, 6, 7, 6, GREY, 0, 4.5, -6);
      box(g, 4.6, 3, 4.6, LIGHT, 0, 9.5, -6);
      const target = mesh(g, new THREE.TorusGeometry(1.6, 0.3, 6, 16), DARK, 0, 11.6, -6);
      target.rotation.x = Math.PI / 2;
      box(g, 3.6, 0.3, 0.3, DARK, 0, 11.6, -6);
      box(g, 0.3, 0.3, 3.6, DARK, 0, 11.6, -6);
      const dome = mesh(g, new THREE.SphereGeometry(4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), LIGHT, 8, 0, -8);
      dome.castShadow = false;
      cyl(g, 0.2, 10, 0x2b2f36, -5, 5, -3, 6);
      const flag = box(g, 0.15, 2.2, 3.4, RED, -5, 8.8, -1.3);
      flag.rotation.x = -0.1;
    },
    // The great crater, with the road climbing over its rim nearby.
    cratere(g) {
      crater(g, 22, 0, -18);
      for (const [x, z, s] of [[-14, -30, 2.4], [12, -6, 1.6], [16, -30, 3]]) mesh(g, new THREE.IcosahedronGeometry(s, 0), LIGHT, x, s * 0.6, z);
      cone(g, 4, 7, DARK, 0, 3.5, -18, 7);   // the peak in the middle, as real craters have
    },
    // Rocks and little rocks: the left half of the photo, a long ridge of grey blocks with white teeth under it.
    rocce(g) {
      const random = seeded(915);
      box(g, 22, 5, 7, GREY, 0, 2.5, -10);
      box(g, 14, 4, 6, LIGHT, -3, 7, -10);
      box(g, 6, 3, 5, DARK, 5, 10.5, -10);
      for (let i = 0; i < 7; i += 1) cone(g, 0.7, 1.8, 0xf2f0ea, -9 + i * 3, 0.9, -6.2, 6);
      for (const [x, z, s] of [[-14, -4, 2.6], [12, -2, 2], [16, -14, 3.2], [-16, -16, 2.2]]) rock(g, s, x, z, random);
    },
    // A radar dish on its stalk (top left of the photo).
    parabola(g) {
      box(g, 6, 1, 6, DARK, 0, 0.5, -6);
      cyl(g, 0.6, 7, GREY, 0, 4.5, -6, 8);
      const dish = mesh(g, new THREE.SphereGeometry(4.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), LIGHT, 0, 9.2, -6);
      dish.rotation.x = Math.PI * 0.8;
      dish.material = new THREE.MeshStandardMaterial({ color: LIGHT, side: THREE.DoubleSide, roughness: 0.6 });
      cyl(g, 0.15, 3, DARK, 0, 9.6, -4.6, 6).rotation.x = 0.6;
    },
  };
  for (const item of layout.landmarks) kit.placeLandmark(item, builders[item.kind] || kit.builders[item.kind]);

  // The plain: craters everywhere, and a ring of grey mountains on the horizon.
  const plain = new THREE.Group(); plain.name = 'luna-crateri'; scene.add(plain);
  for (const c of craterLayout(track, layout)) crater(plain, c.radius, c.x, c.z, kit.groundAt(c.x, c.z));
  const random = seeded(2024);
  const cx = (track.bounds.minX + track.bounds.maxX) / 2, cz = (track.bounds.minZ + track.bounds.maxZ) / 2;
  const range = new THREE.Group(); range.name = 'luna-montagne'; scene.add(range);
  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * Math.PI * 2 + random() * 0.1, d = 330 + random() * 90, h = 30 + random() * 55;
    const peak = cone(range, 26 + random() * 30, h, random() < 0.5 ? 0x7d828a : 0x6b7078, cx + Math.cos(a) * d, h / 2, cz + Math.sin(a) * d, 5 + Math.floor(random() * 3));
    peak.castShadow = false;
  }

  // Rocks and little rocks everywhere, thickest close to the road, as on the plate of the photo: lumpy boulders and
  // stacks of grey bricks of every height, packed in right up to the verge.
  const field = new THREE.Group(); field.name = 'luna-rocce'; scene.add(field);
  const rockRandom = seeded(5150);
  const roadPoints = track.points(300);
  const craters = craterLayout(track, layout);
  const placed = [];
  for (let tries = 0; tries < 2400 && placed.length < 230; tries += 1) {
    const p = roadPoints[Math.floor(rockRandom() * roadPoints.length)];
    const side = rockRandom() < 0.5 ? -1 : 1;
    // Most of them within 30 m of the road, the rest further out.
    const off = track.roadWidth / 2 + 3 + (rockRandom() < 0.7 ? rockRandom() * 28 : 28 + rockRandom() * 70);
    const x = p.x + p.dz * off * side, z = p.z - p.dx * off * side;
    const size = 0.6 + rockRandom() ** 2 * 4.5;
    let gap = Infinity;
    for (const q of roadPoints) gap = Math.min(gap, Math.hypot(q.x - x, q.z - z));
    if (gap < track.roadWidth / 2 + 2 + size) continue;
    if (layout.landmarks.some((l) => Math.hypot(l.x - x, l.z - z) < (RESERVED[l.kind] || 23))) continue;
    if (craters.some((c) => Math.hypot(c.x - x, c.z - z) < c.radius + size)) continue;
    if (placed.some((q) => Math.hypot(q.x - x, q.z - z) < q.size + size + 0.6)) continue;
    placed.push({ x, z, size });
    const y = kit.groundAt(x, z);
    if (rockRandom() < 0.55) {
      const lump = mesh(field, new THREE.IcosahedronGeometry(size, 0), rockRandom() < 0.5 ? GREY : rockRandom() < 0.5 ? LIGHT : DARK, x, y + size * 0.55, z);
      lump.rotation.set(rockRandom() * 3, rockRandom() * 3, rockRandom() * 3);
      lump.scale.y = 0.6 + rockRandom() * 0.7;
    } else {
      // A stack of grey bricks, each a little smaller and turned, like the blocks glued on the plate.
      const layers = 1 + Math.floor(rockRandom() * 4);
      for (let i = 0; i < layers; i += 1) {
        const w = size * (1.8 - i * 0.3), d = size * (1.2 - i * 0.15);
        const brick = box(field, w, size * 0.8, d, [GREY, LIGHT, DARK][Math.floor(rockRandom() * 3)], x, y + size * 0.4 + i * size * 0.8, z);
        brick.rotation.y = rockRandom() * Math.PI;
      }
    }
  }

  // The Moon's own red satellite: the red brick figure of the photo, wings out, an orange light under it.
  const satellite = new THREE.Group(); satellite.name = 'luna-satellite'; scene.add(satellite);
  const glowRed = new THREE.MeshStandardMaterial({ color: RED, emissive: 0x8a1010, emissiveIntensity: 0.9, fog: false });
  for (const [w, h, d, x, y, z] of [[6, 4, 6, 0, 0, 0], [16, 1.2, 4, 0, 1, 0], [3, 5, 3, 0, 4, 1], [4, 1.2, 8, 0, -1, -4]]) {
    const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glowRed);
    part.position.set(x, y, z);
    satellite.add(part);
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffa21e, fog: false }));
  lamp.position.set(0, -3, 2);
  satellite.add(lamp);
  kit.dynamic(satellite);

  // Comets: one at a time, a bright head with a long pale tail, across the sky every so often.
  const comet = new THREE.Group(); comet.name = 'luna-cometa'; scene.add(comet);
  const head = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
  const tail = new THREE.Mesh(new THREE.ConeGeometry(2, 46, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.45, fog: false, depthWrite: false }));
  tail.rotation.x = -Math.PI / 2;
  tail.position.z = -23;
  comet.add(head, tail);
  comet.visible = false;
  kit.dynamic(comet);
  const COMET_EVERY = 14, COMET_FLIGHT = 4.5;
  // The line of the current comet, worked out once per pass instead of on every frame.
  const cometFrom = new THREE.Vector3(), cometTo = new THREE.Vector3();
  let cometNumber = -1;

  let plan = null, planSeed = null;
  const pad = rocket ? rocket.position.clone() : null;
  kit.animate((clock, dt, racers, currentTrack, race) => {
    // The satellite goes round once a minute, high over the circuit, turning slowly as it goes.
    const orbit = clock * (Math.PI * 2 / 60);
    satellite.position.set(cx + Math.cos(orbit) * 240, 150 + Math.sin(orbit * 2) * 12, cz + Math.sin(orbit) * 240);
    satellite.rotation.y = -orbit + Math.PI / 2;
    satellite.rotation.z = Math.sin(clock * 0.7) * 0.15;
    lamp.visible = Math.sin(clock * 5) > 0;

    // A comet: each one takes its own line across the sky, chosen from its number, so every pass looks different.
    const n = Math.floor(clock / COMET_EVERY), t = clock - n * COMET_EVERY;
    comet.visible = t < COMET_FLIGHT;
    if (comet.visible) {
      if (n !== cometNumber) {
        cometNumber = n;
        const pick = seeded(n * 7919 + 13);
        const a = pick() * Math.PI * 2, height = 230 + pick() * 90, span = 520;
        cometFrom.set(cx + Math.cos(a) * span / 2, height, cz + Math.sin(a) * span / 2);
        cometTo.set(cx - Math.cos(a + 0.6) * span / 2, height - 60, cz - Math.sin(a + 0.6) * span / 2);
      }
      comet.position.lerpVectors(cometFrom, cometTo, t / COMET_FLIGHT);
      comet.lookAt(cometTo);
    }

    if (!rocket) return;
    if (race && race.seed !== planSeed) { planSeed = race.seed; plan = rocketPlan(race.seed); }
    const since = race && plan ? race.time - plan.at : -1;
    // Ignition for two seconds, then the climb; it does not come back in the same race.
    const climb = since > 2 ? 0.5 * 7 * (since - 2) ** 2 : 0;
    rocket.position.set(pad.x + (since > 0 && since < 2 ? Math.sin(clock * 60) * 0.08 : 0), pad.y + Math.min(climb, 600), pad.z);
    rocket.visible = climb < 600;
    rocketParts.flame.visible = since > 0 && climb < 600;
    if (rocketParts.flame.visible) rocketParts.flame.scale.set(1, 0.8 + Math.abs(Math.sin(clock * 23)) * 0.5 + Math.min(since, 4) * 0.2, 1);
    // The smoke: puffs born one after the other at the pad, rolling out towards the road (local +z) and over it,
    // growing, then thinning away. For about twenty seconds the road past the rocket runs through a fog bank.
    rocketParts.puffs.forEach((puff, i) => {
      const age = since - i * 0.45;
      puff.visible = age > 0 && age < 18;
      if (!puff.visible) return;
      const side = ((i * 37) % 11) / 5 - 1;
      // Kept low and no bigger than a car is long: the chase camera flies at ~11 m, and puffs that reached it filled
      // the whole screen white. Like this the road runs through a fog bank you can still see through.
      puff.position.set(pad.x + side * (6 + age * 1.4), 1.2 + Math.min(age, 4) * 0.3 + (i % 3) * 0.5, pad.z + Math.min(age * 4.2, 44) + (i % 4) * 2);
      puff.scale.setScalar(1.4 + Math.min(age, 6) * 0.5);
      puff.material.opacity = Math.min(0.6, age * 0.6) * (age > 12 ? Math.max(0, (18 - age) / 6) : 1);
    });
  });
}
