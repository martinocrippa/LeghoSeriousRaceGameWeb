import { boxRow, ramp, pad } from '../track-helpers.js';

/**
 * The Rainbow Planet (photos pianeta-arcobaleno*.jpg): a ground of plates in every colour, a blue sky with few
 * clouds and a lot of wind. A figure of eight: the first time through the middle you pass UNDER the bridge, the
 * second time you are on top of it. Down the long straight of the right-hand loop come three tight loop-the-loops
 * in a row. On the left-hand loop the road crosses the river on a little bridge and then runs over the roof of a
 * little silo, down the other side like a small mountain. Monster heads open and close their mouths, and out of
 * them fly birds of every colour that the other monsters gobble up — some cross the road low enough to land on your
 * car. A robot chicken pecks along the verge, a robot monkey flies round on a hoverboard, rainbow arches stand over
 * the road, brick towers all around, and three giant statues — the skeleton with the halberd, the knight with the
 * spear, the prisoner with the ball and chain — strike across half the road on their own beat (hazards.js); the
 * opponents mostly see the blow coming and keep to the free half. Now and then the wind blows a flock of coloured
 * birds low across the road (scenery/arcobaleno.js, graphics only).
 */
export const ARCOBALENO_TRACK = {
  id: 'arcobaleno', name: 'Il Pianeta Arcobaleno', tagline: 'Tre giri della morte, mostri e statue giganti',
  description: 'Un pianeta tutto a mattoncini colorati, con tanto vento. È un otto: prima passi sotto il ponte, poi ci passi sopra! Sul rettilineo ti aspettano tre giri della morte uno dopo l’altro, poi il ponticello sul fiume e la discesa dal tetto del silos. Le bocche dei mostri si aprono e chiudono: ne escono uccelli di tutti i colori e gli altri mostri se li mangiano! La gallina robot becca lungo la strada, la scimmia robot vola sull’hoverboard e le statue giganti dello scheletro, del cavaliere e del carcerato menano colpi sulla strada: guarda la macchia arancione e passa dall’altra parte! Anche le altre macchine ci provano, ma ogni tanto qualcuna se le prende. E quando soffia il vento, stormi di uccelli colorati attraversano la strada proprio sopra le macchine.',
  length: 1100, roadWidth: 14, laps: 2,
  // Spline control points: the right-hand loop has five in a column so its far side comes out dead straight for
  // the three loop-the-loops (330–402 m). The strands cross at the origin: 83 m underneath, 652 m on the bridge.
  controlPoints: [[-75, -62], [0, 0], [75, 62], [140, 100], [195, 92], [222, 60], [224, 30], [224, 0], [224, -30], [222, -60], [195, -92], [140, -100], [75, -62], [0, 0], [-75, 62], [-140, 92], [-195, 72], [-222, 30], [-222, -30], [-195, -72], [-140, -92]],
  loops: [
    { id: 'giro-1', name: 'GIRO DELLA MORTE 1', distance: 330, radius: 6.5, lead: 12 },
    { id: 'giro-2', name: 'GIRO DELLA MORTE 2', distance: 354, radius: 6.5, lead: 12 },
    { id: 'giro-3', name: 'GIRO DELLA MORTE 3', distance: 378, radius: 6.5, lead: 12 },
  ],
  ramps: [ramp('ramp-1', 180), ramp('ramp-2', 1000)],
  boosts: [pad('pad-1', 20, 0), pad('pad-2', 300, 0), pad('pad-3', 600, -3.7), pad('pad-4', 960, 3.7)],
  boxes: [...boxRow('a', 120), ...boxRow('b', 240), ...boxRow('c', 450), ...boxRow('d', 540), ...boxRow('e', 720), ...boxRow('f', 870), ...boxRow('g', 1060)],
  // The bridge over the crossing (it has to hold 5 m over the whole approach), the little bridge over the river and
  // the hump over the silo roof. `kind` tells the scenery which is which.
  elevation: [
    { distance: 652, length: 200, height: 7.5, bridge: true, kind: 'incrocio' },
    { distance: 800, length: 60, height: 4.5, bridge: true, kind: 'fiume' },
    { distance: 930, length: 110, height: 8.5, bridge: true, kind: 'silos' },
  ],
  hazards: [
    { id: 'scheletro', kind: 'halberd', distance: 140, side: 1 },
    { id: 'cavaliere', kind: 'spear', distance: 480, side: -1, offset: 1.3 },
    { id: 'carcerato', kind: 'ball', distance: 1075, side: 1, offset: 2.1 },
  ],
  critters: [
    { id: 'uccello-1', kind: 'bird', distance: 260, offset: 0 },
    { id: 'uccello-2', kind: 'bird', distance: 515, offset: 1.5 },
    { id: 'uccello-3', kind: 'bird', distance: 885, offset: 3 },
  ],
  landmarks: [
    { kind: 'bandiera', name: 'IL PIANETA ARCOBALENO', distance: 10, lane: -26 },
    { kind: 'mostro', name: 'IL MOSTRO BLU', distance: 200, lane: 32 },
    { kind: 'gallina', name: 'LA GALLINA ROBOT', distance: 270, lane: -34 },
    { kind: 'mostro', name: 'IL MOSTRO LINGUACCIA', distance: 440, lane: 32 },
    { kind: 'cannone', name: 'IL CANNONE ARCOBALENO', distance: 560, lane: -30 },
    { kind: 'mostro', name: 'IL MOSTRO GOLOSO', distance: 760, lane: 34 },
    { kind: 'mostro', name: 'IL MOSTRO VERDONE', distance: 860, lane: -34 },
    { kind: 'mostro', name: 'IL MOSTRO GIALLO', distance: 1030, lane: 32 },
    { kind: 'cespuglio', name: 'IL CESPUGLIO PUNGENTE', distance: 1090, lane: -27 },
  ],
  theme: {
    local: 'arcobaleno', wind: 0.95, cloudCount: 5, sky: 0x4fc3ff, fog: 0xa9e2ff, fogNear: 180, fogFar: 560,
    ground: 0xd9c08a, road: 0x4a4e58, shoulder: 0xf2f0ea, curb: [0xe5203a, 0xf5c518], stripe: 0xf2f0ea,
    hills: [], trees: { trunk: 0x2f6b3a, crown: 0x2fa34f, top: 0x45c463, hue: 0.33, count: 30 },
    bricks: [0xe5203a, 0xf5c518, 0x1f5fd0, 0x2f9a55], flags: [0xe5203a, 0x1f5fd0], clouds: true,
    light: { hemiSky: 0xeaf8ff, hemiGround: 0x9a8a5a, hemiIntensity: 2.2, sun: 0xfff6e0, sunIntensity: 3.6 },
  },
};
