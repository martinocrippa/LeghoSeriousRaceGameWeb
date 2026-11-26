import { boxRow, ramp, pad } from '../track-helpers.js';

/**
 * The Rainbow Planet (photos pianeta-arcobaleno*.jpg): a ground of plates in every colour, a blue sky with few
 * clouds and a lot of wind. The road climbs over the roof of a little silo and down the other side like a small
 * mountain, and crosses a river on a little bridge. Monster heads open and close their mouths, and out of them fly
 * birds of every colour that the other monsters gobble up — some cross the road low enough to land on your car.
 * A robot chicken pecks along the verge, a robot monkey flies round on a hoverboard, and three giant statues — the
 * skeleton with the halberd, the knight with the spear, the prisoner with the ball and chain — strike across half
 * the road on their own beat (hazards.js).
 * Clockwise loop: negative lanes face the interior.
 */
export const ARCOBALENO_TRACK = {
  id: 'arcobaleno', name: 'Il Pianeta Arcobaleno', tagline: 'Mostri, uccelli colorati e statue giganti',
  description: 'Un pianeta tutto a mattoncini colorati, con tanto vento. Si sale sul tetto del silos e si scende come da una montagnetta, si passa il fiume sul ponticello. Le bocche dei mostri si aprono e chiudono: ne escono uccelli di tutti i colori e gli altri mostri se li mangiano! La gallina robot becca lungo la strada, la scimmia robot vola sull’hoverboard e le statue giganti dello scheletro, del cavaliere e del carcerato menano colpi sulla strada: guarda la macchia arancione e passa dall’altra parte!',
  length: 800, roadWidth: 14, laps: 2,
  controlPoints: [[-140, -50], [-60, -82], [30, -70], [110, -88], [165, -35], [155, 38], [95, 72], [25, 52], [-45, 82], [-118, 72], [-168, 18]],
  ramps: [ramp('ramp-1', 40), ramp('ramp-2', 470)],
  boosts: [pad('pad-1', 20, 0), pad('pad-2', 300, -3.7), pad('pad-3', 590, 3.7), pad('pad-4', 705, 0)],
  boxes: [...boxRow('a', 100), ...boxRow('b', 200), ...boxRow('c', 330), ...boxRow('d', 530), ...boxRow('e', 615), ...boxRow('f', 765)],
  // Up onto the silo roof and down again (the silo itself is drawn under the deck), and the bridge over the river.
  elevation: [{ distance: 250, length: 110, height: 9, bridge: true }, { distance: 560, length: 70, height: 4.5, bridge: true }],
  hazards: [
    { id: 'scheletro', kind: 'halberd', distance: 140, side: 1 },
    { id: 'cavaliere', kind: 'spear', distance: 420, side: -1, offset: 1.3 },
    { id: 'carcerato', kind: 'ball', distance: 680, side: 1, offset: 2.1 },
  ],
  critters: [
    { id: 'uccello-1', kind: 'bird', distance: 180, offset: 0 },
    { id: 'uccello-2', kind: 'bird', distance: 440, offset: 1.5 },
    { id: 'uccello-3', kind: 'bird', distance: 735, offset: 3 },
  ],
  landmarks: [
    { kind: 'bandiera', name: 'IL PIANETA ARCOBALENO', distance: 8, lane: -26 },
    { kind: 'mostro', name: 'IL MOSTRO BLU', distance: 90, lane: -30 },
    { kind: 'gallina', name: 'LA GALLINA ROBOT', distance: 225, lane: -34 },
    { kind: 'mostro', name: 'IL MOSTRO LINGUACCIA', distance: 360, lane: 32 },
    { kind: 'cannone', name: 'IL CANNONE ARCOBALENO', distance: 500, lane: 30 },
    { kind: 'mostro', name: 'IL MOSTRO GOLOSO', distance: 640, lane: -30 },
    { kind: 'cespuglio', name: 'IL CESPUGLIO PUNGENTE', distance: 765, lane: -27 },
  ],
  theme: {
    local: 'arcobaleno', wind: 0.95, cloudCount: 5, sky: 0x4fc3ff, fog: 0xa9e2ff, fogNear: 180, fogFar: 560,
    ground: 0xd9c08a, road: 0x4a4e58, shoulder: 0xf2f0ea, curb: [0xe5203a, 0xf5c518], stripe: 0xf2f0ea,
    hills: [], trees: { trunk: 0x2f6b3a, crown: 0x2fa34f, top: 0x45c463, hue: 0.33, count: 30 },
    bricks: [0xe5203a, 0xf5c518, 0x1f5fd0, 0x2f9a55], flags: [0xe5203a, 0x1f5fd0], clouds: true,
    light: { hemiSky: 0xeaf8ff, hemiGround: 0x9a8a5a, hemiIntensity: 2.2, sun: 0xfff6e0, sunIntensity: 3.6 },
  },
};
