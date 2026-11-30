// PROTOTYPE - NOT FOR PRODUCTION
/**
 * The roster and each character's rig data. Coordinates are normalized to the painted picture
 * (0..1 of width and height); inf radii are fractions of the picture width; joint limits are degrees.
 * Pets with `art` are playable in this build; the rest of the roster is data waiting for its art.
 */

/** Quadruped sitting rig: pelvis root, three-bone spine path, neck, head, ears, tail chain, front legs. */
function quad(p) {
  return [
    { id: 'pelvis', x: p.pelvis[0], y: p.pelvis[1], inf: [[p.pelvis[0], p.pelvis[1] - 0.06, 0.42]] },
    { id: 'spine', parent: 'pelvis', x: p.spine[0], y: p.spine[1], lim: [-12, 12], inf: [[p.spine[0], p.spine[1], 0.3]] },
    { id: 'neck', parent: 'spine', x: p.neck[0], y: p.neck[1], lim: [-22, 22], inf: [[p.head[0], p.head[1] + 0.06, 0.3]] },
    { id: 'head', parent: 'neck', x: p.head[0], y: p.head[1], lim: [-16, 16], inf: [[p.head[0], p.head[1] - 0.02, 0.27]] },
    { id: 'jaw', parent: 'head', x: p.mouth[0], y: p.mouth[1] - 0.02, lim: [0, 8], inf: [[p.mouth[0], p.mouth[1] + 0.015, 0.06]] },
    { id: 'earL', parent: 'head', x: p.earL[0], y: p.earL[1], lim: [-28, 28], inf: [[p.earL[2], p.earL[3], p.earL[4]]] },
    { id: 'earR', parent: 'head', x: p.earR[0], y: p.earR[1], lim: [-28, 28], inf: [[p.earR[2], p.earR[3], p.earR[4]]] },
    ...p.tail.map((t, i) => ({ id: 'tail' + (i + 1), parent: i ? 'tail' + i : 'spine', x: t[0], y: t[1], lim: [-34, 34], inf: [[t[2], t[3], t[4]]] })),
    { id: 'legL', parent: 'spine', x: p.legL[0], y: p.legL[1], lim: [-14, 14], inf: [[p.legL[2], p.legL[3], p.legL[4]]] },
    { id: 'pawL', parent: 'legL', x: p.legL[2], y: p.legL[3] + 0.04, lim: [-35, 5], inf: [[p.legL[2], p.legL[3] + 0.08, p.legL[4] * 0.7]] },
    { id: 'legR', parent: 'spine', x: p.legR[0], y: p.legR[1], lim: [-14, 14], inf: [[p.legR[2], p.legR[3], p.legR[4]]] },
    { id: 'pawR', parent: 'legR', x: p.legR[2], y: p.legR[3] + 0.04, lim: [-5, 35], inf: [[p.legR[2], p.legR[3] + 0.08, p.legR[4] * 0.7]] },
  ];
}

/**
 * Human standing rig on the full joint set the owner asked for: pelvis, a three-bone spine, neck, head,
 * clavicles, shoulders, elbows (hinge one way), wrists, a thumb and a finger bend, hips, knees (hinge),
 * ankles and toes. Arms: [shoulder, elbow, wrist, hand-tip] points per side; legs: [hip, knee, ankle, toe].
 */
