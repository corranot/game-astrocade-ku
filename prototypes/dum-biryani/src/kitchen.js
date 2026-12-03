import * as Feel from './feel.js';
import { RECIPES } from './recipes.js';
import { createSignatureGarnish } from './signature-garnish.js';
import { buildShareCard } from './share-card.js';
import { particleQuality, nextParticleTier } from './performance.js';

/**
 * Logical stage height in CSS px. The stage is always 405 wide; index.html grows it on tall phones
 * (up to 900) so the kitchen fills the whole screen instead of leaving bands above and below.
 */
const stageH = () => Math.max(720, Math.min(900, +window.__SH || 720));
/** Vertical field of view that keeps the 405x720 horizontal framing on a taller stage. */
const tallFov = (f) => (2 * Math.atan(Math.tan((f * Math.PI) / 360) * (stageH() / 720)) * 180) / Math.PI;

/** The whole kitchen game. THREE is injected (loaded at runtime from the CDN by game.js). */
export function createKitchen(THREE) {
      const xe = THREE, y = THREE, ke = THREE, Q = THREE, z = THREE, Ae = THREE;
      var Gn = Object.defineProperty;
      var On = (e, a) => {
        for (var l in a) Gn(e, l, { get: a[l], enumerable: !0 });
      };
      var an = ['en', 'ar', 'es', 'fr', 'bn', 'vi', 'id', 'hi'],
        nn = {
          en: 'English',
          ar: '\u0627\u0644\u0639\u0631\u0628\u064A\u0629',
          es: 'Espa\xF1ol',
          fr: 'Français',
          bn: '\u09AC\u09BE\u0982\u09B2\u09BE',
          vi: 'Ti\u1EBFng Vi\u1EC7t',
          id: 'Bahasa Indonesia',
          hi: '\u0939\u093F\u0928\u094D\u0926\u0940',
        },
        Rt = {
          en: {
            logo: 'DUM BIRYANI',
            sub: 'COOKING SIMULATOR',
            pov: 'Real Kitchen POV',
            tapStart: 'Tap anywhere to cook',
            loading: 'Loading',
            ready: 'Ready',
            ranks: 'Top Chefs',
            you: 'You',
            beat: 'Beat {n} points to climb',
            rankN: 'Rank #{n}',
            shop: 'Kitchen',
            settings: 'Settings',
            close: 'Close',
            max: 'MAX',
            up_handi: 'Handi',
            up_handi_d: 'Wider perfect timing windows',
            up_stove: 'Stove',
            up_stove_d: 'Heat reacts faster',
            up_spice: 'Spice rack',
            up_spice_d: '+8% coins per level',
            lang: 'Language',
            music: 'Music',
            sfx: 'Sound',
            fps: 'Show FPS',
            calm: 'Calm camera',
            paused: 'Paused',
            resume: 'Continue',
            d_hyd: 'Hyderabadi Dum Biryani',
            d_dha: 'Dhaka Kacchi Biryani',
            d_kol: 'Kolkata Biryani',
            d_luc: 'Lucknowi Awadhi Biryani',
            d_man: 'Mandi Lamb Rice',
            heat: 'Heat',
            d_sin: 'Sindhi Biryani',
            d_mal: 'Malabar Biryani',
            r_book: 'Recipes {a}/{b}',
            t_new: 'New',
            d_nas: 'Nasi Briyani',
            s1: 'Fry the onions',
            s2: 'Cook the masala',
            s3: 'Layer the rice',
            s4: 'Seal and dum',
            s5: 'Open and taste',
            a_lift: 'Lift',
            a_done: 'Done',
            a_add: 'Add',
            a_seal: 'Seal',
            a_open: 'Open',
            a_taste: 'Taste',
            a_beat: 'Stoke',
            i_masala: 'Masala',
            i_curd: 'Curd',
            i_meat: 'Meat',
            i_birista: 'Birista',
            i_mint: 'Mint',
            i_saffron: 'Saffron milk',
            t_stir: 'Drag to stir the onions',
            t_flame: 'Tap the flame to change heat',
            t_lift: 'Golden brown? Tap Lift!',
            t_add: 'Tap to add each ingredient',
            t_stir2: 'Stir until the oil separates',
            t_done: 'Oil is splitting. Tap Done!',
            t_layer: 'Swipe across to spread the rice',
            t_top: 'Tap to sprinkle the topping',
            t_seal: 'Hold to seal the handi',
            t_dum: 'High heat first, then low',
            t_pulse: 'Tap with the fire beat',
            t_open: 'Swipe up to open the lid',
            t_taste: 'Tap to taste your biryani',
            t_coins: 'Coins upgrade your kitchen',
            t_ranks: 'Beat rival chefs to climb',
            t_shop: 'Upgrade your handi and stove',
            c_now: 'Now!',
            r_taste: 'Taste score',
            r_coins: 'Coins',
            r_next: 'Next dish',
            r_retry: 'Cook again',
            r_new: 'New dish unlocked!',
            r_rank: 'Rank',
            p_birista: 'Birista',
            p_masala: 'Masala',
            p_spice: 'Spices',
            p_layers: 'Layers',
            p_dum: 'Dum',
            p_aroma: 'Aroma',
            v_perfect: 'Perfect!',
            v_great: 'Great!',
            v_good: 'Good',
            v_pale: 'Too pale',
            v_dark: 'Too dark',
            v_burnt: 'Burnt!',
            v_early: 'Too early',
            v_late: 'Too late',
            f_burnt: 'Onions burnt. Lift them sooner.',
            f_masala: 'Masala not ready. Stir longer.',
            f_layer: 'Spread the rice wider.',
            f_dum: 'Mind the flame during dum.',
            f_seal: 'The seal leaked steam.',
            f_ok: 'Try a steadier flame.',
            q1: 'Wow, what a smell!',
            q2: 'Perfectly cooked!',
            q3: 'One more plate, please!',
            q4: 'Needs a bit more dum.',
            dl_title: "Today's special",
            dl_x2: 'x2 coins',
            dl_streak: 'Day {n} streak',
            dl_bonus: '+{n} coins',
            r_combo: 'Combo x{n}',
            r_shift: 'Shift {a}/{b}',
            r_shiftDone: 'Shift done! +{n}',
            lite: 'Lite graphics',
            g_title: 'Cook it perfect',
            g_h1: '1 Birista',
            g_h2: '2 Masala',
            g_h3: '3 Layers',
            g_h4: '4 Seal and dum',
            g_h5: '5 Open and taste',
            g_1: 'Stir wide so every onion browns evenly. Tap Lift the moment the disc glows (golden, not dark).',
            g_2: 'Tap masala, curd, then meat within 2 seconds of each prompt. Keep stirring, tap Done when the disc glows.',
            g_3: 'Swipe across the whole pot to spread each rice layer, then tap the topping fast (under 4 seconds).',
            g_4: 'Hold the disc until the ring is full. Flame High for the first 3 seconds, then Low. Tap every fire beat.',
            g_5: 'Swipe up to lift the lid, then tap to taste. 90+ points is perfect.',
            guide: 'Guide',
            q_gold: 'Wish: golden onions',
            q_layer: 'Wish: perfect layers',
            q_dum: 'Wish: strong dum',
            q_aroma: 'Wish: big aroma',
            q_spice: 'Wish: all spices',
            q_ace: 'Wish: score 90+',
            r_wishOK: 'Wish done +{n}',
            r_wishNo: 'Wish missed',
            f0: 'Birista (fried onion) gives biryani its sweet depth.',
            f1: 'Saffron colours and perfumes the top rice layer.',
            f2: 'Dum means sealing the pot so steam cooks everything.',
            f3: 'A low flame after sealing keeps the rice from burning.',
            f4: 'Kacchi biryani cooks raw marinated meat with the rice.',
            f5: 'Yogurt tenderises meat and balances the spice.',
            tapNext: 'Tap to continue',
          },
          ar: {
            logo: '\u0628\u0631\u064A\u0627\u0646\u064A \u062F\u0645',
            sub: '\u0645\u062D\u0627\u0643\u064A \u0627\u0644\u0637\u0628\u062E',
            pov: '\u0645\u0637\u0628\u062E \u062D\u0642\u064A\u0642\u064A \u0628\u0645\u0646\u0638\u0648\u0631\u0643',
            tapStart:
              '\u0627\u0644\u0645\u0633 \u0623\u064A \u0645\u0643\u0627\u0646 \u0644\u062A\u0628\u062F\u0623 \u0627\u0644\u0637\u0628\u062E',
            loading: '\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644',
            ready: '\u062C\u0627\u0647\u0632',
            ranks: '\u0623\u0641\u0636\u0644 \u0627\u0644\u0637\u0647\u0627\u0629',
            you: '\u0623\u0646\u062A',
            beat: '\u062A\u0641\u0648\u0651\u0642 \u0628\u0640 {n} \u0646\u0642\u0637\u0629 \u0644\u062A\u062A\u0642\u062F\u0645',
            rankN: '\u0627\u0644\u0645\u0631\u0643\u0632 {n}',
            shop: '\u0627\u0644\u0645\u0637\u0628\u062E',
            settings: '\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A',
            close: '\u0625\u063A\u0644\u0627\u0642',
            max: '\u0627\u0644\u0623\u0642\u0635\u0649',
            up_handi: '\u0627\u0644\u062D\u0646\u062F\u064A\u0651\u0629',
            up_handi_d:
              '\u0646\u0648\u0627\u0641\u0630 \u062A\u0648\u0642\u064A\u062A \u0645\u062B\u0627\u0644\u064A\u0629 \u0623\u0648\u0633\u0639',
            up_stove: '\u0627\u0644\u0645\u0648\u0642\u062F',
            up_stove_d:
              '\u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u062A\u0633\u062A\u062C\u064A\u0628 \u0623\u0633\u0631\u0639',
            up_spice: '\u0631\u0641 \u0627\u0644\u0628\u0647\u0627\u0631\u0627\u062A',
            up_spice_d:
              '+8\u066A \u0639\u0645\u0644\u0627\u062A \u0644\u0643\u0644 \u0645\u0633\u062A\u0648\u0649',
            lang: '\u0627\u0644\u0644\u063A\u0629',
            music: '\u0627\u0644\u0645\u0648\u0633\u064A\u0642\u0649',
            sfx: '\u0627\u0644\u0635\u0648\u062A',
            fps: '\u0639\u0631\u0636 \u0627\u0644\u0625\u0637\u0627\u0631\u0627\u062A',
            calm: '\u0643\u0627\u0645\u064A\u0631\u0627 \u0647\u0627\u062F\u0626\u0629',
            paused: '\u0645\u062A\u0648\u0642\u0641 \u0645\u0624\u0642\u062A\u064B\u0627',
            resume: '\u0645\u062A\u0627\u0628\u0639\u0629',
            d_hyd:
              '\u0628\u0631\u064A\u0627\u0646\u064A \u062F\u0645 \u062D\u064A\u062F\u0631\u0622\u0628\u0627\u062F',
            d_dha:
              '\u0628\u0631\u064A\u0627\u0646\u064A \u0643\u0627\u062A\u0634\u064A \u062F\u0643\u0627',
            d_kol:
              '\u0628\u0631\u064A\u0627\u0646\u064A \u0643\u0648\u0644\u0643\u0627\u062A\u0627',
            d_luc: '\u0628\u0631\u064A\u0627\u0646\u064A \u0644\u0643\u0646\u0627\u0648',
            d_man: '\u0645\u0646\u062F\u064A \u0644\u062D\u0645',
            heat: 'الحرارة',
            d_sin: 'برياني سندي',
            d_mal: 'برياني مالابار',
            r_book: 'الوصفات {a}/{b}',
            t_new: 'جديد',
            d_nas: '\u0646\u0627\u0633\u064A \u0628\u0631\u064A\u0627\u0646\u064A',
            s1: '\u0642\u0644\u064A \u0627\u0644\u0628\u0635\u0644',
            s2: '\u0637\u0628\u062E \u0627\u0644\u0645\u0633\u0627\u0644\u0627',
            s3: '\u062A\u0631\u062A\u064A\u0628 \u0637\u0628\u0642\u0627\u062A \u0627\u0644\u0623\u0631\u0632',
            s4: '\u0623\u062D\u0643\u0645 \u0627\u0644\u063A\u0637\u0627\u0621 \u0648\u0627\u062A\u0631\u0643\u0647 \u0639\u0644\u0649 \u0646\u0627\u0631 \u0647\u0627\u062F\u0626\u0629',
            s5: '\u0627\u0641\u062A\u062D \u0648\u062A\u0630\u0648\u0651\u0642',
            a_lift: '\u0627\u0631\u0641\u0639',
            a_done: '\u062A\u0645',
            a_add: '\u0623\u0636\u0641',
            a_seal: '\u0623\u062D\u0643\u0650\u0645',
            a_open: '\u0627\u0641\u062A\u062D',
            a_taste: '\u062A\u0630\u0648\u0651\u0642',
            a_beat: '\u0623\u0648\u0642\u062F',
            i_masala: '\u0645\u0633\u0627\u0644\u0627',
            i_curd: '\u0644\u0628\u0646',
            i_meat: '\u0644\u062D\u0645',
            i_birista: '\u0628\u0635\u0644 \u0645\u0642\u0644\u064A',
            i_mint: '\u0646\u0639\u0646\u0627\u0639',
            i_saffron: '\u062D\u0644\u064A\u0628 \u0627\u0644\u0632\u0639\u0641\u0631\u0627\u0646',
            t_stir:
              '\u0627\u0633\u062D\u0628 \u0644\u062A\u062D\u0631\u064A\u0643 \u0627\u0644\u0628\u0635\u0644',
            t_flame:
              '\u0627\u0644\u0645\u0633 \u0627\u0644\u0644\u0647\u0628 \u0644\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u062D\u0631\u0627\u0631\u0629',
            t_lift:
              '\u0630\u0647\u0628\u064A\u061F \u0627\u0644\u0645\u0633 \xAB\u0627\u0631\u0641\u0639\xBB!',
            t_add:
              '\u0627\u0644\u0645\u0633 \u0644\u0625\u0636\u0627\u0641\u0629 \u0643\u0644 \u0645\u0643\u0648\u0651\u0646',
            t_stir2:
              '\u062D\u0631\u0651\u0643 \u062D\u062A\u0649 \u064A\u0646\u0641\u0635\u0644 \u0627\u0644\u0632\u064A\u062A',
            t_done:
              '\u0627\u0644\u0632\u064A\u062A \u064A\u0646\u0641\u0635\u0644. \u0627\u0644\u0645\u0633 \xAB\u062A\u0645\xBB!',
            t_layer:
              '\u0627\u0633\u062D\u0628 \u0639\u0628\u0631 \u0627\u0644\u062D\u0646\u062F\u064A\u0651\u0629 \u0644\u0641\u0631\u062F \u0627\u0644\u0623\u0631\u0632',
            t_top:
              '\u0627\u0644\u0645\u0633 \u0644\u0631\u0634 \u0627\u0644\u0625\u0636\u0627\u0641\u0627\u062A',
            t_seal:
              '\u0627\u0636\u063A\u0637 \u0645\u0637\u0648\u0644\u064B\u0627 \u0644\u0625\u062D\u0643\u0627\u0645 \u0627\u0644\u063A\u0637\u0627\u0621',
            t_dum:
              '\u0646\u0627\u0631 \u0639\u0627\u0644\u064A\u0629 \u0623\u0648\u0644\u064B\u0627 \u062B\u0645 \u0647\u0627\u062F\u0626\u0629',
            t_pulse:
              '\u0627\u0644\u0645\u0633 \u0645\u0639 \u0646\u0628\u0636 \u0627\u0644\u0646\u0627\u0631',
            t_open:
              '\u0627\u0633\u062D\u0628 \u0644\u0644\u0623\u0639\u0644\u0649 \u0644\u0641\u062A\u062D \u0627\u0644\u063A\u0637\u0627\u0621',
            t_taste:
              '\u0627\u0644\u0645\u0633 \u0644\u062A\u062A\u0630\u0648\u0642 \u0627\u0644\u0628\u0631\u064A\u0627\u0646\u064A',
            t_coins:
              '\u0627\u0644\u0639\u0645\u0644\u0627\u062A \u062A\u0637\u0648\u0651\u0631 \u0645\u0637\u0628\u062E\u0643',
            t_ranks:
              '\u062A\u0641\u0648\u0651\u0642 \u0639\u0644\u0649 \u0627\u0644\u0637\u0647\u0627\u0629 \u0644\u062A\u062A\u0642\u062F\u0645',
            t_shop:
              '\u0637\u0648\u0651\u0631 \u0627\u0644\u062D\u0646\u062F\u064A\u0651\u0629 \u0648\u0627\u0644\u0645\u0648\u0642\u062F',
            c_now: '\u0627\u0644\u0622\u0646!',
            r_taste: '\u0646\u062A\u064A\u062C\u0629 \u0627\u0644\u0637\u0639\u0645',
            r_coins: '\u0639\u0645\u0644\u0627\u062A',
            r_next: '\u0627\u0644\u0637\u0628\u0642 \u0627\u0644\u062A\u0627\u0644\u064A',
            r_retry: '\u0627\u0637\u0628\u062E \u0645\u062C\u062F\u062F\u064B\u0627',
            r_new: '\u0637\u0628\u0642 \u062C\u062F\u064A\u062F \u0645\u0641\u062A\u0648\u062D!',
            r_rank: '\u0627\u0644\u0645\u0631\u0643\u0632',
            p_birista: '\u0627\u0644\u0628\u0635\u0644 \u0627\u0644\u0645\u0642\u0644\u064A',
            p_masala: '\u0627\u0644\u0645\u0633\u0627\u0644\u0627',
            p_spice: '\u0627\u0644\u0628\u0647\u0627\u0631\u0627\u062A',
            p_layers: '\u0627\u0644\u0637\u0628\u0642\u0627\u062A',
            p_dum: '\u0627\u0644\u062F\u0645',
            p_aroma: '\u0627\u0644\u0631\u0627\u0626\u062D\u0629',
            v_perfect: '\u0645\u0645\u062A\u0627\u0632!',
            v_great: '\u0631\u0627\u0626\u0639!',
            v_good: '\u062C\u064A\u062F',
            v_pale: '\u0634\u0627\u062D\u0628 \u062C\u062F\u064B\u0627',
            v_dark: '\u063A\u0627\u0645\u0642 \u062C\u062F\u064B\u0627',
            v_burnt: '\u0627\u062D\u062A\u0631\u0642!',
            v_early: '\u0645\u0628\u0643\u0631 \u062C\u062F\u064B\u0627',
            v_late: '\u0645\u062A\u0623\u062E\u0631 \u062C\u062F\u064B\u0627',
            f_burnt:
              '\u0627\u062D\u062A\u0631\u0642 \u0627\u0644\u0628\u0635\u0644. \u0627\u0631\u0641\u0639\u0647 \u0623\u0628\u0643\u0631.',
            f_masala:
              '\u0627\u0644\u0645\u0633\u0627\u0644\u0627 \u0644\u0645 \u062A\u0646\u0636\u062C. \u062D\u0631\u0651\u0643 \u0623\u0643\u062B\u0631.',
            f_layer:
              '\u0627\u0641\u0631\u062F \u0627\u0644\u0623\u0631\u0632 \u0623\u0648\u0633\u0639.',
            f_dum:
              '\u0627\u0646\u062A\u0628\u0647 \u0644\u0644\u0646\u0627\u0631 \u0623\u062B\u0646\u0627\u0621 \u0627\u0644\u062F\u0645.',
            f_seal:
              '\u062A\u0633\u0631\u0651\u0628 \u0627\u0644\u0628\u062E\u0627\u0631 \u0645\u0646 \u0627\u0644\u063A\u0637\u0627\u0621.',
            f_ok: '\u062C\u0631\u0651\u0628 \u0646\u0627\u0631\u064B\u0627 \u0623\u0643\u062B\u0631 \u062B\u0628\u0627\u062A\u064B\u0627.',
            q1: '\u064A\u0627 \u0644\u0647\u0627 \u0645\u0646 \u0631\u0627\u0626\u062D\u0629!',
            q2: '\u0645\u0637\u0628\u0648\u062E \u0628\u0625\u062A\u0642\u0627\u0646!',
            q3: '\u0635\u062D\u0646 \u0622\u062E\u0631 \u0645\u0646 \u0641\u0636\u0644\u0643!',
            q4: '\u064A\u062D\u062A\u0627\u062C \u062F\u0645\u064B\u0627 \u0623\u0637\u0648\u0644 \u0642\u0644\u064A\u0644\u064B\u0627.',
            dl_title: '\u0637\u0628\u0642 \u0627\u0644\u064A\u0648\u0645',
            dl_x2: '\u0639\u0645\u0644\u0627\u062A \xD72',
            dl_streak: '\u0633\u0644\u0633\u0644\u0629 \u0627\u0644\u064A\u0648\u0645 {n}',
            dl_bonus: '+{n} \u0639\u0645\u0644\u0629',
            r_combo: '\u0643\u0648\u0645\u0628\u0648 \xD7{n}',
            r_shift: '\u0627\u0644\u0648\u0631\u062F\u064A\u0629 {a}/{b}',
            r_shiftDone:
              '\u0627\u0646\u062A\u0647\u062A \u0627\u0644\u0648\u0631\u062F\u064A\u0629! +{n}',
            lite: '\u0631\u0633\u0648\u0645\u0627\u062A \u062E\u0641\u064A\u0641\u0629',
            g_title: '\u0627\u0637\u0628\u062E\u0647\u0627 \u0628\u0625\u062A\u0642\u0627\u0646',
            g_h1: '1 \u0627\u0644\u0628\u064A\u0631\u064A\u0633\u062A\u0627',
            g_h2: '2 \u0627\u0644\u0645\u0627\u0633\u0627\u0644\u0627',
            g_h3: '3 \u0627\u0644\u0637\u0628\u0642\u0627\u062A',
            g_h4: '4 \u0627\u0644\u0625\u063A\u0644\u0627\u0642 \u0648\u0627\u0644\u062F\u0645',
            g_h5: '5 \u0627\u0641\u062A\u062D \u0648\u062A\u0630\u0648\u0651\u0642',
            g_1: '\u062D\u0631\u0651\u0643 \u0628\u062D\u0631\u0643\u0627\u062A \u0648\u0627\u0633\u0639\u0629 \u0644\u064A\u062D\u0645\u0631\u0651 \u0643\u0644 \u0628\u0635\u0644 \u0628\u0627\u0644\u062A\u0633\u0627\u0648\u064A. \u0627\u0636\u063A\u0637 \u0631\u0641\u0639 \u0644\u062D\u0638\u0629 \u064A\u062A\u0648\u0647\u062C \u0627\u0644\u0632\u0631 (\u0630\u0647\u0628\u064A \u0644\u0627 \u063A\u0627\u0645\u0642).',
            g_2: '\u0627\u0636\u063A\u0637 \u0645\u0627\u0633\u0627\u0644\u0627 \u062B\u0645 \u0644\u0628\u0646 \u062B\u0645 \u0644\u062D\u0645 \u062E\u0644\u0627\u0644 \u062B\u0627\u0646\u064A\u062A\u064A\u0646 \u0645\u0646 \u0643\u0644 \u0637\u0644\u0628. \u0627\u0633\u062A\u0645\u0631 \u0628\u0627\u0644\u062A\u062D\u0631\u064A\u0643 \u0648\u0627\u0636\u063A\u0637 \u062A\u0645 \u0639\u0646\u062F \u062A\u0648\u0647\u062C \u0627\u0644\u0632\u0631.',
            g_3: '\u0627\u0633\u062D\u0628 \u0639\u0628\u0631 \u0627\u0644\u0642\u062F\u0631 \u0643\u0644\u0647 \u0644\u0641\u0631\u062F \u0643\u0644 \u0637\u0628\u0642\u0629 \u0623\u0631\u0632\u060C \u062B\u0645 \u0627\u0636\u063A\u0637 \u0627\u0644\u0625\u0636\u0627\u0641\u0629 \u0628\u0633\u0631\u0639\u0629 (\u0623\u0642\u0644 \u0645\u0646 4 \u062B\u0648\u0627\u0646\u064D).',
            g_4: '\u0627\u0636\u063A\u0637 \u0645\u0637\u0648\u0644\u0627\u064B \u0639\u0644\u0649 \u0627\u0644\u0632\u0631 \u062D\u062A\u0649 \u062A\u0645\u062A\u0644\u0626 \u0627\u0644\u062D\u0644\u0642\u0629. \u0646\u0627\u0631 \u0639\u0627\u0644\u064A\u0629 \u0623\u0648\u0644 3 \u062B\u0648\u0627\u0646\u064D \u062B\u0645 \u0645\u0646\u062E\u0641\u0636\u0629. \u0627\u0636\u063A\u0637 \u0645\u0639 \u0643\u0644 \u0646\u0628\u0636\u0629 \u0646\u0627\u0631.',
            g_5: '\u0627\u0633\u062D\u0628 \u0644\u0644\u0623\u0639\u0644\u0649 \u0644\u0631\u0641\u0639 \u0627\u0644\u063A\u0637\u0627\u0621 \u062B\u0645 \u0627\u0636\u063A\u0637 \u0644\u0644\u062A\u0630\u0648\u0642. \u0623\u0643\u062B\u0631 \u0645\u0646 90 \u0646\u0642\u0637\u0629 \u064A\u0639\u0646\u064A \u0645\u062B\u0627\u0644\u064A.',
            guide: '\u0627\u0644\u062F\u0644\u064A\u0644',
            q_gold: '\u0637\u0644\u0628: \u0628\u0635\u0644 \u0630\u0647\u0628\u064A',
            q_layer:
              '\u0637\u0644\u0628: \u0637\u0628\u0642\u0627\u062A \u0645\u062B\u0627\u0644\u064A\u0629',
            q_dum: '\u0637\u0644\u0628: \u062F\u0645 \u0642\u0648\u064A',
            q_aroma: '\u0637\u0644\u0628: \u0631\u0627\u0626\u062D\u0629 \u0632\u0643\u064A\u0629',
            q_spice:
              '\u0637\u0644\u0628: \u0643\u0644 \u0627\u0644\u0628\u0647\u0627\u0631\u0627\u062A',
            q_ace: '\u0637\u0644\u0628: \u0623\u0643\u062B\u0631 \u0645\u0646 90',
            r_wishOK: '\u062A\u062D\u0642\u0642 \u0627\u0644\u0637\u0644\u0628 +{n}',
            r_wishNo: '\u0641\u0627\u062A \u0627\u0644\u0637\u0644\u0628',
            f0: '\u0627\u0644\u0628\u0635\u0644 \u0627\u0644\u0645\u0642\u0644\u064A \u064A\u0645\u0646\u062D \u0627\u0644\u0628\u0631\u064A\u0627\u0646\u064A \u062D\u0644\u0627\u0648\u062A\u0647 \u0648\u0639\u0645\u0642\u0647.',
            f1: '\u0627\u0644\u0632\u0639\u0641\u0631\u0627\u0646 \u064A\u0644\u0648\u0651\u0646 \u0648\u064A\u0639\u0637\u0651\u0631 \u0637\u0628\u0642\u0629 \u0627\u0644\u0623\u0631\u0632 \u0627\u0644\u0639\u0644\u064A\u0627.',
            f2: '\u0627\u0644\u062F\u0645 \u064A\u0639\u0646\u064A \u0625\u063A\u0644\u0627\u0642 \u0627\u0644\u0642\u062F\u0631 \u0644\u064A\u0637\u0647\u0648 \u0627\u0644\u0628\u062E\u0627\u0631 \u0643\u0644 \u0634\u064A\u0621.',
            f3: '\u0646\u0627\u0631 \u0647\u0627\u062F\u0626\u0629 \u0628\u0639\u062F \u0627\u0644\u0625\u063A\u0644\u0627\u0642 \u062A\u062D\u0645\u064A \u0627\u0644\u0623\u0631\u0632 \u0645\u0646 \u0627\u0644\u0627\u062D\u062A\u0631\u0627\u0642.',
            f4: '\u0628\u0631\u064A\u0627\u0646\u064A \u0643\u0627\u062A\u0634\u064A \u064A\u0637\u0647\u0648 \u0627\u0644\u0644\u062D\u0645 \u0627\u0644\u0646\u064A\u0626 \u0627\u0644\u0645\u062A\u0628\u0651\u0644 \u0645\u0639 \u0627\u0644\u0623\u0631\u0632.',
            f5: '\u0627\u0644\u0632\u0628\u0627\u062F\u064A \u064A\u0644\u064A\u0646 \u0627\u0644\u0644\u062D\u0645 \u0648\u064A\u0648\u0627\u0632\u0646 \u0627\u0644\u062A\u0648\u0627\u0628\u0644.',
            tapNext: '\u0627\u0644\u0645\u0633 \u0644\u0644\u0645\u062A\u0627\u0628\u0639\u0629',
          },
          es: {
            logo: 'DUM BIRYANI',
            sub: 'SIMULADOR DE COCINA',
            pov: 'Cocina real en primera persona',
            tapStart: 'Toca para cocinar',
            loading: 'Cargando',
            ready: 'Listo',
            ranks: 'Mejores chefs',
            you: 'T\xFA',
            beat: 'Supera {n} puntos para subir',
            rankN: 'Puesto {n}',
            shop: 'Cocina',
            settings: 'Ajustes',
            close: 'Cerrar',
            max: 'M\xC1X',
            up_handi: 'Handi',
            up_handi_d: 'Ventanas de tiempo perfecto m\xE1s anchas',
            up_stove: 'Cocina',
            up_stove_d: 'El fuego responde m\xE1s r\xE1pido',
            up_spice: 'Especiero',
            up_spice_d: '+8% de monedas por nivel',
            lang: 'Idioma',
            music: 'M\xFAsica',
            sfx: 'Sonido',
            fps: 'Mostrar FPS',
            calm: 'C\xE1mara suave',
            paused: 'En pausa',
            resume: 'Continuar',
            d_hyd: 'Biryani Dum de Hyderabad',
            d_dha: 'Biryani Kacchi de Daca',
            d_kol: 'Biryani de Calcuta',
            d_luc: 'Biryani Awadhi de Lucknow',
            d_man: 'Arroz Mandi con cordero',
            heat: 'Fuego',
            d_sin: 'Biryani sindhi',
            d_mal: 'Biryani de Malabar',
            r_book: 'Recetas {a}/{b}',
            t_new: 'Nuevo',
            d_nas: 'Nasi Briyani',
            s1: 'Fr\xEDe la cebolla',
            s2: 'Cocina el masala',
            s3: 'Capas de arroz',
            s4: 'Sella y deja al dum',
            s5: 'Abre y prueba',
            a_lift: 'Sacar',
            a_done: 'Listo',
            a_add: 'A\xF1adir',
            a_seal: 'Sellar',
            a_open: 'Abrir',
            a_taste: 'Probar',
            a_beat: 'Avivar',
            i_masala: 'Masala',
            i_curd: 'Yogur',
            i_meat: 'Carne',
            i_birista: 'Cebolla frita',
            i_mint: 'Menta',
            i_saffron: 'Leche de azafr\xE1n',
            t_stir: 'Arrastra para mover la cebolla',
            t_flame: 'Toca la llama para cambiar el fuego',
            t_lift: '\xBFDorada? \xA1Toca Sacar!',
            t_add: 'Toca para a\xF1adir cada ingrediente',
            t_stir2: 'Mueve hasta que suelte el aceite',
            t_done: '\xA1El aceite se separa! Toca Listo',
            t_layer: 'Desliza para extender el arroz',
            t_top: 'Toca para espolvorear',
            t_seal: 'Mant\xE9n para sellar la olla',
            t_dum: 'Fuego fuerte y luego suave',
            t_pulse: 'Toca al ritmo del fuego',
            t_open: 'Desliza arriba para abrir la tapa',
            t_taste: 'Toca para probar tu biryani',
            t_coins: 'Las monedas mejoran tu cocina',
            t_ranks: 'Supera a otros chefs para subir',
            t_shop: 'Mejora tu handi y tu cocina',
            c_now: '\xA1Ahora!',
            r_taste: 'Puntos de sabor',
            r_coins: 'Monedas',
            r_next: 'Siguiente plato',
            r_retry: 'Cocinar de nuevo',
            r_new: '\xA1Plato nuevo desbloqueado!',
            r_rank: 'Puesto',
            p_birista: 'Cebolla',
            p_masala: 'Masala',
            p_spice: 'Especias',
            p_layers: 'Capas',
            p_dum: 'Dum',
            p_aroma: 'Aroma',
            v_perfect: '\xA1Perfecto!',
            v_great: '\xA1Genial!',
            v_good: 'Bien',
            v_pale: 'Muy p\xE1lida',
            v_dark: 'Muy oscura',
            v_burnt: '\xA1Quemada!',
            v_early: 'Muy pronto',
            v_late: 'Muy tarde',
            f_burnt: 'Cebolla quemada. S\xE1cala antes.',
            f_masala: 'Masala sin lista. Mueve m\xE1s.',
            f_layer: 'Extiende m\xE1s el arroz.',
            f_dum: 'Cuida el fuego en el dum.',
            f_seal: 'El sello dej\xF3 escapar vapor.',
            f_ok: 'Prueba un fuego m\xE1s estable.',
            q1: '\xA1Qu\xE9 aroma!',
            q2: '\xA1Cocinado a la perfecci\xF3n!',
            q3: '\xA1Otro plato, por favor!',
            q4: 'Le falta un poco m\xE1s de dum.',
            dl_title: 'Especial de hoy',
            dl_x2: 'x2 monedas',
            dl_streak: 'Racha de {n} d\xEDas',
            dl_bonus: '+{n} monedas',
            r_combo: 'Combo x{n}',
            r_shift: 'Turno {a}/{b}',
            r_shiftDone: '\xA1Turno completo! +{n}',
            lite: 'Gr\xE1ficos ligeros',
            g_title: 'Coc\xEDnalo perfecto',
            g_h1: '1 Birista',
            g_h2: '2 Masala',
            g_h3: '3 Capas',
            g_h4: '4 Sellar y dum',
            g_h5: '5 Abrir y probar',
            g_1: 'Remueve en c\xEDrculos amplios para dorar todas las cebollas. Toca Sacar cuando el bot\xF3n brille (dorado, no oscuro).',
            g_2: 'Toca masala, yogur y carne en menos de 2 segundos de cada aviso. Sigue removiendo y toca Listo cuando brille.',
            g_3: 'Desliza por toda la olla para extender cada capa de arroz y toca el topping r\xE1pido (menos de 4 segundos).',
            g_4: 'Mant\xE9n el bot\xF3n hasta llenar el aro. Fuego alto los primeros 3 segundos y luego bajo. Toca cada pulso de fuego.',
            g_5: 'Desliza hacia arriba para abrir la tapa y toca para probar. 90+ puntos es perfecto.',
            guide: 'Gu\xEDa',
            q_gold: 'Deseo: cebolla dorada',
            q_layer: 'Deseo: capas perfectas',
            q_dum: 'Deseo: dum fuerte',
            q_aroma: 'Deseo: gran aroma',
            q_spice: 'Deseo: todas las especias',
            q_ace: 'Deseo: m\xE1s de 90',
            r_wishOK: 'Deseo logrado +{n}',
            r_wishNo: 'Deseo fallido',
            f0: 'La birista (cebolla frita) da profundidad dulce al biryani.',
            f1: 'El azafr\xE1n colorea y perfuma la capa superior de arroz.',
            f2: 'Dum es sellar la olla para que el vapor lo cocine todo.',
            f3: 'Fuego bajo tras sellar evita que el arroz se queme.',
            f4: 'El biryani kacchi cuece carne cruda marinada con el arroz.',
            f5: 'El yogur ablanda la carne y equilibra el picante.',
            tapNext: 'Toca para continuar',
          },
          fr: {
            logo: 'DUM BIRYANI',
            sub: 'JEU DE CUISINE',
            pov: 'Vraie cuisine à la 1re personne',
            tapStart: 'Touche et cuisine',
            loading: 'Chargement',
            ready: 'Prêt',
            ranks: 'Top chefs',
            you: 'Toi',
            beat: 'Dépasse {n} points pour monter',
            rankN: 'Rang {n}',
            shop: 'Cuisine',
            settings: 'Réglages',
            close: 'Fermer',
            max: 'MAX',
            up_handi: 'Handi',
            up_handi_d: 'Fenêtres de timing parfait plus larges',
            up_stove: 'Fourneau',
            up_stove_d: 'Le feu réagit plus vite',
            up_spice: 'Épicier',
            up_spice_d: '+8 % de pièces par niveau',
            lang: 'Langue',
            music: 'Musique',
            sfx: 'Son',
            fps: 'Afficher FPS',
            calm: 'Caméra douce',
            paused: 'Pause',
            resume: 'Continuer',
            d_hyd: 'Biryani Dum de Hyderabad',
            d_dha: 'Biryani Kacchi de Dacca',
            d_kol: 'Biryani de Calcutta',
            d_luc: 'Biryani Awadhi de Lucknow',
            d_man: "Riz Mandi à l'agneau",
            heat: 'Feu',
            d_sin: 'Biryani sindhi',
            d_mal: 'Biryani de Malabar',
            r_book: 'Recettes {a}/{b}',
            t_new: 'Nouveau',
            d_nas: 'Nasi Briyani',
            s1: 'Fris les oignons',
            s2: 'Cuis le masala',
            s3: 'Couches de riz',
            s4: 'Scelle, puis dum',
            s5: 'Ouvre et goûte',
            a_lift: 'Sortir',
            a_done: 'Fini',
            a_add: 'Ajouter',
            a_seal: 'Sceller',
            a_open: 'Ouvrir',
            a_taste: 'Goûter',
            a_beat: 'Attiser',
            i_masala: 'Masala',
            i_curd: 'Yaourt',
            i_meat: 'Viande',
            i_birista: 'Oignon frit',
            i_mint: 'Menthe',
            i_saffron: 'Lait au safran',
            t_stir: 'Glisse pour remuer les oignons',
            t_flame: 'Touche la flamme pour le feu',
            t_lift: 'Dorés ? Touche Sortir !',
            t_add: 'Touche chaque ingrédient',
            t_stir2: "Remue jusqu'à ce que l'huile sorte",
            t_done: "L'huile se sépare ! Touche Fini",
            t_layer: 'Glisse pour étaler le riz',
            t_top: 'Touche pour saupoudrer',
            t_seal: 'Maintiens pour sceller',
            t_dum: 'Feu fort, puis doux',
            t_pulse: 'Touche au rythme du feu',
            t_open: 'Glisse en haut pour ouvrir',
            t_taste: 'Goûte ton biryani',
            t_coins: 'Les pièces boostent ta cuisine',
            t_ranks: 'Bats les autres chefs pour monter',
            t_shop: 'Améliore ton handi et ton feu',
            c_now: 'Vas-y !',
            r_taste: 'Score de goût',
            r_coins: 'Pièces',
            r_next: 'Plat suivant',
            r_retry: 'Recuisiner',
            r_new: 'Nouveau plat débloqué !',
            r_rank: 'Rang',
            p_birista: 'Oignon',
            p_masala: 'Masala',
            p_spice: 'Épices',
            p_layers: 'Couches',
            p_dum: 'Dum',
            p_aroma: 'Arôme',
            v_perfect: 'Parfait !',
            v_great: 'Super !',
            v_good: 'Bien',
            v_pale: 'Trop pâle',
            v_dark: 'Trop foncé',
            v_burnt: 'Brûlé !',
            v_early: 'Trop tôt',
            v_late: 'Trop tard',
            f_burnt: 'Oignons brûlés. Sors-les avant.',
            f_masala: 'Masala pas prêt. Remue plus.',
            f_layer: 'Étale plus le riz.',
            f_dum: 'Surveille le feu au dum.',
            f_seal: 'De la vapeur a fui.',
            f_ok: 'Essaie un feu plus stable.',
            q1: 'Quel arôme !',
            q2: 'Cuisson parfaite !',
            q3: 'Encore une assiette !',
            q4: 'Il manque un peu de dum.',
            dl_title: 'Plat du jour',
            dl_x2: 'x2 pièces',
            dl_streak: 'Série de {n} jours',
            dl_bonus: '+{n} pièces',
            r_combo: 'Combo x{n}',
            r_shift: 'Tour {a}/{b}',
            r_shiftDone: 'Tour fini ! +{n}',
            lite: 'Graphismes légers',
            g_title: 'Cuisine-le parfait',
            g_h1: '1 Birista',
            g_h2: '2 Masala',
            g_h3: '3 Couches',
            g_h4: '4 Sceller, dum',
            g_h5: '5 Ouvrir, goûter',
            g_1: 'Remue en grands cercles pour dorer tous les oignons. Touche Sortir quand le bouton brille (doré, pas foncé).',
            g_2: 'Touche masala, yaourt puis viande moins de 2 secondes après chaque signal. Remue et touche Fini quand ça brille.',
            g_3: "Glisse sur toute la marmite pour étaler chaque couche de riz, puis touche vite la garniture (moins de 4 secondes).",
            g_4: "Maintiens le bouton jusqu'à remplir l'anneau. Feu fort 3 secondes, puis doux. Touche chaque pulsation du feu.",
            g_5: 'Glisse en haut pour ouvrir, puis touche pour goûter. 90+ points = parfait.',
            guide: 'Guide',
            q_gold: 'Vœu : oignons dorés',
            q_layer: 'Vœu : couches parfaites',
            q_dum: 'Vœu : dum puissant',
            q_aroma: 'Vœu : bel arôme',
            q_spice: 'Vœu : toutes les épices',
            q_ace: 'Vœu : plus de 90',
            r_wishOK: 'Vœu réussi +{n}',
            r_wishNo: 'Vœu raté',
            f0: "La birista (oignon frit) donne au biryani sa douceur profonde.",
            f1: 'Le safran colore et parfume la couche de riz du dessus.',
            f2: 'Le dum, c’est sceller la marmite pour cuire à la vapeur.',
            f3: 'Un feu doux après scellage évite de brûler le riz.',
            f4: 'Le biryani kacchi cuit la viande crue marinée avec le riz.',
            f5: 'Le yaourt attendrit la viande et adoucit les épices.',
            tapNext: 'Touche pour la suite',
          },
          bn: {
            logo: '\u09A6\u09AE \u09AC\u09BF\u09B0\u09BF\u09AF\u09BC\u09BE\u09A8\u09BF',
            sub: '\u0995\u09C1\u0995\u09BF\u0982 \u09B8\u09BF\u09AE\u09C1\u09B2\u09C7\u099F\u09B0',
            pov: '\u09B8\u09A4\u09CD\u09AF\u09BF\u0995\u09BE\u09B0\u09C7\u09B0 \u09B0\u09BE\u09A8\u09CD\u09A8\u09BE\u0998\u09B0, \u09A8\u09BF\u099C\u09C7\u09B0 \u099A\u09CB\u0996\u09C7',
            tapStart:
              '\u09B0\u09BE\u09A8\u09CD\u09A8\u09BE \u09B6\u09C1\u09B0\u09C1 \u0995\u09B0\u09A4\u09C7 \u099F\u09CD\u09AF\u09BE\u09AA \u0995\u09B0\u09C1\u09A8',
            loading: '\u09B2\u09CB\u09A1 \u09B9\u099A\u09CD\u099B\u09C7',
            ready: '\u09AA\u09CD\u09B0\u09B8\u09CD\u09A4\u09C1\u09A4',
            ranks: '\u09B8\u09C7\u09B0\u09BE \u09B6\u09C7\u09AB',
            you: '\u0986\u09AA\u09A8\u09BF',
            beat: '\u0989\u09A0\u09A4\u09C7 {n} \u09AA\u09AF\u09BC\u09C7\u09A8\u09CD\u099F \u099B\u09BE\u09A1\u09BC\u09BE\u09A8',
            rankN: '\u09B0\u200D\u09CD\u09AF\u09BE\u0999\u09CD\u0995 {n}',
            shop: '\u09B0\u09BE\u09A8\u09CD\u09A8\u09BE\u0998\u09B0',
            settings: '\u09B8\u09C7\u099F\u09BF\u0982\u09B8',
            close: '\u09AC\u09A8\u09CD\u09A7',
            max: '\u09B8\u09B0\u09CD\u09AC\u09CB\u099A\u09CD\u099A',
            up_handi: '\u09B9\u09BE\u0981\u09A1\u09BC\u09BF',
            up_handi_d:
              '\u09A8\u09BF\u0996\u09C1\u0981\u09A4 \u09B8\u09AE\u09AF\u09BC\u09C7\u09B0 \u09B8\u09C1\u09AF\u09CB\u0997 \u0986\u09B0\u0993 \u09AC\u09A1\u09BC',
            up_stove: '\u099A\u09C1\u09B2\u09BE',
            up_stove_d:
              '\u0986\u0981\u099A \u09A6\u09CD\u09B0\u09C1\u09A4 \u09AC\u09A6\u09B2\u09BE\u09AF\u09BC',
            up_spice: '\u09AE\u09B6\u09B2\u09BE\u09B0 \u09A4\u09BE\u0995',
            up_spice_d:
              '\u09AA\u09CD\u09B0\u09A4\u09BF \u09B2\u09C7\u09AD\u09C7\u09B2\u09C7 \u09EE% \u09AC\u09C7\u09B6\u09BF \u0995\u09AF\u09BC\u09C7\u09A8',
            lang: '\u09AD\u09BE\u09B7\u09BE',
            music: '\u0997\u09BE\u09A8',
            sfx: '\u09B6\u09AC\u09CD\u09A6',
            fps: 'FPS \u09A6\u09C7\u0996\u09BE\u09A8',
            calm: '\u09B6\u09BE\u09A8\u09CD\u09A4 \u0995\u09CD\u09AF\u09BE\u09AE\u09C7\u09B0\u09BE',
            paused: '\u09AC\u09BF\u09B0\u09A4\u09BF',
            resume: '\u099A\u09BE\u09B2\u09BF\u09AF\u09BC\u09C7 \u09AF\u09BE\u09A8',
            d_hyd:
              '\u09B9\u09BE\u09AF\u09BC\u09A6\u09CD\u09B0\u09BE\u09AC\u09BE\u09A6\u09BF \u09A6\u09AE \u09AC\u09BF\u09B0\u09BF\u09AF\u09BC\u09BE\u09A8\u09BF',
            d_dha:
              '\u09A2\u09BE\u0995\u09BE\u0987 \u0995\u09BE\u099A\u09CD\u099A\u09BF \u09AC\u09BF\u09B0\u09BF\u09AF\u09BC\u09BE\u09A8\u09BF',
            d_kol:
              '\u0995\u09B2\u0995\u09BE\u09A4\u09BE \u09AC\u09BF\u09B0\u09BF\u09AF\u09BC\u09BE\u09A8\u09BF',
            d_luc:
              '\u09B2\u0996\u09A8\u0989\u0987 \u0986\u0993\u09AF\u09BC\u09BE\u09A7\u09BF \u09AC\u09BF\u09B0\u09BF\u09AF\u09BC\u09BE\u09A8\u09BF',
            d_man:
              '\u09AE\u09BE\u09A8\u09CD\u09A6\u09BF \u09B2\u09C7\u09AE\u09BE \u09AD\u09BE\u09A4',
            heat: 'আঁচ',
            d_sin: 'সিন্ধি বিরিয়ানি',
            d_mal: 'মালাবার বিরিয়ানি',
            r_book: 'রেসিপি {a}/{b}',
            t_new: 'নতুন',
            d_nas:
              '\u09A8\u09BE\u09B8\u09BF \u09AC\u09CD\u09B0\u09BF\u09AF\u09BC\u09BE\u09A8\u09BF',
            s1: '\u09AA\u09C7\u0981\u09AF\u09BC\u09BE\u099C \u09AD\u09BE\u099C\u09C1\u09A8',
            s2: '\u09AE\u09B6\u09B2\u09BE \u0995\u09B7\u09BE\u09A8',
            s3: '\u09AD\u09BE\u09A4\u09C7\u09B0 \u09B8\u09CD\u09A4\u09B0 \u09B8\u09BE\u099C\u09BE\u09A8',
            s4: '\u09AE\u09C1\u0996 \u09AC\u09A8\u09CD\u09A7 \u0995\u09B0\u09C7 \u09A6\u09AE\u09C7 \u09A6\u09BF\u09A8',
            s5: '\u0996\u09C1\u09B2\u09C7 \u099A\u09C7\u0996\u09C7 \u09A6\u09C7\u0996\u09C1\u09A8',
            a_lift: '\u09A4\u09C1\u09B2\u09C1\u09A8',
            a_done: '\u09B9\u09AF\u09BC\u09C7\u099B\u09C7',
            a_add: '\u09A6\u09BF\u09A8',
            a_seal: '\u09AC\u09A8\u09CD\u09A7',
            a_open: '\u0996\u09C1\u09B2\u09C1\u09A8',
            a_taste: '\u099A\u09BE\u0996\u09C1\u09A8',
            a_beat: '\u0986\u0981\u099A \u09A6\u09BF\u09A8',
            i_masala: '\u09AE\u09B6\u09B2\u09BE',
            i_curd: '\u09A6\u0987',
            i_meat: '\u09AE\u09BE\u0982\u09B8',
            i_birista: '\u09AC\u09C7\u09B0\u09C7\u09B8\u09CD\u09A4\u09BE',
            i_mint: '\u09AA\u09C1\u09A6\u09BF\u09A8\u09BE',
            i_saffron: '\u099C\u09BE\u09AB\u09B0\u09BE\u09A8 \u09A6\u09C1\u09A7',
            t_stir:
              '\u09AA\u09C7\u0981\u09AF\u09BC\u09BE\u099C \u09A8\u09BE\u09A1\u09BC\u09A4\u09C7 \u099F\u09C7\u09A8\u09C7 \u0986\u09A8\u09C1\u09A8',
            t_flame:
              '\u0986\u0981\u099A \u09AC\u09A6\u09B2\u09BE\u09A4\u09C7 \u09B6\u09BF\u0996\u09BE\u09AF\u09BC \u099F\u09CD\u09AF\u09BE\u09AA \u0995\u09B0\u09C1\u09A8',
            t_lift:
              '\u09B8\u09CB\u09A8\u09BE\u09B2\u09BF \u09B9\u09AF\u09BC\u09C7\u099B\u09C7? \u09A4\u09C1\u09B2\u09C1\u09A8 \u099A\u09BE\u09AA\u09C1\u09A8!',
            t_add:
              '\u09AA\u09CD\u09B0\u09A4\u09BF\u099F\u09BF \u0989\u09AA\u0995\u09B0\u09A3 \u09A6\u09BF\u09A4\u09C7 \u099F\u09CD\u09AF\u09BE\u09AA \u0995\u09B0\u09C1\u09A8',
            t_stir2:
              '\u09A4\u09C7\u09B2 \u099B\u09BE\u09A1\u09BC\u09BE \u09AA\u09B0\u09CD\u09AF\u09A8\u09CD\u09A4 \u09A8\u09BE\u09A1\u09BC\u09C1\u09A8',
            t_done:
              '\u09A4\u09C7\u09B2 \u099B\u09C7\u09A1\u09BC\u09C7\u099B\u09C7\u0964 \u09B9\u09AF\u09BC\u09C7\u099B\u09C7 \u099A\u09BE\u09AA\u09C1\u09A8!',
            t_layer:
              '\u09AD\u09BE\u09A4 \u099B\u09A1\u09BC\u09BE\u09A4\u09C7 \u09AA\u09BE\u09B6\u09C7 \u09B8\u09CB\u09AF\u09BC\u09BE\u0987\u09AA \u0995\u09B0\u09C1\u09A8',
            t_top:
              '\u0989\u09AA\u09B0\u09C7 \u099B\u09BF\u099F\u09BE\u09A4\u09C7 \u099F\u09CD\u09AF\u09BE\u09AA \u0995\u09B0\u09C1\u09A8',
            t_seal:
              '\u09B9\u09BE\u0981\u09A1\u09BC\u09BF\u09B0 \u09AE\u09C1\u0996 \u0986\u099F\u0995\u09BE\u09A4\u09C7 \u099A\u09C7\u09AA\u09C7 \u09A7\u09B0\u09C1\u09A8',
            t_dum:
              '\u0986\u0997\u09C7 \u09A4\u09C0\u09AC\u09CD\u09B0 \u0986\u0981\u099A, \u09A4\u09BE\u09B0\u09AA\u09B0 \u0995\u09AE',
            t_pulse:
              '\u0986\u0997\u09C1\u09A8\u09C7\u09B0 \u09A4\u09BE\u09B2\u09C7 \u099F\u09CD\u09AF\u09BE\u09AA \u0995\u09B0\u09C1\u09A8',
            t_open:
              '\u09A2\u09BE\u0995\u09A8\u09BE \u0996\u09C1\u09B2\u09A4\u09C7 \u0989\u09AA\u09B0\u09C7 \u09B8\u09CB\u09AF\u09BC\u09BE\u0987\u09AA \u0995\u09B0\u09C1\u09A8',
            t_taste:
              '\u09AC\u09BF\u09B0\u09BF\u09AF\u09BC\u09BE\u09A8\u09BF \u099A\u09BE\u0996\u09A4\u09C7 \u099F\u09CD\u09AF\u09BE\u09AA \u0995\u09B0\u09C1\u09A8',
            t_coins:
              '\u0995\u09AF\u09BC\u09C7\u09A8\u09C7 \u09B0\u09BE\u09A8\u09CD\u09A8\u09BE\u0998\u09B0 \u0986\u09AA\u0997\u09CD\u09B0\u09C7\u09A1 \u09B9\u09AF\u09BC',
            t_ranks:
              '\u09AA\u09CD\u09B0\u09A4\u09BF\u09A6\u09CD\u09AC\u09A8\u09CD\u09A6\u09CD\u09AC\u09C0 \u09B6\u09C7\u09AB\u09A6\u09C7\u09B0 \u099B\u09BE\u09A1\u09BC\u09BE\u09A8',
            t_shop:
              '\u09B9\u09BE\u0981\u09A1\u09BC\u09BF \u0993 \u099A\u09C1\u09B2\u09BE \u0986\u09AA\u0997\u09CD\u09B0\u09C7\u09A1 \u0995\u09B0\u09C1\u09A8',
            c_now: '\u098F\u0996\u09A8\u0987!',
            r_taste: '\u09B8\u09CD\u09AC\u09BE\u09A6\u09C7\u09B0 \u09B8\u09CD\u0995\u09CB\u09B0',
            r_coins: '\u0995\u09AF\u09BC\u09C7\u09A8',
            r_next: '\u09AA\u09B0\u09C7\u09B0 \u09AA\u09A6',
            r_retry: '\u0986\u09AC\u09BE\u09B0 \u09B0\u09BE\u0981\u09A7\u09C1\u09A8',
            r_new: '\u09A8\u09A4\u09C1\u09A8 \u09AA\u09A6 \u0986\u09A8\u09B2\u0995!',
            r_rank: '\u09B0\u200D\u09CD\u09AF\u09BE\u0999\u09CD\u0995',
            p_birista: '\u09AC\u09C7\u09B0\u09C7\u09B8\u09CD\u09A4\u09BE',
            p_masala: '\u09AE\u09B6\u09B2\u09BE',
            p_spice: '\u09AE\u09B6\u09B2\u09BE\u09AA\u09BE\u09A4\u09BF',
            p_layers: '\u09B8\u09CD\u09A4\u09B0',
            p_dum: '\u09A6\u09AE',
            p_aroma: '\u0998\u09CD\u09B0\u09BE\u09A3',
            v_perfect: '\u09A8\u09BF\u0996\u09C1\u0981\u09A4!',
            v_great: '\u09A6\u09BE\u09B0\u09C1\u09A3!',
            v_good: '\u09AD\u09BE\u09B2\u09CB',
            v_pale: '\u09AC\u09C7\u09B6\u09BF \u09AB\u09CD\u09AF\u09BE\u0995\u09BE\u09B8\u09C7',
            v_dark: '\u09AC\u09C7\u09B6\u09BF \u0995\u09BE\u09B2\u09CB',
            v_burnt: '\u09AA\u09C1\u09A1\u09BC\u09C7 \u0997\u09C7\u099B\u09C7!',
            v_early: '\u09AC\u09A1\u09CD\u09A1 \u0986\u0997\u09C7',
            v_late: '\u09AC\u09A1\u09CD\u09A1 \u09A6\u09C7\u09B0\u09BF',
            f_burnt:
              '\u09AA\u09C7\u0981\u09AF\u09BC\u09BE\u099C \u09AA\u09C1\u09A1\u09BC\u09C7\u099B\u09C7\u0964 \u0986\u0997\u09C7 \u09A4\u09C1\u09B2\u09C1\u09A8\u0964',
            f_masala:
              '\u09AE\u09B6\u09B2\u09BE \u0995\u09B7\u09C7\u09A8\u09BF\u0964 \u0986\u09B0\u0993 \u09A8\u09BE\u09A1\u09BC\u09C1\u09A8\u0964',
            f_layer: '\u09AD\u09BE\u09A4 \u0986\u09B0\u0993 \u099B\u09A1\u09BC\u09BE\u09A8\u0964',
            f_dum:
              '\u09A6\u09AE\u09C7\u09B0 \u09B8\u09AE\u09AF\u09BC \u0986\u0981\u099A \u0996\u09C7\u09AF\u09BC\u09BE\u09B2 \u09B0\u09BE\u0996\u09C1\u09A8\u0964',
            f_seal:
              '\u09A2\u09BE\u0995\u09A8\u09BE \u09A6\u09BF\u09AF\u09BC\u09C7 \u09AD\u09BE\u09AA \u09AC\u09C7\u09B0\u09BF\u09AF\u09BC\u09C7\u099B\u09C7\u0964',
            f_ok: '\u0986\u09B0\u0993 \u09B8\u09CD\u09A5\u09BF\u09B0 \u0986\u0981\u099A\u09C7 \u099A\u09C7\u09B7\u09CD\u099F\u09BE \u0995\u09B0\u09C1\u09A8\u0964',
            q1: '\u0986\u09B9\u09BE, \u0995\u09C0 \u09B8\u09C1\u09A8\u09CD\u09A6\u09B0 \u0998\u09CD\u09B0\u09BE\u09A3!',
            q2: '\u098F\u0995\u09A6\u09AE \u09A8\u09BF\u0996\u09C1\u0981\u09A4 \u09B0\u09BE\u09A8\u09CD\u09A8\u09BE!',
            q3: '\u0986\u09B0\u09C7\u0995 \u09AA\u09CD\u09B2\u09C7\u099F \u09A6\u09BF\u09A8!',
            q4: '\u0986\u09B0\u09C7\u0995\u099F\u09C1 \u09A6\u09AE \u09A6\u09B0\u0995\u09BE\u09B0\u0964',
            dl_title: '\u0986\u099C\u0995\u09C7\u09B0 \u09AC\u09BF\u09B6\u09C7\u09B7',
            dl_x2: '\u09A6\u09CD\u09AC\u09BF\u0997\u09C1\u09A3 \u0995\u09AF\u09BC\u09C7\u09A8',
            dl_streak: '{n} \u09A6\u09BF\u09A8\u09C7\u09B0 \u09A7\u09BE\u09B0\u09BE',
            dl_bonus: '+{n} \u0995\u09AF\u09BC\u09C7\u09A8',
            r_combo: '\u0995\u09AE\u09CD\u09AC\u09CB \xD7{n}',
            r_shift: '\u09B6\u09BF\u09AB\u099F {a}/{b}',
            r_shiftDone: '\u09B6\u09BF\u09AB\u099F \u09B6\u09C7\u09B7! +{n}',
            lite: '\u09B9\u09BE\u09B2\u0995\u09BE \u0997\u09CD\u09B0\u09BE\u09AB\u09BF\u0995\u09CD\u09B8',
            g_title: '\u09A8\u09BF\u0996\u09C1\u0981\u09A4 \u09B0\u09BE\u09A8\u09CD\u09A8\u09BE',
            g_h1: '\u09E7 \u09AC\u09C7\u09B0\u09C7\u09B8\u09CD\u09A4\u09BE',
            g_h2: '\u09E8 \u09AE\u09B6\u09B2\u09BE',
            g_h3: '\u09E9 \u09B8\u09CD\u09A4\u09B0',
            g_h4: '\u09EA \u09B8\u09BF\u09B2 \u0993 \u09A6\u09AE',
            g_h5: '\u09EB \u0996\u09C1\u09B2\u09C7 \u099A\u09C7\u0996\u09C7 \u09A6\u09C7\u0996\u09BE',
            g_1: '\u09AC\u09A1\u09BC \u0995\u09B0\u09C7 \u09A8\u09BE\u09A1\u09BC\u09C1\u09A8 \u09AF\u09BE\u09A4\u09C7 \u09B8\u09AC \u09AA\u09C7\u0981\u09AF\u09BC\u09BE\u099C \u09B8\u09AE\u09BE\u09A8 \u09AD\u09BE\u099C\u09BE \u09B9\u09AF\u09BC\u0964 \u09AC\u09CB\u09A4\u09BE\u09AE \u099C\u09CD\u09AC\u09B2\u09C7 \u0989\u09A0\u09B2\u09C7\u0987 (\u09B8\u09CB\u09A8\u09BE\u09B2\u09BF, \u0997\u09BE\u09A2\u09BC \u09A8\u09AF\u09BC) \u09A4\u09C1\u09B2\u09C1\u09A8 \u099A\u09BE\u09AA\u09C1\u09A8\u0964',
            g_2: '\u09AA\u09CD\u09B0\u09A4\u09BF\u099F\u09BF \u0987\u0999\u09CD\u0997\u09BF\u09A4\u09C7\u09B0 \u09E8 \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1\u09C7\u09B0 \u09AE\u09A7\u09CD\u09AF\u09C7 \u09AE\u09B6\u09B2\u09BE, \u09A6\u0987, \u09A4\u09BE\u09B0\u09AA\u09B0 \u09AE\u09BE\u0982\u09B8 \u099A\u09BE\u09AA\u09C1\u09A8\u0964 \u09A8\u09BE\u09A1\u09BC\u09A4\u09C7 \u09A5\u09BE\u0995\u09C1\u09A8, \u09AC\u09CB\u09A4\u09BE\u09AE \u099C\u09CD\u09AC\u09B2\u09B2\u09C7 \u09B6\u09C7\u09B7 \u099A\u09BE\u09AA\u09C1\u09A8\u0964',
            g_3: '\u09AA\u09C1\u09B0\u09CB \u09B9\u09BE\u0981\u09A1\u09BC\u09BF \u099C\u09C1\u09A1\u09BC\u09C7 \u09B8\u09CB\u09AF\u09BC\u09BE\u0987\u09AA \u0995\u09B0\u09C7 \u09AD\u09BE\u09A4\u09C7\u09B0 \u09B8\u09CD\u09A4\u09B0 \u099B\u09A1\u09BC\u09BE\u09A8, \u09A4\u09BE\u09B0\u09AA\u09B0 \u09A6\u09CD\u09B0\u09C1\u09A4 (\u09EA \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1\u09C7\u09B0 \u0995\u09AE) \u099F\u09AA\u09BF\u0982 \u099A\u09BE\u09AA\u09C1\u09A8\u0964',
            g_4: '\u09AC\u09C3\u09A4\u09CD\u09A4 \u09AD\u09B0\u09BE \u09AA\u09B0\u09CD\u09AF\u09A8\u09CD\u09A4 \u09AC\u09CB\u09A4\u09BE\u09AE \u099A\u09C7\u09AA\u09C7 \u09A7\u09B0\u09C1\u09A8\u0964 \u09AA\u09CD\u09B0\u09A5\u09AE \u09E9 \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1 \u09AC\u09C7\u09B6\u09BF \u0986\u0981\u099A, \u09A4\u09BE\u09B0\u09AA\u09B0 \u0995\u09AE\u0964 \u09AA\u09CD\u09B0\u09A4\u09BF\u099F\u09BF \u0986\u0997\u09C1\u09A8\u09C7\u09B0 \u09AC\u09BF\u099F\u09C7 \u099A\u09BE\u09AA\u09C1\u09A8\u0964',
            g_5: '\u09A2\u09BE\u0995\u09A8\u09BE \u0996\u09C1\u09B2\u09A4\u09C7 \u0993\u09AA\u09B0\u09C7 \u09B8\u09CB\u09AF\u09BC\u09BE\u0987\u09AA \u0995\u09B0\u09C1\u09A8, \u09A4\u09BE\u09B0\u09AA\u09B0 \u099A\u09BE\u09AA \u09A6\u09BF\u09AF\u09BC\u09C7 \u099A\u09C7\u0996\u09C7 \u09A6\u09C7\u0996\u09C1\u09A8\u0964 \u09EF\u09E6+ \u09AA\u09AF\u09BC\u09C7\u09A8\u09CD\u099F \u09AE\u09BE\u09A8\u09C7 \u09A8\u09BF\u0996\u09C1\u0981\u09A4\u0964',
            guide: '\u0997\u09BE\u0987\u09A1',
            q_gold:
              '\u09AB\u09B0\u09AE\u09BE\u09AF\u09BC\u09C7\u09B6: \u09B8\u09CB\u09A8\u09BE\u09B2\u09BF \u09AA\u09C7\u0981\u09AF\u09BC\u09BE\u099C',
            q_layer:
              '\u09AB\u09B0\u09AE\u09BE\u09AF\u09BC\u09C7\u09B6: \u09A8\u09BF\u0996\u09C1\u0981\u09A4 \u09B8\u09CD\u09A4\u09B0',
            q_dum:
              '\u09AB\u09B0\u09AE\u09BE\u09AF\u09BC\u09C7\u09B6: \u099C\u09CB\u09B0\u09BE\u09B2\u09CB \u09A6\u09AE',
            q_aroma:
              '\u09AB\u09B0\u09AE\u09BE\u09AF\u09BC\u09C7\u09B6: \u09A6\u09BE\u09B0\u09C1\u09A3 \u0998\u09CD\u09B0\u09BE\u09A3',
            q_spice:
              '\u09AB\u09B0\u09AE\u09BE\u09AF\u09BC\u09C7\u09B6: \u09B8\u09AC \u09AE\u09B6\u09B2\u09BE',
            q_ace:
              '\u09AB\u09B0\u09AE\u09BE\u09AF\u09BC\u09C7\u09B6: \u09EF\u09E6+ \u09B8\u09CD\u0995\u09CB\u09B0',
            r_wishOK:
              '\u09AB\u09B0\u09AE\u09BE\u09AF\u09BC\u09C7\u09B6 \u09AA\u09C2\u09B0\u09CD\u09A3 +{n}',
            r_wishNo: '\u09AB\u09B0\u09AE\u09BE\u09AF\u09BC\u09C7\u09B6 \u09AE\u09BF\u09B8',
            f0: '\u09AC\u09C7\u09B0\u09C7\u09B8\u09CD\u09A4\u09BE \u09AC\u09BF\u09B0\u09BF\u09AF\u09BC\u09BE\u09A8\u09BF\u09A4\u09C7 \u09AE\u09BF\u09B7\u09CD\u099F\u09BF \u0997\u09AD\u09C0\u09B0\u09A4\u09BE \u0986\u09A8\u09C7\u0964',
            f1: '\u099C\u09BE\u09AB\u09B0\u09BE\u09A8 \u0993\u09AA\u09B0\u09C7\u09B0 \u09AD\u09BE\u09A4\u09C7\u09B0 \u09B8\u09CD\u09A4\u09B0\u09C7 \u09B0\u0982 \u0993 \u0998\u09CD\u09B0\u09BE\u09A3 \u09A6\u09C7\u09AF\u09BC\u0964',
            f2: '\u09A6\u09AE \u09AE\u09BE\u09A8\u09C7 \u09B9\u09BE\u0981\u09A1\u09BC\u09BF \u09B8\u09BF\u09B2 \u0995\u09B0\u09BE, \u09AF\u09BE\u09A4\u09C7 \u09AD\u09BE\u09AA\u09C7 \u09B8\u09AC \u09B8\u09C7\u09A6\u09CD\u09A7 \u09B9\u09AF\u09BC\u0964',
            f3: '\u09B8\u09BF\u09B2\u09C7\u09B0 \u09AA\u09B0 \u0995\u09AE \u0986\u0981\u099A \u09AD\u09BE\u09A4\u0995\u09C7 \u09AA\u09C1\u09A1\u09BC\u09A4\u09C7 \u09A6\u09C7\u09AF\u09BC \u09A8\u09BE\u0964',
            f4: '\u0995\u09BE\u099A\u09CD\u099A\u09BF \u09AC\u09BF\u09B0\u09BF\u09AF\u09BC\u09BE\u09A8\u09BF\u09A4\u09C7 \u09AE\u09C7\u09B0\u09BF\u09A8\u09C7\u099F \u0995\u09B0\u09BE \u0995\u09BE\u0981\u099A\u09BE \u09AE\u09BE\u0982\u09B8 \u09AD\u09BE\u09A4\u09C7\u09B0 \u09B8\u09BE\u09A5\u09C7 \u09B0\u09BE\u09A8\u09CD\u09A8\u09BE \u09B9\u09AF\u09BC\u0964',
            f5: '\u09A6\u0987 \u09AE\u09BE\u0982\u09B8 \u09A8\u09B0\u09AE \u0995\u09B0\u09C7 \u0993 \u099D\u09BE\u09B2 \u09B8\u09BE\u09AE\u09B2\u09BE\u09AF\u09BC\u0964',
            tapNext:
              '\u099A\u09BE\u09B2\u09BF\u09AF\u09BC\u09C7 \u09AF\u09C7\u09A4\u09C7 \u099F\u09CD\u09AF\u09BE\u09AA \u0995\u09B0\u09C1\u09A8',
          },
          vi: {
            logo: 'DUM BIRYANI',
            sub: 'M\xD4 PH\u1ECENG N\u1EA4U \u0102N',
            pov: 'B\u1EBFp th\u1EADt, g\xF3c nh\xECn th\u1EE9 nh\u1EA5t',
            tapStart: 'Ch\u1EA1m b\u1EA5t k\u1EF3 \u0111\xE2u \u0111\u1EC3 n\u1EA5u',
            loading: '\u0110ang t\u1EA3i',
            ready: 'S\u1EB5n s\xE0ng',
            ranks: '\u0110\u1EA7u b\u1EBFp h\xE0ng \u0111\u1EA7u',
            you: 'B\u1EA1n',
            beat: 'V\u01B0\u1EE3t {n} \u0111i\u1EC3m \u0111\u1EC3 l\xEAn h\u1EA1ng',
            rankN: 'H\u1EA1ng {n}',
            shop: 'Nh\xE0 b\u1EBFp',
            settings: 'C\xE0i \u0111\u1EB7t',
            close: '\u0110\xF3ng',
            max: 'T\u1ED0I \u0110A',
            up_handi: 'N\u1ED3i handi',
            up_handi_d: 'Kho\u1EA3ng th\u1EDDi gian ho\xE0n h\u1EA3o r\u1ED9ng h\u01A1n',
            up_stove: 'B\u1EBFp',
            up_stove_d: 'L\u1EEDa ph\u1EA3n \u1EE9ng nhanh h\u01A1n',
            up_spice: 'K\u1EC7 gia v\u1ECB',
            up_spice_d: '+8% xu m\u1ED7i c\u1EA5p',
            lang: 'Ng\xF4n ng\u1EEF',
            music: 'Nh\u1EA1c',
            sfx: '\xC2m thanh',
            fps: 'Hi\u1EC7n FPS',
            calm: 'Camera \xEAm',
            paused: 'T\u1EA1m d\u1EEBng',
            resume: 'Ti\u1EBFp t\u1EE5c',
            d_hyd: 'Biryani Dum Hyderabad',
            d_dha: 'Biryani Kacchi Dhaka',
            d_kol: 'Biryani Kolkata',
            d_luc: 'Biryani Awadhi Lucknow',
            d_man: 'C\u01A1m Mandi th\u1ECBt c\u1EEBu',
            heat: 'Lửa',
            d_sin: 'Biryani Sindhi',
            d_mal: 'Biryani Malabar',
            r_book: 'Công thức {a}/{b}',
            t_new: 'Mới',
            d_nas: 'Nasi Briyani',
            s1: 'Chi\xEAn h\xE0nh',
            s2: 'N\u1EA5u masala',
            s3: 'X\u1EBFp c\xE1c l\u1EDBp c\u01A1m',
            s4: 'Ni\xEAm k\xEDn v\xE0 \u1EE7 dum',
            s5: 'M\u1EDF n\u1EAFp v\xE0 n\u1EBFm',
            a_lift: 'V\u1EDBt',
            a_done: 'Xong',
            a_add: 'Th\xEAm',
            a_seal: 'Ni\xEAm',
            a_open: 'M\u1EDF',
            a_taste: 'N\u1EBFm',
            a_beat: 'Th\u1ED5i l\u1EEDa',
            i_masala: 'Masala',
            i_curd: 'S\u1EEFa chua',
            i_meat: 'Th\u1ECBt',
            i_birista: 'H\xE0nh phi',
            i_mint: 'B\u1EA1c h\xE0',
            i_saffron: 'S\u1EEFa ngh\u1EC7 t\xE2y',
            t_stir: 'K\xE9o \u0111\u1EC3 \u0111\u1EA3o h\xE0nh',
            t_flame: 'Ch\u1EA1m ng\u1ECDn l\u1EEDa \u0111\u1EC3 \u0111\u1ED5i l\u1EEDa',
            t_lift: 'V\xE0ng n\xE2u r\u1ED3i? Ch\u1EA1m V\u1EDBt!',
            t_add: 'Ch\u1EA1m \u0111\u1EC3 th\xEAm t\u1EEBng nguy\xEAn li\u1EC7u',
            t_stir2: '\u0110\u1EA3o \u0111\u1EBFn khi d\u1EA7u t\xE1ch ra',
            t_done: 'D\u1EA7u \u0111\xE3 t\xE1ch. Ch\u1EA1m Xong!',
            t_layer: 'Vu\u1ED1t ngang \u0111\u1EC3 d\xE0n c\u01A1m',
            t_top: 'Ch\u1EA1m \u0111\u1EC3 r\u1EAFc l\xEAn tr\xEAn',
            t_seal: 'Gi\u1EEF \u0111\u1EC3 ni\xEAm k\xEDn n\u1ED3i',
            t_dum: 'L\u1EEDa l\u1EDBn tr\u01B0\u1EDBc, r\u1ED3i l\u1EEDa nh\u1ECF',
            t_pulse: 'Ch\u1EA1m theo nh\u1ECBp l\u1EEDa',
            t_open: 'Vu\u1ED1t l\xEAn \u0111\u1EC3 m\u1EDF n\u1EAFp',
            t_taste: 'Ch\u1EA1m \u0111\u1EC3 n\u1EBFm biryani',
            t_coins: 'Xu gi\xFAp n\xE2ng c\u1EA5p b\u1EBFp',
            t_ranks: 'V\u01B0\u1EE3t \u0111\u1EA7u b\u1EBFp kh\xE1c \u0111\u1EC3 l\xEAn h\u1EA1ng',
            t_shop: 'N\xE2ng c\u1EA5p n\u1ED3i v\xE0 b\u1EBFp',
            c_now: 'Ngay!',
            r_taste: '\u0110i\u1EC3m h\u01B0\u01A1ng v\u1ECB',
            r_coins: 'Xu',
            r_next: 'M\xF3n ti\u1EBFp theo',
            r_retry: 'N\u1EA5u l\u1EA1i',
            r_new: 'M\u1EDF kh\xF3a m\xF3n m\u1EDBi!',
            r_rank: 'H\u1EA1ng',
            p_birista: 'H\xE0nh phi',
            p_masala: 'Masala',
            p_spice: 'Gia v\u1ECB',
            p_layers: 'L\u1EDBp c\u01A1m',
            p_dum: 'Dum',
            p_aroma: 'M\xF9i th\u01A1m',
            v_perfect: 'Ho\xE0n h\u1EA3o!',
            v_great: 'Tuy\u1EC7t!',
            v_good: 'T\u1ED1t',
            v_pale: 'Qu\xE1 nh\u1EA1t',
            v_dark: 'Qu\xE1 s\u1EABm',
            v_burnt: 'Ch\xE1y r\u1ED3i!',
            v_early: 'Qu\xE1 s\u1EDBm',
            v_late: 'Qu\xE1 mu\u1ED9n',
            f_burnt: 'H\xE0nh b\u1ECB ch\xE1y. V\u1EDBt s\u1EDBm h\u01A1n.',
            f_masala: 'Masala ch\u01B0a ch\xEDn. \u0110\u1EA3o l\xE2u h\u01A1n.',
            f_layer: 'D\xE0n c\u01A1m r\u1ED9ng h\u01A1n.',
            f_dum: 'Ch\xFA \xFD l\u1EEDa khi \u1EE7 dum.',
            f_seal: 'N\u1EAFp b\u1ECB r\xF2 h\u01A1i.',
            f_ok: 'Th\u1EED gi\u1EEF l\u1EEDa \u1ED5n \u0111\u1ECBnh h\u01A1n.',
            q1: '\xD4i, th\u01A1m qu\xE1!',
            q2: 'N\u1EA5u ho\xE0n h\u1EA3o!',
            q3: 'Cho th\xEAm m\u1ED9t \u0111\u0129a n\u1EEFa!',
            q4: 'C\u1EA7n \u1EE7 dum th\xEAm ch\xFAt n\u1EEFa.',
            dl_title: 'M\xF3n \u0111\u1EB7c bi\u1EC7t h\xF4m nay',
            dl_x2: 'x2 xu',
            dl_streak: 'Chu\u1ED7i {n} ng\xE0y',
            dl_bonus: '+{n} xu',
            r_combo: 'Combo x{n}',
            r_shift: 'Ca {a}/{b}',
            r_shiftDone: 'Xong ca! +{n}',
            lite: '\u0110\u1ED3 h\u1ECDa nh\u1EB9',
            g_title: 'N\u1EA5u th\u1EADt ho\xE0n h\u1EA3o',
            g_h1: '1 H\xE0nh phi',
            g_h2: '2 Masala',
            g_h3: '3 C\xE1c l\u1EDBp',
            g_h4: '4 \u0110\u1EADy k\xEDn v\xE0 dum',
            g_h5: '5 M\u1EDF v\xE0 n\u1EBFm',
            g_1: '\u0110\u1EA3o r\u1ED9ng \u0111\u1EC3 h\xE0nh ch\xEDn v\xE0ng \u0111\u1EC1u. Ch\u1EA1m Nh\u1EA5c ngay khi n\xFAt s\xE1ng l\xEAn (v\xE0ng, kh\xF4ng s\u1EABm).',
            g_2: 'Ch\u1EA1m masala, s\u1EEFa chua r\u1ED3i th\u1ECBt trong 2 gi\xE2y sau m\u1ED7i g\u1EE3i \xFD. C\u1EE9 \u0111\u1EA3o, ch\u1EA1m Xong khi n\xFAt s\xE1ng.',
            g_3: 'Vu\u1ED1t kh\u1EAFp n\u1ED3i \u0111\u1EC3 d\xE0n t\u1EEBng l\u1EDBp c\u01A1m, r\u1ED3i ch\u1EA1m topping th\u1EADt nhanh (d\u01B0\u1EDBi 4 gi\xE2y).',
            g_4: 'Gi\u1EEF n\xFAt \u0111\u1EBFn khi v\xF2ng \u0111\u1EA7y. L\u1EEDa l\u1EDBn 3 gi\xE2y \u0111\u1EA7u r\u1ED3i l\u1EEDa nh\u1ECF. Ch\u1EA1m theo t\u1EEBng nh\u1ECBp l\u1EEDa.',
            g_5: 'Vu\u1ED1t l\xEAn \u0111\u1EC3 m\u1EDF n\u1EAFp, r\u1ED3i ch\u1EA1m \u0111\u1EC3 n\u1EBFm. T\u1EEB 90 \u0111i\u1EC3m l\xE0 ho\xE0n h\u1EA3o.',
            guide: 'H\u01B0\u1EDBng d\u1EABn',
            q_gold: 'Y\xEAu c\u1EA7u: h\xE0nh v\xE0ng',
            q_layer: 'Y\xEAu c\u1EA7u: l\u1EDBp c\u01A1m \u0111\u1EB9p',
            q_dum: 'Y\xEAu c\u1EA7u: dum chu\u1EA9n',
            q_aroma: 'Y\xEAu c\u1EA7u: th\u01A1m n\u1EE9c',
            q_spice: 'Y\xEAu c\u1EA7u: \u0111\u1EE7 gia v\u1ECB',
            q_ace: 'Y\xEAu c\u1EA7u: tr\xEAn 90 \u0111i\u1EC3m',
            r_wishOK: '\u0110\u1EA1t y\xEAu c\u1EA7u +{n}',
            r_wishNo: 'Tr\u01B0\u1EE3t y\xEAu c\u1EA7u',
            f0: 'Birista (h\xE0nh chi\xEAn) t\u1EA1o v\u1ECB ng\u1ECDt s\xE2u cho biryani.',
            f1: 'Ngh\u1EC7 t\xE2y t\u1EA1o m\xE0u v\xE0 h\u01B0\u01A1ng cho l\u1EDBp c\u01A1m tr\xEAn c\xF9ng.',
            f2: 'Dum l\xE0 \u0111\u1EADy k\xEDn n\u1ED3i \u0111\u1EC3 h\u01A1i n\u01B0\u1EDBc n\u1EA5u ch\xEDn m\u1ECDi th\u1EE9.',
            f3: 'L\u1EEDa nh\u1ECF sau khi \u0111\u1EADy gi\xFAp c\u01A1m kh\xF4ng b\u1ECB ch\xE1y.',
            f4: 'Biryani kacchi n\u1EA5u th\u1ECBt s\u1ED1ng \u0111\xE3 \u01B0\u1EDBp c\xF9ng v\u1EDBi c\u01A1m.',
            f5: 'S\u1EEFa chua l\xE0m m\u1EC1m th\u1ECBt v\xE0 c\xE2n b\u1EB1ng v\u1ECB cay.',
            tapNext: 'Ch\u1EA1m \u0111\u1EC3 ti\u1EBFp t\u1EE5c',
          },
          id: {
            logo: 'DUM BIRYANI',
            sub: 'SIMULATOR MASAK',
            pov: 'Dapur nyata, sudut pandang orang pertama',
            tapStart: 'Ketuk di mana saja untuk masak',
            loading: 'Memuat',
            ready: 'Siap',
            ranks: 'Koki Teratas',
            you: 'Kamu',
            beat: 'Lampaui {n} poin untuk naik',
            rankN: 'Peringkat {n}',
            shop: 'Dapur',
            settings: 'Pengaturan',
            close: 'Tutup',
            max: 'MAKS',
            up_handi: 'Handi',
            up_handi_d: 'Jendela waktu sempurna lebih lebar',
            up_stove: 'Kompor',
            up_stove_d: 'Api lebih cepat bereaksi',
            up_spice: 'Rak bumbu',
            up_spice_d: '+8% koin per level',
            lang: 'Bahasa',
            music: 'Musik',
            sfx: 'Suara',
            fps: 'Tampilkan FPS',
            calm: 'Kamera tenang',
            paused: 'Jeda',
            resume: 'Lanjut',
            d_hyd: 'Biryani Dum Hyderabad',
            d_dha: 'Biryani Kacchi Dhaka',
            d_kol: 'Biryani Kolkata',
            d_luc: 'Biryani Awadhi Lucknow',
            d_man: 'Nasi Mandi Kambing',
            heat: 'Api',
            d_sin: 'Biryani Sindhi',
            d_mal: 'Biryani Malabar',
            r_book: 'Resep {a}/{b}',
            t_new: 'Baru',
            d_nas: 'Nasi Briyani',
            s1: 'Goreng bawang',
            s2: 'Masak bumbu masala',
            s3: 'Susun lapisan nasi',
            s4: 'Tutup rapat dan dum',
            s5: 'Buka dan cicipi',
            a_lift: 'Angkat',
            a_done: 'Selesai',
            a_add: 'Tambah',
            a_seal: 'Segel',
            a_open: 'Buka',
            a_taste: 'Cicip',
            a_beat: 'Besarkan',
            i_masala: 'Masala',
            i_curd: 'Yogurt',
            i_meat: 'Daging',
            i_birista: 'Bawang goreng',
            i_mint: 'Mint',
            i_saffron: 'Susu saffron',
            t_stir: 'Geser untuk mengaduk bawang',
            t_flame: 'Ketuk api untuk ubah panas',
            t_lift: 'Sudah keemasan? Ketuk Angkat!',
            t_add: 'Ketuk untuk menambah tiap bahan',
            t_stir2: 'Aduk sampai minyak memisah',
            t_done: 'Minyak sudah pecah. Ketuk Selesai!',
            t_layer: 'Geser melintang untuk ratakan nasi',
            t_top: 'Ketuk untuk menaburkan',
            t_seal: 'Tahan untuk menyegel handi',
            t_dum: 'Api besar dulu, lalu kecil',
            t_pulse: 'Ketuk mengikuti irama api',
            t_open: 'Geser ke atas untuk buka tutup',
            t_taste: 'Ketuk untuk mencicipi biryani',
            t_coins: 'Koin untuk upgrade dapurmu',
            t_ranks: 'Kalahkan koki lain untuk naik',
            t_shop: 'Upgrade handi dan kompormu',
            c_now: 'Sekarang!',
            r_taste: 'Skor rasa',
            r_coins: 'Koin',
            r_next: 'Hidangan berikutnya',
            r_retry: 'Masak lagi',
            r_new: 'Hidangan baru terbuka!',
            r_rank: 'Peringkat',
            p_birista: 'Bawang',
            p_masala: 'Masala',
            p_spice: 'Rempah',
            p_layers: 'Lapisan',
            p_dum: 'Dum',
            p_aroma: 'Aroma',
            v_perfect: 'Sempurna!',
            v_great: 'Hebat!',
            v_good: 'Bagus',
            v_pale: 'Terlalu pucat',
            v_dark: 'Terlalu gelap',
            v_burnt: 'Gosong!',
            v_early: 'Terlalu cepat',
            v_late: 'Terlalu lambat',
            f_burnt: 'Bawang gosong. Angkat lebih cepat.',
            f_masala: 'Masala belum matang. Aduk lebih lama.',
            f_layer: 'Ratakan nasi lebih lebar.',
            f_dum: 'Jaga api saat dum.',
            f_seal: 'Segel bocor uap.',
            f_ok: 'Coba api yang lebih stabil.',
            q1: 'Wah, harum sekali!',
            q2: 'Matangnya pas banget!',
            q3: 'Tambah satu piring lagi!',
            q4: 'Kurang lama didum sedikit.',
            dl_title: 'Spesial hari ini',
            dl_x2: 'x2 koin',
            dl_streak: 'Beruntun {n} hari',
            dl_bonus: '+{n} koin',
            r_combo: 'Kombo x{n}',
            r_shift: 'Shift {a}/{b}',
            r_shiftDone: 'Shift selesai! +{n}',
            lite: 'Grafis ringan',
            g_title: 'Masak sempurna',
            g_h1: '1 Birista',
            g_h2: '2 Masala',
            g_h3: '3 Lapisan',
            g_h4: '4 Tutup dan dum',
            g_h5: '5 Buka dan cicipi',
            g_1: 'Aduk lebar agar semua bawang matang merata. Ketuk Angkat saat tombol menyala (emas, bukan gelap).',
            g_2: 'Ketuk masala, yogurt, lalu daging dalam 2 detik setelah tiap petunjuk. Terus aduk, ketuk Selesai saat tombol menyala.',
            g_3: 'Geser di seluruh panci untuk meratakan tiap lapisan nasi, lalu ketuk topping cepat (di bawah 4 detik).',
            g_4: 'Tahan tombol sampai cincin penuh. Api besar 3 detik pertama, lalu kecil. Ketuk setiap ketukan api.',
            g_5: 'Geser ke atas untuk membuka tutup, lalu ketuk untuk mencicipi. Skor 90+ berarti sempurna.',
            guide: 'Panduan',
            q_gold: 'Pesanan: bawang emas',
            q_layer: 'Pesanan: lapisan sempurna',
            q_dum: 'Pesanan: dum mantap',
            q_aroma: 'Pesanan: aroma harum',
            q_spice: 'Pesanan: semua bumbu',
            q_ace: 'Pesanan: skor 90+',
            r_wishOK: 'Pesanan tercapai +{n}',
            r_wishNo: 'Pesanan meleset',
            f0: 'Birista (bawang goreng) memberi rasa manis yang dalam pada biryani.',
            f1: 'Saffron mewarnai dan mengharumkan lapisan nasi teratas.',
            f2: 'Dum artinya menutup panci agar uapnya memasak semuanya.',
            f3: 'Api kecil setelah ditutup mencegah nasi gosong.',
            f4: 'Biryani kacchi memasak daging mentah berbumbu bersama nasi.',
            f5: 'Yogurt melunakkan daging dan menyeimbangkan pedas.',
            tapNext: 'Ketuk untuk lanjut',
          },
          hi: {
            logo: '\u0926\u092E \u092C\u093F\u0930\u092F\u093E\u0928\u0940',
            sub: '\u0915\u0941\u0915\u093F\u0902\u0917 \u0938\u093F\u092E\u0941\u0932\u0947\u091F\u0930',
            pov: '\u0905\u0938\u0932\u0940 \u0930\u0938\u094B\u0908, \u0906\u092A\u0915\u0940 \u0928\u091C\u093C\u0930 \u0938\u0947',
            tapStart:
              '\u092A\u0915\u093E\u0928\u093E \u0936\u0941\u0930\u0942 \u0915\u0930\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u0915\u0939\u0940\u0902 \u092D\u0940 \u091F\u0948\u092A \u0915\u0930\u0947\u0902',
            loading: '\u0932\u094B\u0921 \u0939\u094B \u0930\u0939\u093E \u0939\u0948',
            ready: '\u0924\u0948\u092F\u093E\u0930',
            ranks: '\u091F\u0949\u092A \u0936\u0947\u092B',
            you: '\u0906\u092A',
            beat: '\u090A\u092A\u0930 \u091A\u0922\u093C\u0928\u0947 \u0915\u094B {n} \u0905\u0902\u0915 \u092A\u093E\u0930 \u0915\u0930\u0947\u0902',
            rankN: '\u0930\u0948\u0902\u0915 {n}',
            shop: '\u0930\u0938\u094B\u0908',
            settings: '\u0938\u0947\u091F\u093F\u0902\u0917',
            close: '\u092C\u0902\u0926 \u0915\u0930\u0947\u0902',
            max: '\u0905\u0927\u093F\u0915\u0924\u092E',
            up_handi: '\u0939\u093E\u0902\u0921\u0940',
            up_handi_d:
              '\u0938\u0939\u0940 \u0938\u092E\u092F \u0915\u0940 \u0916\u093F\u0921\u093C\u0915\u0940 \u092C\u0921\u093C\u0940',
            up_stove: '\u091A\u0942\u0932\u094D\u0939\u093E',
            up_stove_d:
              '\u0906\u0901\u091A \u091C\u0932\u094D\u0926\u0940 \u092C\u0926\u0932\u0924\u0940 \u0939\u0948',
            up_spice: '\u092E\u0938\u093E\u0932\u093E \u0930\u0948\u0915',
            up_spice_d:
              '\u0939\u0930 \u0932\u0947\u0935\u0932 \u092A\u0930 8% \u091C\u093C\u094D\u092F\u093E\u0926\u093E \u0938\u093F\u0915\u094D\u0915\u0947',
            lang: '\u092D\u093E\u0937\u093E',
            music: '\u0938\u0902\u0917\u0940\u0924',
            sfx: '\u0906\u0935\u093E\u091C\u093C',
            fps: 'FPS \u0926\u093F\u0916\u093E\u090F\u0901',
            calm: '\u0936\u093E\u0902\u0924 \u0915\u0948\u092E\u0930\u093E',
            paused: '\u0930\u0941\u0915\u093E \u0939\u0941\u0906',
            resume: '\u091C\u093E\u0930\u0940 \u0930\u0916\u0947\u0902',
            d_hyd:
              '\u0939\u0948\u0926\u0930\u093E\u092C\u093E\u0926\u0940 \u0926\u092E \u092C\u093F\u0930\u092F\u093E\u0928\u0940',
            d_dha:
              '\u0922\u093E\u0915\u093E \u0915\u091A\u094D\u091A\u0940 \u092C\u093F\u0930\u092F\u093E\u0928\u0940',
            d_kol:
              '\u0915\u094B\u0932\u0915\u093E\u0924\u093E \u092C\u093F\u0930\u092F\u093E\u0928\u0940',
            d_luc:
              '\u0932\u0916\u0928\u0935\u0940 \u0905\u0935\u0927\u0940 \u092C\u093F\u0930\u092F\u093E\u0928\u0940',
            d_man: '\u092E\u0902\u0926\u0940 \u092E\u091F\u0928 \u0930\u093E\u0907\u0938',
            heat: 'आँच',
            d_sin: 'सिंधी बिरयानी',
            d_mal: 'मालाबार बिरयानी',
            r_book: 'रेसिपी {a}/{b}',
            t_new: 'नया',
            d_nas: '\u0928\u093E\u0938\u0940 \u092C\u094D\u0930\u093F\u092F\u093E\u0928\u0940',
            s1: '\u092A\u094D\u092F\u093E\u091C\u093C \u0924\u0932\u0947\u0902',
            s2: '\u092E\u0938\u093E\u0932\u093E \u092D\u0942\u0928\u0947\u0902',
            s3: '\u091A\u093E\u0935\u0932 \u0915\u0940 \u092A\u0930\u0924\u0947\u0902 \u0932\u0917\u093E\u090F\u0901',
            s4: '\u0938\u0940\u0932 \u0915\u0930\u0947\u0902 \u0914\u0930 \u0926\u092E \u0926\u0947\u0902',
            s5: '\u0916\u094B\u0932\u0947\u0902 \u0914\u0930 \u091A\u0916\u0947\u0902',
            a_lift: '\u0928\u093F\u0915\u093E\u0932\u0947\u0902',
            a_done: '\u0939\u094B \u0917\u092F\u093E',
            a_add: '\u0921\u093E\u0932\u0947\u0902',
            a_seal: '\u0938\u0940\u0932',
            a_open: '\u0916\u094B\u0932\u0947\u0902',
            a_taste: '\u091A\u0916\u0947\u0902',
            a_beat: '\u0906\u0901\u091A \u0926\u0947\u0902',
            i_masala: '\u092E\u0938\u093E\u0932\u093E',
            i_curd: '\u0926\u0939\u0940',
            i_meat: '\u092E\u093E\u0902\u0938',
            i_birista: '\u092C\u093F\u0930\u093F\u0938\u094D\u0924\u093E',
            i_mint: '\u092A\u0941\u0926\u0940\u0928\u093E',
            i_saffron: '\u0915\u0947\u0938\u0930 \u0926\u0942\u0927',
            t_stir:
              '\u092A\u094D\u092F\u093E\u091C\u093C \u091A\u0932\u093E\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u0916\u0940\u0902\u091A\u0947\u0902',
            t_flame:
              '\u0906\u0901\u091A \u092C\u0926\u0932\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u0932\u094C \u092A\u0930 \u091F\u0948\u092A \u0915\u0930\u0947\u0902',
            t_lift:
              '\u0938\u0941\u0928\u0939\u0930\u093E \u0939\u0941\u0906? \u0928\u093F\u0915\u093E\u0932\u0947\u0902 \u0926\u092C\u093E\u090F\u0901!',
            t_add:
              '\u0939\u0930 \u0938\u093E\u092E\u0917\u094D\u0930\u0940 \u0921\u093E\u0932\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u091F\u0948\u092A \u0915\u0930\u0947\u0902',
            t_stir2:
              '\u0924\u0947\u0932 \u091B\u094B\u0921\u093C\u0928\u0947 \u0924\u0915 \u091A\u0932\u093E\u0924\u0947 \u0930\u0939\u0947\u0902',
            t_done:
              '\u0924\u0947\u0932 \u0905\u0932\u0917 \u0939\u094B \u0917\u092F\u093E\u0964 \u0939\u094B \u0917\u092F\u093E \u0926\u092C\u093E\u090F\u0901!',
            t_layer:
              '\u091A\u093E\u0935\u0932 \u092B\u0948\u0932\u093E\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u0906\u0921\u093C\u093E \u0938\u094D\u0935\u093E\u0907\u092A \u0915\u0930\u0947\u0902',
            t_top:
              '\u090A\u092A\u0930 \u0938\u0947 \u0921\u093E\u0932\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u091F\u0948\u092A \u0915\u0930\u0947\u0902',
            t_seal:
              '\u0939\u093E\u0902\u0921\u0940 \u0938\u0940\u0932 \u0915\u0930\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u0926\u092C\u093E\u090F \u0930\u0916\u0947\u0902',
            t_dum:
              '\u092A\u0939\u0932\u0947 \u0924\u0947\u091C\u093C \u0906\u0901\u091A, \u092B\u093F\u0930 \u0927\u0940\u092E\u0940',
            t_pulse:
              '\u0906\u0917 \u0915\u0940 \u0924\u093E\u0932 \u092A\u0930 \u091F\u0948\u092A \u0915\u0930\u0947\u0902',
            t_open:
              '\u0922\u0915\u094D\u0915\u0928 \u0916\u094B\u0932\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u090A\u092A\u0930 \u0938\u094D\u0935\u093E\u0907\u092A \u0915\u0930\u0947\u0902',
            t_taste:
              '\u092C\u093F\u0930\u092F\u093E\u0928\u0940 \u091A\u0916\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u091F\u0948\u092A \u0915\u0930\u0947\u0902',
            t_coins:
              '\u0938\u093F\u0915\u094D\u0915\u094B\u0902 \u0938\u0947 \u0930\u0938\u094B\u0908 \u0905\u092A\u0917\u094D\u0930\u0947\u0921 \u0939\u094B\u0924\u0940 \u0939\u0948',
            t_ranks:
              '\u0926\u0942\u0938\u0930\u0947 \u0936\u0947\u092B \u0915\u094B \u0939\u0930\u093E\u0915\u0930 \u090A\u092A\u0930 \u091A\u0922\u093C\u0947\u0902',
            t_shop:
              '\u0939\u093E\u0902\u0921\u0940 \u0914\u0930 \u091A\u0942\u0932\u094D\u0939\u093E \u0905\u092A\u0917\u094D\u0930\u0947\u0921 \u0915\u0930\u0947\u0902',
            c_now: '\u0905\u092D\u0940!',
            r_taste: '\u0938\u094D\u0935\u093E\u0926 \u0938\u094D\u0915\u094B\u0930',
            r_coins: '\u0938\u093F\u0915\u094D\u0915\u0947',
            r_next: '\u0905\u0917\u0932\u0940 \u0921\u093F\u0936',
            r_retry: '\u092B\u093F\u0930 \u0938\u0947 \u092A\u0915\u093E\u090F\u0901',
            r_new: '\u0928\u0908 \u0921\u093F\u0936 \u0905\u0928\u0932\u0949\u0915!',
            r_rank: '\u0930\u0948\u0902\u0915',
            p_birista: '\u092C\u093F\u0930\u093F\u0938\u094D\u0924\u093E',
            p_masala: '\u092E\u0938\u093E\u0932\u093E',
            p_spice: '\u092E\u0938\u093E\u0932\u0947',
            p_layers: '\u092A\u0930\u0924\u0947\u0902',
            p_dum: '\u0926\u092E',
            p_aroma: '\u0916\u0941\u0936\u092C\u0942',
            v_perfect: '\u092C\u093F\u0932\u094D\u0915\u0941\u0932 \u0938\u0939\u0940!',
            v_great: '\u0936\u093E\u0928\u0926\u093E\u0930!',
            v_good: '\u0905\u091A\u094D\u091B\u093E',
            v_pale: '\u092C\u0939\u0941\u0924 \u0939\u0932\u094D\u0915\u093E',
            v_dark: '\u092C\u0939\u0941\u0924 \u0917\u0939\u0930\u093E',
            v_burnt: '\u091C\u0932 \u0917\u092F\u093E!',
            v_early: '\u092C\u0939\u0941\u0924 \u091C\u0932\u094D\u0926\u0940',
            v_late: '\u092C\u0939\u0941\u0924 \u0926\u0947\u0930',
            f_burnt:
              '\u092A\u094D\u092F\u093E\u091C\u093C \u091C\u0932 \u0917\u092F\u093E\u0964 \u091C\u0932\u094D\u0926\u0940 \u0928\u093F\u0915\u093E\u0932\u0947\u0902\u0964',
            f_masala:
              '\u092E\u0938\u093E\u0932\u093E \u0928\u0939\u0940\u0902 \u092D\u0941\u0928\u093E\u0964 \u0914\u0930 \u091A\u0932\u093E\u090F\u0901\u0964',
            f_layer:
              '\u091A\u093E\u0935\u0932 \u0914\u0930 \u092B\u0948\u0932\u093E\u090F\u0901\u0964',
            f_dum:
              '\u0926\u092E \u0915\u0947 \u0938\u092E\u092F \u0906\u0901\u091A \u0915\u093E \u0927\u094D\u092F\u093E\u0928 \u0930\u0916\u0947\u0902\u0964',
            f_seal:
              '\u0938\u0940\u0932 \u0938\u0947 \u092D\u093E\u092A \u0928\u093F\u0915\u0932 \u0917\u0908\u0964',
            f_ok: '\u0906\u0901\u091A \u0925\u094B\u0921\u093C\u0940 \u0938\u094D\u0925\u093F\u0930 \u0930\u0916\u0947\u0902\u0964',
            q1: '\u0935\u093E\u0939, \u0915\u094D\u092F\u093E \u0916\u0941\u0936\u092C\u0942 \u0939\u0948!',
            q2: '\u090F\u0915\u0926\u092E \u0938\u0939\u0940 \u092A\u0915\u093E \u0939\u0948!',
            q3: '\u090F\u0915 \u092A\u094D\u0932\u0947\u091F \u0914\u0930 \u0926\u0947\u0928\u093E!',
            q4: '\u0925\u094B\u0921\u093C\u093E \u0914\u0930 \u0926\u092E \u091A\u093E\u0939\u093F\u090F\u0964',
            dl_title: '\u0906\u091C \u0915\u0940 \u0916\u093E\u0938 \u0921\u093F\u0936',
            dl_x2: '\u0926\u094B\u0917\u0941\u0928\u0947 \u0938\u093F\u0915\u094D\u0915\u0947',
            dl_streak: '{n} \u0926\u093F\u0928 \u0915\u0940 \u0932\u0921\u093C\u0940',
            dl_bonus: '+{n} \u0938\u093F\u0915\u094D\u0915\u0947',
            r_combo: '\u0915\u0949\u092E\u094D\u092C\u094B \xD7{n}',
            r_shift: '\u0936\u093F\u092B\u094D\u091F {a}/{b}',
            r_shiftDone: '\u0936\u093F\u092B\u094D\u091F \u092A\u0942\u0930\u0940! +{n}',
            lite: '\u0939\u0932\u094D\u0915\u093E \u0917\u094D\u0930\u093E\u092B\u093C\u093F\u0915\u094D\u0938',
            g_title: '\u092A\u0930\u092B\u0947\u0915\u094D\u091F \u092A\u0915\u093E\u090F\u0901',
            g_h1: '1 \u092C\u093F\u0930\u093F\u0938\u094D\u0924\u093E',
            g_h2: '2 \u092E\u0938\u093E\u0932\u093E',
            g_h3: '3 \u092A\u0930\u0924\u0947\u0902',
            g_h4: '4 \u0938\u0940\u0932 \u0914\u0930 \u0926\u092E',
            g_h5: '5 \u0916\u094B\u0932\u0947\u0902 \u0914\u0930 \u091A\u0916\u0947\u0902',
            g_1: '\u092C\u0921\u093C\u0947 \u0918\u0947\u0930\u0947 \u092E\u0947\u0902 \u091A\u0932\u093E\u090F\u0901 \u0924\u093E\u0915\u093F \u0938\u093E\u0930\u093E \u092A\u094D\u092F\u093E\u091C\u093C \u092C\u0930\u093E\u092C\u0930 \u092D\u0941\u0928\u0947\u0964 \u092C\u091F\u0928 \u091A\u092E\u0915\u0924\u0947 \u0939\u0940 (\u0938\u0941\u0928\u0939\u0930\u093E, \u0917\u0939\u0930\u093E \u0928\u0939\u0940\u0902) \u0909\u0920\u093E\u090F\u0901 \u0926\u092C\u093E\u090F\u0901\u0964',
            g_2: '\u0939\u0930 \u0938\u0902\u0915\u0947\u0924 \u0915\u0947 2 \u0938\u0947\u0915\u0902\u0921 \u092E\u0947\u0902 \u092E\u0938\u093E\u0932\u093E, \u0926\u0939\u0940, \u092B\u093F\u0930 \u092E\u093E\u0902\u0938 \u0926\u092C\u093E\u090F\u0901\u0964 \u091A\u0932\u093E\u0924\u0947 \u0930\u0939\u0947\u0902, \u092C\u091F\u0928 \u091A\u092E\u0915\u0947 \u0924\u094B \u0939\u094B \u0917\u092F\u093E \u0926\u092C\u093E\u090F\u0901\u0964',
            g_3: '\u092A\u0942\u0930\u0940 \u0939\u093E\u0902\u0921\u0940 \u092E\u0947\u0902 \u0938\u094D\u0935\u093E\u0907\u092A \u0915\u0930\u0915\u0947 \u091A\u093E\u0935\u0932 \u0915\u0940 \u092A\u0930\u0924 \u092B\u0948\u0932\u093E\u090F\u0901, \u092B\u093F\u0930 \u091F\u0949\u092A\u093F\u0902\u0917 \u091C\u0932\u094D\u0926\u0940 \u0926\u092C\u093E\u090F\u0901 (4 \u0938\u0947\u0915\u0902\u0921 \u0938\u0947 \u0915\u092E)\u0964',
            g_4: '\u0918\u0947\u0930\u093E \u092D\u0930\u0928\u0947 \u0924\u0915 \u092C\u091F\u0928 \u0926\u092C\u093E\u090F \u0930\u0916\u0947\u0902\u0964 \u092A\u0939\u0932\u0947 3 \u0938\u0947\u0915\u0902\u0921 \u0924\u0947\u091C\u093C \u0906\u0901\u091A, \u092B\u093F\u0930 \u0927\u0940\u092E\u0940\u0964 \u0939\u0930 \u0906\u0917 \u0915\u0940 \u092C\u0940\u091F \u092A\u0930 \u0926\u092C\u093E\u090F\u0901\u0964',
            g_5: '\u0922\u0915\u094D\u0915\u0928 \u0916\u094B\u0932\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u090A\u092A\u0930 \u0938\u094D\u0935\u093E\u0907\u092A \u0915\u0930\u0947\u0902, \u092B\u093F\u0930 \u091A\u0916\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u0926\u092C\u093E\u090F\u0901\u0964 90+ \u0905\u0902\u0915 \u092F\u093E\u0928\u0940 \u092A\u0930\u092B\u0947\u0915\u094D\u091F\u0964',
            guide: '\u0917\u093E\u0907\u0921',
            q_gold:
              '\u092B\u0930\u092E\u093E\u0907\u0936: \u0938\u0941\u0928\u0939\u0930\u093E \u092A\u094D\u092F\u093E\u091C\u093C',
            q_layer:
              '\u092B\u0930\u092E\u093E\u0907\u0936: \u092A\u0930\u092B\u0947\u0915\u094D\u091F \u092A\u0930\u0924\u0947\u0902',
            q_dum:
              '\u092B\u0930\u092E\u093E\u0907\u0936: \u0926\u092E\u0926\u093E\u0930 \u0926\u092E',
            q_aroma: '\u092B\u0930\u092E\u093E\u0907\u0936: \u0916\u0941\u0936\u092C\u0942',
            q_spice:
              '\u092B\u0930\u092E\u093E\u0907\u0936: \u0938\u093E\u0930\u0947 \u092E\u0938\u093E\u0932\u0947',
            q_ace: '\u092B\u0930\u092E\u093E\u0907\u0936: 90+ \u0938\u094D\u0915\u094B\u0930',
            r_wishOK: '\u092B\u0930\u092E\u093E\u0907\u0936 \u092A\u0942\u0930\u0940 +{n}',
            r_wishNo: '\u092B\u0930\u092E\u093E\u0907\u0936 \u091A\u0942\u0915\u0940',
            f0: '\u092C\u093F\u0930\u093F\u0938\u094D\u0924\u093E (\u0924\u0932\u093E \u092A\u094D\u092F\u093E\u091C\u093C) \u092C\u093F\u0930\u092F\u093E\u0928\u0940 \u0915\u094B \u092E\u0940\u0920\u0940 \u0917\u0939\u0930\u093E\u0908 \u0926\u0947\u0924\u093E \u0939\u0948\u0964',
            f1: '\u0915\u0947\u0938\u0930 \u090A\u092A\u0930\u0940 \u091A\u093E\u0935\u0932 \u0915\u0940 \u092A\u0930\u0924 \u0915\u094B \u0930\u0902\u0917 \u0914\u0930 \u0916\u0941\u0936\u092C\u0942 \u0926\u0947\u0924\u093E \u0939\u0948\u0964',
            f2: '\u0926\u092E \u092F\u093E\u0928\u0940 \u0939\u093E\u0902\u0921\u0940 \u0938\u0940\u0932 \u0915\u0930\u0928\u093E \u0924\u093E\u0915\u093F \u092D\u093E\u092A \u0938\u092C \u092A\u0915\u093E \u0926\u0947\u0964',
            f3: '\u0938\u0940\u0932 \u0915\u0947 \u092C\u093E\u0926 \u0927\u0940\u092E\u0940 \u0906\u0901\u091A \u091A\u093E\u0935\u0932 \u0915\u094B \u091C\u0932\u0928\u0947 \u0938\u0947 \u092C\u091A\u093E\u0924\u0940 \u0939\u0948\u0964',
            f4: '\u0915\u091A\u094D\u091A\u0940 \u092C\u093F\u0930\u092F\u093E\u0928\u0940 \u092E\u0947\u0902 \u092E\u0948\u0930\u093F\u0928\u0947\u091F \u0915\u091A\u094D\u091A\u093E \u092E\u093E\u0902\u0938 \u091A\u093E\u0935\u0932 \u0915\u0947 \u0938\u093E\u0925 \u092A\u0915\u0924\u093E \u0939\u0948\u0964',
            f5: '\u0926\u0939\u0940 \u092E\u093E\u0902\u0938 \u0915\u094B \u0928\u0930\u092E \u0915\u0930\u0924\u093E \u0914\u0930 \u092E\u0938\u093E\u0932\u0947 \u0915\u094B \u0938\u0902\u0924\u0941\u0932\u093F\u0924 \u0915\u0930\u0924\u093E \u0939\u0948\u0964',
            tapNext:
              '\u091C\u093E\u0930\u0940 \u0930\u0916\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u091F\u0948\u092A \u0915\u0930\u0947\u0902',
          },
        },
        At = 'en',
        Ta = () => At,
        sn = (e = At) => e === 'ar';
      function qt(e) {
        return (Rt[e] && (At = e), At);
      }
      function Jt() {
        let a = (
          (typeof navigator < 'u' &&
            ((navigator.languages && navigator.languages[0]) || navigator.language)) ||
          'en'
        )
          .toLowerCase()
          .slice(0, 2);
        return a === 'in' ? 'id' : Rt[a] ? a : 'en';
      }
      (Object.assign(Rt.en, { r_rush: 'Chef Rush +{n}', rush_label: 'RUSH', haptics: 'Vibration', share: 'Share', share_desc: 'I cooked {dish} and earned {n} stars!' }),
        Object.assign(Rt.id, { r_rush: 'Chef Kilat +{n}', rush_label: 'KILAT', haptics: 'Getaran', share: 'Bagikan', share_desc: 'Aku memasak {dish} dan mendapat {n} bintang!' }),
        Object.assign(Rt.es, { r_rush: 'Chef veloz +{n}', rush_label: 'RÁPIDO', haptics: 'Vibración', share: 'Compartir', share_desc: '¡Cociné {dish} y conseguí {n} estrellas!' }),
        Object.assign(Rt.fr, { r_rush: 'Chef éclair +{n}', rush_label: 'ÉCLAIR', haptics: 'Vibration', share: 'Partager', share_desc: "J'ai cuisiné {dish} et gagné {n} étoiles !" }),
        Object.assign(Rt.vi, { r_rush: '\u0110\u1EA7u b\u1EBFp t\u1ED1c \u0111\u1ED9 +{n}', rush_label: 'NHANH', haptics: 'Rung', share: 'Chia s\u1EBB', share_desc: 'T\u00F4i \u0111\u00E3 n\u1EA5u {dish} v\u00E0 \u0111\u1EA1t {n} sao!' }),
        Object.assign(Rt.hi, { r_rush: '\u0924\u0947\u091C\u093C \u0936\u0947\u092B\u093C +{n}', rush_label: '\u0924\u0947\u091C\u093C', haptics: '\u0915\u0902\u092A\u0928', share: '\u0936\u0947\u092F\u0930', share_desc: '\u092E\u0948\u0902\u0928\u0947 {dish} \u092C\u0928\u093E\u092F\u093E \u0914\u0930 {n} \u0938\u093F\u0924\u093E\u0930\u0947 \u092A\u093E\u090F!' }),
        Object.assign(Rt.bn, { r_rush: '\u09A6\u09CD\u09B0\u09C1\u09A4 \u09B6\u09C7\u09AB +{n}', rush_label: '\u09A6\u09CD\u09B0\u09C1\u09A4', haptics: '\u0995\u09AE\u09CD\u09AA\u09A8', share: '\u09B6\u09C7\u09AF\u09BC\u09BE\u09B0', share_desc: '\u0986\u09AE\u09BF {dish} \u09B0\u09BE\u09A8\u09CD\u09A8\u09BE \u0995\u09B0\u09C7 {n}\u099F\u09BF \u09A4\u09BE\u09B0\u0995\u09BE \u09AA\u09C7\u09AF\u09BC\u09C7\u099B\u09BF!' }),
        Object.assign(Rt.ar, { r_rush: '\u0637\u0627\u0647\u064D \u0633\u0631\u064A\u0639 +{n}', rush_label: '\u0633\u0631\u064A\u0639', haptics: '\u0627\u0647\u062A\u0632\u0627\u0632', share: '\u0645\u0634\u0627\u0631\u0643\u0629', share_desc: '\u0637\u0628\u062E\u062A {dish} \u0648\u062D\u0635\u0644\u062A \u0639\u0644\u0649 {n} \u0646\u062C\u0648\u0645!' }));
      function D(e, a) {
        let l = (Rt[At] && Rt[At][e]) || Rt.en[e] || e;
        return (a && (l = l.replace(/\{(\w+)\}/g, (u, c) => (a[c] != null ? a[c] : ''))), l);
      }
      var fs = Object.keys(Rt.en);
      function _t(e) {
        return function () {
          ((e |= 0), (e = (e + 1831565813) | 0));
          let a = Math.imul(e ^ (e >>> 15), 1 | e);
          return (
            (a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a),
            ((a ^ (a >>> 14)) >>> 0) / 4294967296
          );
        };
      }
      function In(e, a) {
        let l = _t(a),
          u = e * e,
          c = new Float32Array(u);
        for (let r = 0; r < u; r++) c[r] = l();
        return (r, w) => {
          let m = Math.floor(r),
            o = Math.floor(w),
            _ = r - m,
            v = w - o,
            s = _ * _ * (3 - 2 * _),
            M = v * v * (3 - 2 * v),
            x = ((m % e) + e) % e,
            E = ((o % e) + e) % e,
            i = (x + 1) % e,
            S = (E + 1) % e,
            f = c[E * e + x],
            t = c[E * e + i],
            T = c[S * e + x],
            G = c[S * e + i];
          return f + (t - f) * s + (T - f) * M + (f - t - T + G) * s * M;
        };
      }
      function zn(e, a = 4, l = 4) {
        let u = [];
        for (let c = 0; c < l; c++) u.push(In(a << c, e + c * 17));
        return (c, r) => {
          let w = 0,
            m = 0.5,
            o = 0;
          for (let _ = 0; _ < l; _++) {
            let v = a << _;
            ((w += m * u[_](c * v, r * v)), (o += m), (m *= 0.5));
          }
          return w / o;
        };
      }
      function Ht(e, a) {
        let l = document.createElement('canvas');
        return ((l.width = e), (l.height = a), l);
      }
      var ea = () => new Promise((e) => setTimeout(e, 0));
      async function qe(e, a = 4) {
        let l = e.w,
          u = e.h || l,
          c = _t(e.seed || 1),
          r = zn((e.seed || 1) * 7, e.base || 4, e.oct || 4),
          w = new Float32Array(l * u);
        for (let i = 0; i < u; i++) {
          for (let S = 0; S < l; S++) w[i * l + S] = e.height(S / l, i / u, r, c);
          (i & 31) === 31 && (await ea());
        }
        let m = Ht(l, u),
          o = Ht(l, u),
          _ = Ht(l, u),
          v = m.getContext('2d').createImageData(l, u),
          s = o.getContext('2d').createImageData(l, u),
          M = _.getContext('2d').createImageData(l, u),
          x = e.strength || 2.5;
        for (let i = 0; i < u; i++) {
          (i & 31) === 31 && (await ea());
          for (let S = 0; S < l; S++) {
            let f = i * l + S,
              t = w[f],
              T = S / l,
              G = i / u,
              O = w[i * l + ((S + l - 1) % l)],
              j = w[i * l + ((S + 1) % l)],
              ee = w[((i + u - 1) % u) * l + S],
              F = w[((i + 1) % u) * l + S],
              oe = (O - j) * x,
              d = (F - ee) * x,
              H = 1,
              k = 1 / Math.sqrt(oe * oe + d * d + 1);
            ((oe *= k),
              (d *= k),
              (s.data[f * 4] = (oe * 0.5 + 0.5) * 255),
              (s.data[f * 4 + 1] = (d * 0.5 + 0.5) * 255),
              (s.data[f * 4 + 2] = (H * k * 0.5 + 0.5) * 255),
              (s.data[f * 4 + 3] = 255));
            let C = e.color(t, T, G, c);
            ((v.data[f * 4] = C[0]),
              (v.data[f * 4 + 1] = C[1]),
              (v.data[f * 4 + 2] = C[2]),
              (v.data[f * 4 + 3] = C[3] == null ? 255 : C[3]));
            let X = (e.rough ? e.rough(t, T, G) : 0.6) * 255;
            ((M.data[f * 4] = 255),
              (M.data[f * 4 + 1] = X),
              (M.data[f * 4 + 2] = 255),
              (M.data[f * 4 + 3] = 255));
          }
        }
        (m.getContext('2d').putImageData(v, 0, 0),
          o.getContext('2d').putImageData(s, 0, 0),
          _.getContext('2d').putImageData(M, 0, 0));
        let E = (i, S) => {
          let f = new ke.CanvasTexture(i);
          return (
            (f.colorSpace = S ? ke.SRGBColorSpace : ke.NoColorSpace),
            (f.wrapS = f.wrapT = ke.RepeatWrapping),
            (f.anisotropy = a),
            (f.generateMipmaps = !0),
            (f.minFilter = ke.LinearMipmapLinearFilter),
            e.repeat && f.repeat.set(e.repeat[0], e.repeat[1]),
            f
          );
        };
        return { map: E(m, !0), normalMap: E(o, !1), roughnessMap: E(_, !1) };
      }
      var Sa = (e, a, l) => e + (a - e) * l,
        Ze = (e, a, l) => [Sa(e[0], a[0], l), Sa(e[1], a[1], l), Sa(e[2], a[2], l)],
        Ue = (e) => Math.max(0, Math.min(1, e));
      async function on(e) {
        let a = {},
          l = () => new Promise((c) => setTimeout(c, 0));
        ((a.brass = await qe(
          {
            w: 256,
            seed: 11,
            base: 3,
            oct: 4,
            strength: 0.9,
            repeat: [3, 1],
            height: (c, r, w, m) =>
              0.5 +
              (w(c * 1, r * 24) - 0.5) * 0.2 +
              (w(c * 6, r * 6) - 0.5) * 0.3 +
              (m() - 0.5) * 0.04,
            color: (c, r, w) => {
              let m = Ue((c - 0.25) * 1.3),
                o = Ze([128, 96, 40], [226, 192, 108], m),
                _ = 0.82 + 0.18 * Math.sin(w * 6.283 * 3 + c * 5);
              return [o[0] * _, o[1] * _, o[2] * _];
            },
            rough: (c) => 0.34 + (1 - c) * 0.28,
          },
          e
        )),
          await l(),
          (a.potIn = await qe(
            {
              w: 256,
              seed: 12,
              base: 3,
              oct: 4,
              strength: 1.2,
              height: (c, r, w) =>
                0.5 + (w(c * 2, r * 14) - 0.5) * 0.4 + (w(c * 7, r * 7) - 0.5) * 0.3,
              color: (c) => {
                let r = Ue(c);
                return Ze([58, 38, 18], [104, 72, 34], r);
              },
              rough: (c) => 0.42 + (1 - c) * 0.3,
            },
            e
          )),
          await l(),
          (a.wood = await qe(
            {
              w: 256,
              seed: 13,
              base: 3,
              oct: 4,
              strength: 1.6,
              height: (c, r, w) =>
                0.5 +
                (w(c * 2, r * 40) - 0.5) * 0.5 +
                0.2 * Math.sin(r * 80 + w(c * 3, r * 3) * 9) * 0.5,
              color: (c, r, w) => {
                let m = Ue(c * 1.1);
                return Ze([112, 66, 30], [190, 124, 62], m);
              },
              rough: () => 0.7,
            },
            e
          )),
          await l(),
          (a.counter = await qe(
            {
              w: 256,
              seed: 14,
              base: 6,
              oct: 5,
              strength: 1.5,
              repeat: [2, 2],
              height: (c, r, w, m) => 0.5 + (w(c * 5, r * 5) - 0.5) * 0.4 + (m() > 0.992 ? 0.2 : 0),
              color: (c, r, w, m) => {
                let o = m() > 0.997 ? 1 : 0,
                  _ = Ze([70, 62, 56], [112, 100, 88], Ue(c));
                return o ? [190, 176, 150] : _;
              },
              rough: (c) => 0.38 + (1 - c) * 0.25,
            },
            e
          )),
          await l(),
          (a.tile = await qe(
            {
              w: 256,
              seed: 15,
              base: 4,
              oct: 3,
              strength: 4,
              repeat: [2, 2],
              height: (c, r, w) => {
                let m = Math.abs(((c * 4) % 1) - 0.5) * 2,
                  o = Math.abs(((r * 4) % 1) - 0.5) * 2,
                  _ = Math.max(m, o);
                return Ue(1 - Math.pow(_, 14)) * 0.8 + (w(c * 9, r * 9) - 0.5) * 0.06;
              },
              color: (c, r, w, m) => {
                let o = (Math.floor(r * 4) * 5 + Math.floor(w * 4) * 3) % 4,
                  _ = [
                    [210, 224, 214],
                    [200, 218, 220],
                    [226, 214, 190],
                    [212, 204, 188],
                  ][o],
                  v = c < 0.2 ? 0.55 : 1;
                return [_[0] * v, _[1] * v, _[2] * v];
              },
              rough: (c) => (c < 0.2 ? 0.9 : 0.16),
            },
            e
          )),
          await l(),
          (a.skin = await qe(
            {
              w: 256,
              seed: 16,
              base: 8,
              oct: 4,
              strength: 1,
              height: (c, r, w, m) => 0.5 + (w(c * 18, r * 18) - 0.5) * 0.4 + (m() - 0.5) * 0.08,
              color: (c) => {
                let r = Ze([150, 92, 60], [186, 120, 82], Ue(c));
                return [
                  r[0] * (0.96 + c * 0.08),
                  r[1] * (0.96 + c * 0.06),
                  r[2] * (0.96 + c * 0.06),
                ];
              },
              rough: (c) => 0.52 + (1 - c) * 0.15,
            },
            e
          )),
          await l(),
          (a.cloth = await qe(
            {
              w: 256,
              seed: 17,
              base: 8,
              oct: 2,
              strength: 1.1,
              repeat: [2, 1],
              height: (c, r, w) =>
                0.5 +
                0.12 * Math.sin(c * 6.283 * 24) * Math.sin(r * 6.283 * 24) +
                (w(c * 20, r * 20) - 0.5) * 0.1,
              color: (c) => Ze([236, 222, 196], [252, 244, 224], Ue(c)),
              rough: () => 0.9,
            },
            e
          )),
          await l(),
          (a.meat = await qe(
            {
              w: 256,
              seed: 18,
              base: 5,
              oct: 4,
              strength: 2.2,
              height: (c, r, w) => 0.5 + (w(c * 7, r * 7) - 0.5) * 0.7,
              color: (c) => {
                let r = c > 0.72 ? 1 : 0,
                  w = Ze([112, 34, 16], [164, 66, 30], Ue(c));
                return r ? [236, 214, 170] : w;
              },
              rough: (c) => 0.42 + c * 0.3,
            },
            e
          )),
          await l(),
          (a.onion = await qe(
            {
              w: 128,
              h: 32,
              seed: 19,
              base: 4,
              oct: 3,
              strength: 2,
              height: (c, r, w) => 0.5 + 0.35 * Math.sin(r * 6.283 * 3 + w(c * 4, r * 2) * 3),
              color: (c) => Ze([240, 230, 200], [255, 248, 232], Ue(c)),
              rough: () => 0.5,
            },
            e
          )),
          await l(),
          (a.dough = await qe(
            {
              w: 128,
              seed: 20,
              base: 6,
              oct: 4,
              strength: 2,
              height: (c, r, w) => 0.5 + (w(c * 8, r * 8) - 0.5) * 0.6,
              color: (c) => Ze([196, 160, 112], [222, 188, 140], Ue(c)),
              rough: () => 0.85,
            },
            e
          )),
          await l(),
          (a.oil = await qe(
            {
              w: 256,
              seed: 21,
              base: 4,
              oct: 4,
              strength: 1.4,
              height: (c, r, w) => w(c * 3, r * 3),
              color: () => [255, 255, 255],
              rough: () => 0.1,
            },
            e
          )),
          await l());
        let u = (c) => {
          let w = Ht(512, 512),
            m = w.getContext('2d'),
            o = _t(c ? 32 : 31);
          ((m.fillStyle = '#cdbf9e'), m.fillRect(0, 0, 512, 512));
          for (let v = 0; v < 1900; v++) {
            let s = o() * 512,
              M = o() * 512,
              x = o() * 6.283,
              E = 17 + o() * 7,
              i = 226 + ((o() * 24) | 0);
            (m.save(),
              m.translate(s, M),
              m.rotate(x),
              (m.fillStyle = 'rgba(70,52,28,.35)'),
              m.beginPath(),
              m.ellipse(1.6, 2.2, E, 4.2, 0, 0, 6.283),
              m.fill(),
              (m.fillStyle = 'rgb(' + i + ',' + (i - 6) + ',' + (i - 26 - ((o() * 14) | 0)) + ')'),
              m.beginPath(),
              m.ellipse(0, 0, E, 3.9, 0, 0, 6.283),
              m.fill(),
              (m.fillStyle = 'rgba(255,255,248,.5)'),
              m.beginPath(),
              m.ellipse(-E * 0.15, -1.2, E * 0.6, 1.2, 0, 0, 6.283),
              m.fill(),
              m.restore());
          }
          if (c) {
            for (let v = 0; v < 26; v++) {
              let s = o() * 512,
                M = o() * 512,
                x = 22 + o() * 46,
                E = m.createRadialGradient(s, M, 0, s, M, x);
              (E.addColorStop(0, 'rgba(246,150,28,.55)'),
                E.addColorStop(1, 'rgba(246,150,28,0)'),
                (m.fillStyle = E),
                m.fillRect(s - x, M - x, x * 2, x * 2));
            }
            for (let v = 0; v < 150; v++)
              (m.save(),
                m.translate(o() * 512, o() * 512),
                m.rotate(o() * 6.283),
                (m.fillStyle =
                  'rgb(' +
                  (140 + ((o() * 40) | 0)) +
                  ',' +
                  (84 + ((o() * 24) | 0)) +
                  ',' +
                  (24 + ((o() * 14) | 0)) +
                  ')'),
                m.beginPath(),
                m.ellipse(0, 0, 11 + o() * 8, 3 + o() * 2, 0, 0, 6.283),
                m.fill(),
                m.restore());
            for (let v = 0; v < 90; v++)
              (m.save(),
                m.translate(o() * 512, o() * 512),
                m.rotate(o() * 6.283),
                (m.fillStyle =
                  'rgb(' +
                  (40 + ((o() * 30) | 0)) +
                  ',' +
                  (130 + ((o() * 50) | 0)) +
                  ',' +
                  (50 + ((o() * 30) | 0)) +
                  ')'),
                m.beginPath(),
                m.ellipse(0, 0, 7 + o() * 5, 4 + o() * 2.5, 0, 0, 6.283),
                m.fill(),
                m.restore());
          }
          let _ = new ke.CanvasTexture(w);
          return (
            (_.colorSpace = ke.SRGBColorSpace),
            (_.wrapS = _.wrapT = ke.RepeatWrapping),
            (_.anisotropy = e),
            { map: _ }
          );
        };
        return (
          await ea(),
          (a.rice = u(!1)),
          await ea(),
          (a.riceTop = u(!0)),
          (a.strata = (() => {
            let w = Ht(256, 256),
              m = w.getContext('2d'),
              o = _t(41),
              _ = [
                ['#8a3a1c', 0.22],
                ['#e9dcb8', 0.16],
                ['#d9a02c', 0.14],
                ['#f1e7c8', 0.16],
                ['#e1862a', 0.12],
                ['#f4ecd4', 0.2],
              ],
              v = 256;
            for (let [M, x] of _) {
              let E = x * 256;
              ((m.fillStyle = M), m.fillRect(0, v - E, 256, E + 1), (v -= E));
            }
            for (let M = 0; M < 1600; M++) {
              let x = o() * 256,
                E = o() * 256,
                i = o() * 6.283;
              (m.save(),
                m.translate(x, E),
                m.rotate(i),
                (m.fillStyle = 'rgba(255,250,235,' + (0.25 + o() * 0.3) + ')'),
                m.beginPath(),
                m.ellipse(0, 0, 6 + o() * 4, 1.8, 0, 0, 6.283),
                m.fill(),
                m.restore());
            }
            for (let M = 0; M < 160; M++)
              ((m.fillStyle = 'rgba(120,50,20,' + (0.2 + o() * 0.4) + ')'),
                m.fillRect(o() * 256, o() * 256 * 0.3 + 256 * 0.7, 3 + o() * 6, 2 + o() * 3));
            let s = new ke.CanvasTexture(w);
            return ((s.colorSpace = ke.SRGBColorSpace), (s.anisotropy = e), { map: s });
          })()),
          (a.jar = (() => {
            let c = ['#c0392b', '#e0a31a', '#3a7d44', '#7a4a1e', '#d35400', '#8e44ad'],
              m = Ht(384, 64),
              o = m.getContext('2d'),
              _ = _t(51);
            for (let s = 0; s < 6; s++) {
              ((o.fillStyle = c[s]), o.fillRect(s * 64, 0, 64, 64));
              for (let M = 0; M < 120; M++)
                ((o.fillStyle = 'rgba(255,255,255,' + _() * 0.12 + ')'),
                  o.fillRect(s * 64 + _() * 64, _() * 64, 3, 2));
              ((o.fillStyle = 'rgba(255,244,214,.9)'),
                o.fillRect(s * 64 + 8, 18, 48, 28),
                (o.fillStyle = c[s]),
                o.fillRect(s * 64 + 12, 22, 40, 20));
            }
            let v = new ke.CanvasTexture(m);
            return ((v.colorSpace = ke.SRGBColorSpace), (v.anisotropy = e), { map: v });
          })()),
          a
        );
      }
      function Be(e) {
        let a = 0,
          l = 0,
          u = e.map(({ g: s, m: M }) => {
            let x = s.index ? s.clone() : s.toNonIndexed();
            if (!x.index) {
              let E = x.attributes.position.count,
                i = new Uint32Array(E);
              for (let S = 0; S < E; S++) i[S] = S;
              x.setIndex(new Q.BufferAttribute(i, 1));
            }
            return (
              M && x.applyMatrix4(M),
              (a += x.attributes.position.count),
              (l += x.index.count),
              x
            );
          }),
          c = new Float32Array(a * 3),
          r = new Float32Array(a * 3),
          w = new Float32Array(a * 2),
          m = new Uint32Array(l),
          o = 0,
          _ = 0;
        for (let s of u) {
          let M = s.attributes.position.count;
          (c.set(s.attributes.position.array, o * 3),
            r.set(s.attributes.normal.array, o * 3),
            s.attributes.uv && w.set(s.attributes.uv.array, o * 2));
          for (let x = 0; x < s.index.count; x++) m[_ + x] = s.index.array[x] + o;
          ((o += M), (_ += s.index.count), s.dispose());
        }
        let v = new Q.BufferGeometry();
        return (
          v.setAttribute('position', new Q.BufferAttribute(c, 3)),
          v.setAttribute('normal', new Q.BufferAttribute(r, 3)),
          v.setAttribute('uv', new Q.BufferAttribute(w, 2)),
          v.setIndex(new Q.BufferAttribute(m, 1)),
          v
        );
      }
      var ae = (e = 0, a = 0, l = 0, u = 0, c = 0, r = 0, w = 1, m = w, o = w) =>
          new Q.Matrix4().compose(
            new Q.Vector3(e, a, l),
            new Q.Quaternion().setFromEuler(new Q.Euler(u, c, r)),
            new Q.Vector3(w, m, o)
          ),
        rn = 0.8,
        ln = (e) => e.map(([a, l]) => [a, l * rn]),
        qn = ln([
          [0, 0],
          [0.07, 0.003],
          [0.125, 0.018],
          [0.172, 0.052],
          [0.203, 0.1],
          [0.212, 0.138],
          [0.203, 0.184],
          [0.182, 0.228],
          [0.172, 0.262],
        ]),
        Je = ln([
          [0, 0.007],
          [0.068, 0.009],
          [0.12, 0.024],
          [0.165, 0.056],
          [0.196, 0.102],
          [0.205, 0.14],
          [0.197, 0.186],
          [0.177, 0.23],
          [0.167, 0.262],
        ]),
        je = 0.262 * rn;
      function pt(e) {
        if (e <= Je[0][1]) return Je[0][0];
        for (let a = 1; a < Je.length; a++)
          if (e <= Je[a][1]) {
            let l = Je[a - 1],
              u = Je[a],
              c = (e - l[1]) / (u[1] - l[1]);
            return l[0] + (u[0] - l[0]) * c;
          }
        return Je[Je.length - 1][0];
      }
      function cn(e, a) {
        return new Q.SplineCurve(e.map((u) => new Q.Vector2(u[0], u[1]))).getPoints(a);
      }
      function dn() {
        return new Q.LatheGeometry(cn(qn, 40), 64);
      }
      function pn() {
        return new Q.LatheGeometry(cn(Je, 40), 64);
      }
      function un() {
        let e = new Q.TorusGeometry(0.1745, 0.0075, 10, 64);
        return (e.rotateX(Math.PI / 2), e.translate(0, je, 0), e);
      }
      function fn() {
        let e = new Q.TorusGeometry(0.03, 0.0065, 8, 20, Math.PI);
        return (e.rotateZ(-Math.PI / 2), e);
      }
      function hn(e = 6) {
        let a = [],
          l = [],
          u = [];
        for (let o = 0; o <= e; o++) {
          let _ = o / e,
            v = (_ - 0.5) * 2,
            s = Math.cos(v),
            M = Math.sin(v),
            x = 0.55 + 0.45 * Math.sin(_ * Math.PI),
            E = 1 + 0.32 * 0.5 * x,
            i = 1 - 0.32 * 0.5 * x,
            S = 0.2 * 0.5 * x,
            f = [
              [E, S],
              [i, S],
              [i, -S],
              [E, -S],
            ];
          for (let t = 0; t < 4; t++)
            (a.push(s * f[t][0], f[t][1], M * f[t][0]), l.push(_, t < 2 ? 1 : 0));
        }
        for (let o = 0; o < e; o++) {
          let _ = o * 4,
            v = _ + 4;
          for (let s = 0; s < 4; s++) {
            let M = (s + 1) % 4;
            u.push(_ + s, v + s, _ + M, _ + M, v + s, v + M);
          }
        }
        let m = new Q.BufferGeometry();
        return (
          m.setAttribute('position', new Q.Float32BufferAttribute(a, 3)),
          m.setAttribute('uv', new Q.Float32BufferAttribute(l, 2)),
          m.setIndex(u),
          m.computeVertexNormals(),
          m
        );
      }
      function mn(e = 5, a = 0.78) {
        let l = new Q.IcosahedronGeometry(1, 2),
          u = _t(e),
          c = l.attributes.position,
          r = new Q.Vector3(),
          w = new Map();
        for (let _ = 0; _ < c.count; _++) {
          r.fromBufferAttribute(c, _);
          let v = r.x.toFixed(3) + r.y.toFixed(3) + r.z.toFixed(3);
          (w.has(v) || w.set(v, 0.78 + u() * 0.42),
            r.multiplyScalar(w.get(v)),
            (r.y *= a),
            c.setXYZ(_, r.x, r.y, r.z));
        }
        let m = l.attributes.normal,
          o = a * a;
        for (let _ = 0; _ < c.count; _++)
          (r.set(c.getX(_), c.getY(_) / o, c.getZ(_)).normalize(), m.setXYZ(_, r.x, r.y, r.z));
        return l;
      }
      var Ra = class extends Q.Curve {
          constructor(a, l) {
            (super(), (this.R = a), (this.wob = l));
          }
          getPoint(a, l = new Q.Vector3()) {
            let u = a * Math.PI * 2,
              c = this.R + Math.sin(u * 7) * this.wob;
            return l.set(Math.cos(u) * c, Math.sin(u * 11) * this.wob * 0.5, -Math.sin(u) * c);
          }
        },
        Aa = 96,
        Ha = 8;
      function gn(e = 0.1765, a = 0.0105) {
        return new Q.TubeGeometry(new Ra(e, 0.0012), Aa, a, Ha, !0);
      }
      var Re = Math.PI;
      function Fn(e) {
        let a = [];
        a.push({
          g: new z.CapsuleGeometry(0.03, 0.03, 4, 12),
          m: ae(0, 0.006, -0.048, Re / 2, 0, 0, 1.05, 1, 0.66),
        });
        let l = [0.0078, 0.0084, 0.0082, 0.0072];
        for (let r = 0; r < 4; r++) {
          let w = new z.TorusGeometry(0.0212 - r * 4e-4, l[r], 8, 14, 3.75);
          (w.rotateZ(-2.2),
            a.push({
              g: w,
              m: ae(0, 0, -0.022 + r * 0.0165 - (r === 3 ? 0.001 : 0), 0, 0, 0, 1, 1, 1),
            }));
        }
        for (let r = 0; r < 4; r++)
          a.push({
            g: new z.SphereGeometry(0.0095, 10, 8),
            m: ae(0.012 - r * 0, 0.0175, -0.025 + r * 0.0165, 0, 0, 0, 1, 0.8, 1),
          });
        (a.push({
          g: new z.CapsuleGeometry(0.0095, 0.05, 4, 10),
          m: ae(-0.014, 0.022, -0.005, Re / 2, 0, 0.12, 1, 1, 1),
        }),
          a.push({
            g: new z.SphereGeometry(0.0098, 10, 8),
            m: ae(-0.0125, 0.0215, 0.032, 0, 0, 0, 1, 0.9, 1.2),
          }));
        let u = new z.CylinderGeometry(0.0285, 0.031, 0.06, 16);
        (u.rotateX(Re / 2), a.push({ g: u, m: ae(0, 0, -0.092) }));
        let c = new z.CylinderGeometry(0.031, 0.04, 0.5, 18);
        return (c.rotateX(Re / 2), a.push({ g: c, m: ae(0, -0.002, -0.4) }), a);
      }
      function wn(e, a) {
        let l = new z.MeshStandardMaterial({
            map: e.skin.map,
            normalMap: e.skin.normalMap,
            roughnessMap: e.skin.roughnessMap,
            roughness: 1,
            metalness: 0,
            normalScale: new z.Vector2(0.5, 0.5),
            envMap: a,
            envMapIntensity: 0.35,
          }),
          u = new z.MeshStandardMaterial({
            map: e.cloth.map,
            normalMap: e.cloth.normalMap,
            normalScale: new z.Vector2(0.45, 0.45),
            roughnessMap: e.cloth.roughnessMap,
            color: 16773592,
            roughness: 1,
            metalness: 0,
            side: z.DoubleSide,
            envMap: a,
            envMapIntensity: 0.15,
          }),
          c = new z.MeshStandardMaterial({
            color: 15910226,
            metalness: 1,
            roughness: 0.22,
            envMap: a,
            envMapIntensity: 1.3,
          }),
          r = new z.MeshStandardMaterial({
            map: e.wood.map,
            normalMap: e.wood.normalMap,
            roughnessMap: e.wood.roughnessMap,
            roughness: 1,
            metalness: 0,
            envMap: a,
            envMapIntensity: 0.3,
          }),
          w = new z.MeshStandardMaterial({
            color: 14277342,
            metalness: 1,
            roughness: 0.28,
            side: z.DoubleSide,
            envMap: a,
            envMapIntensity: 1.1,
          }),
          m = new z.MeshStandardMaterial({
            map: e.brass.map,
            normalMap: e.brass.normalMap,
            roughnessMap: e.brass.roughnessMap,
            roughness: 1,
            metalness: 0.95,
            side: z.DoubleSide,
            envMap: a,
            envMapIntensity: 1.1,
          }),
          o = new z.MeshStandardMaterial({
            map: e.dough.map,
            normalMap: e.dough.normalMap,
            roughness: 0.9,
            metalness: 0,
          }),
          _ = Be(Fn()),
          v = new z.CylinderGeometry(0.038, 0.041, 0.075, 22, 1, !0);
        v.rotateX(Re / 2);
        let s = new z.TorusGeometry(0.04, 0.0105, 8, 24),
          M = Be([
            { g: v, m: ae(0, 0, -0.27) },
            { g: s, m: ae(0, 0, -0.307, 0, 0, 0, 1, 1, 1.2) },
            { g: s.clone(), m: ae(0, 0, -0.232, 0, 0, 0, 1, 1, 0.9) },
          ]),
          x = new z.TorusGeometry(0.0335, 0.0035, 6, 22),
          E = Be([-0.103, -0.114, -0.125, -0.136].map((J) => ({ g: x, m: ae(0, 0, J) })));
        function i(J, Ke) {
          let ge = new z.Group(),
            ue = new z.Mesh(_, l),
            ye = new z.Mesh(M, u);
          if (((ue.castShadow = ye.castShadow = !0), ge.add(ue, ye), Ke)) {
            let V = new z.Mesh(E, c);
            ((V.castShadow = !0), ge.add(V));
          }
          return (J && (ge.scale.x = -1), ge);
        }
        let S = new z.CylinderGeometry(0.0082, 0.0098, 0.31, 10);
        S.rotateX(Re / 2);
        let t = new z.SphereGeometry(1, 14, 8),
          T = Be([
            { g: S, m: ae(0, 0, 0.14) },
            {
              g: new z.CylinderGeometry(0.0095, 0.0085, 0.05, 10).rotateX(Re / 2),
              m: ae(0, -0.004, 0.31, 0.3),
            },
            { g: t, m: ae(0, -0.016, 0.352, 0.5, 0, 0, 0.027, 0.0062, 0.052) },
          ]),
          G = new z.Mesh(T, r);
        G.castShadow = !0;
        let O = new z.CylinderGeometry(0.0065, 0.0075, 0.34, 10);
        O.rotateX(Re / 2);
        let j = new z.SphereGeometry(0.041, 18, 10, 0, Re * 2, Re / 2, Re / 2),
          ee = Be([
            { g: O, m: ae(0, 0, 0.15) },
            { g: j, m: ae(0, -0.036, 0.345, -0.45) },
          ]),
          F = new z.Mesh(ee, m);
        F.castShadow = !0;
        let oe = [
            [0, 0],
            [0.026, 0.001],
            [0.043, 0.014],
            [0.05, 0.034],
            [0.048, 0.038],
            [0.0455, 0.037],
            [0.0465, 0.033],
            [0.04, 0.014],
            [0.022, 0.004],
            [0, 0.003],
          ].map((J) => new z.Vector2(J[0], J[1])),
          d = new z.Group(),
          H = new z.Mesh(new z.LatheGeometry(oe, 28), w);
        ((H.castShadow = !0), d.add(H));
        let k = new z.MeshStandardMaterial({
            color: 12597547,
            roughness: 0.85,
            metalness: 0,
            map: e.dough.map,
            normalMap: e.dough.normalMap,
          }),
          C = new z.Mesh(new z.CircleGeometry(0.0445, 24).rotateX(-Re / 2), k);
        ((C.position.y = 0.032), d.add(C));
        let X = new z.Mesh(new z.SphereGeometry(0.036, 14, 8, 0, Re * 2, 0, Re / 2), k);
        ((X.scale.y = 0.4), (X.position.y = 0.032), d.add(X));
        let re = new z.Mesh(new z.CapsuleGeometry(0.0105, 0.05, 4, 10), o);
        return (
          (re.rotation.z = Re / 2),
          (re.castShadow = !0),
          {
            hand: i,
            spoon: G,
            ladle: F,
            bowl: d,
            fill: C,
            fillMat: k,
            fillMound: X,
            dough: re,
            mats: { skin: l, cloth: u, gold: c, wood: r, steel: w, brass: m, doughM: o },
          }
        );
      }
      var pe = { STEAM: 0, BUBBLE: 1, SMOKE: 2, DROP: 3, SPARK: 4, AROMA: 5 },
        $n = `
attribute vec4 aP;   // xyz world position, w size
attribute vec4 aC;   // x life01, y kind, z alpha, w rotation
attribute vec3 aT;   // tint
varying vec2 vUv; varying vec4 vC; varying float vLight; varying vec3 vT;
uniform float uLight;
void main(){
  vUv = uv; vC = aC; vLight = uLight; vT = aT;
  vec4 mv = viewMatrix * vec4(aP.xyz, 1.0);
  float c = cos(aC.w), s = sin(aC.w);
  vec2 q = (position.xy) * aP.w;
  mv.xy += vec2(q.x*c - q.y*s, q.x*s + q.y*c);
  gl_Position = projectionMatrix * mv;
}`,
        Nn = `
precision highp float;
varying vec2 vUv; varying vec4 vC; varying float vLight; varying vec3 vT;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec2 p = vUv - 0.5; float d = length(p) * 2.0; if (d > 1.0) discard;
  float kind = vC.y, life = vC.x, a = 0.0; vec3 col = vec3(1.0);
  if (kind < 0.5) { // steam puff: soft noisy blob, warm-lit
    float n = noise(p * 7.0 + life * 2.0);
    a = smoothstep(1.0, 0.15, d + (n - 0.5) * 0.5) * 0.55; col = mix(vec3(0.93,0.9,0.86), vec3(1.0,0.86,0.66), vLight * 0.6);
  } else if (kind < 1.5) { // bubble: thin ring + highlight
    float ring = smoothstep(0.98, 0.78, d) * smoothstep(0.5, 0.78, d);
    float hl = smoothstep(0.32, 0.0, length(p - vec2(-0.14, 0.16)) * 2.0);
    a = ring * 0.8 + hl * 0.7 + smoothstep(0.8, 0.3, d) * 0.1; col = vec3(1.0, 0.9, 0.7);
  } else if (kind < 2.5) { // smoke: dark soft blob
    float n = noise(p * 5.0 + life * 3.0);
    a = smoothstep(1.0, 0.2, d + (n - 0.5) * 0.6) * 0.5; col = vec3(0.16, 0.14, 0.13);
  } else if (kind < 3.5) { // oil droplet
    a = smoothstep(1.0, 0.55, d); col = vec3(1.0, 0.72, 0.28) + 0.3 * smoothstep(0.4, 0.0, length(p - vec2(-0.1, 0.12)) * 2.0);
  } else if (kind < 4.5) { // spark / ember
    a = smoothstep(1.0, 0.0, d); a *= a; col = vec3(1.0, 0.7, 0.25);
  } else { // aroma ribbon glow (warm haze)
    float n = noise(p * 4.0 + life * 1.5);
    a = smoothstep(1.0, 0.0, d) * (0.5 + 0.5 * n) * 0.45; col = vec3(1.0, 0.82, 0.5);
  }
  a *= vC.z; if (a < 0.003) discard;
  gl_FragColor = vec4(col * vT, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
        ta = class {
          constructor(a, l = 420) {
            ((this.n = l),
              (this.pos = new Float32Array(l * 3)),
              (this.vel = new Float32Array(l * 3)),
              (this.life = new Float32Array(l)),
              (this.max = new Float32Array(l)),
              (this.s0 = new Float32Array(l)),
              (this.s1 = new Float32Array(l)),
              (this.kind = new Uint8Array(l)),
              (this.alpha = new Float32Array(l)),
              (this.rot = new Float32Array(l)),
              (this.vr = new Float32Array(l)),
              (this.drag = new Float32Array(l)),
              (this.grav = new Float32Array(l)),
              (this.aP = new Float32Array(l * 4)),
              (this.aC = new Float32Array(l * 4)),
              (this.aT = new Float32Array(l * 3).fill(1)),
              (this.cursor = 0),
              (this.live = 0),
              (this.quality = 1));
            let u = new Ae.PlaneGeometry(1, 1),
              c = new Ae.InstancedBufferGeometry();
            ((c.index = u.index),
              c.setAttribute('position', u.attributes.position),
              c.setAttribute('uv', u.attributes.uv),
              (this.pAttr = new Ae.InstancedBufferAttribute(this.aP, 4)),
              (this.cAttr = new Ae.InstancedBufferAttribute(this.aC, 4)),
              this.pAttr.setUsage(Ae.DynamicDrawUsage),
              this.cAttr.setUsage(Ae.DynamicDrawUsage),
              (this.tAttr = new Ae.InstancedBufferAttribute(this.aT, 3)),
              c.setAttribute('aT', this.tAttr),
              c.setAttribute('aP', this.pAttr),
              c.setAttribute('aC', this.cAttr),
              (c.instanceCount = l),
              (this.mat = new Ae.ShaderMaterial({
                vertexShader: $n,
                fragmentShader: Nn,
                transparent: !0,
                depthWrite: !1,
                uniforms: { uLight: { value: 0.5 } },
              })),
              (this.mesh = new Ae.Mesh(c, this.mat)),
              (this.mesh.frustumCulled = !1),
              (this.mesh.renderOrder = 10),
              a.add(this.mesh));
          }
          spawn(a, l, u, c, r, w, m, o, _, v, s = 1, M = 0, x = 0, E = 1, i = 1, S = 1) {
            if (this.quality < 1 && Math.random() > this.quality) return -1;
            let f = this.n,
              t = this.cursor;
            for (let G = 0; G < f && !(this.life[t] <= 0); G++) t = (t + 1) % f;
            this.cursor = (t + 1) % f;
            let T = t * 3;
            return (
              (this.pos[T] = l),
              (this.pos[T + 1] = u),
              (this.pos[T + 2] = c),
              (this.vel[T] = r),
              (this.vel[T + 1] = w),
              (this.vel[T + 2] = m),
              (this.life[t] = o),
              (this.max[t] = o),
              (this.s0[t] = _),
              (this.s1[t] = v),
              (this.kind[t] = a),
              (this.alpha[t] = s),
              (this.rot[t] = Math.random() * 6.28),
              (this.vr[t] = (Math.random() - 0.5) * 0.8),
              (this.grav[t] = M),
              (this.drag[t] = x),
              (this.aT[t * 3] = E),
              (this.aT[t * 3 + 1] = i),
              (this.aT[t * 3 + 2] = S),
              (E !== 1 || i !== 1 || S !== 1 || this.tDirty) &&
                ((this.tAttr.needsUpdate = !0), (this.tDirty = E !== 1 || i !== 1 || S !== 1)),
              t
            );
          }
          update(a, l) {
            let u = this.n;
            this.mat.uniforms.uLight.value = l;
            let c = 0;
            for (let r = 0; r < u; r++) {
              let w = r * 4;
              if (this.life[r] <= 0) {
                this.aP[w + 3] = 0;
                continue;
              }
              if (((this.life[r] -= a), c++, this.life[r] <= 0)) {
                this.aP[w + 3] = 0;
                continue;
              }
              let m = r * 3,
                o = 1 - this.life[r] / this.max[r],
                _ = Math.exp(-this.drag[r] * a);
              ((this.vel[m] *= _),
                (this.vel[m + 1] = this.vel[m + 1] * _ - this.grav[r] * a),
                (this.vel[m + 2] *= _),
                (this.pos[m] += this.vel[m] * a),
                (this.pos[m + 1] += this.vel[m + 1] * a),
                (this.pos[m + 2] += this.vel[m + 2] * a),
                (this.rot[r] += this.vr[r] * a));
              let v = Math.min(1, o * 5) * Math.min(1, (1 - o) * 2.2);
              ((this.aP[w] = this.pos[m]),
                (this.aP[w + 1] = this.pos[m + 1]),
                (this.aP[w + 2] = this.pos[m + 2]),
                (this.aP[w + 3] = this.s0[r] + (this.s1[r] - this.s0[r]) * o),
                (this.aC[w] = o),
                (this.aC[w + 1] = this.kind[r]),
                (this.aC[w + 2] = this.alpha[r] * v),
                (this.aC[w + 3] = this.rot[r]));
            }
            ((this.live = c), (this.pAttr.needsUpdate = !0), (this.cAttr.needsUpdate = !0));
          }
          clear() {
            this.life.fill(0);
          }
        };
      var za = {};
      On(za, {
        FLAME: () => aa,
        N_MEAT: () => Ft,
        N_ON: () => vt,
        POT_R: () => Ct,
        clamp: () => na,
        lerp: () => Vn,
        makeMeat: () => Ba,
        makeOnions: () => Pa,
        makePot: () => La,
        resetMeat: () => ia,
        resetOnions: () => sa,
        rng32: () => Ca,
        stars: () => Ia,
        stepMeat: () => Da,
        stepOnions: () => oa,
        stepPot: () => Oa,
        stepSeparation: () => Ga,
        tol: () => Un,
      });
      var aa = [0.34, 0.62, 1],
        Ct = 0.14,
        vt = 150,
        Ft = 26,
        na = (e, a = 0, l = 1) => (e < a ? a : e > l ? l : e),
        Vn = (e, a, l) => e + (a - e) * l,
        Un = (e, a) => ((e = Math.abs(e)), e <= a ? 1 : Math.max(0, 1 - (e - a) / (2 * a)));
      function Ca(e) {
        return function () {
          ((e |= 0), (e = (e + 1831565813) | 0));
          let a = Math.imul(e ^ (e >>> 15), 1 | e);
          return (
            (a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a),
            ((a ^ (a >>> 14)) >>> 0) / 4294967296
          );
        };
      }
      function La() {
        return { Tp: 0.55, flame: 1, oil: 1, steam: 0, wet: 0 };
      }
      function Pa() {
        let e = vt;
        return {
          n: e,
          x: new Float32Array(e),
          z: new Float32Array(e),
          yaw: new Float32Array(e),
          rad: new Float32Array(e),
          arc: new Float32Array(e),
          B: new Float32Array(e),
          M: new Float32Array(e),
          c: new Float32Array(e),
          k: new Float32Array(e),
          hx: new Float32Array(e),
          hz: new Float32Array(e),
          lift: new Float32Array(e),
          alive: new Float32Array(e),
          t: 0,
          burnt: 0,
          mean: 0,
          sd: 0,
          Mavg: 1,
        };
      }
      function sa(e, a) {
        for (let l = 0; l < e.n; l++) {
          let u = a() * 6.2832,
            c = Math.sqrt(a()) * Ct * 0.95;
          ((e.x[l] = Math.cos(u) * c),
            (e.z[l] = Math.sin(u) * c),
            (e.hx[l] = e.x[l]),
            (e.hz[l] = e.z[l]),
            (e.yaw[l] = a() * 6.2832),
            (e.rad[l] = 0.034 + a() * 0.022),
            (e.arc[l] = 1.5 + a() * 1.3),
            (e.B[l] = 0),
            (e.M[l] = 1),
            (e.c[l] = a() * 0.6),
            (e.k[l] = 0.9 + a() * 0.2),
            (e.lift[l] = 0),
            (e.alive[l] = 1));
        }
        ((e.t = 0), (e.burnt = 0), (e.mean = 0), (e.sd = 0));
      }
      function oa(e, a, l, u, c, r = 0, w = 0.78) {
        e.t += a;
        let m = Math.max(0, l - 0.28),
          o = 0,
          _ = 0,
          v = 0,
          s = 0,
          M = 0;
        for (let x = 0; x < e.n; x++) {
          if (e.alive[x] < 0.5) continue;
          let E = e.x[x],
            i = e.z[x],
            S = Math.sqrt(E * E + i * i) / Ct,
            f = m * (1.14 - 0.34 * S);
          if (u.on) {
            let O = E - u.x,
              j = i - u.z,
              ee = O * O + j * j;
            if (ee < 0.0036) {
              let F = (1 - Math.sqrt(ee) / 0.06) * a * 9;
              ((e.x[x] += (u.vx * 0.05 + -j * 6) * F * 0.12 + O * F * 0.12),
                (e.z[x] += (u.vz * 0.05 + O * 6) * F * 0.12 + j * F * 0.12),
                (e.c[x] = Math.max(0, e.c[x] - 3.2 * a * (0.4 + u.speed))),
                (e.yaw[x] += (c() - 0.5) * 6 * a),
                (e.lift[x] = Math.min(1, e.lift[x] + 4 * a)));
            }
          }
          e.lift[x] = Math.max(0, e.lift[x] - 2.2 * a);
          {
            let O = 1 - Math.exp(-0.9 * a);
            ((e.x[x] += (e.hx[x] - e.x[x]) * O), (e.z[x] += (e.hz[x] - e.z[x]) * O));
          }
          let t = Math.hypot(e.x[x], e.z[x]);
          (t > Ct && ((e.x[x] *= Ct / t), (e.z[x] *= Ct / t)),
            (e.c[x] = Math.min(1, e.c[x] + 0.22 * a)));
          let T = e.M[x];
          e.M[x] = Math.max(0.04, T - f * (0.1 + 0.05 * e.c[x]) * a);
          let G = 0.42 * Math.pow(f, 1.15) * (1.12 - 0.6 * e.M[x]) * (0.55 + 0.9 * e.c[x]) * e.k[x];
          (r > 0 && e.B[x] > w && (G *= 1 - 0.85 * r),
            (e.B[x] = Math.min(1, e.B[x] + G * a)),
            (o += e.B[x]),
            (_ += e.B[x] * e.B[x]),
            (M += e.M[x]),
            s++,
            e.B[x] > 0.86 && v++);
        }
        ((e.Mavg = M / Math.max(1, s)),
          s &&
            ((e.mean = o / s),
            (e.sd = Math.sqrt(Math.max(0, _ / s - e.mean * e.mean))),
            (e.burnt = v / s)));
      }
      function Ba() {
        let e = Ft;
        return {
          n: e,
          x: new Float32Array(e),
          y: new Float32Array(e),
          z: new Float32Array(e),
          vy: new Float32Array(e),
          rot: new Float32Array(e * 3),
          s: new Float32Array(e),
          B: new Float32Array(e),
          kind: new Uint8Array(e),
          landed: new Uint8Array(e),
          delay: new Float32Array(e),
          os: 0,
          spice: 0,
          curd: 0,
          meatIn: 0,
        };
      }
      function ia(e, a, l = 0) {
        for (let u = 0; u < e.n; u++) {
          let c = a() * 6.2832,
            r = Math.sqrt(a()) * 0.11;
          ((e.x[u] = Math.cos(c) * r),
            (e.z[u] = Math.sin(c) * r),
            (e.y[u] = 0.4),
            (e.vy[u] = 0),
            (e.landed[u] = 0),
            (e.delay[u] = 0),
            (e.rot[u * 3] = a() * 6.28),
            (e.rot[u * 3 + 1] = a() * 6.28),
            (e.rot[u * 3 + 2] = a() * 6.28),
            (e.s[u] = 0.021 + a() * 0.009),
            (e.B[u] = 0),
            (e.kind[u] = u < l ? 1 : 0));
        }
        ((e.os = 0), (e.spice = 0), (e.curd = 0), (e.meatIn = 0));
      }
      function jn(e, a, l, u, c, r) {
        let w = Math.max(0, l - 0.3),
          m = 0;
        for (let o = 0; o < e.n; o++) {
          if (e.delay[o] > 0) {
            e.delay[o] -= a;
            continue;
          }
          if (!e.landed[o]) {
            ((e.vy[o] -= 4.2 * a), (e.y[o] += e.vy[o] * a));
            let _ = c + e.s[o] * 0.62;
            e.y[o] <= _ &&
              ((e.y[o] = _),
              Math.abs(e.vy[o]) > 0.35
                ? ((e.vy[o] = -e.vy[o] * 0.26), r && r(o))
                : ((e.vy[o] = 0), (e.landed[o] = 1)));
            continue;
          }
          if ((m++, u.on)) {
            let _ = e.x[o] - u.x,
              v = e.z[o] - u.z,
              s = _ * _ + v * v;
            if (s < 0.0049) {
              let x = (1 - Math.sqrt(s) / 0.07) * a * 6;
              ((e.x[o] += _ * x * 0.5 + -v * x * 1.2),
                (e.z[o] += v * x * 0.5 + _ * x * 1.2),
                (e.rot[o * 3] += 3 * a * (0.5 + u.speed)));
            }
            let M = Math.hypot(e.x[o], e.z[o]);
            M > 0.12 && ((e.x[o] *= 0.12 / M), (e.z[o] *= 0.12 / M));
          }
          e.B[o] = Math.min(1, e.B[o] + w * 0.11 * a * (0.6 + 0.8 * (1 - e.os)));
        }
        return m;
      }
      function Da(e, a, l, u, c, r) {
        let w = Math.max(1, Math.ceil(a / 0.02)),
          m = a / w,
          o = 0;
        for (let _ = 0; _ < w; _++) o = jn(e, m, l, u, c, r);
        return o;
      }
      function Ga(e, a, l, u, c) {
        if (c < e.n * 0.9) return;
        let r = na((l - 0.3) / 0.5);
        e.os = Math.min(1, e.os + a * (0.012 + 0.05 * r * (0.25 + u)) * (1 - 0.3 * e.os));
      }
      function Oa(e, a, l, u = 0) {
        let c = aa[l],
          r = 0.42 + 0.35 * u;
        e.Tp += (c - e.Tp) * (1 - Math.exp(-r * a));
      }
      function Ia(e) {
        return e >= 85 ? 3 : e >= 65 ? 2 : e >= 45 ? 1 : 0;
      }
      var de = 0.047,
        He = 0.03,
        Fe = [0.088, 0.116, 0.144],
        me = Math.PI,
        Kn = {
          title: { p: [0.2, 0.5, 0.9], t: [0, 0.17, 0], f: 42 },
          play: { p: [0, 0.8, 0.37], t: [0, 0.085, 0.01], f: 58 },
          seal: { p: [0, 0.8, 0.5], t: [0, 0.2, 0.03], f: 52 },
          dum: { p: [0.1, 0.52, 0.82], t: [0, 0.2, 0], f: 44 },
          reveal: { p: [0, 0.78, 0.5], t: [0, 0.24, 0.06], f: 50 },
          taste: { p: [0, 0.64, 0.5], t: [0, 0.22, 0.07], f: 46 },
        };
      function qa(e, a, l, u, c) {
        let r = e - l,
          w = Math.exp(-u * c),
          m = a + u * r;
        return [l + (r + m * c) * w, (a - u * m * c) * w];
      }
      var Yn = `
attribute float aAng; attribute float aPh;
uniform float uTime, uLevel, uH, uSpread;
varying vec2 vUv; varying float vPh;
void main(){
  vUv = uv; vPh = aPh;
  float R = 0.062 + uSpread * 0.07;
  vec3 base = vec3(cos(aAng) * R, 0.0, sin(aAng) * R);
  float fl = 0.72 + 0.28 * sin(uTime * (9.0 + aPh * 5.0) + aPh * 40.0) * sin(uTime * 4.3 + aPh * 11.0);
  float h = uH * fl * (0.7 + 0.5 * fract(aPh * 7.31));
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 outv = vec3(cos(aAng), 0.0, sin(aAng));
  float y = position.y;
  vec3 p = base + right * (position.x * 0.03 * (1.0 - 0.55 * y)) + vec3(0.0, y * h, 0.0) + outv * (y * y * uSpread * 0.05);
  p.x += sin(uTime * 6.0 + aPh * 20.0 + y * 3.0) * 0.004 * y;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
}`,
        Xn = `
precision highp float;
uniform float uLevel, uTime;
varying vec2 vUv; varying float vPh;
void main(){
  float v = vUv.y, u = abs(vUv.x * 2.0 - 1.0);
  vec3 col = mix(vec3(0.12, 0.32, 1.0), vec3(1.0, 0.58, 0.14), smoothstep(0.02, 0.4, v));
  col = mix(col, vec3(1.0, 0.86, 0.45), smoothstep(0.45, 0.95, v) * (0.4 + 0.6 * uLevel));
  float a = pow(1.0 - v, 1.25) * (1.0 - pow(u, 1.6)) * (0.75 + 0.25 * sin(uTime * 17.0 + vPh * 30.0));
  a *= smoothstep(0.0, 0.05, v) * 0.9;
  gl_FragColor = vec4(col * 1.4, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
        Wn = `
vec3 ramp(float b){
  vec3 c0 = vec3(0.9, 0.85, 0.66), c1 = vec3(0.86, 0.68, 0.34), c2 = vec3(0.7, 0.45, 0.18), c3 = vec3(0.44, 0.24, 0.1), c4 = vec3(0.25, 0.13, 0.06), c5 = vec3(0.08, 0.05, 0.03);
  vec3 c = mix(c0, c1, smoothstep(0.0, 0.25, b));
  c = mix(c, c2, smoothstep(0.25, 0.5, b)); c = mix(c, c3, smoothstep(0.5, 0.7, b));
  c = mix(c, c4, smoothstep(0.7, 0.88, b)); return pow(mix(c, c5, smoothstep(0.88, 1.0, b)), vec3(2.2));
}`;
      async function Fa(e, a = {}) {
        let l = a.w || 720,
          u = Math.round((l * stageH()) / 405),
          c = new y.WebGLRenderer({
            canvas: e,
            antialias: !1,
            alpha: !1,
            powerPreference: 'high-performance',
            stencil: !1,
            preserveDrawingBuffer: !!a.preserve,
          });
        (c.setPixelRatio(1),
          c.setSize(l, u, !1),
          (c.outputColorSpace = y.SRGBColorSpace),
          (c.toneMapping = y.ACESFilmicToneMapping),
          (c.toneMappingExposure = 1),
          (c.shadowMap.enabled = a.shadows !== !1),
          (c.shadowMap.type = y.PCFShadowMap),
          (c.shadowMap.autoUpdate = !1));
        let r = new y.Scene();
        ((r.background = new y.Color(1182728)), (r.fog = new y.Fog(1182728, 1.4, 3.2)));
        let w = new y.PerspectiveCamera(56, 405 / stageH(), 0.02, 6),
          m = (() => {
            let h = new y.Scene(),
              R = new y.MeshBasicMaterial({ side: y.BackSide, vertexColors: !0 }),
              A = new y.SphereGeometry(5, 24, 12),
              L = new Float32Array(A.attributes.position.count * 3),
              q = A.attributes.position;
            for (let Z = 0; Z < q.count; Z++) {
              let W = (q.getY(Z) / 5 + 1) / 2;
              ((L[Z * 3] = 0.07 + 0.18 * W),
                (L[Z * 3 + 1] = 0.05 + 0.12 * W),
                (L[Z * 3 + 2] = 0.035 + 0.08 * W));
            }
            (A.setAttribute('color', new y.BufferAttribute(L, 3)), h.add(new y.Mesh(A, R)));
            let I = (Z, W, _e, Me, n, p, g) => {
              let b = new y.Mesh(
                new y.PlaneGeometry(Z, W),
                new y.MeshBasicMaterial({
                  color: new y.Color(p[0], p[1], p[2]).multiplyScalar(g),
                  side: y.DoubleSide,
                })
              );
              (b.position.set(_e, Me, n), b.lookAt(0, 0, 0), h.add(b));
            };
            (I(2.4, 2.4, -2.2, 3.2, 2, [1, 0.8, 0.52], 7),
              I(1.6, 3, 3.4, 1.4, 0.4, [0.7, 0.82, 1], 2.4),
              I(4, 0.5, 0, 1, -3.4, [1, 0.78, 0.5], 3.2),
              I(2, 1, 0.4, 0.6, 3.6, [1, 0.9, 0.78], 1.3));
            try {
              let Z = new y.PMREMGenerator(c),
                W = Z.fromScene(h, 0.035).texture;
              return (Z.dispose(), W);
            } catch {
              return null;
            }
          })(),
          o = (h) => new y.MeshStandardMaterial(Object.assign({ envMap: m }, h)),
          _ = await on(a.aniso || 4),
          v = (h, R) =>
            o(
              Object.assign(
                { map: h.map, normalMap: h.normalMap, roughnessMap: h.roughnessMap, roughness: 1 },
                R
              )
            ),
          s = new y.SpotLight(16766882, 8, 4, 0.62, 0.75, 1.6);
        (s.position.set(-0.34, 0.95, 0.5),
          s.target.position.set(0, 0.1, 0),
          (s.castShadow = c.shadowMap.enabled),
          s.shadow.mapSize.set(768, 768),
          (s.shadow.camera.near = 0.5),
          (s.shadow.camera.far = 2.4),
          (s.shadow.bias = -4e-4),
          (s.shadow.normalBias = 0.02),
          (s.shadow.radius = 2.5),
          r.add(s, s.target));
        let M = new y.PointLight(16747052, 0.5, 1.1, 1.6);
        (M.position.set(0, 0.075, 0), r.add(M));
        let x = new y.HemisphereLight(11125226, 6964006, 0.7);
        r.add(x);
        let E = v(_.counter, { envMapIntensity: 0.18, metalness: 0 }),
          i = new y.Mesh(new y.PlaneGeometry(1.8, 1.5).rotateX(-me / 2), E);
        (i.position.set(0, 0, 0.1), (i.receiveShadow = !0), r.add(i));
        let S = new y.Mesh(new y.PlaneGeometry(1.8, 0.9), v(_.tile, { envMapIntensity: 0.4 }));
        (S.position.set(0, 0.45, -0.64), (S.receiveShadow = !0), r.add(S));
        // A small daylight window and gently suspended spice bunches give the kitchen a lived-in frame.
        const kitchenWindow = new y.Group();
        const windowGlass = new y.Mesh(
          new y.PlaneGeometry(0.34, 0.26),
          new y.MeshBasicMaterial({ color: 0x9fb7b1, side: y.DoubleSide })
        );
        windowGlass.position.set(-0.68, 0.735, -0.628);
        kitchenWindow.add(windowGlass);
        const windowFrameMaterial = v(_.wood, { envMapIntensity: 0.42, roughness: 0.72 });
        for (const [x, yy, width, height] of [
          [-0.855, 0.735, 0.018, 0.29], [-0.505, 0.735, 0.018, 0.29],
          [-0.68, 0.875, 0.36, 0.018], [-0.68, 0.595, 0.36, 0.018],
          [-0.68, 0.735, 0.012, 0.26], [-0.68, 0.735, 0.34, 0.012],
        ]) {
          const bar = new y.Mesh(new y.BoxGeometry(width, height, 0.025), windowFrameMaterial);
          bar.position.set(x, yy, -0.612);
          kitchenWindow.add(bar);
        }
        kitchenWindow.position.set(0.88, -0.22, 0);
        r.add(kitchenWindow);
        const spiceBunches = [];
        const chiliMat = o({ color: 0xa7321d, roughness: 0.72, metalness: 0.02 });
        const twineMat = o({ color: 0xb89051, roughness: 0.9, metalness: 0 });
        for (const side of [-1, 1]) {
          const bunch = new y.Group();
          bunch.position.set(side * 0.27, 0.5, -0.565);
          const cord = new y.Mesh(new y.CylinderGeometry(0.002, 0.002, 0.11, 5), twineMat);
          cord.position.y = -0.045;
          bunch.add(cord);
          for (let k = 0; k < 4; k++) {
            const chili = new y.Mesh(new y.CapsuleGeometry(0.007, 0.052, 3, 6), chiliMat);
            chili.position.set((k - 1.5) * 0.016, -0.09 - (k % 2) * 0.012, 0.004);
            chili.rotation.z = (k - 1.5) * 0.12;
            bunch.add(chili);
          }
          r.add(bunch);
          spiceBunches.push(bunch);
        }
        let f = new y.Mesh(
          new y.BoxGeometry(0.95, 0.02, 0.11),
          v(_.wood, { envMapIntensity: 0.3 })
        );
        (f.position.set(0, 0.4, -0.58), (f.castShadow = f.receiveShadow = !0), r.add(f));
        let t = [];
        for (let h = 0; h < 6; h++) {
          let R = new y.CylinderGeometry(0.034, 0.034, 0.078, 18, 1, !1),
            A = R.attributes.uv;
          for (let L = 0; L < A.count; L++) A.setX(L, (h + A.getX(L)) / 6);
          t.push({ g: R, m: ae(-0.36 + h * 0.144, 0.449, -0.58) });
        }
        let T = new y.Mesh(
          Be(t),
          o({ map: _.jar.map, roughness: 0.28, metalness: 0, envMapIntensity: 0.9 })
        );
        ((T.castShadow = !0), r.add(T));
        let G = new y.Mesh(
          Be(
            t.map((h, R) => ({
              g: new y.CylinderGeometry(0.036, 0.036, 0.012, 16),
              m: ae(-0.36 + R * 0.144, 0.494, -0.58),
            }))
          ),
          o({ color: 13146684, metalness: 1, roughness: 0.3, envMapIntensity: 1.2 })
        );
        r.add(G);
        let O = new y.Mesh(
          new y.BoxGeometry(0.34, 0.018, 0.2),
          v(_.wood, { envMapIntensity: 0.25 })
        );
        (O.position.set(0.02, 0.009, -0.36), (O.castShadow = O.receiveShadow = !0), r.add(O));
        let j = new y.SphereGeometry(0.032, 14, 8, 0, me * 2, 0, me / 2),
          ee = new y.Mesh(
            Be([
              { g: j, m: ae(-0.07, 0.018, -0.36, 0, 0.6, 0, 1, 0.8, 1) },
              { g: j.clone(), m: ae(-0.01, 0.018, -0.33, 0, 2, 0, 0.9, 0.7, 0.9) },
              { g: j.clone(), m: ae(0.07, 0.018, -0.38, 0.1, 1, 0, 1, 0.8, 1) },
            ]),
            o({ color: 15323034, roughness: 0.55, metalness: 0, map: _.onion.map })
          );
        ((ee.castShadow = !0), r.add(ee));
        let F = new y.Mesh(
          Be(
            [0, 1, 2, 3].map((h) => ({
              g: new y.CapsuleGeometry(0.0065, 0.07, 3, 8),
              m: ae(
                0.12 + h * 0.016,
                0.02,
                -0.36 + (h % 2) * 0.012,
                0.12 * h,
                1.5 + h * 0.3,
                me / 2
              ),
            }))
          ),
          o({ color: 3050301, roughness: 0.4, metalness: 0 })
        );
        ((F.castShadow = !0), r.add(F));
        let oe = o({
            color: 14474722,
            metalness: 1,
            roughness: 0.3,
            side: y.DoubleSide,
            envMapIntensity: 1.1,
          }),
          d = [
            [0, 0],
            [0.04, 0.002],
            [0.072, 0.02],
            [0.082, 0.05],
            [0.08, 0.056],
            [0.075, 0.054],
            [0.076, 0.048],
            [0.066, 0.02],
            [0.034, 0.005],
            [0, 0.004],
          ].map((h) => new y.Vector2(h[0], h[1])),
          H = new y.LatheGeometry(d, 32),
          k = new y.Mesh(
            Be([
              { g: H, m: ae(-0.3, 0, 0) },
              { g: H.clone(), m: ae(0.3, 0, -0.1) },
            ]),
            oe
          );
        ((k.castShadow = k.receiveShadow = !0), r.add(k));
        let C = (h) =>
            o({
              color: h,
              roughness: 0.9,
              metalness: 0,
              map: _.dough.map,
              normalMap: _.dough.normalMap,
            }),
          X = new y.SphereGeometry(0.07, 16, 8, 0, me * 2, 0, me / 2),
          re = new y.Mesh(X, C(11545114));
        ((re.scale.y = 0.35), re.position.set(-0.3, 0.04, 0));
        let J = new y.Mesh(X, C(15854816));
        ((J.scale.y = 0.3), J.position.set(0.3, 0.04, -0.1), r.add(re, J));
        let Ke = o({ color: 1842208, metalness: 0.85, roughness: 0.5, envMapIntensity: 0.8 }),
          ge = new y.Mesh(
            Be([
              { g: new y.CylinderGeometry(0.115, 0.125, 0.02, 32), m: ae(0, 0.01, 0) },
              { g: new y.TorusGeometry(0.075, 0.012, 8, 32).rotateX(me / 2), m: ae(0, 0.026, 0) },
              ...[0, me / 3, (2 * me) / 3].map((h) => ({
                g: new y.BoxGeometry(0.34, 0.012, 0.014),
                m: ae(0, 0.041, 0, 0, h, 0),
              })),
              ...[0, 1, 2, 3].map((h) => ({
                g: new y.CylinderGeometry(0.01, 0.012, 0.04, 8),
                m: ae(
                  Math.cos((h * me) / 2 + me / 4) * 0.115,
                  0.02,
                  Math.sin((h * me) / 2 + me / 4) * 0.115
                ),
              })),
            ]),
            Ke
          );
        ((ge.castShadow = ge.receiveShadow = !0), r.add(ge));
        let ue = 40,
          ye = new y.InstancedBufferGeometry(),
          V = new y.PlaneGeometry(1, 1, 1, 3);
        (V.translate(0, 0.5, 0),
          (ye.index = V.index),
          ye.setAttribute('position', V.attributes.position),
          ye.setAttribute('uv', V.attributes.uv));
        let at = new Float32Array(ue),
          Ee = new Float32Array(ue);
        for (let h = 0; h < ue; h++)
          ((at[h] = (h / ue) * me * 2),
            (Ee[h] = (Math.sin(h * 12.9898) * 43758.5453) % 1),
            (Ee[h] = Math.abs(Ee[h])));
        (ye.setAttribute('aAng', new y.InstancedBufferAttribute(at, 1)),
          ye.setAttribute('aPh', new y.InstancedBufferAttribute(Ee, 1)),
          (ye.instanceCount = ue));
        let nt = new y.ShaderMaterial({
            vertexShader: Yn,
            fragmentShader: Xn,
            transparent: !0,
            depthWrite: !1,
            blending: y.AdditiveBlending,
            side: y.DoubleSide,
            uniforms: {
              uTime: { value: 0 },
              uLevel: { value: 0.6 },
              uH: { value: 0.08 },
              uSpread: { value: 0.4 },
            },
          }),
          ut = new y.Mesh(ye, nt);
        (ut.position.set(0, 0.032, 0), (ut.frustumCulled = !1), (ut.renderOrder = 5), r.add(ut));
        let be = new y.Group();
        ((be.position.y = de), r.add(be));
        let garnish = createSignatureGarnish(y, be, Fe[2] + 0.004);
        let Ye = v(_.brass, { metalness: 0.92, envMapIntensity: 1.25 }),
          Xe = new y.Mesh(dn(), Ye);
        ((Xe.castShadow = !0), (Xe.receiveShadow = !0), be.add(Xe));
        let Pt = new y.Mesh(
          pn(),
          v(_.potIn, { metalness: 0.5, envMapIntensity: 0.22, side: y.BackSide })
        );
        ((Pt.receiveShadow = !0), be.add(Pt));
        let Te = new y.Mesh(un(), Ye);
        ((Te.castShadow = !0), be.add(Te));
        let Kt = fn();
        for (let h of [-1, 1]) {
          let R = new y.Mesh(Kt, Ye);
          (R.position.set(h * 0.188, 0.165, 0), (R.scale.x = h), (R.castShadow = !0), be.add(R));
        }
        let Ge = o({
          color: 4071430,
          emissive: 1444354,
          roughness: 0.05,
          metalness: 0,
          normalMap: _.oil.normalMap,
          normalScale: new y.Vector2(0.5, 0.5),
          envMapIntensity: 2.6,
        });
        _.oil.normalMap.repeat.set(2, 2);
        {
          let h = document.createElement('canvas');
          h.width = h.height = 128;
          let R = h.getContext('2d');
          ((R.fillStyle = '#c9c9c9'), R.fillRect(0, 0, 128, 128));
          let A = 7,
            L = () => ((A = (A * 16807) % 2147483647), A / 2147483647);
          for (let I = 0; I < 46; I++) {
            let Z = L() * 6.283,
              W = 10 + L() * 50,
              _e = 0.5 + L() * 1.4,
              Me = L() < 0.55;
            ((R.strokeStyle = Me ? 'rgba(255,255,255,0.55)' : 'rgba(70,70,70,0.35)'),
              (R.lineWidth = 2 + L() * 7),
              (R.lineCap = 'round'),
              R.beginPath(),
              R.arc(64, 64, W, Z, Z + _e),
              R.stroke());
          }
          let q = new y.CanvasTexture(h);
          ((q.colorSpace = y.SRGBColorSpace),
            (q.wrapS = q.wrapT = y.ClampToEdgeWrapping),
            (Ge.map = q));
        }
        let ft = new y.Mesh(new y.CircleGeometry(1, 64).rotateX(-me / 2), Ge);
        ((ft.position.y = He),
          ft.scale.setScalar(pt(He) * 0.998),
          (ft.receiveShadow = !0),
          be.add(ft));
        let ne = o({
          color: 16777215,
          roughness: 0.55,
          metalness: 0,
          envMapIntensity: 0.2,
          side: y.DoubleSide,
        });
        ne.onBeforeCompile = (h) => {
          ((h.vertexShader = h.vertexShader
            .replace(
              '#include <common>',
              `#include <common>
attribute vec2 aS; varying vec2 vS; varying float vArc;`
            )
            .replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>
vS = aS; vArc = uv.x;`
            )),
            (h.fragmentShader = h.fragmentShader
              .replace(
                '#include <common>',
                `#include <common>
varying vec2 vS; varying float vArc;
` + Wn
              )
              .replace(
                '#include <color_fragment>',
                `#include <color_fragment>
float edge = pow(abs(vArc * 2.0 - 1.0), 3.0); float bb = clamp(vS.x + 0.2 * edge * (0.25 + vS.x), 0.0, 1.0); float gr = fract(sin(dot(vec2(vArc * 13.1, vS.y * 7.7 + vS.x * 3.1), vec2(12.9898, 78.233))) * 43758.5453); diffuseColor.rgb = ramp(bb) * (0.9 + 0.2 * gr);`
              )
              .replace(
                '#include <roughnessmap_fragment>',
                `#include <roughnessmap_fragment>
roughnessFactor = mix(0.3, 0.85, 1.0 - vS.y) * (1.0 - 0.3 * smoothstep(0.7, 1.0, vS.x));`
              )));
        };
        let $e = hn(6),
          st = new Float32Array(vt * 2);
        $e.setAttribute('aS', new y.InstancedBufferAttribute(st, 2).setUsage(y.DynamicDrawUsage));
        let ve = new y.InstancedMesh($e, ne, vt);
        (ve.instanceMatrix.setUsage(y.DynamicDrawUsage),
          (ve.frustumCulled = !1),
          (ve.receiveShadow = !0),
          (ve.castShadow = !1),
          be.add(ve));
        let Mt = new Uint8Array(vt),
          se = new Float32Array(vt),
          Yt = v(_.meat, { metalness: 0, envMapIntensity: 0.6 });
        Yt.onBeforeCompile = (h) => {
          ((h.vertexShader = h.vertexShader
            .replace(
              '#include <common>',
              `#include <common>
attribute vec2 aS; varying vec2 vS;`
            )
            .replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>
vS = aS;`
            )),
            (h.fragmentShader = h.fragmentShader
              .replace(
                '#include <common>',
                `#include <common>
varying vec2 vS;`
              )
              .replace(
                '#include <color_fragment>',
                `#include <color_fragment>
vec3 br = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.46, 0.27, 0.18), smoothstep(0.0, 0.8, vS.x)); vec3 pot = mix(vec3(0.86, 0.7, 0.3), vec3(0.5, 0.3, 0.1), smoothstep(0.0, 0.9, vS.x)); diffuseColor.rgb = vS.y > 0.5 ? pot : br;`
              )
              .replace(
                '#include <roughnessmap_fragment>',
                `#include <roughnessmap_fragment>
roughnessFactor = mix(0.5, 0.32, vS.x);`
              )));
        };
        let kt = mn(5),
          ot = new Float32Array(Ft * 2);
        kt.setAttribute('aS', new y.InstancedBufferAttribute(ot, 2).setUsage(y.DynamicDrawUsage));
        let Oe = new y.InstancedMesh(kt, Yt, Ft);
        (Oe.instanceMatrix.setUsage(y.DynamicDrawUsage),
          (Oe.frustumCulled = !1),
          (Oe.castShadow = !1),
          (Oe.receiveShadow = !0),
          (Oe.visible = !1),
          be.add(Oe));
        let Xt = new y.MeshBasicMaterial({
            color: 8006668,
            transparent: !0,
            opacity: 0,
            depthWrite: !1,
          }),
          it = new y.Mesh(new y.RingGeometry(0.1, 0.16, 48).rotateX(-me / 2), Xt);
        ((it.position.y = He + 0.0015),
          be.add(it),
          _.rice.map.repeat.set(1.3, 1.3),
          _.riceTop.map.repeat.set(1.3, 1.3));
        let Wt = [16777215, 16772804, 16777215].map((h, R) =>
            o({
              color: h,
              map: R === 2 ? _.riceTop.map : _.rice.map,
              roughness: 0.7,
              metalness: 0,
              envMapIntensity: 0.25,
            })
          ),
          Bt = (h) => {
            let R = [
                [0, 0.5],
                [0.3, 0.5],
                [0.6, 0.5],
                [0.82, 0.49],
                [0.94, 0.46],
                [0.99, 0.4],
                [1, 0.25],
                [h, -0.5],
              ]
                .reverse()
                .map((I) => new y.Vector2(I[0], I[1])),
              A = new y.LatheGeometry(R, 56),
              L = A.attributes.position,
              q = A.attributes.uv;
            for (let I = 0; I < L.count; I++) {
              let Z = L.getX(I),
                W = L.getZ(I),
                _e = L.getY(I);
              (_e > 0.3 &&
                L.setY(
                  I,
                  _e +
                    (Math.sin(Z * 9 + 1.3) * Math.cos(W * 8) + 0.5 * Math.sin(Z * 19 + W * 15)) *
                      0.1 *
                      (1 - 0.6 * Math.min(1, Math.hypot(Z, W)))
                ),
                Math.hypot(Z, W) > 0.97
                  ? q.setXY(I, (Math.atan2(W, Z) / 6.2832) * 7, (_e + 0.5) * 0.5)
                  : q.setXY(I, Z * 0.5 + 0.5, W * 0.5 + 0.5));
            }
            return (A.computeVertexNormals(), A);
          },
          Dt = Fe.map((h, R) => {
            let A = R === 0 ? 0.042 : Fe[R - 1] - 0.004,
              L = Math.min(1, Math.max(0.5, (pt(A + 0.004) - 0.01) / (pt(h) - 0.006))),
              q = new y.Mesh(Bt(L), Wt[R]);
            return (
              (q.receiveShadow = !0),
              (q.castShadow = !1),
              (q.visible = !1),
              be.add(q),
              (q.userData.top = h),
              q
            );
          }),
          Ne = 240,
          fa = new y.CircleGeometry(1, 8).scale(0.011, 0.0042, 1).rotateX(-me / 2),
          Ce = new y.InstancedMesh(
            fa,
            o({
              color: 16777215,
              roughness: 0.6,
              metalness: 0,
              side: y.DoubleSide,
              envMapIntensity: 0.3,
            }),
            Ne
          );
        (Ce.instanceMatrix.setUsage(y.DynamicDrawUsage),
          (Ce.frustumCulled = !1),
          (Ce.count = 0),
          be.add(Ce));
        let le = {
            n: 0,
            x: new Float32Array(Ne),
            y: new Float32Array(Ne),
            z: new Float32Array(Ne),
            yaw: new Float32Array(Ne),
            t: new Float32Array(Ne),
            top: new Float32Array(Ne),
          },
          Ie = new y.Group();
        ((Ie.visible = !1), r.add(Ie));
        let We = new y.LatheGeometry(
            [
              [0, 0.052],
              [0.02, 0.05],
              [0.07, 0.04],
              [0.13, 0.024],
              [0.175, 0.008],
              [0.187, 0.002],
              [0.19, -0.004],
              [0.19, -0.014],
              [0.185, -0.018],
              [0.179, -0.012],
              [0.17, 0],
              [0.12, 0.016],
              [0.06, 0.03],
              [0, 0.042],
            ].map((h) => new y.Vector2(h[0], h[1])),
            56
          ),
          ht = new y.Mesh(
            We,
            o({
              map: _.brass.map,
              normalMap: _.brass.normalMap,
              roughnessMap: _.brass.roughnessMap,
              roughness: 1,
              metalness: 0.92,
              side: y.DoubleSide,
              envMapIntensity: 1.3,
            })
          );
        ((ht.castShadow = !0), Ie.add(ht));
        let Gt = new y.Mesh(new y.SphereGeometry(0.014, 14, 10), Ye);
        ((Gt.position.y = 0.062), (Gt.castShadow = !0), Ie.add(Gt));
        let mt = o({
            map: _.dough.map,
            normalMap: _.dough.normalMap,
            roughness: 0.88,
            metalness: 0,
            envMapIntensity: 0.2,
          }),
          rt = gn(0.186, 0.012),
          lt = new y.Mesh(rt, mt);
        ((lt.position.y = je - 0.014),
          (lt.castShadow = !0),
          (lt.visible = !1),
          rt.setDrawRange(0, 0),
          be.add(lt));
        let Ot = new y.Mesh(
          (() => {
            let h = new y.SphereGeometry(0.034, 20, 12, 0, me * 2, 0, me / 2);
            h.scale(1, 0.7, 1);
            let R = h.attributes.position;
            for (let A = 0; A < R.count; A++) {
              let L = R.getX(A),
                q = R.getZ(A),
                I = Math.sin(L * 260) * Math.cos(q * 240) * 0.0016;
              R.setY(A, R.getY(A) + (R.getY(A) > 0.002 ? I : 0));
            }
            return (h.computeVertexNormals(), h);
          })(),
          o({ map: _.strata.map, roughness: 0.7, metalness: 0 })
        );
        ((Ot.visible = !1), r.add(Ot));
        let Se = wn(_, m),
          Qe = Se.hand(!1, !0),
          gt = Se.hand(!0, !1);
        (r.add(Qe, gt),
          Qe.add(Se.spoon),
          Qe.add(Se.ladle),
          Qe.add(Se.dough),
          (Se.ladle.visible = !1),
          (Se.dough.visible = !1),
          Se.dough.position.set(0, -0.018, 0.075),
          Se.bowl.position.set(0, 0.048, 0.085),
          gt.add(Se.bowl),
          (Se.bowl.visible = !1),
          Qe.position.set(0.2, 0.25, 0.5),
          gt.position.set(-0.45, 0.25, 0.55));
        let ct = new ta(r, a.fx || 420),
          $ = {
            p: [0, 0, 0],
            t: [0, 0, 0],
            f: 56,
            vp: [0, 0, 0],
            vt: [0, 0, 0],
            vf: 0,
            tp: [0, 0, 0],
            tt: [0, 0, 0],
            tf: 56,
            w: 5.2,
            shake: 0,
            breath: 1,
          };
        function De(h, R = 5.2, A = !1) {
          let L = Kn[h];
          (($.tp = L.p.slice()),
            ($.tt = L.t.slice()),
            ($.tf = L.f),
            ($.w = R),
            A &&
              (($.p = L.p.slice()),
              ($.t = L.t.slice()),
              ($.f = L.f),
              ($.vp = [0, 0, 0]),
              ($.vt = [0, 0, 0]),
              ($.vf = 0)));
        }
        De('title', 5, !0);
        let ha = new y.Vector3(),
          we = {
            time: 0,
            flameLevel: 0.62,
            tp: 0.55,
            steam: 0.3,
            shakeT: 0,
            firePulse: 0,
            aspect: 405 / 720,
          },
          Ve = new y.Matrix4(),
          Et = new y.Quaternion(),
          Tt = new y.Euler(),
          St = new y.Vector3(),
          ze = new y.Vector3();
        function Ja(h, R) {
          let A = ve.instanceMatrix.array;
          for (let L = 0; L < h.n; L++) {
            let q = L * 16,
              I = h.rad[L] * (1 - 0.22 * (1 - h.M[L])) * 1,
              Z = He + 0.0032 + h.lift[L] * 0.01 + (1 - h.M[L]) * 0.0018,
              W = h.x[L],
              _e = h.z[L];
            if (Mt[L]) {
              se[L] += R;
              let B = se[L];
              if (B > 0) {
                let K = Math.min(1, B / 0.55);
                ((Z += K * K * 0.22),
                  (I *= 1 - K * K),
                  (W *= 1 - K * 0.4),
                  (_e *= 1 - K * 0.4),
                  K >= 1 && (I = 0));
              }
            }
            h.alive[L] < 0.5 && !Mt[L] && (I = 0);
            let Me = Math.cos(h.yaw[L]),
              n = Math.sin(h.yaw[L]),
              p = h.lift[L] * 0.5 + (1 - h.M[L]) * 0.1 * Math.sin(L * 7.3),
              g = Math.cos(p),
              b = Math.sin(p);
            ((A[q] = Me * I),
              (A[q + 1] = 0),
              (A[q + 2] = -n * I),
              (A[q + 3] = 0),
              (A[q + 4] = n * b * I),
              (A[q + 5] = g * I),
              (A[q + 6] = Me * b * I),
              (A[q + 7] = 0),
              (A[q + 8] = n * g * I),
              (A[q + 9] = -b * I),
              (A[q + 10] = Me * g * I),
              (A[q + 11] = 0),
              (A[q + 12] = W),
              (A[q + 13] = Z),
              (A[q + 14] = _e),
              (A[q + 15] = 1),
              (st[L * 2] = h.B[L]),
              (st[L * 2 + 1] = h.M[L]));
          }
          ((ve.instanceMatrix.needsUpdate = !0), ($e.attributes.aS.needsUpdate = !0));
        }
        function en(h, R) {
          for (let A = 0; A < h.n; A++) ((Mt[A] = 1), (se[A] = -R() * 0.5));
        }
        function ma() {
          (Mt.fill(0), se.fill(0));
        }
        function ga(h) {
          let R = Oe.instanceMatrix.array;
          for (let A = 0; A < h.n; A++) {
            (Tt.set(h.rot[A * 3], h.rot[A * 3 + 1], h.rot[A * 3 + 2]), Et.setFromEuler(Tt));
            let L = h.delay[A] <= 0 ? 1 : 0;
            St.set(h.x[A], h.y[A], h.z[A]);
            let q = h.s[A] * (h.kind[A] ? 1.1 : 1) * L;
            (ze.set(q, q, q),
              Ve.compose(St, Et, ze),
              Ve.toArray(R, A * 16),
              (ot[A * 2] = h.B[A]),
              (ot[A * 2 + 1] = h.kind[A]));
          }
          ((Oe.instanceMatrix.needsUpdate = !0), (kt.attributes.aS.needsUpdate = !0));
        }
        function Qt(h, R) {
          for (let A = 0; A < 3; A++) {
            let L = Dt[A],
              q = L.userData.top,
              I = A === 0 ? 0.042 : Fe[A - 1] - 0.004,
              Z = q - I,
              W = A < h - 1 ? 1 : A === h - 1 ? R : 0;
            L.visible = W > 0.001;
            let _e = pt(q) - 0.006,
              Me = Math.max(5e-4, Z * W);
            (L.scale.set(
              _e * (0.5 + 0.5 * Math.min(1, W * 1.4)),
              Me,
              _e * (0.5 + 0.5 * Math.min(1, W * 1.4))
            ),
              L.position.set(0, I + Me * 0.5, 0),
              (L.rotation.y = (1 - W) * 0.9 + A * 1.7));
          }
        }
        function he(h, R, A) {
          let L = [11826218, 4039498, 15766058][R],
            q = new y.Color(L),
            I = Fe[h] + 0.001;
          for (let Z = 0; Z < A && le.n < Ne; Z++) {
            let W = le.n++,
              _e = Math.random() * me * 2,
              Me = Math.sqrt(Math.random()) * (pt(I) - 0.02);
            ((le.x[W] = Math.cos(_e) * Me),
              (le.z[W] = Math.sin(_e) * Me),
              (le.yaw[W] = Math.random() * me),
              (le.t[W] = -Math.random() * 0.4),
              (le.top[W] = I + Math.random() * 0.002),
              (le.y[W] = I + 0.15 + Math.random() * 0.05),
              Ce.setColorAt(W, q.clone().offsetHSL(0, 0, (Math.random() - 0.5) * 0.08)));
          }
          ((Ce.count = le.n), Ce.instanceColor && (Ce.instanceColor.needsUpdate = !0));
        }
        function dt(h) {
          if (le.n) {
            for (let R = 0; R < le.n; R++)
              ((le.t[R] += h),
                le.t[R] > 0 &&
                  le.y[R] > le.top[R] &&
                  (le.y[R] = Math.max(le.top[R], le.y[R] - h * (0.5 + le.t[R] * 1.6))),
                Tt.set(0, le.yaw[R], 0),
                Et.setFromEuler(Tt),
                St.set(le.x[R], le.y[R], le.z[R]),
                ze.set(1, 1, 1),
                Ve.compose(St, Et, ze),
                Ce.setMatrixAt(R, Ve));
            Ce.instanceMatrix.needsUpdate = !0;
          }
        }
        function tn() {
          ((le.n = 0), (Ce.count = 0));
        }
        function wa(h, R, A, L = 0) {
          (h.position.copy(R), h.lookAt(A), L && h.rotateZ(L));
        }
        function ya(h, R, A, L) {
          return L.set(h, R + de, A);
        }
        function _a(h) {
          c.setSize(h, Math.round((h * stageH()) / 405), !1);
        }
        function va(h) {
          ((c.shadowMap.enabled = h),
            (s.castShadow = h),
            r.traverse((R) => {
              R.material && (R.material.needsUpdate = !0);
            }));
        }
        function xa(h) {
          we.time += h;
          let R = we.time;
          spiceBunches.forEach((bunch, index) => {
            bunch.rotation.z = Math.sin(R * 1.15 + index * 2.4) * 0.035;
          });
          ((nt.uniforms.uTime.value = R),
            (nt.uniforms.uLevel.value = we.flameLevel),
            (nt.uniforms.uH.value = 0.035 + 0.1 * we.flameLevel),
            (nt.uniforms.uSpread.value = we.flameLevel));
          let A = 0.8 + 0.2 * Math.sin(R * 11) * Math.sin(R * 7.3) + 0.08 * Math.sin(R * 23);
          ((M.intensity = (0.06 + 0.4 * we.flameLevel) * A * (1 + we.firePulse)),
            (we.firePulse *= Math.exp(-h * 3)),
            (s.intensity = 8 * (0.97 + 0.03 * Math.sin(R * 3.1))),
            (Ge.normalMap.offset.x += h * 0.02 * (0.3 + we.tp)),
            (Ge.normalMap.offset.y += h * 0.015 * (0.3 + we.tp)));
          for (let I = 0; I < 3; I++) {
            let Z = qa($.p[I], $.vp[I], $.tp[I], $.w, h);
            (($.p[I] = Z[0]), ($.vp[I] = Z[1]));
            let W = qa($.t[I], $.vt[I], $.tt[I], $.w, h);
            (($.t[I] = W[0]), ($.vt[I] = W[1]));
          }
          {
            let I = qa($.f, $.vf, $.tf, $.w, h);
            (($.f = I[0]), ($.vf = I[1]));
          }
          let L = $.breath,
            q = $.shake;
          (w.position.set(
            $.p[0] + Math.sin(R * 0.7) * 0.004 * L,
            $.p[1] + Math.sin(R * 0.9 + 1) * 0.003 * L,
            $.p[2] + Math.sin(R * 0.55 + 2) * 0.003 * L
          ),
            w.lookAt($.t[0], $.t[1], $.t[2]),
            q > 0.001 &&
              ((w.position.x += (Math.sin(R * 41) + Math.sin(R * 27.3)) * 0.003 * q),
              (w.position.y += (Math.sin(R * 37.1) + Math.sin(R * 23.7)) * 0.003 * q),
              ($.shake *= Math.exp(-h * 5))),
            w.aspect !== 405 / stageH() &&
              ((w.aspect = 405 / stageH()), _a(c.getSize(new y.Vector2()).x), (w.fov = 0)),
            Math.abs(w.fov - tallFov($.f)) > 0.01 && ((w.fov = tallFov($.f)), w.updateProjectionMatrix()),
            ct.update(h, na(we.tp)));
        }
        let ba = 0;
        function It() {
          (c.shadowMap.enabled && (ba++ & (It.lean ? 3 : 1)) === 0 && (c.shadowMap.needsUpdate = !0),
            c.render(r, w));
        }
        return {
          R: c,
          scene: r,
          cam: w,
          T: _,
          E: m,
          std: o,
          key: s,
          fire: M,
          hemi: x,
          pot: be,
          oil: ft,
          oilM: Ge,
          onions: ve,
          meat: Oe,
          sep: it,
          sepM: Xt,
          riceL: Dt,
          lid: Ie,
          rope: lt,
          ropeG: rt,
          spoonful: Ot,
          handR: Qe,
          handL: gt,
          H: Se,
          fx: ct,
          K: pe,
          st: we,
          cs: $,
          flameM: nt,
          flakes: Ce,
          signature: garnish,
          camTo: De,
          update: xa,
          render: It,
          updateOnions: Ja,
          liftOnions: en,
          resetOnionsVis: ma,
          updateMeat: ga,
          setRice: Qt,
          dropFlakes: he,
          updateFlakes: dt,
          clearFlakes: tn,
          aim: wa,
          potToWorld: ya,
          setSize: _a,
          setShadows: va,
          leanShadows: (h) => (It.lean = h),
          ROPE_IDX: Aa * Ha * 6,
          brassM: Ye,
          tmpV: ha,
        };
      }
      var yn = typeof window < 'u' ? window.AudioContext || window.webkitAudioContext : null,
        ra =
          typeof window < 'u'
            ? window.OfflineAudioContext || window.webkitOfflineAudioContext
            : null;
      function Nt(e) {
        return function () {
          ((e |= 0), (e = (e + 1831565813) | 0));
          let a = Math.imul(e ^ (e >>> 15), 1 | e);
          return (
            (a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a),
            ((a ^ (a >>> 14)) >>> 0) / 4294967296
          );
        };
      }
      var $a = null;
      function Va(e) {
        try {
          return new AudioBuffer({ length: e, sampleRate: 22050, numberOfChannels: 1 });
        } catch {
          return (!$a && ra && ($a = new ra(1, 1, 22050)), $a.createBuffer(1, e, 22050));
        }
      }
      function Ua(e, a = 0.9) {
        let l = 0;
        for (let u = 0; u < e.length; u++) l = Math.max(l, Math.abs(e[u]));
        if (l > 0) {
          let u = a / l;
          for (let c = 0; c < e.length; c++) e[c] *= u;
        }
      }
      function fe(e, a, l = 0.9) {
        let u = Math.max(1, (22050 * e) | 0),
          c = Va(u),
          r = c.getChannelData(0);
        for (let w = 0; w < u; w++) r[w] = a(w / 22050, w, u);
        return (Ua(r, l), c);
      }
      function xt(e, a, l) {
        return e + (a - e) * l;
      }
      function Qn(e, a) {
        let l = Nt(a);
        return fe(e, () => l() * 2 - 1, 0.8);
      }
      function Zn(e, a, l) {
        let u = (22050 * e) | 0,
          c = Va(u),
          r = c.getChannelData(0),
          w = Nt(l),
          m = 0;
        for (; m < u; ) {
          m += (-Math.log(1 - w()) / a) * 22050;
          let o = m | 0,
            _ = 0.25 + w() * 0.75,
            v = 30 + ((w() * 180) | 0);
          for (let s = 0; s < v && o + s < u; s++)
            r[o + s] += (w() * 2 - 1) * _ * Math.exp(-s / (v * 0.28));
        }
        return (Ua(r, 0.9), c);
      }
      function Jn(e, a, l) {
        let u = (22050 * e) | 0,
          c = Va(u),
          r = c.getChannelData(0),
          w = Nt(l),
          m = 0;
        for (; m < u; ) {
          m += (-Math.log(1 - w()) / a) * 22050;
          let o = m | 0,
            _ = 140 + w() * 160,
            v = ((0.025 + w() * 0.05) * 22050) | 0,
            s = 0.35 + w() * 0.65;
          for (let M = 0; M < v && o + M < u; M++) {
            let x = M / 22050,
              E = _ * (1 + (2.4 * M) / v);
            r[o + M] += Math.sin(6.2832 * E * x) * s * Math.exp(-M / (v * 0.35));
          }
        }
        return (Ua(r, 0.9), c);
      }
      var $t = () => new Promise((e) => setTimeout(e, 0));
      async function es() {
        let e = {},
          a = Nt(77),
          l = 6.2832,
          u = (s, M, x) => Math.min(1, s / M) * Math.exp(-s / x);
        ((e.tick = fe(0.06, (s) => Math.sin(l * 1800 * s) * u(s, 0.002, 0.012), 0.6)),
          (e.chime = fe(
            0.7,
            (s) =>
              Math.sin(l * 880 * s) * u(s, 0.004, 0.18) +
              0.8 *
                Math.sin(l * 1318.5 * Math.max(0, s - 0.09)) *
                (s > 0.09 ? u(s - 0.09, 0.004, 0.22) : 0),
            0.7
          )),
          (e.coin = fe(
            0.5,
            (s) =>
              Math.sin(l * 1568 * s) * u(s, 0.002, 0.07) +
              Math.sin(l * 2093 * Math.max(0, s - 0.06)) *
                (s > 0.06 ? u(s - 0.06, 0.002, 0.16) : 0),
            0.7
          )),
          (e.thump = fe(
            0.45,
            (s) =>
              Math.sin(l * (55 + 90 * Math.exp(-s * 18)) * s) * u(s, 0.003, 0.14) +
              (a() * 2 - 1) * Math.exp(-s * 60) * 0.35,
            0.9
          )),
          (e.boom = fe(
            1,
            (s) => Math.sin(l * (34 + 40 * Math.exp(-s * 9)) * s) * u(s, 0.01, 0.35),
            0.95
          )),
          (e.clink = fe(
            0.55,
            (s) =>
              (Math.sin(l * 2210 * s) * 0.6 +
                Math.sin(l * 3390 * s) * 0.45 +
                Math.sin(l * 5120 * s) * 0.3) *
              u(s, 0.001, 0.09),
            0.55
          )),
          (e.arp = fe(
            1.3,
            (s) => {
              let M = 0,
                x = [523.25, 659.25, 783.99, 1046.5];
              for (let E = 0; E < 4; E++) {
                let i = s - E * 0.09;
                i > 0 &&
                  (M +=
                    Math.sin(l * x[E] * i) * u(i, 0.004, 0.32) * 0.6 +
                    Math.sin(l * x[E] * 2 * i) * u(i, 0.004, 0.2) * 0.18);
              }
              return M;
            },
            0.75
          )));
        let c = 0;
        e.scrape = fe(
          0.3,
          (s) => (
            (c = xt(c, a() * 2 - 1, 0.18 + 0.1 * Math.sin(s * 30))),
            c * Math.sin(Math.min(1, s / 0.3) * Math.PI) * (0.6 + 0.4 * Math.sin(s * 90))
          ),
          0.7
        );
        let r = 0;
        ((e.swoosh = fe(
          0.4,
          (s) => (
            (r = xt(r, a() * 2 - 1, 0.04 + 0.5 * Math.sin(Math.min(1, s / 0.4) * Math.PI))),
            r * Math.sin(Math.min(1, s / 0.4) * Math.PI)
          ),
          0.75
        )),
          await $t(),
          (e.glug = fe(
            0.55,
            (s) => {
              let M = 0.55 + 0.45 * Math.sin(l * (12 + 6 * s) * s);
              return (
                Math.sin(l * (330 - 190 * s) * s) * M * Math.sin(Math.min(1, s / 0.55) * Math.PI) +
                (a() * 2 - 1) * 0.12 * M
              );
            },
            0.7
          )),
          (e.pop = fe(
            0.12,
            (s) => Math.sin(l * (900 * Math.exp(-s * 18) + 220) * s) * u(s, 0.001, 0.025),
            0.6
          )));
        let w = 0;
        e.thud = fe(0.2, (s) => ((w = xt(w, a() * 2 - 1, 0.06)), w * u(s, 0.002, 0.05) * 3), 0.8);
        let m = 0;
        ((e.pfff = fe(
          0.9,
          (s) => ((m = xt(m, a() * 2 - 1, 0.7)), (a() * 2 - 1 - m * 0.7) * u(s, 0.02, 0.28)),
          0.8
        )),
          await $t(),
          (e.shimmer = fe(
            1.5,
            (s) =>
              (Math.sin(l * 2093 * s) +
                0.7 * Math.sin(l * 2637 * s) +
                0.5 * Math.sin(l * 3136 * s) +
                0.35 * Math.sin(l * 4186 * s)) *
              u(s, 0.03, 0.55) *
              (0.8 + 0.2 * Math.sin(l * 7 * s)),
            0.6
          )),
          (e.mmm = fe(
            1,
            (s) => {
              let M = 0,
                x = 150 - 14 * s;
              for (let E = 1; E < 22; E++) {
                let i = x * E,
                  S =
                    Math.exp(-Math.pow((i - 700) / 280, 2)) +
                    0.7 * Math.exp(-Math.pow((i - 1100) / 380, 2));
                M += (Math.sin(l * i * s) * S) / E;
              }
              return M * u(s, 0.12, 0.45);
            },
            0.7
          )),
          (e.crunch = fe(
            0.35,
            (s, M) => {
              let x = 0;
              for (let E = 0; E < 5; E++) {
                let i = s - E * 0.045;
                i > 0 &&
                  (x += (a() * 2 - 1) * Math.exp(-i * 140) * (0.5 + 0.5 * Math.sin(E * 3.1)));
              }
              return x;
            },
            0.85
          )));
        let o = 0;
        ((e.sizzle = fe(
          0.8,
          (s) => (
            (o = xt(o, a() * 2 - 1, 0.8)),
            (a() * 2 - 1 - o * 0.6) * u(s, 0.01, 0.3) * (0.7 + 0.3 * Math.sin(s * 160))
          ),
          0.8
        )),
          await $t());
        let _ = 0;
        e.dough = fe(
          0.35,
          (s) => (
            (_ = xt(_, a() * 2 - 1, 0.05)),
            _ * 4 * u(s, 0.01, 0.08) + Math.sin(l * 90 * s) * u(s, 0.005, 0.1) * 0.6
          ),
          0.8
        );
        let v = 0;
        return (
          (e.whoosh = fe(
            0.6,
            (s) => (
              (v = xt(v, a() * 2 - 1, 0.09)),
              v * 3 * Math.sin(Math.min(1, s / 0.6) * Math.PI) ** 1.5
            ),
            0.8
          )),
          (e.dha = fe(
            0.5,
            (s) =>
              Math.sin(l * (150 * Math.exp(-s * 10) + 70) * s) * u(s, 0.002, 0.13) * 0.9 +
              Math.sin(l * 420 * s) * u(s, 0.001, 0.12) * 0.55 +
              Math.sin(l * 840 * s) * u(s, 0.001, 0.07) * 0.2 +
              (a() * 2 - 1) * Math.exp(-s * 90) * 0.3,
            0.8
          )),
          (e.na = fe(
            0.3,
            (s) =>
              Math.sin(l * 420 * s) * u(s, 0.001, 0.1) * 0.8 +
              Math.sin(l * 1260 * s) * u(s, 0.001, 0.04) * 0.3 +
              (a() * 2 - 1) * Math.exp(-s * 110) * 0.25,
            0.7
          )),
          e
        );
      }
      var ts = 84,
        la = 60 / ts,
        _n = 8,
        vn = _n * 4 * la,
        as = {
          D4: 293.66,
          Eb4: 311.13,
          F4: 349.23,
          G4: 392,
          A4: 440,
          Bb4: 466.16,
          C5: 523.25,
          D5: 587.33,
        },
        ns = [
          ['D4', 1.5],
          ['Eb4', 0.5],
          ['F4', 1],
          ['G4', 1],
          ['A4', 2],
          ['G4', 1],
          ['F4', 1],
          ['Eb4', 1],
          ['F4', 1],
          ['G4', 1.5],
          ['F4', 0.5],
          ['D4', 4],
          ['A4', 1.5],
          ['Bb4', 0.5],
          ['A4', 1],
          ['G4', 1],
          ['F4', 1],
          ['G4', 1],
          ['A4', 2],
          ['C5', 1.5],
          ['Bb4', 0.5],
          ['A4', 1],
          ['G4', 1],
          ['F4', 1],
          ['Eb4', 1],
          ['D4', 2],
        ];
      function ja() {
        return new ra(1, Math.ceil(vn * 22050), 22050);
      }
      function xn(e, a) {
        let l = e.createBuffer(1, (22050 * a) | 0, 22050),
          u = l.getChannelData(0),
          c = Nt(5);
        for (let r = 0; r < u.length; r++) u[r] = c() * 2 - 1;
        return l;
      }
      async function ss() {
        let e = ja(),
          a = e.createBiquadFilter();
        ((a.type = 'lowpass'), (a.frequency.value = 700), a.connect(e.destination));
        let l = e.createGain();
        ((l.gain.value = 0.55), l.connect(a));
        let u = e.createOscillator(),
          c = e.createGain();
        ((u.frequency.value = 1 / (vn / 6)),
          (c.gain.value = 0.12),
          u.connect(c),
          c.connect(l.gain),
          u.start());
        for (let [r, w] of [
          [73.42, 0.22],
          [110, 0.16],
          [146.83, 0.1],
          [220, 0.05],
        ])
          for (let m of [-6, 6]) {
            let o = e.createOscillator(),
              _ = e.createGain();
            ((o.type = 'sawtooth'),
              (o.frequency.value = r),
              (o.detune.value = m),
              (_.gain.value = w),
              o.connect(_),
              _.connect(l),
              o.start());
          }
        return e.startRendering();
      }
      async function os() {
        let e = ja(),
          a = e.createGain();
        ((a.gain.value = 0.8), a.connect(e.destination));
        let l = xn(e, 1),
          u = (r, w) => {
            let m = e.createOscillator(),
              o = e.createGain();
            (m.frequency.setValueAtTime(160, r),
              m.frequency.exponentialRampToValueAtTime(70, r + 0.2),
              o.gain.setValueAtTime(w, r),
              o.gain.exponentialRampToValueAtTime(0.001, r + 0.28),
              m.connect(o),
              o.connect(a),
              m.start(r),
              m.stop(r + 0.3));
          },
          c = (r, w, m = 420) => {
            let o = e.createOscillator(),
              _ = e.createOscillator(),
              v = e.createGain();
            ((o.type = 'triangle'),
              (o.frequency.value = m),
              (_.frequency.value = m * 3),
              v.gain.setValueAtTime(w, r),
              v.gain.exponentialRampToValueAtTime(0.001, r + 0.18),
              o.connect(v),
              _.connect(v),
              v.connect(a),
              o.start(r),
              _.start(r),
              o.stop(r + 0.2),
              _.stop(r + 0.2));
            let s = e.createBufferSource(),
              M = e.createGain(),
              x = e.createBiquadFilter();
            ((x.type = 'highpass'),
              (x.frequency.value = 3e3),
              (s.buffer = l),
              M.gain.setValueAtTime(w * 0.4, r),
              M.gain.exponentialRampToValueAtTime(0.001, r + 0.03),
              s.connect(x),
              x.connect(M),
              M.connect(a),
              s.start(r, 0.1),
              s.stop(r + 0.04));
          };
        for (let r = 0; r < _n; r++) {
          let w = r * 4 * la,
            m = la / 2,
            o = r % 4 === 3,
            _ = [['dha'], ['ge'], ['na'], ['ti'], ['na'], ['ka'], ['dhi'], ['na']];
          for (let v = 0; v < 8; v++) {
            let s = w + v * m,
              M = _[v][0];
            if (o && v >= 4) {
              (c(s, 0.5 + 0.08 * (v - 4), 420 + (v - 4) * 40), v % 2 === 0 && u(s, 0.5));
              continue;
            }
            M === 'dha' || M === 'dhi'
              ? (u(s, 0.75), c(s, 0.6))
              : M === 'ge'
                ? u(s, 0.35)
                : M === 'ka'
                  ? u(s, 0.18)
                  : c(s, M === 'ti' ? 0.28 : 0.4, M === 'ti' ? 520 : 420);
          }
        }
        return e.startRendering();
      }
      async function is() {
        let e = ja(),
          a = e.createGain();
        ((a.gain.value = 0.9), a.connect(e.destination));
        let l = xn(e, 2),
          u = 0;
        for (let [c, r] of ns) {
          let w = r * la,
            m = as[c],
            o = e.createOscillator(),
            _ = e.createOscillator(),
            v = e.createGain(),
            s = e.createOscillator(),
            M = e.createGain();
          ((o.type = 'sine'),
            (_.type = 'triangle'),
            (o.frequency.value = m),
            (_.frequency.value = m * 2),
            (s.frequency.value = 5.2),
            (M.gain.value = 7),
            s.connect(M),
            M.connect(o.detune),
            M.connect(_.detune),
            s.start(u),
            s.stop(u + w + 0.3));
          let x = e.createGain();
          ((x.gain.value = 0.18),
            _.connect(x),
            x.connect(v),
            o.connect(v),
            v.gain.setValueAtTime(0, u),
            v.gain.linearRampToValueAtTime(0.2, u + 0.07),
            v.gain.setValueAtTime(0.2, u + Math.max(0.08, w - 0.22)),
            v.gain.linearRampToValueAtTime(0, u + w + 0.12),
            v.connect(a),
            o.start(u),
            _.start(u),
            o.stop(u + w + 0.2),
            _.stop(u + w + 0.2));
          let E = e.createBufferSource(),
            i = e.createBiquadFilter(),
            S = e.createGain();
          ((E.buffer = l),
            (i.type = 'bandpass'),
            (i.frequency.value = 2400),
            (i.Q.value = 1.2),
            S.gain.setValueAtTime(0, u),
            S.gain.linearRampToValueAtTime(0.03, u + 0.05),
            S.gain.linearRampToValueAtTime(0, u + w),
            E.connect(i),
            i.connect(S),
            S.connect(a),
            E.start(u, 0.2),
            E.stop(u + w + 0.05),
            (u += w));
        }
        return e.startRendering();
      }
      var Na = 0,
        bn = null,
        Lt = (e, a, l = 0.08) => {
          let u = bn[e];
          u && (u.g.gain.cancelScheduledValues(Na), u.g.gain.setTargetAtTime(a, Na, l));
        };
      function Mn() {
        let e = null,
          a,
          l,
          u,
          c,
          r,
          w = null,
          m = null,
          o = null,
          _ = null,
          v = null,
          s = {
            ready: !1,
            musicReady: !1,
            musicOn: !0,
            sfxOn: !0,
            muted: !1,
            stemsBuf: null,
            voices: 0,
            lastBed: 0,
            stemGain: {},
            layers: {},
            started: !1,
          },
          M = { music: 0.6, sfx: 0.9 };
        ((s.prepare = async function () {
          ((w = Qn(2, 1)),
            (_ = Zn(3.7, 14, 2)),
            await $t(),
            (v = Jn(4.1, 6, 3)),
            await $t(),
            (m = await es()),
            (s.ready = !0),
            e && s.pending && ((s.pending = !1), E(), s.stemsBuf && i()));
        }),
          (s.renderMusic = async function () {
            if (!(!ra || s.stemsBuf))
              try {
                let S = await ss(),
                  f = await os(),
                  t = await is();
                ((s.stemsBuf = { drone: S, tabla: f, melody: t }), (s.musicReady = !0), e && i());
              } catch {}
          }));
        function x(S, f, t, T = 1) {
          let G = e.createBufferSource();
          return ((G.buffer = S), (G.loop = f), (G.playbackRate.value = T), G.connect(t), G);
        }
        function E() {
          let S = (f, t, T, G, O) => {
            let j = e.createBiquadFilter();
            ((j.type = t), (j.frequency.value = T), (j.Q.value = G));
            let ee = e.createGain();
            ee.gain.value = 0;
            let F = x(f, !0, j);
            (j.connect(ee), ee.connect(u), F.start(), (s.layers[O] = { s: F, f: j, g: ee }));
          };
          (S(w, 'bandpass', 6500, 0.6, 'hiss'),
            S(_, 'highpass', 1800, 0.7, 'crackle'),
            S(v, 'lowpass', 1400, 0.7, 'bubble'),
            S(w, 'lowpass', 280, 0.7, 'body'),
            S(w, 'highpass', 5200, 0.5, 'steam'),
            S(w, 'lowpass', 520, 0.8, 'flame'));
        }
        function i() {
          if (s.started || !s.stemsBuf || !e) return;
          s.started = !0;
          let S = e.currentTime + 0.1;
          for (let f of ['drone', 'tabla', 'melody']) {
            let t = e.createGain();
            t.gain.value = 0;
            let T = x(s.stemsBuf[f], !0, t);
            (t.connect(r), T.start(S), (s.stemGain[f] = t));
          }
          s.applyStems();
        }
        return (
          (s.unlock = function () {
            if (!yn) return !1;
            if (!e) {
              try {
                e = new yn({ latencyHint: 'interactive' });
              } catch {
                return !1;
              }
              ((a = e.createGain()),
                (a.gain.value = 0.9),
                (l = e.createDynamicsCompressor()),
                (l.threshold.value = -16),
                (l.ratio.value = 3.5),
                (l.attack.value = 0.004),
                (l.release.value = 0.2),
                a.connect(l),
                l.connect(e.destination),
                (u = e.createGain()),
                (c = e.createGain()),
                (r = e.createGain()),
                u.connect(a),
                c.connect(a),
                r.connect(a),
                s.applyVol(),
                s.ready ? (E(), s.stemsBuf && i()) : (s.pending = !0));
            }
            return (e.state !== 'running' && e.resume().catch(() => {}), !0);
          }),
          (s.applyVol = function () {
            if (!e) return;
            let S = e.currentTime,
              f = s.muted ? 0 : 1;
            (c.gain.setTargetAtTime(s.sfxOn ? M.sfx * f : 0, S, 0.05),
              u.gain.setTargetAtTime(s.sfxOn ? 0.85 * f : 0, S, 0.05),
              r.gain.setTargetAtTime(s.musicOn ? M.music * f : 0, S, 0.1));
          }),
          (s.setMusic = (S) => {
            ((s.musicOn = S), s.applyVol());
          }),
          (s.setSfx = (S) => {
            ((s.sfxOn = S), s.applyVol());
          }),
          (s.mute = (S) => {
            ((s.muted = S), s.applyVol());
          }),
          (s.suspend = () => {
            e && e.state === 'running' && e.suspend().catch(() => {});
          }),
          (s.resume = () => {
            e && e.state === 'suspended' && !s.muted && e.resume().catch(() => {});
          }),
          (s.sfx = function (S, f = {}) {
            if (!e || !s.sfxOn || !m || !m[S] || s.voices > 20) return;
            let t = e.createBufferSource(),
              T = e.createGain();
            ((t.buffer = m[S]),
              (t.playbackRate.value =
                (f.rate || 1) * (1 + (f.jit == null ? 0.05 : f.jit) * (Math.random() * 2 - 1))),
              (T.gain.value = f.vol == null ? 1 : f.vol),
              t.connect(T));
            let G = T;
            if (f.pan && e.createStereoPanner) {
              let O = e.createStereoPanner();
              ((O.pan.value = f.pan), T.connect(O), (G = O));
            }
            (G.connect(f.bed ? u : c),
              s.voices++,
              (t.onended = () => {
                s.voices--;
                try {
                  (t.disconnect(), T.disconnect());
                } catch {}
              }),
              t.start(e.currentTime + (f.delay || 0)),
              f.duck && s.duck(f.duck));
          }),
          (s.duck = function (S = 0.4) {
            if (!e) return;
            let f = e.currentTime,
              t = s.musicOn && !s.muted ? M.music : 0;
            (r.gain.cancelScheduledValues(f),
              r.gain.setTargetAtTime(t * 0.5, f, 0.04),
              r.gain.setTargetAtTime(t, f + S, 0.25));
          }),
          (s.bed = function (S, f, t, T, G, O) {
            if (!e || !s.layers || !s.layers.hiss) return;
            let j = e.currentTime;
            if (j - s.lastBed < 0.1) return;
            s.lastBed = j;
            let ee = Math.max(0, Math.min(1.2, S)),
              F = s.layers;
            ((Na = j),
              (bn = F),
              Lt('hiss', 0.22 * Math.pow(ee, 1.4) * (0.35 + 0.65 * f)),
              F.hiss.f.frequency.setTargetAtTime(3500 + 5500 * Math.min(1, ee), j, 0.1),
              Lt('crackle', 0.4 * Math.pow(f, 0.8) * Math.pow(ee, 1.2)),
              F.crackle.s.playbackRate.setTargetAtTime(0.85 + 0.5 * ee, j, 0.1),
              Lt('bubble', 0.34 * t * (0.4 + 0.6 * f) * ee),
              F.bubble.s.playbackRate.setTargetAtTime(0.9 + 0.3 * T, j, 0.1),
              Lt('body', 0.3 * Math.pow(ee, 1.2) * t),
              F.body.f.frequency.setTargetAtTime(220 + 260 * Math.min(1, ee), j, 0.1),
              Lt('steam', 0.3 * G, 0.15),
              Lt('flame', 0.2 * O, 0.15));
          }),
          (s.bedOff = () => {
            if (e)
              for (let S in s.layers) s.layers[S].g.gain.setTargetAtTime(0, e.currentTime, 0.1);
          }),
          (s.stems = function (S, f, t) {
            ((s.want = { drone: S, tabla: f, melody: t }), s.applyStems());
          }),
          (s.applyStems = function () {
            if (!e || !s.started || !s.want) return;
            let S = e.currentTime;
            for (let f in s.want) s.stemGain[f].gain.setTargetAtTime(s.want[f], S, 0.6);
          }),
          (s.time = () => (e ? e.currentTime : 0)),
          s
        );
      }
      var Y = '#3a2410',
        kn = {
          coin: '<circle cx="12" cy="12" r="9.6" fill="#ffcf4a" stroke="#a8690f" stroke-width="1.6"/><circle cx="12" cy="12" r="6.6" fill="#f3b02a" stroke="#d9901a" stroke-width="1.2"/><path d="M8.6 9.2c1.2-1.8 3.6-2.5 5.6-1.6" fill="none" stroke="#fff3b8" stroke-width="1.5" stroke-linecap="round"/><path d="M10.2 14.6c1.2.9 3.2.7 4-.6" fill="none" stroke="#c97c12" stroke-width="1.3" stroke-linecap="round"/>',
          star: '<path d="M12 2.6l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17l-5.6 3 1.1-6.3L2.9 9.3l6.3-.9z" fill="#ffcf4a" stroke="#a8690f" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 8.6l3-4" stroke="#fff3b8" stroke-width="1.4" stroke-linecap="round" fill="none"/>',
          starOff:
            '<path d="M12 2.6l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17l-5.6 3 1.1-6.3L2.9 9.3l6.3-.9z" fill="#d9ccae" stroke="#9c8a62" stroke-width="1.4" stroke-linejoin="round"/>',
          flame:
            '<path d="M12 2c.9 3.3 5.4 5.4 5.4 10.2A5.4 5.4 0 0 1 12 17.6a5.4 5.4 0 0 1-5.4-5.4c0-2.1.9-3.7 2.1-4.8.2 1.4.9 2.3 1.8 2.7C10.2 7.2 10.6 4.2 12 2z" fill="#ff8a2c" stroke="#b4400f" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 10.2c.5 1.7 2.4 2.5 2.4 4.5a2.4 2.4 0 0 1-4.8 0c0-1 .5-1.8 1.1-2.4.2.7.6 1 .9 1.2-.1-1 .2-2.4.4-3.3z" fill="#ffe27a"/>',
          spoon:
            '<path d="M5 19.5L15.4 9" stroke="#6b4220" stroke-width="3" stroke-linecap="round"/><path d="M5 19.5L15.4 9" stroke="#c98d4b" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="17.6" cy="6.6" rx="4.1" ry="2.8" transform="rotate(-45 17.6 6.6)" fill="#c98d4b" stroke="#6b4220" stroke-width="1.4"/>',
          lift: `<circle cx="12" cy="12" r="9.5" fill="#fff3d6" stroke="${Y}" stroke-width="1.5"/><path d="M12 5.8l4.6 5.2h-3v5.4h-3.2V11H7.4z" fill="#e8892a" stroke="${Y}" stroke-width="1.3" stroke-linejoin="round"/>`,
          add: `<path d="M4 9h16c0 4.6-3.2 8-8 8s-8-3.4-8-8z" fill="#d8dbe2" stroke="${Y}" stroke-width="1.4" stroke-linejoin="round"/><path d="M6 9.6h12" stroke="#fff" stroke-width="1.2" opacity=".7"/><circle cx="10" cy="5.2" r="1.3" fill="#d63a22"/><circle cx="13.6" cy="3.6" r="1.3" fill="#e8892a"/><circle cx="14.4" cy="6.6" r="1.2" fill="#d63a22"/>`,
          seal: `<circle cx="12" cy="12" r="8" fill="none" stroke="#c9a16a" stroke-width="3.6" stroke-dasharray="4.2 2.2" stroke-linecap="round"/><circle cx="12" cy="12" r="3" fill="#e8892a" stroke="${Y}" stroke-width="1.3"/>`,
          open: `<path d="M3.5 17c0-4.6 3.8-8.2 8.5-8.2s8.5 3.6 8.5 8.2z" fill="#d6a43a" stroke="${Y}" stroke-width="1.4" stroke-linejoin="round"/><circle cx="12" cy="7.6" r="1.7" fill="#a8741b" stroke="${Y}" stroke-width="1.1"/><path d="M12 4.6V1.2M9.8 3.2L12 1l2.2 2.2" stroke="${Y}" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 20h16" stroke="${Y}" stroke-width="1.6" stroke-linecap="round"/>`,
          taste:
            '<path d="M4.4 19.6L13 11" stroke="#6b4220" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="15.4" cy="8.6" rx="3.8" ry="2.6" transform="rotate(-45 15.4 8.6)" fill="#f1e2b6" stroke="#6b4220" stroke-width="1.3"/><path d="M19.4 3.2v3M17.9 4.7h3M7 4.8v2.6M5.7 6.1h2.6" stroke="#ffc83d" stroke-width="1.6" stroke-linecap="round"/>',
          swipe: `<path d="M9 21c-2-1.6-3.4-4-3.4-6.6V9.5a1.5 1.5 0 0 1 3 0V13V6.6a1.5 1.5 0 0 1 3 0V12V7.8a1.5 1.5 0 0 1 3 0V12v-2.2a1.5 1.5 0 0 1 3 0v5c0 3-1.6 5.2-3.6 6.4z" fill="#f2c9a0" stroke="${Y}" stroke-width="1.3" stroke-linejoin="round"/><path d="M2.6 6h5M4.4 4.2L2.4 6l2 1.8M21.4 6h-5M19.6 4.2l2 1.8-2 1.8" stroke="#e8892a" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
          hold: `<circle cx="12" cy="12" r="9.2" fill="none" stroke="#e8892a" stroke-width="2" stroke-dasharray="3 2.6"/><path d="M9.6 19.6c-1.6-1.2-2.6-3-2.6-5v-3.6a1.4 1.4 0 0 1 2.8 0V12V6.8a1.4 1.4 0 0 1 2.8 0V12v-1.4a1.4 1.4 0 0 1 2.8 0V12v-.6a1.4 1.4 0 0 1 2.8 0v3.4c0 2.1-1.2 3.7-2.8 4.8z" fill="#f2c9a0" stroke="${Y}" stroke-width="1.2" stroke-linejoin="round"/>`,
          tap: `<path d="M9.6 21c-1.8-1.4-3-3.4-3-5.8V10.6a1.5 1.5 0 0 1 3 0v3V4.4a1.5 1.5 0 0 1 3 0v7.4-1.4a1.5 1.5 0 0 1 3 0v1.2-.4a1.5 1.5 0 0 1 3 0V15c0 2.4-1.4 4.4-3.4 6z" fill="#f2c9a0" stroke="${Y}" stroke-width="1.3" stroke-linejoin="round"/><path d="M5.6 3.8a7 7 0 0 1 0 6M3.6 5.6a4 4 0 0 1 0 2.6" stroke="#e8892a" stroke-width="1.6" fill="none" stroke-linecap="round" transform="translate(1 -1)"/>`,
          info: '<circle cx="12" cy="12" r="9" fill="#ffe9a8" stroke="#a8690f" stroke-width="1.6"/><circle cx="12" cy="7.7" r="1.3" fill="#7a4a0c"/><path d="M12 11v6" stroke="#7a4a0c" stroke-width="2.2" stroke-linecap="round"/>',
          trophy:
            '<path d="M7 3.5h10v6.2a5 5 0 0 1-10 0z" fill="#ffcf4a" stroke="#a8690f" stroke-width="1.5" stroke-linejoin="round"/><path d="M7 5.6H4v1.6a3.3 3.3 0 0 0 3.2 3.2M17 5.6h3v1.6a3.3 3.3 0 0 1-3.2 3.2" fill="none" stroke="#a8690f" stroke-width="1.5"/><path d="M12 14.7V18M8.4 20.6h7.2" stroke="#a8690f" stroke-width="2.2" stroke-linecap="round"/><path d="M9.2 5.4v3.4" stroke="#fff3b8" stroke-width="1.6" stroke-linecap="round"/>',
          gear: `<path d="M10.4 2.6h3.2l.5 2.4 1.7.7 2.1-1.4 2.3 2.3-1.4 2.1.7 1.7 2.4.5v3.2l-2.4.5-.7 1.7 1.4 2.1-2.3 2.3-2.1-1.4-1.7.7-.5 2.4h-3.2L9.9 19l-1.7-.7-2.1 1.4-2.3-2.3 1.4-2.1-.7-1.7-2.4-.5v-3.2l2.4-.5.7-1.7-1.4-2.1 2.3-2.3 2.1 1.4 1.7-.7z" fill="#cfd3da" stroke="${Y}" stroke-width="1.4" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.4" fill="#fff3d6" stroke="${Y}" stroke-width="1.3"/>`,
          shop: `<path d="M5 9.4c0-1.2 3-2 7-2s7 .8 7 2c0 5.4-2.6 9.6-7 9.6S5 14.8 5 9.4z" fill="#d6a43a" stroke="${Y}" stroke-width="1.4"/><ellipse cx="12" cy="9.4" rx="7" ry="2" fill="#7a4a12" stroke="${Y}" stroke-width="1.2"/><path d="M8 11.6v3.4" stroke="#fff3b8" stroke-width="1.6" stroke-linecap="round"/><circle cx="19" cy="5" r="3.4" fill="#43c15b" stroke="${Y}" stroke-width="1.2"/><path d="M19 3.4v3.2M17.4 5h3.2" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>`,
          play: `<path d="M7.6 4.6v14.8L19.6 12z" fill="#ffc83d" stroke="${Y}" stroke-width="1.6" stroke-linejoin="round"/>`,
          close: `<path d="M6 6l12 12M18 6L6 18" stroke="${Y}" stroke-width="2.6" stroke-linecap="round"/>`,
          check:
            '<path d="M5 12.6l4.4 4.4L19 7.4" fill="none" stroke="#43c15b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
          lock: `<rect x="5.4" y="10.4" width="13.2" height="10" rx="2.4" fill="#cfd3da" stroke="${Y}" stroke-width="1.5"/><path d="M8.2 10.4V8a3.8 3.8 0 0 1 7.6 0v2.4" fill="none" stroke="${Y}" stroke-width="1.8"/><circle cx="12" cy="15.4" r="1.5" fill="${Y}"/>`,
          share: `<circle cx="18" cy="5" r="3" fill="#ffcf4a" stroke="${Y}" stroke-width="1.4"/><circle cx="6" cy="12" r="3" fill="#e8892a" stroke="${Y}" stroke-width="1.4"/><circle cx="18" cy="19" r="3" fill="#43c15b" stroke="${Y}" stroke-width="1.4"/><path d="M8.7 10.7l6.6-4.1M8.7 13.3l6.6 4.1" stroke="${Y}" stroke-width="2" fill="none"/>`,
          vibrate: `<rect x="8" y="4" width="8" height="16" rx="2" fill="#ffe9a8" stroke="${Y}" stroke-width="1.6"/><path d="M5.6 8a6 6 0 0 0 0 8M3.3 6a9 9 0 0 0 0 12M18.4 8a6 6 0 0 1 0 8M20.7 6a9 9 0 0 1 0 12" fill="none" stroke="#e8892a" stroke-width="1.5" stroke-linecap="round"/><circle cx="12" cy="17" r=".8" fill="${Y}"/>`,
          soundOn: `<path d="M3.6 9.4h3.4l4.6-3.6v12.4L7 14.6H3.6z" fill="#cfd3da" stroke="${Y}" stroke-width="1.4" stroke-linejoin="round"/><path d="M15 9a4.2 4.2 0 0 1 0 6M17.6 6.4a8 8 0 0 1 0 11.2" fill="none" stroke="#e8892a" stroke-width="1.8" stroke-linecap="round"/>`,
          soundOff: `<path d="M3.6 9.4h3.4l4.6-3.6v12.4L7 14.6H3.6z" fill="#cfd3da" stroke="${Y}" stroke-width="1.4" stroke-linejoin="round"/><path d="M15.4 9.6l5 5M20.4 9.6l-5 5" stroke="#d63a22" stroke-width="2" stroke-linecap="round"/>`,
          music: `<path d="M9 17.2V5.6l9-1.8v11.6" fill="none" stroke="${Y}" stroke-width="1.6" stroke-linejoin="round"/><ellipse cx="6.8" cy="17.4" rx="2.8" ry="2.2" fill="#e8892a" stroke="${Y}" stroke-width="1.3"/><ellipse cx="15.8" cy="15.6" rx="2.8" ry="2.2" fill="#e8892a" stroke="${Y}" stroke-width="1.3"/>`,
          globe: `<circle cx="12" cy="12" r="9" fill="#9bd0ff" stroke="${Y}" stroke-width="1.5"/><path d="M12 3c-3 2.6-3 15.4 0 18M12 3c3 2.6 3 15.4 0 18M3.4 9h17.2M3.4 15h17.2" fill="none" stroke="${Y}" stroke-width="1.2"/>`,
          onion:
            '<path d="M12 3.4c.6 1.6.6 2.6 0 3.6 4 .5 6.6 3.6 6.6 7.2 0 3.6-3 6.4-6.6 6.4s-6.6-2.8-6.6-6.4c0-3.6 2.6-6.7 6.6-7.2-.6-1-.6-2 0-3.6z" fill="#e6c27a" stroke="#8a5a2b" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 7.2c-2.2 2.4-2.6 7.4 0 10.6M12 7.2c2.2 2.4 2.6 7.4 0 10.6" fill="none" stroke="#b5833a" stroke-width="1.2"/>',
          meat: '<path d="M5.4 11.4c-.6-3.4 2-6.6 5.8-6.8 3.2-.2 7.2 1.6 8 5 .8 3.4-1.6 7-5.4 8-3.8 1-7.6-.4-8.4-6.2z" fill="#c24a24" stroke="#6b2310" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 8.4c1.4-1 3.2-1 4.4.2M8.4 12.6c1.6 1 3.4 1 4.8-.2" fill="none" stroke="#f0b894" stroke-width="1.4" stroke-linecap="round"/>',
          rice: `<path d="M3.6 12.6h16.8c0 4.4-3.6 7.4-8.4 7.4s-8.4-3-8.4-7.4z" fill="#d8dbe2" stroke="${Y}" stroke-width="1.4" stroke-linejoin="round"/><path d="M5 12.6c.6-4.2 3.4-6.8 7-6.8s6.4 2.6 7 6.8z" fill="#fff6dd" stroke="#a89368" stroke-width="1.3"/><path d="M8.4 10.4l1.6-.8M11 9l1.8.2M14 10l1.8-.6M10.6 11.4l1.8.2" stroke="#cdbb8e" stroke-width="1.2" stroke-linecap="round"/>`,
          saffron:
            '<path d="M5 20c2-7 4-11 5.4-14M9 20.4c1-6 2.6-10 5-13.4M13.4 20c.4-5 1.8-8.6 4.6-11.6" stroke="#d63a22" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M10.4 6c.4-1.2 1.2-1.8 2.4-2M14 7c.6-1 1.6-1.4 2.8-1.4M18 8.4c.8-.8 1.8-1 2.8-.8" stroke="#ff8a2c" stroke-width="2" stroke-linecap="round" fill="none"/>',
          mint: '<path d="M12 21c0-6 1.4-12.4 6.6-17-1.2 6.8-3.2 11.4-6.6 17z" fill="#43c15b" stroke="#1f6b32" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 21C12 14 9.2 8.6 4.6 6.4 4.6 12 7.6 17 12 21z" fill="#5fd273" stroke="#1f6b32" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 21V9" stroke="#1f6b32" stroke-width="1.2" fill="none"/>',
          chili:
            '<path d="M16.4 4.4c3 0 4.6 2 4.4 4.6-.6 6-6 11-14.6 11.4-1.4 0-2-1-1.2-2C10.4 16.8 12 12.6 12.4 8c.2-2.4 1.6-3.6 4-3.6z" fill="#d63a22" stroke="#7a1a0c" stroke-width="1.4" stroke-linejoin="round"/><path d="M16 4.6c-.4-1.2-.2-2 .8-2.8" stroke="#2f8a3e" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M14 8.6c-.6 3-1.8 5.4-3.6 7.6" stroke="#f08a74" stroke-width="1.4" stroke-linecap="round" fill="none"/>',
          curd: `<path d="M4 10h16c0 4.8-3.2 8.4-8 8.4S4 14.8 4 10z" fill="#d8dbe2" stroke="${Y}" stroke-width="1.4" stroke-linejoin="round"/><path d="M5.4 10c.6-2.6 3.2-4.2 6.6-4.2s6 1.6 6.6 4.2z" fill="#fffdf6" stroke="#b9b29a" stroke-width="1.3"/><path d="M9.4 8.2c1-.8 2.4-1 3.6-.4" stroke="#e6dfc8" stroke-width="1.3" fill="none" stroke-linecap="round"/>`,
          handi: `<path d="M6.4 8c0-1.2 2.6-2 5.6-2s5.6.8 5.6 2c2.4.6 3.4 3 3 5.4-.6 3.6-3.6 6.6-8.6 6.6S4 17 3.4 13.4c-.4-2.4.6-4.8 3-5.4z" fill="#d6a43a" stroke="${Y}" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="12" cy="8" rx="5.6" ry="1.6" fill="#6b3d10" stroke="${Y}" stroke-width="1.2"/><path d="M6.4 12.2c.4 2.4 1.8 4 3.8 4.8" stroke="#fff3b8" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
          lid: `<path d="M3.5 16c0-4.6 3.8-8.2 8.5-8.2s8.5 3.6 8.5 8.2z" fill="#d6a43a" stroke="${Y}" stroke-width="1.4" stroke-linejoin="round"/><circle cx="12" cy="6.6" r="1.7" fill="#a8741b" stroke="${Y}" stroke-width="1.1"/><path d="M5.6 13.6c1-2 2.4-3.2 4-3.8" stroke="#fff3b8" stroke-width="1.5" fill="none" stroke-linecap="round"/>`,
          steam:
            '<path d="M7.4 20c-2-2-2-3.8 0-5.6s2-3.6 0-5.6M12.4 20c-2-2-2-3.8 0-5.6s2-3.6 0-5.6M17.4 20c-2-2-2-3.8 0-5.6s2-3.6 0-5.6" fill="none" stroke="#b9a98a" stroke-width="2" stroke-linecap="round"/>',
          hand: `<path d="M9.2 22c-2.2-1.6-3.6-3.8-3.6-6.4v-4a1.6 1.6 0 0 1 3.2 0v1.8V4.4a1.6 1.6 0 0 1 3.2 0V11l.1-1.2a1.6 1.6 0 0 1 3.2 0V11l.1-.4a1.6 1.6 0 0 1 3.2 0V16c0 2.4-1.4 4.6-3.8 6z" fill="#fff3d6" stroke="${Y}" stroke-width="1.5" stroke-linejoin="round"/>`,
          refresh: `<path d="M19.2 12a7.2 7.2 0 1 1-2.4-5.4" fill="none" stroke="${Y}" stroke-width="2.4" stroke-linecap="round"/><path d="M19.4 3.6v4.8h-4.8" fill="none" stroke="${Y}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
          next: `<path d="M5 12h13M12.6 6l6 6-6 6" fill="none" stroke="${Y}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`,
          fire: '<path d="M12 2.4c.8 2.8 4.6 4.6 4.6 8.6a4.6 4.6 0 0 1-9.2 0c0-1.8.8-3.2 1.8-4.1.2 1.2.7 1.9 1.5 2.2C10.4 7.4 10.8 4.6 12 2.4z" fill="#ff8a2c" stroke="#b4400f" stroke-width="1.2" stroke-linejoin="round"/><path d="M5 20.6h14" stroke="#6b4220" stroke-width="2.4" stroke-linecap="round"/><path d="M7 20.6l1.4-3.4M12 20.6V17M17 20.6l-1.4-3.4" stroke="#6b4220" stroke-width="1.6" stroke-linecap="round"/>',
          birista: `<path d="M4 14.6c3.2 1.6 12.8 1.6 16 0-.2 3.2-3.8 5.2-8 5.2s-7.8-2-8-5.2z" fill="#d8dbe2" stroke="${Y}" stroke-width="1.3"/><path d="M6.4 14c.4-3 1.6-5 3-5.8M10 13.6c0-3.4 1-5.6 2.4-7M13.6 13.8c.6-3 2-5 3.8-5.6" fill="none" stroke="#a8601a" stroke-width="2.4" stroke-linecap="round"/>`,
          crown:
            '<path d="M3.6 8.6l4.4 4 4-7 4 7 4.4-4-1.6 10.4H5.2z" fill="#ffcf4a" stroke="#a8690f" stroke-width="1.5" stroke-linejoin="round"/><circle cx="3.6" cy="8" r="1.4" fill="#ffcf4a" stroke="#a8690f" stroke-width="1"/><circle cx="20.4" cy="8" r="1.4" fill="#ffcf4a" stroke="#a8690f" stroke-width="1"/><circle cx="12" cy="4.6" r="1.4" fill="#ffcf4a" stroke="#a8690f" stroke-width="1"/>',
          calendar: `<rect x="3.6" y="5" width="16.8" height="15.4" rx="2.6" fill="#fff3d6" stroke="${Y}" stroke-width="1.5"/><path d="M3.6 10h16.8" stroke="${Y}" stroke-width="1.5"/><path d="M8 3v4M16 3v4" stroke="${Y}" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="15" r="2.6" fill="#ff8a2c" stroke="${Y}" stroke-width="1.2"/>`,
        },
        Rs = Object.keys(kn);
      function te(e, a = 'ico') {
        let l = kn[e];
        return l ? `<svg class="${a}" viewBox="0 0 24 24" aria-hidden="true">${l}</svg>` : '';
      }
      var P = (e) => document.getElementById(e),
        ie = (e) =>
          String(e).replace(
            /[&<>"']/g,
            (a) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[a]
          ),
        bt = (e) => (
          (e = Math.floor(e)),
          e >= 1e6 ? (e / 1e6).toFixed(1) + 'M' : e >= 1e4 ? (e / 1e3).toFixed(1) + 'K' : String(e)
        ),
        rs = ['', 'onion', 'chili', 'rice', 'lid', 'taste'],
        En = ['#c0392b', '#2e86c1', '#27ae60', '#8e44ad', '#d35400', '#16a085', '#b7950b'],
        ls = (e) => {
          let a = 0;
          for (let l = 0; l < e.length; l++) a = (a * 31 + e.charCodeAt(l)) >>> 0;
          return En[a % En.length];
        };
      function Tn(e) {
        let a = {},
          l = P('stage'),
          u = document.createElement('style');
        ((u.textContent =
          '@keyframes tapb{0%,100%{transform:translate(0,0) rotate(-12deg)}50%{transform:translate(-5px,-9px) rotate(-12deg)}}#hand .ico{animation:tapb .8s ease-in-out infinite}#hand.sw .ico{animation:none}'),
          document.head.appendChild(u));
        let c = {},
          r = (d, H, k) => {
            c[d] !== k && ((c[d] = k), (H.textContent = k));
          },
          w = (d, H, k) => {
            c[d] !== k && ((c[d] = k), (H.innerHTML = k));
          },
          m = (d, H, k, C) => {
            let X = d + k;
            c[X] !== C && ((c[X] = C), H.classList.toggle(k, C));
          };
        ((P('coinI').innerHTML = te('coin')),
          (P('rankI').innerHTML = te('crown')),
          (P('bRanks').innerHTML = te('trophy')),
          (P('bSet').innerHTML = te('gear')),
          (P('tShop').innerHTML = te('shop')),
          (P('tRanks').innerHTML = te('trophy')),
          (P('tSet').innerHTML = te('gear')),
          (P('tGuide').innerHTML = te('info')),
          P('actRing'));
        let o = P('act');
        o.addEventListener('pointerdown', (d) => {
          try {
            Feel.haptic('tick');
          } catch {}
          try {
            o.setPointerCapture(d.pointerId);
          } catch {}
          e.actDown && e.actDown();
        });
        let _ = () => e.actUp && e.actUp();
        (o.addEventListener('pointerup', _),
          o.addEventListener('pointercancel', _),
          o.addEventListener('lostpointercapture', _),
          P('dial').addEventListener('pointerdown', () => e.dial && e.dial()),
          P('bRanks').addEventListener('click', () => e.panel('ranks')),
          P('tRanks').addEventListener('click', () => e.panel('ranks')),
          P('bSet').addEventListener('click', () => e.panel('settings')),
          P('tSet').addEventListener('click', () => e.panel('settings')),
          P('tGuide').addEventListener('click', () => e.panel('guide')),
          P('tShop').addEventListener('click', () => e.panel('shop')),
          P('veil').addEventListener('click', () => e.panel(null)),
          (a.refresh = function () {
            let d = Ta();
            (l.classList.toggle('ar', d === 'ar'),
              l.classList.toggle('bn', d === 'bn'),
              (l.dir = sn() ? 'rtl' : 'ltr'),
              (document.documentElement.lang = d));
            // Every round icon button carries a short word under it (and as its accessible name).
            for (let [id, ic, key] of [
              ['bRanks', 'trophy', 'r_rank'],
              ['bSet', 'gear', 'settings'],
              ['tShop', 'shop', 'shop'],
              ['tRanks', 'trophy', 'r_rank'],
              ['tGuide', 'info', 'guide'],
              ['tSet', 'gear', 'settings'],
            ]) {
              let b = P(id),
                dot = b.querySelector('.dot');
              ((b.innerHTML = te(ic) + `<b class="bl">${ie(D(key))}</b>`), b.setAttribute('aria-label', D(key)), dot && b.appendChild(dot));
            }
            let H = D('logo').split(' ');
            ((P('logoT').innerHTML = H.map((k) => `<span>${ie(k)}</span>`).join('')),
              (P('ribbon').textContent = D('sub')),
              (P('pov').textContent = D('pov')),
              (P('tapGo').textContent = D('tapStart')),
              (P('ldT').textContent = D('loading')),
              (P('dialL').textContent = D('heat')),
              (c.progT = null),
              (c.actL = null),
              a._step != null && a.setStep(a._step),
              a._act && a.setAct(a._act),
              a._title && a.setTitleInfo(a._title));
          }),
          (a.hud = (d, H) => {
            (m('hud', P('hud'), 'on', d), m('hudtm', P('hud'), 'tm', !!H));
          }));
        let v = 0,
          s = 0,
          M = 0;
        ((a.setCoins = function (d, H) {
          if (((s = d), H)) {
            ((v = d), r('coin', P('coinV'), bt(d)));
            return;
          }
          if (M) return;
          let k = performance.now(),
            C = v,
            X = (re) => {
              let J = Math.min(1, (re - k) / 500);
              ((v = C + (s - C) * (1 - Math.pow(1 - J, 3))),
                r('coin', P('coinV'), bt(Math.round(v))),
                J < 1
                  ? (M = requestAnimationFrame(X))
                  : ((M = 0), (v = s), r('coin', P('coinV'), bt(s))));
            };
          M = requestAnimationFrame(X);
        }),
          (a.setStep = function (d) {
            ((a._step = d),
              w('progI', P('progI'), d ? te(rs[d]) : ''),
              r('progT', P('progT'), d ? D('s' + d) : ''));
            let H = P('pips').children;
            for (let k = 0; k < 5; k++)
              (m('pip' + k, H[k], 'on', k < d - 1), m('pipc' + k, H[k], 'cur', k === d - 1));
          }),
          (a.setRank = function (d) {
            ((P('rank').style.display = d ? 'flex' : 'none'), d && r('rankT', P('rankT'), d));
          }),
          (a.setAct = function (d) {
            ((a._act = d),
              w('actI', o, te(d.icon)),
              r('actL', P('actL'), d.label || ''),
              m('actg', o, 'glow', !!d.glow),
              m('acto', o, 'off', !!d.off));
          }),
          (a.setRing = function (d) {
            let H = Math.round((1 - Math.max(0, Math.min(1, d))) * 314);
            c.ring !== H &&
              ((c.ring = H), (P('actRing').firstElementChild.style.strokeDashoffset = H));
          }),
          (a.setDial = function (d, H) {
            let k = P('dial').children;
            for (let C = 0; C < 3; C++) m('dl' + C, k[C], 'on', C <= d);
            m('dlg', P('dial'), 'glow', !!H);
          }),
          (a.dialShow = (d) => {
            ((P('dial').style.display = d ? 'flex' : 'none'),
              (P('dialL').style.display = d ? 'block' : 'none'));
          }),
          (a.actShow = (d) => {
            ((o.style.display = d ? 'flex' : 'none'),
              (P('actL').style.display = d ? 'block' : 'none'),
              (P('actRing').style.display = d ? 'block' : 'none'));
          }),
          (a.fps = function (d) {
            let H = P('fps');
            if (d == null) {
              H.classList.add('hide');
              return;
            }
            (H.classList.remove('hide'), r('fps', H, d));
          }),
          (a.glow = function (d) {
            let H = Math.round(d * 100);
            c.glow !== H && ((c.glow = H), (P('glow').style.opacity = H / 100));
          }),
          (a.floater = function (d, H = 250, k = '') {
            let C = document.createElement('div');
            ((C.className = 'fl ' + k), (C.style.top = H + 'px'), (C.textContent = d));
            let X = P('pop');
            for (; X.childElementCount >= 4; ) X.firstChild.remove();
            (X.appendChild(C), setTimeout(() => C.remove(), 1200));
          }),
          (a.ripple = function (d, H) {
            let k = P('pop'),
              C = document.createElement('div');
            for (
              C.className = 'rp', C.style.left = d + 'px', C.style.top = H + 'px';
              k.childElementCount >= 6;
            )
              k.firstChild.remove();
            (k.appendChild(C), setTimeout(() => C.remove(), 520));
          }),
          (a.wipe = function () {
            let d = P('wipe');
            (d.classList.remove('go'), d.offsetWidth, d.classList.add('go'));
          }));
        let x = P('tip'),
          E = P('hand'),
          i = null,
          S = 0,
          f = (d) => {
            if (!d) return null;
            if (d.x != null) return { x: d.x, y: d.y };
            let H = typeof d == 'string' ? P(d) : d,
              k = H.getBoundingClientRect(),
              C = l.getBoundingClientRect(),
              X = C.width / 405;
            return {
              x: (k.left + k.width / 2 - C.left) / X,
              y: (k.top + k.height / 2 - C.top) / X,
            };
          };
        ((a.tip = function (d, H, k, C = 5.5) {
          ((P('tipI').innerHTML = te(d)),
            (P('tipT').textContent = H),
            x.classList.add('on'),
            clearTimeout(S),
            (S = setTimeout(() => a.tipOff(), C * 1e3)),
            a.hand(k));
        }),
          (a.tipOff = function () {
            (x.classList.remove('on'), a.hand(null));
          }),
          (a.hand = function (d) {
            if (!d) {
              (E.classList.remove('on'), (i = null));
              return;
            }
            if (d.path) {
              ((i = { p: d.path, t: 0 }), E.classList.add('on', 'sw'), (E.innerHTML = te('swipe')));
              return;
            }
            i = null;
            let H = f(d);
            (E.classList.remove('sw'),
              (E.innerHTML = te('hand')),
              E.classList.add('on'),
              (E.style.transform = `translate(${(H.x - 12).toFixed(0)}px,${(H.y - 6).toFixed(0)}px)`));
          }),
          (a.update = function (d) {
            if (!i) return;
            i.t = (i.t + d * 0.9) % 1.6;
            let H = i.p,
              k = Math.min(1, i.t / 1.1),
              C = k * k * (3 - 2 * k),
              X = H[0][0] + (H[1][0] - H[0][0]) * C,
              re = H[0][1] + (H[1][1] - H[0][1]) * C;
            ((E.style.transform = `translate(${(X - 24).toFixed(0)}px,${(re - 10).toFixed(0)}px)`),
              (E.style.opacity = i.t > 1.15 ? Math.max(0, 1 - (i.t - 1.15) * 3) : 1));
          }),
          (a.title = (d) => {
            P('title').classList.toggle('on', d);
          }),
          (a.setTitleInfo = function (d) {
            ((a._title = d),
              (P('dishChip').innerHTML =
                `${d.fresh ? `<b class="newTag">${ie(D('t_new'))}</b>` : ''}${te('handi')}<span>${ie(d.dish)}</span><span id="dishStars">${[0, 1, 2].map((k) => te(k < d.stars ? 'star' : 'starOff')).join('')}</span>`));
            let bk = P('dishBook');
            bk && (bk.textContent = d.book || '');
            let H = P('daily');
            d.daily
              ? ((H.style.display = 'flex'),
                (H.innerHTML = `${te('calendar')}<span>${ie(D('dl_title'))}: ${ie(d.daily)} \xB7 ${ie(D('dl_x2'))}</span>`))
              : (H.style.display = 'none');
            for (let [k, C] of [
              ['tShop', d.dots && d.dots.shop],
              ['tRanks', !1],
            ]) {
              let X = P(k),
                re = X.querySelector('.dot');
              C && !re
                ? ((re = document.createElement('i')), (re.className = 'dot'), X.appendChild(re))
                : !C && re && re.remove();
            }
          }));
        let t = P('panel'),
          T = P('veil'),
          G = null;
        ((a.panelName = () => G),
          (a.panelOff = function () {
            ((G = null), t.classList.remove('on'), T.classList.remove('on'));
          }));
        function O(d) {
          ((t.innerHTML = d), t.classList.add('on'), T.classList.add('on'));
        }
        let j = (d) =>
          `<button class="x" id="pX" aria-label="${ie(D('close'))}">${te('close')}<span class="xl">${ie(D('close'))}</span></button><div class="sh">${ie(D(d))}</div>`;
        ((a.ranks = function (d) {
          G = 'ranks';
          let H = d.rows
            .map(
              (k) =>
                `<div class="row${k.me ? ' me' : ''}"><span class="rk num">${k.rank == null ? '-' : k.rank}</span><span class="av" style="background:${ls(k.name)}">${ie((k.name[0] || '?').toUpperCase())}</span><span class="rn">${k.me && k.name !== D('you') ? ie(D('you')) + ' \xB7 ' : ''}${ie(k.name)}</span><span class="rs num">${te('coin')}${bt(k.score)}</span></div>`
            )
            .join('');
          (O(j('ranks') + H), (P('pX').onclick = () => e.panel(null)));
        }),
          (a.shop = function (d) {
            G = 'shop';
            let H = d.items
              .map((k) => {
                let C = k.lv >= k.max,
                  X = !C && d.coins < k.cost;
                return `<div class="shr"><span class="ic">${te(k.icon)}</span><span class="tx"><div class="tn">${ie(k.name)}</div><div class="td">${ie(k.desc)}</div><div class="lv">${Array.from({ length: k.max }, (re, J) => `<i${J < k.lv ? ' class="on"' : ''}></i>`).join('')}</div></span><button class="buy ${C ? 'mx' : X ? 'no' : ''}" data-id="${k.id}">${C ? ie(D('max')) : `${te('coin')}<span class="num">${bt(k.cost)}</span>`}</button></div>`;
              })
              .join('');
            (O(
              j('shop') +
                `<div class="row me" style="justify-content:center;font-size:20px"><span class="rs num">${te('coin')}${bt(d.coins)}</span></div>` +
                H
            ),
              (P('pX').onclick = () => e.panel(null)),
              t.querySelectorAll('.buy').forEach((k) => {
                k.onclick = () => e.buy(k.dataset.id);
              }));
          }),
          (a.guide = function () {
            G = 'guide';
            let d = ['onion', 'chili', 'rice', 'lid', 'steam'];
            (O(
              j('g_title') +
                d
                  .map(
                    (H, k) =>
                      `<div class="shr"><span class="ic">${te(H)}</span><span class="tx"><div class="tn">${ie(D('g_h' + (k + 1)))}</div><div class="td">${ie(D('g_' + (k + 1)))}</div></span></div>`
                  )
                  .join('')
            ),
              (P('pX').onclick = () => e.panel(null)));
          }),
          (a.settings = function (d) {
            G = 'settings';
            let H = an
                .map(
                  (C) =>
                    `<button class="lb${C === Ta() ? ' on' : ''}" data-l="${C}">${ie(nn[C])}</button>`
                )
                .join(''),
              k = (C, X, re) =>
                `<button class="tg" data-k="${C}">${te(X)}<span class="nm">${ie(D(C === 'calm' ? 'calm' : C))}</span><span class="sw${re ? ' on' : ''}"></span></button>`;
            (O(
              j('settings') +
                `<div class="lg">${H}</div>` +
                k('music', (d.music, 'music'), d.music) +
                k('sfx', d.sfx ? 'soundOn' : 'soundOff', d.sfx) +
                k('haptics', 'vibrate', d.haptics) +
                k('fps', 'info', d.fps) +
                k('calm', 'steam', d.calm) +
                k('lite', 'flame', d.lite) +
                `<button class="pbtn sec" id="pGuide" style="width:100%;margin-top:6px">${te('info')}${ie(D('guide'))}</button><button class="pbtn" id="pRes" style="width:100%;margin-top:6px">${te('play')}${ie(D('resume'))}</button>`
            ),
              (P('pX').onclick = () => e.panel(null)),
              (P('pRes').onclick = () => e.panel(null)),
              (P('pGuide').onclick = () => e.panel('guide')),
              t.querySelectorAll('.lb').forEach((C) => {
                C.onclick = () => e.lang(C.dataset.l);
              }),
              t.querySelectorAll('.tg').forEach((C) => {
                C.onclick = () => e.toggle(C.dataset.k);
              }));
          }));
        let ee = P('resS'),
          shareBtn = P('rShare'),
          shareAt = 0,
          F = P('resV'),
          oe = !1;
        return (
          (a.resultOn = () => oe),
          (a.resultOff = function () {
            ((oe = !1),
              shareBtn.classList.remove('on'),
              ee.classList.remove('on'),
              F.classList.remove('on'),
              (P('result').style.pointerEvents = 'none'));
          }),
          (a.result = function (d) {
            ((oe = !0), (P('result').style.pointerEvents = 'auto'));
            let H = d.parts
              .map(
                (J) =>
                  `<div class="pr">${te(J.icon)}<span class="lb2">${ie(D(J.key))}</span><span class="bar"><i data-w="${Math.round((100 * J.v) / J.max)}"></i></span><span class="pv num">${J.v.toFixed(1)}</span></div>`
              )
              .join('');
            ((ee.innerHTML = `<div id="rHead"><div id="rDish">${ie(d.dish)}</div></div><div id="rStars">${[0, 1, 2].map((J) => te(J < d.stars ? 'star' : 'starOff')).join('')}</div><div id="rScore" class="num"><span id="rScoreV">0</span><small>/100</small></div><div id="rRows">${H}</div><div id="rInfo"><span>${te('coin')} <span class="num">+${bt(d.coins)}</span></span>${d.rank ? `<button id="rRank" class="rRank">${te('crown')} ${ie(d.rank)}</button>` : ''}</div><div id="rChips">${(d.chips || []).map((J) => `<b>${ie(J)}</b>`).join('')}</div><div id="rNote">${ie(d.note || '')}</div><div id="rFact">${ie(d.fact || '')}</div><div id="rBtn"><button class="pbtn sec" id="rRetry">${te('refresh')}${ie(D('r_retry'))}</button>${d.retryOnly ? '' : `<button class="pbtn" id="rNext">${ie(D('r_next'))}${te('next')}</button>`}</div>`),
              // Share pill docks into the card header (top end corner), so it reads as part of the card.
              (shareAt = performance.now()),
              P('rHead').appendChild(shareBtn),
              (shareBtn.innerHTML = `${te('share')}<span>${ie(D('share'))}</span>`),
              shareBtn.setAttribute('aria-label', D('share')),
              (shareBtn.onclick = () => performance.now() - shareAt > 450 && e.share && e.share({ dish: d.dish, stars: d.stars, score: d.score })),
              shareBtn.classList.add('on'),
              F.classList.add('on'),
              ee.classList.add('on'),
              setTimeout(() => {
                ee.querySelectorAll('.bar i').forEach((J) => {
                  J.style.width = J.dataset.w + '%';
                });
              }, 80));
            let k = performance.now(),
              C = P('rScoreV'),
              X = (J) => {
                let Ke = Math.min(1, (J - k) / 900);
                ((C.textContent = Math.round(d.score * (1 - Math.pow(1 - Ke, 3)))),
                  Ke < 1 && requestAnimationFrame(X));
              };
            // A tap that sped up the reveal can land on the card as it appears: its buttons wait 450 ms.
            let shown = performance.now(),
              live = (fn) => () => performance.now() - shown > 450 && fn();
            (requestAnimationFrame(X), (P('rRetry').onclick = live(() => e.retry())));
            // The rank pill opens the leaderboard, so it is one tap from every result.
            P('rRank') && (P('rRank').onclick = live(() => e.panel && e.panel('ranks')));
            let re = P('rNext');
            re && (re.onclick = live(() => e.next()));
          }),
          (a.loader = (d) => {
            ((P('ldF').style.width = Math.round(d * 100) + '%'),
              (P('ldT').textContent = D('loading') + ' ' + Math.round(d * 100) + '%'));
          }),
          (a.loaderOff = () => {
            (P('loader').classList.add('off'),
              setTimeout(() => {
                P('loader').style.display = 'none';
              }, 600));
          }),
          a.refresh(),
          a
        );
      }
      var { clamp: Pe, lerp: cs, tol: Sn } = za,
        Hn = Math.PI,
        Ka = Hn * 2,
        ca = (e) => e * e * (3 - 2 * e),
        da = (e) => 1 - Math.pow(1 - Pe(e), 3),
        et = [
          [720, 1280],
          [648, 1152],
          [540, 960],
          [432, 768],
        ],
        Ya = 5,
        ds = (e) => {
          let a = (e >> 16) & 255,
            l = (e >> 8) & 255,
            u = e & 255;
          return (((a + 255) >> 1) << 16) | (((l + 255) >> 1) << 8) | ((u + 255) >> 1);
        },
        Wa = {
          gold: (e) => e.birista >= 18,
          layer: (e) => e.layers >= 14,
          dum: (e) => e.dum >= 18,
          aroma: (e) => e.aroma >= 8,
          spice: (e) => e.spice >= 14,
          ace: (e, a) => a >= 90,
        },
        Rn = Object.keys(Wa),
        pa = RECIPES,
        tt = {
          handi: { icon: 'handi', key: 'up_handi', d: 'up_handi_d', base: 120, g: 1.38, max: 10 },
          stove: { icon: 'fire', key: 'up_stove', d: 'up_stove_d', base: 100, g: 1.4, max: 10 },
          spice: { icon: 'chili', key: 'up_spice', d: 'up_spice_d', base: 150, g: 1.42, max: 10 },
        },
        Xa = (e, a) => Math.round(tt[e].base * Math.pow(tt[e].g, a)),
        Vt = {
          masala: {
            col: 11545114,
            tint: [0.85, 0.22, 0.1],
            snd: 'sizzle',
            icon: 'chili',
            fx: 'powder',
          },
          curd: { col: 15854816, tint: [1, 0.97, 0.9], snd: 'glug', icon: 'curd', fx: 'stream' },
          meat: { col: 12732964, tint: [0.8, 0.3, 0.15], snd: 'glug', icon: 'meat', fx: 'meat' },
          birista: {
            col: 11826218,
            tint: [0.75, 0.45, 0.15],
            snd: 'crunch',
            icon: 'birista',
            fx: 'flakes',
            k: 0,
          },
          mint: {
            col: 4039498,
            tint: [0.3, 0.7, 0.3],
            snd: 'scrape',
            icon: 'mint',
            fx: 'flakes',
            k: 1,
          },
          saffron: {
            col: 15766058,
            tint: [1, 0.6, 0.15],
            snd: 'glug',
            icon: 'saffron',
            fx: 'stream',
            k: 2,
          },
        },
        Ut = ['masala', 'curd', 'meat'],
        An = ['birista', 'mint', 'saffron'],
        jt = () => {
          let e = new Date();
          return e.getFullYear() + '-' + (e.getMonth() + 1) + '-' + e.getDate();
        },
        ps = (e) => {
          let a = 7;
          for (let l = 0; l < e.length; l++) a = (a * 31 + e.charCodeAt(l)) >>> 0;
          return a;
        };
      async function Cn(e) {
        let l = document.getElementById('cv'),
          u = document.getElementById('stage'),
          c = typeof window < 'u' ? window.lib : void 0,
          r = Mn(),
          w = (n) => {
            try {
              e && e(n);
            } catch {}
          },
          m = () => ({
            v: 1,
            coins: 0,
            earned: 0,
            up: { handi: 0, stove: 0, spice: 0 },
            stars: {},
            unlocked: 1,
            done: 0,
            tips: {},
            lang: '',
            music: !0,
            sfx: !0,
            haptics: !0,
            fps: !1,
            calm: !1,
            lite: !1,
            streak: 0,
            lastDay: '',
            dailyDone: '',
            tier: 0,
          }),
          o = m(),
          _ = 0,
          v = (n, p) => {
            if (p && typeof p == 'object')
              for (let g in n)
                g in p &&
                  (g === 'stars' || g === 'tips'
                    ? (n[g] = Object.assign({}, p[g]))
                    : n[g] && typeof n[g] == 'object' && !Array.isArray(n[g])
                      ? v(n[g], p[g])
                      : (n[g] = p[g]));
            return n;
          },
          s = async () => {
            let n = null;
            try {
              if (c && c.getUserGameState) {
                let p = await Promise.race([
                  c.getUserGameState(),
                  new Promise((g) => setTimeout(() => g(null), 2500)),
                ]);
                n = p && p.state;
              }
            } catch {}
            if (!n)
              try {
                n = JSON.parse(localStorage.getItem('dum.save.v1') || 'null');
              } catch {
                n = null;
              }
            o = v(m(), n);
            Feel.setHapticsEnabled(o.haptics !== false);
            Feel.tuning().unlockAllDishes && (o.unlocked = Math.max(o.unlocked | 0, pa.length));
            // Dishes are appended over time: a save that already earned 2+ stars on its last open
            // dish opens the next one, so returning players meet new recipes straight away.
            o.unlocked = Math.min(pa.length, Math.max(1, o.unlocked | 0));
            for (; o.unlocked < pa.length && (o.stars[pa[o.unlocked - 1].id] | 0) >= 2; ) o.unlocked++;
          },
          M = () => {
            t.warming ||
              (clearTimeout(_),
              (_ = setTimeout(() => {
                let n = JSON.stringify(o);
                try {
                  localStorage.setItem('dum.save.v1', n);
                } catch {}
                try {
                  c && c.saveUserGameState && c.saveUserGameState(JSON.parse(n)).catch(() => {});
                } catch {}
              }, 350)));
          };
        (w(0.06),
          await new Promise((n) => {
            (requestAnimationFrame(() => n()), setTimeout(n, 120));
          }));
        let x = () => {
            let n = navigator.hardwareConcurrency || 4,
              p = navigator.deviceMemory || 4;
            return /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '')
              ? n <= 4 || p <= 3
                ? 2
                : n >= 8 && p >= 8
                  ? 1 // a phone starts at 648p at best and climbs to 720p on the title only when it holds its frame rate
                  : 1
              : n >= 6
                ? 0
                : 1;
          },
          E = x();
        try {
          let n = localStorage.getItem('dum.perf.v1');
          n != null && (E = Pe(+n | 0, 0, 3));
        } catch {}
        let i;
        try {
          i = await Fa(l, {
            w: et[E][0],
            h: et[E][1],
            shadows: E < 2,
            aniso: E >= 2 ? 2 : 4,
            preserve: !1,
          });
        } catch (n) {
          if (c && c.log)
            try {
              c.log('world-fail ' + (n && n.message));
            } catch {}
          ((E = 3),
            (i = await Fa(l, { w: et[3][0], h: et[3][1], shadows: !1, aniso: 1, preserve: !1 })));
        }
        (l.addEventListener('webglcontextlost', (n) => {
          n.preventDefault();
          try {
            if (sessionStorage.getItem('dum.reload')) return;
            sessionStorage.setItem('dum.reload', '1');
          } catch {}
          setTimeout(() => location.reload(), 300);
        }),
          w(0.5));
        try {
          await r.prepare();
        } catch {}
        (w(0.58),
          await s(),
          w(0.7),
          qt(o.lang || Jt()),
          (i.cs.breath = o.calm ? 0.3 : 1),
          o.lite &&
            ((E = 3), i.setSize(et[3][0], et[3][1]), (i.fx.quality = 0.35), i.setShadows(!1)));
        let f = Tn({
          actDown: () => t.step && De().act && De().act(!0),
          actUp: () => t.step && De().act && De().act(!1),
          dial: () => ft(),
          panel: (n) => fa(n),
          buy: (n) => le(n),
          lang: (n) => {
            ((o.lang = n), qt(n), f.refresh(), Se(), M(), Bt());
          },
          toggle: (n) => {
            ((o[n] = !o[n]),
              n === 'music' && r.setMusic(o.music),
              n === 'sfx' && r.setSfx(o.sfx),
              n === 'calm' && (i.cs.breath = o.calm ? 0.3 : 1),
              n === 'lite' && ((h.particleTier = 0), A(o.lite ? 3 : x()), (h.slow = 0), (h.fast = 0)),
              n === 'haptics' && Feel.setHapticsEnabled(o.haptics),
              M(),
              Bt());
          },
          share: (payload) => shareDish(payload),
          retry: () => ct(t.dish),
          next: () => {
            let n = Math.max(1, o.unlocked);
            ct((t.dish + 1) % n);
          },
        });
        (r.setMusic(o.music), r.setSfx(o.sfx));
        let t = {
          resultSeq: 0,
          mode: 'title',
          step: 0,
          t: 0,
          ts: 1,
          dish: 0,
          paused: !1,
          flame: 1,
          scores: {},
          ph: '',
          x: {},
          lastStir: 0,
          fpsOn: o.fps,
          timeIn: 0,
          resultAt: 0,
          kick: 0,
          daily: -1,
          session: 0,
          dishesPlayed: 0,
        };
        window.__ftState = () => t.mode;
        let T = Ca((Date.now() & 65535) | 1),
          G = Pa(),
          O = Ba(),
          j = La(),
          ee = 0,
          F = { x: 0, z: 0, vx: 0, vz: 0, on: !1, speed: 0 },
          oe = { x: 0, z: 0 },
          d = {
            down: !1,
            id: -1,
            x: 0,
            y: 0,
            sx: 0,
            sy: 0,
            t0: 0,
            tx: 0,
            tz: 0,
            len: 0,
            lx: 0,
            lz: 0,
            has: !1,
            up: 0,
            path: 0,
            ex: 0,
            ez: 0,
            eh: !1,
          },
          H = { b: 0, s: 0, d: 0, k: 0, r: 0 },
          k = new xe.Vector3(),
          C = new xe.Vector3(),
          X = new xe.Vector3(),
          re = new xe.Plane(new xe.Vector3(0, 1, 0), -(de + He)),
          J = new xe.Raycaster(),
          Ke = new xe.Vector2(),
          ge = () => pa[t.dish],
          ue = () => Pe(1 - o.done / 3),
          ye = () => (1 + 0.9 * ue()) * (1 + 0.04 * o.up.handi) * ge().win * Feel.tuning().timingForgiveness,
          V = (n, p) => (Feel.feelSound(n), r.sfx(n, p)),
          at = [];
        function Ee(n, p) {
          at.push({ t: p / 1e3, fn: n });
        }
        function nt(n) {
          for (let p = at.length - 1; p >= 0; p--) {
            let g = at[p];
            if (((g.t -= n), g.t <= 0)) {
              at.splice(p, 1);
              try {
                g.fn();
              } catch (b) {
                console.error(b);
              }
            }
          }
        }
        let ut = (n) => {
          let p = u.getBoundingClientRect(),
            g = p.width / 405;
          return [(n.clientX - p.left) / g, (n.clientY - p.top) / g];
        };
        function be(n, p, g) {
          return (
            Ke.set((n / 405) * 2 - 1, -((p / stageH()) * 2 - 1)),
            J.setFromCamera(Ke, i.cam),
            J.ray.intersectPlane(re, k) ? ((g.x = k.x), (g.z = k.z), !0) : !1
          );
        }
        let Ye = [0, 0],
          Xe = (n) => {
            let p = T() * Ka,
              g = Math.sqrt(T()) * n;
            return ((Ye[0] = Math.cos(p) * g), (Ye[1] = Math.sin(p) * g), Ye);
          };
        function Pt(n, p, g) {
          f.floater(D(n), p, g);
        }
        function Te(n, p, g, b, B) {
          return t.warming || o.tips[n] || t.mode !== 'play'
            ? !1
            : ((o.tips[n] = 1), f.tip(p, D(g), b, B), M(), !0);
        }
        let Kt = { x: 202, y: 330 };
        function Ge(n, p) {
          n !== t.flame &&
            ((t.flame = n),
            f.setDial(n, !1),
            p || (V('whoosh', { vol: 0.5, rate: 0.9 + n * 0.15 }), (i.st.firePulse = 0.5)));
        }
        function ft() {
          t.mode !== 'play' ||
            !(t.step === 1 || t.step === 2 || (t.step === 4 && t.ph === 'dum')) ||
            (Ge((t.flame + 1) % 3),
            (t.x.flameTouched = (t.x.flameTouched || 0) + 1),
            t.step === 4 && f.tipOff());
        }
        let ne = i.H,
          $e = i.handR,
          st = i.handL,
          ve = (n) => {
            ((ne.spoon.visible = n === 'spoon'),
              (ne.ladle.visible = n === 'ladle'),
              (ne.dough.visible = n === 'dough'));
          },
          Mt = (n, p) => {
            let g =
                t.mode === 'title' || (t.step === 5 && (t.ph === 'taste' || t.ph === 'tasting')),
              b = g ? 0.34 : 0.04 + 0.4 * n.x,
              B = g ? 0.2 : 0.3,
              K = g ? 0.04 : 0.26,
              N = Math.hypot(b, B, K) / 0.404;
            return p.set(n.x + b / N, n.y + B / N, n.z + K / N);
          },
          se = null,
          Yt = new xe.Vector3(-0.34, 0.3, 0.4),
          kt = new xe.Vector3(-0.17, 0.33, 0.07);
        function ot(n, p) {
          if (se) return !1;
          let g = Vt[n];
          return (
            (se = { kind: n, t: 0, dur: 1.9, fired: !1, cb: p, c: g }),
            ne.fillMat.color.setHex(g.col),
            (ne.bowl.visible = !0),
            (ne.fillMound.visible = n !== 'masala' || !0),
            V('swoosh', { vol: 0.5 }),
            !0
          );
        }
        function Oe(n) {
          if (!se) {
            (st.position.set(-0.55, 0.3, 0.5), (ne.bowl.visible = !1));
            return;
          }
          se.t += n;
          let p = se.t,
            g = se.c,
            b = 0,
            B = 0;
          if (
            (p < 0.55 ? (b = ca(p / 0.55)) : p < 1.35 ? (b = 1) : (b = 1 - ca((p - 1.35) / 0.55)),
            p >= 0.55 && p < 1.05
              ? (B = ca((p - 0.55) / 0.5) * 1.7)
              : p >= 1.05 && p < 1.35
                ? (B = 1.7)
                : p >= 1.35 && (B = 1.7 * (1 - ca((p - 1.35) / 0.45))),
            k.lerpVectors(Yt, kt, b),
            C.set(0, k.y - 0.02, k.z),
            (C.x = kt.x + 0.2),
            i.aim(st, k, C),
            st.rotateX(B),
            st.updateMatrixWorld(!0),
            B > 0.9 && p < 1.38)
          ) {
            if (!se.snd) {
              ((se.snd = 1), V(g.snd, { vol: 0.8 }));
              if (g.fx === 'powder') {
                ne.bowl.localToWorld(X.set(0, 0.035, 0.05));
                const spiceColors = [[0.96, 0.32, 0.08], [0.78, 0.18, 0.07], [1, 0.67, 0.14], [0.48, 0.22, 0.12]];
                for (let spice = 0; spice < 12; spice++) {
                  const tint = spiceColors[spice % spiceColors.length];
                  i.fx.spawn(pe.AROMA, X.x + (T() - 0.5) * 0.07, X.y, X.z + (T() - 0.5) * 0.06,
                    (T() - 0.5) * 0.11, 0.045 + T() * 0.08, (T() - 0.5) * 0.11, 0.8 + T() * 0.3,
                    0.018, 0.1, 0.55, 0.1, 0.32, tint[0], tint[1], tint[2]);
                }
              }
            }
            ne.bowl.localToWorld(X.set(0, 0.035, 0.05));
            let N = g.fx === 'stream' ? 3 : 2;
            for (let U = 0; U < N; U++)
              g.fx === 'powder'
                ? i.fx.spawn(
                    pe.STEAM,
                    X.x + (T() - 0.5) * 0.02,
                    X.y,
                    X.z + (T() - 0.5) * 0.02,
                    0.1 + T() * 0.06,
                    -0.1,
                    (T() - 0.5) * 0.05,
                    0.7,
                    0.012,
                    0.05,
                    0.55,
                    0.5,
                    0.6,
                    g.tint[0],
                    g.tint[1],
                    g.tint[2]
                  )
                : i.fx.spawn(
                    pe.DROP,
                    X.x,
                    X.y,
                    X.z,
                    0.12 + T() * 0.05,
                    -0.02,
                    (T() - 0.5) * 0.03,
                    0.5,
                    0.012,
                    0.008,
                    1,
                    1.6,
                    0.2,
                    g.tint[0],
                    g.tint[1],
                    g.tint[2]
                  );
          }
          if (!se.fired && p >= 0.95) {
            ((se.fired = !0),
              g.fx === 'flakes' && i.dropFlakes(Math.max(0, (t.x.layer || 1) - 1), g.k, 70),
              se.cb && se.cb(),
              (i.st.firePulse = 0.6));
            for (let N = 0; N < 8; N++)
              i.fx.spawn(
                pe.DROP,
                (T() - 0.5) * 0.12,
                de + He + 0.01,
                (T() - 0.5) * 0.12,
                (T() - 0.5) * 0.3,
                0.25 + T() * 0.2,
                (T() - 0.5) * 0.3,
                0.5,
                0.009,
                0.006,
                1,
                2.2,
                0.3
              );
          }
          p >= se.dur && (se = null);
        }
        u.addEventListener('pointerdown', (n) => {
          if ((r.unlock(), n.target.closest && n.target.closest('button'))) return;
          let [p, g] = ut(n);
          if (
            (t.mode === 'play' && !t.paused && f.ripple(p, g), t.mode === 'title' && !t.panelOpen)
          ) {
            ct(
              o.unlocked > 1 && t.daily >= 0 && !o.tips.dailyUsed
                ? Math.min(t.daily, o.unlocked - 1)
                : t.dish
            );
            return;
          }
          if (t.mode !== 'play' || t.paused) return;
          if (d.down) Wt(); // a new finger replaces a stuck one (lost pointerup)
          try {
            u.setPointerCapture(n.pointerId);
          } catch {}
          ((d.down = !0),
            (d.id = n.pointerId),
            (d.x = d.sx = p),
            (d.y = d.sy = g),
            (d.t0 = performance.now()),
            (d.len = 0),
            (d.has = be(p, g, C)
              ? ((d.tx = C.x), (d.tz = C.z), (d.lx = d.tx), (d.lz = d.tz), !0)
              : !1),
            (d.ex = d.tx),
            (d.ez = d.tz),
            (d.eh = d.has));
          let b = De();
          b.pDown && b.pDown(p, g);
        });
        let Xt = (n) => {
            if (!d.down || n.pointerId !== d.id) return;
            let [p, g] = ut(n);
            if (((d.x = p), (d.y = g), be(p, g, C))) {
              if (((d.tx = C.x), (d.tz = C.z), (d.has = !0), d.eh)) {
                let b = Math.hypot(d.tx - d.ex, d.tz - d.ez);
                b < 0.35 && (d.path += b);
              }
              ((d.ex = d.tx), (d.ez = d.tz), (d.eh = !0));
            }
          },
          it = (n) => {
            if (!d.down || n.pointerId !== d.id) return;
            ((d.down = !1), (d.up = performance.now()));
            let p = De();
            p.pUp && p.pUp();
          };
        (u.addEventListener('pointermove', Xt),
          u.addEventListener('pointerup', it),
          u.addEventListener('pointercancel', it),
          u.addEventListener('lostpointercapture', it),
          window.addEventListener('pointerup', it),
          window.addEventListener('pointercancel', it));
        let Wt = () => {
          if (!d.down) return;
          ((d.down = !1), (d.up = performance.now()));
          let n = De();
          n && n.pUp && n.pUp();
        };
        (window.addEventListener('blur', Wt),
          document.addEventListener('visibilitychange', () => {
            document.hidden ? (Wt(), r.suspend()) : r.resume();
          }));
        function Bt() {
          f.settings({ music: o.music, sfx: o.sfx, haptics: o.haptics, fps: o.fps, calm: o.calm, lite: o.lite });
        }
        function Dt() {
          f.shop({
            coins: o.coins,
            items: Object.keys(tt).map((n) => ({
              id: n,
              icon: tt[n].icon,
              name: D(tt[n].key),
              desc: D(tt[n].d),
              lv: o.up[n],
              max: tt[n].max,
              cost: Xa(n, o.up[n]),
            })),
          });
        }
        async function Ne() {
          f.ranks({ rows: mt(null) });
          let n = await rt();
          f.panelName() === 'ranks' && f.ranks({ rows: n });
        }
        function fa(n) {
          if (!n) {
            (f.panelOff(), (t.panelOpen = !1), t.mode === 'play' && ((t.paused = !1), r.resume()));
            return;
          }
          ((t.panelOpen = !0),
            t.mode === 'play' && ((t.paused = !0), (d.down = !1)),
            V('tick', { vol: 0.5 }),
            n === 'ranks'
              ? Ne()
              : n === 'guide'
                ? f.guide()
                : n === 'shop'
                  ? (Dt(), Ce('shop'))
                  : Bt());
        }
        let Ce = () => {};
        function le(n) {
          let p = o.up[n],
            g = Xa(n, p);
          if (p >= tt[n].max || o.coins < g) {
            V('thump', { vol: 0.4, rate: 1.2 });
            return;
          }
          ((o.coins -= g),
            o.up[n]++,
            V('coin', { vol: 0.9 }),
            V('chime', { vol: 0.5 }),
            f.setCoins(o.coins),
            M(),
            Dt(),
            Se());
        }
        let Ie = null,
          We = null,
          ht = null,
          Gt = [
            'Raju',
            'Anika',
            'Tanvir',
            'Priya',
            'Sumon',
            'Layla',
            'Dewi',
            'Arif',
            'Mina',
            'Hasan',
            'Rina',
            'Omar',
          ];
        function mt(n, p) {
          let g;
          n && n.length
            ? (g = n.map((N, U) => ({
                rank: U + 1,
                name: String(N.username || 'Chef'),
                score: +N.score || 0,
                me: !1,
              })))
            : (g = Gt.map((N, U) => ({
                rank: U + 1,
                name: N,
                score: Math.round(
                  900 * Math.pow(0.78, U) + 60 * (11 - U) + o.earned * (0.2 + U * 0.05)
                ),
                me: !1,
              }))
                // The offline board grows with the player's coins, so keep it in score order.
                .sort((N, U) => U.score - N.score)
                .map((N, U) => ((N.rank = U + 1), N)));
          let b = o.earned,
            B = !1;
          if ((p && g[p - 1] && ((g[p - 1].me = !0), (B = !0)), !B)) {
            let N = g.findIndex((ce) => ce.score <= b),
              U = { rank: null, name: D('you'), score: b, me: !0 };
            (N < 0 ? g.push(U) : g.splice(N, 0, U),
              g.forEach((ce, Le) => {
                ce.rank = Le + 1;
              }));
          }
          g = g.slice(0, 12);
          let K = g.findIndex((N) => N.me);
          return ((We = K >= 0 ? g[K].rank : null), (ht = K > 0 ? g[K - 1] : null), g);
        }
        async function rt(n) {
          try {
            if (c && c.addPlayerScoreToLeaderboard && n) {
              let p = await c.addPlayerScoreToLeaderboard(Math.floor(o.earned), 12);
              Ie = mt(p.entries, p.userRank);
            } else if (c && c.getTopNEntriesFromLeaderboard) {
              let p = await c.getTopNEntriesFromLeaderboard(12);
              Ie = mt(p.entries, p.userRank);
            } else Ie = mt(null);
          } catch {
            Ie = mt(null);
          }
          return (lt(), Ie);
        }
        function lt() {
          if (We == null) {
            f.setRank(null);
            return;
          }
          f.setRank(
            D('rankN', { n: We }) +
              (ht ? ' \xB7 ' + ht.name + ' +' + Math.max(1, ht.score - o.earned) : '')
          );
        }
        function bookCount() {
          return pa.filter((r) => (o.stars[r.id] | 0) > 0).length;
        }
        function Ot() {
          return ps(jt()) % Math.max(1, o.unlocked);
        }
        function Se() {
          ((t.daily = o.dailyDone === jt() ? -1 : Ot()),
            f.setTitleInfo({
              dish: D(ge().key),
              stars: o.stars[ge().id] || 0,
              fresh: t.dish > 0 && !o.stars[ge().id],
              book: D('r_book', { a: bookCount(), b: pa.length }),
              daily: t.daily >= 0 ? D(pa[t.daily].key) : null,
              dots: { shop: o.coins >= Xa('handi', o.up.handi) && o.up.handi < tt.handi.max },
            }));
        }
        function Qe() {
          let n = t.pendToast;
          !n ||
            t.mode !== 'title' ||
            ((t.pendToast = null),
            f.floater(D('dl_streak', { n: n.n }), 290, 'big'),
            Ee(() => f.floater(D('dl_bonus', { n: n.b }), 330, ''), 350),
            V('coin', { vol: 0.6 }));
        }
        function gt(n) {
          (Feel.feelHold(!1), Feel.rushTick(-1));
          (n || Ee(Qe, 700),
            (t.mode = 'title'),
            t.pendShadow && R(),
            (t.step = 0),
            f.hud(!0, !0),
            f.title(!0),
            f.resultOff(),
            f.tipOff(),
            f.dialShow(!1),
            f.actShow(!1),
            ve('spoon'),
            i.camTo('title', 2.4),
            r.stems(0.5, 0, 0.3),
            r.bedOff(),
            i.setRice(0, 0),
            (i.rope.visible = !1),
            (i.lid.visible = !1),
            (i.meat.visible = !1),
            (i.spoonful.visible = !1),
            i.clearFlakes(),
            (i.sepM.opacity = 0),
            (i.onions.visible = !0),
            sa(G, T),
            i.resetOnionsVis(),
            i.updateOnions(G, 0),
            (j.Tp = 0.5),
            (t.flame = 1),
            Se(),
            f.glow(0),
            titleShowcase());
        }
        function ct(n) {
          if (Feel.isEditMode()) return;
          (t.rushT = 0, i.signature.clear());
          ((t.dish = Pe(n | 0, 0, pa.length - 1)),
            (t.mode = 'play'),
            (t.paused = !1),
            t.dishesPlayed++,
            (t.scores = { birista: 0, masala: 0, spice: 0, layers: 0, dum: 0, aroma: 0 }),
            (t.failed = null),
            (t.lastNote = ''),
            r.unlock(),
            f.title(!1),
            f.resultOff(),
            f.panelOff(),
            (t.panelOpen = !1),
            f.hud(!0),
            f.setCoins(o.coins, !0),
            f.tipOff(),
            (se = null),
            (ne.bowl.visible = !1),
            sa(G, T),
            i.resetOnionsVis(),
            ia(O, T, ge().potatoes),
            (O.potato = ge().potatoes),
            (i.meat.visible = !1),
            (i.onions.visible = !0),
            i.setRice(0, 0),
            i.clearFlakes(),
            (i.rope.visible = !1),
            i.ropeG.setDrawRange(0, 0),
            (i.lid.visible = !1),
            (i.spoonful.visible = !1),
            (i.sepM.opacity = 0));
          for (let p = 0; p < 3; p++)
            i.riceL[p].material.color.setHex(p === 1 ? ds(ge().rice) : ge().rice);
          (i.oilM.color.setHex(4071430),
            (t.oilT = 0),
            (j.Tp = 0.55),
            (t.flame = 1),
            f.setDial(1, !1),
            i.fx.clear(),
            i.camTo('play', 3),
            ve('spoon'),
            (d.down = !1),
            (t.ts = 1),
            (t.glow = 0),
            f.setRank(We != null ? '#' + We : null),
            lt(),
            rt(t.session++ === 0),
            (t.wishN = t.wishN == null ? o.done | 0 : t.wishN + 1),
            (t.wish = Rn[(t.wishN * 5) % Rn.length]),
            Ee(() => {
              t.mode === 'play' && !t.warming && f.floater(D('q_' + t.wish), 250, '');
            }, 900),
            $(1));
        }
        function $(n) {
          Feel.feelHold(!1);
          ((t.step = n), (t.t = 0), (t.x = {}), (t.ph = ''), f.setStep(n), f.tipOff());
          let p = De();
          p.enter && p.enter();
        }
        let De = () => ma[t.step] || ha,
          ha = {};
        function we(n, p, g = 250) {
          Feel.feelVerdict(n);
          Pt(n, g, p ? 'big' : '');
        }
        function Ve(n, p) {
          t.scores[n] = (t.scores[n] || 0) + p;
        }
        let Et = {
            enter() {
              (ve('spoon'),
                f.dialShow(!0),
                f.actShow(!0),
                f.setAct({ icon: 'lift', label: D('a_lift'), glow: !1 }),
                r.stems(0.55, 0, 0.2),
                i.camTo('play', 3),
                Ge(1, !0),
                (t.x.startT = 0),
                (t.x.warn = 0),
                (t.x.reachedTip = !1));
            },
            update(n) {
              t.x.startT += n;
              let p = 0.065 * ye();
              (t.x.startT > 1.6 && Te('stir', 'spoon', 't_stir', Kt, 6),
                t.x.startT > 6 && !t.x.flameTouched && Te('flame', 'flame', 't_flame', 'dial', 5));
              let g = G.mean - ge().onion,
                b = Math.abs(g) <= p * 1.1 && G.mean > 0.3;
              (f.setAct({
                icon: 'lift',
                label: D('a_lift'),
                glow: b && (ue() > 0.01 || !0),
                off: !1,
              }),
                b && !t.x.tipLift && (t.x.tipLift = Te('lift', 'lift', 't_lift', 'act', 6) || !0),
                b || (t.x.chimed = 0),
                b && !t.x.chimed && (t.x.chimed = 1),
                b && t.x.chimed === 1 && t.x.sparked !== 1 &&
                  ((t.x.sparked = 1), V('chime', { vol: 0.4 }),
                    Array.from({ length: Math.max(3, Math.round(6 * i.fx.quality)) }, () => {
                      const [sx, sz] = Xe(0.13);
                      i.fx.spawn(pe.SPARK, sx, de + Fe[2] + 0.012, sz, (T() - 0.5) * 0.18, 0.08 + T() * 0.14, (T() - 0.5) * 0.18, 0.42, 0.006, 0.002, 1, 0.5, 0.1, 1, 0.62, 0.22);
                    })),
                b || (t.x.sparked = 0),
                G.burnt > 0.12 &&
                  t.x.warn <= 0 &&
                  ((t.x.warn = 2.5), we('v_burnt', !1, 300), V('pop', { vol: 0.5 })),
                (t.x.warn -= n));
              let B = ue() > 0.01;
              (t.x.startT > 34 || (!B && G.mean > 0.93)) && this.act(!0);
            },
            act(n) {
              if (!n || t.ph === 'done') return;
              t.ph = 'done';
              let p = 0.065 * ye(),
                g = G.mean - ge().onion,
                b = Sn(g, p),
                B = 1 - Math.min(0.6, G.burnt * 2.5),
                K = 1 - Math.min(0.35, Math.max(0, (G.sd - 0.1) / 0.25) * 0.35),
                N = 20 * b * B * K;
              ue() > 0.01 && (N = Math.max(N, 14 * ue()));
              let U = ue() <= 0.01 && G.mean > 0.9;
              (U && ((N = 0), (t.failed = 'f_burnt')), (t.scores.birista = N), f.tipOff());
              let ce = U
                ? 'v_burnt'
                : b > 0.95
                  ? 'v_perfect'
                  : b > 0.7
                    ? 'v_great'
                    : b > 0.4
                      ? 'v_good'
                      : g < 0
                        ? 'v_pale'
                        : 'v_dark';
              (we(ce, b > 0.7 && !U, 280),
                V(b > 0.7 ? 'chime' : 'thump', { vol: 0.8 }),
                b > 0.7 && V('coin', { vol: 0.6, delay: 0.1 }),
                (i.cs.shake = 0.6),
                i.liftOnions(G, T));
              for (let Le = 0; Le < G.n; Le++) G.alive[Le] = 0;
              if (((i.st.firePulse = 0.8), U)) {
                Ee(() => Qt(), 900);
                return;
              }
              Ee(() => {
                t.step === 1 && $(2);
              }, 1100);
            },
          },
          Tt = {
            enter() {
              (ve('spoon'),
                f.dialShow(!0),
                f.actShow(!0),
                (t.ph = 'add'),
                (t.x.i = 0),
                (t.x.pt = 0),
                (t.x.waitP = 0.5),
                Ge(1, !0),
                r.stems(0.55, 0.35, 0.3),
                this.prompt(),
                (O.os = 0),
                (t.x.startT = 0));
            },
            prompt() {
              let n = Ut[t.x.i];
              (f.setAct({ icon: Vt[n].icon, label: D('i_' + n), glow: !0 }),
                (t.x.pt = 0),
                (t.x.prompted = !0));
            },
            update(n) {
              if (((t.x.startT += n), t.ph === 'add')) {
                if (((t.x.pt += n), t.x.waitP > 0)) {
                  t.x.waitP -= n;
                  return;
                }
                (t.x.i === 0 && t.x.pt > 0.4 && Te('add', 'add', 't_add', 'act', 6),
                  t.x.pt > 8 && !se && this.act(!0));
              } else if (t.ph === 'cook') {
                let p = 0.06 * ye(),
                  g = O.os - 0.82,
                  b = Math.abs(g) <= p * 1.1 && O.os > 0.5;
                ((t.x.cookT = (t.x.cookT || 0) + n),
                  t.x.cookT > 1.2 && Te('stir2', 'spoon', 't_stir2', Kt, 5),
                  f.setAct({ icon: 'lift', label: D('a_done'), glow: b }),
                  b && Te('done', 'lift', 't_done', 'act', 5),
                  b && !t.x.chimed && ((t.x.chimed = 1), V('chime', { vol: 0.4 })),
                  b || (t.x.chimed = 0),
                  (t.x.cookT > 26 || O.os > 0.99) && this.finish());
              }
            },
            act(n) {
              if (n)
                if (t.ph === 'add') {
                  if (se || t.x.i >= Ut.length || t.x.busy) return;
                  t.x.busy = !0;
                  let p = Ut[t.x.i],
                    g = 2.5 * ye(),
                    b = t.x.pt <= g ? 5 : t.x.pt <= g * 2.4 ? 3.5 : 2;
                  (Ve('spice', b), t.x.i++);
                  let B = t.x.i;
                  (f.setAct({ icon: Vt[p].icon, label: D('i_' + p), glow: !1, off: !0 }),
                    f.tipOff(),
                    ot(p, () => {
                      if (
                        (p === 'masala' && ((t.oilT = 0.5), (i.st.tp = 0.7)),
                        p === 'curd' && (t.oilT = 1),
                        p === 'meat')
                      ) {
                        i.meat.visible = !0;
                        for (let K = 0; K < O.n; K++) {
                          ((O.delay[K] = T() * 0.9),
                            (O.y[K] = 0.42 + T() * 0.1),
                            (O.vy[K] = 0),
                            (O.landed[K] = 0));
                          let [N, U] = Xe(0.1);
                          ((O.x[K] = N), (O.z[K] = U));
                        }
                      }
                      we(b >= 5 ? 'v_perfect' : 'v_good', !1, 300);
                    }),
                    V('tick', { vol: 0.5 }),
                    Ee(
                      () => {
                        t.step === 2 &&
                          (B >= Ut.length
                            ? ((t.ph = 'cook'),
                              (t.x.cookT = 0),
                              f.setAct({ icon: 'lift', label: D('a_done'), glow: !1 }))
                            : ((t.x.waitP = 0.15), (t.x.busy = !1), this.prompt()));
                      },
                      B >= Ut.length ? 2300 : 1500
                    ));
                } else t.ph === 'cook' && this.finish();
            },
            finish() {
              if (t.ph === 'fin') return;
              ((t.ph = 'fin'), f.tipOff());
              let n = 0.06 * ye(),
                p = Sn(O.os - 0.82, n),
                g = 20 * p;
              (ue() > 0.01 && (g = Math.max(g, 14 * ue())),
                (t.scores.masala = g),
                we(
                  p > 0.95
                    ? 'v_perfect'
                    : p > 0.7
                      ? 'v_great'
                      : p > 0.4
                        ? 'v_good'
                        : O.os < 0.82
                          ? 'v_early'
                          : 'v_late',
                  p > 0.7,
                  280
                ),
                V(p > 0.7 ? 'chime' : 'thump', { vol: 0.8 }),
                p > 0.7 && V('coin', { vol: 0.6, delay: 0.1 }),
                (i.cs.shake = 0.5),
                Ee(() => {
                  t.step === 2 && $(3);
                }, 1e3));
            },
            pDown() {},
            pUp() {},
          },
          St = {
            enter() {
              (ve('ladle'),
                f.dialShow(!1),
                f.actShow(!0),
                (t.x.layer = 1),
                (t.x.len = 0),
                (t.x.lens = []),
                (t.ph = 'spread'),
                (t.x.t = 0),
                r.stems(0.5, 0.45, 0.55),
                Ge(0, !0),
                this.begin(),
                i.camTo('play', 2.5));
            },
            begin() {
              ((t.x.len = 0),
                (d.path = 0),
                (t.x.t = 0),
                (t.ph = 'spread'),
                f.setAct({ icon: 'swipe', label: D('p_layers'), glow: !1, off: !0 }),
                f.hand({
                  path: [
                    [110, 360],
                    [300, 360],
                  ],
                }));
              let n = this.need();
              t.x.need = n;
            },
            need() {
              return 0.3 - 0.07 * ue();
            },
            update(n) {
              if (((t.x.t += n), t.ph === 'spread')) {
                if (
                  (t.x.layer === 1 && t.x.t > 0.4 && Te('layer', 'swipe', 't_layer', null, 5),
                  (t.x.len = Math.max(t.x.len, d.path)),
                  d.down && d.has)
                ) {
                  let g = Math.hypot(d.tx - d.lx, d.tz - d.lz);
                  (g > 0.002 &&
                    g < 0.1 &&
                    T() < 0.5 &&
                    i.fx.spawn(
                      pe.DROP,
                      d.tx,
                      de + Fe[t.x.layer - 1] + 0.02,
                      d.tz,
                      (T() - 0.5) * 0.1,
                      0.12,
                      (T() - 0.5) * 0.1,
                      0.5,
                      0.006,
                      0.004,
                      0.9,
                      1.8,
                      0.3,
                      1,
                      0.97,
                      0.88
                    ),
                    (d.lx = d.tx),
                    (d.lz = d.tz),
                    t.x.len > 0.02 && f.hand(null));
                }
                let p = Pe(t.x.len / t.x.need);
                (i.setRice(t.x.layer, da(p * 0.95 + (p >= 1 ? 0.05 : 0))),
                  t.x.len >= t.x.need && ((t.x.lens[t.x.layer - 1] = t.x.len), this.toTop()),
                  t.x.t > 14 && !d.down && (t.x.len = t.x.need));
              } else
                t.ph === 'top' &&
                  ((t.x.pt += n),
                  t.x.layer === 1 && Te('top', 'add', 't_top', 'act', 5),
                  t.x.pt > 7 && !se && this.act(!0));
            },
            toTop() {
              (i.setRice(t.x.layer, 1), V('scrape', { vol: 0.7 }), V('thud', { vol: 0.6 }));
              let n = Pe((t.x.len - 0.12) / 0.2);
              (Ve('layers', 5 * (0.55 + 0.45 * n)), (t.ph = 'top'), (t.x.pt = 0), f.hand(null));
              let p = An[t.x.layer - 1];
              (f.setAct({ icon: Vt[p].icon, label: D('i_' + p), glow: !0 }), (i.cs.shake = 0.25));
            },
            act(n) {
              if (!n || t.ph !== 'top' || se) return;
              let p = An[t.x.layer - 1],
                g = 4 * ye();
              (Ve('aroma', t.x.pt <= g ? 1.5 : 0.8),
                f.setAct({ icon: Vt[p].icon, label: D('i_' + p), glow: !1, off: !0 }),
                f.tipOff(),
                (t.ph = 'wait'),
                ot(p, () => {
                  (we('v_good', !1, 300), V('chime', { vol: 0.4 }));
                }),
                Ee(() => {
                  t.step === 3 && (t.x.layer >= 3 ? $(4) : (t.x.layer++, this.begin()));
                }, 1900));
            },
            pDown() {
              ((d.lx = d.tx), (d.lz = d.tz));
            },
          },
          ze = [1.4, 3, 4.6, 6.2],
          ma = [
            null,
            Et,
            Tt,
            St,
            {
              enter() {
                (ve('dough'),
                  f.dialShow(!1),
                  f.actShow(!0),
                  (t.ph = 'lid'),
                  (t.x = { t: 0, p: 0, rel: 0, holding: !1, sealQ: 1, lidT: 0 }),
                  (i.lid.visible = !0),
                  (i.rope.visible = !0),
                  i.ropeG.setDrawRange(0, 0),
                  i.lid.position.set(0, de + je + 0.4, 0),
                  Ge(1, !0),
                  i.camTo('seal', 3),
                  r.stems(0.5, 0.2, 0.15),
                  f.setAct({ icon: 'seal', label: D('a_seal'), glow: !1, off: !0 }),
                  V('swoosh', { vol: 0.5 }));
              },
              update(n) {
                if (((t.x.t += n), t.ph === 'lid')) {
                  t.x.lidT += n;
                  let p = da(t.x.lidT / 0.9);
                  ((i.lid.position.y = de + je - 0.003 + (1 - p) * 0.4),
                    (i.lid.rotation.z = (1 - p) * 0.35),
                    t.x.lidT >= 0.9 &&
                      ((t.ph = 'seal'),
                      V('clink', { vol: 0.8 }),
                      V('thud', { vol: 0.6 }),
                      (i.cs.shake = 0.4),
                      f.setAct({ icon: 'seal', label: D('a_seal'), glow: !0 })));
                  return;
                }
                if (t.ph === 'seal') {
                  Feel.feelHold(t.x.holding && t.x.p < 1 && !t.paused);
                  if (t.x.holding && t.x.p < 0.94) {
                    t.x.leakT = (t.x.leakT || 0) + n;
                    if (t.x.leakT > 0.24) {
                      t.x.leakT = 0;
                      const [lx, lz] = Xe(0.17);
                      i.fx.spawn(pe.STEAM, lx, de + je + 0.014, lz, lx * 0.55, 0.11, lz * 0.55, 0.72, 0.018, 0.08, 0.45, 0, 0.5);
                    }
                  }
                  ((t.x.sealT = (t.x.sealT || 0) + n),
                    t.x.sealT > 0.5 && Te('seal', 'hold', 't_seal', 'act', 6),
                    t.x.holding &&
                      ((t.x.p = Math.min(1, t.x.p + n / (0.85 * (1 + 0.3 * ue())))),
                      T() < 0.4 && V('dough', { vol: 0.25, jit: 0.2 })),
                    i.ropeG.setDrawRange(0, Math.floor(t.x.p * 96) * 48),
                    f.setRing(t.x.p),
                    t.x.p >= 1 &&
                      ((t.ph = 'dum'),
                      (t.x.t = 0),
                      (t.x.good = 0),
                      (t.x.tot = 0),
                      (t.x.pi = 0),
                      (t.x.hit = 0),
                      (t.sealDone = !0),
                      f.setRing(0),
                      f.dialShow(!0),
                      f.setDial(t.flame, !0),
                      V('thump', { vol: 0.9 }),
                      V('dough', { vol: 0.7 }),
                      V('boom', { vol: 0.5 }),
                      i.camTo('dum', 2.2),
                      r.stems(0.55, 0.7, 0),
                      f.setAct({ icon: 'fire', label: D('a_beat'), glow: !1 }),
                      we('v_good', !1, 300),
                      (i.cs.shake = 0.6),
                      Ee(() => Te('dum', 'flame', 't_dum', 'dial', 5), 300)));
                  return;
                }
                if (t.ph === 'dum') {
                  let p = t.x.t,
                    g = 3.2 * (1 + 0.15 * ue()),
                    b = 8,
                    B = p < g ? 2 : 0,
                    K = (p > g && p < g + 0.9) || p < 0.9;
                  ((t.x.tot += n),
                    (t.flame === B || K) && (t.x.good += n),
                    f.setDial(t.flame, t.flame !== B && !K),
                    (t.x.req = B));
                  let N = 0.8 * ye(),
                    U = -1;
                  for (let ce = t.x.pi; ce < ze.length; ce++)
                    if (Math.abs(p - ze[ce]) <= N * 0.5) {
                      U = ce;
                      break;
                    }
                  (f.setAct({ icon: 'fire', label: D('a_beat'), glow: U >= 0 }),
                    U >= 0 &&
                      !t.x.pulseOn &&
                      ((t.x.pulseOn = !0),
                      U === 0 && Te('pulse', 'tap', 't_pulse', 'act', 4),
                      V('na', { vol: 0.6 })),
                    U < 0 && (t.x.pulseOn = !1),
                    t.x.pi < ze.length && p > ze[t.x.pi] + N * 0.5 && t.x.pi++,
                    p >= b &&
                      ((t.scores.dum = 20 * (t.x.good / t.x.tot) * t.x.sealQ),
                      Ve('aroma', 0),
                      $(5)));
                }
              },
              act(n) {
                if (t.ph === 'seal')
                  n && !t.x.holding
                    ? ((t.x.holding = !0),
                      (t.x.rel = t.x.rel || 0),
                      f.tipOff(),
                      V('dough', { vol: 0.5 }))
                    : !n &&
                      t.x.holding &&
                      ((t.x.holding = !1),
                      t.x.p < 1 && t.x.p > 0.02 && (t.x.sealQ = Math.max(0.6, t.x.sealQ - 0.1)));
                else if (t.ph === 'dum' && n) {
                  let p = t.x.t,
                    g = 0.8 * ye(),
                    b = -1;
                  for (let B = t.x.pi; B < ze.length; B++)
                    if (Math.abs(p - ze[B]) <= g * 0.5) {
                      b = B;
                      break;
                    }
                  if (b >= 0 && !(t.x.done && t.x.done[b])) {
                    (((t.x.done = t.x.done || [])[b] = 1),
                      Ve('aroma', 1.375),
                      (t.x.pi = b + 1),
                      (i.st.firePulse = 1.4),
                      V('dha', { vol: 0.9 }),
                      V('coin', { vol: 0.5, delay: 0.05 }),
                      we('v_good', !1, 320));
                    for (let B = 0; B < 14; B++)
                      i.fx.spawn(
                        pe.SPARK,
                        (T() - 0.5) * 0.2,
                        de + 0.02,
                        0.15,
                        (T() - 0.5) * 0.3,
                        0.25 + T() * 0.3,
                        (T() - 0.5) * 0.1,
                        0.7,
                        0.012,
                        0.004,
                        1,
                        1,
                        0.2
                      );
                  } else V('tick', { vol: 0.3, rate: 0.8 });
                }
              },
            },
            {
              enter() {
                (ve('spoon'),
                  (ne.spoon.visible = !1),
                  f.dialShow(!1),
                  f.actShow(!0),
                  (t.ph = 'open'),
                  (t.x = { t: 0 }),
                  i.camTo('reveal', 2.4),
                  r.stems(0.35, 0, 0),
                  f.setAct({ icon: 'open', label: D('a_open'), glow: !0 }),
                  (t.x.dy = 0),
                  Ee(
                    () =>
                      Te(
                        'open',
                        'open',
                        't_open',
                        {
                          path: [
                            [202, 520],
                            [202, 380],
                          ],
                        },
                        6
                      ),
                    300
                  ),
                  (t.glow = 0));
              },
              update(n) {
                if (((t.x.t += n), t.ph === 'open'))
                  d.down && d.sy - d.y > (ue() > 0.01 ? 70 : 110) && this.open();
                else if (t.ph === 'reveal') {
                  let p = (t.x.rt += n * (t.x.fast ? 2.5 : 1)),
                    g = Pe(p / 2.2);
                  t.ts = p < 1.3 ? 0.45 : cs(0.45, 1, Pe((p - 1.3) / 0.4));
                  let b = da(g);
                  (i.lid.position.set(-0.13 * b, de + je - 0.003 + b * 0.2, -0.02 - b * 0.04),
                    i.lid.rotation.set(-b * 0.2, 0, b * 0.7),
                    i.ropeG.setDrawRange(0, 0),
                    (t.glow = Math.max(0, 1 - Math.abs(p - 0.45) / 0.9) * 0.7),
                    p > 2.3 &&
                      ((t.ph = 'taste'),
                      (t.x.fast = 0),
                      (t.ts = 1),
                      f.setAct({ icon: 'taste', label: D('a_taste'), glow: !0 }),
                      Te('taste', 'taste', 't_taste', 'act', 5),
                      i.camTo('taste', 2.4)));
                } else if (t.ph === 'tasting') {
                  let p = (t.x.tt += n * (t.x.fast ? 2.5 : 1)),
                    g = da(p / 0.9);
                  if (
                    ((i.spoonful.visible = !0),
                    k.set(0, de + Fe[2] + 0.02 + g * 0.2, 0 + g * 0.17),
                    i.spoonful.position.copy(k),
                    i.spoonful.rotation.set(-0.3 * g, 0.4 * g, 0),
                    ve('spoon'),
                    p > 1.1 && !t.x.react)
                  ) {
                    ((t.x.react = 1),
                      V('mmm', { vol: 0.9 }),
                      V('crunch', { vol: 0.6 }),
                      V('arp', { vol: 0.8, delay: 0.3 }));
                    let b = ['q1', 'q2', 'q3', 'q4'][this.mood()];
                    (Pt(b, 270, 'big'), (i.cs.shake = 0.3));
                  }
                  p > 2.7 && ((t.ph = 'end'), Qt());
                }
              },
              mood() {
                let n =
                  t.scores.birista +
                  t.scores.masala +
                  t.scores.spice +
                  t.scores.layers +
                  t.scores.dum +
                  t.scores.aroma;
                return n >= 85 ? 1 : n >= 70 ? 0 : n >= 50 ? 2 : 3;
              },
              act(n) {
                n &&
                  (t.ph === 'open'
                    ? this.open()
                    : t.ph === 'taste' &&
                      ((t.ph = 'tasting'),
                      (t.x.tt = 0),
                      (t.x.react = 0),
                      f.tipOff(),
                      f.setAct({ icon: 'taste', label: D('a_taste'), glow: !1, off: !0 }),
                      V('swoosh', { vol: 0.5 })));
              },
              // A tap during the lid reveal or the tasting plays it faster, so no moment waits on the player.
              pDown() {
                (t.ph === 'reveal' || t.ph === 'tasting') &&
                  !t.x.fast &&
                  ((t.x.fast = 1), V('swoosh', { vol: 0.35, rate: 1.3 }), (i.st.firePulse = 1));
              },
              open() {
                if (t.ph !== 'open') return;
                ((t.ph = 'reveal'),
                  (t.x.rt = 0),
                  f.tipOff(),
                  f.setAct({ icon: 'open', label: D('a_open'), glow: !1, off: !0 }),
                  i.signature.show(t.dish),
                  Feel.flash('reveal', this.mood()),
                  V('pfff', { vol: 1 }),
                  V('shimmer', { vol: 0.7, delay: 0.2 }),
                  V('clink', { vol: 0.6 }),
                  r.duck(1.4),
                  r.stems(0.5, 0.8, 0.8),
                  (i.cs.shake = 0.8),
                  (t.steamBurst = 1));
                let n = Pe(t.scores.dum / 20);
                i.st.firePulse = 1.2;
                let p = Math.round(60 * Math.max(0.35, i.fx.quality));
                for (let g = 0; g < p; g++) {
                  let [b, B] = Xe(0.15);
                  i.fx.spawn(
                    pe.STEAM,
                    b,
                    de + Fe[2] + T() * 0.04,
                    B,
                    (T() - 0.5) * 0.08,
                    0.18 + T() * 0.2 * (0.6 + n),
                    (T() - 0.5) * 0.08,
                    1.8 + T() * 1.2,
                    0.06,
                    0.2,
                    0.5,
                    0,
                    0.6
                  );
                }
                for (let g = 0, sparkCount = Math.max(6, Math.round(18 * i.fx.quality)); g < sparkCount; g++) {
                  let [sx, sz] = Xe(0.14);
                  i.fx.spawn(pe.SPARK, sx, de + Fe[2] + 0.018, sz, (T() - 0.5) * 0.3, 0.12 + T() * 0.25, (T() - 0.5) * 0.3, 0.85, 0.008, 0.003, 1, 0.7, 0.15, 1, 0.76, 0.34);
                }
                for (let g = 0; g < 14; g++)
                  i.fx.spawn(
                    pe.AROMA,
                    (T() - 0.5) * 0.2,
                    de + 0.2,
                    (T() - 0.5) * 0.1,
                    (T() - 0.5) * 0.06,
                    0.08 + T() * 0.06,
                    0.06 + T() * 0.06,
                    2.6,
                    0.12,
                    0.34,
                    0.7,
                    0,
                    0.3
                  );
              },
            },
          ];
        function ga() {
          return ((t.factI = (t.factI == null ? o.done | 0 : t.factI + 1) % 6), t.factI);
        }
        /** Title screen: the current dish sits finished in the handi (saffron layers, garnish, steam). */
        function titleShowcase() {
          for (let p = 0; p < 3; p++) i.riceL[p].material.color.setHex(p === 1 ? ds(ge().rice) : ge().rice);
          (i.setRice(3, 1), i.dropFlakes(2, 0, 60), i.dropFlakes(2, 1, 28), i.dropFlakes(2, 2, 36), i.signature.show(t.dish), freshSteamBurst(18));
        }
        function freshSteamBurst(count = 26) {
          const total = Math.max(6, Math.round(count * Math.max(0.35, i.fx.quality)));
          for (let puff = 0; puff < total; puff++) {
            const [sx, sz] = Xe(0.13);
            i.fx.spawn(pe.STEAM, sx, de + Fe[2] + T() * 0.025, sz,
              (T() - 0.5) * 0.08, 0.12 + T() * 0.16, (T() - 0.5) * 0.08,
              1.8 + T() * 0.7, 0.035, 0.12, 0.55, 0, 0.54, 1, 0.8, 0.5);
          }
        }
        async function shareDish(payload) {
          if (t.mode !== 'result' || !c || typeof c.share !== 'function') return;
          try {
            // Re-puff the reveal for the still image; no persistent game timing/state changes.
            freshSteamBurst(24);
            i.update(1 / 60);
            // Fresh synchronous render avoids preserveDrawingBuffer and its continuous FPS cost.
            i.render();
            const image = buildShareCard(l, payload);
            const caption = D('share_desc', { dish: payload.dish, n: payload.stars });
            await c.share({ title: D('logo'), description: caption, text: caption });
          } catch (error) {
            try { c.log && c.log('share-card-fail ' + (error && error.message || error)); } catch {}
          }
        }
        function Qt() {
          if (t.mode !== 'play') return;
          (Feel.feelHold(!1), Feel.rushTick(-1));
          ((t.mode = 'result'),
            t.pendShadow && R(),
            f.tipOff(),
            f.hud(!1),
            (t.ts = 1),
            (t.glow = 0),
            f.glow(0));
          let n = t.scores,
            p = Math.max(
              0,
              Math.min(100, n.birista + n.masala + n.spice + n.layers + n.dum + n.aroma)
            ),
            g = t.failed ? 0 : Ia(p),
            b = ge(),
            B = t.daily === t.dish && o.dailyDone !== jt();
          (i.signature.show(t.dish), freshSteamBurst(32), Feel.flash('reveal', g >= 3 ? 1 : g === 2 ? 0 : 3));
          ((t.combo = g >= 2 ? (t.combo | 0) + 1 : 0), (t.shiftN = (t.shiftN | 0) + 1));
          let K = 1 + 0.15 * Math.min(5, Math.max(0, t.combo - 1)),
            N = Math.round(p * (0.6 + 0.25 * g) * (1 + 0.08 * o.up.spice) * (B ? 2 : 1) * K);
          t.failed && (N = Math.round(N * 0.2));
          let U = [];
          (!t.failed &&
            t.wish &&
            Wa[t.wish] &&
            (Wa[t.wish](n, p)
              ? ((N += 60), U.push(D('r_wishOK', { n: 60 })))
              : U.push(D('r_wishNo'))),
            t.combo >= 2 && U.push(D('r_combo', { n: t.combo })));
          let ce = ((t.shiftN - 1) % Ya) + 1;
          if ((U.push(D('r_shift', { a: ce, b: Ya })), ce === Ya)) {
            let Ea = 120 + 30 * Math.min(t.combo, 5);
            ((N += Ea), U.push(D('r_shiftDone', { n: Ea })));
          }
          let rb = t.failed ? 0 : Feel.rushBonus(t.rushT || 0, g);
          (rb > 0 && ((N += rb), U.push(D('r_rush', { n: rb })), Feel.flash('rush')),
            (N = Feel.scaleCoins(N)), (o.coins += N), (o.earned += N), B && (o.dailyDone = jt()));
          let Le = !o.stars[b.id] && g > 0;
          ((o.stars[b.id] = Math.max(o.stars[b.id] || 0, g)), g >= 1 && o.done++);
          // First time a dish is cooked well: a second steam plume and a recipe-book chip.
          Le && (freshSteamBurst(28), Feel.flash('reveal', 1));
          U.push(D('r_book', { a: bookCount(), b: pa.length }));
          let wt = !1;
          (g >= 2 &&
            t.dish + 1 < pa.length &&
            o.unlocked < t.dish + 2 &&
            ((o.unlocked = t.dish + 2), (wt = !0)),
            M(),
            f.setCoins(o.coins));
          let Zt = t.failed
              ? t.failed
              : n.birista < 10
                ? G.mean < ge().onion
                  ? 'v_pale'
                  : 'f_burnt'
                : n.masala < 10
                  ? 'f_masala'
                  : n.layers < 9
                    ? 'f_layer'
                    : n.dum < 12
                      ? 'f_dum'
                      : n.spice < 9
                        ? 'f_ok'
                        : '',
            Ma = wt ? D('r_new') : g < 3 && Zt ? D(Zt) : '',
            ka = [
              { icon: 'onion', key: 'p_birista', v: n.birista, max: 20 },
              { icon: 'chili', key: 'p_masala', v: n.masala, max: 20 },
              { icon: 'add', key: 'p_spice', v: n.spice, max: 15 },
              { icon: 'rice', key: 'p_layers', v: n.layers, max: 15 },
              { icon: 'lid', key: 'p_dum', v: n.dum, max: 20 },
              { icon: 'steam', key: 'p_aroma', v: n.aroma, max: 10 },
            ];
          (V(g >= 2 ? 'arp' : 'chime', { vol: 0.8 }), N > 0 && V('coin', { vol: 0.7, delay: 0.3 }));
          let yt = ++t.resultSeq,
            zt = () =>
              f.result({
                dish: D(b.key),
                stars: g,
                score: p,
                parts: ka,
                coins: N,
                rank: We ? D('rankN', { n: We }) : '',
                note: Ma,
                chips: U,
                fact: D('f' + ga()),
                retryOnly: !!t.failed && g === 0 && !1,
              });
          (zt(),
            (t.resultAt = performance.now()),
            r.stems(0.5, 0, 0.5),
            rt(!0).then(() => {
              t.mode === 'result' && yt === t.resultSeq && zt();
            }));
        }
        let he = new xe.Vector3(),
          dt = new xe.Vector3(),
          tn = new xe.Vector3();
        function wa(n) {
          let p = t.step,
            g = t.mode === 'play' && !t.paused,
            b,
            B,
            K = de + He + 0.014,
            N = !1;
          if (
            (t.mode === 'play' &&
              (p === 1 || p === 2 || p === 3) &&
              d.down &&
              d.has &&
              ((b = d.tx), (B = d.tz), (N = !0)),
            !N)
          ) {
            let yt = performance.now() * 0.001;
            ((b = Math.cos(yt * 0.9) * 0.03), (B = Math.sin(yt * 0.9) * 0.03), (K += 0.03));
          }
          let U = Math.hypot(b, B),
            ce = 0.115;
          U > ce && ((b *= ce / U), (B *= ce / U));
          let Le = 1 - Math.exp(-(N ? 20 : 6) * n),
            wt = oe.x,
            Zt = oe.z;
          ((oe.x += (b - oe.x) * Le),
            (oe.z += (B - oe.z) * Le),
            (F.vx = (oe.x - wt) / Math.max(n, 0.001)),
            (F.vz = (oe.z - Zt) / Math.max(n, 0.001)));
          let Ma = Pe(Math.hypot(F.vx, F.vz) / 0.35);
          ((F.speed += (Ma - F.speed) * (1 - Math.exp(-8 * n))),
            (F.x = oe.x),
            (F.z = oe.z),
            (F.on = N && (p === 1 || p === 2)));
          let ka = p === 3 ? de + Fe[Math.max(0, (t.x.layer || 1) - 1)] + 0.03 : K;
          if ((he.set(oe.x, ka, oe.z), t.mode === 'play' && p === 4 && t.ph === 'dum')) {
            (ve('none'), $e.position.lerp(k.set(0.32, 0.18, 0.62), 1 - Math.exp(-3 * n)));
            return;
          }
          if (t.mode === 'play' && p === 4 && t.ph !== 'lid') {
            let yt = -Hn / 2 + (t.x.p || 0) * Ka,
              zt = 0.178;
            (he.set(Math.cos(yt) * zt, de + je + 0.01, -Math.sin(yt) * zt),
              dt.set(he.x * 1.05 + 0.02, he.y + 0.12, he.z + 0.13),
              i.aim($e, dt, he));
            return;
          }
          if (t.mode === 'play' && p === 5 && (t.ph === 'open' || t.ph === 'reveal')) {
            (he.copy(i.lid.position),
              (he.y += 0.065),
              dt.set(he.x + 0.075, he.y + 0.075, he.z + 0.075),
              i.aim($e, dt, he, 0));
            return;
          }
          (t.mode === 'play' &&
            p === 5 &&
            (t.ph === 'tasting' || t.ph === 'taste') &&
            (t.ph === 'tasting'
              ? (he.copy(i.spoonful.position), (he.x -= 0.0445), (he.y -= 0.029), (he.z -= 0.005))
              : he.set(0, de + Fe[2] + 0.03, 0)),
            Mt(he, dt),
            i.aim($e, dt, he));
        }
        function ya(n) {
          let p = i.fx,
            g = Pe(j.Tp),
            b = t.step,
            B = !(b === 4 && (t.ph === 'seal' || t.ph === 'dum')) && !(b === 5 && t.ph === 'open'),
            K = b === 1 ? (G.mean < 0.9 ? 1 : 0.4) : b === 2 ? 1 - O.os * 0.5 : 0.35,
            N = t.mode === 'title' ? 1.8 : 1;
          if (B && t.mode !== 'result') {
            for (H.b += n * (6 + 16 * g) * K * (b >= 3 ? 0.3 : 1); H.b >= 1; ) {
              H.b--;
              let [U, ce] = Xe(pt(He) * 0.8);
              p.spawn(
                pe.BUBBLE,
                U,
                de + He + 0.003,
                ce,
                0,
                0.012,
                0,
                0.45 + T() * 0.5,
                0.01 + T() * 0.012,
                0.016 + T() * 0.012,
                0.85
              );
            }
            for (
              H.s += n * (2 + 9 * g * K) * (b >= 3 ? 0.6 : 1) * (t.mode === 'title' ? 2.4 : 1);
              H.s >= 1;
            ) {
              H.s--;
              let [U, ce] = Xe(0.1);
              p.spawn(
                pe.STEAM,
                U,
                de + (b >= 3 ? Fe[2] : He) + 0.02,
                ce,
                (T() - 0.5) * 0.02,
                0.07 + T() * 0.07,
                (T() - 0.5) * 0.02,
                1.5 + T() * 1.1,
                0.05 * N,
                0.16 * N,
                (0.2 + 0.18 * g) * (N > 1 ? 1.6 : 1)
              );
            }
            if (b === 1 && G.burnt > 0.08)
              for (H.k += n * 6 * G.burnt; H.k >= 1; ) {
                H.k--;
                let [U, ce] = Xe(0.1);
                p.spawn(pe.SMOKE, U, de + He + 0.03, ce, 0, 0.1, 0, 1.6, 0.05, 0.2, 0.5);
              }
            if ((b === 1 || b === 2) && F.speed > 0.2 && g > 0.3)
              for (H.d += n * 18 * F.speed * g; H.d >= 1; )
                (H.d--,
                  p.spawn(
                    pe.DROP,
                    oe.x,
                    de + He + 0.012,
                    oe.z,
                    (T() - 0.5) * 0.3,
                    0.22 + T() * 0.2,
                    (T() - 0.5) * 0.3,
                    0.45,
                    0.008,
                    0.005,
                    1,
                    2.4,
                    0.3
                  ));
          }
          if (b === 4 && (t.ph === 'seal' || t.ph === 'dum')) {
            let U = t.ph === 'seal' ? 1 - (t.x.p || 0) : 0.12 + (1 - (t.x.sealQ || 1)) * 0.8,
              ce = (t.ph === 'seal' ? 10 : 4) * U + (t.ph === 'dum' ? 4 : 0);
            for (H.r += n * ce; H.r >= 1; ) {
              H.r--;
              let Le = T() * Ka,
                wt = 0.175;
              p.spawn(
                pe.STEAM,
                Math.cos(Le) * wt,
                de + je + 0.012,
                Math.sin(Le) * wt,
                Math.cos(Le) * 0.03,
                0.09 + T() * 0.08,
                Math.sin(Le) * 0.03,
                1.1 + T() * 0.8,
                0.04,
                0.13,
                0.4
              );
            }
          }
          (t.mode === 'result' || t.mode === 'title') && (H.s += n * 3);
        }
        function _a(n) {
          let p = t.step,
            g = n * t.ts;
          if (
            (Oa(j, g, t.flame, o.up.stove * 0.1),
            t.mode === 'title' && (F.on = !1),
            t.mode === 'play' && !t.paused)
          ) {
            ((t.rushT = (t.rushT || 0) + n), Feel.rushTick(t.rushT, D('rush_label')));
            if (p === 1) oa(G, g, j.Tp, F, T, ue());
            else if (p === 2 && (i.onions.visible && oa(G, g, 0.25, F, T, 1), i.meat.visible)) {
              let B = Da(O, g, j.Tp, F, He, (K) => {
                V('pop', { vol: 0.35, rate: 0.8 + T() * 0.6 });
                for (let N = 0; N < 3; N++)
                  i.fx.spawn(
                    pe.DROP,
                    O.x[K],
                    de + He + 0.01,
                    O.z[K],
                    (T() - 0.5) * 0.3,
                    0.3,
                    (T() - 0.5) * 0.3,
                    0.5,
                    0.01,
                    0.006,
                    1,
                    2.2,
                    0.3
                  );
              });
              t.ph === 'cook' && Ga(O, g, j.Tp, F.speed, B);
            }
            let b = De();
            b.update && b.update(n);
          }
          if (
            ((i.st.flameLevel += (aa[t.flame] - i.st.flameLevel) * (1 - Math.exp(-5 * n))),
            (i.st.tp = j.Tp),
            (t.step <= 1 || t.mode === 'title' || (t.step === 2 && i.onions.visible)) &&
              i.updateOnions(G, g),
            i.meat.visible)
          ) {
            i.updateMeat(O);
            let b = Pe((O.os - 0.45) / 0.45);
            i.sepM.opacity += (b * 0.5 - i.sepM.opacity) * (1 - Math.exp(-3 * n));
          }
          {
            let b = F.x * F.x + F.z * F.z + 0.004,
              B = F.on ? ((F.x * F.vz - F.z * F.vx) / b) * 0.45 : 0;
            ((ee += (B - ee) * (1 - Math.exp(-4 * n))),
              (i.oil.rotation.y += ee * n),
              (i.sep.rotation.y += ee * n * 1.2));
          }
          if (t.mode === 'play' && t.step === 4 && t.ph === 'dum') {
            let b = performance.now() * 0.001,
              B = i.st.flameLevel;
            ((i.lid.position.y = de + je - 0.003 + Math.sin(b * 53) * 0.0011 * B),
              (i.lid.rotation.z = Math.sin(b * 37) * 0.004 * B));
          }
          if ((i.updateFlakes(g), t.oilT != null)) {
            let b = t.oilT >= 1 ? 6167560 : t.oilT >= 0.5 ? 5120008 : 4071430;
            i.oilM.color.lerp(va.setHex(b), 1 - Math.exp(-2 * n));
          }
        }
        let va = new xe.Color();
        function xa() {
          let n = t.step,
            p = t.mode === 'play',
            g = n === 1 ? G.Mavg : n === 2 ? 0.7 - O.os * 0.5 : 0.25,
            b =
              n === 4 && (t.ph === 'seal' || t.ph === 'dum')
                ? 0.5
                : n === 5 && t.ph === 'reveal'
                  ? 0.8
                  : 0.1 + 0.2 * j.Tp,
            B = t.mode === 'result' ? 0.1 : j.Tp;
          r.bed(
            B,
            t.mode === 'title' ? 0.7 : Pe(g),
            n >= 5 ? 0.3 : 1,
            F.speed,
            b,
            0.2 + 0.7 * i.st.flameLevel
          );
        }
        function ba(n) {
          t.mode === 'title' &&
            ((i.cs.tp[0] = 0.2 * Math.cos(n * 0.16)),
            (i.cs.tp[2] = 0.9 + 0.05 * Math.sin(n * 0.13)),
            (i.cs.tp[1] = 0.5 + 0.04 * Math.sin(n * 0.2)),
            (i.cs.tt[1] = 0.17));
        }
        function It(n) {
          ((t.timeIn += n),
            f.update(n),
            t.paused || nt(n),
            t.paused || (_a(n), wa(n * (t.ts || 1)), Oe(n), ya(n)),
            t.mode === 'result' &&
              ($e.position.set(0.1, 0.28, 0.5), i.aim($e, k.set(0.1, 0.3, 0.5), C.set(0, 0.2, 0))),
            ba(t.timeIn),
            xa(),
            f.glow(t.glow || 0),
            (t.mode === 'play' && t.step === 4 && t.ph === 'seal') ||
              (t.step !== 4 && f.setRing(0)),
            i.update(n * (t.paused ? 0 : 1)));
        }
        let h = {
          ewma: 16.7,
          last: 0,
          hz: 60,
          probe: [],
          slow: 0,
          fast: 0,
          fpsT: 0,
          frames: 0,
          pace: 1,
          skip: 0,
          particleTier: 0,
        };
        if (!o.lite) i.fx.quality = particleQuality(E, h.particleTier);
        function R() {
          if (i.R.shadowMap.enabled) {
            if (t.mode === 'play') {
              ((t.pendShadow = !0), i.leanShadows(!0));
              return;
            }
            ((t.pendShadow = !1), i.setShadows(!1));
            try {
              i.R.compile(i.scene, i.cam);
            } catch {}
          }
        }
        function A(n) {
          ((E = Pe(n, 0, 3)),
            i.setSize(et[E][0], et[E][1]),
            (i.fx.quality = particleQuality(E, h.particleTier)),
            E >= 2 && R());
          try {
            localStorage.setItem('dum.perf.v1', String(E));
          } catch {}
        }
        function L(n, p) {
          if (
            ((h.ewma += (n - h.ewma) * 0.07),
            h.frames++,
            h.probe.length < 90 && t.mode === 'title' && (h.probe.push(n), h.probe.length === 60))
          ) {
            let b = h.probe.slice(10).sort((K, N) => K - N),
              B = b[b.length >> 1];
            h.hz = B < 6.2 ? 165 : B < 7.6 ? 144 : B < 9.2 ? 120 : B < 12.5 ? 90 : 60;
          }
          let g = (1e3 / Math.min(h.hz, 60 * (h.hz >= 105 && h.pace === 1 ? 2 : 1))) * h.pace;
          ((t.mode === 'play' || t.mode === 'title') &&
            (h.ewma > g * 1.3 + 2
              ? (h.slow += n * (h.ewma > g * 2 ? 2 : 1))
              : (h.slow = Math.max(0, h.slow - n)),
            h.ewma < g * 0.85 ? (h.fast += n) : (h.fast = 0),
            h.slow > 1200 &&
              ((h.slow = 0),
              (h.fast = 0),
              (h.cool = p + 3e4),
              o.lite || (E < 2
                ? A(E + 1) // resolution first: fill rate is what slows a phone
                : h.particleTier < 3
                ? ((h.particleTier = nextParticleTier(h.particleTier)), (i.fx.quality = particleQuality(E, h.particleTier)))
                : E < 3 ? A(E + 1) : h.hz >= 105 && h.pace === 1 && (h.pace = 2)))),
            t.mode === 'title' &&
              !o.lite &&
              E > 0 &&
              h.fast > 12e3 &&
              p > (h.cool || 0) &&
              (h.ups |= 0) < 2 &&
              (h.ups++, (h.fast = 0), A(E - 1)),
            (h.fpsT += n),
            h.fpsT >= 500 &&
              (o.fps
                ? f.fps(Math.round(1e3 / Math.max(1, h.ewma)) + ' fps ' + et[E][0] + 'p')
                : f.fps(null),
              (h.fpsT = 0)));
        }
        let q = performance.now(),
          I = 0,
          Z = 0;
        function W(n) {
          requestAnimationFrame(W);
          let p = n - q;
          if (((q = n), p <= 0)) return;
          let g = Math.min(1 / 30, p / 1e3);
          if ((p > 250 ? (h.slow = 0) : L(p, n), t.paused || (t.panelOpen && t.mode === 'title'))) {
            I < 2 && (It(0), i.render(), I++);
            return;
          }
          if (((I = 0), h.pace === 2 && ((Z ^= 1), Z))) {
            t.lastDt = (t.lastDt || 0) + g;
            return;
          }
          let B = g + (t.lastDt || 0);
          ((t.lastDt = 0),
            It(Math.min(1 / 20, B)),
            !(t.mode === 'result' && performance.now() - t.resultAt > 3e3 && ((Z ^= 1), Z)) &&
              i.render());
        }
        w(0.8);
        {
          let n = [
            i.meat.visible,
            i.lid.visible,
            i.rope.visible,
            i.spoonful.visible,
            ne.bowl.visible,
            ne.ladle.visible,
            ne.dough.visible,
            ne.spoon.visible,
          ];
          ((i.meat.visible =
            i.lid.visible =
            i.rope.visible =
            i.spoonful.visible =
            ne.bowl.visible =
            ne.ladle.visible =
            ne.dough.visible =
            ne.spoon.visible =
              !0),
            i.riceL.forEach((p) => {
              p.visible = !0;
            }),
            i.setRice(3, 1),
            i.dropFlakes(0, 0, 3),
            i.updateOnions(G, 0),
            ia(O, T, 0),
            i.updateMeat(O),
            i.fx.spawn(pe.STEAM, 0, 0.2, 0, 0, 0, 0, 1, 0.1, 0.1, 1),
            i.fx.spawn(pe.BUBBLE, 0, 0.2, 0, 0, 0, 0, 1, 0.1, 0.1, 1),
            i.fx.spawn(pe.SMOKE, 0, 0.2, 0, 0, 0, 0, 1, 0.1, 0.1, 1),
            i.fx.spawn(pe.DROP, 0, 0.2, 0, 0, 0, 0, 1, 0.1, 0.1, 1),
            i.fx.spawn(pe.AROMA, 0, 0.2, 0, 0, 0, 0, 1, 0.1, 0.1, 1),
            i.update(0.016));
          try {
            await (i.R.compileAsync && i.R.extensions.has('KHR_parallel_shader_compile')
              ? i.R.compileAsync(i.scene, i.cam)
              : i.R.compile(i.scene, i.cam));
          } catch {}
          (i.render(),
            i.render(),
            (i.meat.visible = n[0]),
            (i.lid.visible = n[1]),
            (i.rope.visible = n[2]),
            (i.spoonful.visible = n[3]),
            (ne.bowl.visible = n[4]),
            (ne.ladle.visible = n[5]),
            (ne.dough.visible = n[6]),
            (ne.spoon.visible = n[7]),
            i.setRice(0, 0),
            i.clearFlakes(),
            i.fx.clear(),
            (i.meat.visible = !1),
            (i.lid.visible = !1),
            (i.rope.visible = !1),
            (i.spoonful.visible = !1),
            (ne.bowl.visible = !1),
            (ne.ladle.visible = !1),
            (ne.dough.visible = !1),
            (ne.spoon.visible = !0));
        }
        {
          t.warming = !0;
          let n = async (g) => {
              for (let b = 0; b < g; b++)
                (It(1 / 60), i.render(), await new Promise((B) => setTimeout(B, 0)));
            },
            p = (g) => i.camTo(g, 9, !0);
          (ct(0),
            (d.down = !1),
            $(1),
            p('play'),
            await n(2),
            $(2),
            p('play'),
            (t.ph = 'add'),
            (t.x.waitP = 0),
            ot('masala', null),
            (se.t = 1.1),
            await n(2),
            (se = null),
            (i.meat.visible = !0));
          for (let g = 0; g < O.n; g++) ((O.delay[g] = 0), (O.y[g] = 0.1));
          ((t.ph = 'cook'),
            (t.x.cookT = 0),
            await n(2),
            $(3),
            p('play'),
            (t.x.layer = 1),
            i.setRice(1, 1),
            i.dropFlakes(0, 1, 5),
            await n(2),
            (t.x.layer = 3),
            i.setRice(3, 1),
            ot('saffron', null),
            (se.t = 1.1),
            await n(2),
            (se = null),
            await n(1),
            $(4),
            p('seal'),
            (t.ph = 'seal'),
            (t.x.holding = !0),
            (t.x.p = 0.6),
            i.ropeG.setDrawRange(0, 1920),
            await n(2),
            (t.ph = 'dum'),
            (t.x.t = 1),
            (t.x.good = 0),
            (t.x.tot = 0),
            (t.x.pi = 0),
            (t.x.sealQ = 1),
            p('dum'),
            await n(2),
            $(5),
            p('reveal'),
            (t.ph = 'reveal'),
            (t.x.rt = 0.6),
            await n(2),
            (t.ph = 'tasting'),
            (t.x.tt = 1.2),
            (t.x.react = 1),
            p('taste'),
            await n(2),
            p('title'),
            (at.length = 0),
            (se = null),
            (t.warming = !1),
            (t.session = 0),
            (t.dishesPlayed = 0),
            (t.dish = o.unlocked > 1 && !o.stars[pa[o.unlocked - 1].id] ? o.unlocked - 1 : 0),
            (t.combo = 0),
            (t.shiftN = 0),
            (t.mode = 'title'),
            (t.step = 0),
            (t.ts = 1),
            (t.glow = 0),
            i.fx.clear(),
            i.camTo('title', 2.4, !0));
          // Gentle steam over the finished pot while the title waits.
          setInterval(() => t.mode === 'title' && !document.hidden && freshSteamBurst(5), 700);
        }
        w(0.92);
        let _e = jt(),
          Me = null;
        if (o.lastDay !== _e) {
          let n = new Date(Date.now() - 864e5),
            p = n.getFullYear() + '-' + (n.getMonth() + 1) + '-' + n.getDate();
          ((o.streak = o.lastDay === p ? Math.min(7, o.streak + 1) : 1), (o.lastDay = _e));
          let g = Feel.tuning().dailyStreakBonus * o.streak;
          ((o.coins += g), (Me = { n: o.streak, b: g }), M());
        }
        return (
          f.setCoins(o.coins, !0),
          f.setStep(0),
          f.dialShow(!1),
          f.actShow(!1),
          f.setRank(null),
          gt(!0),
          rt(!1),
          o.fps && f.fps(''),
          requestAnimationFrame(W),
          w(1),
          (t.pendToast = Me),
          Me && Ee(Qe, 1200),
          setTimeout(() => {
            r.renderMusic().then(() => {
              t.mode === 'title' && r.stems(0.5, 0, 0.3);
            });
          }, 1500),
          { G: t, W: i, U: f, A: r, startDish: ct, toTitle: gt }
        );
      }
      qt(Jt());
      var Ln = document.getElementById('ldF'),
        ua = document.getElementById('ldT'),
        Pn = document.getElementById('loader'),
        Bn = -1;
      function Za(e) {
        let a = Math.round(Math.max(0, Math.min(1, e)) * 100);
        a !== Bn &&
          ((Bn = a),
          Ln && (Ln.style.width = a + '%'),
          ua && (ua.textContent = D('loading') + ' ' + a + '%'));
      }
      Za(0.02);
      var Qa = null;
      function Dn() {
        return (
          Qa ||
            (Qa = Cn(Za)
              .then(
                (e) => (
                  Za(1),
                  setTimeout(() => {
                    (Pn.classList.add('off'),
                      setTimeout(() => {
                        Pn.style.display = 'none';
                      }, 650));
                  }, 120),
                  e
                )
              )
              .catch((e) => {
                ua && (ua.textContent = 'Error: ' + String((e && e.message) || e).slice(0, 80));
                try {
                  window.lib &&
                    window.lib.log &&
                    window.lib.log('boot-fail ' + ((e && e.stack) || e));
                } catch {}
                throw (console.error(e), e);
              })),
          Qa
        );
      }
      return Dn;

}
