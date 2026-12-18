export { treeBase, treeTip, treeFootprint } from './treeProfile.js';
import { treeTip } from './treeProfile.js';

export const treeX = -.9;
export const topperCoordinates = [treeX, treeTip + .23, 0];
export const floorY = -.055;
export const floorBounds = { left: -4.5, right: 5, back: -1.5, front: 5 };

export const plinthTop = .34;
export const plinthWidthScale = 1.30;
export const plinthStoneRadius = 3.05;

// Raised gifts store plaza coordinates. Legacy paving anchors still use floorY.
export function isPlinthGiftPosition(item, x, y, z) {
  const radius = Math.hypot(x, z);
  return item.category === 'gifts' && Math.abs(y - plinthTop) < .001
    && radius >= .65 && radius <= plinthStoneRadius * plinthWidthScale;
}

export const windowCenter = { x: 1.1, y: 3.37 };
export const windowScale = .8;
export const glassWidth = 4.84;
export const glassHeight = 4.46;

export const windowOpening = {
  left: windowCenter.x - glassWidth * windowScale / 2,
  right: windowCenter.x + glassWidth * windowScale / 2,
  bottom: windowCenter.y - glassHeight * windowScale / 2,
  top: windowCenter.y + glassHeight * windowScale / 2,
  z: -2.12,
};
