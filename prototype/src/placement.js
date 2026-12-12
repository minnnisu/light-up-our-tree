export { treeBase, treeTip, treeFootprint } from './treeProfile.js';
import { treeTip } from './treeProfile.js';

export const treeX = -.9;
export const topperCoordinates = [treeX, treeTip + .23, 0];
export const floorY = -.055;
export const floorBounds = { left: -4.5, right: 5, back: -1.5, front: 5 };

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
