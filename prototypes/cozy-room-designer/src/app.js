/*
 * Heart Room Designer
 * A relaxing isometric room design sandbox.
 * Drag furniture from the tray onto the floor, hang decor on the walls,
 * change the light, roll inspiration cards, and save your favourite rooms.
 * No scores, no timers - just creative expression.
 */
import { hapticFor, placePitch, makeThrottle, popAnim, POP_MS } from './logic/feedback.js';
import {
  xpNeed,
  levelReward,
  applyXP,
  starCost as starCostFor,
  starsFromVibe,
  comboBonus,
  dayKey,
  nextStreak,
} from './logic/progress.js';
import { FEATURES, isFeatureOn, newlyUnlocked, friendLevel } from './logic/unlocks.js';
import { dayNum, weeklyTheme, themeBonus, shouldScheduleParcel, parcelReady } from './logic/seasons.js';

export async function run(mode) {
  const canvas = document.getElementById('game-canvas');
  // `ctx` is swapped temporarily while baking offscreen layers, so it is a let
  let ctx = canvas.getContext('2d');
  const mainCtx = ctx;
  const config = window.gameConfig;
  canvas.width = 720;
  canvas.height = 1280;
  const SUPPORTS_FILTER = 'filter' in ctx;

  // ===================== ERROR GUARD =====================
  let errShown = 0;
  function reportError(where, e) {
    try {
      lib.log('[' + where + '] ' + (e && e.stack ? e.stack : e));
    } catch (_) {}
    const now = Date.now();
    if (now - errShown < 8000) return;
    errShown = now;
    const el = document.getElementById('err-note');
    if (!el) return;
    el.textContent = window.I18N.tr('Something went wrong — the game recovered');
    el.classList.add('on');
    setTimeout(() => el.classList.remove('on'), 2600);
  }
  window.addEventListener('error', (e) => reportError('window', e.error || e.message));
  window.addEventListener('unhandledrejection', (e) => {
    reportError('promise', e.reason);
    try {
      e.preventDefault();
    } catch (_) {}
  });

  // ===================== HAPTICS =====================
  // Every physical moment gets a matching buzz (see logic/feedback.js).
  const hapticGate = makeThrottle(45);
  function buzz(event, arg) {
    try {
      if (!hapticGate(event, performance.now())) return;
      const fx = hapticFor(event, arg);
      if (fx) lib.haptics.play(fx);
    } catch (_) {}
  }

  // ===================== STAGED FEATURE UNLOCKS =====================
  // New players see only the core loop; tools appear as the designer levels up.
  // Edit mode always shows everything.
  let designerLvl = mode === 'play' ? 1 : 99;
  const localDay = () => dayNum(Date.now(), new Date().getTimezoneOffset());
  const weekTheme = weeklyTheme(localDay());
  function applyFeatureGates(lvl, announce) {
    const prev = designerLvl;
    designerLvl = mode === 'play' ? lvl : 99;
    FEATURES.forEach((f) => {
      if (f.id.indexOf('btn-') !== 0) return;
      const el = document.getElementById(f.id);
      if (el) el.classList.toggle('feature-locked', !isFeatureOn(f.id, designerLvl));
    });
    try {
      if (!isFeatureOn('tab_' + activeTab, designerLvl)) activeTab = 'picks';
      buildCatTabs();
      updateHint();
    } catch (_) {}
    if (!announce) return;
    const fresh = newlyUnlocked(prev, designerLvl);
    if (!fresh.length) return;
    fresh.forEach((f) => {
      const el = document.getElementById(f.id.indexOf('tab_') === 0 ? 'cat-tabs' : f.id);
      if (!el) return;
      el.classList.remove('feature-new');
      void el.offsetWidth;
      el.classList.add('feature-new');
      setTimeout(() => el.classList.remove('feature-new'), 3800);
    });
    setTimeout(
      () => toast('✨ ' + fresh.map((f) => f.ic + ' ' + f.name).join(' · ')),
      2600
    );
  }

  // ===================== CATALOG =====================
  // surface:{slots,y,w} -> small items can be stacked on top of this piece
  // small:true          -> this piece may sit on top of tables / shelves
  // price:n             -> locked in the shop until bought with hearts
  const CATALOG = [
    {
      id: 'canopy_bed',
      name: 'Canopy Bed',
      gw: 2,
      gh: 2,
      cat: 'beds',
      style: 'elegant',
      mount: 'floor',
      scale: 1.18,
    },
    {
      id: 'vanity_table',
      name: 'Vanity',
      gw: 2,
      gh: 1,
      cat: 'surfaces',
      style: 'elegant',
      mount: 'floor',
      surface: { slots: 2, y: 0.58, w: 0.46 },
    },
    {
      id: 'pink_armchair',
      name: 'Armchair',
      gw: 1,
      gh: 1,
      cat: 'seating',
      style: 'modern',
      mount: 'floor',
    },
    {
      id: 'round_side_table',
      name: 'Side Table',
      gw: 1,
      gh: 1,
      cat: 'surfaces',
      style: 'minimal',
      mount: 'floor',
      scale: 0.95,
      surface: { slots: 1, y: 0.28, w: 0.4 },
    },
    {
      id: 'potted_plant_pink',
      name: 'Pink Plant',
      gw: 1,
      gh: 1,
      cat: 'decor',
      style: 'natural',
      mount: 'floor',
      small: true,
      sscale: 0.78,
    },
    {
      id: 'floor_lamp_gold',
      name: 'Floor Lamp',
      gw: 1,
      gh: 1,
      cat: 'lighting',
      style: 'elegant',
      mount: 'floor',
      light: true,
      lightColor: [255, 225, 175],
      lightY: 0.16,
    },
    {
      id: 'fluffy_rug_pink',
      name: 'Fluffy Rug',
      gw: 2,
      gh: 2,
      cat: 'textiles',
      style: 'cozy',
      mount: 'floor',
      flat: true,
    },
    {
      id: 'bookshelf_white',
      name: 'Bookshelf',
      gw: 1,
      gh: 2,
      cat: 'surfaces',
      style: 'modern',
      mount: 'floor',
      surface: { slots: 2, y: 0.09, w: 0.44 },
    },
    {
      id: 'bean_bag_pink',
      name: 'Bean Bag',
      gw: 1,
      gh: 1,
      cat: 'seating',
      style: 'casual',
      mount: 'floor',
    },
    {
      id: 'desk_white_gold',
      name: 'Desk',
      gw: 2,
      gh: 1,
      cat: 'surfaces',
      style: 'elegant',
      mount: 'floor',
      surface: { slots: 2, y: 0.33, w: 0.48 },
    },
    {
      id: 'cushion_pile',
      name: 'Cushions',
      gw: 1,
      gh: 1,
      cat: 'textiles',
      style: 'cozy',
      mount: 'floor',
      flat: true,
    },
    {
      id: 'vanity_stool',
      name: 'Stool',
      gw: 1,
      gh: 1,
      cat: 'seating',
      style: 'elegant',
      mount: 'floor',
      scale: 0.9,
    },
    {
      id: 'nightstand_pink',
      name: 'Nightstand',
      gw: 1,
      gh: 1,
      cat: 'surfaces',
      style: 'cute',
      mount: 'floor',
      scale: 0.95,
      surface: { slots: 1, y: 0.26, w: 0.4 },
    },
    {
      id: 'table_lamp_pink',
      name: 'Table Lamp',
      gw: 1,
      gh: 1,
      cat: 'lighting',
      style: 'cute',
      mount: 'floor',
      scale: 0.8,
      small: true,
      sscale: 0.9,
      light: true,
      lightColor: [255, 215, 190],
      lightY: 0.25,
    },
    // ---- shop pieces (unlocked with hearts) ----
    {
      id: 'cat_bed_pink',
      name: 'Kitty Bed',
      gw: 1,
      gh: 1,
      cat: 'textiles',
      style: 'cute',
      mount: 'floor',
      scale: 0.95,
      price: 25,
    },
    {
      id: 'heart_balloons',
      name: 'Balloons',
      gw: 1,
      gh: 1,
      cat: 'decor',
      style: 'playful',
      mount: 'floor',
      scale: 1.05,
      price: 30,
    },
    {
      id: 'pink_piano',
      name: 'Piano',
      gw: 2,
      gh: 1,
      cat: 'decor',
      style: 'elegant',
      mount: 'floor',
      scale: 1.1,
      price: 45,
    },
    {
      id: 'vinyl_player_pink',
      name: 'Record Player',
      gw: 1,
      gh: 1,
      cat: 'decor',
      style: 'playful',
      mount: 'floor',
      scale: 0.7,
      small: true,
      sscale: 0.85,
      price: 20,
    },
    {
      id: 'teacup_set_pink',
      name: 'Tea Set',
      gw: 1,
      gh: 1,
      cat: 'decor',
      style: 'cute',
      mount: 'floor',
      scale: 0.6,
      small: true,
      sscale: 0.72,
      price: 12,
    },
    {
      id: 'photo_frame_pink',
      name: 'Photo Frame',
      gw: 1,
      gh: 1,
      cat: 'decor',
      style: 'cute',
      mount: 'floor',
      scale: 0.55,
      small: true,
      sscale: 0.62,
      price: 12,
    },
    // ---- themed sets (bundle unlock) ----
    {
      id: 'cake_stand_pink',
      name: 'Cake Stand',
      gw: 1,
      gh: 1,
      cat: 'decor',
      style: 'sweet',
      mount: 'floor',
      scale: 0.6,
      small: true,
      sscale: 0.74,
      price: 14,
      set: 'bakery',
    },
    {
      id: 'pastry_cart_pink',
      name: 'Pastry Cart',
      gw: 2,
      gh: 1,
      cat: 'surfaces',
      style: 'sweet',
      mount: 'floor',
      scale: 1.05,
      price: 38,
      set: 'bakery',
      surface: { slots: 2, y: 0.3, w: 0.5 },
    },
    {
      id: 'cloud_sofa_pink',
      name: 'Cloud Sofa',
      gw: 2,
      gh: 1,
      cat: 'seating',
      style: 'dreamy',
      mount: 'floor',
      scale: 1.08,
      price: 40,
      set: 'cloud',
    },
    {
      id: 'sakura_tree_pot',
      name: 'Sakura Tree',
      gw: 1,
      gh: 1,
      cat: 'decor',
      style: 'natural',
      mount: 'floor',
      scale: 1.3,
      price: 36,
      set: 'sakura',
    },
    // ---- wall mounted ----
    {
      id: 'wall_mirror_ornate',
      name: 'Wall Mirror',
      gw: 1,
      gh: 1,
      cat: 'decor',
      style: 'elegant',
      mount: 'wall',
      wscale: 1.45,
    },
    {
      id: 'wall_art_abstract',
      name: 'Wall Art',
      gw: 1,
      gh: 1,
      cat: 'decor',
      style: 'modern',
      mount: 'wall',
      wscale: 1.3,
    },
    {
      id: 'string_lights',
      name: 'Fairy Lights',
      gw: 3,
      gh: 1,
      cat: 'lighting',
      style: 'dreamy',
      mount: 'wall',
      wscale: 1.0,
      row: 0,
      light: true,
      lightColor: [255, 235, 200],
      twinkle: true,
    },
    {
      id: 'wall_window_pink',
      name: 'Window',
      gw: 2,
      gh: 1,
      cat: 'decor',
      style: 'dreamy',
      mount: 'wall',
      wscale: 1.15,
      light: true,
      lightColor: [210, 230, 255],
      daylight: true,
    },
    {
      id: 'wall_shelf_pink',
      name: 'Wall Shelf',
      gw: 2,
      gh: 1,
      cat: 'surfaces',
      style: 'cute',
      mount: 'wall',
      wscale: 1.05,
      surface: { slots: 2, y: 0.34, w: 0.78 },
    },
    {
      id: 'wall_neon_heart',
      name: 'Neon Heart',
      gw: 1,
      gh: 1,
      cat: 'lighting',
      style: 'playful',
      mount: 'wall',
      wscale: 1.35,
      light: true,
      lightColor: [255, 120, 190],
      neon: true,
    },
    {
      id: 'wall_cloud_moon',
      name: 'Moon & Cloud',
      gw: 2,
      gh: 1,
      cat: 'lighting',
      style: 'dreamy',
      mount: 'wall',
      wscale: 1.2,
      light: true,
      lightColor: [205, 220, 255],
      price: 34,
      set: 'cloud',
    },
    {
      id: 'wall_sakura_branch',
      name: 'Sakura Branch',
      gw: 3,
      gh: 1,
      cat: 'decor',
      style: 'natural',
      mount: 'wall',
      wscale: 1.0,
      row: 0,
      price: 30,
      set: 'sakura',
    },
  ];
  const SETS = [
    {
      key: 'bakery',
      name: 'Bakery Sweets',
      ic: '🧁',
      ids: ['cake_stand_pink', 'pastry_cart_pink'],
      look: { floor: 'checkered', wall: 'cream', pattern: 'stripe', time: 'day' },
    },
    {
      key: 'cloud',
      name: 'Cloud Kawaii',
      ic: '☁️',
      ids: ['cloud_sofa_pink', 'wall_cloud_moon'],
      look: { floor: 'carpet', wall: 'lavender', pattern: 'plain', time: 'night' },
    },
    {
      key: 'sakura',
      name: 'Sakura Dream',
      ic: '🌸',
      ids: ['sakura_tree_pot', 'wall_sakura_branch'],
      look: { floor: 'wood', wall: 'blush', pattern: 'floral', time: 'dusk' },
    },
  ];
  const byId = (id) => CATALOG.find((c) => c.id === id);
  const CATS = [
    { key: 'picks', label: '✨ Picks' },
    { key: 'look', label: '🎨 Room Look' },
    { key: 'shop', label: '🛍 Shop' },
    { key: 'fav', label: '⭐ Faves' },
    { key: 'recent', label: '🕘 Recent' },
    { key: 'beds', label: '🛏 Beds' },
    { key: 'seating', label: '🛋 Seating' },
    { key: 'surfaces', label: '🪞 Tables' },
    { key: 'lighting', label: '💡 Lights' },
    { key: 'decor', label: '🖼 Decor' },
    { key: 'textiles', label: '🧸 Soft' },
  ];
  const ROOMS = [
    {
      key: 'bedroom',
      name: 'Bedroom',
      icon: '🛏',
      look: { floor: 'wood', wall: 'blush', pattern: 'stripe', time: 'day' },
    },
    {
      key: 'lounge',
      name: 'Lounge',
      icon: '🛋',
      look: { floor: 'marble', wall: 'rose', pattern: 'floral', time: 'day' },
    },
    {
      key: 'studio',
      name: 'Studio',
      icon: '🎨',
      look: { floor: 'checkered', wall: 'lavender', pattern: 'plain', time: 'dusk' },
    },
    {
      key: 'balcony',
      name: 'Balcony',
      icon: '🌸',
      look: { floor: 'checkered', wall: 'mint', pattern: 'floral', time: 'dusk' },
    },
  ];
  const VISITORS = [
    {
      id: 'visitor_bunny',
      name: 'Bella Bun',
      ic: '🐰',
      love: 'textiles',
      hi: ['Knock knock! Is this the famous dream home?', 'Hi hi! I brought good vibes ✨'],
      back: [
        'I\u2019m back! Show me what changed 💕',
        'Bella again — I couldn\u2019t stay away.',
      ],
    },
    {
      id: 'visitor_kitty',
      name: 'Mochi',
      ic: '🐱',
      love: 'seating',
      hi: ['Mrrp! I heard there are cosy spots here.', 'Purr… may I have a look around?'],
      back: ['Mrrp — your best customer returns 🐾', 'I told all the cats about this place.'],
    },
    {
      id: 'visitor_fairy',
      name: 'Twinkle',
      ic: '🧚',
      love: 'lighting',
      hi: ['A sprinkle of magic for your room!', 'I flew all this way to see your style.'],
      back: ['Back again — my favourite house ✨', 'I brought more sparkle this time!'],
    },
  ];
  const TUTORIAL_WISH = {
    text: 'a first cosy start — pop two pieces on the floor and hang one on the wall',
    need: { count: 2, wall: 1 },
    hearts: 12,
    tutorial: true,
  };
  const WISHES = [
    {
      text: 'somewhere soft to sit and a rug under my toes',
      need: { cats: { seating: 1, textiles: 1 } },
      hearts: 9,
    },
    { text: 'three pretty things up on the walls', need: { wall: 3 }, hearts: 10 },
    {
      text: 'the lights low and a lamp glowing',
      need: { time: 'night', light: 1 },
      hearts: 9,
    },
    { text: 'a little something placed on a table', need: { stack: 1 }, hearts: 8 },
    {
      text: 'a reading nook — a chair, a shelf and a light',
      need: { ids: ['pink_armchair', 'bookshelf_white'], cats: { lighting: 1 } },
      hearts: 12,
    },
    {
      text: 'two plants, so it feels like a garden',
      need: { idCount: { potted_plant_pink: 2 } },
      hearts: 9,
    },
    { text: 'a proper full room — eight pieces at least', need: { count: 8 }, hearts: 11 },
    { text: 'golden hour light, please', need: { time: 'dusk' }, hearts: 6 },
    {
      text: 'a mirror so I can fix my bow',
      need: { ids: ['wall_mirror_ornate'] },
      hearts: 7,
    },
    {
      text: 'a desk where I can write my diary',
      need: { ids: ['desk_white_gold'] },
      hearts: 7,
    },
    { text: 'a real bed — I feel a nap coming', need: { ids: ['canopy_bed'] }, hearts: 8 },
    {
      text: 'fairy lights and cushions for a sleepover',
      need: { ids: ['string_lights', 'cushion_pile'] },
      hearts: 10,
    },
    { text: 'bright daytime sun on the walls', need: { time: 'day' }, hearts: 6 },
    { text: 'two little treasures resting on shelves', need: { stack: 2 }, hearts: 10 },
    { text: 'a window to daydream out of', need: { ids: ['wall_window_pink'] }, hearts: 7 },
    {
      text: 'a vanity corner with a stool',
      need: { ids: ['vanity_table', 'vanity_stool'] },
      hearts: 9,
    },
  ];
  const STICKERS = [
    { id: 'first', ic: '🌸', name: 'First Touch', hint: 'Place your first piece', hearts: 5 },
    { id: 'cosy5', ic: '🛋️', name: 'Getting Cosy', hint: '5 pieces in one room', hearts: 6 },
    { id: 'gallery', ic: '🖼️', name: 'Gallery Wall', hint: 'Hang 3 wall pieces', hearts: 8 },
    {
      id: 'details',
      ic: '☕',
      name: 'Little Details',
      hint: 'Stack 2 things on surfaces',
      hearts: 8,
    },
    {
      id: 'nightowl',
      ic: '🌙',
      name: 'Night Owl',
      hint: 'Try the night lighting',
      hearts: 5,
    },
    {
      id: 'floorfan',
      ic: '🧱',
      name: 'Floor Sampler',
      hint: 'Try all four floors',
      hearts: 10,
      unlockWall: 'hearts',
    },
    {
      id: 'inspired',
      ic: '🎲',
      name: 'Inspired',
      hint: 'Apply 3 inspiration looks',
      hearts: 8,
    },
    { id: 'host', ic: '💌', name: 'Perfect Host', hint: 'Make 3 visitors happy', hearts: 12 },
    {
      id: 'cheese',
      ic: '📷',
      name: 'Say Cheese',
      hint: 'Save a photo in 📷 mode',
      hearts: 5,
    },
    {
      id: 'fullhouse',
      ic: '🏠',
      name: 'Full House',
      hint: '5+ pieces in all 3 rooms',
      hearts: 15,
    },
    { id: 'colour', ic: '🎨', name: 'Colour Play', hint: 'Recolour 5 pieces', hearts: 8 },
    {
      id: 'collector',
      ic: '💎',
      name: 'Collector',
      hint: 'Unlock 4 shop pieces',
      hearts: 15,
    },
    { id: 'closeup', ic: '🔍', name: 'Close-Up', hint: 'Zoom in on your details', hearts: 5 },
    {
      id: 'album3',
      ic: '📸',
      name: 'Photographer',
      hint: 'Save 3 photos to the album',
      hearts: 10,
    },
    {
      id: 'setlove',
      ic: '🎁',
      name: 'Set Collector',
      hint: 'Unlock a whole themed set',
      hearts: 12,
    },
    {
      id: 'balcony',
      ic: '🌸',
      name: 'Balcony Bloom',
      hint: '5 pieces on the balcony',
      hearts: 10,
    },
  ];
  const INSPO_ADJ = [
    'Sugar',
    'Velvet',
    'Cloudy',
    'Golden',
    'Midnight',
    'Peachy',
    'Sherbet',
    'Moonlit',
    'Marshmallow',
    'Sakura',
    'Vanilla',
    'Neon',
    'Pearl',
    'Bubblegum',
    'Honey',
    'Frosted',
  ];
  const INSPO_NOUN = [
    'Nook',
    'Retreat',
    'Studio',
    'Hideaway',
    'Lounge',
    'Loft',
    'Daydream',
    'Corner',
    'Suite',
    'Atelier',
    'Cocoon',
    'Sanctuary',
    'Club',
    'Parlour',
  ];
  const INSPO_DESC = [
    'Pick a hero piece and let everything else whisper.',
    'Layer soft things low and keep the walls playful.',
    'One light, one plant, one perfect seat.',
    'Go bold on the walls, gentle on the floor.',
    'Little treasures on every surface.',
    'Symmetry today — two of everything.',
    'Warm glow, low seats, nowhere to be.',
    'Fill one corner completely, leave the rest airy.',
  ];
  const FRAMES = ['Hearts', 'Gold', 'Polaroid', 'None'];
  const FILTERS = [
    { name: 'None' },
    { name: 'Warm', tint: 'rgba(255,168,88,0.20)', op: 'overlay' },
    { name: 'Dreamy', tint: 'rgba(255,150,210,0.18)', op: 'soft-light', soft: true },
    { name: 'Cotton', tint: 'rgba(255,214,238,0.28)', op: 'soft-light' },
    { name: 'Mono', desat: true },
  ];
  const PHOTO_EMOJI = ['💖', '✨', '🎀', '🌸', '⭐', '🦋', '☁️', '🍓'];
  const CAPTIONS = [
    '♡ My Dream Home ♡',
    '✨ home sweet home ✨',
    '🎀 pastel dreams 🎀',
    '♡ cosy corner ♡',
    '🌸 my happy place 🌸',
  ];

  const FLOORS = {
    wood: { label: 'Wood Planks', asset: 'room_floor_wood', fallback: '#EBCFA8' },
    carpet: { label: 'Pink Carpet', asset: 'room_floor_carpet', fallback: '#FFBCC8' },
    marble: { label: 'Marble', asset: 'room_floor_marble', fallback: '#F4F1F1' },
    checkered: { label: 'Checkered', asset: 'room_floor_checkered', fallback: '#FFE8EE' },
  };
  const WALLPAPERS = {
    plain: { label: 'Plain', asset: null },
    stripe: { label: 'Stripes', asset: 'wall_texture_stripe' },
    floral: { label: 'Floral', asset: 'wall_texture_floral' },
    hearts: { label: 'Hearts', asset: 'wall_texture_hearts', sticker: 'floorfan' },
  };
  const WALL_TINTS = {
    blush: '#FFD6DE',
    rose: '#FFC2CD',
    magenta: '#FFA3C6',
    lavender: '#DFD9F7',
    mint: '#D3EEE2',
    cream: '#FFF0DA',
  };
  const TIMES = {
    day: {
      label: 'Day',
      icon: '☀️',
      sky: ['#FFF8FA', '#FFEDF3', '#FFE2EC'],
      overlay: null,
      glow: 0.0,
      stars: 0,
    },
    dusk: {
      label: 'Dusk',
      icon: '🌇',
      sky: ['#FFE6CF', '#FFC9D6', '#F1AEC8'],
      overlay: 'rgba(255,132,90,0.15)',
      glow: 0.65,
      stars: 0,
    },
    night: {
      label: 'Night',
      icon: '🌙',
      sky: ['#241F4A', '#3A2B5C', '#503569'],
      overlay: 'rgba(34,30,92,0.44)',
      glow: 1.0,
      stars: 60,
    },
  };
  const TIME_ORDER = ['day', 'dusk', 'night'];

  const VARIANTS = [
    { name: 'Original', filter: 'none' },
    { name: 'Lavender', filter: 'hue-rotate(38deg) saturate(1.05)' },
    { name: 'Mint', filter: 'hue-rotate(140deg) saturate(0.85)' },
    { name: 'Peach', filter: 'hue-rotate(-24deg) saturate(1.15)' },
    { name: 'Sky', filter: 'hue-rotate(185deg) saturate(0.95)' },
    { name: 'Cream', filter: 'saturate(0.28) brightness(1.06)' },
  ];

  const DEFAULT_INSPO = [
    {
      title: 'Sleepover Night',
      desc: 'Soft floor, low light, everybody on the ground.',
      floor: 'carpet',
      wall: 'blush',
      pattern: 'stripe',
      time: 'night',
      picks: ['bean_bag_pink', 'cushion_pile', 'string_lights', 'fluffy_rug_pink'],
    },
    {
      title: 'Glam Vanity Corner',
      desc: 'Mirror, stool and a warm little lamp.',
      floor: 'marble',
      wall: 'rose',
      pattern: 'floral',
      time: 'day',
      picks: ['vanity_table', 'vanity_stool', 'wall_mirror_ornate', 'table_lamp_pink'],
    },
    {
      title: 'Study & Daydream',
      desc: 'A desk by the wall and something clever to read.',
      floor: 'wood',
      wall: 'lavender',
      pattern: 'stripe',
      time: 'day',
      picks: ['desk_white_gold', 'bookshelf_white', 'floor_lamp_gold', 'wall_art_abstract'],
    },
    {
      title: 'Botanical Blush',
      desc: 'Bring the garden inside and keep it airy.',
      floor: 'wood',
      wall: 'mint',
      pattern: 'floral',
      time: 'day',
      picks: ['potted_plant_pink', 'wall_shelf_pink', 'pink_armchair', 'round_side_table'],
    },
    {
      title: 'Neon Sweetheart',
      desc: 'Checkers, glow and zero rules.',
      floor: 'checkered',
      wall: 'magenta',
      pattern: 'plain',
      time: 'night',
      picks: ['wall_neon_heart', 'bean_bag_pink', 'string_lights', 'cushion_pile'],
    },
    {
      title: 'Princess Suite',
      desc: 'Canopy bed centre stage, everything else whispers.',
      floor: 'carpet',
      wall: 'rose',
      pattern: 'floral',
      time: 'dusk',
      picks: ['canopy_bed', 'nightstand_pink', 'table_lamp_pink', 'fluffy_rug_pink'],
    },
    {
      title: 'Minimal Cream',
      desc: 'Three lovely things, nothing more.',
      floor: 'marble',
      wall: 'cream',
      pattern: 'plain',
      time: 'day',
      picks: [
        'round_side_table',
        'bookshelf_white',
        'potted_plant_pink',
        'wall_art_abstract',
      ],
    },
    {
      title: 'Golden Hour Lounge',
      desc: 'A window, a chair, and the light doing the work.',
      floor: 'wood',
      wall: 'blush',
      pattern: 'stripe',
      time: 'dusk',
      picks: ['pink_armchair', 'floor_lamp_gold', 'wall_window_pink', 'cushion_pile'],
    },
  ];

  // ===================== CONFIG READ =====================
  const roomCfg = config.room || {};
  const rget = (k, d) => (roomCfg[k] !== undefined && roomCfg[k] !== null ? roomCfg[k] : d);
  const INSPO =
    Array.isArray(config.inspirations) && config.inspirations.length
      ? config.inspirations
      : DEFAULT_INSPO;

  let floorType = FLOORS[rget('floorType', 'wood')] ? rget('floorType', 'wood') : 'wood';
  let wallPattern = WALLPAPERS[rget('wallPattern', 'stripe')]
    ? rget('wallPattern', 'stripe')
    : 'stripe';
  let wallColor = WALL_TINTS[rget('wallColor', 'blush')]
    ? rget('wallColor', 'blush')
    : 'blush';
  let timeOfDay = TIMES[rget('timeOfDay', 'day')] ? rget('timeOfDay', 'day') : 'day';
  let gridVisible = !!rget('gridVisible', false);

  // ===================== LAYOUT =====================
  let GRID = Math.max(6, Math.min(10, Math.round(rget('roomSize', 8))));
  let TW = 82,
    TH = 41,
    WALL_H = 213,
    OX = 360,
    OY = 540;
  const PANEL_TOP = 1012;
  function computeLayout() {
    TW = Math.min(84, Math.floor(660 / GRID));
    if (TW % 2 === 1) TW -= 1;
    TH = Math.round(TW / 2);
    WALL_H = Math.round(TH * 5.2);
    OX = 360;
    const top = 214,
      bottom = PANEL_TOP - 20;
    const total = WALL_H + GRID * TH;
    OY = Math.round(top + Math.max(0, bottom - top - total) / 2 + WALL_H);
  }
  computeLayout();

  function g2s(gx, gy) {
    return { x: OX + ((gx - gy) * TW) / 2, y: OY + ((gx + gy) * TH) / 2 };
  }
  function s2g(sx, sy) {
    const dx = sx - OX,
      dy = sy - OY;
    return {
      gx: Math.floor((dx / (TW / 2) + dy / (TH / 2)) / 2),
      gy: Math.floor((dy / (TH / 2) - dx / (TW / 2)) / 2),
    };
  }
  const slotLen = () => Math.hypot(TW / 2, TH / 2);
  function wallPoint(wall, u, v) {
    const s = wall === 'left' ? -1 : 1;
    return { x: OX + (s * u * TW) / 2, y: OY - WALL_H + (u * TH) / 2 + v };
  }
  function screenToWall(sx, sy) {
    const wall = sx < OX ? 'left' : 'right';
    const s = wall === 'left' ? -1 : 1;
    const u = (sx - OX) / ((s * TW) / 2);
    const v = sy - (OY - WALL_H) - (u * TH) / 2;
    return { wall, u, v };
  }
  const validG = (gx, gy) => gx >= 0 && gy >= 0 && gx < GRID && gy < GRID;

  // ===================== STATE =====================
  let viewCache = null;
  let statCache = null;
  // redraw bookkeeping: the canvas is only painted when something actually changed
  let needsDraw = true,
    lastActivity = 0,
    allowSparkle = true;
  function wake() {
    lastActivity = performance.now();
    needsDraw = true;
  }
  let placedItems = [];
  let occupancy = [];
  let wallOcc = { left: [[], []], right: [[], []] };
  let selectedPalette = null;
  let selectedItemUid = null;
  let hoverTarget = null; // {kind:'floor'|'wall', ...} preview
  let hoverDef = null;
  let dragging = null;
  let undoStack = [],
    redoStack = [];
  let uidCounter = 0;
  let currentPalette = [];
  let suggestedIds = [];
  let sparkles = [],
    burstParticles = [];
  let audioReady = false;
  let photoMode = false;
  let inspoIndex = -1,
    inspoActive = null;
  let saveSlots = [null, null, null];
  let lastFrame = performance.now();
  let animTime = 0;
  let activeTab = 'picks';

  // ---- house (multi room) ----
  let currentRoom = 0;
  let roomDesigns = ROOMS.map(() => null);

  // ---- player progress (persisted) ----
  let hearts = 0;
  let unlocked = []; // shop item ids bought
  let earnedStickers = []; // sticker ids
  let prog = { visitors: 0, photos: 0, looks: 0, recolours: 0, floors: {}, walls: [] };

  // ---- visitor ----
  let visitor = null; // { def, wish, stage, t, hearts }
  let visitorCardOpen = false;
  let visitorTimer = 26;
  let ftueWaiting = false;
  let lastWish = -1,
    lastVisitor = -1;
  let hearts_fx = [];

  // ---- photo mode ----
  let photoFrame = 0,
    photoFilter = 0,
    captionIdx = 0;
  let photoStickers = [];
  let stickerPick = null;

  // ---- camera (zoom & pan) ----
  let cam = { z: 1, x: 0, y: 0 };
  const CAM_MAX = 2.8;

  // ---- album, favourites, recents, guest book, visitor friendship ----
  let photos = [];
  const photoThumbs = {};
  let favIds = [];
  let recentIds = [];
  let guestBook = [];
  let vstats = {};

  // creators get the whole catalogue in edit mode; players unlock with hearts
  const isUnlocked = (def) =>
    mode === 'edit' || !def.price || unlocked.indexOf(def.id) !== -1;
  const wallpaperOpen = (k) => {
    const wp = WALLPAPERS[k];
    return (
      !!wp && (mode === 'edit' || !wp.sticker || earnedStickers.indexOf(wp.sticker) !== -1)
    );
  };

  function clearOcc() {
    occupancy = Array.from({ length: GRID }, () => Array(GRID).fill(null));
    wallOcc = {
      left: [Array(GRID).fill(null), Array(GRID).fill(null)],
      right: [Array(GRID).fill(null), Array(GRID).fill(null)],
    };
    if (typeof invalidateView === 'function') invalidateView();
  }
  clearOcc();

  function getEffSize(item) {
    const d = byId(item.id);
    if (!d) return { w: 1, h: 1 };
    return item.rotation % 2 === 0 ? { w: d.gw, h: d.gh } : { w: d.gh, h: d.gw };
  }
  function canPlaceFloor(gw, gh, gx, gy, excludeUid) {
    for (let dx = 0; dx < gw; dx++)
      for (let dy = 0; dy < gh; dy++) {
        const cx = gx + dx,
          cy = gy + dy;
        if (!validG(cx, cy)) return false;
        const o = occupancy[cx][cy];
        if (o && o !== excludeUid) return false;
      }
    return true;
  }
  function setFloorOcc(item, val) {
    const s = getEffSize(item);
    for (let dx = 0; dx < s.w; dx++)
      for (let dy = 0; dy < s.h; dy++) {
        const cx = item.gx + dx,
          cy = item.gy + dy;
        if (validG(cx, cy)) occupancy[cx][cy] = val;
      }
  }
  function wallSlots(def) {
    return Math.max(1, Math.ceil(def.gw));
  }
  function canPlaceWall(def, wall, wu, row, excludeUid) {
    const n = wallSlots(def);
    if (wu < 0 || wu + n > GRID) return false;
    for (let i = 0; i < n; i++) {
      const o = wallOcc[wall][row][wu + i];
      if (o && o !== excludeUid) return false;
    }
    return true;
  }
  function setWallOcc(item, val) {
    const def = byId(item.id);
    if (!def) return;
    const n = wallSlots(def);
    for (let i = 0; i < n; i++) {
      const s = item.wu + i;
      if (s >= 0 && s < GRID) wallOcc[item.wall][item.row][s] = val;
    }
  }
  function setOcc(item, val) {
    if (item.kind === 'stack') return; // stacks live on their host
    if (item.kind === 'wall') setWallOcc(item, val);
    else setFloorOcc(item, val);
  }

  // ---- stacking (small items on top of tables / shelves) ----
  function hostSlots(host) {
    const d = byId(host.id);
    return d && d.surface ? Math.max(1, d.surface.slots) : 0;
  }
  function childrenOf(uid) {
    return placedItems.filter((i) => i.kind === 'stack' && i.hostUid === uid);
  }
  function stackFree(hostUid, slot, excludeUid) {
    return !placedItems.some(
      (i) =>
        i.kind === 'stack' && i.hostUid === hostUid && i.slot === slot && i.uid !== excludeUid
    );
  }
  function freeSlotNear(host, sx, excludeUid) {
    const n = hostSlots(host);
    if (!n) return -1;
    const a = hostAnchor(host);
    let best = -1,
      bestD = 1e9;
    for (let s = 0; s < n; s++) {
      if (!stackFree(host.uid, s, excludeUid)) continue;
      const cx = a ? a.x + (s - (n - 1) / 2) * (a.w / n) : 0;
      const d = Math.abs(cx - sx);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }
  function hostAnchor(host) {
    const d = byId(host.id);
    if (!d || !d.surface) return null;
    if (host.kind === 'wall') {
      const m = wallMetrics(host);
      const p = wallPoint(host.wall, m.u0 + m.wSlots / 2, m.vTop + m.hPx * d.surface.y);
      return { x: p.x, y: p.y, w: m.wSlots * slotLen() * (d.surface.w || 0.7) };
    }
    const m = floorMetrics(host);
    return { x: m.ctr.x, y: m.y + m.rh * d.surface.y, w: m.rw * (d.surface.w || 0.5) };
  }
  function stackBox(item) {
    const host = placedItems.find((i) => i.uid === item.hostUid);
    if (!host) return null;
    const a = hostAnchor(host);
    if (!a) return null;
    const def = byId(item.id),
      img = imgCache[item.id];
    if (!def) return null;
    const n = Math.max(1, hostSlots(host));
    const w = (a.w / n) * 0.98 * (def.sscale || 0.8);
    const ar = img && img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1;
    const h = w * ar;
    const cx = a.x + (item.slot - (n - 1) / 2) * (a.w / n);
    return { img, def, x: cx - w / 2, y: a.y - h, w, h, cx, by: a.y };
  }

  // ===================== CAMERA =====================
  function camApply() {
    ctx.transform(cam.z, 0, 0, cam.z, cam.x, cam.y);
  }
  function w2s(p) {
    return { x: p.x * cam.z + cam.x, y: p.y * cam.z + cam.y };
  }
  function s2w(p) {
    return { x: (p.x - cam.x) / cam.z, y: (p.y - cam.y) / cam.z };
  }
  function clampCam() {
    cam.z = Math.max(1, Math.min(CAM_MAX, cam.z));
    if (cam.z <= 1.001) {
      cam.z = 1;
      cam.x = 0;
      cam.y = 0;
      return;
    }
    const bx0 = OX - (GRID * TW) / 2,
      bx1 = OX + (GRID * TW) / 2;
    const by0 = OY - WALL_H,
      by1 = OY + GRID * TH;
    const loX = 720 - bx1 * cam.z,
      hiX = -bx0 * cam.z;
    cam.x = loX > hiX ? (loX + hiX) / 2 : Math.max(loX, Math.min(hiX, cam.x));
    const loY = PANEL_TOP - by1 * cam.z,
      hiY = 150 - by0 * cam.z;
    cam.y = loY > hiY ? (loY + hiY) / 2 : Math.max(loY, Math.min(hiY, cam.y));
  }
  function updateZoomUI() {
    const o = document.getElementById('btn-zoom-out');
    const i = document.getElementById('btn-zoom-in');
    if (o) o.classList.toggle('disabled', cam.z <= 1.01);
    if (i) i.classList.toggle('disabled', cam.z >= CAM_MAX - 0.01);
  }
  function zoomAt(z, sx, sy) {
    const w = s2w({ x: sx, y: sy });
    cam.z = Math.max(1, Math.min(CAM_MAX, z));
    cam.x = sx - w.x * cam.z;
    cam.y = sy - w.y * cam.z;
    clampCam();
    updateZoomUI();
    hidePopup();
    wake();
    if (cam.z > 1.2 && !prog.zoomed) {
      prog.zoomed = 1;
      checkStickers();
    }
  }

  // ===================== ASSETS =====================
  // Only what the very first frame needs is awaited; everything else streams in
  // afterwards so the room is interactive almost immediately.
  const imgCache = {};
  const spriteCache = {}; // recoloured variants, baked once
  const glowCache = {}; // radial light sprites, baked once
  const skyGrads = {}; // one gradient per time of day
  let roomCv = null,
    roomCvScale = 0,
    roomBox = null,
    roomDirty = true;
  let texturesReady = false,
    uiReady = false;
  const TEXTURE_IDS = [
    'room_floor_wood',
    'room_floor_carpet',
    'room_floor_marble',
    'room_floor_checkered',
    'wall_texture_stripe',
    'wall_texture_floral',
    'wall_texture_hearts',
  ];
  const IMAGE_IDS = CATALOG.map((c) => c.id)
    .concat(TEXTURE_IDS)
    .concat(VISITORS.map((v) => v.id));
  // Keep first paint fast: textures and the default catalogue are critical;
  // visitors, shop pieces, and extra art can stream in after the room is live.
  const CRITICAL_IMAGE_IDS = Array.from(
    new Set(TEXTURE_IDS.concat(CATALOG.slice(0, 10).map((c) => c.id)))
  );
  const OPTIONAL_IMAGE_IDS = IMAGE_IDS.filter((id) => CRITICAL_IMAGE_IDS.indexOf(id) === -1);
  const AUDIO_IDS = [
    'ambient_music',
    'place_item_sfx',
    'rotate_item_sfx',
    'delete_item_sfx',
    'clear_room_sfx',
    'ambience_day',
    'ambience_night',
  ];

  // ===================== AUDIO =====================
  let muted = false;
  let audioCtx = null,
    audioBuffers = {},
    musicSrc = null,
    musicGain = null;
  let audioLoadPromise = null;
  const ambSrc = {},
    ambGain = {};
  // all sounds are decoded during the loading screen; playback simply resumes
  // the (initially suspended) context on the player's first touch
  async function preloadAudio(onStep) {
    const step = typeof onStep === 'function' ? onStep : function () {};
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      musicGain = audioCtx.createGain();
      musicGain.connect(audioCtx.destination);
      musicGain.gain.value = muted ? 0 : rget('musicVolume', 70) / 100;
    } catch (e) {
      audioCtx = null;
      AUDIO_IDS.forEach(step);
      return;
    }
    // Decode only two audio assets at a time. This avoids a large decode
    // spike on low-end phones while still preparing audio quickly.
    let nextAudio = 0;
    const worker = async () => {
      while (nextAudio < AUDIO_IDS.length) {
        const id = AUDIO_IDS[nextAudio++];
        try {
          const a = lib.getAsset(id);
          if (a) {
            const r = await fetch(a.url);
            const b = await r.arrayBuffer();
            audioBuffers[id] = await audioCtx.decodeAudioData(b);
          }
        } catch (e) {}
        step();
      }
    };
    await Promise.all([worker(), worker()]);
  }
  function startAmbience() {
    if (!audioCtx) return;
    ['ambience_day', 'ambience_night'].forEach((id) => {
      if (!audioBuffers[id] || ambSrc[id]) return;
      try {
        const g = audioCtx.createGain();
        g.gain.value = 0;
        g.connect(audioCtx.destination);
        const s = audioCtx.createBufferSource();
        s.buffer = audioBuffers[id];
        s.loop = true;
        s.connect(g);
        s.start(0);
        ambSrc[id] = s;
        ambGain[id] = g;
      } catch (e) {}
    });
    updateAmbience();
  }
  function updateAmbience() {
    if (!audioCtx) return;
    const vol = muted ? 0 : rget('musicVolume', 70) / 100;
    const night = timeOfDay === 'night' ? 1 : timeOfDay === 'dusk' ? 0.55 : 0;
    const targets = {
      ambience_day: (1 - night) * 0.32 * vol,
      ambience_night: night * 0.4 * vol,
    };
    Object.keys(targets).forEach((id) => {
      const g = ambGain[id];
      if (!g) return;
      try {
        g.gain.cancelScheduledValues(audioCtx.currentTime);
        g.gain.linearRampToValueAtTime(targets[id], audioCtx.currentTime + 1.2);
      } catch (e) {
        g.gain.value = targets[id];
      }
    });
  }
  function playSound(id, vol) {
    if (muted || !audioCtx || !audioBuffers[id]) return;
    const s = audioCtx.createBufferSource();
    s.buffer = audioBuffers[id];
    const g = audioCtx.createGain();
    g.gain.value = vol === undefined ? 0.5 : vol;
    g.connect(audioCtx.destination);
    s.connect(g);
    s.start(0);
  }
  function startMusic() {
    if (!audioCtx || musicSrc) return;
    if (!audioBuffers['ambient_music']) {
      try {
        JX.startProcMusic();
      } catch (e) {}
      return;
    }
    try {
      musicSrc = audioCtx.createBufferSource();
      musicSrc.buffer = audioBuffers['ambient_music'];
      musicSrc.loop = true;
      musicSrc.connect(musicGain);
      musicSrc.start(0);
    } catch (e) {
      musicSrc = null;
    }
  }
  function beginAudioPreload(onStep) {
    if (audioLoadPromise) return audioLoadPromise;
    audioLoadPromise = preloadAudio(onStep).catch((e) => {
      lib.log('Audio preload skipped: ' + (e && e.message ? e.message : e));
    });
    return audioLoadPromise;
  }
  function ensureAudio() {
    audioReady = true;
    // Resume synchronously from the gesture before awaiting network/decode;
    // mobile browsers can otherwise reject the first sound as non-user-initiated.
    if (!audioLoadPromise) beginAudioPreload();
    try {
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) {}
    const start = () => {
      try {
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      } catch (e) {}
      startMusic();
      startAmbience();
    };
    if (audioLoadPromise) audioLoadPromise.then(start);
    else start();
  }
  // player-facing mute: music, ambience and every sound effect at once
  function setMuted(m, persist) {
    muted = !!m;
    if (musicGain) musicGain.gain.value = muted ? 0 : rget('musicVolume', 70) / 100;
    updateAmbience();
    const b = document.getElementById('btn-sound');
    if (b) b.textContent = muted ? '🔇' : '🔊';
    wake();
    if (persist) scheduleSave();
  }

  function clearSprites(id) {
    Object.keys(spriteCache).forEach((k) => {
      if (k.indexOf(id + '|') === 0) delete spriteCache[k];
    });
  }
  let palTimer = null;
  function queuePaletteRefresh() {
    if (!uiReady) return;
    clearTimeout(palTimer);
    palTimer = setTimeout(() => {
      clearCardCache();
      buildPaletteUI();
    }, 200);
  }
  function onImgLoaded(id) {
    clearSprites(id);
    if (texturesReady) {
      const fl = FLOORS[floorType],
        wp = WALLPAPERS[wallPattern];
      if ((fl && fl.asset === id) || (wp && wp.asset === id)) rebuildTextures();
    }
    roomDirty = true;
    wake();
    queuePaletteRefresh();
  }
  function loadImage(id) {
    return new Promise((res) => {
      const a = lib.getAsset(id);
      if (a && a.type === 'image') {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        const done = () => {
          imgCache[id] = img;
          onImgLoaded(id);
          res();
        };
        // decode up front so the very first frames never hitch on a cold image
        img.onload = () => {
          if (img.decode) img.decode().then(done, done);
          else done();
        };
        img.onerror = () => {
          lib.log('Missing asset: ' + id);
          res();
        };
        img.src = a.url;
      } else {
        res();
      }
    });
  }
  // ---- animated loading screen: every asset is awaited to 100% ----
  const loadScreen = document.getElementById('loading-screen');
  const loadFillEl = document.getElementById('load-fill');
  const loadPctEl = document.getElementById('load-pct');
  const loadTipEl = document.getElementById('load-tip');
  const LOAD_TIPS = [
    'Fluffing the cushions…',
    'Painting the walls pink…',
    'Hanging the fairy lights…',
    'Polishing the gold trim…',
    'Brewing tea for visitors…',
    'Sprinkling a little sparkle…',
  ];
  let loadDone = 0,
    loadTotal = 1,
    loadShown = 0,
    loadTipAt = -1,
    loadTicking = true;
  function setLoadPct(p) {
    p = Math.max(0, Math.min(100, Math.floor(p)));
    if (loadFillEl) loadFillEl.style.width = p + '%';
    if (loadPctEl) loadPctEl.textContent = Math.round(p) + '%';
    const ti =
      p >= 100
        ? LOAD_TIPS.length + 1
        : p >= 90
          ? LOAD_TIPS.length
          : Math.min(LOAD_TIPS.length - 1, Math.floor(p / (90 / LOAD_TIPS.length)));
    if (loadTipEl && ti !== loadTipAt) {
      loadTipAt = ti;
      loadTipEl.textContent =
        ti === LOAD_TIPS.length + 1
          ? 'Welcome home!'
          : ti === LOAD_TIPS.length
            ? 'Almost home…'
            : LOAD_TIPS[ti];
    }
  }
  // progress = real finished tasks; the shown value eases up but never passes loadDone
  function bumpLoad() {
    loadDone = Math.min(loadTotal, loadDone + 1);
  }
  function loadTick() {
    if (!loadTicking) return;
    if (loadShown < loadDone)
      loadShown = Math.min(
        loadDone,
        loadShown + Math.max(0.12, (loadDone - loadShown) * 0.2)
      );
    setLoadPct((loadShown / loadTotal) * 100);
    if (document.hidden) setTimeout(loadTick, 60);
    else requestAnimationFrame(loadTick);
  }
  const loadSleep = (ms) =>
    new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
  const withTimeout = (p, ms) =>
    Promise.race([
      Promise.resolve(p).catch((e) => lib.log('load task failed: ' + e)),
      loadSleep(ms),
    ]);
  const nextFrame = () =>
    new Promise((r) => {
      let done = false;
      const go = () => {
        if (!done) {
          done = true;
          r();
        }
      };
      requestAnimationFrame(go);
      setTimeout(go, 60);
    });
  async function hideLoadScreen() {
    loadDone = loadTotal;
    await new Promise((resolve) => {
      const deadline = performance.now() + 3000;
      const poll = () => {
        if (loadShown >= loadTotal || performance.now() >= deadline) resolve();
        else setTimeout(poll, 30);
      };
      poll();
    });
    loadShown = loadTotal;
    setLoadPct(100);
    loadTicking = false;
    if (!loadScreen) return;
    loadScreen.classList.add('celebrate');
    loadScreen.style.pointerEvents = 'none';
    await loadSleep(320);
    loadScreen.classList.add('done');
    setTimeout(() => {
      if (loadScreen && loadScreen.parentNode) loadScreen.parentNode.removeChild(loadScreen);
    }, 480);
  }
  // Real task list: fonts (Latin/Devanagari/Arabic), critical art, every sound,
  // then save-load, UI build, cache warm, room bake and first frame (LOAD_LATE).
  const FONT_TASKS = [['600 20px Fredoka', 'Aa']];
  if (window.I18N.lang === 'ar') FONT_TASKS.push(['600 20px "Baloo Bhaijaan 2"', 'مرحبا']);
  if (window.I18N.lang === 'bn') FONT_TASKS.push(['600 20px "Baloo 2"', 'বাংলা']);
  if (window.I18N.lang === 'hi' || window.I18N.lang === 'vi')
    FONT_TASKS.push(['600 20px "Baloo 2"', 'नमस्ते Việt']);
  const LOAD_LATE = 5;
  loadTotal = FONT_TASKS.length + CRITICAL_IMAGE_IDS.length + LOAD_LATE;
  loadDone = 0;
  setLoadPct(0);
  loadTick();
  await Promise.all(
    FONT_TASKS.map((f) =>
      withTimeout(
        document.fonts && document.fonts.load ? document.fonts.load(f[0], f[1]) : null,
        1500
      ).then(bumpLoad)
    ).concat(CRITICAL_IMAGE_IDS.map((id) => withTimeout(loadImage(id), 8000).then(bumpLoad)))
  );
  // other scripts' glyphs warm in the background (switching language stays smooth)
  try {
    if (document.fonts && document.fonts.load) {
      document.fonts.load('600 20px "Baloo 2"', 'नमस्ते Việt বাংলা').catch(() => {});
      document.fonts.load('600 20px "Baloo Bhaijaan 2"', 'مرحبا').catch(() => {});
    }
  } catch (e) {}
  roomDirty = true;

  // ===================== TEXTURES =====================
  const TEX_S = 96;
  const WALL_TEX_H = 260;
  let floorTexCv = null,
    wallTexCv = null;
  function buildFloorTex() {
    const def = FLOORS[floorType] || FLOORS.wood;
    const img = def.asset ? imgCache[def.asset] : null;
    const size = GRID * TEX_S;
    const cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size;
    const c = cv.getContext('2d');
    if (img && img.naturalWidth) {
      const tile = TEX_S * 2;
      for (let x = 0; x < size; x += tile)
        for (let y = 0; y < size; y += tile) c.drawImage(img, x, y, tile, tile);
    } else {
      c.fillStyle = def.fallback;
      c.fillRect(0, 0, size, size);
    }
    c.strokeStyle = 'rgba(120,90,95,0.05)';
    c.lineWidth = 2;
    for (let i = 1; i < GRID; i++) {
      c.beginPath();
      c.moveTo(i * TEX_S, 0);
      c.lineTo(i * TEX_S, size);
      c.moveTo(0, i * TEX_S);
      c.lineTo(size, i * TEX_S);
      c.stroke();
    }
    floorTexCv = cv;
    roomDirty = true;
    needsDraw = true;
  }
  function buildWallTex() {
    const wp = WALLPAPERS[wallPattern] || WALLPAPERS.plain;
    const img = wp.asset ? imgCache[wp.asset] : null;
    const w = GRID * TEX_S,
      h = WALL_TEX_H;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c = cv.getContext('2d');
    c.fillStyle = '#FFFFFF';
    c.fillRect(0, 0, w, h);
    if (img && img.naturalWidth) {
      const tile = Math.round(TEX_S * 1.6);
      for (let x = 0; x < w; x += tile)
        for (let y = 0; y < h; y += tile) c.drawImage(img, x, y, tile, tile);
    } else {
      c.strokeStyle = 'rgba(0,0,0,0.035)';
      c.lineWidth = 2;
      for (let x = TEX_S / 2; x < w; x += TEX_S / 2) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, h);
        c.stroke();
      }
    }
    // tint
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = WALL_TINTS[wallColor] || WALL_TINTS.blush;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
    // crown molding + baseboard stay clean white
    const crown = Math.round(h * 0.035),
      base = Math.round(h * 0.085);
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.fillRect(0, 0, w, crown);
    c.fillStyle = 'rgba(255,255,255,0.97)';
    c.fillRect(0, h - base, w, base);
    c.fillStyle = 'rgba(160,120,135,0.10)';
    c.fillRect(0, h - base, w, 3);
    wallTexCv = cv;
    roomDirty = true;
    needsDraw = true;
  }
  function rebuildTextures() {
    buildFloorTex();
    buildWallTex();
    roomDirty = true;
    needsDraw = true;
  }
  rebuildTextures();
  texturesReady = true;

  // two pre-baked star layers cross-fade for a twinkle, instead of 70 arcs a frame
  const starCv = [null, null];
  function buildStars() {
    const h = Math.max(60, Math.round(OY - WALL_H - 20));
    for (let L = 0; L < 2; L++) {
      const cv = document.createElement('canvas');
      cv.width = 720;
      cv.height = h;
      const c = cv.getContext('2d');
      c.fillStyle = '#FFFFFF';
      for (let i = 0; i < 36; i++) {
        c.globalAlpha = 0.4 + Math.random() * 0.45;
        c.beginPath();
        c.arc(
          Math.random() * 720,
          Math.random() * h,
          0.7 + Math.random() * 1.6,
          0,
          Math.PI * 2
        );
        c.fill();
      }
      starCv[L] = cv;
    }
    needsDraw = true;
  }
  buildStars();

  // ===================== ITEM METRICS =====================
  function floorMetrics(item) {
    const def = byId(item.id),
      img = imgCache[item.id];
    const s = getEffSize(item);
    const ctr = g2s(item.gx + s.w / 2, item.gy + s.h / 2);
    const footW = ((s.w + s.h) * TW) / 2;
    const rw = footW * (def.scale || 1.12);
    const ar = img && img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1;
    const rh = rw * ar;
    const anchorY = ctr.y + ((s.w + s.h) * TH) / 4;
    const y = def.flat ? ctr.y - rh / 2 : anchorY - rh;
    return { def, img, s, ctr, rw, rh, anchorY, x: ctr.x - rw / 2, y };
  }
  function wallRowCenter(def, row) {
    if (def.row === 0 || def.id === 'string_lights') return 0.15;
    return row === 0 ? 0.34 : 0.7;
  }
  function wallMetrics(item) {
    const def = byId(item.id),
      img = imgCache[item.id];
    const n = wallSlots(def);
    const wSlots = def.gw * (def.wscale || 1.15);
    const ar = img && img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1;
    const hPx = wSlots * slotLen() * ar;
    const u0 = item.wu + (n - wSlots) / 2;
    let vTop = WALL_H * wallRowCenter(def, item.row) - hPx / 2;
    vTop = Math.max(6, Math.min(WALL_H - hPx - 8, vTop));
    return { def, img, n, wSlots, hPx, u0, vTop };
  }
  function applyWallTransform(wall) {
    const s = wall === 'left' ? -1 : 1;
    ctx.transform((s * TW) / 2, TH / 2, 0, 1, OX, OY - WALL_H);
  }
  function lightPoint(item) {
    const def = byId(item.id);
    if (!def || !def.light) return null;
    if (item.kind === 'stack') {
      const b = stackBox(item);
      if (!b) return null;
      return { x: b.cx, y: b.y + b.h * (def.lightY || 0.25), r: Math.max(60, b.w * 1.8) };
    }
    if (item.kind === 'wall') {
      const m = wallMetrics(item);
      const p = wallPoint(item.wall, m.u0 + m.wSlots / 2, m.vTop + m.hPx * 0.45);
      return { x: p.x, y: p.y, r: Math.max(70, m.wSlots * slotLen() * 1.5) };
    }
    const m = floorMetrics(item);
    return { x: m.ctr.x, y: m.y + m.rh * (def.lightY || 0.2), r: Math.max(80, m.rw * 1.25) };
  }

  // ===================== SPRITE CACHES =====================
  // recoloured variants are baked once instead of using ctx.filter every frame
  function variantSprite(id, variant) {
    const img = imgCache[id];
    if (!img || !img.naturalWidth) return null;
    const v = VARIANTS[variant || 0];
    if (!v || v.filter === 'none' || !SUPPORTS_FILTER) return img;
    const key = id + '|' + variant;
    let cv = spriteCache[key];
    if (cv) return cv;
    const w = Math.min(512, img.naturalWidth);
    const h = Math.max(1, Math.round((w * img.naturalHeight) / img.naturalWidth));
    cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c = cv.getContext('2d');
    c.filter = v.filter;
    c.drawImage(img, 0, 0, w, h);
    spriteCache[key] = cv;
    return cv;
  }
  // one soft light sprite per colour, so no gradients are built per frame
  function glowSprite(col) {
    const key = col.join(',');
    let cv = glowCache[key];
    if (cv) return cv;
    const S = 128;
    cv = document.createElement('canvas');
    cv.width = S;
    cv.height = S;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',1)');
    g.addColorStop(0.45, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0.38)');
    g.addColorStop(1, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0)');
    c.fillStyle = g;
    c.fillRect(0, 0, S, S);
    glowCache[key] = cv;
    return cv;
  }

  // ===================== DRAWING =====================
  function drawSky() {
    const t = TIMES[timeOfDay];
    let g = skyGrads[timeOfDay];
    if (!g) {
      g = mainCtx.createLinearGradient(0, 0, 0, 1280);
      g.addColorStop(0, t.sky[0]);
      g.addColorStop(0.45, t.sky[1]);
      g.addColorStop(1, t.sky[2]);
      skyGrads[timeOfDay] = g;
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 720, 1280);
    if (t.stars && starCv[0]) {
      const k = 0.5 + 0.5 * Math.sin(animTime * 1.3);
      ctx.globalAlpha = 0.45 + 0.35 * k;
      ctx.drawImage(starCv[0], 0, 0);
      ctx.globalAlpha = 0.8 - 0.35 * k;
      ctx.drawImage(starCv[1], 0, 0);
      ctx.globalAlpha = 1;
    }
  }
  function floorPath() {
    const tl = g2s(0, 0),
      tr = g2s(GRID, 0),
      br = g2s(GRID, GRID),
      bl = g2s(0, GRID);
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y);
    ctx.lineTo(tr.x, tr.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(bl.x, bl.y);
    ctx.closePath();
  }
  function drawRoom() {
    const tl = g2s(0, 0),
      tr = g2s(GRID, 0),
      br = g2s(GRID, GRID),
      bl = g2s(0, GRID);

    // drop shadow beneath the room
    ctx.save();
    ctx.fillStyle = 'rgba(170,120,140,0.10)';
    ctx.beginPath();
    ctx.moveTo(bl.x, bl.y + 14);
    ctx.lineTo(br.x, br.y + 22);
    ctx.lineTo(tr.x, tr.y + 14);
    ctx.lineTo(tl.x, tl.y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // ---- right wall ----
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y);
    ctx.lineTo(tr.x, tr.y);
    ctx.lineTo(tr.x, tr.y - WALL_H);
    ctx.lineTo(tl.x, tl.y - WALL_H);
    ctx.closePath();
    ctx.clip();
    if (wallTexCv) {
      ctx.save();
      ctx.transform(TW / 2 / TEX_S, TH / 2 / TEX_S, 0, WALL_H / WALL_TEX_H, OX, OY - WALL_H);
      ctx.drawImage(wallTexCv, 0, 0);
      ctx.restore();
    }
    ctx.restore();

    // ---- left wall (slightly shaded) ----
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y);
    ctx.lineTo(bl.x, bl.y);
    ctx.lineTo(bl.x, bl.y - WALL_H);
    ctx.lineTo(tl.x, tl.y - WALL_H);
    ctx.closePath();
    ctx.clip();
    if (wallTexCv) {
      ctx.save();
      ctx.transform(-TW / 2 / TEX_S, TH / 2 / TEX_S, 0, WALL_H / WALL_TEX_H, OX, OY - WALL_H);
      ctx.drawImage(wallTexCv, 0, 0);
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(90,50,75,0.11)';
    ctx.fillRect(0, 0, 720, 1280);
    ctx.restore();

    // ---- floor ----
    ctx.save();
    floorPath();
    ctx.clip();
    if (floorTexCv) {
      ctx.save();
      ctx.transform(TW / 2 / TEX_S, TH / 2 / TEX_S, -TW / 2 / TEX_S, TH / 2 / TEX_S, OX, OY);
      ctx.drawImage(floorTexCv, 0, 0);
      ctx.restore();
    }
    // soft ambient occlusion near the walls
    const ao = ctx.createLinearGradient(0, tl.y, 0, br.y);
    ao.addColorStop(0, 'rgba(120,80,100,0.16)');
    ao.addColorStop(0.35, 'rgba(120,80,100,0.03)');
    ao.addColorStop(1, 'rgba(255,255,255,0.05)');
    ctx.fillStyle = ao;
    ctx.fillRect(0, 0, 720, 1280);
    ctx.restore();

    // corner seam + floor edge highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y - WALL_H);
    ctx.lineTo(tl.x, tl.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bl.x, bl.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(tr.x, tr.y);
    ctx.stroke();
  }
  // The room shell (floor, walls, shadows, ambient occlusion) never changes
  // between frames, so it is painted once into an offscreen layer and reused.
  // only the rectangle the room actually occupies is baked, which keeps the
  // supersampled layer a fraction of a full-screen canvas in memory
  function roomBounds() {
    const pad = 26;
    const x0 = Math.max(0, Math.floor(OX - (GRID * TW) / 2 - pad));
    const x1 = Math.min(720, Math.ceil(OX + (GRID * TW) / 2 + pad));
    const y0 = Math.max(0, Math.floor(OY - WALL_H - pad));
    const y1 = Math.min(1280, Math.ceil(OY + GRID * TH + pad + 16));
    return { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
  }
  function bakeRoom(scale) {
    const b = roomBounds();
    const cw = Math.ceil(b.w * scale),
      ch = Math.ceil(b.h * scale);
    if (!roomCv) roomCv = document.createElement('canvas');
    if (roomCv.width !== cw || roomCv.height !== ch) {
      roomCv.width = cw;
      roomCv.height = ch;
    }
    const c = roomCv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cw, ch);
    c.setTransform(scale, 0, 0, scale, -b.x * scale, -b.y * scale);
    const prev = ctx;
    ctx = c;
    try {
      drawRoom();
    } finally {
      ctx = prev;
    }
    roomBox = b;
    roomCvScale = scale;
    roomDirty = false;
  }
  function drawRoomCached() {
    // supersample only while zoomed in (with hysteresis so pinching never thrashes)
    const want = cam.z > 1.05 || (roomCvScale === 2 && cam.z > 1.001) ? 2 : 1;
    if (!roomCv || roomDirty || roomCvScale !== want || !roomBox) bakeRoom(want);
    ctx.drawImage(roomCv, roomBox.x, roomBox.y, roomBox.w, roomBox.h);
  }
  function drawGridOverlay() {
    if (!gridVisible || photoMode) return;
    ctx.strokeStyle = 'rgba(255,105,180,0.20)';
    ctx.lineWidth = 0.9;
    for (let i = 0; i <= GRID; i++) {
      let a = g2s(i, 0),
        b = g2s(i, GRID);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      a = g2s(0, i);
      b = g2s(GRID, i);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  function drawCell(gx, gy) {
    const p = g2s(gx, gy);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + TW / 2, p.y + TH / 2);
    ctx.lineTo(p.x, p.y + TH);
    ctx.lineTo(p.x - TW / 2, p.y + TH / 2);
    ctx.closePath();
  }
  function drawHover() {
    if (!hoverTarget || !hoverDef || photoMode) return;
    const def = hoverDef;
    if (hoverTarget.kind === 'floor') {
      const gw = def.gw,
        gh = def.gh;
      const ok = canPlaceFloor(
        gw,
        gh,
        hoverTarget.gx,
        hoverTarget.gy,
        hoverTarget.excludeUid
      );
      ctx.fillStyle = ok ? 'rgba(255,105,180,0.22)' : 'rgba(255,70,70,0.22)';
      ctx.strokeStyle = ok ? 'rgba(255,105,180,0.55)' : 'rgba(255,70,70,0.5)';
      ctx.lineWidth = 2;
      for (let dx = 0; dx < gw; dx++)
        for (let dy = 0; dy < gh; dy++) {
          if (!validG(hoverTarget.gx + dx, hoverTarget.gy + dy)) continue;
          drawCell(hoverTarget.gx + dx, hoverTarget.gy + dy);
          ctx.fill();
          ctx.stroke();
        }
    } else if (hoverTarget.kind === 'stack') {
      const host = placedItems.find((i) => i.uid === hoverTarget.hostUid);
      if (!host) return;
      const a = hostAnchor(host);
      if (!a) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,105,180,0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(a.x - a.w / 2, a.y);
      ctx.lineTo(a.x + a.w / 2, a.y);
      ctx.stroke();
      ctx.restore();
    } else {
      const ok = canPlaceWall(
        def,
        hoverTarget.wall,
        hoverTarget.wu,
        hoverTarget.row,
        hoverTarget.excludeUid
      );
      const n = wallSlots(def);
      const cvis = {
        u0: hoverTarget.wu,
        v: WALL_H * (wallRowCenter(def, hoverTarget.row) - 0.16),
        h: WALL_H * 0.32,
      };
      ctx.save();
      applyWallTransform(hoverTarget.wall);
      ctx.fillStyle = ok ? 'rgba(255,105,180,0.22)' : 'rgba(255,70,70,0.22)';
      ctx.fillRect(cvis.u0, Math.max(4, cvis.v), n, cvis.h);
      ctx.restore();
    }
  }
  // selection glow is baked once per sprite (no per-frame shadowBlur)
  const selGlowCache = new WeakMap();
  const GLOW_PAD = 0.14;
  function selGlowSprite(src) {
    let g = selGlowCache.get(src);
    if (g) return g;
    const sw = src.naturalWidth || src.width,
      sh = src.naturalHeight || src.height;
    if (!sw || !sh) return null;
    const k = Math.min(1, 256 / Math.max(sw, sh));
    const w = Math.max(1, Math.round(sw * k)),
      h = Math.max(1, Math.round(sh * k));
    const px = Math.round(w * GLOW_PAD),
      py = Math.round(h * GLOW_PAD);
    const cv = document.createElement('canvas');
    cv.width = w + px * 2;
    cv.height = h + py * 2;
    const c = cv.getContext('2d');
    c.shadowColor = 'rgba(255,105,180,0.9)';
    c.shadowBlur = Math.max(8, Math.round(Math.max(w, h) * 0.06));
    c.shadowOffsetX = 10000;
    c.drawImage(src, px - 10000, py, w, h);
    c.drawImage(src, px - 10000, py, w, h);
    selGlowCache.set(src, cv);
    return cv;
  }
  function drawSelGlow(src, x, y, w, h) {
    const g = selGlowSprite(src);
    if (!g) return;
    const ex = w * GLOW_PAD,
      ey = h * GLOW_PAD;
    ctx.drawImage(g, x - ex, y - ey, w + ex * 2, h + ey * 2);
  }
  function drawWallItem(item, ghostAlpha) {
    const m = wallMetrics(item);
    if (!m.img || !m.img.naturalWidth) return;
    const def = m.def;
    ctx.save();
    if (ghostAlpha) ctx.globalAlpha = ghostAlpha;
    const selG = !photoMode && item.uid === selectedItemUid;
    const src = variantSprite(item.id, item.variant || 0) || m.img;
    applyWallTransform(item.wall);
    const pa = item.placeTime ? popAnim(Date.now() - item.placeTime, 0) : null;
    const sx = pa ? pa.sx : 1,
      sy = pa ? pa.sy : 1;
    const cu = m.u0 + m.wSlots / 2,
      cv = m.vTop + m.hPx / 2;
    ctx.translate(cu, cv);
    ctx.scale((item.flip ? -1 : 1) * sx, sy);
    ctx.translate(-cu, -cv);
    if (selG) drawSelGlow(src, m.u0, m.vTop, m.wSlots, m.hPx);
    ctx.drawImage(src, m.u0, m.vTop, m.wSlots, m.hPx);
    ctx.restore();
  }
  function drawFloorItem(item, ghostAlpha) {
    const m = floorMetrics(item);
    if (!m.img || !m.img.naturalWidth || !m.def) return;
    ctx.save();
    if (ghostAlpha) ctx.globalAlpha = ghostAlpha;
    // contact shadow
    if (!m.def.flat) {
      ctx.save();
      ctx.globalAlpha = (ghostAlpha || 1) * 0.13;
      ctx.fillStyle = '#5A3040';
      ctx.beginPath();
      ctx.ellipse(m.ctr.x, m.anchorY - TH * 0.15, m.rw * 0.33, TH * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const selG = !photoMode && item.uid === selectedItemUid;
    const src = variantSprite(item.id, item.variant || 0) || m.img;
    const pa = item.placeTime && !ghostAlpha ? popAnim(Date.now() - item.placeTime, 40) : null;
    if (item.rotation === 1 || item.rotation === 3) {
      ctx.translate(m.ctr.x, 0);
      ctx.scale(-1, 1);
      ctx.translate(-m.ctr.x, 0);
    }
    if (pa) {
      ctx.globalAlpha *= pa.a;
      ctx.translate(m.ctr.x, m.anchorY + pa.dy);
      ctx.scale(pa.sx, pa.sy);
      ctx.translate(-m.ctr.x, -m.anchorY);
    }
    if (selG) drawSelGlow(src, m.x, m.y, m.rw, m.rh);
    ctx.drawImage(src, m.x, m.y, m.rw, m.rh);
    ctx.restore();
  }
  function drawStackItem(item, ghostAlpha) {
    const b = stackBox(item);
    if (!b || !b.img || !b.img.naturalWidth) return;
    ctx.save();
    if (ghostAlpha) ctx.globalAlpha = ghostAlpha;
    // little contact shadow on the surface
    ctx.save();
    ctx.globalAlpha = (ghostAlpha || 1) * 0.16;
    ctx.fillStyle = '#5A3040';
    ctx.beginPath();
    ctx.ellipse(b.cx, b.by, b.w * 0.38, Math.max(2.5, b.w * 0.12), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const selG = !photoMode && item.uid === selectedItemUid;
    const src = variantSprite(item.id, item.variant || 0) || b.img;
    const pa = item.placeTime && !ghostAlpha ? popAnim(Date.now() - item.placeTime, 22) : null;
    if (pa) {
      ctx.globalAlpha *= pa.a;
      ctx.translate(b.cx, b.by + pa.dy);
      ctx.scale(pa.sx, pa.sy);
      ctx.translate(-b.cx, -b.by);
    }
    if (selG) drawSelGlow(src, b.x, b.y, b.w, b.h);
    ctx.drawImage(src, b.x, b.y, b.w, b.h);
    ctx.restore();
  }
  function drawStacksOf(host) {
    const kids = view().kids[host.uid];
    if (kids) kids.forEach((i) => drawStackItem(i));
  }
  // The scene is only re-sorted / re-grouped when the room actually changes,
  // instead of every single frame.
  function invalidateView() {
    viewCache = null;
    statCache = null;
  }
  // one pass over the room feeds every counter the game asks for (wishes, vibe,
  // stickers, palette scoring) instead of a dozen separate .filter() sweeps
  function stats() {
    if (statCache) return statCache;
    const s = {
      n: placedItems.length,
      wall: 0,
      stack: 0,
      light: 0,
      flat: 0,
      surfaces: 0,
      cats: {},
      styles: {},
      ids: {},
    };
    placedItems.forEach((i) => {
      s.ids[i.id] = (s.ids[i.id] || 0) + 1;
      if (i.kind === 'wall') s.wall++;
      else if (i.kind === 'stack') s.stack++;
      const d = byId(i.id);
      if (!d) return;
      s.cats[d.cat] = (s.cats[d.cat] || 0) + 1;
      s.styles[d.style] = (s.styles[d.style] || 0) + 1;
      if (d.light) s.light++;
      if (d.flat) s.flat++;
      if (d.surface) s.surfaces++;
    });
    statCache = s;
    return s;
  }
  function view() {
    if (viewCache) return viewCache;
    const floor = [],
      wallL = [],
      wallR = [],
      lights = [],
      stacks = [],
      kids = {};
    let anyNeon = false;
    placedItems.forEach((i) => {
      const d = byId(i.id);
      if (i.kind === 'wall') (i.wall === 'left' ? wallL : wallR).push(i);
      else if (i.kind === 'stack') {
        stacks.push(i);
        (kids[i.hostUid] = kids[i.hostUid] || []).push(i);
      } else floor.push(i);
      if (d && d.light) lights.push(i);
      if (d && d.neon) anyNeon = true;
    });
    floor.sort((a, b) => {
      const af = byId(a.id) && byId(a.id).flat ? 0 : 1;
      const bf = byId(b.id) && byId(b.id).flat ? 0 : 1;
      if (af !== bf) return af - bf;
      const sa = getEffSize(a),
        sb = getEffSize(b);
      return a.gx + a.gy + sa.w + sa.h - (b.gx + b.gy + sb.w + sb.h);
    });
    Object.keys(kids).forEach((k) => kids[k].sort((a, b) => a.slot - b.slot));
    viewCache = { floor, wallL, wallR, lights, stacks, kids, anyNeon };
    return viewCache;
  }
  function sortedFloorItems() {
    return view().floor;
  }
  function drawGlows() {
    const t = TIMES[timeOfDay];
    const v = view();
    if (!t.glow && !v.anyNeon) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    v.lights.forEach((item) => {
      const def = byId(item.id);
      if (!def) return;
      if (def.daylight && timeOfDay === 'night') return;
      let strength = t.glow;
      if (def.neon) strength = Math.max(strength, 0.5);
      if (strength <= 0) return;
      const p = lightPoint(item);
      if (!p) return;
      let pulse = 0.88 + 0.12 * Math.sin(animTime * 1.6 + item.uid);
      if (def.twinkle) pulse = 0.75 + 0.25 * Math.abs(Math.sin(animTime * 2.1 + item.uid));
      const r = p.r * pulse;
      ctx.globalAlpha = Math.min(1, 0.42 * strength * pulse);
      ctx.drawImage(
        glowSprite(def.lightColor || [255, 225, 180]),
        p.x - r,
        p.y - r,
        r * 2,
        r * 2
      );
    });
    ctx.restore();
  }
  function drawTimeOverlay() {
    const t = TIMES[timeOfDay];
    if (!t.overlay) return;
    ctx.save();
    ctx.fillStyle = t.overlay;
    ctx.fillRect(0, 0, 720, 1280);
    ctx.restore();
  }
  function drawPhotoFilter() {
    if (!photoMode) return;
    const f = FILTERS[photoFilter] || FILTERS[0];
    if (f.desat) {
      ctx.save();
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, 720, 1280);
      ctx.restore();
    }
    if (f.tint) {
      ctx.save();
      ctx.globalCompositeOperation = f.op || 'overlay';
      ctx.fillStyle = f.tint;
      ctx.fillRect(0, 0, 720, 1280);
      ctx.restore();
    }
    if (f.soft) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(360, 520, 60, 360, 520, 560);
      g.addColorStop(0, 'rgba(255,225,240,0.16)');
      g.addColorStop(1, 'rgba(255,225,240,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 720, 1280);
      ctx.restore();
    }
  }
  function drawPhotoStickers() {
    if (!photoMode) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    photoStickers.forEach((s) => {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.r);
      ctx.font = s.s + 'px serif';
      ctx.fillText(s.e, 0, 0);
      ctx.restore();
    });
    ctx.restore();
  }
  function drawPhotoFrame() {
    if (!photoMode) return;
    const style = FRAMES[photoFrame] || 'Hearts';
    ctx.save();
    const g = ctx.createRadialGradient(360, 560, 260, 360, 560, 720);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(120,60,90,0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 720, 1280);
    if (style === 'Hearts') {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 6;
      roundRect(26, 26, 668, 1228, 34);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,105,180,0.5)';
      ctx.lineWidth = 2;
      roundRect(40, 40, 640, 1200, 26);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,105,180,0.75)';
      [
        [60, 60],
        [660, 60],
        [60, 1220],
        [660, 1220],
      ].forEach((p) => drawHeart(p[0], p[1], 13));
    } else if (style === 'Gold') {
      const gg = ctx.createLinearGradient(0, 0, 720, 1280);
      gg.addColorStop(0, '#F6E3A9');
      gg.addColorStop(0.4, '#D4AF37');
      gg.addColorStop(0.7, '#FBEFC2');
      gg.addColorStop(1, '#C9A227');
      ctx.strokeStyle = gg;
      ctx.lineWidth = 22;
      roundRect(24, 24, 672, 1232, 30);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      roundRect(44, 44, 632, 1192, 22);
      ctx.stroke();
    } else if (style === 'Polaroid') {
      ctx.fillStyle = '#FFFDFB';
      ctx.fillRect(0, 0, 720, 34);
      ctx.fillRect(0, 0, 34, 1280);
      ctx.fillRect(686, 0, 34, 1280);
      ctx.fillRect(0, 1120, 720, 160);
      ctx.strokeStyle = 'rgba(200,170,185,0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(34, 34, 652, 1086);
    }
    if (style !== 'None') {
      // retro camera date stamp: room name + today's date
      const d = new Date();
      const stamp =
        "'" + String(d.getFullYear()).slice(2) + ' ' + (d.getMonth() + 1) + ' ' + d.getDate();
      const room = (ROOMS[currentRoom] && ROOMS[currentRoom].name) || '';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.font = "700 30px 'Courier New', monospace";
      ctx.shadowColor = 'rgba(255,120,40,0.85)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#FF9A3C';
      ctx.fillText(stamp, 650, 112);
      ctx.shadowBlur = 0;
      ctx.textAlign = 'left';
      ctx.font = "600 22px Fredoka, 'Baloo 2', sans-serif";
      ctx.fillStyle = 'rgba(214,90,150,0.9)';
      ctx.fillText('♡ ' + room, 70, 110);
    }
    ctx.restore();
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function drawHeart(cx, cy, s) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.75);
    ctx.bezierCurveTo(
      cx - s * 1.4,
      cy - s * 0.35,
      cx - s * 0.5,
      cy - s * 1.2,
      cx,
      cy - s * 0.35
    );
    ctx.bezierCurveTo(
      cx + s * 0.5,
      cy - s * 1.2,
      cx + s * 1.4,
      cy - s * 0.35,
      cx,
      cy + s * 0.75
    );
    ctx.closePath();
    ctx.fill();
  }

  // ===================== PARTICLES =====================
  let lastBurstX = 360,
    lastBurstY = 700;
  function spawnBurst(sx, sy) {
    lastBurstX = sx;
    lastBurstY = sy;
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2,
        sp = 1 + Math.random() * 2.2;
      burstParticles.push({
        x: sx,
        y: sy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1.2,
        life: 1,
        decay: 0.018 + Math.random() * 0.02,
        size: 2 + Math.random() * 3.4,
        color: ['#FFD700', '#FF69B4', '#FFB6C1', '#E6E6FA'][Math.floor(Math.random() * 4)],
      });
    }
  }
  function updateParticles(dt) {
    const f = dt * 60;
    if (allowSparkle && Math.random() < dt * 1.8) {
      sparkles.push({
        x: 90 + Math.random() * 540,
        y: OY - WALL_H + Math.random() * (WALL_H + GRID * TH),
        phase: 0,
        speed: 0.03 + Math.random() * 0.02,
        size: 1.5 + Math.random() * 2.6,
      });
    }
    // ambient life: fireflies drift around at night, tiny petals float down by day
    if (allowSparkle && !photoMode && sparkles.length < 40 && Math.random() < dt * 0.9) {
      const night = timeOfDay === 'night';
      sparkles.push({
        kind: night ? 'fly' : 'petal',
        x: 80 + Math.random() * 560,
        y: night
          ? OY - WALL_H * 0.4 + Math.random() * (WALL_H * 0.4 + GRID * TH)
          : OY - WALL_H - 20,
        phase: 0,
        speed: night ? 0.012 + Math.random() * 0.01 : 0.008 + Math.random() * 0.006,
        size: night ? 2.2 + Math.random() * 1.8 : 4 + Math.random() * 3,
        rot: Math.random() * 6.28,
        seed: Math.random() * 100,
      });
    }
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.phase += s.speed * f;
      if (s.kind === 'petal') {
        s.y += 0.55 * f;
        s.x += Math.sin(s.phase * 3 + s.seed) * 0.5 * f;
        s.rot += 0.03 * f;
      } else if (s.kind === 'fly') {
        s.x += Math.cos(s.phase * 2.3 + s.seed) * 0.35 * f;
        s.y += Math.sin(s.phase * 1.7 + s.seed) * 0.25 * f - 0.05 * f;
      } else {
        s.y -= 0.15 * f;
      }
      if (s.phase > Math.PI * 2.5) sparkles.splice(i, 1);
    }
    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const p = burstParticles[i];
      p.x += p.vx * f;
      p.y += p.vy * f;
      p.vy += 0.05 * f;
      p.life -= p.decay * f;
      if (p.life <= 0) burstParticles.splice(i, 1);
    }
  }
  function drawParticles() {
    sparkles.forEach((s) => {
      if (s.kind === 'fly') {
        const a = Math.max(0, Math.sin(s.phase)) * (0.55 + 0.45 * Math.sin(s.phase * 9 + s.seed));
        if (a <= 0.02) return;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(255,240,150,0.25)';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF6B8';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }
      if (s.kind === 'petal') {
        const a = Math.min(1, Math.sin(s.phase) * 1.6) * 0.75;
        if (a <= 0) return;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.scale(1, 0.55 + 0.45 * Math.cos(s.rot * 1.7));
        ctx.fillStyle = '#FFB7D0';
        ctx.beginPath();
        ctx.ellipse(0, 0, s.size, s.size * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }
      const a = Math.sin(s.phase) * 0.45;
      if (a <= 0) return;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = timeOfDay === 'night' ? '#FFF3B0' : '#FFD700';
      drawStar(s.x, s.y, s.size, 4);
      ctx.restore();
    });
    burstParticles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }
  function drawStar(cx, cy, r, pts) {
    ctx.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const a = (i / (pts * 2)) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.35;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      else ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
  }

  // ===================== VISITOR DRAW =====================
  function visitorAnchor() {
    return g2s(GRID * 0.62, GRID * 0.98);
  }
  function drawVisitor() {
    if (!visitor || photoMode) return;
    const img = imgCache[visitor.def.id];
    const a = visitorAnchor();
    const h = TH * 5.6;
    const ar = img && img.naturalWidth ? img.naturalWidth / img.naturalHeight : 0.62;
    const w = h * ar;
    let alpha = 1,
      dx = 0;
    const bob = Math.sin(animTime * 2.1) * 3;
    if (visitor.stage === 'arriving') {
      const t = Math.min(1, visitor.t / 0.55);
      alpha = t;
      dx = (1 - t) * 90;
    }
    if (visitor.stage === 'leaving') {
      const t = Math.min(1, visitor.t / 0.55);
      alpha = 1 - t;
      dx = t * 90;
    }
    ctx.save();
    ctx.globalAlpha = alpha * 0.16;
    ctx.fillStyle = '#5A3040';
    ctx.beginPath();
    ctx.ellipse(a.x + dx, a.y, w * 0.3, TH * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    if (img && img.naturalWidth) ctx.drawImage(img, a.x + dx - w / 2, a.y - h + bob, w, h);
    else {
      ctx.fillStyle = 'rgba(255,182,193,0.9)';
      roundRect(a.x + dx - w / 2, a.y - h, w, h, 20);
      ctx.fill();
    }
    // little bubble when the request card is tucked away
    if (!visitorCardOpen && (visitor.stage === 'waiting' || visitor.stage === 'happy')) {
      const bx = a.x + dx + w * 0.42,
        by = a.y - h + bob - 6;
      ctx.globalAlpha = alpha * (0.82 + 0.18 * Math.sin(animTime * 3));
      ctx.fillStyle = '#FFFFFF';
      roundRect(bx - 26, by - 26, 52, 46, 16);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx - 8, by + 18);
      ctx.lineTo(bx - 20, by + 32);
      ctx.lineTo(bx + 2, by + 19);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = alpha;
      ctx.font = '24px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(visitor.stage === 'happy' ? '💖' : '💭', bx, by - 2);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }
    ctx.restore();
  }
  function spawnHearts(x, y, n) {
    for (let i = 0; i < (n || 8); i++) {
      hearts_fx.push({
        x: x + (Math.random() - 0.5) * 60,
        y: y + (Math.random() - 0.5) * 30,
        vy: -0.7 - Math.random() * 0.8,
        life: 1,
        s: 9 + Math.random() * 8,
      });
    }
  }
  function drawHeartsFx(dt) {
    const f = dt * 60;
    for (let i = hearts_fx.length - 1; i >= 0; i--) {
      const p = hearts_fx[i];
      p.y += p.vy * f;
      p.x += Math.sin(p.y * 0.05) * 0.5 * f;
      p.life -= 0.012 * f;
      if (p.life <= 0) {
        hearts_fx.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life);
      ctx.fillStyle = '#FF6FA8';
      drawHeart(p.x, p.y, p.s * (0.6 + 0.4 * p.life));
      ctx.restore();
    }
  }

  // ===================== RENDER =====================
  function render(dt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 720, 1280);
    drawSky();
    ctx.save();
    camApply();
    drawRoomCached();
    drawGridOverlay();
    const vw = view();
    vw.wallR.forEach((i) => {
      drawWallItem(i);
      drawStacksOf(i);
    });
    vw.wallL.forEach((i) => {
      drawWallItem(i);
      drawStacksOf(i);
    });
    drawHover();
    if (
      hoverTarget &&
      hoverDef &&
      hoverTarget.kind === 'wall' &&
      canPlaceWall(
        hoverDef,
        hoverTarget.wall,
        hoverTarget.wu,
        hoverTarget.row,
        hoverTarget.excludeUid
      )
    ) {
      drawWallItem(
        {
          kind: 'wall',
          id: hoverDef.id,
          wall: hoverTarget.wall,
          wu: hoverTarget.wu,
          row: hoverTarget.row,
          variant: 0,
          uid: -1,
        },
        0.5
      );
    }
    sortedFloorItems().forEach((i) => {
      drawFloorItem(i);
      drawStacksOf(i);
    });
    if (
      hoverTarget &&
      hoverDef &&
      hoverTarget.kind === 'floor' &&
      canPlaceFloor(
        hoverDef.gw,
        hoverDef.gh,
        hoverTarget.gx,
        hoverTarget.gy,
        hoverTarget.excludeUid
      )
    ) {
      drawFloorItem(
        {
          kind: 'floor',
          id: hoverDef.id,
          gx: hoverTarget.gx,
          gy: hoverTarget.gy,
          rotation: 0,
          variant: 0,
          uid: -1,
        },
        0.45
      );
    }
    if (hoverTarget && hoverDef && hoverTarget.kind === 'stack') {
      drawStackItem(
        {
          kind: 'stack',
          id: hoverDef.id,
          hostUid: hoverTarget.hostUid,
          slot: hoverTarget.slot,
          variant: 0,
          uid: -1,
        },
        0.5
      );
    }
    drawVisitor();
    ctx.restore();
    drawTimeOverlay();
    ctx.save();
    camApply();
    drawGlows();
    updateParticles(dt);
    drawParticles();
    drawHeartsFx(dt);
    ctx.restore();
    drawPhotoFilter();
    drawPhotoFrame();
    drawPhotoStickers();
  }

  // ===================== HISTORY =====================
  function serItem(i) {
    if (i.kind === 'wall')
      return {
        kind: 'wall',
        id: i.id,
        wall: i.wall,
        wu: i.wu,
        row: i.row,
        flip: !!i.flip,
        variant: i.variant || 0,
      };
    if (i.kind === 'stack')
      return { kind: 'stack', id: i.id, slot: i.slot || 0, variant: i.variant || 0 };
    return {
      kind: 'floor',
      id: i.id,
      gx: i.gx,
      gy: i.gy,
      rotation: i.rotation || 0,
      variant: i.variant || 0,
    };
  }
  // stacked pieces reference their host by index in the serialised array
  function serItems() {
    const idx = new Map();
    placedItems.forEach((it, i) => idx.set(it.uid, i));
    return placedItems.map((it) => {
      const o = serItem(it);
      if (it.kind === 'stack') o.hostIdx = idx.has(it.hostUid) ? idx.get(it.hostUid) : -1;
      return o;
    });
  }
  function loadItems(arr, animate) {
    if (!Array.isArray(arr)) return;
    const uids = [];
    arr.forEach((d, i) => {
      let hostUid = null;
      if (d && d.kind === 'stack') {
        const hi = d.hostIdx === undefined ? -1 : d.hostIdx;
        hostUid = hi >= 0 && hi < uids.length ? uids[hi] : null;
      }
      const it = addItemData(d, animate, hostUid);
      uids[i] = it ? it.uid : null;
    });
  }
  function serializeDesign() {
    return {
      items: serItems(),
      room: { floorType, wallPattern, wallColor, timeOfDay, roomSize: GRID },
    };
  }
  function snapshot() {
    return JSON.stringify(serItems());
  }
  let pendingSnap = null;
  function beginChange() {
    pendingSnap = snapshot();
  }
  function commitChange() {
    if (pendingSnap === null) return;
    if (pendingSnap !== snapshot()) {
      undoStack.push(pendingSnap);
      if (undoStack.length > 80) undoStack.shift();
      redoStack.length = 0;
    }
    pendingSnap = null;
    updateHistoryButtons();
  }
  function restoreSnapshot(json) {
    const arr = JSON.parse(json);
    placedItems = [];
    clearOcc();
    loadItems(arr, false);
    selectedItemUid = null;
    hidePopup();
    refreshPalette();
    onDesignChanged();
  }
  function doUndo() {
    if (!undoStack.length) return;
    redoStack.push(snapshot());
    restoreSnapshot(undoStack.pop());
    playSound('rotate_item_sfx', 0.3);
    updateHistoryButtons();
  }
  function doRedo() {
    if (!redoStack.length) return;
    undoStack.push(snapshot());
    restoreSnapshot(redoStack.pop());
    playSound('rotate_item_sfx', 0.3);
    updateHistoryButtons();
  }
  function updateHistoryButtons() {
    document.getElementById('btn-undo').classList.toggle('disabled', undoStack.length === 0);
    document.getElementById('btn-redo').classList.toggle('disabled', redoStack.length === 0);
  }

  // ===================== ITEM CREATION =====================
  function addItemData(d, animate, hostUid) {
    invalidateView();
    if (!d) return null;
    const def = byId(d.id);
    if (!def) return null;
    if (d.kind === 'stack') {
      const host = hostUid ? placedItems.find((i) => i.uid === hostUid) : null;
      if (host && def.small && hostSlots(host)) {
        let slot = Math.max(0, Math.min(hostSlots(host) - 1, d.slot | 0));
        if (!stackFree(host.uid, slot)) {
          slot = -1;
          for (let s = 0; s < hostSlots(host); s++)
            if (stackFree(host.uid, s)) {
              slot = s;
              break;
            }
        }
        if (slot >= 0) {
          const it = {
            kind: 'stack',
            id: d.id,
            hostUid: host.uid,
            slot,
            rotation: 0,
            variant: d.variant || 0,
            uid: ++uidCounter,
            placeTime: animate ? Date.now() : 0,
          };
          placedItems.push(it);
          return it;
        }
      }
      // host is gone: fall back to a free floor cell
      d = { kind: 'floor', id: d.id, gx: 0, gy: 0, rotation: 0, variant: d.variant || 0 };
    }
    if (def.mount === 'wall') {
      const wall = d.wall === 'left' ? 'left' : 'right';
      let row = def.row === 0 ? 0 : d.row ? 1 : 0;
      let wu = Math.max(0, Math.min(GRID - wallSlots(def), d.wu | 0));
      if (!canPlaceWall(def, wall, wu, row)) {
        let found = false;
        for (let r = 0; r < 2 && !found; r++) {
          for (let u = 0; u <= GRID - wallSlots(def); u++) {
            if (canPlaceWall(def, wall, u, r)) {
              wu = u;
              row = r;
              found = true;
              break;
            }
          }
        }
        if (!found) return null;
      }
      const it = {
        kind: 'wall',
        id: d.id,
        wall,
        wu,
        row,
        flip: !!d.flip,
        variant: d.variant || 0,
        uid: ++uidCounter,
        placeTime: animate ? Date.now() : 0,
      };
      placedItems.push(it);
      setWallOcc(it, it.uid);
      return it;
    }
    const rot = (d.rotation | 0) % 4;
    const probe = { id: d.id, rotation: rot };
    const s = getEffSize(probe);
    let gx = Math.max(0, Math.min(GRID - s.w, d.gx | 0));
    let gy = Math.max(0, Math.min(GRID - s.h, d.gy | 0));
    if (!canPlaceFloor(s.w, s.h, gx, gy)) {
      const spot = findFreeSpot(s.w, s.h, gx, gy);
      if (!spot) return null;
      gx = spot.gx;
      gy = spot.gy;
    }
    const it = {
      kind: 'floor',
      id: d.id,
      gx,
      gy,
      rotation: rot,
      variant: d.variant || 0,
      uid: ++uidCounter,
      placeTime: animate ? Date.now() : 0,
    };
    placedItems.push(it);
    setFloorOcc(it, it.uid);
    return it;
  }
  function findFreeSpot(w, h, nearX, nearY) {
    let best = null,
      bestD = 1e9;
    for (let x = 0; x <= GRID - w; x++)
      for (let y = 0; y <= GRID - h; y++) {
        if (!canPlaceFloor(w, h, x, y)) continue;
        const d = Math.abs(x - nearX) + Math.abs(y - nearY);
        if (d < bestD) {
          bestD = d;
          best = { gx: x, gy: y };
        }
      }
    return best;
  }

  // ===================== ACTIONS =====================
  function onDesignChanged() {
    // Every design mutation must invalidate the render loop as well as gameplay/UI state.
    invalidateView();
    wake();
    checkVisitorWish();
    checkStickers();
    updateVibeUI();
    updateHint();
    scheduleSave();
  }
  // ---- gentle vibe meter (no pressure, just a nudge) ----
  function vibeInfo() {
    const S = stats();
    const cats = S.cats,
      styles = S.styles;
    const wall = S.wall,
      stack = S.stack,
      light = S.light,
      flat = S.flat;
    const n = S.n;
    let s =
      Math.min(30, n * 4) +
      Math.min(20, Object.keys(cats).length * 5) +
      Math.min(14, wall * 5) +
      Math.min(10, stack * 5) +
      (light ? 10 : 0) +
      (flat ? 8 : 0);
    const top = Object.keys(styles).sort((a, b) => styles[b] - styles[a])[0];
    if (top && n >= 4 && styles[top] / n >= 0.4) s += 8;
    s = Math.max(0, Math.min(100, Math.round(s)));
    let tip = 'Gorgeous. Try a photo 📷';
    if (n === 0) tip = 'Drag anything in to begin ✨';
    else if (!wall) tip = 'Hang something on a wall 🖼️';
    else if (!light) tip = 'A lamp or fairy lights would glow 💡';
    else if (!flat) tip = 'A rug or cushions would warm it up 🧸';
    else if (!stack) tip = 'Pop a little thing on a table ☕';
    else if (Object.keys(cats).length < 4) tip = 'Mix in another kind of piece 🎀';
    const label =
      s < 15 ? 'Empty' : s < 35 ? 'Sweet' : s < 55 ? 'Cosy' : s < 75 ? 'Dreamy' : 'Iconic';
    return { score: s, label, tip };
  }
  function updateVibeUI() {
    const el = document.getElementById('vibe-label');
    if (!el) return;
    const v = vibeInfo();
    el.textContent = v.label + ' ' + v.score;
  }
  function moveItemTo(item, t) {
    const def = byId(item.id);
    if (!def || !t) return false;
    invalidateView();
    if (def.mount === 'wall') {
      if (item.kind !== 'wall') return false;
      if (t.kind !== 'wall') return false;
      if (!canPlaceWall(def, t.wall, t.wu, t.row, item.uid)) return false;
      setWallOcc(item, null);
      item.wall = t.wall;
      item.wu = t.wu;
      item.row = t.row;
      setWallOcc(item, item.uid);
      return true;
    }
    if (t.kind === 'stack') {
      if (!def.small || t.hostUid === item.uid) return false;
      if (!stackFree(t.hostUid, t.slot, item.uid)) return false;
      if (item.kind === 'floor') setFloorOcc(item, null);
      item.kind = 'stack';
      item.hostUid = t.hostUid;
      item.slot = t.slot;
      return true;
    }
    if (t.kind === 'floor') {
      if (item.kind === 'stack') {
        // Trinkets can leave one surface and land on the floor. Find the
        // destination while the item is temporarily treated as floor-only;
        // it has no occupancy while stacked.
        const oldHostUid = item.hostUid;
        item.kind = 'floor';
        item.hostUid = null;
        const s = getEffSize(item);
        const gx = Math.max(0, Math.min(GRID - s.w, t.gx));
        const gy = Math.max(0, Math.min(GRID - s.h, t.gy));
        if (!canPlaceFloor(s.w, s.h, gx, gy, item.uid)) {
          item.kind = 'stack';
          item.hostUid = oldHostUid;
          return false;
        }
        item.gx = gx;
        item.gy = gy;
        setFloorOcc(item, item.uid);
        return true;
      }
      const s = getEffSize(item);
      const gx = Math.max(0, Math.min(GRID - s.w, t.gx));
      const gy = Math.max(0, Math.min(GRID - s.h, t.gy));
      // Check before clearing the old cell. A blocked drag must be a
      // no-op, not a fake successful move that corrupts history.
      if (!canPlaceFloor(s.w, s.h, gx, gy, item.uid)) return false;
      if (item.kind === 'floor') setFloorOcc(item, null);
      item.kind = 'floor';
      item.hostUid = null;
      item.gx = gx;
      item.gy = gy;
      item.rotation = item.rotation || 0;
      setFloorOcc(item, item.uid);
      return true;
    }
    return false;
  }
  function doPlace(defIdx, target) {
    const def = CATALOG[defIdx];
    if (!def || !target) return false;
    if (!isUnlocked(def)) {
      tryBuy(def);
      return false;
    }
    if (def.mount === 'wall') {
      if (target.kind !== 'wall') {
        toast('Hang this on a wall 🖼️'); buzz('invalid');
        return false;
      }
      const row = def.row === 0 ? 0 : target.row;
      if (!canPlaceWall(def, target.wall, target.wu, row)) {
        toast('No space there'); buzz('invalid');
        return false;
      }
      beginChange();
      const it = addItemData(
        { kind: 'wall', id: def.id, wall: target.wall, wu: target.wu, row: row },
        true
      );
      if (!it) {
        pendingSnap = null;
        return false;
      }
      commitChange();
      const m = wallMetrics(it);
      const p = wallPoint(it.wall, m.u0 + m.wSlots / 2, m.vTop + m.hPx / 2);
      spawnBurst(p.x, p.y);
    } else if (target.kind === 'stack') {
      if (!def.small) {
        toast('This one goes on the floor 🏠'); buzz('invalid');
        return false;
      }
      if (!stackFree(target.hostUid, target.slot)) {
        toast('That spot is taken'); buzz('invalid');
        return false;
      }
      beginChange();
      const it = addItemData(
        { kind: 'stack', id: def.id, slot: target.slot },
        true,
        target.hostUid
      );
      if (!it) {
        pendingSnap = null;
        return false;
      }
      commitChange();
      const b = stackBox(it);
      if (b) spawnBurst(b.cx, b.y + b.h / 2);
    } else {
      if (target.kind !== 'floor') {
        toast('Place this on the floor 🏠'); buzz('invalid');
        return false;
      }
      if (!canPlaceFloor(def.gw, def.gh, target.gx, target.gy)) {
        toast('Something is already there'); buzz('invalid');
        return false;
      }
      beginChange();
      const it = addItemData(
        { kind: 'floor', id: def.id, gx: target.gx, gy: target.gy, rotation: 0 },
        true
      );
      if (!it) {
        pendingSnap = null;
        return false;
      }
      commitChange();
      const c = g2s(it.gx + def.gw / 2, it.gy + def.gh / 2);
      spawnBurst(c.x, c.y);
    }
    playSound('place_item_sfx');
    prog.placedEver = (prog.placedEver || 0) + 1;
    if (ftueWaiting) {
      ftueWaiting = false;
      visitorTimer = 2.2;
      document.getElementById('bottom-panel').classList.remove('ftue');
    }
    JX.onPlace(lastBurstX, lastBurstY, def);
    const rk = recentIds.indexOf(def.id);
    if (rk !== -1) recentIds.splice(rk, 1);
    recentIds.unshift(def.id);
    if (recentIds.length > 12) recentIds.pop();
    refreshPalette();
    onDesignChanged();
    return true;
  }
  function doRemove(uid) {
    const idx = placedItems.findIndex((i) => i.uid === uid);
    if (idx === -1) return;
    beginChange();
    const kids = childrenOf(uid);
    invalidateView();
    setOcc(placedItems[idx], null);
    placedItems.splice(idx, 1);
    kids.forEach((k) => {
      const j = placedItems.findIndex((i) => i.uid === k.uid);
      if (j !== -1) placedItems.splice(j, 1);
    });
    commitChange();
    playSound('delete_item_sfx');
    buzz('delete');
    JX.onDelete();
    selectedItemUid = null;
    hidePopup();
    refreshPalette();
    onDesignChanged();
  }
  function doRotate(uid) {
    const item = placedItems.find((i) => i.uid === uid);
    if (!item) return;
    buzz('rotate');
    invalidateView();
    beginChange();
    if (item.kind === 'wall') {
      item.flip = !item.flip;
    } else if (item.kind === 'stack') {
      const host = placedItems.find((i) => i.uid === item.hostUid);
      const n = host ? hostSlots(host) : 0;
      let moved = false;
      for (let k = 1; k < n; k++) {
        const s = (item.slot + k) % n;
        if (stackFree(item.hostUid, s, item.uid)) {
          item.slot = s;
          moved = true;
          break;
        }
      }
      if (!moved) {
        pendingSnap = null;
        toast('Nowhere to shuffle it');
        return;
      }
    } else {
      const old = item.rotation;
      setFloorOcc(item, null);
      item.rotation = (item.rotation + 1) % 4;
      const s = getEffSize(item);
      if (!canPlaceFloor(s.w, s.h, item.gx, item.gy, uid)) {
        item.rotation = old;
        setFloorOcc(item, uid);
        pendingSnap = null;
        toast('Not enough room to turn');
        return;
      }
      setFloorOcc(item, uid);
    }
    commitChange();
    playSound('rotate_item_sfx');
    showPopup(item);
    onDesignChanged();
  }
  function doVariant(uid) {
    const item = placedItems.find((i) => i.uid === uid);
    if (!item) return;
    if (!SUPPORTS_FILTER) {
      toast('Recolour not supported here');
      return;
    }
    beginChange();
    item.variant = ((item.variant || 0) + 1) % VARIANTS.length;
    buzz('variant');
    commitChange();
    prog.recolours = (prog.recolours || 0) + 1;
    playSound('rotate_item_sfx', 0.35);
    toast(VARIANTS[item.variant].name + ' ✨');
    showPopup(item);
    onDesignChanged();
  }
  function doDuplicate(uid) {
    const item = placedItems.find((i) => i.uid === uid);
    if (!item) return;
    const def = byId(item.id);
    beginChange();
    let copy = null;
    if (item.kind === 'wall') {
      for (let r = 0; r < 2 && !copy; r++) {
        for (let u = 0; u <= GRID - wallSlots(def); u++) {
          if (canPlaceWall(def, item.wall, u, r)) {
            copy = addItemData(
              {
                kind: 'wall',
                id: item.id,
                wall: item.wall,
                wu: u,
                row: r,
                flip: item.flip,
                variant: item.variant,
              },
              true
            );
            break;
          }
        }
      }
    } else if (item.kind === 'stack') {
      const host = placedItems.find((i) => i.uid === item.hostUid);
      const n = host ? hostSlots(host) : 0;
      for (let s = 0; s < n && !copy; s++) {
        if (stackFree(host.uid, s))
          copy = addItemData(
            { kind: 'stack', id: item.id, slot: s, variant: item.variant },
            true,
            host.uid
          );
      }
      if (!copy) {
        const spot = findFreeSpot(1, 1, 0, 0);
        if (spot)
          copy = addItemData(
            {
              kind: 'floor',
              id: item.id,
              gx: spot.gx,
              gy: spot.gy,
              rotation: 0,
              variant: item.variant,
            },
            true
          );
      }
    } else {
      const s = getEffSize(item);
      const spot = findFreeSpot(s.w, s.h, item.gx + 1, item.gy);
      if (spot)
        copy = addItemData(
          {
            kind: 'floor',
            id: item.id,
            gx: spot.gx,
            gy: spot.gy,
            rotation: item.rotation,
            variant: item.variant,
          },
          true
        );
    }
    if (!copy) {
      pendingSnap = null;
      toast('No space for a copy');
      return;
    }
    commitChange();
    playSound('place_item_sfx');
    selectedItemUid = copy.uid;
    showPopup(copy);
    refreshPalette();
    onDesignChanged();
  }
  function doClear() {
    if (!placedItems.length) return;
    buzz('clear');
    beginChange();
    placedItems.forEach((i) => setOcc(i, null));
    placedItems = [];
    invalidateView();
    commitChange();
    selectedItemUid = null;
    hidePopup();
    playSound('clear_room_sfx');
    refreshPalette();
    onDesignChanged();
  }
  // lays the whole room out neatly - shared by Tidy Up and the one-tap builder
  function arrangeItems() {
    invalidateView();
    const floor = placedItems.filter((i) => i.kind === 'floor');
    floor.forEach((i) => setFloorOcc(i, null));
    const flats = floor.filter((i) => (byId(i.id) || {}).flat);
    const solids = floor.filter((i) => !(byId(i.id) || {}).flat);
    solids.sort((a, b) => {
      const sa = getEffSize(a),
        sb = getEffSize(b);
      return sb.w * sb.h - sa.w * sa.h;
    });
    // rugs & cushions gather in the middle
    flats.forEach((it) => {
      const s = getEffSize(it);
      const cx = Math.max(0, Math.min(GRID - s.w, Math.round((GRID - s.w) / 2)));
      const cy = Math.max(0, Math.min(GRID - s.h, Math.round((GRID - s.h) / 2) + 1));
      if (canPlaceFloor(s.w, s.h, cx, cy, it.uid)) {
        it.gx = cx;
        it.gy = cy;
      } else {
        const sp = findFreeSpot(s.w, s.h, cx, cy);
        if (sp) {
          it.gx = sp.gx;
          it.gy = sp.gy;
        }
      }
      setFloorOcc(it, it.uid);
    });
    // everything else lines up neatly along the walls, ring by ring
    const order = [];
    for (let ring = 0; ring < Math.ceil(GRID / 2); ring++) {
      for (let x = ring; x < GRID - ring; x++) order.push({ gx: x, gy: ring });
      for (let y = ring + 1; y < GRID - ring; y++) order.push({ gx: GRID - 1 - ring, gy: y });
    }
    solids.forEach((it) => {
      const s = getEffSize(it);
      let done = false;
      for (const p of order) {
        if (p.gx + s.w > GRID || p.gy + s.h > GRID) continue;
        if (canPlaceFloor(s.w, s.h, p.gx, p.gy, it.uid)) {
          it.gx = p.gx;
          it.gy = p.gy;
          done = true;
          break;
        }
      }
      if (!done) {
        const sp = findFreeSpot(s.w, s.h, 0, 0);
        if (sp) {
          it.gx = sp.gx;
          it.gy = sp.gy;
        }
      }
      setFloorOcc(it, it.uid);
    });
    // wall pieces get even spacing
    ['left', 'right'].forEach((w) => {
      [0, 1].forEach((r) => {
        const list = placedItems
          .filter((i) => i.kind === 'wall' && i.wall === w && i.row === r)
          .sort((a, b) => a.wu - b.wu);
        if (!list.length) return;
        list.forEach((i) => setWallOcc(i, null));
        const used = list.reduce((s, i) => s + wallSlots(byId(i.id)), 0);
        const gap = Math.max(0, Math.floor((GRID - used) / (list.length + 1)));
        let cur = gap;
        list.forEach((i) => {
          const n = wallSlots(byId(i.id));
          i.wu = Math.max(0, Math.min(GRID - n, cur));
          setWallOcc(i, i.uid);
          cur = i.wu + n + gap;
        });
      });
    });
  }
  function tidyUp() {
    if (!placedItems.length) {
      toast('Nothing to tidy yet 💕');
      return;
    }
    beginChange();
    arrangeItems();
    commitChange();
    selectedItemUid = null;
    hidePopup();
    playSound('clear_room_sfx', 0.45);
    toast('Tidied up ✨');
    onDesignChanged();
  }
  // ---- one-tap room builder: drops a look's pieces in, then arranges them ----
  function firstFreeSlot(host) {
    const n = hostSlots(host);
    for (let s = 0; s < n; s++) if (stackFree(host.uid, s)) return s;
    return -1;
  }
  function autoDecorate(look, quiet) {
    const ids = look && Array.isArray(look.picks) ? look.picks : [];
    const usable = ids.filter((id) => {
      const d = byId(id);
      return d && isUnlocked(d);
    });
    if (!usable.length) {
      toast('Nothing to build with yet 💕');
      return 0;
    }
    beginChange();
    let n = 0,
      flip = 0;
    usable.forEach((id) => {
      const d = byId(id);
      let it = null;
      if (d.mount === 'wall') {
        const w = flip++ % 2 ? 'left' : 'right';
        it =
          addItemData({ kind: 'wall', id: id, wall: w, wu: 0, row: 0 }, true) ||
          addItemData(
            { kind: 'wall', id: id, wall: w === 'left' ? 'right' : 'left', wu: 0, row: 0 },
            true
          );
      } else if (d.small) {
        const host = placedItems.find((h) => hostSlots(h) && firstFreeSlot(h) >= 0);
        if (host)
          it = addItemData(
            { kind: 'stack', id: id, slot: firstFreeSlot(host) },
            true,
            host.uid
          );
        if (!it) it = addItemData({ kind: 'floor', id: id, gx: 0, gy: 0, rotation: 0 }, true);
      } else {
        it = addItemData({ kind: 'floor', id: id, gx: 0, gy: 0, rotation: 0 }, true);
      }
      if (it) n++;
    });
    if (!n) {
      pendingSnap = null;
      toast('No space left in here 💕');
      return 0;
    }
    arrangeItems();
    commitChange();
    selectedItemUid = null;
    hidePopup();
    prog.placedEver = (prog.placedEver || 0) + n;
    playSound('place_item_sfx', 0.55);
    const c = g2s(GRID / 2, GRID / 2);
    spawnBurst(c.x, c.y);
    if (!quiet) toast('Room built for you ✨');
    refreshPalette();
    onDesignChanged();
    return n;
  }
  // the ✨ button on an empty room: a whole styled room in one tap
  function surpriseMe() {
    const look =
      INSPO.length && Math.random() < 0.4
        ? INSPO[Math.floor(Math.random() * INSPO.length)]
        : makeInspo();
    inspoActive = look;
    suggestedIds = Array.isArray(look.picks) ? look.picks.slice() : [];
    applyLook(look, false);
    const n = autoDecorate(look, true);
    if (n) toast('✨ ' + (look.title || 'A little something') + ' — built for you');
  }

  // ===================== ROOM LOOK =====================
  function noteLook() {
    prog.floors = prog.floors || {};
    prog.floors[floorType] = 1;
    if (timeOfDay === 'night') prog.nightSeen = 1;
    updateAmbience();
  }
  function applyLook(look, announce) {
    if (!look) return;
    if (look.floor && FLOORS[look.floor]) floorType = look.floor;
    if (look.pattern && WALLPAPERS[look.pattern] && wallpaperOpen(look.pattern))
      wallPattern = look.pattern;
    if (look.wall && WALL_TINTS[look.wall]) wallColor = look.wall;
    if (look.time && TIMES[look.time]) timeOfDay = look.time;
    rebuildTextures();
    updateTimeButton();
    noteLook();
    if (mode === 'edit' && config.room) {
      config.room.floorType = floorType;
      config.room.wallPattern = wallPattern;
      config.room.wallColor = wallColor;
      config.room.timeOfDay = timeOfDay;
    }
    if (announce) {
      prog.looks = (prog.looks || 0) + 1;
      toast('Look applied ✨');
      onDesignChanged();
    }
  }
  function setFloor(k) {
    if (!FLOORS[k] || floorType === k) return;
    floorType = k;
    buildFloorTex();
    noteLook();
    if (mode === 'edit' && config.room) config.room.floorType = k;
    playSound('rotate_item_sfx', 0.28);
    toast(FLOORS[k].label + ' floor 🧱');
    if (activeTab === 'look') buildPaletteUI();
    onDesignChanged();
  }
  function setWallpaper(k) {
    if (!WALLPAPERS[k]) return;
    if (!wallpaperOpen(k)) {
      const st = STICKERS.find((s) => s.id === WALLPAPERS[k].sticker);
      toast('Locked — earn the ' + (st ? st.name : '') + ' sticker 🔒');
      return;
    }
    if (wallPattern === k) return;
    wallPattern = k;
    buildWallTex();
    if (mode === 'edit' && config.room) config.room.wallPattern = k;
    playSound('rotate_item_sfx', 0.28);
    toast(WALLPAPERS[k].label + ' wallpaper 💗');
    if (activeTab === 'look') buildPaletteUI();
    onDesignChanged();
  }
  function setTint(k) {
    if (!WALL_TINTS[k] || wallColor === k) return;
    wallColor = k;
    buildWallTex();
    if (mode === 'edit' && config.room) config.room.wallColor = k;
    playSound('rotate_item_sfx', 0.28);
    if (activeTab === 'look') buildPaletteUI();
    onDesignChanged();
  }
  function cycleTime() {
    const i = TIME_ORDER.indexOf(timeOfDay);
    timeOfDay = TIME_ORDER[(i + 1) % TIME_ORDER.length];
    if (mode === 'edit' && config.room) config.room.timeOfDay = timeOfDay;
    updateTimeButton();
    noteLook();
    playSound('rotate_item_sfx', 0.3);
    toast(TIMES[timeOfDay].icon + ' ' + TIMES[timeOfDay].label);
    onDesignChanged();
  }
  function updateTimeButton() {
    document.getElementById('time-icon').textContent = TIMES[timeOfDay].icon;
    document.getElementById('time-label').textContent = TIMES[timeOfDay].label;
  }
  function resizeRoom(n) {
    n = Math.max(6, Math.min(10, Math.round(n)));
    if (n === GRID) return;
    const design = serItems();
    GRID = n;
    computeLayout();
    clearOcc();
    rebuildTextures();
    buildStars();
    clampCam();
    updateZoomUI();
    wake();
    placedItems = [];
    loadItems(design, false);
    selectedItemUid = null;
    hidePopup();
    undoStack.length = 0;
    redoStack.length = 0;
    updateHistoryButtons();
    refreshPalette();
    onDesignChanged();
  }

  // ===================== HOUSE (MULTI ROOM) =====================
  function updateHouseBtn() {
    document.getElementById('house-icon').textContent = ROOMS[currentRoom].icon;
    document.getElementById('house-name').textContent = ROOMS[currentRoom].name;
  }
  function renderHouseMap() {
    const snap = houseSnapshot();
    const grid = document.getElementById('house-grid');
    grid.innerHTML = '';
    ROOMS.forEach((r, i) => {
      const rr = snap.rooms[i];
      const n = rr && rr.items ? rr.items.length : 0;
      const card = document.createElement('div');
      card.className = 'house-card' + (i === currentRoom ? ' cur' : '');
      const ic = document.createElement('div');
      ic.className = 'hc-i';
      ic.textContent = r.icon;
      const nm = document.createElement('div');
      nm.className = 'hc-n';
      nm.textContent = r.name;
      const sb = document.createElement('div');
      sb.className = 'hc-s';
      sb.textContent =
        (i === currentRoom ? 'you are here · ' : '') + n + (n === 1 ? ' piece' : ' pieces');
      card.appendChild(ic);
      card.appendChild(nm);
      card.appendChild(sb);
      card.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        ensureAudio();
        document.getElementById('house-overlay').classList.remove('visible');
        if (i !== currentRoom) switchRoom(i);
      });
      grid.appendChild(card);
    });
  }
  function switchRoom(i) {
    if (i === currentRoom || i < 0 || i >= ROOMS.length) return;
    roomDesigns[currentRoom] = serializeDesign();
    currentRoom = i;
    dismissVisitor(true);
    const d = roomDesigns[i];
    placedItems = [];
    clearOcc();
    selectedItemUid = null;
    selectedPalette = null;
    hidePopup();
    undoStack.length = 0;
    redoStack.length = 0;
    updateHistoryButtons();
    if (d) {
      if (d.room && d.room.roomSize && d.room.roomSize !== GRID) {
        GRID = Math.max(6, Math.min(10, Math.round(d.room.roomSize)));
        computeLayout();
        buildStars();
      }
      applyLook(
        {
          floor: d.room && d.room.floorType,
          pattern: d.room && d.room.wallPattern,
          wall: d.room && d.room.wallColor,
          time: d.room && d.room.timeOfDay,
        },
        false
      );
      loadItems(d.items, false);
    } else {
      applyLook(ROOMS[i].look, false);
    }
    cam = { z: 1, x: 0, y: 0 };
    updateZoomUI();
    updateHouseBtn();
    refreshPalette();
    playSound('rotate_item_sfx', 0.3);
    toast(ROOMS[i].icon + ' ' + ROOMS[i].name);
    onDesignChanged();
  }
  function houseSnapshot() {
    const rooms = roomDesigns.slice(0, ROOMS.length);
    rooms[currentRoom] = serializeDesign();
    return { rooms, currentRoom };
  }

  // ===================== PALETTE =====================
  function refreshPalette() {
    const S = stats();
    const styles = S.styles,
      cats = S.cats;
    const hasWall = S.wall > 0;
    const hasStack = S.stack > 0;
    const hasSurface = S.surfaces > 0;
    const scored = CATALOG.map((item, idx) => {
      if (!isUnlocked(item)) return { idx, sc: -1 };
      let sc = Math.random() * 2.6;
      if (styles[item.style]) sc += styles[item.style] * 1.4;
      if (!cats[item.cat]) sc += 2.4;
      if (item.mount === 'wall' && !hasWall) sc += 2.2;
      if (item.small && hasSurface && !hasStack) sc += 2.6;
      if (favIds.indexOf(item.id) !== -1) sc += 1.8;
      if (suggestedIds.indexOf(item.id) !== -1) sc += 6;
      return { idx, sc };
    }).filter((s) => s.sc >= 0);
    scored.sort((a, b) => b.sc - a.sc);
    currentPalette = scored.slice(0, 9).map((s) => s.idx);
    // guarantee at least two wall pieces in the tray
    const wallInTray = currentPalette.filter((i) => CATALOG[i].mount === 'wall').length;
    if (wallInTray < 2) {
      const extra = CATALOG.map((c, i) => i).filter(
        (i) => CATALOG[i].mount === 'wall' && currentPalette.indexOf(i) === -1
      );
      for (let k = 0; k < 2 - wallInTray && extra.length; k++) {
        currentPalette.pop();
        currentPalette.push(extra.splice(Math.floor(Math.random() * extra.length), 1)[0]);
      }
    }
    for (let i = currentPalette.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = currentPalette[i];
      currentPalette[i] = currentPalette[j];
      currentPalette[j] = t;
    }
    if (selectedPalette !== null && currentPalette.indexOf(selectedPalette) === -1) {
      currentPalette[0] = selectedPalette;
    }
    buildPaletteUI();
  }
  const scrollEl = document.getElementById('item-scroll');
  // tap helper so swiping the tray never fires a card action
  function onTap(el, fn) {
    let sx = 0,
      sy = 0,
      pid = null,
      moved = false;
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      sx = e.clientX;
      sy = e.clientY;
      pid = e.pointerId;
      moved = false;
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid) return;
      if (Math.abs(e.clientX - sx) > 12 || Math.abs(e.clientY - sy) > 12) moved = true;
    });
    el.addEventListener('pointerup', (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      if (!moved) {
        ensureAudio();
        fn();
      }
    });
    el.addEventListener('pointercancel', () => {
      pid = null;
    });
  }
  function buildCatTabs() {
    const host = document.getElementById('cat-tabs');
    host.innerHTML = '';
    CATS.forEach((c) => {
      if (!isFeatureOn('tab_' + c.key, designerLvl)) return;
      const b = document.createElement('button');
      b.className = 'cat-tab' + (activeTab === c.key ? ' active' : '');
      b.textContent = c.label;
      b.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        ensureAudio();
        activeTab = c.key;
        selectedPalette = null;
        buildCatTabs();
        buildPaletteUI();
        updateHint();
      });
      host.appendChild(b);
    });
  }
  // ---- tray cards are built once and re-used; selecting or switching tabs
  //      only toggles classes instead of rebuilding the whole strip ----
  const cardCache = {};
  let trayCards = [];
  function clearCardCache() {
    Object.keys(cardCache).forEach((k) => {
      delete cardCache[k];
    });
  }
  function itemCard(idx) {
    let el = cardCache[idx];
    if (!el) {
      el = makeItemCard(idx);
      cardCache[idx] = el;
    }
    trayCards.push({ idx: idx, el: el });
    return el;
  }
  function syncCards() {
    for (let i = 0; i < trayCards.length; i++) {
      const c = trayCards[i],
        def = CATALOG[c.idx];
      c.el.classList.toggle('selected', selectedPalette === c.idx);
      c.el.classList.toggle('suggested', suggestedIds.indexOf(def.id) !== -1);
    }
  }
  function makeItemCard(idx) {
    const def = CATALOG[idx];
    const locked = !isUnlocked(def);
    const card = document.createElement('div');
    card.className = 'item-card' + (locked ? ' locked' : '');
    const img = imgCache[def.id];
    if (img) {
      const el = document.createElement('img');
      el.src = img.src;
      card.appendChild(el);
    }
    const nm = document.createElement('span');
    nm.className = 'nm';
    nm.textContent = def.name;
    card.appendChild(nm);
    if (def.mount === 'wall') {
      const b = document.createElement('div');
      b.className = 'wall-badge';
      b.textContent = 'WALL';
      card.appendChild(b);
    } else if (def.small) {
      const b = document.createElement('div');
      b.className = 'wall-badge';
      b.textContent = 'TOP';
      card.appendChild(b);
    }
    if (locked) {
      const price = priceOf(def);
      const l = document.createElement('div');
      l.className = 'lock-ic';
      l.textContent = '🔒';
      const p = document.createElement('div');
      p.className = 'price-tag' + (hearts >= price ? ' afford' : '');
      p.textContent = '♡ ' + price;
      card.appendChild(l);
      card.appendChild(p);
      if (price < def.price) {
        const dt = document.createElement('div');
        dt.className = 'deal-tag';
        dt.textContent = 'SALE';
        card.appendChild(dt);
      }
      nm.style.marginBottom = '14px';
      onTap(card, () => tryBuy(def));
    } else {
      card.addEventListener('pointerdown', (e) => startPaletteDrag(e, idx, card));
    }
    const fav = favIds.indexOf(def.id) !== -1;
    const st = document.createElement('div');
    st.className = 'fav-star ' + (fav ? 'on' : 'off');
    st.textContent = fav ? '★' : '☆';
    // a tap toggles the star, a swipe just scrolls the tray
    onTap(st, () => {
      const k = favIds.indexOf(def.id);
      if (k === -1) {
        favIds.push(def.id);
        toast('⭐ ' + def.name + ' added to Faves');
      } else {
        favIds.splice(k, 1);
      }
      playSound('rotate_item_sfx', 0.2);
      // just repaint this one star, unless the Faves list itself changed
      const on = favIds.indexOf(def.id) !== -1;
      st.className = 'fav-star ' + (on ? 'on' : 'off');
      st.textContent = on ? '★' : '☆';
      if (activeTab === 'fav') buildPaletteUI();
      scheduleSave();
    });
    card.appendChild(st);
    return card;
  }
  // ---- shop: daily deals + themed bundles ----
  let dealCache = null;
  function dealIds() {
    const k = dayKey();
    if (dealCache && dealCache.k === k) return dealCache.ids;
    const pool = CATALOG.filter((c) => c.price).map((c) => c.id);
    let h = 0;
    for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0;
    h = Math.abs(h) + 7;
    const ids = [];
    for (let i = 0; i < 3 && pool.length; i++) {
      ids.push(pool.splice(h % pool.length, 1)[0]);
      h = Math.floor(h / 3) + 29;
    }
    dealCache = { k, ids };
    return ids;
  }
  function priceOf(def) {
    if (!def.price) return 0;
    return dealIds().indexOf(def.id) !== -1
      ? Math.max(5, Math.round(def.price * 0.7))
      : def.price;
  }
  function setPrice(set) {
    const total = set.ids.reduce((s, id) => {
      const d = byId(id);
      return s + (d && d.price ? d.price : 0);
    }, 0);
    return Math.max(5, Math.round(total * 0.75));
  }
  function setOwned(set) {
    return set.ids.every((id) => {
      const d = byId(id);
      return d && isUnlocked(d);
    });
  }
  function buySet(set) {
    if (setOwned(set)) {
      applyLook(set.look, true);
      toast(set.ic + ' ' + set.name + ' look applied ✨');
      return;
    }
    const p = setPrice(set);
    if (hearts < p) {
      toast('♡ ' + (p - hearts) + ' more hearts for ' + set.name + ' 💌');
      buzz('poor');
      playSound('rotate_item_sfx', 0.2);
      return;
    }
    hearts -= p;
    set.ids.forEach((id) => {
      if (unlocked.indexOf(id) === -1) unlocked.push(id);
    });
    clearCardCache();
    prog.setsBought = (prog.setsBought || 0) + 1;
    updateHeartsUI();
    spawnHearts(360, 820, 12);
    playSound('place_item_sfx', 0.6);
    toast(set.ic + ' ' + set.name + ' set unlocked! 💖');
    JX.onBuy();
    suggestedIds = set.ids.slice();
    applyLook(set.look, false);
    refreshPalette();
    buildCatTabs();
    checkStickers();
    scheduleSave();
  }
  function emptyCard(title, sub) {
    const e = document.createElement('div');
    e.className = 'set-card';
    const t = document.createElement('div');
    t.className = 'sc-t';
    t.textContent = title;
    const d = document.createElement('div');
    d.className = 'sc-d';
    d.textContent = sub;
    e.appendChild(t);
    e.appendChild(d);
    return e;
  }
  function buildShopUI() {
    SETS.forEach((set) => {
      const owned = setOwned(set);
      const card = document.createElement('div');
      card.className = 'set-card';
      const t = document.createElement('div');
      t.className = 'sc-t';
      t.textContent = set.ic + ' ' + set.name;
      const d = document.createElement('div');
      d.className = 'sc-d';
      d.textContent = set.ids.map((id) => (byId(id) || {}).name).join(' + ');
      const b = document.createElement('button');
      b.className = 'sc-b' + (owned || hearts >= setPrice(set) ? '' : ' off');
      b.textContent = owned ? 'Apply look ✨' : '♡ ' + setPrice(set) + ' bundle';
      card.appendChild(t);
      card.appendChild(d);
      card.appendChild(b);
      onTap(card, () => buySet(set));
      scrollEl.appendChild(card);
    });
    const deals = dealIds();
    const locked = CATALOG.map((d, i) => i).filter(
      (i) => CATALOG[i].price && !isUnlocked(CATALOG[i])
    );
    locked
      .filter((i) => deals.indexOf(CATALOG[i].id) !== -1)
      .forEach((i) => scrollEl.appendChild(itemCard(i)));
    locked
      .filter((i) => deals.indexOf(CATALOG[i].id) === -1)
      .forEach((i) => scrollEl.appendChild(itemCard(i)));
    if (!locked.length)
      scrollEl.appendChild(
        emptyCard('All unlocked 💖', 'You own every piece in the shop. Iconic.')
      );
  }
  function makeLookCard(label, sel, bg, color, locked, onPick) {
    const card = document.createElement('div');
    card.className = 'item-card' + (sel ? ' selected' : '') + (locked ? ' locked' : '');
    const sw = document.createElement('div');
    sw.className = 'swatch';
    if (bg) sw.style.backgroundImage = 'url(' + bg + ')';
    if (color) sw.style.background = color;
    card.appendChild(sw);
    const nm = document.createElement('span');
    nm.className = 'nm';
    nm.textContent = label;
    card.appendChild(nm);
    if (locked) {
      const l = document.createElement('div');
      l.className = 'lock-ic';
      l.textContent = '🔒';
      card.appendChild(l);
    }
    onTap(card, onPick);
    return card;
  }
  function buildLookUI() {
    Object.keys(FLOORS).forEach((k) => {
      const a = FLOORS[k].asset ? lib.getAsset(FLOORS[k].asset) : null;
      scrollEl.appendChild(
        makeLookCard(
          'Floor · ' + FLOORS[k].label,
          floorType === k,
          a ? a.url : null,
          a ? null : FLOORS[k].fallback,
          false,
          () => setFloor(k)
        )
      );
    });
    Object.keys(WALLPAPERS).forEach((k) => {
      const a = WALLPAPERS[k].asset ? lib.getAsset(WALLPAPERS[k].asset) : null;
      scrollEl.appendChild(
        makeLookCard(
          'Paper · ' + WALLPAPERS[k].label,
          wallPattern === k,
          a ? a.url : null,
          a ? null : '#FFFFFF',
          !wallpaperOpen(k),
          () => setWallpaper(k)
        )
      );
    });
    Object.keys(WALL_TINTS).forEach((k) => {
      scrollEl.appendChild(
        makeLookCard(
          'Wall · ' + k.charAt(0).toUpperCase() + k.slice(1),
          wallColor === k,
          null,
          WALL_TINTS[k],
          false,
          () => setTint(k)
        )
      );
    });
  }
  function buildPaletteUI() {
    scrollEl.innerHTML = '';
    trayCards = [];
    buildPaletteBody();
    syncCards();
  }
  function buildPaletteBody() {
    const shuffleBtn = document.getElementById('btn-shuffle');
    const title = document.getElementById('panel-title');
    if (activeTab === 'look') {
      shuffleBtn.style.display = 'none';
      title.textContent = '🎨 Floors, wallpaper & wall colour';
      buildLookUI();
      return;
    }
    if (activeTab === 'picks') {
      shuffleBtn.style.display = '';
      title.textContent =
        inspoActive && suggestedIds.length ? '✨ ' + inspoActive.title : '✨ Furniture Picks';
      currentPalette.forEach((idx) => scrollEl.appendChild(itemCard(idx)));
      return;
    }
    if (activeTab === 'shop') {
      shuffleBtn.style.display = 'none';
      title.textContent = '🛍 Shop · bundles & today\u2019s deals';
      buildShopUI();
      return;
    }
    if (activeTab === 'fav' || activeTab === 'recent') {
      shuffleBtn.style.display = 'none';
      const src = activeTab === 'fav' ? favIds : recentIds;
      title.textContent = activeTab === 'fav' ? '⭐ Your favourites' : '🕘 Recently placed';
      const list = src
        .map((id) => CATALOG.findIndex((c) => c.id === id))
        .filter((i) => i >= 0);
      if (!list.length) {
        scrollEl.appendChild(
          activeTab === 'fav'
            ? emptyCard('No faves yet', 'Tap the ☆ on any piece to keep it here.')
            : emptyCard('Nothing yet', 'Pieces you place show up here for quick reuse.')
        );
      }
      list.forEach((i) => scrollEl.appendChild(itemCard(i)));
      return;
    }
    shuffleBtn.style.display = 'none';
    const cat = CATS.find((c) => c.key === activeTab);
    title.textContent = (cat ? cat.label : 'Catalogue') + ' · tap 🔒 to unlock with hearts';
    CATALOG.forEach((def, idx) => {
      if (def.cat === activeTab) scrollEl.appendChild(itemCard(idx));
    });
  }
  let heartsShown = null,
    heartsRaf = 0;
  function updateHeartsUI() {
    const el = document.getElementById('hearts-count');
    if (heartsShown === null || !uiReady) {
      heartsShown = hearts;
      el.textContent = hearts;
      return;
    }
    if (heartsRaf) return;
    const step = () => {
      heartsRaf = 0;
      const d = hearts - heartsShown;
      if (!d) return;
      heartsShown += Math.sign(d) * Math.max(1, Math.ceil(Math.abs(d) * 0.16));
      el.textContent = heartsShown;
      if (heartsShown !== hearts) heartsRaf = requestAnimationFrame(step);
    };
    heartsRaf = requestAnimationFrame(step);
  }
  // only rebuild the tray when something in it actually depends on hearts
  function refreshPriceUI() {
    if (activeTab === 'shop' || scrollEl.querySelector('.item-card.locked')) {
      clearCardCache();
      buildPaletteUI();
    }
  }
  function addHearts(n, x, y) {
    hearts += n;
    updateHeartsUI();
    if (x !== undefined) spawnHearts(x, y, Math.min(14, 4 + n));
    refreshPriceUI();
  }
  function tryBuy(def) {
    if (isUnlocked(def)) return;
    const price = priceOf(def);
    if (hearts < price) {
      toast('♡ ' + (price - hearts) + ' more hearts — welcome a visitor 💌');
      buzz('poor');
      playSound('rotate_item_sfx', 0.2);
      return;
    }
    hearts -= price;
    unlocked.push(def.id);
    clearCardCache();
    updateHeartsUI();
    playSound('place_item_sfx', 0.6);
    spawnHearts(360, 800, 10);
    toast('Unlocked ' + def.name + ' 💖');
    JX.onBuy();
    refreshPalette();
    buildCatTabs();
    checkStickers();
    scheduleSave();
  }

  // ===================== UI HELPERS =====================
  const hintEl = document.getElementById('hint');
  const popup = document.getElementById('action-popup');
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 1400);
  }
  function updateHint() {
    if (photoMode) {
      hintEl.style.opacity = '0';
      return;
    }
    if (visitorCardOpen) {
      hintEl.style.opacity = '0';
      return;
    }
    if (selectedPalette !== null) {
      const def = CATALOG[selectedPalette];
      hintEl.textContent =
        def.mount === 'wall'
          ? 'Tap a wall to hang the ' + def.name + ' 🖼️'
          : def.small
            ? 'Drop the ' + def.name + ' on a table, shelf or floor ☕'
            : 'Tap the floor to place the ' + def.name + ' ✨';
      hintEl.style.opacity = '1';
    } else if (placedItems.length === 0) {
      hintEl.textContent = isFeatureOn('btn-tidy', designerLvl)
        ? 'Drag a piece in — or tap ✨ for an instant room'
        : 'Drag a piece from below into the room';
      hintEl.style.opacity = '1';
    } else if (placedItems.length < 3) {
      hintEl.textContent = 'Tap a piece to turn, recolour or remove 💕';
      hintEl.style.opacity = '1';
    } else if (placedItems.length === 3 && !placedItems.some((i) => i.kind === 'stack')) {
      hintEl.textContent = 'Little things can sit on tables & shelves ☕';
      hintEl.style.opacity = '1';
    } else if (placedItems.length === 5 && cam.z <= 1.01) {
      hintEl.textContent = 'Pinch or tap ＋ to zoom in on the details 🔍';
      hintEl.style.opacity = '1';
    } else {
      hintEl.style.opacity = '0';
    }
  }
  function showPopup(item) {
    if (photoMode) return;
    let a = null;
    if (item.kind === 'wall') {
      const m = wallMetrics(item);
      a = wallPoint(item.wall, m.u0 + m.wSlots / 2, m.vTop);
    } else if (item.kind === 'stack') {
      const b = stackBox(item);
      if (!b) return;
      a = { x: b.cx, y: b.y };
    } else {
      const m = floorMetrics(item);
      a = { x: m.ctr.x, y: m.y };
    }
    const sp = w2s(a);
    let px = sp.x - 128,
      py = sp.y - 74;
    px = Math.max(10, Math.min(720 - 266, px));
    py = Math.max(150, Math.min(PANEL_TOP - 80, py));
    popup.style.left = px + 'px';
    popup.style.top = py + 'px';
    popup.classList.add('visible');
  }
  function hidePopup() {
    popup.classList.remove('visible');
  }

  // ===================== HIT TEST =====================
  // the canvas rect only changes when the host resizes, so it is cached
  // instead of forcing a layout read on every pointer event
  let cRect = null;
  function canvasRect() {
    if (!cRect || !cRect.width) cRect = canvas.getBoundingClientRect();
    return cRect;
  }
  window.addEventListener('resize', () => {
    cRect = null;
  });
  window.addEventListener(
    'scroll',
    () => {
      cRect = null;
    },
    true
  );
  function canvasXY(clientX, clientY) {
    const r = canvasRect();
    const w = r.width || 720,
      h = r.height || 1280;
    return { x: (clientX - r.left) * (720 / w), y: (clientY - r.top) * (1280 / h) };
  }
  function worldXY(clientX, clientY) {
    return s2w(canvasXY(clientX, clientY));
  }
  function hitItem(sx, sy) {
    const vw = view();
    // stacked trinkets sit on top of everything else
    for (const item of vw.stacks) {
      const b = stackBox(item);
      if (!b) continue;
      if (sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h) return item;
    }
    const floor = sortedFloorItems();
    for (let k = floor.length - 1; k >= 0; k--) {
      const item = floor[k];
      const m = floorMetrics(item);
      if (!m.img || !m.img.naturalWidth) continue;
      if (sx >= m.x && sx <= m.x + m.rw && sy >= m.y && sy <= m.y + m.rh) return item;
    }
    const walls = vw.wallR.concat(vw.wallL);
    for (const item of walls) {
      const m = wallMetrics(item);
      if (!m.img || !m.img.naturalWidth) continue;
      const w = screenToWall(sx, sy);
      if (w.wall !== item.wall) continue;
      if (w.u >= m.u0 && w.u <= m.u0 + m.wSlots && w.v >= m.vTop && w.v <= m.vTop + m.hPx)
        return item;
    }
    return null;
  }
  // a small piece hovering near a table / shelf top snaps onto it
  function surfaceUnder(sx, sy, excludeUid) {
    let best = null,
      bestD = 1e9;
    placedItems.forEach((host) => {
      if (host.uid === excludeUid) return;
      if (!hostSlots(host)) return;
      const a = hostAnchor(host);
      if (!a) return;
      if (sx < a.x - a.w * 0.75 || sx > a.x + a.w * 0.75) return;
      if (sy < a.y - Math.max(70, a.w * 0.9) || sy > a.y + 26) return;
      const d = Math.abs(sy - a.y) + Math.abs(sx - a.x) * 0.3;
      if (d < bestD) {
        bestD = d;
        best = host;
      }
    });
    if (!best) return null;
    const slot = freeSlotNear(best, sx, excludeUid);
    if (slot < 0) return null;
    return { kind: 'stack', hostUid: best.uid, slot, excludeUid };
  }
  function targetFor(def, sx, sy, excludeUid, rotation) {
    if (def.mount === 'wall') {
      const w = screenToWall(sx, sy);
      const n = wallSlots(def);
      if (w.u < -0.6 || w.u > GRID + 0.6 || w.v < -10 || w.v > WALL_H + 6) return null;
      let wu = Math.round(w.u - def.gw / 2);
      wu = Math.max(0, Math.min(GRID - n, wu));
      const row = def.row === 0 ? 0 : w.v < WALL_H * 0.5 ? 0 : 1;
      return { kind: 'wall', wall: w.wall, wu, row, excludeUid };
    }
    if (def.small) {
      const st = surfaceUnder(sx, sy, excludeUid);
      if (st) return st;
    }
    const g = s2g(sx, sy);
    if (g.gx < -1 || g.gy < -1 || g.gx > GRID || g.gy > GRID) return null;
    const rotated = (((rotation | 0) % 2) + 2) % 2 === 1;
    const gw = rotated ? def.gh : def.gw;
    const gh = rotated ? def.gw : def.gh;
    const gx = Math.max(0, Math.min(GRID - gw, g.gx));
    const gy = Math.max(0, Math.min(GRID - gh, g.gy));
    return { kind: 'floor', gx, gy, excludeUid };
  }

  // ===================== PALETTE DRAG =====================
  const ghostEl = document.getElementById('drag-ghost');
  const ghostImg = document.getElementById('drag-ghost-img');
  let pDrag = null;
  function startPaletteDrag(e, idx, card) {
    ensureAudio();
    if (photoMode) return;
    buzz('pickup');
    pDrag = {
      idx,
      card,
      sx: e.clientX,
      sy: e.clientY,
      id: e.pointerId,
      active: false,
      cancelled: false,
    };
  }
  function activateGhost(idx) {
    const def = CATALOG[idx];
    const img = imgCache[def.id];
    if (img) ghostImg.src = img.src;
    ghostEl.classList.add('visible');
    selectedPalette = idx;
    selectedItemUid = null;
    hidePopup();
    syncCards();
    updateHint();
  }
  function moveGhost(clientX, clientY) {
    const r = canvasRect();
    const scale = (r.width || 720) / 720;
    const gx = (clientX - r.left) / scale;
    const gy = (clientY - r.top) / scale - 70;
    // transform-only moves avoid a layout pass on every drag event
    ghostEl.style.transform =
      'translate(-50%,-50%) translate(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px)';
  }
  function dropPoint(clientX, clientY) {
    const p = canvasXY(clientX, clientY);
    return s2w({ x: p.x, y: p.y - 70 });
  }
  document.addEventListener(
    'pointermove',
    (e) => {
      if (!pDrag || e.pointerId !== pDrag.id) return;
      const dx = e.clientX - pDrag.sx,
        dy = e.clientY - pDrag.sy;
      if (!pDrag.active) {
        if (-dy > 14 && Math.abs(dy) > Math.abs(dx) * 0.7) {
          pDrag.active = true;
          activateGhost(pDrag.idx);
        } else if (Math.abs(dx) > 14) {
          pDrag = null;
          return;
        } else return;
      }
      moveGhost(e.clientX, e.clientY);
      const p = dropPoint(e.clientX, e.clientY);
      hoverDef = CATALOG[pDrag.idx];
      const ht = targetFor(hoverDef, p.x, p.y, undefined, 0);
      if (targetSig(ht) !== targetSig(hoverTarget)) hoverTarget = ht;
    },
    { passive: true }
  );
  document.addEventListener('pointerup', (e) => {
    if (!pDrag || e.pointerId !== pDrag.id) return;
    const d = pDrag;
    pDrag = null;
    ghostEl.classList.remove('visible');
    if (d.active) {
      const p = dropPoint(e.clientX, e.clientY);
      const def = CATALOG[d.idx];
      const t = targetFor(def, p.x, p.y, undefined, 0);
      if (t && doPlace(d.idx, t)) {
        selectedPalette = null;
      } else if (!t) {
        toast(def.mount === 'wall' ? 'Hang it on a wall 🖼️' : 'Drop it on the floor 💕');
      }
      hoverTarget = null;
      hoverDef = null;
      syncCards();
      updateHint();
    } else {
      // simple tap: toggle tap-to-place selection
      selectedPalette = selectedPalette === d.idx ? null : d.idx;
      selectedItemUid = null;
      hidePopup();
      syncCards();
      updateHint();
    }
  });
  document.addEventListener('pointercancel', () => {
    if (pDrag) {
      pDrag = null;
      ghostEl.classList.remove('visible');
      hoverTarget = null;
      hoverDef = null;
    }
  });

  // ===================== CANVAS POINTER =====================
  function hitVisitor(sx, sy) {
    if (!visitor) return false;
    const a = visitorAnchor();
    const img = imgCache[visitor.def.id];
    const h = TH * 5.6;
    const ar = img && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0.62;
    const w = h * ar;
    return (
      sx > a.x - w / 2 - 10 && sx < a.x + w / 2 + 30 && sy > a.y - h - 10 && sy < a.y + 14
    );
  }
  let ptrDown = false,
    ptrStart = null,
    tappedVisitor = false;
  const ptrs = new Map();
  let pinch = null,
    panning = null;
  canvas.addEventListener('pointerdown', (e) => {
    ensureAudio();
    // a finger whose lift never arrived (the host took the gesture) must not lock out later touches:
    // a held finger that went quiet for 0.4 s is treated as gone (its lift may never come)
    const tNow = performance.now();
    for (const [id, v] of ptrs)
      if (id !== e.pointerId && tNow - v.t > 400) cancelCanvasPointer({ pointerId: id });
    if (pDrag && pDrag.id !== e.pointerId) {
      pDrag = null;
      ghostEl.classList.remove('visible');
    }
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {}
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: tNow });
    if (ptrs.size === 2 && !photoMode) {
      // A second finger interrupts a drag. Roll back the in-progress move so
      // multitouch can never leave an uncommitted, visually displaced item.
      if (dragging && dragging.moved && dragging.snap) {
        try {
          restoreSnapshot(dragging.snap);
        } catch (err) {
          lib.log('multitouch drag rollback failed: ' + err);
        }
      }
      dragging = null;
      const a = Array.from(ptrs.values());
      const mid = canvasXY((a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2);
      pinch = { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1, z: cam.z, w: s2w(mid) };
      dragging = null;
      panning = null;
      ptrDown = false;
      hoverTarget = null;
      hoverDef = null;
      hidePopup();
      return;
    }
    if (photoMode) {
      if (stickerPick) {
        const p = canvasXY(e.clientX, e.clientY);
        photoStickers.push({
          e: stickerPick,
          x: p.x,
          y: p.y,
          s: 46 + Math.random() * 22,
          r: (Math.random() - 0.5) * 0.5,
        });
        playSound('rotate_item_sfx', 0.25);
      }
      return;
    }
    if (pDrag) return;
    const p = worldXY(e.clientX, e.clientY);
    if (hitVisitor(p.x, p.y)) {
      tappedVisitor = true;
      openVisitorCard();
      return;
    }
    tappedVisitor = false;
    ptrDown = true;
    ptrStart = { x: p.x, y: p.y };
    if (selectedPalette !== null) return;
    const hit = hitItem(p.x, p.y);
    if (hit) {
      dragging = { uid: hit.uid, moved: false, snap: snapshot() };
      buzz('pickup');
      selectedItemUid = hit.uid;
      hidePopup();
    } else {
      selectedItemUid = null;
      hidePopup();
      if (cam.z > 1.01)
        panning = { id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y };
    }
  });
  // pointer moves are coalesced and processed once per frame - touch devices
  // fire far more move events than there are frames to draw
  let pendingMove = null;
  canvas.addEventListener('pointermove', (e) => {
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
    pendingMove = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  function targetSig(t) {
    if (!t) return '';
    return (
      t.kind +
      '|' +
      (t.gx | 0) +
      ',' +
      (t.gy | 0) +
      '|' +
      (t.wall || '') +
      ',' +
      (t.wu | 0) +
      ',' +
      (t.row | 0) +
      '|' +
      (t.hostUid || 0) +
      ',' +
      (t.slot | 0)
    );
  }
  function flushPointerMove() {
    const e = pendingMove;
    if (!e) return;
    pendingMove = null;
    if (pinch && ptrs.size >= 2) {
      const a = Array.from(ptrs.values());
      const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1;
      const mid = canvasXY((a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2);
      cam.z = Math.max(1, Math.min(CAM_MAX, pinch.z * (d / pinch.d)));
      cam.x = mid.x - pinch.w.x * cam.z;
      cam.y = mid.y - pinch.w.y * cam.z;
      clampCam();
      updateZoomUI();
      if (cam.z > 1.2 && !prog.zoomed) {
        prog.zoomed = 1;
        checkStickers();
      }
      return;
    }
    if (panning && e.id === panning.id) {
      const r = canvasRect();
      const sc = (r.width || 720) / 720;
      cam.x = panning.cx + (e.x - panning.sx) / sc;
      cam.y = panning.cy + (e.y - panning.sy) / sc;
      clampCam();
      return;
    }
    if (photoMode || pDrag) return;
    const p = worldXY(e.x, e.y);
    if (selectedPalette !== null && !dragging) {
      hoverDef = CATALOG[selectedPalette];
      const t = targetFor(hoverDef, p.x, p.y);
      if (targetSig(t) !== targetSig(hoverTarget)) hoverTarget = t;
      return;
    }
    if (dragging && ptrDown) {
      const dist = Math.abs(p.x - ptrStart.x) + Math.abs(p.y - ptrStart.y);
      if (dist > 10) {
        dragging.moved = true;
        hidePopup();
        const item = placedItems.find((i) => i.uid === dragging.uid);
        if (item) {
          const def = byId(item.id);
          const t = targetFor(def, p.x, p.y, item.uid, item.rotation);
          const sig = targetSig(t);
          if (t && sig !== dragging.sig) {
            dragging.sig = sig;
            moveItemTo(item, t);
          }
        }
      }
    }
  }
  function endCanvasPointer(e) {
    ptrs.delete(e.pointerId);
    try {
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    } catch (err) {}
    if (ptrs.size < 2) pinch = null;
    if (!ptrs.size) pendingMove = null;
  }
  canvas.addEventListener('pointerup', (e) => {
    flushPointerMove();
    endCanvasPointer(e);
    if (panning && e.pointerId === panning.id) {
      panning = null;
      ptrDown = false;
      return;
    }
    if (tappedVisitor) {
      tappedVisitor = false;
      dragging = null;
      ptrDown = false;
      ptrStart = null;
      return;
    }
    if (photoMode || pDrag) return; // palette drag-and-drop is handled on document
    const p = worldXY(e.clientX, e.clientY);
    if (selectedPalette !== null && !dragging) {
      const def = CATALOG[selectedPalette];
      const t = targetFor(def, p.x, p.y, undefined, 0);
      if (t && doPlace(selectedPalette, t)) {
        selectedPalette = null;
        hoverTarget = null;
        hoverDef = null;
        syncCards();
        updateHint();
      }
    } else if (dragging) {
      const item = placedItems.find((i) => i.uid === dragging.uid);
      if (!dragging.moved) {
        if (item) {
          selectedItemUid = item.uid;
          showPopup(item);
        }
      } else {
        if (item && dragging.snap !== snapshot()) {
          undoStack.push(dragging.snap);
          if (undoStack.length > 80) undoStack.shift();
          redoStack.length = 0;
          updateHistoryButtons();
          playSound('place_item_sfx', 0.35);
          onDesignChanged();
        }
        if (item) {
          selectedItemUid = item.uid;
          showPopup(item);
        }
      }
      dragging = null;
    }
    ptrDown = false;
    ptrStart = null;
  });
  function cancelCanvasPointer(e) {
    endCanvasPointer(e);
    if (dragging && dragging.moved && dragging.snap) {
      try {
        restoreSnapshot(dragging.snap);
      } catch (err) {
        lib.log('drag rollback failed: ' + err);
      }
    }
    panning = null;
    dragging = null;
    tappedVisitor = false;
    ptrDown = false;
    ptrStart = null;
    pendingMove = null;
  }
  canvas.addEventListener('pointercancel', cancelCanvasPointer);
  // capture lost without a lift (host gesture): end that touch; after a normal lift it is already gone
  canvas.addEventListener('lostpointercapture', (e) => {
    if (ptrs.has(e.pointerId)) cancelCanvasPointer(e);
  });
  canvas.addEventListener('pointerleave', (e) => {
    // Pointer capture keeps active drags/pans alive outside the canvas;
    // only clear hover state when no gesture owns this pointer.
    if (dragging || panning || ptrs.has(e.pointerId)) return;
    hoverTarget = null;
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (photoMode) return;
      e.preventDefault();
      const p = canvasXY(e.clientX, e.clientY);
      zoomAt(cam.z * (e.deltaY < 0 ? 1.14 : 0.88), p.x, p.y);
    },
    { passive: false }
  );
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const p = worldXY(e.clientX, e.clientY);
    const hit = hitItem(p.x, p.y);
    if (hit) doRotate(hit.uid);
  });

  // ===================== KEYBOARD =====================
  document.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') {
      if (selectedItemUid) doRotate(selectedItemUid);
    }
    if (e.key === 'c' || e.key === 'C') {
      if (selectedItemUid) doVariant(selectedItemUid);
    }
    if (e.key === 'd' || e.key === 'D') {
      if (selectedItemUid) doDuplicate(selectedItemUid);
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (selectedItemUid) {
        e.preventDefault();
        doRemove(selectedItemUid);
      }
    }
    if (e.key === 't' || e.key === 'T') cycleTime();
    if (e.key === 'z' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.shiftKey ? doRedo() : doUndo();
    }
    if (e.key === 'y' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      doRedo();
    }
    if (e.key === '+' || e.key === '=') zoomAt(cam.z * 1.45, 360, 560);
    if (e.key === '-' || e.key === '_') zoomAt(cam.z / 1.45, 360, 560);
    if (e.key === 'Escape') {
      if (photoMode) setPhotoMode(false);
      if (cam.z > 1) {
        cam = { z: 1, x: 0, y: 0 };
        updateZoomUI();
      }
      selectedPalette = null;
      selectedItemUid = null;
      hidePopup();
      syncCards();
      updateHint();
    }
  });

  // ===================== INSPIRATION =====================
  const inspoCard = document.getElementById('inspo-card');
  // endless procedurally mixed looks, so the deck never runs out
  function makeInspo() {
    const floors = Object.keys(FLOORS);
    const pats = Object.keys(WALLPAPERS).filter(wallpaperOpen);
    const tints = Object.keys(WALL_TINTS);
    const themes = [
      ['seating', 'textiles'],
      ['surfaces', 'decor'],
      ['lighting', 'decor'],
      ['beds', 'textiles'],
      ['surfaces', 'lighting'],
      ['decor', 'textiles'],
    ];
    const th = themes[Math.floor(Math.random() * themes.length)];
    const pool = CATALOG.filter(
      (c) => isUnlocked(c) && th.indexOf(c.cat) !== -1 && c.mount !== 'wall'
    );
    const shuffled = pool.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = t;
    }
    const picks = shuffled.slice(0, 3).map((c) => c.id);
    const wallPool = CATALOG.filter((c) => c.mount === 'wall' && isUnlocked(c));
    if (wallPool.length) picks.push(wallPool[Math.floor(Math.random() * wallPool.length)].id);
    const rnd = (a) => a[Math.floor(Math.random() * a.length)];
    return {
      title: rnd(INSPO_ADJ) + ' ' + rnd(INSPO_NOUN),
      desc: rnd(INSPO_DESC),
      floor: rnd(floors),
      pattern: pats.length ? rnd(pats) : 'plain',
      wall: rnd(tints),
      time: rnd(TIME_ORDER),
      picks: picks,
    };
  }
  function rollInspiration() {
    if (INSPO.length && Math.random() < 0.45) {
      let n = Math.floor(Math.random() * INSPO.length);
      if (INSPO.length > 1 && n === inspoIndex) n = (n + 1) % INSPO.length;
      inspoIndex = n;
      inspoActive = INSPO[n];
    } else {
      inspoIndex = -1;
      inspoActive = makeInspo();
    }
    document.getElementById('inspo-title').textContent = inspoActive.title || 'Fresh Idea';
    document.getElementById('inspo-desc').textContent = inspoActive.desc || '';
    inspoCard.classList.add('visible');
    hintEl.style.opacity = '0';
    suggestedIds = Array.isArray(inspoActive.picks) ? inspoActive.picks.slice() : [];
    activeTab = 'picks';
    buildCatTabs();
    refreshPalette();
    document.getElementById('panel-title').textContent =
      '✨ ' + (inspoActive.title || 'Picks');
    playSound('rotate_item_sfx', 0.35);
  }
  function closeInspiration() {
    inspoCard.classList.remove('visible');
    updateHint();
  }
  document.getElementById('btn-inspire').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    rollInspiration();
  });
  document.getElementById('inspo-build').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    if (inspoActive) {
      applyLook(inspoActive, true);
      autoDecorate(inspoActive, true);
    }
    closeInspiration();
  });
  document.getElementById('inspo-next').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    rollInspiration();
  });
  document.getElementById('inspo-close').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    closeInspiration();
    suggestedIds = [];
    document.getElementById('panel-title').textContent = '✨ Furniture Picks';
    refreshPalette();
  });
  document.getElementById('inspo-apply').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (inspoActive) applyLook(inspoActive, true);
    closeInspiration();
  });

  // ===================== VISITORS =====================
  const vCard = document.getElementById('visitor-card');
  function wishGoals(need) {
    const goals = [];
    if (!need) return goals;
    const S = stats();
    const wallN = S.wall,
      stackN = S.stack,
      lightN = S.light;
    if (need.count)
      goals.push({
        ok: S.n >= need.count,
        label: 'pieces ' + Math.min(S.n, need.count) + '/' + need.count,
      });
    if (need.wall)
      goals.push({
        ok: wallN >= need.wall,
        label: 'wall decor ' + Math.min(wallN, need.wall) + '/' + need.wall,
      });
    if (need.stack)
      goals.push({
        ok: stackN >= need.stack,
        label: 'on surfaces ' + Math.min(stackN, need.stack) + '/' + need.stack,
      });
    if (need.light) goals.push({ ok: lightN >= need.light, label: 'a light' });
    if (need.time)
      goals.push({
        ok: timeOfDay === need.time,
        label: TIMES[need.time].icon + ' ' + TIMES[need.time].label,
      });
    (need.ids || []).forEach((id) => {
      const d = byId(id);
      goals.push({ ok: !!S.ids[id], label: d ? d.name : id });
    });
    if (need.cats)
      Object.keys(need.cats).forEach((c) => {
        const n = S.cats[c] || 0;
        goals.push({
          ok: n >= need.cats[c],
          label: c + ' ' + Math.min(n, need.cats[c]) + '/' + need.cats[c],
        });
      });
    if (need.idCount)
      Object.keys(need.idCount).forEach((id) => {
        const n = S.ids[id] || 0;
        const d = byId(id);
        goals.push({
          ok: n >= need.idCount[id],
          label:
            (d ? d.name : id) + ' ' + Math.min(n, need.idCount[id]) + '/' + need.idCount[id],
        });
      });
    return goals;
  }
  function scheduleNextVisitor(short) {
    visitorTimer = short ? 10 + Math.random() * 6 : 20 + Math.random() * 12;
  }
  function statsFor(id) {
    if (!vstats[id]) vstats[id] = { visits: 0, hearts: 0 };
    return vstats[id];
  }
  function spawnVisitor() {
    let vi;
    const besties = VISITORS.map((v, i) => i).filter(
      (i) => statsFor(VISITORS[i].id).visits >= 2
    );
    if (besties.length && Math.random() < 0.45) {
      vi = besties[Math.floor(Math.random() * besties.length)];
    } else {
      vi = Math.floor(Math.random() * VISITORS.length);
      if (VISITORS.length > 1 && vi === lastVisitor) vi = (vi + 1) % VISITORS.length;
    }
    lastVisitor = vi;
    const def = VISITORS[vi];
    JX.rollGolden();
    const st = statsFor(def.id);
    let wish;
    if (!prog.tutorialDone && (prog.placedEver || 0) < 2) {
      wish = TUTORIAL_WISH;
    } else {
      let wi = Math.floor(Math.random() * WISHES.length),
        guard = 0;
      // a returning friend leans towards the kind of thing they love
      const loved = WISHES.map((w, i) => i).filter((i) => {
        const nc = WISHES[i].need && WISHES[i].need.cats;
        return nc && nc[def.love];
      });
      if (loved.length && st.visits >= 1 && Math.random() < 0.4)
        wi = loved[Math.floor(Math.random() * loved.length)];
      while (
        guard++ < 30 &&
        (wi === lastWish || wishGoals(WISHES[wi].need).every((g) => g.ok))
      ) {
        wi = Math.floor(Math.random() * WISHES.length);
      }
      lastWish = wi;
      wish = WISHES[wi];
    }
    const returning = st.visits > 0 && def.back;
    visitor = {
      def,
      wish,
      stage: 'arriving',
      t: 0,
      rewarded: false,
      compliment: '',
      gift: null,
      gained: 0,
      bonus: 0,
      line: returning
        ? def.back[Math.floor(Math.random() * def.back.length)]
        : def.hi[Math.floor(Math.random() * def.hi.length)],
    };
    playSound('place_item_sfx', 0.3);
    wake();
    openVisitorCard();
    // Resolve an already-satisfied wish immediately on arrival.
    checkVisitorWish();
  }
  function openVisitorCard() {
    if (!visitor || photoMode) return;
    visitorCardOpen = true;
    const a = lib.getAsset(visitor.def.id);
    const el = document.getElementById('visitor-img');
    if (a) el.src = a.url;
    const st = statsFor(visitor.def.id);
    const lvl = Math.min(3, st.visits);
    document.getElementById('visitor-name').textContent =
      visitor.def.name + '  ' + '♡'.repeat(lvl) + (st.visits >= 2 ? ' bestie' : '');
    renderVisitorCard();
    vCard.classList.add('visible');
    inspoCard.classList.remove('visible');
    hintEl.style.opacity = '0';
  }
  function renderVisitorCard() {
    if (!visitor) return;
    const goals = wishGoals(visitor.wish.need);
    const done = goals.filter((g) => g.ok).length;
    const lineEl = document.getElementById('visitor-line');
    const goalsEl = document.getElementById('visitor-goals');
    const okBtn = document.getElementById('visitor-ok');
    const laterBtn = document.getElementById('visitor-later');
    const shareBtn = document.getElementById('visitor-share');
    goalsEl.innerHTML = '';
    if (visitor.stage === 'happy') {
      lineEl.textContent = visitor.compliment;
      const addChip = (txt) => {
        const chip = document.createElement('div');
        chip.className = 'goal-chip done';
        chip.textContent = txt;
        goalsEl.appendChild(chip);
      };
      if (visitor.stars) addChip('★'.repeat(visitor.stars) + '☆'.repeat(3 - visitor.stars));
      addChip('+' + (visitor.gained || visitor.wish.hearts) + ' ♡ hearts');
      if (visitor.friendUp) addChip('💞 friendship Lv ' + visitor.friendUp + '!');
      if (visitor.themeBonus) addChip(weekTheme.ic + ' ' + weekTheme.name + ' +' + visitor.themeBonus + ' ♡');
      if (visitor.bonus) addChip('bestie bonus +' + visitor.bonus);
      if (visitor.gift && visitor.gift.item) addChip('🎁 gift: ' + visitor.gift.item);
      else if (visitor.gift && visitor.gift.hearts)
        addChip('🎁 little gift +' + visitor.gift.hearts + ' ♡');
      okBtn.textContent = 'Thanks! 💕';
      laterBtn.style.display = 'none';
      shareBtn.style.display = mode === 'play' && typeof lib.share === 'function' ? '' : 'none';
    } else {
      lineEl.textContent = visitor.line + ' I would love ' + visitor.wish.text + '.';
      {
        const fl = friendLevel(statsFor(visitor.def.id).visits);
        if (fl > 0) {
          const fc = document.createElement('div');
          fc.className = 'goal-chip friend-chip';
          fc.textContent = '💞'.repeat(Math.min(fl, 3)) + ' Lv ' + fl;
          goalsEl.appendChild(fc);
        }
        const tc = document.createElement('div');
        tc.className = 'goal-chip theme-chip';
        tc.textContent = weekTheme.ic + ' ' + weekTheme.name;
        goalsEl.appendChild(tc);
      }
      goals.forEach((g) => {
        const chip = document.createElement('div');
        chip.className = 'goal-chip' + (g.ok ? ' done' : '');
        chip.textContent = (g.ok ? '✓ ' : '') + g.label;
        goalsEl.appendChild(chip);
      });
      {
        const vs = vibeInfo().score;
        const sc = document.createElement('div');
        sc.className = 'goal-chip star-goal' + (vs >= 70 ? ' done' : '');
        sc.textContent = '★★★ Vibe ' + Math.min(vs, 70) + '/70';
        goalsEl.appendChild(sc);
      }
      okBtn.textContent = goals.length && done === goals.length ? 'Ta-da! ✨' : 'On it ✨';
      laterBtn.style.display = '';
      shareBtn.style.display = 'none';
    }
  }
  function compliment(def) {
    const S = stats();
    const n = S.n;
    const styles = S.styles;
    const top = Object.keys(styles).sort((a, b) => styles[b] - styles[a])[0];
    const wallN = S.wall,
      stackN = S.stack;
    const out = [];
    // 1) something specific they can actually see in the room
    const loved = placedItems.filter((i) => {
      const d = byId(i.id);
      return d && def && d.cat === def.love;
    });
    const pool = loved.length ? loved : placedItems;
    if (pool.length) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const d = byId(pick.id);
      const v = VARIANTS[pick.variant || 0];
      const colour = v && v.name !== 'Original' ? v.name.toLowerCase() + ' ' : '';
      const where =
        pick.kind === 'wall' ? ' up there' : pick.kind === 'stack' ? ' on the shelf' : '';
      const lines = [
        'That ' + colour + d.name.toLowerCase() + where + ' is my favourite thing in here.',
        'I cannot stop looking at the ' + colour + d.name.toLowerCase() + where + '.',
        'Okay, the ' + colour + d.name.toLowerCase() + ' — perfect choice.',
      ];
      out.push(lines[Math.floor(Math.random() * lines.length)]);
    }
    // 2) something about the room itself
    const fl = (FLOORS[floorType] || {}).label || 'floor';
    const wp = (WALLPAPERS[wallPattern] || {}).label || 'plain';
    const extra = [];
    extra.push(
      'The ' + fl.toLowerCase() + ' floor with ' + wp.toLowerCase() + ' walls? Genius.'
    );
    if (wallN >= 2) extra.push('The way you styled those walls… chef\u2019s kiss.');
    if (stackN >= 1)
      extra.push('Those tiny things on the surfaces are the detail everyone notices.');
    if (timeOfDay === 'night') extra.push('This night lighting is pure magic 🌙');
    if (timeOfDay === 'dusk') extra.push('That golden hour glow — I never want to leave.');
    if (top && n >= 4) extra.push('The whole ' + top + ' mood is SO you.');
    if (n >= 10) extra.push('So much personality in ' + n + ' pieces!');
    if (n <= 4) extra.push('Minimal and dreamy — you know exactly when to stop.');
    extra.push('Can I move in? I\u2019m asking seriously.');
    out.push(extra[Math.floor(Math.random() * extra.length)]);
    return out.join(' ');
  }
  function maybeGift() {
    const locked = CATALOG.filter((d) => d.price && !isUnlocked(d)).sort(
      (a, b) => a.price - b.price
    );
    if (locked.length && Math.random() < 0.3) {
      const pick = locked[Math.floor(Math.random() * Math.min(3, locked.length))];
      unlocked.push(pick.id);
      clearCardCache();
      return { item: pick.name, id: pick.id };
    }
    return { hearts: 3 + Math.floor(Math.random() * 4) };
  }
  function checkVisitorWish() {
    if (!visitor || visitor.stage === 'leaving' || visitor.rewarded) return;
    const goals = wishGoals(visitor.wish.need);
    if (goals.length && goals.every((g) => g.ok)) {
      visitor.rewarded = true;
      visitor.stage = 'happy';
      visitor.t = 0;
      visitor.compliment = compliment(visitor.def);
      prog.visitors = (prog.visitors || 0) + 1;
      if (visitor.wish.tutorial) prog.tutorialDone = 1;
      const st = statsFor(visitor.def.id);
      st.visits++;
      visitor.friendUp = friendLevel(st.visits) > friendLevel(st.visits - 1) ? friendLevel(st.visits) : 0;
      visitor.bonus = Math.min(6, (st.visits - 1) * 2);
      visitor.themeBonus = themeBonus(
        weekTheme,
        placedItems.map((i) => (byId(i.id) || {}).style || '')
      );
      visitor.gift = maybeGift();
      visitor.stars = JX.rateStars();
      let gained = JX.boostHearts(
        Math.round(
          (visitor.wish.hearts + visitor.bonus + visitor.themeBonus + (visitor.gift.hearts || 0)) *
            [1, 1, 1.5, 2][visitor.stars]
        )
      );
      st.hearts += gained;
      visitor.gained = gained;
      const a = visitorAnchor();
      addHearts(gained, a.x, a.y - TH * 4);
      JX.onVisitorHappy(a.x, a.y - TH * 4, gained);
      guestBook.unshift({
        n: visitor.def.name,
        ic: visitor.def.ic || '💌',
        t: visitor.compliment,
        h: gained,
        d: dayKey(),
        room: ROOMS[currentRoom].name,
        g: visitor.gift && visitor.gift.item ? visitor.gift.item : '',
      });
      if (guestBook.length > 14) guestBook.pop();
      playSound('place_item_sfx', 0.55);
      if (visitor.gift && visitor.gift.item) {
        toast('🎁 ' + visitor.def.name + ' left you the ' + visitor.gift.item + '!');
        refreshPalette();
        buildCatTabs();
      } else {
        toast('+' + gained + ' ♡ from ' + visitor.def.name);
      }
      openVisitorCard();
    } else if (visitorCardOpen) {
      renderVisitorCard();
    }
  }
  function dismissVisitor(instant) {
    visitorCardOpen = false;
    vCard.classList.remove('visible');
    if (!visitor) return;
    if (instant) visitor = null;
    else {
      visitor.stage = 'leaving';
      visitor.t = 0;
    }
    wake();
    scheduleNextVisitor(false);
    updateHint();
  }
  function updateVisitor(dt) {
    if (mode !== 'play') return;
    if (visitor) {
      visitor.t += dt;
      if (visitor.stage === 'arriving' && visitor.t > 0.55) {
        visitor.stage = 'waiting';
        visitor.t = 0;
      } else if (visitor.stage === 'leaving' && visitor.t > 0.6) visitor = null;
      else if (visitor.stage === 'waiting' && visitor.t > 165) dismissVisitor(false);
      return;
    }
    if (photoMode) return;
    visitorTimer -= dt;
    if (visitorTimer <= 0) spawnVisitor();
  }
  document.getElementById('visitor-ok').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (!visitor) {
      vCard.classList.remove('visible');
      return;
    }
    if (visitor.stage === 'happy') {
      const a = visitorAnchor();
      spawnHearts(a.x, a.y - TH * 3, 10);
      dismissVisitor(false);
    } else {
      visitorCardOpen = false;
      vCard.classList.remove('visible');
      updateHint();
    }
  });
  document.getElementById('visitor-later').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    dismissVisitor(false);
  });
  // Share a happy guest moment. The host's card shows the game's own picture.
  const shareBtnEl = document.getElementById('visitor-share');
  shareBtnEl.addEventListener('pointerdown', (e) => e.stopPropagation());
  shareBtnEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!visitor || visitor.stage !== 'happy' || typeof lib.share !== 'function') return;
    const stars = visitor.stars ? ' ' + '★'.repeat(visitor.stars) : '';
    try {
      const p = lib.share({
        title: 'Cozy Room Designer',
        text: visitor.def.name + ' loved my cozy room!' + stars + ' Come decorate yours 💕',
      });
      if (p && p.catch) p.catch(() => {});
    } catch (_) {}
    buzz('ui');
  });

  // ===================== STICKER ALBUM =====================
  // piece count per room without re-serialising anything
  function roomItemCount(i) {
    if (i === currentRoom) return placedItems.length;
    const r = roomDesigns[i];
    return r && Array.isArray(r.items) ? r.items.length : 0;
  }
  function stickerDone(id) {
    const S = stats();
    const wallN = S.wall,
      stackN = S.stack;
    switch (id) {
      case 'first':
        return (prog.placedEver || 0) >= 1 || S.n >= 1;
      case 'cosy5':
        return S.n >= 5;
      case 'gallery':
        return wallN >= 3;
      case 'details':
        return stackN >= 2;
      case 'nightowl':
        return !!prog.nightSeen;
      case 'floorfan':
        return Object.keys(FLOORS).every((k) => prog.floors && prog.floors[k]);
      case 'inspired':
        return (prog.looks || 0) >= 3;
      case 'host':
        return (prog.visitors || 0) >= 3;
      case 'cheese':
        return (prog.photosSaved || 0) >= 1 || photos.length >= 1;
      case 'fullhouse':
        return ROOMS.filter((r, i) => roomItemCount(i) >= 5).length >= 3;
      case 'colour':
        return (prog.recolours || 0) >= 5;
      case 'collector':
        return unlocked.length >= 4;
      case 'closeup':
        return !!prog.zoomed;
      case 'album3':
        return photos.length >= 3 || (prog.photosSaved || 0) >= 3;
      case 'setlove':
        return (prog.setsBought || 0) >= 1;
      case 'balcony':
        return roomItemCount(3) >= 5;
    }
    return false;
  }
  function checkStickers() {
    // Achievements and player rewards belong to Play mode only. Edit mode
    // previews must never mutate player progression or economy state.
    if (mode !== 'play') return;
    let got = false;
    STICKERS.forEach((s) => {
      if (earnedStickers.indexOf(s.id) !== -1) return;
      if (!stickerDone(s.id)) return;
      earnedStickers.push(s.id);
      hearts += s.hearts;
      got = true;
      spawnHearts(360, 660, 9);
      playSound('place_item_sfx', 0.5);
      let msg = s.ic + ' ' + s.name + ' sticker! +' + s.hearts + '♡';
      if (s.unlockWall && WALLPAPERS[s.unlockWall])
        msg += ' · ' + WALLPAPERS[s.unlockWall].label + ' wallpaper unlocked';
      toast(msg);
      JX.onSticker();
    });
    if (got) {
      updateHeartsUI();
      clearCardCache();
      if (activeTab === 'look') buildPaletteUI();
      else refreshPriceUI();
      scheduleSave();
    }
    updateAlbumBadge();
  }
  function updateAlbumBadge() {
    document.getElementById('album-dot').textContent =
      earnedStickers.length + '/' + STICKERS.length + '🏆';
  }
  // ---- daily wish ----
  const DAILY_BONUS = 18;
  function dayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function dailyIndex() {
    const k = dayKey();
    let h = 0;
    for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0;
    return Math.abs(h) % WISHES.length;
  }
  function renderDaily() {
    const w = WISHES[dailyIndex()];
    const goals = wishGoals(w.need);
    const ready = goals.length > 0 && goals.every((g) => g.ok);
    const claimed = prog.dailyDone === dayKey();
    document.getElementById('daily-title').textContent = '🌤️ Today\u2019s Wish';
    document.getElementById('daily-desc').textContent = claimed
      ? 'Claimed today — a new wish arrives tomorrow 💕'
      : 'Create ' + w.text + '.';
    const gEl = document.getElementById('daily-goals');
    gEl.innerHTML = '';
    if (!claimed) {
      goals.forEach((g) => {
        const chip = document.createElement('div');
        chip.className = 'goal-chip' + (g.ok ? ' done' : '');
        chip.textContent = (g.ok ? '✓ ' : '') + g.label;
        gEl.appendChild(chip);
      });
    }
    const btn = document.getElementById('daily-claim');
    btn.textContent = claimed ? 'Claimed ✓' : 'Claim +' + DAILY_BONUS + ' ♡';
    btn.className = 'btn btn-accent' + (ready && !claimed ? '' : ' off');
  }
  document.getElementById('daily-claim').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (prog.dailyDone === dayKey()) {
      toast('Already claimed today 💕');
      return;
    }
    const goals = wishGoals(WISHES[dailyIndex()].need);
    if (!goals.length || !goals.every((g) => g.ok)) {
      toast('Not quite there yet ✨');
      return;
    }
    prog.dailyDone = dayKey();
    addHearts(DAILY_BONUS, 360, 640);
    playSound('place_item_sfx', 0.55);
    toast('Daily wish complete! +' + DAILY_BONUS + ' ♡');
    JX.onDaily();
    renderDaily();
    renderAlbum();
    checkStickers();
    scheduleSave();
  });
  function renderAlbum() {
    try {
      JX.starUI();
    } catch (e) {}
    renderDaily();
    document.getElementById('album-hearts').textContent =
      '♡ ' +
      hearts +
      ' hearts · ' +
      earnedStickers.length +
      '/' +
      STICKERS.length +
      ' stickers';
    const grid = document.getElementById('sticker-grid');
    grid.innerHTML = '';
    STICKERS.forEach((s) => {
      const got = earnedStickers.indexOf(s.id) !== -1;
      const d = document.createElement('div');
      d.className = 'sticker ' + (got ? 'got' : 'locked');
      const ic = document.createElement('div');
      ic.className = 'ic';
      ic.textContent = s.ic;
      const nm = document.createElement('div');
      nm.className = 'nm';
      nm.textContent = s.name;
      const ht = document.createElement('div');
      ht.className = 'ht';
      ht.textContent = got ? '+' + s.hearts + ' ♡' : s.hint;
      d.appendChild(ic);
      d.appendChild(nm);
      d.appendChild(ht);
      grid.appendChild(d);
    });
    renderGuestBook();
  }
  function renderGuestBook() {
    const host = document.getElementById('gb-list');
    host.innerHTML = '';
    if (!guestBook.length) {
      const r = document.createElement('div');
      r.className = 'gb-row';
      const i = document.createElement('div');
      i.className = 'gb-i';
      i.textContent = '💭';
      const b = document.createElement('div');
      const n = document.createElement('div');
      n.className = 'gb-n';
      n.textContent = 'No visitors yet';
      const t = document.createElement('div');
      t.className = 'gb-t';
      t.textContent = 'Keep decorating — someone always drops by.';
      b.appendChild(n);
      b.appendChild(t);
      r.appendChild(i);
      r.appendChild(b);
      host.appendChild(r);
      return;
    }
    guestBook.forEach((g) => {
      const r = document.createElement('div');
      r.className = 'gb-row';
      const i = document.createElement('div');
      i.className = 'gb-i';
      i.textContent = g.ic || '💌';
      const b = document.createElement('div');
      const n = document.createElement('div');
      n.className = 'gb-n';
      n.textContent = (g.n || 'Guest') + ' · ' + (g.room || '') + ' · +' + (g.h || 0) + '♡';
      const t = document.createElement('div');
      t.className = 'gb-t';
      t.textContent = (g.t || '') + (g.g ? '  🎁 left you a ' + g.g + '.' : '');
      b.appendChild(n);
      b.appendChild(t);
      r.appendChild(i);
      r.appendChild(b);
      host.appendChild(r);
    });
  }
  document.getElementById('btn-album').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    renderAlbum();
    document.getElementById('album-overlay').classList.add('visible');
    lbOpen();
  });
  document.getElementById('album-close').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    document.getElementById('album-overlay').classList.remove('visible');
  });

  // ===================== GLOBAL LEADERBOARD =====================
  // Skor = total hati yang pernah didapat (hanya naik; belanja tidak mengurangi).
  let lbEarned = 0;
  let lbLastHearts = 0; // pemain baru mulai dari 0 hati; pemain lama di-set ulang oleh lbSeed()
  let lbSent = 0;
  let lbSentAt = 0;
  let lbBusy = false;
  let lbData = null;
  let lbTimer = 0;
  function lbTrack() {
    if (hearts > lbLastHearts) lbEarned += hearts - lbLastHearts;
    lbLastHearts = hearts;
  }
  function lbSeed(saved) {
    // pemain lama: perkiraan awal = hati sekarang + harga item toko yang sudah dibuka
    let est = hearts;
    unlocked.forEach((id) => {
      const d = byId(id);
      if (d && d.price) est += d.price;
    });
    const sv = typeof saved === 'number' && isFinite(saved) ? Math.floor(saved) : 0;
    lbEarned = Math.max(lbEarned, sv, Math.floor(est));
    lbLastHearts = hearts;
  }
  async function lbSubmit(force) {
    if (mode !== 'play' || !lib.addPlayerScoreToLeaderboard) return;
    lbTrack();
    const sc = Math.floor(lbEarned);
    if (sc < 1 || sc <= lbSent) return;
    if (!force && Date.now() - lbSentAt < 30000) return;
    lbSentAt = Date.now();
    try {
      const r = await lib.addPlayerScoreToLeaderboard(sc, 10);
      lbSent = sc;
      if (r && Array.isArray(r.entries)) lbData = r;
    } catch (e) {
      lib.log('[leaderboard] ' + ((e && e.message) || e));
    }
  }
  function lbRow(rank, name, score, me) {
    const r = document.createElement('div');
    r.className = 'gb-row lb-row' + (me ? ' me' : '');
    const a = document.createElement('span');
    a.className = 'lb-r';
    a.setAttribute('data-notr', '');
    a.textContent = rank ? '#' + rank : '–';
    const n = document.createElement('span');
    n.className = 'lb-n';
    if (me) n.textContent = 'You';
    else {
      n.setAttribute('data-notr', '');
      n.textContent = name || 'Player';
    }
    const s = document.createElement('span');
    s.className = 'lb-s';
    s.setAttribute('data-notr', '');
    s.textContent = '♡ ' + Math.floor(Number(score) || 0);
    r.appendChild(a);
    r.appendChild(n);
    r.appendChild(s);
    return r;
  }
  function lbRender(note) {
    const host = document.getElementById('lb-list');
    if (!host) return;
    lbTrack();
    document.getElementById('lb-me-v').textContent = Math.floor(lbEarned);
    const entries = lbData && Array.isArray(lbData.entries) ? lbData.entries : null;
    if (!entries) {
      if (!host.children.length || note) {
        host.innerHTML = '';
        const r = document.createElement('div');
        r.className = 'gb-row';
        r.textContent = note || 'Loading ranks…';
        host.appendChild(r);
      }
      return;
    }
    host.innerHTML = '';
    let meShown = false;
    entries.slice(0, 10).forEach((e, i) => {
      const me = !!(e && e.isCurrentPlayer);
      if (me) meShown = true;
      host.appendChild(lbRow(i + 1, e && e.username, e && e.score, me));
    });
    if (!meShown && mode === 'play' && Math.floor(lbEarned) > 0)
      host.appendChild(lbRow(lbData.userRank || 0, '', Math.max(lbSent, Math.floor(lbEarned)), true));
    if (!entries.length && !meShown) {
      const r = document.createElement('div');
      r.className = 'gb-row';
      r.textContent = 'Be the first on the board!';
      host.appendChild(r);
    }
  }
  async function lbRefresh() {
    if (mode !== 'play') {
      lbRender('Ranks are live in Play mode');
      return;
    }
    if (lbBusy) return;
    lbBusy = true;
    try {
      await lbSubmit(true);
      const r = await lib.getTopNEntriesFromLeaderboard(10);
      if (r && Array.isArray(r.entries)) lbData = r;
    } catch (e) {
      lib.log('[leaderboard] ' + ((e && e.message) || e));
    } finally {
      lbBusy = false;
    }
    lbRender();
  }
  function lbOpen() {
    lbRender();
    lbRefresh();
    clearInterval(lbTimer);
    lbTimer = setInterval(() => {
      if (!document.getElementById('album-overlay').classList.contains('visible')) {
        clearInterval(lbTimer);
        return;
      }
      lbRefresh();
    }, 10000);
  }
  if (mode === 'play') {
    setInterval(() => lbSubmit(false), 5000);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) lbSubmit(true);
    });
  }

  // ===================== PHOTO MODE =====================
  function buildStickerStrip() {
    const strip = document.getElementById('sticker-strip');
    strip.innerHTML = '';
    PHOTO_EMOJI.forEach((em) => {
      const b = document.createElement('button');
      b.className = 'st-btn' + (stickerPick === em ? ' sel' : '');
      b.textContent = em;
      b.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        stickerPick = stickerPick === em ? null : em;
        buildStickerStrip();
        toast(stickerPick ? 'Tap the photo to stamp ' + em : 'Stamping off');
      });
      strip.appendChild(b);
    });
    const clr = document.createElement('button');
    clr.className = 'st-btn';
    clr.textContent = '↩';
    clr.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      photoStickers.pop();
      playSound('delete_item_sfx', 0.3);
    });
    strip.appendChild(clr);
  }
  function updatePhotoSub() {
    const n = placedItems.length;
    document.getElementById('photo-sub').textContent =
      ROOMS[currentRoom].name +
      ' · ' +
      n +
      (n === 1 ? ' piece' : ' pieces') +
      ' · ' +
      (FLOORS[floorType] || {}).label +
      ' · ' +
      TIMES[timeOfDay].label +
      ' · ' +
      FRAMES[photoFrame] +
      ' frame · ' +
      FILTERS[photoFilter].name;
  }
  function setPhotoMode(on) {
    photoMode = on;
    selectedItemUid = null;
    selectedPalette = null;
    hidePopup();
    document.getElementById('top-bar').classList.toggle('hidden-ui', on);
    document.getElementById('row2').classList.toggle('hidden-ui', on);
    document.getElementById('bottom-panel').classList.toggle('panel-hidden', on);
    document.getElementById('photo-ui').classList.toggle('visible', on);
    inspoCard.classList.remove('visible');
    vCard.classList.remove('visible');
    visitorCardOpen = false;
    hoverTarget = null;
    hoverDef = null;
    if (on) {
      document.getElementById('photo-caption').textContent = CAPTIONS[captionIdx];
      updatePhotoSub();
      buildStickerStrip();
      prog.photos = (prog.photos || 0) + 1;
      checkStickers();
      scheduleSave();
      hintEl.style.opacity = '0';
    } else {
      stickerPick = null;
      photoStickers = [];
      document.getElementById('sticker-strip').classList.remove('visible');
      syncCards();
      updateHint();
    }
  }
  document.getElementById('btn-photo').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    setPhotoMode(true);
  });
  document.getElementById('btn-photo-close').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    setPhotoMode(false);
  });
  document.getElementById('pb-frame').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    photoFrame = (photoFrame + 1) % FRAMES.length;
    playSound('rotate_item_sfx', 0.25);
    updatePhotoSub();
    toast(FRAMES[photoFrame] + ' frame 🖼️');
  });
  document.getElementById('pb-filter').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    photoFilter = (photoFilter + 1) % FILTERS.length;
    playSound('rotate_item_sfx', 0.25);
    updatePhotoSub();
    toast(FILTERS[photoFilter].name + ' filter 🎨');
  });
  document.getElementById('pb-sticker').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    const strip = document.getElementById('sticker-strip');
    strip.classList.toggle('visible');
    if (!strip.classList.contains('visible')) {
      stickerPick = null;
      buildStickerStrip();
    }
  });
  document.getElementById('pb-caption').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    captionIdx = (captionIdx + 1) % CAPTIONS.length;
    document.getElementById('photo-caption').textContent = CAPTIONS[captionIdx];
    playSound('rotate_item_sfx', 0.25);
  });

  // ===================== PHOTO ALBUM =====================
  function capturePhoto() {
    const id = 'p' + Date.now() + '_' + Math.floor(Math.random() * 999);
    try {
      const cv = document.createElement('canvas');
      cv.width = 216;
      cv.height = 384;
      const tc = cv.getContext('2d');
      tc.drawImage(canvas, 0, 0, 720, 1280, 0, 0, 216, 384);
      // The live caption is DOM UI, so paint a scaled copy into the saved
      // thumbnail; otherwise the album image silently loses the caption.
      tc.save();
      tc.font = "700 9px Fredoka, 'Baloo 2', sans-serif";
      tc.textAlign = 'center';
      tc.textBaseline = 'middle';
      tc.lineJoin = 'round';
      tc.lineWidth = 2;
      tc.strokeStyle = 'rgba(255,255,255,0.95)';
      tc.strokeText(CAPTIONS[captionIdx], 108, 327);
      tc.fillStyle = '#FF3E8F';
      tc.fillText(CAPTIONS[captionIdx], 108, 327);
      tc.restore();
      photoThumbs[id] = cv;
    } catch (err) {
      lib.log('thumbnail failed: ' + err);
    }
    photos.unshift({
      id: id,
      caption: CAPTIONS[captionIdx],
      frame: photoFrame,
      filter: photoFilter,
      stickers: photoStickers.slice(0, 30),
      day: dayKey(),
      roomName: ROOMS[currentRoom].name,
      design: serializeDesign(),
    });
    while (photos.length > 9) {
      const old = photos.pop();
      if (old && photoThumbs[old.id]) delete photoThumbs[old.id];
    }
    prog.photosSaved = (prog.photosSaved || 0) + 1;
    JX.onPhoto();
    playSound('place_item_sfx', 0.5);
    toast('Saved to your album 📸');
    checkStickers();
    scheduleSave();
  }
  function renderGallery() {
    const grid = document.getElementById('gallery-grid');
    grid.innerHTML = '';
    document.getElementById('gallery-sub').textContent = photos.length
      ? photos.length + '/9 saved · ♻ recreate a room any time'
      : 'No photos yet — open 📷 Photo Mode and tap 💾';
    photos.forEach((p) => {
      const card = document.createElement('div');
      card.className = 'photo-card';
      if (photoThumbs[p.id]) card.appendChild(photoThumbs[p.id]);
      else {
        const ph = document.createElement('div');
        ph.className = 'ph-ph';
        ph.textContent = p.stickers && p.stickers.length ? p.stickers[0].e : '🌸';
        card.appendChild(ph);
      }
      const c = document.createElement('div');
      c.className = 'ph-c';
      c.textContent = p.caption || '♡';
      const s = document.createElement('div');
      s.className = 'ph-s';
      const n = p.design && p.design.items ? p.design.items.length : 0;
      s.textContent = (p.roomName || '') + ' · ' + n + ' pieces';
      const b = document.createElement('div');
      b.className = 'ph-b';
      const re = document.createElement('button');
      re.textContent = '♻';
      re.title = 'Recreate';
      re.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        document.getElementById('gallery-overlay').classList.remove('visible');
        if (photoMode) setPhotoMode(false);
        applyDesign(p.design);
        toast('Recreated from your album 💕');
      });
      const del = document.createElement('button');
      del.textContent = '🗑';
      del.title = 'Delete';
      del.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        const i = photos.indexOf(p);
        if (i >= 0) photos.splice(i, 1);
        if (photoThumbs[p.id]) delete photoThumbs[p.id];
        playSound('delete_item_sfx', 0.35);
        renderGallery();
        scheduleSave();
      });
      b.appendChild(re);
      b.appendChild(del);
      card.appendChild(c);
      card.appendChild(s);
      card.appendChild(b);
      grid.appendChild(card);
    });
  }
  function openGallery() {
    renderGallery();
    document.getElementById('gallery-overlay').classList.add('visible');
  }
  document.getElementById('pb-save').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    capturePhoto();
  });
  document.getElementById('pb-album').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    openGallery();
  });
  document.getElementById('album-gallery').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    document.getElementById('album-overlay').classList.remove('visible');
    openGallery();
  });
  document.getElementById('gallery-close').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    document.getElementById('gallery-overlay').classList.remove('visible');
  });

  // ===================== SAVE SLOTS =====================
  const slotsOverlay = document.getElementById('slots-overlay');
  const slotListEl = document.getElementById('slot-list');
  function renderSlots() {
    slotListEl.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const s = saveSlots[i];
      const row = document.createElement('div');
      row.className = 'slot-row';
      const info = document.createElement('div');
      info.className = 'slot-info';
      const nm = document.createElement('div');
      nm.className = 'slot-name';
      nm.textContent = 'Slot ' + (i + 1);
      const sub = document.createElement('div');
      sub.className = 'slot-sub';
      sub.textContent = s ? (s.count || 0) + ' pieces · ' + (s.look || '') : 'empty';
      info.appendChild(nm);
      info.appendChild(sub);
      const bs = document.createElement('button');
      bs.className = 'slot-btn slot-save';
      bs.textContent = 'Save';
      bs.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        saveToSlot(i);
      });
      const bl = document.createElement('button');
      bl.className = 'slot-btn slot-load' + (s ? '' : ' off');
      bl.textContent = 'Load';
      bl.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        loadFromSlot(i);
      });
      row.appendChild(info);
      row.appendChild(bs);
      row.appendChild(bl);
      slotListEl.appendChild(row);
    }
  }
  function saveToSlot(i) {
    const d = serializeDesign();

    // Defensive check: ensure design is valid before saving
    if (!d || !Array.isArray(d.items)) {
      toast('Unable to save - invalid design state');
      lib.log('saveToSlot: invalid design object');
      return;
    }

    saveSlots[i] = {
      count: d.items.length,
      look:
        ROOMS[currentRoom].name +
        ' · ' +
        (FLOORS[floorType] || {}).label +
        ' · ' +
        TIMES[timeOfDay].label,
      design: d,
      ts: Date.now(),
    };
    renderSlots();
    persistNow(); // Trigger autosave with updated slots
    playSound('place_item_sfx', 0.4);
    toast('Saved to slot ' + (i + 1) + ' 💾');
  }
  function loadFromSlot(i) {
    const s = saveSlots[i];
    if (!s || !s.design) {
      toast('That slot is empty');
      return;
    }

    // Defensive check: validate the design before loading
    if (!s.design.items || !Array.isArray(s.design.items)) {
      toast('Slot data is corrupted');
      lib.log(`loadFromSlot: slot ${i} has invalid design structure`);
      return;
    }

    applyDesign(s.design);
    slotsOverlay.classList.remove('visible');
    playSound('clear_room_sfx', 0.4);
    toast('Loaded slot ' + (i + 1) + ' 💕');
  }
  function applyDesign(d) {
    if (!d || !Array.isArray(d.items)) {
      toast('That design is empty or corrupted');
      return;
    }
    undoStack.push(snapshot());
    redoStack.length = 0;
    updateHistoryButtons();
    if (d.room) {
      if (d.room.roomSize && d.room.roomSize !== GRID) {
        GRID = Math.max(6, Math.min(10, Math.round(d.room.roomSize)));
        computeLayout();
        buildStars();
      }
      applyLook(
        {
          floor: d.room.floorType,
          pattern: d.room.wallPattern,
          wall: d.room.wallColor,
          time: d.room.timeOfDay,
        },
        false
      );
    }
    placedItems = [];
    clearOcc();
    loadItems(d.items, true);
    selectedItemUid = null;
    hidePopup();
    refreshPalette();
    onDesignChanged();
  }
  document.getElementById('btn-slots').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    renderSlots();
    slotsOverlay.classList.add('visible');
  });
  document.getElementById('slots-close').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    slotsOverlay.classList.remove('visible');
  });

  // ===================== PERSISTENCE =====================
  // NOTE: User game state (save/load) requires NO configuration.
  // persistent_storage_config is only for leaderboards. This is a sandbox toy with no scoring,
  // so we only use lib.saveUserGameState() and lib.getUserGameState() APIs directly.

  let saveTimer = null;
  let lastSaveJson = '';
  let saveDirty = false;
  let saveInFlight = false;
  let saveQueued = false;
  let saveGeneration = 0;
  let saveRequestToken = 0;
  let saveInFlightToken = 0;
  function scheduleSave() {
    saveGeneration++;
    saveDirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      // never serialise mid-gesture; wait until the hands are still
      if (dragging || pDrag || pinch || panning) {
        scheduleSave();
        return;
      }
      if (!saveDirty) return;
      saveDirty = false;
      persistNow();
    }, 1500);
  }

  async function persistNow() {
    if (saveInFlight) {
      saveQueued = true;
      return;
    }
    if (mode === 'edit') {
      // In edit mode, save to game config instead of player state.
      if (config) config.defaultItems = serItems();
      return;
    }

    const requestGeneration = saveGeneration;
    let requestToken = 0;
    try {
      lbTrack();
      const currentDesign = serializeDesign();
      const houseData = houseSnapshot();
      const saveState = {
        current: currentDesign,
        slots: saveSlots.slice(0, 3),
        house: houseData,
        progress: {
          hearts: Math.max(0, Math.floor(hearts)),
          unlocked: unlocked.slice(),
          stickers: earnedStickers.slice(),
          prog: prog,
        },
        favIds: favIds.slice(0, 40),
        recentIds: recentIds.slice(0, 12),
        guestBook: guestBook.slice(0, 14),
        vstats: vstats,
        photos: photos.slice(0, 9).map((p) => ({
          id: p.id,
          caption: p.caption,
          frame: p.frame,
          filter: p.filter,
          stickers: (p.stickers || []).slice(0, 30),
          day: p.day,
          roomName: p.roomName,
          design: p.design,
        })),
        muted: !!muted,
        lbEarned: Math.floor(lbEarned),
        i18n: window.I18N.state(),
        juice: (() => {
          try {
            return JX.state();
          } catch (e) {
            return undefined;
          }
        })(),
      };

      // Bound the payload before serialising it. The current room is
      // represented both in current and in house.rooms, intentionally.
      const maxPerDesign = GRID * GRID * 2;
      const maxTotal = maxPerDesign * (ROOMS.length + 4);
      let totalItems = (currentDesign.items || []).length;
      if (houseData && Array.isArray(houseData.rooms)) {
        houseData.rooms.forEach((r) => {
          if (r && Array.isArray(r.items)) totalItems += r.items.length;
        });
      }
      saveSlots.forEach((slot) => {
        if (slot && slot.design && Array.isArray(slot.design.items)) {
          totalItems += slot.design.items.length;
        }
      });
      if (totalItems > maxTotal) {
        lib.log('Autosave skipped: item payload exceeds safe limit');
        return;
      }

      const allDesigns = [currentDesign];
      if (houseData && Array.isArray(houseData.rooms)) {
        houseData.rooms.forEach((r) => {
          if (r) allDesigns.push(r);
        });
      }
      saveSlots.forEach((slot) => {
        if (slot && slot.design) allDesigns.push(slot.design);
      });
      for (const d of allDesigns) {
        if (d && Array.isArray(d.items) && d.items.length > maxPerDesign) {
          lib.log('Autosave skipped: one design exceeds safe item limit');
          return;
        }
      }

      const json = JSON.stringify(saveState);
      if (json === lastSaveJson) return;
      saveInFlight = true;
      const requestToken = ++saveRequestToken;
      saveInFlightToken = requestToken;
      await lib.saveUserGameState(saveState);
      // Only mark this exact snapshot clean after the host confirms it, and
      // never clear a newer mutation that happened while the request waited.
      if (requestGeneration === saveGeneration) {
        saveDirty = false;
        if (json !== lastSaveJson) lastSaveJson = json;
      } else {
        saveDirty = true;
      }
    } catch (error) {
      saveDirty = true;
      lib.log(`Failed to save game state: ${error.message || error}`);
    } finally {
      const wasQueued = saveQueued;
      if (requestToken === saveInFlightToken) {
        saveInFlight = false;
        if (wasQueued || saveDirty || requestGeneration !== saveGeneration) {
          saveQueued = false;
          scheduleSave();
        }
      }
    }
  }

  let stateLoadCancelled = false;
  async function loadInitial() {
    let design = null;

    if (mode === 'play') {
      try {
        // Load player-specific saved state
        const response = await lib.getUserGameState();
        // The loading screen has a hard deadline. If the host responds after
        // that deadline, ignore the stale result rather than overwriting a
        // room the player may already have started editing.
        if (stateLoadCancelled) return;
        const savedState = response && response.state ? response.state : null;

        if (savedState && typeof savedState === 'object') {
          try {
            window.I18N.restore(savedState.i18n);
          } catch (e) {}
          try {
            JX.restore(savedState.juice);
          } catch (e) {}
          // ===== RESTORE SAVE SLOTS =====
          // Defensive: ensure exactly 3 slots, validate each
          if (Array.isArray(savedState.slots)) {
            saveSlots = savedState.slots.slice(0, 3).map((slot) => {
              if (!slot || typeof slot !== 'object') return null;
              // Validate slot structure
              if (!slot.design || typeof slot.design !== 'object') return null;
              if (!Array.isArray(slot.design.items)) return null;
              // Cap slot item count
              if (slot.design.items.length > GRID * GRID * 2) {
                lib.log(`Warning: Slot has ${slot.design.items.length} items, capping`);
                slot.design.items = slot.design.items.slice(0, GRID * GRID * 2);
              }
              return slot;
            });
          }
          while (saveSlots.length < 3) saveSlots.push(null);

          // ===== RESTORE PLAYER PROGRESS =====
          const p = savedState.progress;
          if (p && typeof p === 'object') {
            // Hearts: must be non-negative finite number, capped at reasonable max
            if (typeof p.hearts === 'number' && isFinite(p.hearts)) {
              hearts = Math.max(0, Math.min(9999, Math.floor(p.hearts)));
            }

            // Unlocked: filter to valid catalog IDs only
            if (Array.isArray(p.unlocked)) {
              unlocked = p.unlocked.filter((id) => typeof id === 'string' && !!byId(id));
            }

            // Stickers: filter to valid sticker IDs only
            if (Array.isArray(p.stickers)) {
              earnedStickers = p.stickers.filter(
                (id) => typeof id === 'string' && STICKERS.some((s) => s.id === id)
              );
            }

            // Progress counters: validate each field
            if (p.prog && typeof p.prog === 'object') {
              prog = {
                visitors:
                  typeof p.prog.visitors === 'number' && isFinite(p.prog.visitors)
                    ? Math.max(0, Math.floor(p.prog.visitors))
                    : 0,
                photos:
                  typeof p.prog.photos === 'number' && isFinite(p.prog.photos)
                    ? Math.max(0, Math.floor(p.prog.photos))
                    : 0,
                looks:
                  typeof p.prog.looks === 'number' && isFinite(p.prog.looks)
                    ? Math.max(0, Math.floor(p.prog.looks))
                    : 0,
                recolours:
                  typeof p.prog.recolours === 'number' && isFinite(p.prog.recolours)
                    ? Math.max(0, Math.floor(p.prog.recolours))
                    : 0,
                floors:
                  p.prog.floors && typeof p.prog.floors === 'object' ? p.prog.floors : {},
                nightSeen: p.prog.nightSeen || 0,
                placedEver:
                  typeof p.prog.placedEver === 'number' && isFinite(p.prog.placedEver)
                    ? Math.max(0, Math.floor(p.prog.placedEver))
                    : 0,
                dailyDone:
                  typeof p.prog.dailyDone === 'string' ? p.prog.dailyDone : undefined,
                zoomed: p.prog.zoomed || 0,
                photosSaved:
                  typeof p.prog.photosSaved === 'number' && isFinite(p.prog.photosSaved)
                    ? Math.max(0, Math.floor(p.prog.photosSaved))
                    : 0,
                setsBought:
                  typeof p.prog.setsBought === 'number' && isFinite(p.prog.setsBought)
                    ? Math.max(0, Math.floor(p.prog.setsBought))
                    : 0,
                tutorialDone: p.prog.tutorialDone || 0,
              };
            }
          }

          lbSeed(savedState.lbEarned);
          // ===== RESTORE FAVOURITES & RECENTS =====
          if (Array.isArray(savedState.favIds)) {
            favIds = savedState.favIds
              .filter((id) => typeof id === 'string' && !!byId(id))
              .slice(0, 40);
          }

          if (Array.isArray(savedState.recentIds)) {
            recentIds = savedState.recentIds
              .filter((id) => typeof id === 'string' && !!byId(id))
              .slice(0, 12);
          }

          // ===== RESTORE GUEST BOOK =====
          if (Array.isArray(savedState.guestBook)) {
            guestBook = savedState.guestBook
              .filter((entry) => entry && typeof entry === 'object')
              .slice(0, 14)
              .map((entry) => ({
                n: typeof entry.n === 'string' ? entry.n.slice(0, 60) : '',
                ic: typeof entry.ic === 'string' ? entry.ic.slice(0, 10) : '💌',
                t: typeof entry.t === 'string' ? entry.t.slice(0, 240) : '',
                h:
                  typeof entry.h === 'number' && isFinite(entry.h)
                    ? Math.max(0, Math.floor(entry.h))
                    : 0,
                d: typeof entry.d === 'string' ? entry.d.slice(0, 20) : '',
                room: typeof entry.room === 'string' ? entry.room.slice(0, 40) : '',
                g: typeof entry.g === 'string' ? entry.g.slice(0, 60) : '',
              }));
          }

          // ===== RESTORE VISITOR STATS =====
          if (savedState.vstats && typeof savedState.vstats === 'object') {
            const validVisitorIds = VISITORS.map((v) => v.id);
            vstats = {};
            Object.keys(savedState.vstats).forEach((vId) => {
              if (validVisitorIds.indexOf(vId) === -1) return;
              const stat = savedState.vstats[vId];
              if (stat && typeof stat === 'object') {
                vstats[vId] = {
                  visits:
                    typeof stat.visits === 'number' && isFinite(stat.visits)
                      ? Math.max(0, Math.min(999, Math.floor(stat.visits)))
                      : 0,
                  hearts:
                    typeof stat.hearts === 'number' && isFinite(stat.hearts)
                      ? Math.max(0, Math.min(99999, Math.floor(stat.hearts)))
                      : 0,
                };
              }
            });
          }

          // ===== RESTORE PHOTO ALBUM =====
          if (Array.isArray(savedState.photos)) {
            const maxPhotoItems = GRID * GRID * 2;
            photos = savedState.photos
              .filter((p) => {
                if (!p || typeof p !== 'object') return false;
                if (!p.design || typeof p.design !== 'object') return false;
                if (!Array.isArray(p.design.items)) return false;
                return true;
              })
              .slice(0, 9)
              .map((p) => ({
                id: typeof p.id === 'string' ? p.id : 'p' + Date.now(),
                caption: typeof p.caption === 'string' ? p.caption.slice(0, 100) : '',
                frame:
                  typeof p.frame === 'number' && isFinite(p.frame)
                    ? Math.max(0, Math.min(FRAMES.length - 1, Math.floor(p.frame)))
                    : 0,
                filter:
                  typeof p.filter === 'number' && isFinite(p.filter)
                    ? Math.max(0, Math.min(FILTERS.length - 1, Math.floor(p.filter)))
                    : 0,
                stickers: (Array.isArray(p.stickers) ? p.stickers : [])
                  .filter((s) => s && typeof s === 'object' && typeof s.e === 'string')
                  .slice(0, 30)
                  .map((s) => ({
                    e: s.e.slice(0, 10),
                    x: typeof s.x === 'number' && isFinite(s.x) ? s.x : 360,
                    y: typeof s.y === 'number' && isFinite(s.y) ? s.y : 640,
                    s: typeof s.s === 'number' && isFinite(s.s) ? s.s : 50,
                    r: typeof s.r === 'number' && isFinite(s.r) ? s.r : 0,
                  })),
                day: typeof p.day === 'string' ? p.day.slice(0, 20) : '',
                roomName: typeof p.roomName === 'string' ? p.roomName.slice(0, 40) : '',
                design: {
                  items: (Array.isArray(p.design.items) ? p.design.items : []).slice(
                    0,
                    maxPhotoItems
                  ),
                  room:
                    p.design.room && typeof p.design.room === 'object' ? p.design.room : {},
                },
              }));
          }

          // ===== RESTORE HOUSE (multi-room) =====
          const h = savedState.house;
          if (h && typeof h === 'object' && Array.isArray(h.rooms)) {
            // Ensure we have exactly ROOMS.length entries
            roomDesigns = ROOMS.map((roomDef, i) => {
              const saved = h.rooms[i];
              if (!saved || typeof saved !== 'object') return null;
              if (!Array.isArray(saved.items)) return null;
              // Cap room item count
              if (saved.items.length > GRID * GRID * 2) {
                lib.log(`Warning: Room ${i} has ${saved.items.length} items, capping`);
                saved.items = saved.items.slice(0, GRID * GRID * 2);
              }
              return saved;
            });

            // Validate currentRoom index
            if (
              typeof h.currentRoom === 'number' &&
              isFinite(h.currentRoom) &&
              h.currentRoom >= 0 &&
              h.currentRoom < ROOMS.length
            ) {
              currentRoom = Math.floor(h.currentRoom);
            } else {
              currentRoom = 0; // Default to first room if invalid
            }

            design = roomDesigns[currentRoom] || null;
          }

          // ===== LEGACY SUPPORT: older saves without house =====
          if (!design && savedState.current && typeof savedState.current === 'object') {
            if (Array.isArray(savedState.current.items)) {
              design = savedState.current;
            }
          }

          // Even older format: just items array at top level
          if (!design && Array.isArray(savedState.items)) {
            design = { items: savedState.items };
          }

          // ===== RESTORE SOUND PREFERENCE =====
          if (typeof savedState.muted === 'boolean') {
            muted = savedState.muted;
          }
        } else {
          // No saved state (new player) - will fall through to default
          lib.log('No saved game state found, starting fresh');
        }
      } catch (error) {
        lib.log(`Failed to load game state: ${error.message || error}`);
        // Continue with default - game still works without saved state
      }
    }

    // Ensure roomDesigns array is always the correct length (even if load failed)
    while (roomDesigns.length < ROOMS.length) roomDesigns.push(null);
    roomDesigns = roomDesigns.slice(0, ROOMS.length);

    // Ensure currentRoom is in valid range
    currentRoom = Math.max(0, Math.min(ROOMS.length - 1, currentRoom));

    // Fallback to creator's default items if no saved design
    if (!design && Array.isArray(config.defaultItems)) {
      design = { items: config.defaultItems };
    }

    // Apply the design (saved or default)
    if (design) {
      // Validate design structure before applying
      if (!Array.isArray(design.items)) {
        design.items = [];
      }

      // Cap item count one more time as final safety
      const maxItems = GRID * GRID * 2;
      if (design.items.length > maxItems) {
        lib.log(`Warning: Design has ${design.items.length} items, capping to ${maxItems}`);
        design.items = design.items.slice(0, maxItems);
      }

      if (design.room && typeof design.room === 'object') {
        if (
          design.room.roomSize &&
          typeof design.room.roomSize === 'number' &&
          isFinite(design.room.roomSize) &&
          design.room.roomSize !== GRID
        ) {
          GRID = Math.max(6, Math.min(10, Math.round(design.room.roomSize)));
          computeLayout();
          buildStars();
        }
        applyLook(
          {
            floor: design.room.floorType,
            pattern: design.room.wallPattern,
            wall: design.room.wallColor,
            time: design.room.timeOfDay,
          },
          false
        );
      }
      loadItems(design.items, false);
    } else if (mode === 'play') {
      applyLook(ROOMS[currentRoom].look, false);
    }
  }

  // ===================== BUTTONS =====================
  document.getElementById('btn-undo').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    doUndo();
  });
  document.getElementById('btn-redo').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    doRedo();
  });
  document.getElementById('btn-time').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    cycleTime();
  });
  document.getElementById('btn-tidy').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    if (!placedItems.length) surpriseMe();
    else tidyUp();
  });
  document.getElementById('btn-sound').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    setMuted(!muted, true);
    toast(muted ? '🔇 Sound off' : '🔊 Sound on');
  });
  document.getElementById('btn-house').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    renderHouseMap();
    document.getElementById('house-overlay').classList.add('visible');
  });
  document.getElementById('house-close').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    document.getElementById('house-overlay').classList.remove('visible');
  });
  document.getElementById('btn-vibe').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    const v = vibeInfo();
    toast('Vibe ' + v.score + ' · ' + v.tip);
  });
  document.getElementById('btn-zoom-in').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    zoomAt(cam.z * 1.45, 360, 560);
  });
  document.getElementById('btn-zoom-out').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    zoomAt(cam.z / 1.45, 360, 560);
  });
  document.getElementById('btn-shuffle').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    activeTab = 'picks';
    buildCatTabs();
    selectedPalette = null;
    refreshPalette();
    updateHint();
    playSound('rotate_item_sfx', 0.3);
    toast('New picks 🔀');
  });
  document.getElementById('btn-rotate').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (selectedItemUid) doRotate(selectedItemUid);
  });
  document.getElementById('btn-variant').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (selectedItemUid) doVariant(selectedItemUid);
  });
  document.getElementById('btn-duplicate').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (selectedItemUid) doDuplicate(selectedItemUid);
  });
  document.getElementById('btn-delete').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (selectedItemUid) doRemove(selectedItemUid);
  });
  document.getElementById('btn-clear').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (placedItems.length > 0)
      document.getElementById('confirm-overlay').classList.add('visible');
    else toast('The room is already empty');
  });
  document.getElementById('confirm-yes').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    document.getElementById('confirm-overlay').classList.remove('visible');
    doClear();
  });
  document.getElementById('confirm-no').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    document.getElementById('confirm-overlay').classList.remove('visible');
  });

  // ===================== GAME PARAMETERS =====================
  lib.showGameParameters({
    name: 'Room Settings',
    params: {
      Floor: {
        key: 'room.floorType',
        type: 'dropdown',
        options: Object.keys(FLOORS).map((k) => ({ label: FLOORS[k].label, value: k })),
        onChange: (v) => {
          if (mode === 'edit' && config.room) config.room.floorType = v;
          floorType = FLOORS[v] ? v : 'wood';
          buildFloorTex();
          wake();
        },
      },
      Wallpaper: {
        key: 'room.wallPattern',
        type: 'dropdown',
        options: Object.keys(WALLPAPERS).map((k) => ({
          label: WALLPAPERS[k].label,
          value: k,
        })),
        onChange: (v) => {
          if (mode === 'edit' && config.room) config.room.wallPattern = v;
          wallPattern = WALLPAPERS[v] ? v : 'plain';
          buildWallTex();
          wake();
        },
      },
      'Wall Colour': {
        key: 'room.wallColor',
        type: 'dropdown',
        options: [
          { label: 'Blush', value: 'blush' },
          { label: 'Rose', value: 'rose' },
          { label: 'Magenta', value: 'magenta' },
          { label: 'Lavender', value: 'lavender' },
          { label: 'Mint', value: 'mint' },
          { label: 'Cream', value: 'cream' },
        ],
        onChange: (v) => {
          if (mode === 'edit' && config.room) config.room.wallColor = v;
          wallColor = WALL_TINTS[v] ? v : 'blush';
          buildWallTex();
          wake();
        },
      },
      'Time of Day': {
        key: 'room.timeOfDay',
        type: 'dropdown',
        options: [
          { label: 'Day', value: 'day' },
          { label: 'Dusk', value: 'dusk' },
          { label: 'Night', value: 'night' },
        ],
        onChange: (v) => {
          if (mode === 'edit' && config.room) config.room.timeOfDay = v;
          timeOfDay = TIMES[v] ? v : 'day';
          updateTimeButton();
          noteLook();
          wake();
        },
      },
      'Room Size': {
        key: 'room.roomSize',
        type: 'slider',
        min: 6,
        max: 10,
        step: 1,
        onChange: (v) => {
          if (mode === 'edit' && config.room) config.room.roomSize = v;
          resizeRoom(v);
        },
      },
      'Music Volume': {
        key: 'room.musicVolume',
        type: 'slider',
        min: 0,
        max: 100,
        step: 5,
        onChange: (v) => {
          if (mode === 'edit' && config.room) config.room.musicVolume = v;
          if (musicGain) musicGain.gain.value = muted ? 0 : v / 100;
          updateAmbience();
        },
      },
      'Show Grid': {
        key: 'room.gridVisible',
        type: 'checkbox',
        onChange: (v) => {
          if (mode === 'edit' && config.room) config.room.gridVisible = v;
          gridVisible = !!v;
          wake();
        },
      },
    },
  });

  // ===================== JUICE + RETENTION LAYER (JX) =====================
  // synth SFX, procedural BGM fallback, pooled FX canvas, combo streak,
  // designer level, daily streak, rotating session event, golden visitors,
  // Dream Star infinite heart sink. Everything is try/catch-guarded.
  const JX = (function () {
    const T = (s) => window.I18N.tr(s);
    const gw = document.getElementById('game-world');
    const EVENTS = [
      {
        id: 'fever',
        name: 'Combo Fever',
        desc: 'Chain placements for double combo hearts',
        ic: '🔥',
      },
      {
        id: 'golden',
        name: 'Golden Hour Guests',
        desc: 'Golden visitors bring triple hearts',
        ic: '🌟',
      },
      {
        id: 'sparkle',
        name: 'Sparkle Day',
        desc: 'Double XP for everything you do',
        ic: '✨',
      },
      { id: 'rain', name: 'Heart Rain', desc: 'Visitors give +50% hearts', ic: '💗' },
    ];
    let st = {
      xp: 0,
      lvl: 1,
      star: 0,
      streak: 0,
      lastDay: '',
      lastEvent: -1,
      best: 0,
      comboDay: '',
      comboHearts: 0,
      stars: 0,
      ms: 0,
      parcelDay: 0,
    };
    let lastStars = 0;
    let ev = EVENTS[0];
    let combo = 0,
      lastPlace = 0,
      pendingGolden = false;

    // ---------- save ----------
    function state() {
      return Object.assign({}, st);
    }
    function restore(s) {
      if (!s || typeof s !== 'object') return;
      const num = (v, d, lo, hi) =>
        typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : d;
      st.xp = num(s.xp, 0, 0, 1e9);
      st.lvl = num(s.lvl, 1, 1, 999);
      st.star = num(s.star, 0, 0, 999);
      st.streak = num(s.streak, 0, 0, 9999);
      st.best = num(s.best, 0, 0, 999);
      st.lastEvent = num(s.lastEvent, -1, -1, EVENTS.length - 1);
      st.comboHearts = num(s.comboHearts, 0, 0, 9999);
      st.stars = num(s.stars, 0, 0, 1e6);
      st.ms = num(s.ms, 0, 0, 1e5);
      st.parcelDay = num(s.parcelDay, 0, 0, 1e7);
      st.lastDay = typeof s.lastDay === 'string' ? s.lastDay.slice(0, 12) : '';
      st.comboDay = typeof s.comboDay === 'string' ? s.comboDay.slice(0, 12) : '';
    }

    // ---------- audio ----------
    let sfxBus = null,
      noiseBuf = null;
    function bus() {
      if (!audioCtx) return null;
      if (!sfxBus) {
        try {
          sfxBus = audioCtx.createGain();
          sfxBus.gain.value = 0.9;
          sfxBus.connect(audioCtx.destination);
          const n = audioCtx.sampleRate * 0.5;
          noiseBuf = audioCtx.createBuffer(1, n, audioCtx.sampleRate);
          const d = noiseBuf.getChannelData(0);
          for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        } catch (e) {
          sfxBus = null;
        }
      }
      return sfxBus;
    }
    function tone(f, t0, dur, type, vol, f2, dest) {
      const c = audioCtx,
        o = c.createOscillator(),
        g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f, t0);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur * 0.8);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(dest || sfxBus);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    }
    function noise(t0, dur, vol, freq, q) {
      const c = audioCtx,
        s = c.createBufferSource(),
        f = c.createBiquadFilter(),
        g = c.createGain();
      s.buffer = noiseBuf;
      f.type = 'bandpass';
      f.frequency.setValueAtTime(freq || 1800, t0);
      f.frequency.exponentialRampToValueAtTime((freq || 1800) * 0.35, t0 + dur);
      f.Q.value = q || 0.9;
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f);
      f.connect(g);
      g.connect(sfxBus);
      s.start(t0);
      s.stop(t0 + dur + 0.02);
    }
    const PENTA = [0, 2, 4, 7, 9];
    const note = (i, base) =>
      (base || 523.25) *
      Math.pow(2, (Math.floor(i / 5) * 12 + PENTA[((i % 5) + 5) % 5]) / 12);
    function duck(amount, secs) {
      try {
        if (!musicGain || muted) return;
        const v = rget('musicVolume', 70) / 100,
          t = audioCtx.currentTime;
        musicGain.gain.cancelScheduledValues(t);
        musicGain.gain.setValueAtTime(v * amount, t + 0.02);
        musicGain.gain.linearRampToValueAtTime(v, t + secs);
      } catch (e) {}
    }
    const SFX = {
      tick() {
        const t = audioCtx.currentTime;
        tone(1500, t, 0.045, 'sine', 0.05);
      },
      pop(p) {
        const t = audioCtx.currentTime,
          m = p || 1;
        tone(420 * m, t, 0.16, 'triangle', 0.22, 820 * m);
        tone(1260 * m, t + 0.03, 0.09, 'sine', 0.06);
        noise(t, 0.05, 0.08, 3200);
      },
      combo(n) {
        const t = audioCtx.currentTime,
          k = Math.min(n, 9);
        for (let i = 0; i < 3; i++)
          tone(note(k + i * 2, 659.25), t + i * 0.055, 0.22, 'sine', 0.09);
      },
      chime(i) {
        const t = audioCtx.currentTime;
        tone(note(i || 0, 1046.5), t, 0.28, 'sine', 0.07);
        tone(note((i || 0) + 2, 1046.5), t + 0.02, 0.2, 'triangle', 0.03);
      },
      coin() {
        const t = audioCtx.currentTime;
        tone(988, t, 0.08, 'square', 0.06);
        tone(1319, t + 0.07, 0.22, 'square', 0.06);
      },
      whoosh() {
        const t = audioCtx.currentTime;
        noise(t, 0.22, 0.12, 900, 0.6);
      },
      poof() {
        const t = audioCtx.currentTime;
        noise(t, 0.28, 0.16, 700, 0.5);
        tone(260, t, 0.18, 'sine', 0.08, 120);
      },
      happy() {
        const t = audioCtx.currentTime;
        [0, 2, 4, 5].forEach((k, i) =>
          tone(note(k, 783.99), t + i * 0.09, 0.35, 'triangle', 0.09)
        );
        duck(0.45, 1.2);
      },
      fanfare() {
        const t = audioCtx.currentTime;
        [0, 2, 4, 5, 7].forEach((k, i) =>
          tone(note(k, 523.25), t + i * 0.085, 0.3, 'square', 0.045)
        );
        [0, 2, 4].forEach((k) => tone(note(k + 5, 523.25), t + 0.5, 1.1, 'triangle', 0.07));
        noise(t + 0.5, 0.6, 0.05, 6000, 0.4);
        duck(0.3, 2.0);
      },
      flash() {
        const t = audioCtx.currentTime;
        noise(t, 0.12, 0.2, 5000, 0.7);
        tone(2200, t, 0.08, 'sine', 0.04);
      },
    };
    let lastSfx = {};
    function sfx(name, arg) {
      try {
        if (muted || !audioCtx || !bus()) return;
        const now = performance.now();
        if (name !== 'combo' && lastSfx[name] && now - lastSfx[name] < 40) return;
        lastSfx[name] = now;
        SFX[name](arg);
      } catch (e) {}
    }

    // procedural music box — only used when the ambient_music asset is missing
    const PROG = [
      [0, 4, 7],
      [9, 12, 16],
      [5, 9, 12],
      [7, 11, 14],
    ];
    let procOn = false,
      procNext = 0,
      procStep = 0,
      procTimer = null;
    function startProcMusic() {
      if (procOn || !audioCtx || !musicGain) return;
      procOn = true;
      procNext = audioCtx.currentTime + 0.2;
      procTimer = setInterval(() => {
        try {
          if (!audioCtx || audioCtx.state !== 'running') return;
          const beat = 60 / 84 / 2;
          while (procNext < audioCtx.currentTime + 0.6) {
            const ch = PROG[Math.floor(procStep / 8) % 4];
            const s = procStep % 8;
            const pitch = ch[[0, 1, 2, 1, 2, 1, 0, 2][s]] + (s === 4 ? 12 : 0);
            const f = 523.25 * Math.pow(2, pitch / 12);
            tone(f, procNext, 0.9, 'triangle', 0.05, null, musicGain);
            tone(f * 2, procNext + 0.012, 0.5, 'sine', 0.015, null, musicGain);
            if (s === 0) tone(f / 4, procNext, 1.6, 'sine', 0.05, null, musicGain);
            procNext += beat;
            procStep++;
          }
        } catch (e) {}
      }, 200);
    }

    // ---------- FX canvas ----------
    const fx = document.createElement('canvas');
    fx.width = 720;
    fx.height = 1280;
    fx.id = 'fx-canvas';
    gw.appendChild(fx);
    const fc = fx.getContext('2d');
    const MAXP = 320;
    const parts = [];
    function sprite(draw, s) {
      const c = document.createElement('canvas');
      c.width = c.height = s;
      draw(c.getContext('2d'), s);
      return c;
    }
    const SPR = {
      heart: sprite((c, s) => {
        c.fillStyle = '#FF4F9A';
        c.beginPath();
        const x = s / 2,
          y = s * 0.32,
          r = s * 0.24;
        c.moveTo(x, s * 0.88);
        c.bezierCurveTo(x - s * 0.62, y + s * 0.18, x - r * 1.4, y - r * 1.3, x, y);
        c.bezierCurveTo(x + r * 1.4, y - r * 1.3, x + s * 0.62, y + s * 0.18, x, s * 0.88);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.7)';
        c.beginPath();
        c.ellipse(x - s * 0.17, y + s * 0.02, s * 0.07, s * 0.11, -0.6, 0, Math.PI * 2);
        c.fill();
      }, 48),
      glow: sprite((c, s) => {
        const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.25, 'rgba(255,220,240,0.85)');
        g.addColorStop(1, 'rgba(255,150,200,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, s, s);
      }, 64),
      star: sprite((c, s) => {
        c.translate(s / 2, s / 2);
        c.fillStyle = '#FFE27A';
        c.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 ? s * 0.14 : s * 0.48,
            a = (i * Math.PI) / 4;
          c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.closePath();
        c.fill();
      }, 40),
    };
    const CONF = ['#FF69B4', '#FFB6C1', '#FFD36E', '#B8E4FF', '#C9B6FF', '#9EE6C8'];
    let fxRaf = 0,
      fxLast = 0,
      shakeT = 0,
      shakeAmp = 0,
      flashA = 0;
    function add(p) {
      if (parts.length >= MAXP) parts.shift();
      parts.push(p);
      kick();
    }
    function kick() {
      if (!fxRaf) {
        fxLast = performance.now();
        fxRaf = requestAnimationFrame(fxLoop);
      }
    }
    function chipXY() {
      try {
        const g = gw.getBoundingClientRect(),
          r = document.getElementById('btn-album').getBoundingClientRect();
        const k = 720 / (g.width || 720);
        return {
          x: (r.left - g.left + r.width * 0.3) * k,
          y: (r.top - g.top + r.height / 2) * (1280 / (g.height || 1280)),
        };
      } catch (e) {
        return { x: 610, y: 112 };
      }
    }
    function fxLoop(now) {
      fxRaf = 0;
      try {
        const dt = Math.min(0.05, (now - fxLast) / 1000);
        fxLast = now;
        fc.setTransform(1, 0, 0, 1, 0, 0);
        fc.clearRect(0, 0, 720, 1280);
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          p.t += dt;
          const k = p.t / p.life;
          if (k >= 1) {
            if (p.onEnd) p.onEnd();
            parts.splice(i, 1);
            continue;
          }
          if (p.type === 'fly') {
            const e = k * k * (3 - 2 * k);
            const x = (1 - e) * (1 - e) * p.x + 2 * (1 - e) * e * p.cx + e * e * p.tx;
            const y = (1 - e) * (1 - e) * p.y + 2 * (1 - e) * e * p.cy + e * e * p.ty;
            const s = p.s * (1 + Math.sin(k * Math.PI) * 0.5);
            fc.globalAlpha = 1;
            fc.drawImage(SPR.heart, x - s / 2, y - s / 2, s, s);
            continue;
          }
          p.vy += (p.g || 0) * dt;
          p.vx *= p.drag || 1;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot = (p.rot || 0) + (p.vr || 0) * dt;
          const a = p.fade === false ? 1 : 1 - k * k;
          fc.globalAlpha = Math.max(0, a);
          if (p.type === 'conf') {
            fc.save();
            fc.translate(p.x, p.y);
            fc.rotate(p.rot);
            fc.scale(1, Math.cos(p.t * p.flip));
            fc.fillStyle = p.c;
            fc.fillRect(-p.s / 2, -p.s * 0.3, p.s, p.s * 0.6);
            fc.restore();
          } else if (p.type === 'ring') {
            const r = p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - k, 3));
            fc.strokeStyle = p.c;
            fc.lineWidth = p.w * (1 - k) + 0.5;
            fc.beginPath();
            fc.arc(p.x, p.y, r, 0, Math.PI * 2);
            fc.stroke();
          } else if (p.type === 'glow') {
            const s = p.s * (0.6 + k * 0.8);
            fc.globalCompositeOperation = 'lighter';
            fc.drawImage(SPR.glow, p.x - s / 2, p.y - s / 2, s, s);
            fc.globalCompositeOperation = 'source-over';
          } else if (p.type === 'star') {
            const s = p.s * (1 - k * 0.5);
            fc.save();
            fc.translate(p.x, p.y);
            fc.rotate(p.rot);
            fc.drawImage(SPR.star, -s / 2, -s / 2, s, s);
            fc.restore();
          } else if (p.type === 'heart') {
            const s = p.s * (k < 0.15 ? k / 0.15 : 1);
            fc.drawImage(SPR.heart, p.x - s / 2, p.y - s / 2, s, s);
          } else if (p.type === 'text') {
            const pop =
              k < 0.18 ? 0.6 + (k / 0.18) * 0.55 : 1.15 - Math.min(0.15, (k - 0.18) * 0.6);
            fc.save();
            fc.translate(p.x, p.y);
            fc.scale(pop, pop);
            fc.font = '700 ' + p.s + "px Fredoka, 'Baloo 2', 'Baloo Bhaijaan 2', sans-serif";
            fc.textAlign = 'center';
            fc.textBaseline = 'middle';
            fc.lineJoin = 'round';
            fc.lineWidth = 7;
            fc.strokeStyle = '#ffffff';
            fc.strokeText(p.txt, 0, 0);
            fc.fillStyle = p.c;
            fc.fillText(p.txt, 0, 0);
            fc.restore();
          }
        }
        fc.globalAlpha = 1;
        if (flashA > 0) {
          fc.fillStyle = 'rgba(255,255,255,' + flashA.toFixed(3) + ')';
          fc.fillRect(0, 0, 720, 1280);
          flashA = Math.max(0, flashA - dt * 3.2);
        }
        if (shakeT > 0) {
          shakeT = Math.max(0, shakeT - dt);
          const a = shakeAmp * (shakeT / 0.45);
          const dx = ((Math.random() - 0.5) * a).toFixed(1);
          const dy = ((Math.random() - 0.5) * a).toFixed(1);
          const tr = shakeT > 0 ? 'translate(' + dx + 'px,' + dy + 'px)' : '';
          // Keep the FX layer locked to the scene during camera shake.
          canvas.style.transform = tr;
          fx.style.transform = tr;
        }
      } catch (e) {
        parts.length = 0;
        reportError('fx', e);
      }
      if (parts.length || flashA > 0 || shakeT > 0) fxRaf = requestAnimationFrame(fxLoop);
      else fc.clearRect(0, 0, 720, 1280);
    }
    const R = Math.random;
    function ring(x, y, c, r1) {
      add({
        type: 'ring',
        x,
        y,
        t: 0,
        life: 0.5,
        r0: 8,
        r1: r1 || 70,
        w: 7,
        c: c || 'rgba(255,105,180,0.9)',
        vx: 0,
        vy: 0,
      });
    }
    function sparks(x, y, n) {
      for (let i = 0; i < n; i++) {
        const a = R() * Math.PI * 2,
          sp = 90 + R() * 220;
        add({
          type: 'star',
          x,
          y,
          t: 0,
          life: 0.55 + R() * 0.35,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 60,
          g: 380,
          drag: 0.97,
          s: 12 + R() * 14,
          vr: (R() - 0.5) * 10,
        });
      }
      add({ type: 'glow', x, y, t: 0, life: 0.45, s: 150, vx: 0, vy: 0 });
    }
    function confetti(x, y, n, spread) {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (R() - 0.5) * (spread || 2.4),
          sp = 380 + R() * 520;
        add({
          type: 'conf',
          x: x + (R() - 0.5) * 30,
          y,
          t: 0,
          life: 1.4 + R() * 0.9,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          g: 900,
          drag: 0.985,
          s: 10 + R() * 10,
          c: CONF[(R() * CONF.length) | 0],
          rot: R() * 6,
          vr: (R() - 0.5) * 14,
          flip: 6 + R() * 10,
        });
      }
    }
    function floatText(x, y, txt, c, s) {
      add({
        type: 'text',
        x,
        y,
        t: 0,
        life: 1.1,
        vx: 0,
        vy: -70,
        s: s || 34,
        txt: txt,
        c: c || '#FF3E8F',
        fade: true,
      });
    }
    function flyHearts(x, y, n) {
      const t = chipXY();
      n = Math.min(10, n);
      for (let i = 0; i < n; i++) {
        const last = i === n - 1;
        add({
          type: 'fly',
          x: x + (R() - 0.5) * 50,
          y: y + (R() - 0.5) * 30,
          cx: x + (R() - 0.5) * 260,
          cy: Math.min(y, t.y) - 80 - R() * 120,
          tx: t.x,
          ty: t.y,
          t: -i * 0.06,
          life: 0.75 + R() * 0.2,
          s: 26 + R() * 10,
          onEnd: () => {
            bumpChip();
            sfx('chime', i);
            if (last) sfx('chime', 5);
          },
        });
      }
    }
    function bumpChip() {
      const b = document.getElementById('btn-album');
      if (!b) return;
      b.classList.remove('bump');
      void b.offsetWidth;
      b.classList.add('bump');
    }
    function shake(amp) {
      shakeAmp = amp;
      shakeT = 0.45;
      kick();
    }

    // ---------- level / xp ----------
    const need = xpNeed;
    // ---------- star-rated orders + milestones ----------
    const MS_EVERY = 6;
    function starsUI() {
      const c = document.getElementById('star-count');
      if (c)
        c.textContent =
          '★ ' + st.stars + ' · ' + (MS_EVERY - (st.stars % MS_EVERY)) + ' → 🎁';
    }
    function rateStars() {
      let vs = 0;
      try {
        vs = vibeInfo().score;
      } catch (e) {}
      lastStars = starsFromVibe(vs);
      if (mode !== 'play') return lastStars;
      st.stars += lastStars;
      const reach = Math.floor(st.stars / MS_EVERY);
      if (reach > st.ms) {
        st.ms = reach;
        setTimeout(milestone, 1800);
      }
      starsUI();
      return lastStars;
    }
    function openParcel() {
      try {
        st.parcelDay = 0;
        buzz('milestone');
        const locked = CATALOG.filter((d) => d.price && !isUnlocked(d)).sort(
          (a, b) => a.price - b.price
        );
        let sub;
        if (locked.length) {
          const d = locked[0];
          unlocked.push(d.id);
          clearCardCache();
          refreshPalette();
          buildCatTabs();
          sub = T('Unlocked') + ' ' + d.name;
        } else {
          hearts += 25;
          updateHeartsUI();
          refreshPriceUI();
          sub = '+25 ♡';
        }
        banner('📦 ' + T('Your parcel arrived!'), sub, 3200);
        confetti(360, 900, 70, 2);
        flyHearts(360, 640, 6);
        sfx('fanfare');
        scheduleSave();
      } catch (e) {
        reportError('parcel', e);
      }
    }
    function milestone() {
      try {
        buzz('milestone');
        const locked = CATALOG.filter((d) => d.price && !isUnlocked(d)).sort(
          (a, b) => a.price - b.price
        );
        let sub;
        if (locked.length) {
          const d = locked[0];
          unlocked.push(d.id);
          clearCardCache();
          refreshPalette();
          buildCatTabs();
          sub = 'Unlocked ' + d.name;
        } else {
          hearts += 25;
          updateHeartsUI();
          sub = '+25 ♡';
        }
        banner('🎁 ' + T('Star milestone!'), T(sub), 3000);
        confetti(360, 1300, 80, 1.4);
        sfx('fanfare');
        shake(4);
        checkStickers();
        scheduleSave();
      } catch (e) {
        reportError('milestone', e);
      }
    }
    function xpUI() {
      starsUI();
      const f = document.getElementById('xp-fill'),
        l = document.getElementById('xp-lvl');
      if (f) f.style.width = Math.min(100, (st.xp / need(st.lvl)) * 100).toFixed(1) + '%';
      if (l) l.textContent = 'Lv ' + st.lvl;
    }
    function addXP(n) {
      if (mode !== 'play') return;
      const r = applyXP(st.lvl, st.xp, n * (ev.id === 'sparkle' ? 2 : 1));
      st.lvl = r.lvl;
      st.xp = r.xp;
      const ups = r.ups;
      xpUI();
      if (ups) levelUp();
    }
    function levelUp() {
      const reward = levelReward(st.lvl);
      setTimeout(() => {
        buzz('levelup');
        banner(
          '🎉 ' + T('Level {0}!').replace('{0}', st.lvl),
          T('Designer Level') + ' · +' + reward + ' ♡'
        );
        confetti(360, 1300, 70, 1.3);
        confetti(120, 1300, 30, 0.9);
        confetti(600, 1300, 30, 0.9);
        shake(6);
        sfx('fanfare');
        hearts += reward;
        flyHearts(360, 640, 8);
        updateHeartsUI();
        refreshPriceUI();
        applyFeatureGates(st.lvl, true);
        scheduleSave();
      }, 350);
    }
    // banner (DOM) with pop-in; one at a time
    const bn = document.createElement('div');
    bn.className = 'jx-banner';
    bn.innerHTML = '<div class="jx-b1"></div><div class="jx-b2"></div>';
    gw.appendChild(bn);
    let bnTimer = null;
    function banner(a, b, ms) {
      bn.querySelector('.jx-b1').textContent = a;
      bn.querySelector('.jx-b2').textContent = b || '';
      bn.classList.remove('on');
      void bn.offsetWidth;
      bn.classList.add('on');
      clearTimeout(bnTimer);
      bnTimer = setTimeout(() => bn.classList.remove('on'), ms || 2600);
    }

    // ---------- hooks called by the game ----------
    function todayKey(off) {
      return dayKey(Date.now(), off || 0);
    }
    function onPlace(x, y, def) {
      const now = performance.now();
      const win = ev.id === 'fever' ? 5000 : 3500;
      combo = now - lastPlace < win ? combo + 1 : 1;
      lastPlace = now;
      ring(x, y);
      sparks(x, y, 7 + Math.min(combo, 6) * 2);
      sfx('pop', placePitch(def, combo));
      buzz(combo >= 3 ? 'combo' : 'place', { def, combo });
      addXP(2);
      if (combo >= 2 && mode === 'play') {
        if (st.comboDay !== todayKey()) {
          st.comboDay = todayKey();
          st.comboHearts = 0;
        }
        const bonus = comboBonus(combo, ev.id === 'fever', st.comboHearts);
        st.comboHearts += bonus;
        if (combo > st.best) st.best = combo;
        floatText(
          x,
          y - 60,
          T('Combo x{0}!').replace('{0}', combo) + (bonus ? '  +' + bonus + '♡' : ''),
          combo >= 5 ? '#FF8A00' : '#FF3E8F',
          30 + Math.min(combo, 8) * 2
        );
        sfx('combo', combo);
        if (combo >= 5) shake(3);
        if (bonus) {
          hearts += bonus;
          flyHearts(x, y - 40, Math.min(6, bonus + 1));
          updateHeartsUI();
          refreshPriceUI();
        }
      }
    }
    function onDelete(x, y) {
      sfx('poof');
      if (x !== undefined) {
        for (let i = 0; i < 10; i++) {
          const a = R() * Math.PI * 2,
            sp = 40 + R() * 90;
          add({
            type: 'glow',
            x: x + Math.cos(a) * 10,
            y: y + Math.sin(a) * 10,
            t: 0,
            life: 0.5 + R() * 0.3,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 40,
            s: 50 + R() * 40,
          });
        }
      }
    }
    function boostHearts(n) {
      let m = 1 + st.star * 0.1;
      if (ev.id === 'rain') m += 0.5;
      if (pendingGolden) m *= 3;
      return Math.max(1, Math.round(n * m));
    }
    function rollGolden() {
      pendingGolden = mode === 'play' && R() < (ev.id === 'golden' ? 0.35 : 0.08);
      const c = document.getElementById('visitor-card');
      if (c) c.classList.toggle('golden', pendingGolden);
      return pendingGolden;
    }
    function onVisitorHappy(x, y, gained) {
      const ns = Math.max(1, lastStars || 1);
      for (let i = 0; i < 3; i++) {
        const got = i < ns;
        setTimeout(
          () => {
            add({
              type: 'text',
              x: x - 70 + i * 70,
              y: y - 150,
              t: 0,
              life: 1.6,
              vx: 0,
              vy: -20,
              s: got ? 64 : 46,
              txt: got ? '★' : '☆',
              c: got ? '#FFB400' : '#E7C7D6',
              fade: true,
            });
            if (got) {
              buzz('star', { i });
              sparks(x - 70 + i * 70, y - 150, 8);
              sfx('chime', 4 + i * 2);
            }
          },
          180 + i * 220
        );
      }
      buzz('visitor', { golden: pendingGolden });
      confetti(x, y, pendingGolden ? 90 : 25 + ns * 20, 2.2);
      sparks(x, y, 14);
      ring(x, y, pendingGolden ? 'rgba(255,200,60,0.95)' : null, 150);
      sfx(pendingGolden ? 'fanfare' : 'happy');
      flyHearts(x, y, 4 + Math.min(6, (gained / 3) | 0));
      floatText(x, y - 90, '+' + gained + ' ♡', pendingGolden ? '#E0A100' : '#FF3E8F', 44);
      if (pendingGolden) shake(5);
      pendingGolden = false;
      addXP(15);
      if (mode === 'play' && prog.tutorialDone && shouldScheduleParcel(st.parcelDay)) {
        st.parcelDay = localDay() + 1;
        setTimeout(
          () => banner('📦 ' + T('A surprise parcel arrives tomorrow!'), T('Come back to open it'), 3000),
          3400
        );
        scheduleSave();
      }
    }
    function onSticker() {
      buzz('sticker');
      confetti(360, 1300, 60, 1.2);
      sfx('fanfare');
      addXP(10);
    }
    function onDaily() {
      buzz('daily');
      confetti(360, 900, 50, 2);
      sfx('happy');
      addXP(20);
    }
    function onPhoto() {
      buzz('photo');
      flashA = 0.85;
      kick();
      sfx('flash');
      addXP(5);
    }
    function onBuy() {
      buzz('buy');
      sfx('coin');
      sparks(360, 800, 16);
      addXP(4);
    }
    function onUI() {
      buzz('ui');
      sfx('tick');
    }

    // ---------- Dream Star sink ----------
    const starCost = () => starCostFor(st.star);
    function starUI() {
      const l = document.getElementById('star-lvl'),
        d = document.getElementById('star-desc'),
        b = document.getElementById('star-buy');
      const s = document.getElementById('streak-line'),
        e = document.getElementById('event-line');
      if (l) l.textContent = '⭐ Dream Star Lv ' + st.star;
      if (d)
        d.textContent = '+' + st.star * 10 + '% hearts from visitors · Best combo ' + st.best;
      if (b) {
        b.textContent = 'Upgrade ♡ ' + starCost();
        b.classList.toggle('off', hearts < starCost());
      }
      if (s) s.textContent = '🔥 ' + st.streak + '-day streak';
      if (e) e.textContent = ev.ic + ' ' + ev.name + ' · ' + ev.desc;
    }
    function buyStar() {
      const c = starCost();
      if (hearts < c) {
        toast('♡ ' + (c - hearts) + ' more hearts — welcome a visitor 💌');
        buzz('poor');
        sfx('tick');
        return;
      }
      hearts -= c;
      st.star++;
      updateHeartsUI();
      refreshPriceUI();
      starUI();
      sfx('fanfare');
      confetti(360, 900, 50, 2.4);
      banner(
        '⭐ ' + T('Dream Star Lv {0}').replace('{0}', st.star),
        '+' + st.star * 10 + '% ' + T('hearts from visitors')
      );
      addXP(6);
      scheduleSave();
    }

    // ---------- session start: event rotation + daily streak ----------
    function start() {
      if (mode !== 'play') return;
      let ei = Math.floor(R() * EVENTS.length);
      if (ei === st.lastEvent)
        ei = (ei + 1 + Math.floor(R() * (EVENTS.length - 1))) % EVENTS.length;
      st.lastEvent = ei;
      ev = EVENTS[ei];
      const today = todayKey();
      let streakMsg = null;
      if (st.lastDay !== today) {
        const sk = nextStreak(st.lastDay, st.streak, Date.now());
        st.streak = sk.streak;
        st.lastDay = sk.today;
        const bonus = sk.bonus;
        hearts += bonus;
        streakMsg =
          '🔥 ' + T('{0}-day streak').replace('{0}', st.streak) + ' · +' + bonus + ' ♡';
      }
      xpUI();
      starUI();
      setTimeout(() => {
        banner(
          ev.ic + ' ' + T("Today's event: {0}").replace('{0}', T(ev.name)),
          T(ev.desc),
          3400
        );
        sfx('chime', 3);
      }, 1500);
      if (parcelReady(st.parcelDay, localDay())) setTimeout(openParcel, streakMsg ? 8400 : 5200);
      if (streakMsg)
        setTimeout(() => {
          banner(streakMsg, T('Come back tomorrow for more'), 2600);
          flyHearts(360, 640, 6);
          updateHeartsUI();
          refreshPriceUI();
        }, 5200);
      scheduleSave();
    }
    return {
      state,
      restore,
      start,
      onPlace,
      onDelete,
      onVisitorHappy,
      onSticker,
      onDaily,
      onPhoto,
      onBuy,
      onUI,
      boostHearts,
      rollGolden,
      rateStars,
      starUI,
      buyStar,
      xpUI,
      startProcMusic,
      sfx,
    };
  })();
  document.getElementById('star-buy').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    JX.buyStar();
  });
  // soft UI tick on every button press (capture so it never blocks game handlers)
  document.addEventListener(
    'pointerdown',
    (e) => {
      try {
        if (e.target && e.target.closest && e.target.closest('button')) JX.onUI();
      } catch (_) {}
    },
    { capture: true, passive: true }
  );

  // ===================== LANGUAGE MODAL =====================
  document.getElementById('btn-lang').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    document.getElementById('lang-overlay').classList.add('visible');
  });
  document.getElementById('lang-close').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    document.getElementById('lang-overlay').classList.remove('visible');
  });

  // ===================== LIFECYCLE GUARDS =====================
  // release every held pointer when the page loses focus, so a drag can never stick
  function forceUp() {
    try {
      const ids = Array.from(ptrs.keys());
      if (!ids.length) ids.push(1);
      ids.forEach((id) => {
        let ev;
        try {
          ev = new PointerEvent('pointercancel', { bubbles: true, pointerId: id });
        } catch (_) {
          ev = new Event('pointercancel', { bubbles: true });
        }
        canvas.dispatchEvent(ev);
      });
      ptrs.clear();
      pinch = null;
      pendingMove = null;
    } catch (e) {
      reportError('forceUp', e);
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      forceUp();
      if (saveDirty) {
        saveDirty = false;
        persistNow();
      }
      try {
        if (audioCtx && audioCtx.state === 'running') audioCtx.suspend();
      } catch (e) {}
    } else {
      lastFrame = performance.now();
      try {
        if (audioReady && audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      } catch (e) {}
      if (typeof wake === 'function') wake();
    }
  });
  window.addEventListener('blur', forceUp);
  window.addEventListener('pagehide', () => {
    if (saveDirty) {
      saveDirty = false;
      persistNow();
    }
  });

  // ===================== INIT =====================
  let initialLoadSettled = false;
  const initialLoadPromise = Promise.resolve(loadInitial())
    .catch((e) => {
      lib.log('Initial state load failed: ' + (e && e.message ? e.message : e));
    })
    .finally(() => {
      initialLoadSettled = true;
    });
  let initialLoadTimedOut = false;
  await Promise.race([
    initialLoadPromise,
    loadSleep(8000).then(() => {
      if (initialLoadSettled) return;
      initialLoadTimedOut = true;
      stateLoadCancelled = true;
      lib.log('Initial state load timed out; starting with a safe default.');
    }),
  ]);
  if (initialLoadTimedOut) initialLoadPromise.catch(() => {});
  bumpLoad();
  await nextFrame();
  window.I18N.onChange(() => {
    scheduleSave();
    wake();
  });
  updateTimeButton();
  noteLook();
  setMuted(muted, false);
  updateHouseBtn();
  if (mode === 'edit') {
    document.getElementById('btn-house').style.display = 'none';
    document.getElementById('btn-album').style.display = 'none';
  }
  buildCatTabs();
  refreshPalette();
  updateHeartsUI();
  updateAlbumBadge();
  updateVibeUI();
  updateZoomUI();
  if (mode === 'play') checkStickers();
  updateHint();
  updateHistoryButtons();
  renderSlots();
  uiReady = true;
  bumpLoad();
  await nextFrame();
  // warm every cache the first interactive frames will touch while the loading
  // screen is still up, so the handoff into gameplay is completely smooth
  Object.keys(TIMES).forEach((k) => {
    const t = TIMES[k];
    if (!skyGrads[k]) {
      const g = mainCtx.createLinearGradient(0, 0, 0, 1280);
      g.addColorStop(0, t.sky[0]);
      g.addColorStop(0.45, t.sky[1]);
      g.addColorStop(1, t.sky[2]);
      skyGrads[k] = g;
    }
  });
  CATALOG.forEach((d) => {
    if (d.light) glowSprite(d.lightColor || [255, 225, 180]);
  });
  bumpLoad();
  await nextFrame();
  try {
    bakeRoom(1);
  } catch (e) {
    reportError('bake', e);
  }
  bumpLoad();
  await nextFrame();
  try {
    render(0);
  } catch (e) {
    ctx = mainCtx;
    reportError('first-render', e);
  }
  bumpLoad();
  hideLoadScreen();
  try {
    applyFeatureGates(mode === 'play' ? JX.state().lvl : 99, false);
    JX.start();
    window.__ftState = () => 'play'; // tanpa layar judul: langsung ke editor (QA firsttap)
  } catch (e) {
    reportError('jx-start', e);
  }
  wake();
  // Finish optional downloads in small batches. A slow shop sprite or sound
  // decode can never hold the player at the loading screen or cause a burst.
  function streamOptionalImages() {
    let at = 0;
    const pump = () => {
      if (at >= OPTIONAL_IMAGE_IDS.length) return;
      const batch = OPTIONAL_IMAGE_IDS.slice(at, at + 2);
      at += batch.length;
      Promise.all(batch.map((id) => loadImage(id))).then(() => setTimeout(pump, 0));
    };
    setTimeout(pump, 120);
  }
  streamOptionalImages();
  beginAudioPreload();
  // a brand new player gets welcomed almost immediately
  if (mode === 'play' && !prog.tutorialDone && (prog.placedEver || 0) < 1) {
    ftueWaiting = true;
    visitorTimer = 1e9;
    document.getElementById('bottom-panel').classList.add('ftue');
  } else if (mode === 'play' && !prog.tutorialDone && (prog.placedEver || 0) < 2) visitorTimer = 5;
  else scheduleNextVisitor(true);

  // ===================== FIRST-TIME SPOTLIGHT =====================
  // While the first wish is open, the screen dims softly around the one thing to do next:
  // the first tray piece, then the guest's card, then the tray again until the wish is met.
  // Steps only move on when the player really does them; the overlay never takes input.
  // Finishing (or Skip) is saved through prog.tutorialDone, so it never repeats.
  const ftue = { el: null, hole: null, tip: null, skip: null, raf: 0, off: false };
  function ftueStep() {
    if (mode !== 'play' || ftue.off || prog.tutorialDone) return null;
    if (photoMode) return { hide: true };
    if ((prog.placedEver || 0) < 1)
      return {
        target: document.querySelector('#item-scroll > *:first-child'),
        tip: '👆 ➜ 🏠', say: 'Drag it into the room',
        pad: 8,
      };
    if (visitor && visitor.wish && visitor.wish.tutorial && visitor.stage !== 'happy') {
      if (visitorCardOpen) return { target: vCard, tip: '💌', say: 'Your first guest!', pad: 6 };
      return { target: document.getElementById('item-scroll'), tip: '🛋️🛋️ 🖼️ ➜ 💖', say: 'Place 2 on the floor and 1 on the wall', pad: 6 };
    }
    return { hide: true };
  }
  function ftueEnd(skipped) {
    ftue.off = true;
    cancelAnimationFrame(ftue.raf);
    if (ftue.el) ftue.el.remove();
    if (ftue.skip) ftue.skip.remove();
    if (skipped && !prog.tutorialDone) {
      prog.tutorialDone = 1;
      if (ftueWaiting) {
        ftueWaiting = false;
        visitorTimer = 2.2;
        document.getElementById('bottom-panel').classList.remove('ftue');
      }
      if (visitor && visitor.wish && visitor.wish.tutorial && visitor.stage !== 'happy') {
        visitor.wish = Object.assign({}, visitor.wish, { tutorial: false });
      }
      scheduleSave();
    }
  }
  function ftueFrame() {
    ftue.raf = 0;
    const s = ftueStep();
    if (!s) {
      ftueEnd(false);
      return;
    }
    const gw = document.getElementById('game-world');
    const t = s.target;
    const r = t && t.offsetParent !== null ? t.getBoundingClientRect() : null;
    if (s.hide || !r || !r.width) {
      ftue.el.style.opacity = '0';
      ftue.tip.style.opacity = '0';
    } else {
      const g = gw.getBoundingClientRect();
      const sx = g.width / (gw.offsetWidth || g.width) || 1,
        sy = g.height / (gw.offsetHeight || g.height) || 1;
      const x = (r.left - g.left) / sx - s.pad,
        y = (r.top - g.top) / sy - s.pad,
        w = r.width / sx + s.pad * 2,
        h = r.height / sy + s.pad * 2;
      const hs = ftue.hole.style;
      hs.left = x + 'px';
      hs.top = y + 'px';
      hs.width = w + 'px';
      hs.height = h + 'px';
      ftue.el.style.opacity = dragging || pDrag ? '0.3' : '1';
      const tr = (t) => (window.I18N && window.I18N.tr ? window.I18N.tr(t) : t);
      const line = s.tip + ' ' + tr(s.say);
      if (ftue.lastTip !== line) {
        ftue.lastTip = line;
        ftue.tip.textContent = line;
        ftue.skip.textContent = '⏭ ' + tr('Skip');
        ftue.tip.dir = window.I18N && window.I18N.lang === 'ar' ? 'rtl' : 'ltr';
      }
      const tw = ftue.tip.offsetWidth || 200,
        th = ftue.tip.offsetHeight || 48;
      const W = gw.offsetWidth || 720;
      const tx = Math.max(16, Math.min(W - 16 - tw, x + w / 2 - tw / 2));
      // tray targets get their tip above the whole tray so the tabs stay readable
      const panel = t.closest && t.closest('#bottom-panel');
      let above = y - 16;
      if (panel) above = Math.min(above, (panel.getBoundingClientRect().top - g.top) / sy - 16);
      const ty = above - th > 160 ? above - th : y + h + 16;
      ftue.tip.style.left = tx + 'px';
      ftue.tip.style.top = ty + 'px';
      ftue.tip.style.opacity = dragging || pDrag ? '0' : '1';
    }
    ftue.raf = requestAnimationFrame(ftueFrame);
  }
  function ftueStart() {
    if (ftue.el || ftue.off || mode !== 'play' || prog.tutorialDone) return;
    const gw = document.getElementById('game-world');
    ftue.el = document.createElement('div');
    ftue.el.id = 'ftue-spot';
    ftue.hole = document.createElement('div');
    ftue.hole.className = 'ftue-hole';
    ftue.el.appendChild(ftue.hole);
    ftue.tip = document.createElement('div');
    ftue.tip.className = 'ftue-tip';
    ftue.tip.setAttribute('data-notr', '');
    ftue.el.appendChild(ftue.tip);
    gw.appendChild(ftue.el);
    ftue.skip = document.createElement('button');
    ftue.skip.id = 'ftue-skip';
    ftue.skip.setAttribute('data-notr', '');
    ftue.skip.textContent = '⏭ Skip';
    ftue.skip.addEventListener('pointerdown', (e) => e.stopPropagation());
    ftue.skip.addEventListener('click', (e) => {
      e.stopPropagation();
      buzz('ui');
      ftueEnd(true);
    });
    gw.appendChild(ftue.skip);
    ftue.raf = requestAnimationFrame(ftueFrame);
  }
  try {
    ftueStart();
  } catch (e) {
    reportError('ftue', e);
  }

  // A room that opened in edit mode (preview) switches to normal play here:
  // the player's save loads and the play-only systems start.
  if (mode === 'edit') {
    let toPlay = null;
    window.__heartToPlay = () => {
      if (toPlay) return toPlay;
      toPlay = (async () => {
        mode = 'play';
        try {
          await loadInitial();
        } catch (e) {
          reportError('play-load', e);
        }
        try {
          document.getElementById('btn-house').style.display = '';
          document.getElementById('btn-album').style.display = '';
          updateHouseBtn();
          updateTimeButton();
          setMuted(muted, false);
          applyFeatureGates(JX.state().lvl, false);
          refreshPalette();
          updateHeartsUI();
          updateAlbumBadge();
          updateVibeUI();
          updateZoomUI();
          checkStickers();
          updateHint();
          updateHistoryButtons();
          renderSlots();
          setInterval(() => lbSubmit(false), 5000);
          document.addEventListener('visibilitychange', () => {
            if (document.hidden) lbSubmit(true);
          });
          if (!prog.tutorialDone && (prog.placedEver || 0) < 1) {
            ftueWaiting = true;
            visitorTimer = 1e9;
            document.getElementById('bottom-panel').classList.add('ftue');
          } else if (!prog.tutorialDone && (prog.placedEver || 0) < 2) visitorTimer = 5;
          else scheduleNextVisitor(true);
          ftueStart();
        } catch (e) {
          reportError('play-start', e);
        }
        wake();
      })();
      return toPlay;
    };
  }

  // ---- adaptive frame rate: full speed while something is moving, a calm 30fps
  //      when the room is just sitting there being pretty, and no drawing at all
  //      once it has been still for a few seconds (any touch wakes it instantly)
  let lastDraw = 0,
    frozen = false;
  const IDLE_MS = 7000;
  [
    'pointerdown',
    'pointerup',
    'pointermove',
    'pointercancel',
    'pointerleave',
    'wheel',
    'keydown',
  ].forEach((ev) => document.addEventListener(ev, wake, { passive: true, capture: true }));
  let modalAt = 0,
    modalVisible = false;
  function anyModal(now) {
    if (now - modalAt > 300) {
      modalAt = now;
      modalVisible = !!document.querySelector('.modal-overlay.visible');
    }
    return modalVisible;
  }
  function sceneBusy() {
    // Photo mode is a mostly static canvas; keeping it at calm cadence
    // avoids burning a 60fps loop while the DOM controls remain responsive.
    if (dragging || pDrag || panning || pinch) return true;
    if (burstParticles.length || hearts_fx.length || hoverTarget) return true;
    const nowMs = Date.now();
    if (placedItems.some((i) => i.placeTime && nowMs - i.placeTime < POP_MS)) return true;
    if (visitor && (visitor.stage === 'arriving' || visitor.stage === 'leaving')) return true;
    if (timeOfDay === 'night') return true;
    return false;
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) {
      lastFrame = now;
      return;
    }
    const dt = Math.max(0, Math.min(0.05, (now - lastFrame) / 1000));
    lastFrame = now;
    try {
      flushPointerMove();
      updateVisitor(dt);
    } catch (e) {
      reportError('update', e);
    }
    const busy = sceneBusy();
    const idleNow = !busy && now - lastActivity > IDLE_MS;
    allowSparkle = !idleNow;
    if (idleNow) {
      // let the last sparkles fade out, then stop painting completely
      if (!frozen && !sparkles.length && !burstParticles.length && !hearts_fx.length) {
        frozen = true;
        needsDraw = true;
      }
    } else if (frozen) {
      frozen = false;
      needsDraw = true;
    }
    if (frozen) {
      if (!needsDraw) return;
    } else {
      animTime += dt;
      const fps = !busy && anyModal(now) ? 30 : 60;
      if (lastDraw && now - lastDraw < 1000 / fps - 1.5) return;
    }
    const rdt = Math.max(0, Math.min(0.05, lastDraw ? (now - lastDraw) / 1000 : dt));
    lastDraw = now;
    needsDraw = false;
    try {
      render(rdt);
    } catch (e) {
      ctx = mainCtx;
      try {
        mainCtx.setTransform(1, 0, 0, 1, 0, 0);
        mainCtx.globalAlpha = 1;
        mainCtx.globalCompositeOperation = 'source-over';
        mainCtx.filter = 'none';
      } catch (_) {}
      roomDirty = true;
      reportError('render', e);
    }
  }
  requestAnimationFrame(loop);
}
