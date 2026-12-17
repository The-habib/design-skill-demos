# DECISIONS.md — Tidal Lantern Pier (`10-pixelcore`)

1. **Subject & Mood:** A twilight coastal stone jetty and harbor breakwater under cool slate moonlight (`keyLight` azimuth `106°`, elevation `58°`), cut by warm amber pier lanterns (`#ffaa52`) reflecting across a rain-slicked tidal puddle inlay.
2. **Palette Architecture (`palette: 'lantern-pier'`):**
   - `SLATE` (20-step marine blue-slate ramp) for basalt sea stacks, masonry jetty, and wet pier slabs.
   - `RUST` (10-step oxidized iron & soaked timber ramp) for harbor crates, wharf pilings, and crane spars.
   - `AMBER` (5-step sodium lamp glow ramp) for emitters, lantern spill, and hero oilskin scarf.
   - `SLATE_LIT`: Pre-mixed light steps via `mixRamps` up to `LAMP_POWER * 1.5` so lamp pools shift smoothly into warm stone without quantization rings.
3. **Depth Stack & Separation (`layerStack`):**
   - `far` (`z = 0.92`): Basalt sea stacks + distant harbor lighthouse spire under cloud-drift wisps.
   - `mid` (`z = 0.78`): Pier timber pilings, breakwater bulkhead, and swinging harbor semaphore crane arm (`createPart`).
   - `surface` (`z = 0.50`): Walkable masonry jetty (`occ: 255`), arched seawall sluice backdrop (`occ: 0`), `OCC_CAST` timber crates, pin-hinged canvas banner (`createWarp`), reeds (`createBlades`), hanging storm lantern (`createHanger`), fixed beacon lamp (`createLamp`), and rippled puddle reflection strip (`createReflection`).
   - `fore` (`near: 1`): Stepped foreground basalt corner sills (`unlit: true`) clear of the patrol lane.
4. **Runtime Note (Android Termux):** Built against upstream `pixelcore` WebGL2 engine (`640×360` integer-scaled viewport). Requires a WebGL2-capable browser served over HTTP (`python3 -m http.server`).