function human(p) {
  const arm = (s, a, sign) => {
    const [sh, el, wr, tip] = a, len = Math.hypot(el[0] - sh[0], el[1] - sh[1]);
    return [
      { id: 'clav' + s, parent: 'spine3', x: (sh[0] + p.neck[0]) / 2, y: sh[1], lim: [-10, 10], inf: [] },
      { id: 'shoulder' + s, parent: 'clav' + s, x: sh[0], y: sh[1], lim: [-95, 95], inf: [[(sh[0] + el[0]) / 2, (sh[1] + el[1]) / 2, len * 0.75]] },
      { id: 'elbow' + s, parent: 'shoulder' + s, x: el[0], y: el[1], lim: sign > 0 ? [-135, 0] : [0, 135], inf: [[(el[0] + wr[0]) / 2, (el[1] + wr[1]) / 2, len * 0.7]] },
      { id: 'wrist' + s, parent: 'elbow' + s, x: wr[0], y: wr[1], lim: [-55, 55], inf: [[(wr[0] + tip[0]) / 2, (wr[1] + tip[1]) / 2, len * 0.55]] },
      { id: 'thumb' + s, parent: 'wrist' + s, x: wr[0] + (tip[0] - wr[0]) * 0.4, y: wr[1] - 0.01, lim: [-25, 25], inf: [] },
      { id: 'fingers' + s, parent: 'wrist' + s, x: wr[0] + (tip[0] - wr[0]) * 0.55, y: (wr[1] + tip[1]) / 2, lim: sign > 0 ? [-60, 0] : [0, 60], inf: [[tip[0], tip[1], len * 0.3]] },
    ];
  };
  const leg = (s, l) => {
    const [hip, knee, ankle, toe] = l;
    return [
      { id: 'hip' + s, parent: 'pelvis', x: hip[0], y: hip[1], lim: [-30, 30], inf: [[(hip[0] + knee[0]) / 2, (hip[1] + knee[1]) / 2, 0.12]] },
      { id: 'knee' + s, parent: 'hip' + s, x: knee[0], y: knee[1], lim: [0, 12], inf: [[(knee[0] + ankle[0]) / 2, (knee[1] + ankle[1]) / 2, 0.11]] },
      { id: 'ankle' + s, parent: 'knee' + s, x: ankle[0], y: ankle[1], lim: [-18, 18], inf: [[ankle[0], ankle[1] + 0.03, 0.1]] },
      { id: 'toe' + s, parent: 'ankle' + s, x: toe[0], y: toe[1], lim: [-15, 15], inf: [] },
    ];
  };
  return [
    { id: 'pelvis', x: p.pelvis[0], y: p.pelvis[1], inf: [[p.pelvis[0], p.pelvis[1], 0.3]] },
    { id: 'spine1', parent: 'pelvis', x: p.pelvis[0], y: p.pelvis[1] - 0.04, lim: [-8, 8], inf: [[p.chest[0], (p.chest[1] + p.pelvis[1]) / 2, 0.2]] },
    { id: 'spine2', parent: 'spine1', x: p.chest[0], y: (p.chest[1] + p.pelvis[1]) / 2, lim: [-8, 8], inf: [[p.chest[0], p.chest[1], 0.22]] },
    { id: 'spine3', parent: 'spine2', x: p.chest[0], y: p.chest[1], lim: [-8, 8], inf: [[p.chest[0], (p.chest[1] + p.neck[1]) / 2, 0.2]] },
    { id: 'neck', parent: 'spine3', x: p.neck[0], y: p.neck[1], lim: [-22, 22], inf: [[p.neck[0], p.neck[1] - 0.02, 0.1]] },
    { id: 'head', parent: 'neck', x: p.neck[0], y: p.neck[1] - 0.03, lim: [-16, 16], inf: [[p.head[0], p.head[1], p.headR]] },
    ...arm('L', p.armL, 1), ...arm('R', p.armR, -1),
    ...leg('L', p.legL), ...leg('R', p.legR),
  ];
}

