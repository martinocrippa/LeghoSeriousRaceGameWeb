/**
 * The Rainbow Planet (photos pianeta-arcobaleno*.jpg). The ground is the children's baseplate: plates of every colour
 * side by side, with studs. Under the road's first hump stands a little silo whose roof the road runs over; a river
 * winds across the plain and under the little bridge, ending in a pond inside the loop.
 *
 * The monsters are heads with jaws that open and close. Birds of every colour fly out of one monster's mouth, over
 * the road, into the next monster's mouth, which snaps shut on them: three routes round the three monsters, on their
 * own clock. The robot chicken pecks along the verge, the robot monkey flies round the circuit on a hoverboard, the
 * cannon turns and fires confetti, the flag flaps in the wind. The giant statues are drawn by the renderer from the
 * circuit's hazards (they strike the road, so they are gameplay, not scenery).
 */
import * as THREE from 'three';
import { seeded } from '../random.js';

export const streetHouses = 0;
export const RESERVED = { mostro: 30, gallina: 26, cannone: 22, bandiera: 16, cespuglio: 16 };

const PLATES = [0xe5203a, 0xf5c518, 0x8fb39a, 0xd9c08a, 0x1f5fd0, 0x2b2f36, 0xf2f0ea, 0x2f9a55];
const WATER = 0x3fb6f2;

/** The river: across the road at the little bridge, out over the plain one way and into a pond the other. */
const riverCache = new WeakMap();
function riverPath(track) {
  if (riverCache.has(track)) return riverCache.get(track);
  const bridge = track.elevationBumps?.find((bump) => bump.kind === 'fiume');
  if (!bridge) { riverCache.set(track, []); return []; }
  const f = track.frame(bridge.distance);
  const road = track.points(400).filter((p) => Math.abs(track.wrap(p.distance - bridge.distance + track.length / 2) - track.length / 2) > 40);
  const build = (sign) => {
    const path = [];
    for (let s = -46; s <= 230; s += 6) {
      const wiggle = Math.abs(s) < 16 ? 0 : Math.sin(s / 26) * 14 * Math.min(1, (Math.abs(s) - 16) / 30);
      path.push({ x: f.x + f.dz * s * sign + f.dx * wiggle, z: f.z - f.dx * s * sign + f.dz * wiggle });
    }
    return path;
  };
  // The river runs out to the side with room (on a figure of eight the other side is the other strand of road),
  // and the pond at its inner end sits where there is space for it.
  const clearance = (path) => Math.min(...path.map((p) => Math.min(...road.map((q) => Math.hypot(p.x - q.x, p.z - q.z)))));
  const options = [build(1), build(-1)];
  const path = clearance(options[0]) >= clearance(options[1]) ? options[0] : options[1];
  riverCache.set(track, path);
  return path;
}

export function isReserved(track, layout, x, z) {
  return riverPath(track).some((p) => Math.hypot(p.x - x, p.z - z) < 10);
}

