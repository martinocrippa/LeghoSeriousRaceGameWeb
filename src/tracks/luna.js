import { boxRow, ramp, pad, solid } from '../track-helpers.js';

/**
 * The Moon, as a child built it on a grey plate (photos luna*.jpg) and then made bigger: the loop follows the
 * plate's arrowhead outline between craters, rocks and little rocks, with the giant rocket on its launch pad right
 * by the road (in two races out of three it lifts off, with fire and dust across the road and the ground shaking),
 * the tower of the moon base with its red flag, the grey dog with the black nose crossing the road, and in the black
 * sky a crazy lot of stars, the Earth, the Moon's own red satellite going round, and now and then a comet.
 * Asteroids fall on the road while you race (meteors.js): a red target first, then the blast.
 * Gravity is a little over half the Earth's: every jump lasts much longer, so nothing sits in a ramp's landing.
 * Clockwise loop: negative lanes face the interior.
 */
export const LUNA_TRACK = {
  id: 'luna', name: 'Sulla Luna', tagline: 'Il razzo gigante e gli asteroidi che cadono',
  description: 'Una corsa sulla Luna, tra crateri, rocce e roccette grigie. Accanto alla strada c’è un razzo gigante: spesso parte davvero, con il fuoco e la polvere che attraversano la strada e la terra che trema! E dal cielo cadono gli asteroidi: quando vedi un cerchio rosso sulla strada, sterza via prima che arrivi il botto. Il cane grigio attraversa la strada, il satellite rosso gira nel cielo nero pieno di stelle, si vede la Terra e passano le comete. E qui si salta lontanissimo: c’è poca gravità!',
  length: 820, roadWidth: 14, laps: 2, gravity: 0.55,
  controlPoints: [[-150, -40], [-80, -72], [-10, -56], [60, -96], [130, -80], [170, -20], [150, 40], [96, 72], [40, 50], [-20, 84], [-90, 72], [-160, 30]],
  // Long flights in low gravity: the crates and the pads keep well clear of every landing.
  ramps: [ramp('ramp-1', 60), { ...ramp('ramp-2', 330), height: 2.4 }, ramp('ramp-3', 600)],
  boosts: [pad('pad-1', 20, 0), pad('pad-2', 280, -3.7), pad('pad-3', 560, 3.7), pad('pad-4', 760, 0)],
  boxes: [...boxRow('a', 170), ...boxRow('b', 250), ...boxRow('c', 440), ...boxRow('d', 520), ...boxRow('e', 710), ...boxRow('f', 795)],
  // The road climbs over three crater rims.
  elevation: [{ distance: 205, length: 120, height: 6 }, { distance: 475, length: 140, height: 8 }, { distance: 745, length: 90, height: 4.5 }],
  surfaces: [{ from: 380, to: 420, kind: 'dirt' }],
  obstacles: [
    solid('roccia-1', 'rock', 225, 3.2),
    solid('roccia-2', 'rock', 470, -3.2),
    solid('roccia-3', 'rock', 660, 3),
  ],
  // Asteroids: one every 8–14 s, on the road 40–90 m ahead of somebody, two seconds of glowing target first.
  meteors: { every: [8, 14], warn: 2, radius: 4.5, ahead: [40, 90] },
  critters: [
    { id: 'cane-1', kind: 'dog', distance: 365, offset: 1 },
    { id: 'cane-2', kind: 'dog', distance: 690, offset: 4 },
  ],
  landmarks: [
    { kind: 'razzo', name: 'IL RAZZO GIGANTE', distance: 100, lane: 25 },
    { kind: 'torre', name: 'LA BASE LUNARE', distance: 290, lane: -32 },
    { kind: 'cratere', name: 'IL GRANDE CRATERE', distance: 420, lane: 62 },
    { kind: 'rocce', name: 'ROCCE E ROCCETTE', distance: 560, lane: 38 },
    { kind: 'parabola', name: 'LA PARABOLA', distance: 700, lane: -30 },
  ],
  theme: {
    local: 'luna', sky: 0x04050c, fog: 0x0a0c18, fogNear: 160, fogFar: 520, ground: 0x8d9096, road: 0x4b4f58, shoulder: 0xa7aab0,
    curb: [0xd8262c, 0xe4e6ea], stripe: 0xd6d8de, dust: 0xc9ccd2,
    hills: [], trees: { trunk: 0x6b7078, crown: 0x9aa0a8, top: 0xb5bac0, hue: 0.6, count: 0 },
    bricks: [0x9aa0a8, 0x6b7078, 0xd8262c], flags: [0xd8262c, 0xe4e6ea],
    clouds: false, stars: { count: 5200, milkyWay: true, earth: true },
    light: { hemiSky: 0xc9d4ff, hemiGround: 0x3a3c44, hemiIntensity: 1.9, sun: 0xffffff, sunIntensity: 3 },
  },
};
