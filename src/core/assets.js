// Every Kenney GLB this build uses, named once so world files don't repeat paths.
const T = (dir, file) => `src/assets/models/${dir}/${file}`;

export const MODELS = {
  trainCar:     T('train', 'train-locomotive-passenger-a.glb'),

  ramen:        T('food', 'chinese.glb'),
  donut:        T('food', 'donut.glb'),
  croissant:    T('food', 'croissant.glb'),
  cupcake:      T('food', 'cupcake.glb'),
  banana:       T('food', 'banana.glb'),
  sushi:        T('food', 'sushi-salmon.glb'),
  cake:         T('food', 'cake.glb'),
  bread:        T('food', 'bread.glb'),
  watermelon:   T('food', 'watermelon.glb'),
  taco:         T('food', 'taco.glb'),
  popsicle:     T('food', 'popsicle.glb'),
  apple:        T('food', 'apple.glb'),

  arcadeMachine: T('arcade', 'arcade-machine.glb'),
  clawMachine:   T('arcade', 'claw-machine.glb'),
  pinball:       T('arcade', 'pinball.glb'),
  danceMachine:  T('arcade', 'dance-machine.glb'),

  brick1x1:     T('brick', 'bevel-lq-brick-1x1.glb'),
  brick1x2:     T('brick', 'bevel-lq-brick-1x2.glb'),
  brick2x2:     T('brick', 'bevel-lq-brick-2x2.glb'),
  brick2x4:     T('brick', 'bevel-lq-brick-2x4.glb'),
  plate2x2:     T('brick', 'bevel-lq-plate-2x2.glb'),
  brickRound:   T('brick', 'bevel-lq-brick-1x1-round.glb'),

  plant:        T('furniture', 'pottedPlant.glb'),
  bookcase:     T('furniture', 'bookcaseOpen.glb'),
  books:        T('furniture', 'books.glb'),
  floorLamp:    T('furniture', 'lampRoundFloor.glb'),
  sofa:         T('furniture', 'loungeSofaLong.glb'),
  desk:         T('furniture', 'desk.glb'),
  deskChair:    T('furniture', 'chairDesk.glb'),
  laptop:       T('furniture', 'laptop.glb'),
  tableCoffee:  T('furniture', 'tableCoffee.glb'),
  loungeChair:  T('furniture', 'loungeChair.glb'),
  ottoman:      T('furniture', 'loungeSofaOttoman.glb'),
  benchCushion: T('furniture', 'benchCushionLow.glb'),
  bookcaseWide: T('furniture', 'bookcaseClosedWide.glb'),
  sideTable:    T('furniture', 'sideTable.glb'),
  tableLamp:    T('furniture', 'lampRoundTable.glb'),
  radio:        T('furniture', 'radio.glb'),
  tvCabinet:    T('furniture', 'cabinetTelevision.glb'),
  tvVintage:    T('furniture', 'televisionVintage.glb'),
  plantSmall:   T('furniture', 'plantSmall1.glb'),
};

// Jennifer's own models for the About Me room. Big files, so they load in the background
// after the start screen instead of holding it up (see main.js / world/gallery.js).
const C = file => `src/assets/models/custom/${file}.glb`;
export const CUSTOM_MODELS = {
  wooloo: C('wooloo'), bennett: C('genshinbennett'), furina: C('genshinfurina'),
  bingbong: C('bingbong'), wingman: C('wingman'), lunarpiper: C('lunarpiper'),
  absol: C('absol'), navia: C('genshinnavia'), minipekka: C('minipekka'), sylveon: C('sylveon'), giratina: C('giratina'),
  // one file with three characters side by side: '#column/columns' picks one out (see models.js)
  peakChef: C('peakcharacters') + '#0/3', peakCrab: C('peakcharacters') + '#1/3', peakOrange: C('peakcharacters') + '#2/3',
  // the chonky cat trio, split into one file each (all face +z, feet at y = 0, ~.58 tall)
  catCream: C('cat_cream'), catCalico: C('cat_calico'), catBlack: C('cat_black'),
};
// Every custom model is turned into a plushie as it loads (see models.js).
export const PLUSH_PATHS = new Set(Object.values(CUSTOM_MODELS));
// Colour pick-me-up for plushies whose files come out greyish: sat scales saturation, bright scales brightness,
// white brightens only pale/grey parts like white fur (1 = unchanged for all three).
export const PLUSH_BOOST = {
  [CUSTOM_MODELS.sylveon]: { sat: 1.05, white: 1.3 },   // fur is baked as light grey (~77%): lift it to white, leave the pink be
  [CUSTOM_MODELS.absol]:   { sat: 1.3,  bright: 1.22 },
  [CUSTOM_MODELS.wingman]: { sat: 1.45, bright: 1.15 },
  [CUSTOM_MODELS.minipekka]: { sat: 1.35, bright: 1.25 },   // dark armour: lean on brightness
};
// Plush proportions for the realistically-built characters: [bone, scale] pairs.
export const PLUSH_BONES = {
  [CUSTOM_MODELS.bennett]: [[/^Bip001_Head/, 1.5], [/^Bip001_L_Thigh/, .72], [/^Bip001_R_Thigh/, .72], [/^Bip001_L_UpperArm/, .85], [/^Bip001_R_UpperArm/, .85]],
  [CUSTOM_MODELS.furina]: [[/^Head_/, 1.5], [/^Left_leg/, .72], [/^Right_leg/, .72], [/^Left_arm/, .85], [/^Right_arm/, .85]],
  [CUSTOM_MODELS.giratina]: [[/^Head_\d/, 1.6]],
  [CUSTOM_MODELS.navia]: [[/^Head_/, 1.5], [/^Left_leg/, .72], [/^Right_leg/, .72], [/^Left_arm/, .85], [/^Right_arm/, .85]],
};
// These rigs ship in a T-pose: [shoulder bone, elbow bone] pairs to lower before baking (see models.js).
export const RELAX_ARMS = {
  [CUSTOM_MODELS.bennett]: [[/^Bip001_L_UpperArm/, /^Bip001_L_Forearm/], [/^Bip001_R_UpperArm/, /^Bip001_R_Forearm/]],
  [CUSTOM_MODELS.furina]: [[/^Left_arm/, /^Left_elbow/], [/^Right_arm/, /^Right_elbow/]],
  [CUSTOM_MODELS.navia]: [[/^Left_arm/, /^Left_elbow/], [/^Right_arm/, /^Right_elbow/]],
  [CUSTOM_MODELS.wingman]: [[/^L_Arm/, /^L_Elbow/], [/^R_Arm/, /^R_Elbow/]],
  [CUSTOM_MODELS.lunarpiper]: [[/^L_shoulder_s_\d/, /^L_elbow_s_\d/], [/^R_shoulder_s_\d/, /^R_elbow_s_\d/]],
};

// Food scatter + lego brick pools (picked by index so placement stays deterministic per spot).
export const FOOD_SCATTER = ['donut', 'croissant', 'cupcake', 'banana', 'sushi', 'cake', 'bread', 'watermelon', 'taco', 'popsicle', 'apple'];
export const BRICKS = ['brick1x1', 'brick1x2', 'brick2x2', 'brick2x4', 'plate2x2', 'brickRound'];

// Kenney's Furniture Kit is modeled at roughly half real-world scale (its doorway.glb
// is ~1.01m tall — real doorways run ~2m) — multiply by this so furniture reads at
// character scale instead of looking like dollhouse props.
export const FURNITURE_SCALE = 3;