export const PETS = [
  {
    id: 'biscuit', name: 'Biscuit', species: 'dog', place: 'rainy', recipe: 'F M R L A', food: 'kibble', voice: 'sfx_puppy',
    art: 'pet_biscuit', size: [982, 1393], free: { kind: 'box' },
    rig: quad({ pelvis: [0.52, 0.9], spine: [0.5, 0.64], neck: [0.45, 0.42], head: [0.42, 0.24], mouth: [0.4, 0.33],
      earL: [0.22, 0.13, 0.13, 0.3, 0.15], earR: [0.63, 0.15, 0.66, 0.33, 0.14],
      tail: [[0.8, 0.64, 0.86, 0.58, 0.09], [0.87, 0.52, 0.89, 0.48, 0.08]],
      legL: [0.34, 0.56, 0.32, 0.82, 0.12], legR: [0.52, 0.58, 0.51, 0.84, 0.12] }),
    eyes: [[0.3, 0.19, 0.055], [0.55, 0.215, 0.055]],
    anchors: { top: [0.44, 0.06, 0.36], neck: [0.46, 0.43, 0.4], eyes: [0.425, 0.205, 0.44] },
  },
  {
    id: 'mochi', name: 'Mochi', species: 'cat', place: 'rainy', recipe: 'F M R D L A', food: 'fish', voice: 'sfx_kitten',
    scale: 0.84, art: 'pet_mochi', size: [996, 1383], free: { kind: 'car' },
    rig: quad({ pelvis: [0.45, 0.92], spine: [0.42, 0.66], neck: [0.42, 0.48], head: [0.4, 0.3], mouth: [0.38, 0.42],
      earL: [0.22, 0.16, 0.18, 0.1, 0.11], earR: [0.64, 0.18, 0.7, 0.14, 0.11],
      tail: [[0.76, 0.76, 0.8, 0.68, 0.1], [0.84, 0.56, 0.85, 0.5, 0.09], [0.84, 0.42, 0.84, 0.39, 0.08]],
      legL: [0.3, 0.7, 0.3, 0.86, 0.11], legR: [0.47, 0.72, 0.47, 0.88, 0.11] }),
    eyes: [[0.295, 0.307, 0.07], [0.52, 0.364, 0.07]],
    anchors: { top: [0.42, 0.08, 0.4], neck: [0.42, 0.48, 0.42], eyes: [0.41, 0.335, 0.46] },
  },
  // Rainy Street 3-5 and Farm Puddle 6-10. free: obstacle picture, its width relative to the pet's width,
  // how far the pet sits (fraction of pet height, + down), and taps to free it.
  {
    id: 'clover', name: 'Clover', species: 'bunny', place: 'rainy', recipe: 'F M B R D L A', food: 'carrot', voice: 'sfx_kitten', burrs: 3,
    art: 'pet_clover', size: [806, 1148], free: { kind: 'behind', obj: 'obj_hedge', w: 1.45, sink: 0.22 },
    rig: quad({ pelvis: [0.5, 0.9], spine: [0.46, 0.62], neck: [0.42, 0.42], head: [0.4, 0.22], mouth: [0.37, 0.32],
      earL: [0.2, 0.1, 0.1, 0.34, 0.14], earR: [0.7, 0.12, 0.86, 0.36, 0.14],
      tail: [[0.88, 0.72, 0.94, 0.72, 0.07]],
      legL: [0.3, 0.6, 0.3, 0.86, 0.12], legR: [0.6, 0.62, 0.6, 0.88, 0.12] }),
    eyes: [[0.265, 0.195, 0.045], [0.555, 0.2, 0.05]],
    anchors: { top: [0.42, 0.05, 0.4], neck: [0.42, 0.42, 0.44], eyes: [0.41, 0.2, 0.46] },
  },
  {
    id: 'pepper', name: 'Pepper', species: 'cat', place: 'rainy', recipe: 'F M B S R D L A', food: 'fish', voice: 'sfx_kitten', burrs: 4,
    art: 'pet_pepper', size: [813, 1172], free: { kind: 'top', obj: 'obj_fence', w: 1.2, lift: 0.72 },
    rig: quad({ pelvis: [0.45, 0.9], spine: [0.42, 0.68], neck: [0.38, 0.5], head: [0.37, 0.3], mouth: [0.35, 0.42],
      earL: [0.2, 0.15, 0.14, 0.07, 0.1], earR: [0.62, 0.15, 0.68, 0.12, 0.1],
      tail: [[0.8, 0.85, 0.88, 0.72, 0.09], [0.9, 0.62, 0.92, 0.5, 0.08], [0.9, 0.42, 0.9, 0.36, 0.07]],
      legL: [0.25, 0.7, 0.24, 0.88, 0.11], legR: [0.46, 0.72, 0.47, 0.9, 0.11] }),
    eyes: [[0.25, 0.32, 0.05], [0.48, 0.335, 0.05]],
    anchors: { top: [0.38, 0.1, 0.4], neck: [0.38, 0.5, 0.42], eyes: [0.365, 0.33, 0.44] },
  },
  {
    id: 'waffles', name: 'Waffles', species: 'dog', place: 'rainy', recipe: 'F M S R D E L A', food: 'kibble', voice: 'sfx_puppy',
    art: 'pet_waffles', size: [771, 1167], free: { kind: 'sunk', obj: 'obj_pothole', w: 1.55, sink: 0.34, lip: 0.45 },
    rig: quad({ pelvis: [0.5, 0.9], spine: [0.45, 0.7], neck: [0.38, 0.52], head: [0.32, 0.33], mouth: [0.29, 0.48],
      earL: [0.15, 0.2, 0.1, 0.1, 0.11], earR: [0.55, 0.2, 0.66, 0.12, 0.12],
      tail: [[0.8, 0.6, 0.86, 0.6, 0.09]],
      legL: [0.2, 0.75, 0.2, 0.9, 0.11], legR: [0.48, 0.78, 0.5, 0.92, 0.11] }),
    eyes: [[0.2, 0.32, 0.045], [0.46, 0.355, 0.045]],
    anchors: { top: [0.36, 0.14, 0.38], neck: [0.36, 0.53, 0.42], eyes: [0.33, 0.34, 0.42] },
  },
  {
    id: 'truffle', name: 'Truffle', species: 'pig', place: 'farm', recipe: 'F M B S R D P E L A', food: 'apple', voice: 'sfx_puppy', burrs: 3,
    art: 'pet_truffle', size: [786, 1076], free: { kind: 'behind', obj: 'obj_sty', w: 1.3, sink: 0, exit: 'fall' },
    rig: quad({ pelvis: [0.5, 0.9], spine: [0.48, 0.65], neck: [0.42, 0.48], head: [0.37, 0.25], mouth: [0.33, 0.37],
      earL: [0.14, 0.12, 0.07, 0.1, 0.09], earR: [0.8, 0.1, 0.88, 0.13, 0.09],
      tail: [[0.86, 0.68, 0.92, 0.68, 0.06]],
      legL: [0.22, 0.75, 0.2, 0.9, 0.1], legR: [0.5, 0.78, 0.5, 0.92, 0.1] }),
    eyes: [[0.21, 0.225, 0.05], [0.52, 0.255, 0.05]],
    anchors: { top: [0.42, 0.06, 0.4], neck: [0.4, 0.48, 0.42], eyes: [0.37, 0.24, 0.46] },
    sore: [0.3, 0.82],
  },
  {
    id: 'pip', name: 'Pip', species: 'duck', place: 'farm', recipe: 'F M S R D L A', food: 'seeds', voice: 'sfx_kitten',
    art: 'pet_pip', size: [788, 1164], free: { kind: 'behind', obj: 'obj_weed', w: 1.2, sink: 0 },
    rig: quad({ pelvis: [0.5, 0.85], spine: [0.48, 0.62], neck: [0.45, 0.48], head: [0.4, 0.25], mouth: [0.33, 0.37],
      earL: [0.15, 0.52, 0.06, 0.55, 0.1], earR: [0.85, 0.56, 0.92, 0.58, 0.1],
      tail: [],
      legL: [0.32, 0.8, 0.32, 0.92, 0.1], legR: [0.6, 0.82, 0.62, 0.93, 0.1] }),
    eyes: [[0.23, 0.257, 0.05], [0.53, 0.285, 0.055]],
    anchors: { top: [0.42, 0.05, 0.36], neck: [0.43, 0.47, 0.44], eyes: [0.38, 0.27, 0.44] },
  },
  {
    id: 'cotton', name: 'Cotton', species: 'lamb', place: 'farm', recipe: 'F M B S R D E L A', food: 'grass', voice: 'sfx_kitten', burrs: 4, extraFluffy: true,
    art: 'pet_cotton', size: [822, 1147], free: { kind: 'behind', obj: 'obj_hay', w: 1.15, sink: 0, exit: 'roll' },
    rig: quad({ pelvis: [0.52, 0.88], spine: [0.48, 0.62], neck: [0.42, 0.45], head: [0.4, 0.26], mouth: [0.37, 0.37],
      earL: [0.2, 0.22, 0.08, 0.22, 0.1], earR: [0.7, 0.26, 0.85, 0.3, 0.1],
      tail: [[0.9, 0.72, 0.95, 0.72, 0.06]],
      legL: [0.3, 0.75, 0.3, 0.92, 0.1], legR: [0.58, 0.77, 0.6, 0.93, 0.1] }),
    eyes: [[0.28, 0.258, 0.045], [0.53, 0.287, 0.045]],
    anchors: { top: [0.4, 0.06, 0.42], neck: [0.4, 0.45, 0.42], eyes: [0.4, 0.27, 0.44] },
  },
  {
    id: 'nugget', name: 'Nugget', species: 'chick', place: 'farm', recipe: 'F M R D E L A', food: 'seeds', voice: 'sfx_kitten', scale: 0.78,
    art: 'pet_nugget', size: [748, 1093], free: { kind: 'behind', obj: 'obj_bucket', w: 1.05, sink: 0.05, exit: 'roll' },
    rig: quad({ pelvis: [0.5, 0.82], spine: [0.48, 0.6], neck: [0.44, 0.48], head: [0.38, 0.28], mouth: [0.3, 0.36],
      earL: [0.06, 0.55, 0.03, 0.58, 0.08], earR: [0.88, 0.55, 0.92, 0.6, 0.1],
      tail: [],
      legL: [0.36, 0.85, 0.36, 0.93, 0.08], legR: [0.56, 0.86, 0.56, 0.94, 0.08] }),
    eyes: [[0.2, 0.295, 0.05], [0.5, 0.3, 0.055]],
    anchors: { top: [0.42, 0.05, 0.34], neck: [0.4, 0.45, 0.5], eyes: [0.35, 0.3, 0.46] },
  },
  {
    id: 'barley', name: 'Barley', species: 'calf', place: 'farm', recipe: 'F M S R D P E L A', food: 'milk', voice: 'sfx_puppy',
    art: 'pet_barley', size: [843, 1137], free: { kind: 'sunk', obj: 'obj_mudpit', w: 1.55, sink: 0.3, lip: 0.45, taps: 2 },
    rig: quad({ pelvis: [0.5, 0.88], spine: [0.45, 0.62], neck: [0.42, 0.45], head: [0.4, 0.25], mouth: [0.37, 0.4],
      earL: [0.2, 0.14, 0.08, 0.15, 0.1], earR: [0.66, 0.14, 0.84, 0.2, 0.1],
      tail: [[0.84, 0.66, 0.88, 0.6, 0.06], [0.88, 0.55, 0.9, 0.5, 0.06]],
      legL: [0.28, 0.7, 0.27, 0.9, 0.1], legR: [0.5, 0.72, 0.52, 0.92, 0.1] }),
    eyes: [[0.25, 0.23, 0.045], [0.55, 0.25, 0.045]],
    anchors: { top: [0.42, 0.06, 0.36], neck: [0.4, 0.47, 0.4], eyes: [0.4, 0.24, 0.44] },
    sore: [0.52, 0.86],
  },
];

