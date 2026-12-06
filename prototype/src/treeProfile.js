export const treeBase = .53;
export const treeTip = 4.88;
export const treeFootprint = 1.84;

const lowestBranches = .75;
const widestRadius = 1.64;

export function canopyRadius(height, angle) {
  const y = Math.max(treeBase, Math.min(treeTip, height));
  const heightFraction = Math.max(0, (y - lowestBranches) / (treeTip - lowestBranches));
  const underside = Math.min(1, (y - treeBase) / (lowestBranches - treeBase));
  const baseRadius = .72 + (widestRadius - .72) * Math.sin(underside * Math.PI / 2);
  const radius = baseRadius * (1 - heightFraction) + .075 * Math.sin(heightFraction * Math.PI);
  return radius * (1 + .032 * Math.cos(angle * 9 + y * 2) + .015 * Math.sin(angle * 5 - y * 3));
}
