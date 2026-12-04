# Cover title must carry the full game title, subtitle included

- **What broke:** batch 1 of the still-WebP cover rollout (4 Dec 2026) asked the thumbnail designer for only the part
  of the title before the colon. Five new covers (Splash Master #1, Blueprint Builder, Hero Bridge Royale,
  Tiptoe & Hatch, 3D Date Stylist) dropped the subtitle their old covers showed and were published that way.
- **Root cause:** the prompt template named a short title, and the designer also strips subtitles on its own when
  asked for a "huge, clean" title.
- **What worked:** prompts that spell the full title, main line plus a smaller subtitle banner, and say "so the full
  title reads exactly ...".
- **Rule:** the cover's title text equals the `list_my_games` title word for word, subtitle included; check it on the
  sheet before `set_thumbnail`. Guard: `docs/red-team-checklist.md` "Cover title == game title".
