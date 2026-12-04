**An animated WebP cover never animates when Astrocade hosts it under /assets/images/** (thumbnail thread, 4 Dec 2026).
    *Broke:* the owner asked for animated WebP covers on every game; the MCP cover route always lands at
    `/assets/images/thumbnail_<uuid>.webp`, and the web card plays a `.webp` only outside `/assets/images/`
    (live chunk `12m5940c_ay_-.js`). An animated WebP reference upload is refused (`invalid_request`).
    *Worked:* checking the live card rule and one cheap generate_thumbnail test before making 42 covers.
    *Guard:* red-team checklist line "Animated cover". *Rule:* before promising an animated cover, check the final
    `thumbnailUrl` against the card rule; report: `production/market/2026-12-04T1050-animated-webp-cover-check/`.
