/**
 * The Moon (photos luna*.jpg): grey plates, craters, rocks and little rocks, the giant rocket on its pad, the moon
 * base, a radar dish. In the sky: the Earth (theme.stars.earth, drawn with the star dome), the Moon's own red
 * satellite — the red brick figure of the photo — going slowly round, and every so often a comet.
 *
 * The rocket is the one of the plate made giant (ROCKET_SCALE, nearly fifty metres) and stands just off the verge.
 * It does not always leave: `rocketPlan(seed)` decides from the race seed whether it launches in this race, on which
 * lap, and how far before it the first pilot must be when it lights — about two races in three, once. Then it
 * shudders, fire rolls out of the pad and across the road, a cloud of smoke and moon dust follows it over the road
 * and the ground shakes (kit.quake) while it climbs out of sight. Graphics only, nothing on the road is solid: the
 * same race always shows the same launch. The falling asteroids are gameplay, not scenery (meteors.js, race.js and
 * render/meteors.js).
 */
import * as THREE from 'three';
import { seeded } from '../random.js';

export const streetHouses = 0;
export const RESERVED = { razzo: 30, torre: 26, cratere: 44, rocce: 30, parabola: 24 };

/** How often the rocket leaves: about two races in three. */
export const ROCKET_CHANCE = 0.65;

/**
 * Whether and when the rocket leaves in the race started from `seed`: null, or `{ lap, lead }` — it lights when the
 * first pilot on that lap is `lead` metres (70–110) before it, so that whoever is driving gets there as it lifts off,
 * through the fire and the cloud.
 */
export function rocketPlan(seed) {
  const random = seeded(((Number(seed) >>> 0) ^ 0x2f6b1d3a) >>> 0);
  // The LCG's first draws barely move between neighbouring seeds (cup.js does the same).
  random(); random();
  if (random() < 1 - ROCKET_CHANCE) return null;
  return { lap: random() < 0.35 ? 1 : 2, lead: 70 + random() * 40 };
}

const GREY = 0x9aa0a8, DARK = 0x5d636c, LIGHT = 0xc4c8ce, RED = 0xd8262c;
/** The giant rocket: this many times the size of the one on the children's plate. */
const ROCKET_SCALE = 2.8;
const FIRE_PUFFS = 22, DUST_PUFFS = 34;
/** The fire spills for FIRE_SPILL seconds after ignition; each puff of it burns for FIRE_LIFE. */
const FIRE_SPILL = 4, FIRE_LIFE = 2.6;
const FIRE_HOT = new THREE.Color(0xffe27a), FIRE_MID = new THREE.Color(0xff7a1a), FIRE_COOL = new THREE.Color(0xa83a1a);
const _c = new THREE.Color();
const PUFF_LIFE = 15;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const Y_AXIS = new THREE.Vector3(0, 1, 0);

/**
 * Lays out the `count` puffs of one cloud mesh `since` seconds after ignition: puff i is born at `delay + i·every` s,
 * rolls out in a fan (mostly towards the road, local +z, some along it) up to `reach` metres, grows to about `size`
 * metres across and, after PUFF_LIFE seconds, shrinks away. Fixed numbers only: the same launch looks the same.
 */
/**
 * The fire of the launch: puff i leaves the pad at i·FIRE_SPILL/FIRE_PUFFS s, shoots out in a fan towards the road
 * (local +z) and across it, 24–40 m, and burns yellow, orange, dark red, shrinking away by FIRE_LIFE.
 */
