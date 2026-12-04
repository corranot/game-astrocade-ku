# Dish lite tiers draw with Lambert twins; PBR returns only after an off-thread compile

- **What broke:** Dish Stack Frenzy's potato cold load reached interactive in 4.3-5.4 s (limit 5.0): software GL spent
  about 0.9 s building 29 shader programs at boot, 13 of them PBR.
- **What worked:** lite tiers (DPR <= low, boot included) twin every Standard/Physical material to Lambert (copy
  colours, maps, vertex and instance colours, flags, hooks; drop the STANDARD/PHYSICAL defines, per the Kitty lesson;
  metal twins get a darker colour so steel and gold do not wash out pale). Holder fields point at the twin so set swaps
  and pulses keep working, and a new kitchen joins the current tier.
- **Never a mid-play compile:** climbing out of the lite tiers swaps back to PBR only after `compileAsync` of stand-in
  meshes with the PBR materials has finished under `KHR_parallel_shader_compile`; a GPU without it keeps the Lambert
  look.
- **Rule:** a cheaper tier's shaders must not cost a hitch when the game leaves that tier; build the next tier's
  programs off the main thread first, or stay.
