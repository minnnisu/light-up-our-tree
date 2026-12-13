import { MathUtils, Vector3 } from 'three';
import {
  floorBounds, floorY, topperCoordinates, treeBase, treeFootprint, treeTip, treeX, windowOpening,
} from './placement.js';
import { canopyRadius } from './treeProfile.js';

// The worker and the indoor client both use the original coordinate space.
export const plazaLayoutScale = 1.12;
export const firHeight = 7.58;
export const centerpieceHeightScale = 1.30;
export const centerpieceWidthScale = 1.12;
export const plinthTop = .34;
export const plazaCanopy = {
  bottom: plinthTop + (.99 - plinthTop) * centerpieceHeightScale,
  top: plinthTop + (firHeight - plinthTop) * centerpieceHeightScale,
  radius: 3.25 * centerpieceWidthScale,
};
export const plazaShop = { x: 6.76 * plazaLayoutScale, z: -5.35 * plazaLayoutScale };
export const plazaWindow = {
  left: plazaShop.x - 1.30,
  right: plazaShop.x + 1.30,
  bottom: 1.1,
  top: 2.84,
  z: plazaShop.z + 1.42,
};
const plazaFloorScale = 2.13;
const plinthClearance = treeFootprint * plazaFloorScale;
const treeHeight = treeTip - treeBase;
const rightFloorEdge = 7.9;

function remap(value, fromLow, fromHigh, toLow, toHigh) {
  return MathUtils.lerp(toLow, toHigh, MathUtils.inverseLerp(fromLow, fromHigh, value));
}

function floorXToPlaza(x) {
  const offset = x - treeX;
  return offset <= treeFootprint ? offset * plazaFloorScale
    : remap(offset, treeFootprint, floorBounds.right - treeX, plinthClearance, rightFloorEdge);
}

function floorXToStored(x) {
  return treeX + (x <= plinthClearance ? x / plazaFloorScale
    : remap(x, plinthClearance, rightFloorEdge, treeFootprint, floorBounds.right - treeX));
}

// Re-encoding an existing anchor can introduce fractional floating-point
// differences. Snap before raycasting so shared clients choose the same bough.
function stableCoordinate(value) {
  return Math.round(value * 1e6) / 1e6;
}

function mapWindow(point, from, to) {
  return new Vector3(
    remap(point.x, from.left, from.right, to.left, to.right),
    remap(point.y, from.bottom, from.top, to.bottom, to.top),
    to.z,
  );
}

export function plazaPosition(item, stored, surfaceAt) {
  switch (item.target) {
    case 'topper':
      return new Vector3(0, plazaCanopy.top + .27, 0);
    case 'tree': {
      const turn = MathUtils.euclideanModulo(Math.atan2(stored.z, stored.x - treeX) / (2 * Math.PI), 1);
      const angle = (stableCoordinate(turn) % 1) * 2 * Math.PI;
      const fraction = MathUtils.clamp((stored.y - treeBase) / treeHeight, 0, 1);
      const height = MathUtils.lerp(plazaCanopy.bottom + .01, plazaCanopy.top - .07, fraction);
      return surfaceAt(stableCoordinate(height), angle, item.treeClearance ?? .10);
    }
    case 'window':
      return mapWindow(stored, windowOpening, plazaWindow);
    case 'floor':
      return new Vector3(floorXToPlaza(stored.x), 0, stored.z * plazaFloorScale);
  }
}

export function storedPosition(item, point) {
  switch (item.target) {
    case 'topper':
      return new Vector3(...topperCoordinates);
    case 'tree': {
      const angle = Math.atan2(point.z, point.x);
      const height = remap(point.y, plazaCanopy.bottom + .01, plazaCanopy.top - .07, treeBase, treeTip);
      // The original client uses the radial distance to put an ornament near
      // its canopy. Keep that client usable with new placements as well.
      const radius = MathUtils.clamp(canopyRadius(height, angle) + (item.treeClearance ?? .10),
        .08, treeFootprint + .2);
      return new Vector3(treeX + Math.cos(angle) * radius, height,
        Math.sin(angle) * radius);
    }
    case 'window':
      return mapWindow(point, plazaWindow, windowOpening);
    case 'floor':
      return new Vector3(floorXToStored(point.x), floorY, point.z / plazaFloorScale);
  }
}

export function isPlazaFloor(point) {
  const x = floorXToStored(point.x);
  const z = point.z / plazaFloorScale;
  return x >= floorBounds.left && x <= floorBounds.right && z >= floorBounds.back
    && z <= floorBounds.front && Math.hypot(point.x, point.z) > plinthClearance;
}
