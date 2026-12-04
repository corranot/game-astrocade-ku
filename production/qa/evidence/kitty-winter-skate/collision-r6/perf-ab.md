# Kitty collision/visibility round: same-period potato A/B (commit c4739cb vs main)

| run | title ms | first frame ms | TTI ms | reference play p50 ms (healthy 8) |
|---|---|---|---|---|
| old-1 | 448 | 4397 | 7810 | 14.7/13.1 |
| new-1 | 496 | 4127 | 7573 | 13.4/16.3 |
| old-2 | 596 | 4373 | 8534 | 11.1/14.6 |
| new-2 | 552 | 5470 | 9052 | 9.9/12.2 |

Host noisy all four runs (reference 9.9-16.3 ms): play budgets NOT ASSESSED. Cold load new vs old within noise (7.6/9.1 vs 7.8/8.5 s): no regression from the solids or the see-through shader.