export function build(kit, scene, track, layout) {
  const { box, cyl, cone, mesh } = kit;
  const random = seeded(31337);
  const { bounds } = track;

  // The baseplate ground: square plates of every colour, a few with their studs.
  const cell = 18;
  const cols = [];
  for (let z = bounds.minZ - 170; z <= bounds.maxZ + 170; z += cell) for (let x = bounds.minX - 170; x <= bounds.maxX + 170; x += cell) cols.push([x, z]);
  const byColour = PLATES.map(() => []);
  const studs = [];
  for (const [x, z] of cols) {
    const c = Math.floor(random() * PLATES.length);
    byColour[c].push([x, z]);
    if (random() < 0.3) for (const [dx, dz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) studs.push([x + dx, z + dz, c]);
  }
  const plateGeo = new THREE.BoxGeometry(cell - 0.4, 0.12, cell - 0.4);
  const dummy = new THREE.Object3D();
  const plates = new THREE.Group(); plates.name = 'arcobaleno-piastre'; scene.add(plates);
  byColour.forEach((cells, c) => {
    if (!cells.length) return;
    const instanced = new THREE.InstancedMesh(plateGeo, kit.mat(PLATES[c]), cells.length);
    cells.forEach(([x, z], i) => { dummy.position.set(x, 0.06, z); dummy.updateMatrix(); instanced.setMatrixAt(i, dummy.matrix); });
    instanced.receiveShadow = true;
    plates.add(instanced);
  });
  const road = track.points(240);
  const clearOfRoad = ([x, z]) => road.every((p) => Math.hypot(p.x - x, p.z - z) > track.roadWidth / 2 + 3);
  const studList = studs.filter(clearOfRoad);
  const studGeo = new THREE.CylinderGeometry(1.3, 1.3, 0.6, 12);
  PLATES.forEach((colour, c) => {
    const mine = studList.filter((s) => s[2] === c);
    if (!mine.length) return;
    const instanced = new THREE.InstancedMesh(studGeo, kit.mat(colour), mine.length);
    mine.forEach(([x, z], i) => { dummy.position.set(x, 0.4, z); dummy.updateMatrix(); instanced.setMatrixAt(i, dummy.matrix); });
    plates.add(instanced);
  });

  // The silo under the hump: a round tower in rainbow bands, its flat roof just under the road at the top.
  const hump = track.elevationBumps?.find((bump) => bump.kind === 'silos');
  if (hump) {
    const at = hump.distance, top = track.elevation(at);
    const f = track.frame(at);
    const silo = new THREE.Group(); silo.name = 'arcobaleno-silos'; silo.position.set(f.x, 0, f.z); scene.add(silo);
    const bands = [0xe5203a, 0xff7a1a, 0xf5c518, 0x2f9a55, 0x1f5fd0, 0x7a4ad9];
    // The bands run right up under the deck: a wider white cap on top read as a disc holding the road up.
    const band = (top - 0.35) / bands.length;
    bands.forEach((colour, i) => cyl(silo, 7.4, band, colour, 0, band * (i + 0.5), 0, 24));
    for (let i = 0; i < 10; i += 1) box(silo, 1.6, 0.25, 0.4, 0x9aa0a8, 7.7 * Math.cos(2.4), 0.8 + i * 0.8, 7.7 * Math.sin(2.4));   // a ladder
  }

  // The river and its pond.
  const path = riverPath(track);
  const positions = [], indices = [];
  path.forEach((p, i) => {
    const q = path[Math.min(path.length - 1, i + 1)], o = path[Math.max(0, i - 1)];
    const dx = q.x - o.x, dz = q.z - o.z, n = Math.hypot(dx, dz) || 1;
    const w = 4.5;
    positions.push(p.x - (dz / n) * w, 0.16, p.z + (dx / n) * w, p.x + (dz / n) * w, 0.16, p.z - (dx / n) * w);
    if (i < path.length - 1) indices.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  });
  const riverGeo = new THREE.BufferGeometry();
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  riverGeo.setIndex(indices);
  riverGeo.computeVertexNormals();
  const water = new THREE.MeshStandardMaterial({ color: WATER, roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide, emissive: 0x0d4a7a, emissiveIntensity: 0.3 });
  const river = new THREE.Mesh(riverGeo, water); river.name = 'arcobaleno-fiume'; river.receiveShadow = true; scene.add(river);
  const pond = new THREE.Mesh(new THREE.CircleGeometry(13, 24), water);
  pond.rotation.x = -Math.PI / 2; pond.position.set(path[0].x, 0.17, path[0].z); scene.add(pond);

  const monsters = [];
  let chicken = null, cannon = null, pennant = null;
  const monsterColours = [[0x1f5fd0, 0x2b2f36], [0x3ec1e6, 0xe5203a], [0x7a4ad9, 0xf5c518], [0x2f9a55, 0xe5203a], [0xf5c518, 0x1f5fd0]];
  const builders = {
    // A monster head (photo pianeta-arcobaleno-mostro): a big block head with two round white eyes, a red tongue
    // and teeth, and a jaw on a hinge that opens and shuts. The mouth faces the road.
    mostro(root) {
      const [skin, trim] = monsterColours[monsters.length % monsterColours.length];
      // Half as big again as the first version: from the chase camera they were heads, now they are monsters.
      const g = new THREE.Group(); g.scale.setScalar(1.5); g.position.z = -6; root.add(g);
      box(g, 4, 4, 4, trim, 0, 2, -2);
      box(g, 10, 5, 8, skin, 0, 8.5, -2);                    // the top of the head
      box(g, 10.2, 1, 8.2, trim, 0, 11.2, -2);
      for (const side of [-1, 1]) {
        mesh(g, new THREE.SphereGeometry(1.6, 12, 10), 0xf8f8f4, side * 2.4, 11.6, 1.2);
        mesh(g, new THREE.SphereGeometry(0.7, 10, 8), 0x15161c, side * 2.4, 11.8, 2.5);
      }
      for (let i = 0; i < 5; i += 1) cone(g, 0.45, 1.2, 0xf8f8f4, -3.2 + i * 1.6, 5.6, 1.6, 6).rotation.x = Math.PI;
      const jaw = new THREE.Group();
      jaw.position.set(0, 6, -5);
      g.add(jaw);
      box(jaw, 10, 2.2, 8, skin, 0, -1.1, 4);
      box(jaw, 6, 0.4, 5, 0xe5203a, 0, 0.2, 4.2);              // the tongue
      for (let i = 0; i < 4; i += 1) cone(jaw, 0.45, 1.2, 0xf8f8f4, -2.4 + i * 1.6, 0.6, 7.4, 6);
      kit.dynamic(jaw);
      monsters.push({ jaw, phase: monsters.length * 1.7 });
    },
    // The robot chicken (left of the photo): grey blocks, a glowing blue eye, a red comb and wattle, red feet. It
    // walks up and down the verge pecking; its charging post stays put.
    gallina(g) {
      box(g, 2, 6, 2, 0x5d636c, -14, 3, -6);
      cyl(g, 1.2, 0.6, 0x3ec1e6, -14, 6.3, -6, 10);
      chicken = new THREE.Group();
      chicken.position.set(0, 0, 10);
      g.add(chicken);
      for (const side of [-1, 1]) {
        box(chicken, 0.4, 2.6, 0.4, 0x9aa0a8, side * 0.8, 1.3, 0);
        box(chicken, 1.2, 0.3, 1.6, 0xe5203a, side * 0.8, 0.15, 0.4);
      }
      box(chicken, 3, 2.4, 4, 0xb3b7bc, 0, 3.6, 0);
      box(chicken, 0.4, 1.6, 2.6, 0x9aa0a8, -1.7, 3.8, -0.2);
      box(chicken, 0.4, 1.6, 2.6, 0x9aa0a8, 1.7, 3.8, -0.2);
      box(chicken, 2.2, 1.6, 0.6, 0x5d636c, 0, 4.6, -2.2);   // tail
      const head = new THREE.Group(); head.position.set(0, 4.6, 1.8); chicken.add(head);
      box(head, 1.8, 1.8, 1.8, 0xc9cdd1, 0, 1.2, 0.3);
      for (const side of [-1, 1]) mesh(head, new THREE.SphereGeometry(0.32, 8, 6), 0x3ec1e6, side * 0.92, 1.5, 0.6).material = new THREE.MeshStandardMaterial({ color: 0x3ec1e6, emissive: 0x3ec1e6, emissiveIntensity: 1 });
      box(head, 0.5, 0.7, 1.2, 0xe5203a, 0, 2.4, 0.2);
      cone(head, 0.35, 1, 0xf5a623, 0, 1.1, 1.6, 6).rotation.x = Math.PI / 2;
      box(head, 0.4, 0.7, 0.3, 0xe5203a, 0, 0.4, 1.2);
      chicken.userData.head = head;
      kit.dynamic(chicken);
    },
    // The cannon (photo pianeta-arcobaleno-cannone): a yellow and red block with a grey barrel pointing up, a black
    // dish, a purple arch and a light blue panel. It turns round and now and then fires confetti.
    cannone(g) {
      box(g, 7, 1, 7, 0x2b2f36, 0, 0.5, -4);
      const arch = mesh(g, new THREE.TorusGeometry(2.6, 0.7, 6, 14, Math.PI), 0x7a4ad9, 3.4, 1, -4);
      arch.rotation.y = Math.PI / 2;
      box(g, 0.4, 3, 2.6, 0x8fd6e8, -3.6, 2.5, -2.6);
      cannon = new THREE.Group(); cannon.position.set(0, 1, -4); g.add(cannon);
      box(cannon, 3.4, 3, 3.4, 0xf5c518, 0, 1.5, 0);
      box(cannon, 3.5, 1.2, 3.5, 0xe5203a, 0, 3.4, 0);
      const barrel = cyl(cannon, 1, 6, 0x9aa0a8, 0, 6, 1.4, 12);
      barrel.rotation.x = 0.5;
      const dish = mesh(cannon, new THREE.CylinderGeometry(2.2, 0.6, 0.6, 16), 0x15161c, -2.6, 4.6, -1);
      dish.rotation.z = 0.9;
      kit.dynamic(cannon);
    },
    // The flag on its pole: a red pennant with two tails, flapping in the wind.
    bandiera(g) {
      cyl(g, 0.3, 14, 0x2b2f36, 0, 7, -2, 8);
      mesh(g, new THREE.SphereGeometry(0.6, 8, 6), 0xf2f0ea, 0, 14.3, -2);
      pennant = new THREE.Group(); pennant.position.set(0, 12, -2); g.add(pennant);
      box(pennant, 0.15, 2.6, 4, 0xe5203a, 0, 0, 2);
      for (const dy of [-0.8, 0.8]) box(pennant, 0.15, 0.9, 2.6, 0xe5203a, 0, dy, 5.2);
      kit.dynamic(pennant);
    },
    // The prickly bush of the photo.
    cespuglio(g) {
      const r = seeded(77);
      for (let i = 0; i < 26; i += 1) {
        const spike = cone(g, 0.35, 4 + r() * 3, i % 3 ? 0x2f9a55 : 0x45c463, (r() - 0.5) * 3, 2.5, -3 + (r() - 0.5) * 3, 5);
        spike.rotation.set((r() - 0.5) * 1.2, 0, (r() - 0.5) * 1.2);
      }
    },
  };
  for (const item of layout.landmarks) kit.placeLandmark(item, builders[item.kind] || kit.builders[item.kind]);

  // The birds that fly from one monster's mouth to the next.
  const BIRD_COLOURS = [[0xff3b8d, 0x3ec1e6], [0xffd400, 0x9b4dff], [0x2fe07a, 0xff7a1a], [0x3e7bff, 0xffe14a], [0xff5a1f, 0x2fd6c8], [0xb04dff, 0xffd400]];
  const flock = new THREE.Group(); flock.name = 'arcobaleno-uccelli'; scene.add(flock);
  const ROUTE_TIME = 7;
  const routes = [];
  if (monsters.length >= 2) {
    for (let i = 0; i < monsters.length * 2; i += 1) {
      const [bodyHex, wingHex] = BIRD_COLOURS[i % BIRD_COLOURS.length];
      const bird = new THREE.Group();
      const body = mesh(bird, new THREE.SphereGeometry(0.9, 10, 8), bodyHex, 0, 0, 0);
      body.scale.set(0.9, 0.9, 1.3);
      cone(bird, 0.2, 0.7, 0xff9a1a, 0, 0.1, 1.3, 6).rotation.x = Math.PI / 2;
      const wings = [-1, 1].map((side) => { const wing = box(bird, 1.8, 0.15, 1.1, wingHex, side * 1.3, 0.2, 0); return { wing, side }; });
      bird.visible = false;
      flock.add(bird);
      kit.dynamic(bird);
      routes.push({ bird, wings, from: monsters[i % monsters.length], to: monsters[(i + 1) % monsters.length], offset: i * (ROUTE_TIME / (monsters.length * 2)) * 2.1 });
    }
  }

  // Rainbow arches over the road: seven bands, legs well off the tarmac, the top high above the chase camera.
  const arches = new THREE.Group(); arches.name = 'arcobaleno-archi'; scene.add(arches);
  const ARCH_COLOURS = [0xe5203a, 0xff7a1a, 0xf5c518, 0x2f9a55, 0x3ec1e6, 0x1f5fd0, 0x7a4ad9];
  for (const at of [40, 250, 560]) {
    const f = track.frame(at);
    const arch = new THREE.Group();
    arch.position.set(f.x, kit.groundAt(f.x, f.z), f.z);
    arch.rotation.y = Math.atan2(f.dx, f.dz);
    ARCH_COLOURS.forEach((colour, i) => {
      const bandMesh = mesh(arch, new THREE.TorusGeometry(22 - i * 0.9, 0.48, 6, 28, Math.PI), colour, 0, 0, 0);
      bandMesh.castShadow = false;
    });
    arches.add(arch);
  }

  // Brick towers all around the plain: giant 2x4 bricks stacked crosswise, in every colour, some very tall.
  const towers = new THREE.Group(); towers.name = 'arcobaleno-torri'; scene.add(towers);
  const towerRandom = seeded(4711);
  const spots = [];
  for (let tries = 0; tries < 400 && spots.length < 30; tries += 1) {
    const x = bounds.minX - 110 + towerRandom() * (bounds.maxX - bounds.minX + 220);
    const z = bounds.minZ - 110 + towerRandom() * (bounds.maxZ - bounds.minZ + 220);
    if (road.some((p) => Math.hypot(p.x - x, p.z - z) < track.roadWidth / 2 + 16)) continue;
    if (layout.landmarks.some((l) => Math.hypot(l.x - x, l.z - z) < (RESERVED[l.kind] || 23) + 8)) continue;
    if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 22)) continue;
    if (isReserved(track, layout, x, z)) continue;
    spots.push({ x, z });
  }
  for (const { x, z } of spots) {
    const layers = 2 + Math.floor(towerRandom() * 7);
    const y0 = kit.groundAt(x, z);
    for (let i = 0; i < layers; i += 1) {
      const colour = PLATES[Math.floor(towerRandom() * PLATES.length)];
      const across = i % 2 === 0;
      box(towers, across ? 9 : 4.5, 3.4, across ? 4.5 : 9, colour, x, y0 + 1.7 + i * 3.4, z);
      if (i === layers - 1) for (const [dx, dz] of across ? [[-2.25, -1.1], [2.25, -1.1], [-2.25, 1.1], [2.25, 1.1]] : [[-1.1, -2.25], [1.1, -2.25], [-1.1, 2.25], [1.1, 2.25]]) {
        cyl(towers, 1.05, 0.9, colour, x + dx, y0 + 3.4 * layers + 0.45, z + dz, 12);
      }
    }
  }

  // The robot monkey on its hoverboard, flying round over the circuit (left of the photo, with the curly tail).
  const monkey = new THREE.Group(); monkey.name = 'arcobaleno-scimmia'; scene.add(monkey);
  box(monkey, 2.4, 0.4, 5, 0x7a4ad9, 0, 0, 0);
  const glow = mesh(monkey, new THREE.BoxGeometry(2, 0.12, 4.4), 0x3ec1e6, 0, -0.26, 0);
  glow.material = new THREE.MeshStandardMaterial({ color: 0x3ec1e6, emissive: 0x3ec1e6, emissiveIntensity: 1.4 });
  for (const side of [-1, 1]) { box(monkey, 0.8, 0.4, 1.2, 0xf5c518, side * 0.7, 0.4, 0); box(monkey, 0.5, 1.8, 0.5, 0x9aa0a8, side * 0.7, 1.4, 0); }
  box(monkey, 2.2, 2, 1.4, 0xb3b7bc, 0, 3.2, 0);
  for (const side of [-1, 1]) {
    const arm = box(monkey, 0.45, 2, 0.45, 0x9aa0a8, side * 1.4, 3.4, 0);
    arm.rotation.z = side * 0.9;
    box(monkey, 0.7, 0.7, 0.7, 0xe5203a, side * 2.2, 4.1, 0);
    mesh(monkey, new THREE.SphereGeometry(0.5, 8, 6), 0x9aa0a8, side * 0.9, 5.2, 0);   // ears
  }
  box(monkey, 1.6, 1.4, 1.4, 0xc9cdd1, 0, 4.9, 0.1);
  for (const side of [-1, 1]) mesh(monkey, new THREE.SphereGeometry(0.2, 6, 5), 0x15161c, side * 0.4, 5.1, 0.8);
  const tail = mesh(monkey, new THREE.TorusGeometry(1, 0.18, 5, 12, Math.PI * 1.4), 0x6b3a22, 0, 3.4, -1.4);
  tail.rotation.y = Math.PI / 2;
  kit.dynamic(monkey);
  const cx = (bounds.minX + bounds.maxX) / 2, cz = (bounds.minZ + bounds.maxZ) / 2;
  const rx = (bounds.maxX - bounds.minX) / 2 + 10, rz = (bounds.maxZ - bounds.minZ) / 2 + 6;

  // Confetti out of the cannon, every so often.
  const confetti = new THREE.Group(); confetti.name = 'arcobaleno-coriandoli'; scene.add(confetti);
  const bits = [];
  for (let i = 0; i < 18; i += 1) {
    const bit = mesh(confetti, new THREE.BoxGeometry(0.6, 0.6, 0.1), PLATES[i % PLATES.length], 0, -50, 0);
    bit.castShadow = false;
    bits.push({ bit, vx: Math.cos(i * 2.4) * 3, vz: Math.sin(i * 2.4) * 3, vy: 14 + (i % 5) * 1.6 });
  }
  kit.dynamic(confetti);
  const muzzle = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(), mid = new THREE.Vector3();
  const CONFETTI_EVERY = 9;

  const open = new Map();
  kit.animate((clock) => {
    // Jaws: a lazy chomp all the time, wide open when a bird is about to fly out or about to fly in, and snapped
    // shut the moment one arrives. One map, refilled every frame.
    for (const m of monsters) open.set(m, 0.12 + Math.max(0, Math.sin(clock * 1.3 + m.phase)) * 0.18);
    for (const route of routes) {
      const p = (((clock + route.offset) % ROUTE_TIME) + ROUTE_TIME) % ROUTE_TIME / ROUTE_TIME;
      if (p < 0.18) open.set(route.from, Math.max(open.get(route.from), 0.75 * Math.sin((p / 0.18) * Math.PI)));
      if (p > 0.6 && p < 0.76) open.set(route.to, Math.max(open.get(route.to), 0.8));
      const flying = p >= 0.1 && p <= 0.76;
      route.bird.visible = flying;
      if (!flying) continue;
      route.from.jaw.getWorldPosition(from); route.to.jaw.getWorldPosition(to);
      from.y += 1; to.y += 1;
      const k = (p - 0.1) / 0.66;
      mid.lerpVectors(from, to, 0.5); mid.y += 16;
      // A curve over the road: from mouth to mouth through a point high in the middle.
      route.bird.position.set(
        (1 - k) ** 2 * from.x + 2 * (1 - k) * k * mid.x + k ** 2 * to.x,
        (1 - k) ** 2 * from.y + 2 * (1 - k) * k * mid.y + k ** 2 * to.y,
        (1 - k) ** 2 * from.z + 2 * (1 - k) * k * mid.z + k ** 2 * to.z);
      route.bird.lookAt(to.x, route.bird.position.y, to.z);
      for (const { wing, side } of route.wings) wing.rotation.z = side * Math.sin(clock * 16 + route.offset) * 0.7;
    }
    for (const m of monsters) m.jaw.rotation.x = open.get(m);

    if (chicken) {
      // Up and down the verge, turning at each end, pecking every few steps.
      const walk = Math.sin(clock * 0.25);
      chicken.position.x = walk * 12;
      chicken.rotation.y = Math.cos(clock * 0.25) > 0 ? Math.PI / 2 : -Math.PI / 2;
      chicken.position.y = Math.abs(Math.sin(clock * 5)) * 0.25;
      chicken.userData.head.rotation.x = Math.max(0, Math.sin(clock * 2.2)) ** 6 * 0.9;
    }
    if (pennant) pennant.rotation.y = Math.sin(clock * 3.1) * 0.35 + Math.sin(clock * 7.3) * 0.12;
    if (cannon) cannon.rotation.y = clock * 0.35;

    // The monkey: an oval round the circuit, swooping up and down, leaning into the turn.
    const a = clock * 0.16;
    monkey.position.set(cx + Math.cos(a) * rx, 17 + Math.sin(clock * 0.9) * 3, cz + Math.sin(a) * rz);
    monkey.rotation.set(0, Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz), -0.35);

    // Confetti: out of the barrel, up, and down again over a couple of seconds.
    const since = clock % CONFETTI_EVERY;
    confetti.visible = since < 2.6 && !!cannon;
    if (confetti.visible) {
      cannon.localToWorld(muzzle.set(0, 9, 3));
      for (const { bit, vx, vz, vy } of bits) {
        bit.position.set(muzzle.x + vx * since, muzzle.y + vy * since - 9 * since * since, muzzle.z + vz * since);
        bit.rotation.set(since * 9 + vx, since * 7, 0);
      }
    }
  });
}
