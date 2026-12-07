# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Use “트리를 밝혀줘” as the browser tab title.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

Decoration catalog: keep four category tabs (트리, 조명, 창문, 선물), showing only the active category in one horizontally scrollable row of square cards, without category descriptions. Preserve the existing gold, pearl, and silver ball options. Decorations are placed by clicking their appropriate tree/window/floor surface; the topper replaces the existing star at the tree peak. On mobile, reserve a bottom row for the catalog so it never covers the 3D scene. On mobile, open with a closer, lower view centered on the tree, with the sofa and window partially visible at the sides. While placing a decoration, show the selected item, placement guidance and cancel action in a compact bottom bar. Preserve the scene scale and positions on screen as the catalog opens and closes, revealing more floor while placing. Restore the active category and horizontal scroll position after placement or cancellation.

Catalog UI preference: omit the “장식 고르기” heading, the separate “접기” button, and the green placement CTA. Clicking a decoration card starts placement. Use matching rounded outer corners for the mobile catalog and placement bar, with the 3D floor extending beneath both. Keep the “주변 밝기” control at the top of the scene on desktop and mobile, independently of the decoration catalog.

Lighting controls: keep the 주변 밝기 slider at the top of the scene. It adjusts the room fill and main light from 0 to 100 and starts at 30. A value of 70 preserves the original lighting intensity. Omit the room light switch.

Room UI typography: use Jua for rounded Korean lettering, with slightly larger labels on tabs and scene controls.

Room UI palette: use a slightly darker warm cream with dark brown text for readability. Use translucent surfaces on the decoration panel, placement bar, and scene controls on desktop and mobile. Blur the scene behind these surfaces to keep labels readable. Use light warm brown for the brightness slider and the fill of selected catalog tabs and cards. Show selection without a border and retain the keyboard focus outline.

Mobile viewport: extend the 3D room to the viewport edges, keep interactive controls inside the device safe areas, and use a dark room brown for the browser tint and page background.

Room view: provide a UI 숨기기 button that hides the decoration and brightness controls while keeping the current camera framing and orbit controls. Leave a compact UI 보이기 button to restore the controls, and support Escape as a keyboard shortcut. Entering this view cancels an active placement.

Graphics art direction: follow the December 2026 graphics brief. Build an original, warm miniature room inspired by the rounded silhouettes and readable proportions of Animal Crossing: New Horizons. Use a cream inventory, matte pale timber, soft green foliage, and restrained gold and cranberry accents. Use a wide, softly lit view from roughly 30–40 degrees above the room.

Tree art direction: use full, overlapping branches in deep forest and olive greens, with downward-sweeping needle tips visible from the front and at an angle without decorations or tree lighting. Keep a continuous taper toward the crown. Default decorations are large gold and white snowflakes, softly glowing vertical icicles, warm bulbs, and a bright eight-point star. Offer glowing snowflakes and icicles in the tree catalog. Keep both the default and newly placed tree snowflakes lit. Wrap the tree with a default gold garland with a gently curved band, rounded short fringe, and a soft finish. Omit it and curtain lights from the catalog. Use 80% of the original model size for ball ornaments and pinecones. Give ball ornaments a softly glossy finish with visible highlights. Offer a mini gift box and a stocking as hanging tree ornaments. Omit the standalone ribbon. Attach decorations to the visible foliage surface.

Keep the low brick fireplace, four cream-cuffed stockings (diagonal plaid, cream with colored dots, red with holly, dark green), and the blue snowy night window. Keep the compact window and the enlarged low fireplace centered beneath it. Keep the bare mountain ridges responsive to the camera angle. Let the fireplace, lamp, and candles warm nearby surfaces gently. Use quiet wood grain and woven fabric details so the main shapes read first.

Wall finish: use muted warm brown brick with beige mortar and staggered courses at the same scale on both walls.
Floor finish: use dark reddish-brown wood planks with subtle grain.
Place a two-seat sofa in pale woven upholstery beneath the stockings on the left wall, with softly rounded arms and a brass floor lamp beside it. Dress the sofa with two cushions in cranberry and forest green.
Window trim: use warm cream. Fireplace finish: use terracotta brick with a dark wood mantel and a muted stone hearth.
Give the firebox depth, with low flames and glowing embers behind a dark grate. Keep the warm light close to the hearth and masonry, with gentle flicker.
Set a softly lit snow globe with a miniature winter cabin and an open wooden music box with brass details on the mantel.

Gift art direction: cluster different parcel sizes and silhouettes beneath the tree. Use red, forest green, and warm ivory wrapping with dots, plaid, or stripes and contrasting ribbon.
Place a low pale-wood oval table and two round timber stools on the open floor in front of the tree. Keep the tabletop clear.

Stylized 3D direction: apply warm miniature styling to the whole room and its controls. Keep the tree's overlapping, downward-sweeping needles. Soften the foliage silhouette and shading, use plump rounded furniture and gift shapes, and keep material textures subdued. Pair translucent cream controls with light warm brown selection and dark brown focus outlines.
