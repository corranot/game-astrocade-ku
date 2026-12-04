# Kitty Winter Skate: guidance gaps

Draft 01M8YEF38YYGARMR5FEE698ZT9, code main @ 906b061. Gate: FAIL (stuckHint). Strong base: goal pill "Grab letter M"
with the MEOW tracker, a chevron trail and a "Letter M" tag on the goal `[SEEN: gate shot]`.

1. **P1: No stuck detector.** The trail and tag are permanent; a player who never touches the floating stick gets
   nothing new after 12 s `[SEEN: gate]`. The stick is invisible until touched, so a new player may not know where to
   drag. Add L1 (6-10 s: goal pill pops, a ghost stick ring pulses at the thumb spot), L2 (+6-10 s: animated thumb
   drags the ghost stick toward the goal, "Drag to skate"), L3 (+10-15 s: spotlight on the goal with one sentence);
   clear on the first drag.
2. **P1: A bail says only "Oops!".** `bail: 'Oops!'` `[CODE kws-strings.js]`. Say why and how ("Land straight: let go
   of the stick before you land"), and after 2-3 bails in a row offer an assist (auto-level landing for the next
   jump) (G3.1, G3.4).
3. **P2: Few surprise rewards.** Rare/bonus/golden appear in 3 code lines `[CODE]`: add a variable surprise every few
   minutes (golden letter, bonus coin line, rare gear drop) (G5.3) `[INFERRED]`.
4. **P2: Session-end tease.** Daily quests, vault and weekly rank exist; confirm the result/pause shows tomorrow's
   vault and the next zone unlock with progress (G5.2, G5.4) in the red team.
