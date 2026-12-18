import { MathUtils, Raycaster, Vector3 } from 'three';
import {
  floorBounds, floorY, isPlinthGiftPosition, plinthTop, plinthWidthScale,
  topperCoordinates, treeBase, treeFootprint, treeTip, treeX, windowOpening,
} from './placement.js';
import { canopyRadius } from './treeProfile.js';

// The worker and the indoor client both use the original coordinate space.
export const plazaLayoutScale = 1.12;
export const firHeight = 7.58;
export const centerpieceHeightScale = 1.30;
export const centerpieceWidthScale = 1.12;
// The outer corners of the rim blocks extend past the circular stone body.
export const plinthRadius = Math.hypot(3.03 + .36 / 2, .55 / 2) * plinthWidthScale;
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
const floorMappingBreak = treeFootprint * plazaFloorScale;
const plinthClearance = plinthRadius + .15;
const treeHeight = treeTip - treeBase;
const rightFloorEdge = 7.9;

function remap(value, fromLow, fromHigh, toLow, toHigh) {
  return MathUtils.lerp(toLow, toHigh, MathUtils.inverseLerp(fromLow, fromHigh, value));
}

function floorXToPlaza(x) {
  const offset = x - treeX;
  return offset <= treeFootprint ? offset * plazaFloorScale
    : remap(offset, treeFootprint, floorBounds.right - treeX, floorMappingBreak, rightFloorEdge);
}

function floorXToStored(x) {
  return treeX + (x <= floorMappingBreak ? x / plazaFloorScale
    : remap(x, floorMappingBreak, rightFloorEdge, treeFootprint, floorBounds.right - treeX));
}

// Re-encoding an existing anchor can introduce fractional floating-point
// differences. Snap before raycasting so shared clients choose the same bough.
function stableCoordinate(value) {
  return Math.round(value * 1e6) / 1e6;
}

function plazaTreeHeight(stored) {
  const fraction = MathUtils.clamp((stored.y - treeBase) / treeHeight, 0, 1);
  return MathUtils.lerp(plazaCanopy.bottom + .01, plazaCanopy.top - .07, fraction);
}

function canopyOuterRadius(foliage) {
  const ray = new Raycaster();
  const outward = new Vector3();
  const hits = [];
  const start = plazaCanopy.radius + .9;
  for (const mesh of foliage) mesh.updateWorldMatrix(true, false);
  return (height, angle) => {
    outward.set(Math.cos(angle), 0, Math.sin(angle));
    ray.ray.origin.copy(outward).multiplyScalar(start).setY(height);
    ray.ray.direction.copy(outward).negate();
    hits.length = 0;
    ray.intersectObjects(foliage, false, hits);
    return hits.length ? start - hits[0].distance : undefined;
  };
}

export function treeLightPositions(foliage) {
  const radiusAt = canopyOuterRadius(foliage);
  const positions = [];
  const bulbCount = 650;
  const minSpacingSquared = .14 ** 2;
  let seed = 2026;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  }

  // The lower crown has more surface area. Sample it more densely without
  // aligning bulbs in rows, and keep the same layout across reloads.
  for (let attempt = 0; attempt < bulbCount * 4 && positions.length < bulbCount; attempt++) {
    const angle = random() * Math.PI * 2;
    const height = MathUtils.lerp(plazaCanopy.top - .22, plazaCanopy.bottom + .26, Math.sqrt(random()));
    const radius = radiusAt(height, angle);
    if (radius === undefined) continue;

    const distance = radius + .025;
    const point = new Vector3(Math.cos(angle) * distance, height, Math.sin(angle) * distance);
    if (positions.every(other => point.distanceToSquared(other) >= minSpacingSquared)) positions.push(point);
  }
  return positions;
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
      const height = plazaTreeHeight(stored);
      return surfaceAt(stableCoordinate(height), angle, item.treeClearance ?? .10);
    }
    case 'window':
      return mapWindow(stored, windowOpening, plazaWindow);
    case 'floor': {
      if (isPlinthGiftPosition(item, stored.x, stored.y, stored.z)) {
        return new Vector3(stored.x, plinthTop, stored.z);
      }
      const point = new Vector3(floorXToPlaza(stored.x), 0, stored.z * plazaFloorScale);
      const distance = point.length();
      // Keep existing gifts visible where the wider base now overlaps their anchors.
      if (distance === 0) point.z = plinthClearance + .01;
      else if (distance <= plinthClearance) point.setLength(plinthClearance + .01);
      return point;
    }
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
      if (isPlinthGiftPosition(item, point.x, point.y, point.z)) {
        return new Vector3(point.x, plinthTop, point.z);
      }
      return new Vector3(floorXToStored(point.x), floorY, point.z / plazaFloorScale);
  }
}

export function isPlazaFloor(point) {
  const x = floorXToStored(point.x);
  const z = point.z / plazaFloorScale;
  return x >= floorBounds.left && x <= floorBounds.right && z >= floorBounds.back
    && z <= floorBounds.front && Math.hypot(point.x, point.z) > plinthClearance;
}
