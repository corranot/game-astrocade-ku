# Dish Stack Frenzy: door flicker, sudden blur, murky circles above panels (5 Dec 2026)

Owner, on her phone: "ada kedip2 z-fighting dibagian bawah tray yang ditengah bawah deket tombol upper tray", "yang
tiba2 suka ngeblur itu juga masalah", "saat panel terbuka, ada bulet2 gak jelas dibagian atas", and the whole game
must be very smooth on low-spec phones.

- **Z-fight root cause:** the dishwasher door's front lip ended exactly on the floor (y = 0) and its handle sat below
  the floor with its top on y = 0: same-facing coplanar faces under the rack, right above the Upper Tray button. A
  desktop GPU with a 24-bit depth buffer showed nothing; a phone GPU flickered. Earlier z-fight work (near/far,
  polygonOffset on bands) did not cover geometry that touches the floor.
- **Fix:** the lip runs 2 cm below the floor, the handle sits on the lip's face; a cabinet interior that shared its
  side planes is tucked in.
- **Guard:** `prototypes/dish-stack-frenzy/tests/coplanar.js` scans every camera-facing triangle in every kitchen, tray
  shut and open, and fails on a same-facing coplanar overlap over 0.01 m2 (it reported 0.12 on the old door).
- **Blur:** the 3D drew at DPR 1.5 on phones (softer than the native HUD), and the canvas buffer only followed window
  resize events; the app can resize the view without one, leaving a stretched buffer. Now: phones up to DPR 2 (MSAA
  off at 1.75+), a `ResizeObserver` on the game box, and a pixel-ratio check every half second.
- **Panel circles:** the HUD behind an open panel stayed at 40% opacity under the dim: round buttons and pills read as
  murky circles. Now opacity 0 (motes too).
- **Low-spec cost:** under an open panel the kitchen draws every other frame without a shadow pass; the low tier skips
  the additive light shaft.
- **Known trade-off:** the potato perf gate fails its drawing-buffer budget (1,123,200 px > 631,800) at DPR 2 and its
  software-GL frame gaps rise with it; the owner's phone play decides between sharpness and that budget.
