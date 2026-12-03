# UI lint: holopop

1 distinct FAIL, 1 distinct WARN (72 findings over 24 language x size runs).

| Level | Rule | Element | Text | Detail | Langs | Sizes | Crop |
|---|---|---|---|---|---|---|---|
| FAIL | deadband | `screen` |  | whole screen is one flat colour rgb(29,11,63) | en id ar es fr vi hi bn | 360x640 360x780 412x915 | crops/01-deadband-en-360x780-start.jpg |
| WARN | coverage | `page` |  | no DOM or on-screen canvas text found: expose window.__uiBoxes() so drawn UI is checked | en id ar es fr vi hi bn | 360x640 360x780 412x915 |  |
