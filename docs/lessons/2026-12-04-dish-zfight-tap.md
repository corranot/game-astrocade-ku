# Dish Stack Frenzy: z-fighting, stack clipping, full-shape taps, fast taps (4 Dec 2026)

Owner words: "z-fighting, yang nembus, area tap barang full bentuk"; "tap super responsif di tap super fast, pemain
jago kesel kalo tap delay".

## What broke and why
- **Z-fighting.** Camera near plane 0.3 with the scene ~9 units away wasted depth precision (phone GPUs have 16-24 bit
  depth). The coloured rim band was a second lathe a hair off the body. Box panels shared faces: island panels with
  their side columns, the tub floor/ceiling strips with the tub walls, the upper-tray wires with the tray plate, the
  herb pot body top 5 mm under its rim. Stacked dishes sat on the exact plane of the tray pad and shelf.
- **Clipping.** Stack steps were set by eye: crystal glasses (0.40 step, 0.54 nest depth) and espresso cups (0.10 /
  0.06 alternating, 0.20 depth) went into the one below; cabinet piles sank 1.5 cm into the liner.
- **Tap area.** A 27 px circle around the dish centre: a tap on a plate's rim or a mug's handle missed.
- **Fast taps.** DOM buttons kept a 450 ms global time window from before the press counter existed, so two quick
  presses on different buttons (buy, buy) lost the second.

## Fix
- `fitCamera` sets near = 0.25 x camera distance, far = distance + 30; rim band material `polygonOffset` (-1, -4);
  boxes tucked 1 cm into each other and recessed 3 mm; objects rest 4 mm above floors.
- `STACK_DY` from each profile's nesting depth (crystal 0.56, espresso 0.21); unit test checks the cross-sections of
  every type at every stack step and pile step.
- `hitSlot` raycasts the instanced dish meshes (front-most rack dish wins), falling back to the radius in gaps.
- `onTap` drops the time window; the press counter alone keeps one action per press.

## Checks
- Unit test "a stacked dish never pokes through the one below it".
- In-page coplanar detector (visible overlapping triangles in one plane, ray-checked) over all 4 kitchens: 0 hits left
  except two 1 cm-apart wire/plate faces.
- Burst run: 10 taps at 10/s on rack dishes, every touch on a dish fired; rim taps 8/8 pick their own dish; a second
  finger acts while the first is held.
- Red-team checklist lines: no z-fighting, stacks never clip, full-shape instant taps.

## Also found this round
- Kitchens with an upper tray: with Drop hidden (empty stack), Upper Tray centred mid-screen and covered SHELF IT! at
  360 wide. `placeTray` now puts it on the free side when only one of the pair shows. Red-team line "Bottom bar in every
  state".

## Cover finding
- First CTR covers showed mixed-colour stacks; in the game a stack is always one dish type, so that misleads. The cover
  instruction now names one dish type for the stack, and covers are checked against the core rule, not only the look.
