import { BufferGeometry, Color, Float32BufferAttribute, SphereGeometry, Vector3 } from 'three';
import { canopyRadius } from './treeProfile.js';

const branchDetail = {
  centerpiece: { rows: 24, density: 24, minimum: 7, tuftSegments: 8, tuftRings: 5, needles: 5 },
  nearby: { rows: 17, density: 15, minimum: 6, tuftSegments: 6, tuftRings: 4, needles: 3 },
  distant: { rows: 10, density: 9, minimum: 4, tuftSegments: 5, tuftRings: 3, needles: 2 },
};

export function createBranchGeometry(detail = 'centerpiece') {
  const { rows, density, minimum, tuftSegments, tuftRings, needles } = branchDetail[detail];
  const positions = [];
  const colors = [];
  const dark = new Color('#274331');
  const green = new Color('#627744');
  // Overlapping three-dimensional sprays fill the spaces between the needles.
  const tuft = new SphereGeometry(1, tuftSegments, tuftRings);
  const tuftPositions = tuft.attributes.position;
  const tuftIndices = tuft.index;
  const tuftColor = new Color();

  function addTuft(radial, tangent, center, length, width, depth, pitch, shade) {
    const axis = radial.clone().multiplyScalar(Math.cos(pitch));
    axis.y = -Math.sin(pitch);
    const normal = radial.clone().multiplyScalar(Math.sin(pitch));
    normal.y = Math.cos(pitch);

    for (let i = 0; i < tuftIndices.count; i++) {
      const vertex = tuftIndices.getX(i);
      const along = tuftPositions.getX(vertex);
      const lift = tuftPositions.getY(vertex);
      const across = tuftPositions.getZ(vertex);
      const taper = 1 - .24 * along;
      positions.push(
        center.x + axis.x * along * length + tangent.x * across * width * taper + normal.x * lift * depth,
        center.y + axis.y * along * length + normal.y * lift * depth,
        center.z + axis.z * along * length + tangent.z * across * width * taper + normal.z * lift * depth,
      );
      tuftColor.copy(shade).multiplyScalar(.75 + (lift + 1) * .12 + along * .048);
      colors.push(tuftColor.r, tuftColor.g, tuftColor.b);
    }
  }

  function triangle(a, b, c, shade) {
    for (const point of [a, b, c]) {
      positions.push(point.x, point.y, point.z);
      colors.push(shade.r, shade.g, shade.b);
    }
  }

  for (let row = 0; row < rows; row++) {
    const height = .57 + 4.16 * row / (rows - 1);
    const count = Math.max(minimum, Math.round(canopyRadius(height, 0) * density));
    for (let i = 0; i < count; i++) {
      const angle = (i / count + row * .382) * Math.PI * 2;
      const tipY = Math.max(.54, height + Math.sin(i * 4.7 + row) * .071);
      const radius = canopyRadius(tipY, angle);
      const variation = (1 + Math.cos(i * 8.3 + row * 3.7)) / 2;
      const length = Math.min(.78, radius * .78) * (.81 + variation * .32);
      const width = Math.min(.182, radius * .35) * Math.sqrt(branchDetail.centerpiece.density / density);
      const outward = new Vector3(Math.cos(angle), 0, Math.sin(angle));
      const tangent = new Vector3(-outward.z, 0, outward.x);
      const tipRadius = radius + Math.min(radius * .48, .05 + variation * .16);
      const sweep = Math.cos(i * 5 + row) * width;
      const shade = dark.clone().lerp(green, .32 + variation * .55);
      const underside = shade.clone().multiplyScalar(.82);
      const pitch = row < 2 ? .29 : .68;
      const tuftLength = Math.max(.08, length * .62);
      const tuftRadius = tipRadius - tuftLength * .88;
      const tuftCenter = outward.clone().multiplyScalar(tuftRadius);
      tuftCenter.y = tipY + .028 + Math.sin(pitch) * tuftLength * .74;
      addTuft(outward, tangent, tuftCenter, tuftLength, Math.max(.063, width * (row < 2 ? 1.70 : 1.25)),
        Math.min(row < 2 ? .14 : .099, .042 + radius * .058), pitch, shade);

      function point(along, across, lift) {
        const vertex = outward.clone().multiplyScalar(tipRadius - length * (1 - along));
        vertex.addScaledVector(tangent, across + sweep * along);
        vertex.y = tipY + (1 - along) * length * .93 + lift;
        return vertex;
      }

      for (const side of [-1, 1]) {
        for (let tooth = 0; tooth < needles; tooth++) {
          const start = tooth / needles;
          const end = (tooth + 1) / needles;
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

  addTuft(new Vector3(1, 0, 0), new Vector3(0, 0, 1), new Vector3(0, 4.62, 0),
    .26, .12, .12, Math.PI / 2, dark);
  tuft.dispose();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
