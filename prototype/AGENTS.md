# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

Decoration catalog: keep four category tabs (트리, 조명, 창문, 선물), showing only the active category in one horizontally scrollable row of square cards, without category descriptions. Preserve the existing gold, pearl, and silver ball options. Decorations are placed by clicking their appropriate tree/window/floor surface; the topper replaces the existing star at the tree peak. On mobile, reserve a bottom row for the catalog so it never covers the 3D scene. On mobile, open with a closer, lower view centered on the tree, with the sofa and window partially visible at the sides. While placing a decoration, show the selected item, placement guidance and cancel action in a compact bottom bar. Preserve the scene scale and positions on screen as the catalog opens and closes, revealing more floor while placing. Restore the active category and horizontal scroll position after placement or cancellation.

Catalog UI preference: omit the “장식 고르기” heading, the separate “접기” button, and the green placement CTA. Clicking a decoration card starts placement. Use matching rounded outer corners for the mobile catalog and placement bar, with the 3D floor extending beneath both. Keep the “따뜻한 불빛” control at the top of the scene on desktop and mobile, independently of the decoration catalog.

Lighting controls: keep a compact translucent bulb toggle and a 주변 밝기 slider at the top of the scene. The slider adjusts the room fill and main light from 0 to 100 and starts at 30. A value of 70 preserves the original lighting intensity. The bulb controls room lighting and keeps tree and decoration lights illuminated. Disable the slider while the room light is off and restore the selected value when it is turned back on.

Room lighting preference: use translucent surfaces on the desktop decoration panel and on the catalog tabs and cards. Use a solid background on the mobile catalog and placement bar so the floor pattern shows only outside their rounded corners. Use a near-black palette with readable light text when room lighting is off, and a light palette when it is on. Keep selection states visible in both.

Graphics art direction: follow the December 2026 graphics brief. Build an original, warm miniature room inspired by the rounded silhouettes and readable proportions of Animal Crossing: New Horizons. Use a cream inventory, matte pale timber, soft green foliage, and restrained gold and cranberry accents. Use a wide, softly lit view from roughly 30–40 degrees above the room.

Tree art direction: use full, overlapping branches in deep forest and olive greens, with downward-sweeping needle tips visible from the front and at an angle without decorations or tree lighting. Keep a continuous taper toward the crown. Default decorations are large gold and white snowflakes, softly glowing vertical icicles, warm bulbs, and a bright eight-point star. Keep the gold garland available in the catalog. Attach decorations to the visible foliage surface.

Keep the low brick fireplace, four cream-cuffed stockings (diagonal plaid, cream with colored dots, red with holly, dark green), and the blue snowy night window. Keep the compact window and the enlarged low fireplace centered beneath it. Keep the bare mountain ridges responsive to the camera angle. Let the fireplace, lamp, and candles warm nearby surfaces gently. Use quiet wood grain and woven fabric details so the main shapes read first.

Wall finish: use muted warm brown brick with beige mortar and staggered courses at the same scale on both walls.
Floor finish: use dark reddish-brown wood planks with subtle grain.
Place a two-seat sofa in pale woven upholstery beneath the stockings on the left wall, with softly rounded arms and a brass floor lamp beside it. Dress the sofa with two cushions in cranberry and forest green.
Window trim: use warm cream. Fireplace finish: use terracotta brick with a dark wood mantel and a muted stone hearth.
Give the firebox depth, with low flames and glowing embers behind a dark grate. Keep the warm light close to the hearth and masonry, with gentle flicker.
Set a softly lit snow globe with a miniature winter cabin and an open wooden music box with brass details on the mantel.

Gift art direction: cluster different parcel sizes and silhouettes beneath the tree. Use red, forest green, and warm ivory wrapping with dots, plaid, or stripes and contrasting ribbon.
Place a low pale-wood oval table and two round timber stools on the open floor in front of the tree. Keep the tabletop clear.