/** Families who adopt. Each member has its own picture and human rig. */
export const FAMILIES = [
  {
    id: 'ayu', members: [
      { art: 'fam_ayu', size: [968, 1473], hug: true,
        rig: human({ pelvis: [0.49, 0.62], chest: [0.49, 0.44], neck: [0.49, 0.31], head: [0.49, 0.17], headR: 0.36,
          armL: [[0.35, 0.37], [0.21, 0.38], [0.09, 0.39], [0.03, 0.39]], armR: [[0.65, 0.37], [0.79, 0.38], [0.9, 0.39], [0.97, 0.39]],
          legL: [[0.43, 0.64], [0.41, 0.76], [0.38, 0.88], [0.36, 0.97]], legR: [[0.56, 0.64], [0.58, 0.76], [0.62, 0.88], [0.64, 0.97]] }) },
      { art: 'fam_dad', size: [624, 1491], wave: 'L',
        rig: human({ pelvis: [0.5, 0.56], chest: [0.5, 0.38], neck: [0.5, 0.25], head: [0.5, 0.12], headR: 0.42,
          armL: [[0.28, 0.31], [0.1, 0.43], [0.14, 0.3], [0.13, 0.22]], armR: [[0.74, 0.31], [0.82, 0.46], [0.8, 0.57], [0.79, 0.6]],
          legL: [[0.4, 0.58], [0.4, 0.75], [0.38, 0.92], [0.3, 0.97]], legR: [[0.6, 0.58], [0.63, 0.75], [0.7, 0.92], [0.78, 0.97]] }) },
    ],
  },
  {
    id: 'grandma', members: [
      { art: 'fam_grandma', size: [971, 1493], hug: true,
        rig: human({ pelvis: [0.5, 0.62], chest: [0.5, 0.48], neck: [0.5, 0.36], head: [0.49, 0.2], headR: 0.38,
          armL: [[0.33, 0.42], [0.2, 0.45], [0.08, 0.46], [0.02, 0.45]], armR: [[0.67, 0.42], [0.8, 0.45], [0.92, 0.46], [0.98, 0.45]],
          legL: [[0.43, 0.7], [0.4, 0.82], [0.37, 0.93], [0.33, 0.98]], legR: [[0.57, 0.7], [0.6, 0.82], [0.63, 0.93], [0.67, 0.98]] }) },
    ],
  },
];

