# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Use “트리를 밝혀줘” as the browser tab title.

Cloudflare uses one public decorating room at `/tree`. Redirect the root and legacy room links there. Omit the live connection count, invitation copy button, “함께 꾸미기” button, and in-progress decoration save message from the room UI.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

Decoration catalog: use five category tabs in this order (볼, 오너먼트, 미니 상자, 양말, 선물), with 볼 selected by default, showing only the active category in one horizontally scrollable row of square cards, without category descriptions. Preserve the existing gold, pearl, and silver ball options. Show champagne gold, frost silver, rose gold, pearl ivory, and bronze luminous gift ribbons in the 선물 tab. Give them fabric-like diffused white light, wide metallic ribbons, and gentle light spill on the surface below. Preserve previously placed gift boxes and plush toys. Decorations are placed by clicking their appropriate tree or floor surface; the topper goes at the tree peak and replaces any previously placed topper. On mobile, reserve a bottom row for the catalog so it never covers the 3D scene. On mobile, open with a closer, lower view centered on the tree. Retain saved window decoration records and hide them in the scene. While placing a decoration, show the selected item, placement guidance and cancel action in a compact bottom bar. Preserve the scene scale and positions on screen as the catalog opens and closes, revealing more floor while placing. Restore the active category and horizontal scroll position after placement or cancellation.

Catalog UI preference: omit the “장식 고르기” heading, the separate “접기” button, and the green placement CTA. Clicking a decoration card starts placement. The star topper card places the star at the tree peak immediately. Use matching rounded outer corners for the mobile catalog and placement bar, with the 3D floor extending beneath both. Keep the “주변 밝기” control at the top of the scene on desktop and mobile, independently of the decoration catalog.

Lighting controls: use a brightness icon at the top of the scene to open and close the 주변 밝기 slider. It adjusts the room fill and main light from 0 to 100 and starts at the minimum of 0. A value of 70 preserves the original lighting intensity. Omit the room light switch.

Room UI typography: use Jua for rounded Korean lettering, with slightly larger labels on tabs and scene controls.

Cap the 3D rendering pixel ratio at 1.5 on mobile and 1.7 on desktop, using the device pixel ratio when it is lower. Enable bloom on desktop only, and lower the mobile scene pixel ratio if frame rates remain low.

Ornament selection: make the delete action easy to read over the scene. Use an opaque deep red button with a white text-only label and a touch target at least 44px wide and tall.

Room UI palette: use the catalog palette defined in `src/styles.css` on desktop and mobile. The catalog panel, brightness control, and UI visibility button share a forest green background, warm gold border, and cream text. Use warm gold for the brightness slider accent. The tab strip is darker green, active tabs and selected cards use lighter green, and card labels use cream with pale green details. Show selection without a border and retain the keyboard focus outline. Use translucent warm cream surfaces with dark brown text and backdrop blur for the placement bar and sharing controls.

Mobile viewport: extend the 3D room to the viewport edges, keep interactive controls inside the device safe areas, and use a deep evening violet for the browser tint and page background. Frame the tree and the three snowmen beside the rear mini firs together in the default view.

Room view: provide a UI 숨기기 button that hides the decoration and brightness controls while keeping the current camera framing and orbit controls. Leave a compact UI 보이기 button to restore the controls, and support Escape as a keyboard shortcut. Use overlapping panels with a downward chevron to hide the UI and an upward chevron to restore it. Entering this view cancels an active placement.

Graphics art direction: use the December 13 outdoor village concept image. Center a broad snow-covered fir on a circular stone plinth. Frame the stone square with snow-dusted mini firs wrapped in warm-white bulbs under a deep blue winter night sky with small stars and no clouds. Use soft silhouettes, matte surfaces and warm pools of light.

Give the stone paving a soft warm glow that fades inward from the mini firs and preserves the tile texture. Scatter bright warm-white bulbs irregularly across the paved area and set them flush into the tiles.

Use the same low warm light around the main tree to illuminate its lower branches, snowy plinth, and nearby paving without visible light fixtures.

Use a central plinth 30% wider than the original, at the same height. Keep the two front warm lights positioned to illuminate gifts at minimum room brightness, with subdued intensity around the plinth so nearby gifts do not dominate the scene. Give floor gifts a soft contact shadow sized to their footprint on both the plinth and paving.

Frame the default view with low, asymmetrical snow mounds behind the snowmen and outside the paving. Keep the tree silhouette clear and the front paving open.

Tree art direction: use overlapping rows of rounded boughs with snow and a visible, broad trunk. Each room starts with small warm-white bulbs scattered at irregular intervals across all sides of the tree canopy. Keep them close to the foliage with no visible connecting cable. Start with the tree and plinth clear of default ornaments, a topper, and gifts. Older saved LED records do not add lights. Display saved tree items against the visible bough or snow surface, and keep floor ornaments on the accessible paving. Allow new gifts only on the exposed stone top of the plinth. Keep previously placed paving gifts at their stored positions.

Render tree ornaments and the topper at 120% of their model size by default. Use larger catalog-defined sizes for the Snow Pearl, Glitter Gold, and Champagne Ribbon ornaments in both preview and placement.
Vary each tree ornament's size by up to 18% around its catalog size using its saved anchor so the preview, shared clients, and reloads agree.

Keep the wish ornament's white disc at its current model radius of 0.25. Improve lettering legibility within the existing disc dimensions. The printed 3D face should respond to the plaza lighting.
Keep the wish ornament's emissive intensities at 0.75 for the white disc and 0.60 for the printed face.

Use champagne gold and silver as the tree ornament palette. Give the ornaments reflective finishes, with fine glitter on the gold and silver glitter balls. Keep their colors visible against the dark tree at the default brightness.

Give the snowmen simple rounded brimmed hats and solid scarves. Use forest green and red for the tallest, red and ivory for the medium one, and ivory and forest green for the smallest.

Allow unrestricted horizontal orbit around the tree. Continue paving, softly rounded mountain silhouettes and tapered firs with sparse snow around all sides of the plaza. Keep surrounding firs and their branches clear of the paving. Space eight lit mini firs evenly on the snowy border, with their branches outside the paving. Place the three snowmen by the two mini firs visible beside the tree in the default view. Randomly assign one fir a pair of snowmen and the other a single snowman. Keep the assignment consistent across visits. Keep the igloos visible from the side or rear. Pair each of the two smaller igloos with a small snowman on the snowy border, one at the right rear of the default view and one on the opposite edge from the rear mini firs. Point both entrances toward the plaza. Keep the plaza free of cottages, shops, benches, fences, and freestanding ground-level lanterns. Fade nearby scenery when it blocks the decorating view.
