# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

Decoration catalog: keep four category tabs (트리, 조명, 창문, 선물), showing only the active category in one horizontally scrollable row of square cards, without category descriptions. Preserve the existing gold, pearl, and silver ball options. Decorations are placed by clicking their appropriate tree/window/floor surface; the topper replaces the existing star at the tree peak. On mobile, reserve a bottom row for the catalog so it never covers the 3D scene. Frame the tree, window and floor in the available scene area. While placing a decoration, show the selected item, placement guidance and cancel action in a compact bottom bar. Preserve the scene scale and positions on screen as the catalog opens and closes, revealing more floor while placing. Restore the active category and horizontal scroll position after placement or cancellation.

Catalog UI preference: omit the “장식 고르기” heading, the separate “접기” button, and the green placement CTA. Clicking a decoration card starts placement. Use matching rounded outer corners for the mobile catalog and placement bar, with the 3D floor extending beneath both. Keep the “따뜻한 불빛” control at the top of the scene on desktop and mobile, independently of the decoration catalog.

Lighting controls: keep a compact translucent bulb toggle and a 주변 밝기 slider at the top of the scene. The slider adjusts the room fill and main light from 0 to 100, with 70 preserving the default look. The bulb controls room lighting and keeps tree and decoration lights illuminated. Disable the slider while the room light is off and restore the selected value when it is turned back on.

Room lighting preference: use translucent surfaces on the desktop decoration panel and on the catalog tabs and cards. Use a solid background on the mobile catalog and placement bar so the floor pattern shows only outside their rounded corners. Use a near-black palette with readable light text when room lighting is off, and a light palette when it is on. Keep selection states visible in both.

Tree art direction: keep the reference's warm, detailed, soft and cute feel. Prefer rounded layered foliage and scattered delicate snow over sharp branch shapes or long white streaks; use warm, diffuse light and softly reflective ornaments.

Christmas room art direction: use a slightly angled miniature room with reddish brick, dark wood, warm amber lamps, plaid textiles, and a blue snowy night window. Keep props around the edges and base of the tree. Keep the working tree visible in full, with a translucent walnut catalog beside it on desktop and the separate bottom catalog on mobile.

Include a low brick fireplace under the window with a soft amber glow on the nearby floor. Keep the glow subtle with the room lights off and leave window and floor placement areas accessible.

Outside the window, use snow-covered mountain ridges and falling snow. Leave the ridges bare and keep the near and far layers responsive to camera angle.

Use diffuse warm lighting with restrained glow around the bulbs, candles, and hearth. Favor matte clay, visible walnut grain, woven fabrics, and soft ornament highlights for the miniature room.

Hang four cream-cuffed stockings on the left wall in this order: diagonal plaid, cream with colored dots, red with holly, and dark green.

Keep the room stylized like a handcrafted miniature. Use rounded, visibly layered tree foliage and softly rounded gift boxes. Keep wall and floor detail muted and let fabric patterns and warm, diffuse light carry the scene.

Keep the room fill subdued so corners and areas outside the local light pools read darker. Preserve soft transitions around the warmly lit tree, lamp and fireplace.

Use warm reddish-brown wood with soft, long grain, subtle plank seams, and a matte finish on the floor and furniture.

Use overlapping, downward-swept evergreen sprays with fine needle texture. Wrap the tree in a wide muted-gold garland with short hanging fringe.