function poseFire(fire, since) {
  for (let i = 0; i < FIRE_PUFFS; i += 1) {
    const age = since - i * (FIRE_SPILL / FIRE_PUFFS);
    if (age <= 0 || age > FIRE_LIFE) { fire.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
    const k = age / FIRE_LIFE;
    const angle = (((i * 0.618034) % 1) * 2 - 1) * 1.2;      // up to ~70° either side of the road direction
    const out = (24 + ((i * 0.381966) % 1) * 16) * (1 - Math.exp(-age / 0.7));
    const radius = (1.6 + Math.min(1, age * 2) * 1.8) * (k > 0.6 ? (1 - k) / 0.4 : 1);
    _p.set(Math.sin(angle) * out, radius * 0.5 + 0.3, Math.cos(angle) * out);
    _q.setFromAxisAngle(Y_AXIS, i + age);
    _s.set(radius * 1.3, radius * 0.75, radius * 1.3);
    fire.setMatrixAt(i, _m.compose(_p, _q, _s));
    fire.setColorAt(i, k < 0.35 ? _c.lerpColors(FIRE_HOT, FIRE_MID, k / 0.35) : _c.lerpColors(FIRE_MID, FIRE_COOL, (k - 0.35) / 0.65));
  }
  fire.instanceMatrix.needsUpdate = true;
  fire.instanceColor.needsUpdate = true;
}

function poseCloud(cloud, count, since, delay, every, reach, size) {
  for (let i = 0; i < count; i += 1) {
    const age = since - delay - i * every;
    if (age <= 0 || age > PUFF_LIFE + 4) { cloud.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
    const fan = ((i * 0.618034) % 1) * 2 - 1;                // -1…1, spread evenly
    const angle = fan * 1.75;                                  // up to 100° either side of the road direction
    const far = reach * (0.55 + ((i * 0.381966) % 1) * 0.45);
    const out = far * (1 - Math.exp(-age / 2.2));
    const grow = size * (0.9 + (1 - Math.exp(-age / 2.5)) * (1.6 + (i % 3) * 0.3));
    const fade = age > PUFF_LIFE ? Math.max(0, 1 - (age - PUFF_LIFE) / 4) : 1;
    const radius = grow * fade;
    _p.set(Math.sin(angle) * out, radius * 0.55 + Math.min(age, 5) * 0.12, Math.cos(angle) * out);
    _q.setFromAxisAngle(Y_AXIS, age * 0.2 + i);
    _s.set(radius * 1.25, radius * 0.8, radius * 1.25);
    _m.compose(_p, _q, _s);
    cloud.setMatrixAt(i, _m);
  }
  cloud.instanceMatrix.needsUpdate = true;
}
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
  const launch = { flames: [], fire: null, dust: null, distance: 0, x: 0, z: 0 };

  const builders = {
    // The rocket of the photo — grey body, a clear-yellow band, a grey nose with a blue light, four fins — made
    // giant: ROCKET_SCALE times the old one, nearly fifty metres tall, standing a few metres off the verge so that
    // driving past it fills the side of the screen. The rocket and its gantry are built at the old size inside a
    // scaled group; the fire and the smoke of the launch are in plain metres, because they must reach the road.
    razzo(g, item) {
      launch.distance = item.distance;
      launch.x = g.position.x; launch.z = g.position.z;
      const site = new THREE.Group();
      site.scale.setScalar(ROCKET_SCALE);
      g.add(site);
      box(site, 10, 0.5, 10, DARK, 0, 0.25, 0);
      box(site, 7.5, 0.5, 7.5, LIGHT, 0, 0.75, 0);
      // Black and yellow hazard blocks along the edge of the pad that faces the road.
      for (let i = 0; i < 8; i += 1) box(site, 0.9, 0.3, 0.9, i % 2 ? 0x15161c : 0xf5c518, -3.3 + i * 0.95, 1.1, 3.3);
      // The gantry beside it, red rungs and two arms reaching for the rocket.
      for (const z of [-1.6, 1.6]) box(site, 0.7, 20, 0.7, DARK, -4.6, 10, z);
      for (let y = 3; y < 20; y += 3.4) box(site, 0.6, 0.4, 3.9, RED, -4.6, y, 0);
      for (const y of [8, 14]) box(site, 2.2, 0.35, 0.6, GREY, -3.4, y, 0);
      rocket = new THREE.Group();
      rocket.position.set(0, 1, 0);
      site.add(rocket);
      cyl(rocket, 2.2, 11, GREY, 0, 6.5, 0, 16);
      const band = cyl(rocket, 2.3, 2.6, 0xf5d84a, 0, 9, 0, 16);
      band.material = new THREE.MeshStandardMaterial({ color: 0xf5d84a, transparent: true, opacity: 0.8, roughness: 0.2 });
      cyl(rocket, 2.25, 0.6, RED, 0, 3.2, 0, 16);
      cone(rocket, 2.2, 4.4, GREY, 0, 14.2, 0, 16);
      mesh(rocket, new THREE.SphereGeometry(0.6, 8, 6), 0x3ec1e6, 0, 16.6, 0).material = new THREE.MeshStandardMaterial({ color: 0x3ec1e6, emissive: 0x3ec1e6, emissiveIntensity: 1.2 });
      // Two round windows facing the road, lit from inside.
      const glass = new THREE.MeshStandardMaterial({ color: 0x9fe6ff, emissive: 0x3ec1e6, emissiveIntensity: 0.6 });
      for (const y of [6, 11.6]) {
        const porthole = mesh(rocket, new THREE.CylinderGeometry(0.55, 0.55, 0.2, 12), 0x3ec1e6, 0, y, 2.2);
        porthole.rotation.x = Math.PI / 2;
        porthole.material = glass;
      }
      for (let i = 0; i < 4; i += 1) {
        const a = i * Math.PI / 2 + Math.PI / 4;
        const fin = box(rocket, 0.4, 4, 2.6, i % 2 ? RED : GREY, Math.cos(a) * 2.6, 2.6, Math.sin(a) * 2.6);
        fin.rotation.y = -a + Math.PI / 2;
      }
      cyl(rocket, 1.6, 1, DARK, 0, 0.5, 0, 12);
      // The flame under the nozzle: an orange cone round a yellow-white core, pointing down, hidden until it lights.
      for (const [color, radius, length] of [[0xff7a1a, 1.9, 7], [0xffe27a, 1, 5]]) {
        const geometry = new THREE.ConeGeometry(radius, length, 12).rotateX(Math.PI).translate(0, -length / 2, 0);
        const flame = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }));
        flame.visible = false;
        flame.castShadow = false;
        rocket.add(flame);
        launch.flames.push(flame);
      }
      // In plain metres, because they must reach the road: a stream of fire rolling out of the pad and across the road
      // for the first seconds, and the cloud of smoke and moon dust after it. Each is one instanced mesh (one draw):
      // puffs grow and then shrink away instead of fading, so they can share a material; the fire changes colour
      // puff by puff, yellow to orange to dark red, through the instance colours.
      const puff = new THREE.IcosahedronGeometry(1, 1);
      const cloud = (material, count) => {
        const cloudMesh = new THREE.InstancedMesh(puff, material, count);
        cloudMesh.frustumCulled = false;
        cloudMesh.castShadow = false;
        cloudMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        cloudMesh.visible = false;
        g.add(cloudMesh);
        return cloudMesh;
      };
      launch.fire = cloud(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.68, depthWrite: false }), FIRE_PUFFS);
      for (let i = 0; i < FIRE_PUFFS; i += 1) launch.fire.setColorAt(i, FIRE_HOT);
      launch.dust = cloud(new THREE.MeshLambertMaterial({ color: 0xaeb2ba, transparent: true, opacity: 0.5, depthWrite: false }), DUST_PUFFS);
      kit.dynamic(rocket);
      kit.dynamic(launch.fire);
      kit.dynamic(launch.dust);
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

  let plan = null, planRace, launchAt = null;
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
    // A new race, a new plan: whether the rocket leaves, on which lap, and how far before it the first pilot must be.
    if (race !== planRace) { planRace = race; plan = race ? rocketPlan(race.seed) : null; launchAt = null; }
    if (plan && launchAt === null) {
      const lap = Math.min(plan.lap, currentTrack.laps);
      for (const racer of racers) {
        if (!racer.isPlayer || racer.finished) continue;
        const onLap = Math.floor(racer.progress / currentTrack.length) + 1;
        const before = currentTrack.wrap(launch.distance - racer.progress);
        if (onLap === lap && before <= plan.lead && before > plan.lead - 40) { launchAt = race.time; break; }
      }
    }
    const since = launchAt !== null ? race.time - launchAt : -1;
    // Ignition for two seconds (it shudders on the pad), then the climb; it does not come back in the same race.
    const climb = since > 2 ? 0.5 * 6 * (since - 2) ** 2 : 0;
    const shudder = since > 0 && since < 2.5 ? Math.sin(clock * 60) * 0.03 : 0;
    rocket.position.set(shudder, 1 + Math.min(climb, 900) / ROCKET_SCALE, 0);
    rocket.visible = climb < 900;
    const burning = since > 0 && climb < 900;
    launch.flames.forEach((flame, i) => {
      flame.visible = burning;
      if (burning) flame.scale.set(1, 0.8 + Math.abs(Math.sin(clock * (23 + i * 7))) * 0.5 + Math.min(since, 3) * 0.5, 1);
    });
    // The ground shakes for the pilots near the pad (the renderer reads it through kit.quake): hard while the rocket
    // lights and lifts off, then dying away as it climbs.
    const quake = since > 0 ? Math.min(1, since / 0.6) * Math.max(0, Math.min(1, (9 - since) / 5)) : 0;
    kit.quake(launch.x, launch.z, quake, 150);
    // The cloud: puffs born one after the other at the pad, rolling out in a fan towards the road and along it,
    // growing, then shrinking away. Kept low — the top of the biggest puff stays under eight metres — because the
    // chase camera flies at ~11 m and a puff that reached it once filled the whole screen white. The road runs
    // through a thick, rolling cloud and you can still see where it goes.
    launch.fire.visible = since > 0 && since < FIRE_SPILL + FIRE_LIFE;
    if (launch.fire.visible) poseFire(launch.fire, since);
    launch.dust.visible = since > 0 && since < 26;
    if (launch.dust.visible) poseCloud(launch.dust, DUST_PUFFS, since, 0.4, 0.17, 52, 2.2);
  });
}
