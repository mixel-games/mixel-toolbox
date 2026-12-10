# `@mixel/live2d-player`

Lightweight, zero-React, zero-Cubism-SDK WebGL2 2.5D anime character player (MIT).

- **Plays everything on one API**: `.mixel2d.zip`, `.livliv` (`livliv-model` v4/v3 read-only), LobeHub `manifest.json`, `komarig/v1`, `langcore` `rig.json`, and 1–3 image PNGTubers.
- **Feels alive out of the box**: `Attend` cursor follow, 3-phase eyelid-curtain blinking with Stencil iris, organic breathing, Physics3 hair & ribbon chains, squishy cheek pinching (`shy → jitome → puffed`), and live projected attachment anchors (`getAnchors()`).
- **Zero-Cubism notice**: Built on Mixel's own MIT WebGL2 engine. Not affiliated with Live2D Inc.

## Quick Start

```ts
import { createPlayer } from '@mixel/live2d-player';

const player = createPlayer(document.querySelector('canvas')!);
await player.load('https://mixel.games/toolbox/live2d-studio/models/mixel-chan.mixel2d.zip');

player.setExpression('happy');
player.playMotion('greet_bow');
player.setVowel('A', 0.85);
```

### PNGTuber (2-Image) Mode

```ts
player.loadPngTuber({
  name: 'My Mascot',
  idleUrl: '/idle.png',
  talkUrl: '/talk.png',
  blinkUrl: '/blink.png',
});
```

### Live Attachment Anchors (Speech Bubbles / Stickers / Accessories)

```ts
const anchors = player.getAnchors(); // { head_top, temple_l, temple_r, cheek_l, cheek_r, eyes, brow_center }
```
