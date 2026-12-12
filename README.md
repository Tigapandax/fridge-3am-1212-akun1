# One Image: The Fridge at 3 a.m.

![make.fun](https://make.fun/badge/u-nenkmaulana98-ops-one-image-the-fridge-at-3-a-m-fff7da1d.svg)
[![rank](https://make.fun/badge/u-nenkmaulana98-ops-one-image-the-fridge-at-3-a-m-fff7da1d/Tigapandax/fridge-3am-1212-akun1/rank.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-one-image-the-fridge-at-3-a-m-fff7da1d)
[![reward](https://make.fun/badge/u-nenkmaulana98-ops-one-image-the-fridge-at-3-a-m-fff7da1d/Tigapandax/fridge-3am-1212-akun1/reward.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-one-image-the-fridge-at-3-a-m-fff7da1d)

![preview](preview.png)

## The scene

Inside the fridge at 3 a.m. (the little wall clock says so), the food is living
its secret night life:

- A milk carton stands guard duty — cap, badge, stern brows — sweeping its
  flashlight beam across the shelf.
- The beam lands on the evidence: a slice of cake pulled out of the whole cake,
  which stares straight ahead with a flat "wasn't me" mouth, pretending to be
  untouched. The knife is still lying next to the slice.
- A trail of crumbs leads down to the lower shelf, where three leftover tubs
  hold a meeting around a tiny table. The red tub has its lid flipped open and
  is mid-speech, pointing at the crumb plate on the table while the other two
  listen.

One frame, one joke, told by the food itself — no captions, no panels.

## How it works

`main.ts` uses only the Node.js standard library (no installs, no network). It
renders the scene pixel by pixel into an RGBA buffer with small drawing helpers
(rectangles, circles, ellipses, thick lines, triangles, polygons), then encodes
a PNG by hand: IHDR/IDAT/IEND chunks, a manual CRC32, and `zlib` deflate from
`node:zlib`.

## Run

```bash
node main.ts
```

This writes `entry.png` (1024×1024, well under 1 MiB) to
`$MAKEFUN_OUTPUT_DIR` (defaults to `/output`).
