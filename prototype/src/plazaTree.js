import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createBranchGeometry } from './treeBranches.js';
import { canopyRadius, treeBase, treeTip } from './treeProfile.js';
import { plinthTop } from './placement.js';
import { centerpieceHeightScale, centerpieceWidthScale, firHeight } from './plazaPlacement.js';

export function seededRandom(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

export function lathe(profile, segments = 40) {
  return new T.LatheGeometry(profile.map(([radius, y]) => new T.Vector2(radius, y)), segments);
}

function mergeParts(parts) {
  const mesh = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return mesh;
}

export function createPlazaTree({ detail = 'centerpiece', snowPatches = 34 } = {}) {
  const base = .99;
  const scale = (firHeight - base) / (treeTip - treeBase);
  const heightScale = detail === 'centerpiece' ? centerpieceHeightScale : 1;
  const width = scale * (detail === 'centerpiece' ? centerpieceWidthScale : 1);
  const offset = plinthTop + (base - plinthTop - treeBase * scale) * heightScale;
  const foliage = createBranchGeometry(detail);
  foliage.scale(width, scale * heightScale, width).translate(0, offset, 0);

  const random = seededRandom(4142);
  const snowGeometry = new T.SphereGeometry(1, 12, 8);
  const dusting = [];
  // Low-profile snow patches sit on the outer branches without changing the
  // outline of the narrow original fir.
  const snowSpacing = 3.381 / Math.max(1, snowPatches - 1);
  for (let i = 0; i < snowPatches; i++) {
    const height = .95 + i * snowSpacing;
    const angle = i * 2.40;
    const radius = canopyRadius(height, angle);
    const patchRadius = radius * (detail === 'centerpiece' ? .93 : 1.04);
    const patch = snowGeometry.clone().scale(radius * .23, .035 + random() * .015, radius * .10);
    patch.rotateZ(-.53);
    patch.translate(patchRadius, height + .11, 0).rotateY(-angle);
    patch.scale(width, scale * heightScale, width).translate(0, offset, 0);
    dusting.push(patch);
  }
  snowGeometry.dispose();

  const trunk = lathe([[0, .25], [.53, .25], [.48, .32], [.35, .52], [.31, .84], [.26, 1.57], [.22, 2.10], [0, 2.11]], 36);
  trunk.scale(1, heightScale, 1).translate(0, plinthTop * (1 - heightScale), 0);
  return { foliage, snow: mergeParts(dusting), trunk };
}
