// Publishes the pure logic modules as window.BBX for the main shell (src/main.js).
import { readTuning, petBonus, rollRarity, hapticFor, TUNING_DEFAULTS } from './tuning.js';
import { isMega, megaGoldSlots, MEGA } from './mega.js';
import { DECOR, sanitizeDecor, canBuyDecor, decorLayout } from './decor.js';
import { dailySpec, dailyAvailable, shouldAutoStart } from './daily.js';
import { orderFor, orderProgress, orderDone } from './orders.js';
import { townLots, ambienceGap, TOWN_MAX } from './town.js';

window.BBX = { readTuning, petBonus, rollRarity, hapticFor, TUNING_DEFAULTS, townLots, ambienceGap, TOWN_MAX, isMega, megaGoldSlots, MEGA, DECOR, sanitizeDecor, canBuyDecor, decorLayout, orderFor, orderProgress, orderDone, dailySpec, dailyAvailable, shouldAutoStart };
