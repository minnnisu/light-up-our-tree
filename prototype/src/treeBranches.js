import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';
import { canopyRadius } from './treeProfile.js';

export function createBranchGeometry() {
  const positions = [];
  const colors = [];
  const dark = new Color('#1b3628');
  const green = new Color('#405c35');

  function triangle(a, b, c, shade) {
    for (const point of [a, b, c]) {
      positions.push(point.x, point.y, point.z);
      colors.push(shade.r, shade.g, shade.b);
    }
  }

  const rowCount = 19;
  for (let row = 0; row < rowCount; row++) {
    const height = .68 + 3.97 * row / (rowCount - 1);
    const count = Math.max(6, Math.round(canopyRadius(height, 0) * 21));
    for (let i = 0; i < count; i++) {
      const angle = (i / count + row * .382) * Math.PI * 2;
      const tipY = height + Math.sin(i * 4.7 + row) * .085;
      const radius = canopyRadius(tipY, angle);
      const variation = (1 + Math.cos(i * 8.3 + row * 3.7)) / 2;
      const length = Math.min(.78, radius * .78) * (.81 + variation * .32);
      const width = Math.min(.155, radius * .32);
      const outward = new Vector3(Math.cos(angle), 0, Math.sin(angle));
      const tangent = new Vector3(-outward.z, 0, outward.x);
      const tipRadius = radius + Math.min(radius * .48, .05 + variation * .16);
      const sweep = Math.cos(i * 5 + row) * width;
      const shade = dark.clone().lerp(green, .32 + variation * .55);
      const underside = shade.clone().multiplyScalar(.65);

      function point(along, across, lift) {
        const vertex = outward.clone().multiplyScalar(tipRadius - length * (1 - along));
        vertex.addScaledVector(tangent, across + sweep * along);
        vertex.y = tipY + (1 - along) * length * .93 + lift;
        return vertex;
      }

      for (const side of [-1, 1]) {
        for (let tooth = 0; tooth < 5; tooth++) {
          const start = tooth / 5;
          const end = (tooth + 1) / 5;
          const crest = point(start, 0, Math.sin(start * Math.PI) * .027);
          const next = point(end, 0, Math.sin(end * Math.PI) * .027);
          const spread = Math.sin((start + .1) * Math.PI) * width * side;
          const needle = point(end + (1 - end) * .3, spread, -.046);
          if (side > 0) triangle(crest, needle, next, shade);
          else triangle(crest, next, needle, shade);
          if (side > 0) triangle(crest, next, needle, underside);
          else triangle(crest, needle, next, underside);
        }
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
