# Worker brief: stuck joystick/camera fix (tap-lock, partial variant)

Bug: a joystick or camera-drag handler latches one pointer/touch id (`if (joyId !== null) return;`) and ignores every
new finger until that id lifts. The Astrocade Android app sometimes swallows the lift (pointerup/pointercancel/
touchend never arrive), so the stick or camera stays dead for the rest of the session.

Fix (smallest change, only this fix, nothing else in the game changes):
- On a new pointerdown/touchstart that lands on the SAME control, the new finger takes over: drop the
  "already latched -> return" guard for that control (reset the old drag state if the code needs it, e.g. stick
  origin). Do not touch other controls (buttons held by another finger must keep working: zones stay separate).
- If the game has no `blur` release for the control, add `addEventListener('blur', ...)` that clears it (like the
  game's own up handler). Pointer-capture games: also release on `lostpointercapture` if missing.
- Touch-event games (touches/identifier): same idea, a new touchstart on that control replaces the stored identifier.
- Leave a one-line English comment saying why. Never mention our workflow/tools in game code.
Reference done game: Toybox Town (index.html ~17543/17552, two guards removed).

Per game:
1. `list_my_games` already checked; game must show unpublished_edits:false (draft == live). If `list_game_files`
   shows unsaved_edits or a newer draft than live in `list_versions`, STOP that game and report it (do not overwrite).
2. `pull_game` (no sync_token). Write the files into scratch dir `<your scratch>/<slug>/` (big files: curl the
   file_downloads url within 15 min). Find the latch (file:line hints in /mnt/project-files/tap-lock/account-scan.md).
3. Copy the folder to `<slug>-orig`, patch the copy.
4. Audit both: `node /home/user/game-astrocade-ku/tools/touch-audit/audit.js <dir> <outdir> <plan.json>`
   plan: {"start":[[x,y,waitMs],...],"joy":[x,y,dx,dy],"cam":[x,y,dx,dy],"flow":[["label",x,y,waitMs],...]}
   (CSS px in the 360x780 view; first run with only "start" to see the screens: shots land in outdir, then
   `python3 /home/user/game-astrocade-ku/tools/touch-audit/sheet.py <outdir>` and Read sheet.jpg).
   Pass bar: original shows afterLostLift about idle (dead) for the latched control; patched shows afterLostLift
   close to freshDrag. Flow: tap every main HUD button reached in play (jump/attack/etc.) and confirm in the shots.
   No new errors vs original. Only include "joy"/"cam" for controls the game really has.
   Runs take ~1 min each (swiftshader); run orig and patched in parallel.
5. Apply the SAME edits to the server copy with `edit_game_file` (exact old_string, unique), then `save_edits`
   with change_summary "Joystick/camera no longer lock when a finger lift is lost" and a reason in your words.
   NEVER publish. NEVER set a thumbnail. Keep private games private.
6. Copy the patched audit's jpg shots + sheet.jpg + the audit JSON to /mnt/project-files/tap-lock/joystick/<slug>/.

Type 2 (added): audit also reports withHeldFinger (browser keeps an old finger down, new ones are isPrimary:false). Patched must show withHeldFinger close to freshDrag; the fix must not depend on isPrimary.

Report per game: title, game_version_id of the saved draft, file:line changed, audit numbers orig vs patched
(idle/freshDrag/afterLostLift per control), flow buttons checked, anything odd. If a game is not actually
affected (no latch on the joystick/camera), say so with the evidence and save nothing.
