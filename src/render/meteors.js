/**
 * GameRenderer methods. The asteroids of the Moon (track.meteors, see meteors.js), drawn from the race's own list:
 * the glowing target on the road, the rock falling out of the sky with its fiery tail, the explosion and the scorch.
 * Nothing here decides anything — where, when and who is hit all come from race.js — and nothing is random: the bricks
 * of the explosion fly along a fixed table, so a replay shows the same blast.
 *
 * Cheap on purpose (the Raspberry Pi): a pool of POOL slots built once with the world, sharing geometries and
 * materials; the bricks and the smoke are one instanced mesh each; a frame only moves and fades what is there.
 */
import * as THREE from 'three';
import { METEOR_BOOM, METEOR_SCORCH, meteorPhase } from '../meteors.js';
import { seeded } from '../random.js';
import { ROAD_Y, worldPoint, alignToRoad } from './common.js';

/** Two can be alive at once (a scorch fades in 6 s, the next one comes after 8 at the earliest); three to be safe. */
const POOL = 3;
const BRICKS = 18, PUFFS = 7;
/** Where the rock starts: this far ahead along the road and this high, so it comes down in front of the camera. */
// Low and from the side: the chase camera looks down at the road and sees only a few metres above the horizon, and
// the mirror covers the middle of the sky. Coming in like this the rock streaks across the open sky beside it.
const SKY_AHEAD = 110, SKY_UP = 24, SKY_SIDE = 70;
const SPIKES = 8;
const BRICK_GRAVITY = 10;   // the Moon's: the bricks hang in the air a little
const _matrix = new THREE.Matrix4(), _quat = new THREE.Quaternion(), _scale = new THREE.Vector3(), _spot = new THREE.Vector3(), _axis = new THREE.Vector3();
const _euler = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0);