/** Look items: rect in looks_atlas (px), where it sits, and its width relative to that anchor's width. */
export const LOOKS = [
  { id: 'bow_red', rect: [0, 0, 429, 345], at: 'top', w: 0.62, dy: 0.0, label: 'look.bow' },
  { id: 'collar_blue', rect: [473, 0, 418, 311], at: 'neck', w: 1.0, dy: 0.02, label: 'look.collar' },
  { id: 'crown_daisy', rect: [946, 0, 473, 296], at: 'top', w: 1.0, dy: 0.01, label: 'look.crown' },
  { id: 'bow_pink', rect: [0, 373, 434, 349], at: 'top', w: 0.62, dy: 0.0, label: 'look.bow' },
  { id: 'glasses_heart', rect: [473, 373, 462, 192], at: 'eyes', w: 1.08, dy: 0.0, label: 'look.glasses' },
  { id: 'bandana_yellow', rect: [946, 373, 400, 373], at: 'neck', w: 0.85, dy: 0.04, label: 'look.bandana' },
];

/** The three look cards a pet offers (deterministic per pet). */
export const LOOK_SETS = {
  biscuit: ['bow_red', 'collar_blue', 'bandana_yellow'], mochi: ['crown_daisy', 'bow_pink', 'glasses_heart'],
  clover: ['crown_daisy', 'bow_pink', 'collar_blue'], pepper: ['bandana_yellow', 'glasses_heart', 'bow_red'],
  waffles: ['collar_blue', 'crown_daisy', 'glasses_heart'], truffle: ['bow_pink', 'bandana_yellow', 'crown_daisy'],
  pip: ['bow_red', 'glasses_heart', 'bandana_yellow'], cotton: ['crown_daisy', 'bow_red', 'collar_blue'],
  nugget: ['bow_pink', 'glasses_heart', 'crown_daisy'], barley: ['bandana_yellow', 'collar_blue', 'bow_pink'],
};

export const playable = () => PETS.filter((p) => p.art);
