export const treeBase = .53;
export const treeTip = 4.88;
export const treeFootprint = 1.84;

const profile = [
  [treeBase, .72], [.68, 1.56], [.84, 1.65], [1.06, 1.49], [1.29, 1.26],
  [1.43, 1.43], [1.58, 1.36], [1.86, 1.08],
  [2.12, 1.2], [2.28, 1.12], [2.55, .86],
  [2.8, .96], [2.95, .88], [3.25, .64],
  [3.49, .71], [3.65, .60], [3.94, .40],
  [4.12, .47], [4.32, .35], [4.61, .20], [treeTip, 0],
];

export function canopyRadius(height, angle) {
  const y = Math.max(treeBase, Math.min(treeTip, height));
  const upper = profile.findIndex(([level]) => y <= level);
  if (upper === 0) return profile[0][1];
  const [bottom, inner] = profile[upper - 1];
  const [top, outer] = profile[upper];
  const blend = (1 - Math.cos(Math.PI * (y - bottom) / (top - bottom))) / 2;
  const radius = inner + (outer - inner) * blend;
  return radius * (1 + .032 * Math.cos(angle * 9 + y * 2) + .015 * Math.sin(angle * 5 - y * 3));
}