export const meteorsMethods = {
  buildMeteors(track) {
    this.world.userData.meteors = null;
    if (!track.meteors) return;
    const basic = (color, opacity, extra = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, ...extra });
    const geo = {
      ring: new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2),
      inner: new THREE.RingGeometry(0.42, 0.5, 32).rotateX(-Math.PI / 2),
      disc: new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2),
      rock: new THREE.IcosahedronGeometry(2.1, 0),
      glow: new THREE.SphereGeometry(1, 12, 8),
      // The tail lies along +y from the rock, wide at the rock and thinning away.
      tail: new THREE.ConeGeometry(2.1, 26, 10, 1, true).translate(0, 13, 0),
      // A cartoon star of fire: spikes along +z, wide at the centre and pointed at the tip.
      spike: new THREE.ConeGeometry(1, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5),
      brick: new THREE.BoxGeometry(0.8, 0.42, 0.55),
      puff: new THREE.IcosahedronGeometry(1, 1),
    };
    const rockMaterial = new THREE.MeshStandardMaterial({ color: 0x5a3a2a, emissive: 0xff5a10, emissiveIntensity: 0.55, roughness: 0.9, flatShading: true });
    const brickMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    const brickColors = [0x9aa0a8, 0x5d636c, 0xff7a1a, 0xd8262c, 0xc4c8ce, 0xffc21a].map((hex) => new THREE.Color(hex));
    const slots = [];
    for (let s = 0; s < POOL; s += 1) {
      const group = new THREE.Group();
      group.name = `meteor-${s}`;
      group.visible = false;
      // On the road: the target and the scorch, turned to lie on the tarmac.
      const spot = new THREE.Group();
      const ring = new THREE.Mesh(geo.ring, basic(0xff3a1a, 0.95));
      const inner = new THREE.Mesh(geo.inner, basic(0xffd21a, 0.9));
      const fill = new THREE.Mesh(geo.disc, basic(0xff5a1a, 0.3));
      const scorch = new THREE.Mesh(geo.disc, basic(0x17171b, 0.8));
      const embers = new THREE.Mesh(geo.ring, basic(0xff8a1a, 0.9));
      ring.position.y = 0.06; inner.position.y = 0.07; fill.position.y = 0.05; scorch.position.y = 0.04; embers.position.y = 0.055;
      spot.add(fill, ring, inner, scorch, embers);
      // The rock, its glow and its tail.
      const rock = new THREE.Group();
      const stone = new THREE.Mesh(geo.rock, rockMaterial);
      rock.add(stone);
      const glow = new THREE.Mesh(geo.glow, basic(0xffa21e, 0.45));
      glow.scale.setScalar(3.4);
      const tail = new THREE.Mesh(geo.tail, basic(0xff7a1a, 0.55, { side: THREE.DoubleSide }));
      const tailCore = new THREE.Mesh(geo.tail, basic(0xffe08a, 0.7, { side: THREE.DoubleSide }));
      tailCore.scale.set(0.45, 0.8, 0.45);
      rock.add(glow, tail, tailCore);
      // The explosion: a white-hot core in an orange fireball, a ring of fire running out over the ground, bricks
      // and a little dark smoke.
      const core = new THREE.Mesh(geo.glow, basic(0xfff4c0, 1));
      const fireball = new THREE.Mesh(geo.glow, basic(0xff8a1a, 0.9));
      const star = new THREE.Group();
      const spikeMaterial = basic(0xffd23a, 0.95);
      for (let i = 0; i < SPIKES; i += 1) {
        const spike = new THREE.Mesh(geo.spike, spikeMaterial);
        spike.rotation.set(-0.35 - (i % 2) * 0.35, (i / SPIKES) * Math.PI * 2, 0, 'YXZ');
        spike.castShadow = false;
        star.add(spike);
      }
      const shock = new THREE.Mesh(geo.ring, basic(0xffb03a, 0.9));
      const bricks = new THREE.InstancedMesh(geo.brick, brickMaterial, BRICKS);
      const puffs = new THREE.InstancedMesh(geo.puff, basic(0x6b7080, 0.45), PUFFS);
      for (const object of [bricks, puffs]) { object.frustumCulled = false; object.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
      for (let i = 0; i < BRICKS; i += 1) bricks.setColorAt(i, brickColors[(i + s) % brickColors.length]);
      group.add(spot, rock, core, fireball, star, shock, bricks, puffs);
      for (const object of [ring, inner, fill, scorch, embers, glow, tail, tailCore, core, fireball, shock]) object.castShadow = object.receiveShadow = false;
      bricks.castShadow = true;
      // A fixed flight for every brick and puff of this slot: out in all directions, some high, some skimming.
      const random = seeded(9001 + s * 77);
      random(); random();
      const flights = Array.from({ length: BRICKS }, () => {
        const a = random() * Math.PI * 2, out = 4 + random() * 7;
        // Never higher than ~4 m: the chase camera flies at ~11 m and a brick at its height fills the screen.
        return { vx: Math.cos(a) * out, vz: Math.sin(a) * out, vy: 4 + random() * 5, spin: 4 + random() * 10, ax: random() * 3, size: 0.6 + random() * 0.6 };
      });
      const drift = Array.from({ length: PUFFS }, (_, i) => {
        const a = (i / PUFFS) * Math.PI * 2 + random();
        return { x: Math.cos(a), z: Math.sin(a), rise: 0.8 + random(), size: 0.9 + random() * 0.7 };
      });
      group.traverse((child) => { child.userData.dynamic = true; });
      this.world.add(group);
      slots.push({ group, spot, ring, inner, fill, scorch, embers, rock, stone, tail, tailCore, glow, core, fireball, star, shock, bricks, puffs, flights, drift,
        meteorId: null, from: new THREE.Vector3(), to: new THREE.Vector3(), down: new THREE.Vector3() });
    }
    this.world.userData.meteors = slots;
  },

  /** Puts every asteroid of `race` where its phase says; with no race (menus) the pool is hidden. */
  updateMeteors(race) {
    const slots = this.world?.userData.meteors;
    if (!slots) return;
    for (const slot of slots) slot.group.visible = false;
    if (!race?.meteors?.length) return;
    for (const meteor of race.meteors) {
      const slot = slots[meteor.index % POOL];
      const phase = meteorPhase(meteor, race.time);
      if (phase.state === 'waiting' || phase.state === 'gone') continue;
      if (slot.meteorId !== meteor.id) this.placeMeteor(slot, meteor);
      slot.group.visible = true;
      this.poseMeteor(slot, meteor, phase, race.time);
    }
  },

  /** Once per asteroid: where its spot is, and the line it falls along. */
  placeMeteor(slot, meteor) {
    const track = this.track;
    slot.meteorId = meteor.id;
    worldPoint(track, meteor.distance, meteor.lane, ROAD_Y, slot.to);
    slot.spot.position.copy(slot.to);
    alignToRoad(slot.spot, track, meteor.distance, meteor.lane);
    // From high up and well ahead — straight on along the road's direction at the spot, not round the next bend, so
    // it stays in front of the camera — and out to the side the spot is on: it comes down towards the cars.
    const side = meteor.lane >= 0 ? 1 : -1;
    const frame = track.frame(meteor.distance);
    slot.from.set(slot.to.x + frame.dx * SKY_AHEAD + frame.dz * side * SKY_SIDE, slot.to.y + SKY_UP, slot.to.z + frame.dz * SKY_AHEAD - frame.dx * side * SKY_SIDE);
    slot.down.subVectors(slot.to, slot.from).normalize();
    // The tail points back up the line it came down.
    _axis.copy(slot.down).negate();
    slot.tail.quaternion.setFromUnitVectors(UP, _axis);
    slot.tailCore.quaternion.copy(slot.tail.quaternion);
    slot.bricks.position.copy(slot.to);
    slot.puffs.position.copy(slot.to);
    slot.core.position.copy(slot.to);
    slot.fireball.position.copy(slot.to);
    slot.star.position.copy(slot.to);
    slot.shock.position.copy(slot.to);
    slot.shock.position.y += 0.1;
  },

  poseMeteor(slot, meteor, phase, time) {
    const r = meteor.radius;
    const warning = phase.state === 'warning';
    // The target: grows out to the full blast in the first second, then pulses faster and faster until the hit.
    slot.ring.visible = slot.inner.visible = slot.fill.visible = warning;
    if (warning) {
      const k = phase.fall;
      const grow = Math.min(1, 0.35 + k * 1.1);
      const beat = 0.5 + 0.5 * Math.sin(time * (8 + k * 22));
      slot.ring.scale.setScalar(r * grow);
      slot.inner.scale.setScalar(r * grow * (0.9 + beat * 0.25));
      slot.fill.scale.setScalar(r * grow);
      slot.ring.material.opacity = 0.75 + beat * 0.25;
      slot.fill.material.opacity = 0.18 + k * 0.3 + beat * 0.08;
      slot.inner.rotation.y = time * 2;
    }
    // The rock: falls faster and faster (k²) and grows a longer tail as it comes.
    slot.rock.visible = warning;
    if (warning) {
      const k = phase.fall * (0.55 + 0.45 * phase.fall);   // speeding up as it comes
      slot.rock.position.lerpVectors(slot.from, slot.to, k);
      slot.stone.rotation.set(time * 3.1, time * 2.3, 0);
      const tailLength = 0.7 + phase.fall * 0.9;
      slot.tail.scale.set(1, tailLength, 1);
      slot.tailCore.scale.set(0.45, tailLength * 0.8, 0.45);
      slot.glow.material.opacity = 0.35 + Math.abs(Math.sin(time * 17)) * 0.2;
    }
    // The blast.
    const booming = phase.state === 'boom';
    slot.core.visible = slot.fireball.visible = slot.shock.visible = booming;
    slot.star.visible = booming && phase.boom < 0.45;
    if (booming) {
      const b = phase.boom;
      // A white-hot flash, a star of fire shooting out to the edge of the blast, then a fireball that rises and thins.
      slot.core.scale.setScalar(2 + Math.min(1, b * 5) * r * 0.9);
      slot.core.material.opacity = Math.max(0, 1 - b * 2.2);
      // No wider than the blast and gone within the second: a pilot caught in it has the camera right above, and a
      // fireball that reached it tinted the whole screen orange.
      slot.fireball.scale.set(1, 0.8, 1).multiplyScalar(1.5 + Math.sqrt(b) * r * 0.75);
      slot.fireball.position.y = slot.to.y + b * 2;
      slot.fireball.material.opacity = 0.9 * (1 - b) ** 1.5;
      if (slot.star.visible) {
        const reach = r * 1.7 * Math.min(1, b * 6);
        const width = 1.3 * (1 - b / 0.45) + 0.2;
        for (const spike of slot.star.children) spike.scale.set(width, width, reach);
        slot.star.rotation.y = meteor.index;
      }
      slot.shock.scale.setScalar(0.5 + b * r * 2.2);
      slot.shock.material.opacity = 0.9 * (1 - b);
    }
    // Bricks fly for the whole of the scorch's first seconds, bounce once and lie there; the smoke rises and thins.
    const since = time - meteor.at;
    const flying = since >= 0 && since < 3.2;
    slot.bricks.visible = flying;
    if (flying) {
      const shrink = since > 2.6 ? Math.max(0, (3.2 - since) / 0.6) : 1;
      slot.flights.forEach((f, i) => {
        let y = f.vy * since - 0.5 * BRICK_GRAVITY * since * since;
        let t = since;
        const land = (2 * f.vy) / BRICK_GRAVITY;
        if (y < 0) { y = 0; t = land; }   // on the ground: stays where it fell
        _spot.set(f.vx * t, 0.25 + y, f.vz * t);
        _quat.setFromEuler(_euler.set(f.spin * t, f.ax + f.spin * 0.6 * t, 0));
        _scale.setScalar(f.size * shrink);
        _matrix.compose(_spot, _quat, _scale);
        slot.bricks.setMatrixAt(i, _matrix);
      });
      slot.bricks.instanceMatrix.needsUpdate = true;
    }
    const smoking = since >= 0 && since < 2.6;
    slot.puffs.visible = smoking;
    if (smoking) {
      const k = since / 2.6;
      _quat.identity();
      slot.drift.forEach((d, i) => {
        const out = 1.2 + Math.sqrt(k) * r * 0.9;
        _spot.set(d.x * out, 0.8 + d.rise * k * 2, d.z * out);
        _scale.setScalar(d.size * (0.8 + k * 1.2));
        _matrix.compose(_spot, _quat, _scale);
        slot.puffs.setMatrixAt(i, _matrix);
      });
      slot.puffs.instanceMatrix.needsUpdate = true;
      slot.puffs.material.opacity = 0.45 * (1 - k);
    }
    // The scorch: a dark patch with a ring of embers that cools first.
    const scorched = since >= 0.3 && since < METEOR_SCORCH;
    slot.scorch.visible = scorched;
    slot.embers.visible = scorched && since < 2.5;
    if (scorched) {
      slot.scorch.scale.setScalar(r * 0.8 * Math.min(1, 0.4 + since / METEOR_BOOM));
      slot.scorch.material.opacity = 0.8 * Math.min(1, (METEOR_SCORCH - since) / 2);
      slot.embers.scale.setScalar(r * 0.78);
      slot.embers.material.opacity = 0.9 * Math.max(0, 1 - since / 2.5) * (0.75 + 0.25 * Math.sin(time * 19));
    }
  },
};
