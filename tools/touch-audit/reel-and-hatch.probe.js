// Audit-only entry for Reel & Hatch: the real entry plus window.__rh(), which resolves the game's own module
// instances so the touch audit can read state. Built into a temp copy by reel-and-hatch.sh; never uploaded.
import '../../prototypes/reel-and-hatch/src/game.entry.js';
window.__rh = async () => {
  const [core, play, fish, shop, boot, ftue, chase, intro, cut, roll, dream] = await Promise.all([
    import('../../prototypes/reel-and-hatch/js/00_core.js'), import('../../prototypes/reel-and-hatch/js/70_play.js'),
    import('../../prototypes/reel-and-hatch/js/50_fish.js'), import('../../prototypes/reel-and-hatch/js/65_shop.js'),
    import('../../prototypes/reel-and-hatch/js/90_boot.js'), import('../../prototypes/reel-and-hatch/js/82_ftue.js'),
    import('../../prototypes/reel-and-hatch/js/55_chase.js'), import('../../prototypes/reel-and-hatch/js/78a_intro.js'),
    import('../../prototypes/reel-and-hatch/js/78_cut.js'), import('../../prototypes/reel-and-hatch/js/86_roll.js'),
    import('../../prototypes/reel-and-hatch/js/87_dream.js')]);
  return (window.__RH = { core, play, fish, shop, boot, ftue, chase, intro, cut, roll, dream });
};
