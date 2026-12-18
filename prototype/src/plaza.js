import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createPlazaTree, lathe, seededRandom } from './plazaTree.js';
import { firHeight, plazaLayoutScale, plinthRadius, plinthTop, plinthWidthScale } from './plazaPlacement.js';

export function buildPlaza(scene) {
  const random = seededRandom(581);
  const geometries = new Set();
  const materials = new Set();
  const root = new T.Group();
  scene.add(root);
  const foregroundStructures = [];
  const orbitLimit = 25;
  const plazaRadius = 12.05 * plazaLayoutScale;
  const borderRadius = plazaRadius + .58;
  const borderDirections = Array.from({ length: 8 }, (_, i) => {
    const angle = (i + .5) * Math.PI / 4;
    return { x: Math.cos(angle), z: Math.sin(angle) };
  });
  scene.fog = new T.FogExp2('#343e67', .023);

  function material(color, options = {}) {
    const mat = new T.MeshStandardMaterial({ color, roughness: .85, ...options });
    materials.add(mat);
    return mat;
  }

  function mesh(geometry, mat, parent, x, y, z, shadow = true) {
    geometries.add(geometry);
    const object = new T.Mesh(geometry, mat);
    object.position.set(x, y, z);
    object.castShadow = shadow;
    object.receiveShadow = shadow;
    parent.add(object);
    return object;
  }

  function group(x, y, z, parent = root) {
    const object = new T.Group();
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }

  function outskirts(x, z) {
    return group(x * plazaLayoutScale, 0, z * plazaLayoutScale);
  }

  function trackForeground(object, clearance, nearCamera = 0) {
    const shared = new Map();
    object.traverse(child => {
      if (!child.isMesh) return;
      const original = child.material;
      if (!shared.has(original)) {
        const instance = original.clone();
        materials.add(instance);
        shared.set(original, instance);
      }
      child.material = shared.get(original);
    });
    foregroundStructures.push({ object, clearance, nearCamera, materials: [...shared.values()], opacity: 1 });
  }

  const cube = new RoundedBoxGeometry(1, 1, 1, 2, .075);
  const sphere = new T.SphereGeometry(1, 14, 10);
  const round = new T.CylinderGeometry(1, 1, 1, 24);
  function box(parent, mat, x, y, z, width, height, depth, shadow = true) {
    const object = mesh(cube, mat, parent, x, y, z, shadow);
    object.scale.set(width, height, depth);
    return object;
  }

  function blob(parent, mat, x, y, z, width, height, depth, shadow = true) {
    const object = mesh(sphere, mat, parent, x, y, z, shadow);
    object.scale.set(width, height, depth);
    return object;
  }

  function cylinder(parent, mat, x, y, z, width, height, shadow = true) {
    const object = mesh(round, mat, parent, x, y, z, shadow);
    object.scale.set(width, height, width);
    return object;
  }

  const snow = material('#e0d7f4');
  const drift = material('#bcc0e2');
  const wood = material('#855339');
  const gold = material('#e6a84e', { metalness: .16, roughness: .49 });
  const dark = material('#453749');
  const red = material('#ac4239');
  const pine = material('#355d4b');

  const skyMaterial = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      low: { value: new T.Color('#343e67') },
      middle: { value: new T.Color('#19284e') },
      high: { value: new T.Color('#0a1432') },
    },
    vertexShader: `
      varying vec3 vPosition;
      void main() {
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vPosition;
      uniform vec3 low;
      uniform vec3 middle;
      uniform vec3 high;
      void main() {
        float h = normalize(vPosition).y;
        vec3 color = mix(low, middle, smoothstep(-0.04, 0.18, h));
        color = mix(color, high, smoothstep(0.09, 0.53, h));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  materials.add(skyMaterial);
  const sky = mesh(new T.SphereGeometry(83, 32, 18), skyMaterial, root, 0, 0, 0, false);
  sky.renderOrder = -1;

  const starRandom = seededRandom(8401);
  const starPositions = [];
  const starBrightness = [];
  for (let i = 0; i < 790; i++) {
    const angle = (i + starRandom()) / 790 * Math.PI * 2;
    const elevation = .06 + starRandom() * .94;
    const length = Math.sqrt(1 - elevation * elevation) * 76;
    starPositions.push(Math.cos(angle) * length, elevation * 76, Math.sin(angle) * length);
    starBrightness.push(.30 + starRandom() * .70);
  }
  const starsGeometry = new T.BufferGeometry();
  starsGeometry.setAttribute('position', new T.Float32BufferAttribute(starPositions, 3));
  starsGeometry.setAttribute('brightness', new T.Float32BufferAttribute(starBrightness, 1));
  const starsMaterial = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: { ratio: { value: 1 } },
    vertexShader: `
      attribute float brightness;
      uniform float ratio;
      varying float intensity;
      void main() {
        intensity = brightness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = mix(1.05, 2.30, brightness) * ratio;
      }`,
    fragmentShader: `
      varying float intensity;
      void main() {
        float edge = 1.0 - smoothstep(0.08, 0.50, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(0.80, 0.87, 1.0, edge * mix(0.32, 0.91, intensity));
      }`,
  });
  geometries.add(starsGeometry);
  materials.add(starsMaterial);
  const stars = new T.Points(starsGeometry, starsMaterial);
  stars.renderOrder = -1;
  root.add(stars);

  const horizons = Array.from({ length: 4 }, (_, quadrant) => {
    const horizon = group(0, 0, 0);
    horizon.rotation.y = quadrant * Math.PI / 2;
    return horizon;
  });
  const mountainMaterial = new T.MeshBasicMaterial({ vertexColors: true });
  materials.add(mountainMaterial);
  const rockBlue = new T.Color('#475679');
  const snowBlue = new T.Color('#899abd');
  const mountainColor = new T.Color();

  function buildMountain(horizon, x, z, width, height) {
    const geometry = new T.PlaneGeometry(1, 1, 68, 20);
    const positions = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    const colors = new Float32Array(positions.count * 3);
    const phase = random() * Math.PI * 2;
    for (let i = 0; i < positions.count; i++) {
      const u = uv.getX(i);
      const slope = uv.getY(i);
      const span = Math.sin(Math.PI * u);
      const ridgeU = u + span * .13 * Math.sin(phase);
      const envelope = Math.sin(Math.PI * ridgeU);
      const ridgeDetail = .90 + .095 * Math.sin(u * 9.1 + phase) + .048 * Math.sin(u * 19.5 + phase * .58);
      const ridgeHeight = height * envelope ** 1.65 * ridgeDetail;
      const shoulder = Math.sin(slope * Math.PI) * Math.sin(u * 13 + phase);
      const elevation = slope ** 1.25 * ridgeHeight + shoulder * envelope * .31;
      positions.setXYZ(i, x + (u - .5) * width * (1.19 - slope * .19),
        -.16 + elevation, z + (1 - slope) * 7.2 + shoulder * .72);
      const snowline = .65 + .105 * Math.sin(u * 17.3 + phase) + .048 * Math.cos(u * 28.9);
      const snowCover = T.MathUtils.smoothstep(slope, snowline - .10, snowline + .11)
        * T.MathUtils.smoothstep(elevation / height, .11, .41);
      const shade = .85 + .14 * Math.cos(u * 14.8 + phase) * envelope + slope * .09;
      mountainColor.copy(rockBlue).lerp(snowBlue, snowCover).multiplyScalar(shade);
      mountainColor.toArray(colors, i * 3);
    }
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    mesh(geometry, mountainMaterial, horizon, 0, 0, 0, false);
  }

  for (const [quadrant, horizon] of horizons.entries()) {
    const ridge = [[-27,-34,25,7.5],[-14,-31,24,10.8],[-2,-42,26,8],
      [11,-33,26,11.8],[24,-37,26,8.6]];
    for (const [x, z, width, height] of ridge) {
      buildMountain(horizon, x, z, width, height * (quadrant === 0 ? 1 : .80 + random() * .30));
    }
  }

  box(root, drift, 0, -.25, 0, 135, .4, 135, false);
  const grout = material('#a292a0');
  cylinder(root, grout, 0, -.081, 0, plazaRadius, .1, false).receiveShadow = true;

  const matrix = new T.Object3D();
  function instances(geometry, mat, transforms, shadows = false) {
    geometries.add(geometry);
    const batch = new T.InstancedMesh(geometry, mat, transforms.length);
    transforms.forEach(({ x, y, z, scale, rotation = 0, color }, i) => {
      matrix.position.set(x, y, z);
      matrix.scale.set(...scale);
      matrix.rotation.set(0, rotation, 0);
      matrix.updateMatrix();
      batch.setMatrixAt(i, matrix.matrix);
      if (color) batch.setColorAt(i, color);
    });
    batch.castShadow = shadows;
    batch.receiveShadow = true;
    root.add(batch);
    return batch;
  }

  const stone = material('#ffffff');
  const palette = ['#9e888a', '#917e83', '#ad9892', '#a29094', '#927e8a', '#9c8692'];
  const warmPaving = new T.Color('#ceaa82');
  const poolCenterRadius = plazaRadius * .73;
  const poolReach = plazaRadius * .48;
  const stoneDepth = .034;
  const stoneBevel = .022;
  function buildStoneGeometry() {
    const shape = new T.Shape();
    for (let i = 0; i < 8; i++) {
      const a = (i + .5) * Math.PI / 4;
      const radius = .86 + random() * .20;
      const x = Math.cos(a) * .56 * radius;
      const y = Math.sin(a) * .44 * radius;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const geometry = new T.ExtrudeGeometry(shape, { depth: stoneDepth, bevelEnabled: true,
      bevelSegments: 2, steps: 1, bevelThickness: stoneBevel, bevelSize: .043, curveSegments: 1 });
    geometry.rotateX(-Math.PI / 2);
    return geometry;
  }

  const stoneRows = Array.from({ length: 5 }, () => []);
  for (let row = 0; row < 53; row++) {
    for (let col = 0; col < 39; col++) {
      const x = (col - 19 + (row % 2) * .5) * .73 + (random() - .5) * .10;
      const z = (row - 26) * .525 + (random() - .5) * .07;
      const distance = Math.hypot(x, z);
      if (distance < 2.95 || distance > plazaRadius) continue;
      const color = new T.Color(palette[Math.floor(random() * palette.length)]);
      // Tint only the paving, with soft pools centered just inward of each mini fir.
      let poolDistance = Infinity;
      for (const direction of borderDirections) {
        poolDistance = Math.min(poolDistance, Math.hypot(x - direction.x * poolCenterRadius,
          z - direction.z * poolCenterRadius));
      }
      color.lerp(warmPaving, .32 * (1 - T.MathUtils.smoothstep(poolDistance, 0, poolReach)));
      stoneRows[(row + col) % stoneRows.length].push({
        x, y: -.044 + random() * .010, z, rotation: (random() - .5) * .20,
        scale: [.70 + random() * .12, 1, .61 + random() * .11], color,
      });
    }
  }
  stoneRows.forEach(row => instances(buildStoneGeometry(), stone, row));

  const pavingBulbCount = 48;
  const bulbSpacing = 1.65;
  const bulbRandom = seededRandom(734);
  const candidateTiles = stoneRows.flat().filter(({ x, z }) => {
    const radius = Math.hypot(x, z);
    return radius >= plinthRadius + .16 && radius <= plazaRadius - .9;
  }).map(tile => ({ tile, order: bulbRandom() })).sort((a, b) => a.order - b.order);
  const bulbTiles = [];
  for (const { tile: { x, y, z } } of candidateTiles) {
    if (bulbTiles.some(bulb => (x - bulb.x) ** 2 + (z - bulb.z) ** 2 < bulbSpacing ** 2)) continue;
    bulbTiles.push({ x, y: y + stoneDepth + stoneBevel, z });
    if (bulbTiles.length === pavingBulbCount) break;
  }
  const bulbLens = material('#ffe6b3', { emissive: '#ffc279', emissiveIntensity: 4.2 });
  instances(round, dark, bulbTiles.map(tile => ({ ...tile, scale: [.130, .028, .130] })));
  instances(sphere, bulbLens, bulbTiles.map(tile => ({ ...tile, y: tile.y + .014, scale: [.105, .020, .105] })));

  function snowbank(radius, width, height, base, ripple) {
    const length = 192;
    const profile = 12;
    const positions = [];
    const indices = [];
    for (let step = 0; step <= profile; step++) {
      const across = step / profile;
      const rise = Math.sin(Math.PI * across) ** 1.5;
      for (let i = 0; i < length; i++) {
        const angle = i * Math.PI * 2 / length;
        const contour = .54 * Math.sin(7 * angle) + .31 * Math.cos(13 * angle + 1.1)
          + .15 * Math.sin(22 * angle - .8);
        const bankWidth = width * (1 + contour * .24);
        const distance = radius + ripple * contour + (across - .5) * bankWidth;
        const y = base + rise * height * (1 + contour * .40);
        positions.push(Math.cos(angle) * distance, y, Math.sin(angle) * distance);
      }
    }
    for (let step = 0; step < profile; step++) {
      for (let i = 0; i < length; i++) {
        const next = (i + 1) % length;
        const row = step * length;
        const outer = row + length;
        indices.push(row + i, row + next, outer + i, row + next, outer + next, outer + i);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  // A shallow profile lets the edges sink into the surrounding snow.
  const snowMound = lathe([
    [1, -.08], [.94, .025], [.83, .14], [.68, .36],
    [.51, .62], [.32, .85], [.15, .97], [0, 1],
  ], 24);

  const plinth = material('#a08b8f');
  const rim = material('#bca299');
  const base = group(0, 0, 0);
  base.scale.set(plinthWidthScale, 1, plinthWidthScale);
  mesh(lathe([[0, .02], [3.05, .02], [3.15, .08], [3.15, .26], [3.05, plinthTop], [0, plinthTop]], 70),
    plinth, base, 0, 0, 0);
  for (let i = 0; i < 34; i++) {
    const a = i * Math.PI * 2 / 34;
    const block = box(base, i % 4 === 0 ? plinth : rim, Math.sin(a) * 3.03, .16, Math.cos(a) * 3.03, .55, .31, .36);
    block.rotation.y = a;
  }

  mesh(snowbank(2.86, .47, .13, .318, .08), snow, base, 0, 0, 0);

  const tree = createPlazaTree();
  const boughs = mesh(tree.foliage, material('#ffffff', { vertexColors: true }), root, 0, 0, 0);
  const treeSnow = mesh(tree.snow, snow, root, 0, 0, 0);
  mesh(tree.trunk, wood, root, 0, 0, 0);
  const foliage = [boughs, treeSnow];

  function gift(parent, x, y, z, size, mat, ribbon, angle) {
    const parcel = group(x, y, z, parent);
    parcel.rotation.y = angle;
    box(parcel, mat, 0, size * .40, 0, size, size * .80, size * .87);
    box(parcel, mat, 0, size * .79, 0, size * 1.06, size * .16, size * .92);
    box(parcel, ribbon, 0, size * .44, 0, size * .19, size * .88, size * .93);
    box(parcel, ribbon, 0, size * .44, 0, size * 1.07, size * .88, size * .15);
    for (const direction of [-1, 1]) {
      blob(parcel, ribbon, direction * size * .18, size * .94, 0,
        size * .23, size * .083, size * .093).rotation.z = direction * .43;
    }
  }
  // Scale the parcel spacing with the base and keep the boxes at their original size.
  const giftPositions = [[-2.31, 1.21, .72, red, .13], [-1.91, 1.77, .53, pine, -.14],
    [2.27, 1.42, .81, red, -.15]];
  for (const [x, z, size, color, angle] of giftPositions) {
    gift(root, x * plinthWidthScale, .35, z * plinthWidthScale, size, color, gold, angle);
  }
  const parcelSnow = instances(snowMound, snow, [
    { x: -2.05, y: .34, z: 1.44, scale: [.91, .13, .45], rotation: -.96 },
    { x: 2.15, y: .34, z: 1.33, scale: [.69, .12, .46], rotation: 1.02 },
  ]);
  base.add(parcelSnow);

  function warmLight(x, y, z, intensity, distance) {
    const light = new T.PointLight('#ff9e54', intensity, distance, 2);
    light.position.set(x, y, z);
    root.add(light);
  }

  // Light the lower branches and the paving around the plinth from all sides.
  const treeFillRadius = 3.45;
  const treeFillCount = 6;
  for (let i = 0; i < treeFillCount; i++) {
    const lightsGifts = i === 1 || i === treeFillCount - 1;
    const angle = lightsGifts ? T.MathUtils.degToRad(i === 1 ? 55 : -55) : i * Math.PI * 2 / treeFillCount;
    const radius = lightsGifts ? 4.45 : treeFillRadius;
    const height = lightsGifts ? 1.45 : .72;
    warmLight(Math.sin(angle) * radius, height, Math.cos(angle) * radius, 2.8, 4.8);
  }

  const firNear = createPlazaTree({ detail: 'nearby', snowPatches: 11 });
  let firNearRadius = 0;
  for (const geometry of [firNear.foliage, firNear.snow, firNear.trunk]) {
    const vertices = geometry.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      firNearRadius = Math.max(firNearRadius, Math.hypot(vertices.getX(i), vertices.getZ(i)));
    }
  }
  const forestFoliage = material('#ffffff', { vertexColors: true });
  const forestSnow = material('#d8e1f5');

  const miniFirScale = 2.55 / firHeight;
  const miniFirWidth = firNearRadius * miniFirScale;
  const miniFirRing = Math.max(borderRadius, plazaRadius + miniFirWidth + .15);
  const miniFirBulb = material('#fff0cf', { emissive: '#ffd395', emissiveIntensity: 3.2 });

  // Sample the shared branches once so the bulbs follow the actual snowy silhouette.
  const bulbSurfaces = [
    new T.Mesh(firNear.foliage, forestFoliage),
    new T.Mesh(firNear.snow, forestSnow),
  ];
  const bulbRay = new T.Raycaster();
  const bulbOutward = new T.Vector3();
  const strandRandom = seededRandom(369);
  const strand = [];
  for (let i = 0; i < 36; i++) {
    const progress = i / 35;
    const angle = progress * Math.PI * 8;
    const height = T.MathUtils.lerp(1.7, 6.8, progress) + (strandRandom() - .5) * .37;
    bulbOutward.set(Math.cos(angle), 0, Math.sin(angle));
    bulbRay.ray.origin.copy(bulbOutward).multiplyScalar(firNearRadius + 1).setY(height);
    bulbRay.ray.direction.copy(bulbOutward).negate();
    const hit = bulbRay.intersectObjects(bulbSurfaces)[0];
    if (hit) strand.push(hit.point.addScaledVector(bulbOutward, .09));
  }

  borderDirections.forEach(({ x, z }, index) => {
    const fir = group(x * miniFirRing, 0, z * miniFirRing);
    fir.scale.setScalar(miniFirScale);
    fir.rotation.y = index * 1.7;
    mesh(firNear.trunk, wood, fir, 0, -.16, 0, false);
    mesh(firNear.foliage, forestFoliage, fir, 0, -.16, 0, false);
    mesh(firNear.snow, forestSnow, fir, 0, -.16, 0, false);

    const bulbs = new T.InstancedMesh(sphere, miniFirBulb, strand.length);
    matrix.rotation.set(0, 0, 0);
    strand.forEach(({ x, y, z }, bulbIndex) => {
      matrix.position.set(x, y - .16, z);
      matrix.scale.setScalar(.11);
      matrix.updateMatrix();
      bulbs.setMatrixAt(bulbIndex, matrix.matrix);
    });
    fir.add(bulbs);
    trackForeground(fir, miniFirWidth, 3.6);
    warmLight(x * (miniFirRing - .45), .82, z * (miniFirRing - .45), 4.8, 5);
  });

  const carrot = material('#e7863f');
  const ivory = material('#fff0d2');
  const snowmanSnow = material(snow.color, { emissive: '#fff1dc', emissiveIntensity: 0 });

  function buildSnowman(x, z, angle, scale, hatMaterial, scarfMaterial) {
    const snowman = group(x, 0, z);
    snowman.rotation.y = angle;
    snowman.scale.setScalar(scale);
    blob(snowman, snowmanSnow, 0, .47, 0, .64, .55, .56);
    blob(snowman, snowmanSnow, 0, 1.09, 0, .49, .47, .44);
    mesh(lathe([[.39, .79], [.445, .79], [.47, .82], [.47, .88], [.445, .91], [.39, .91]], 24),
      scarfMaterial, snowman, 0, 0, 0);
    const scarfTail = box(snowman, scarfMaterial, .22, .70, .47, .17, .36, .065);
    scarfTail.rotation.set(-.36, 0, .12);
    const hat = group(0, 1.44, 0, snowman);
    hat.rotation.z = -.08;
    blob(hat, hatMaterial, 0, 0, 0, .46, .058, .43);
    blob(hat, hatMaterial, 0, .13, 0, .34, .245, .33);
    const nose = mesh(new T.ConeGeometry(.092, .31, 12), carrot, snowman, 0, 1.07, .50);
    nose.rotation.x = Math.PI * .48;
    for (const x of [-.15, .15]) blob(snowman, dark, x, 1.18, .399, .050, .056, .036);
    for (const y of [.46, .67]) blob(snowman, dark, 0, y, .54, .055, .055, .032);
  }
  // Pick which of the two mini firs visible beside the tree hosts the pair.
  const rearDirections = borderDirections.filter(({ z }) => z < -.9);
  const snowmanRandom = seededRandom(813);
  const pairIndex = Math.floor(snowmanRandom() * rearDirections.length);
  const pairDirection = rearDirections[pairIndex];
  const singleDirection = rearDirections[1 - pairIndex];
  const pairSide = Math.sign(pairDirection.x);
  buildSnowman(singleDirection.x * borderRadius, singleDirection.z * borderRadius + 1.9, -.12, 1.25, pine, red);
  buildSnowman(pairDirection.x * borderRadius + pairSide * .78, pairDirection.z * borderRadius + 1.5, .25, .91, red, ivory);
  buildSnowman(pairDirection.x * borderRadius - pairSide * .62, pairDirection.z * borderRadius + 2.3, -.22, .63, ivory, pine);

  function buildIgloo() {
    const igloo = new T.Group();
    const ice = ['#d5dff4', '#bacde6', '#e1e6f6'].map(color => material(color));
    const domeRadius = 1.88;
    const arc = Math.PI / 2 / 5;
    const liner = new T.SphereGeometry(domeRadius - .066, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    mesh(liner, drift, igloo, 0, 0, 0);
    const iceCourses = ice.map(() => []);
    for (const [row, count] of [1, 8, 12, 15, 17].entries()) {
      const width = Math.PI * 2 / count;
      for (let i = 0; i < count; i++) {
        const angle = width * (i + (row % 2) * .5);
        const brick = new T.SphereGeometry(domeRadius, 5, 4,
          angle + .007, width - .014, row * arc + .005, arc - .010);
        iceCourses[(row + i) % ice.length].push(brick);
      }
    }
    iceCourses.forEach((bricks, index) => {
      mesh(mergeGeometries(bricks), ice[index], igloo, 0, 0, 0);
      bricks.forEach(brick => brick.dispose());
    });
    blob(igloo, snow, 0, 1.86, 0, .41, .12, .40);

    const arch = new T.Shape();
    arch.moveTo(-.62, .02);
    arch.lineTo(-.62, .56);
    arch.absarc(0, .56, .62, Math.PI, 0, true);
    arch.lineTo(.62, .02);
    arch.closePath();
    mesh(new T.ShapeGeometry(arch), material('#665976'), igloo, 0, 0, 2.03);
    mesh(new T.ShapeGeometry(arch), material('#a48588', { emissive: '#553532', emissiveIntensity: .38 }),
      igloo, 0, 0, 2.04).scale.set(.86, .86, 1);
    for (const x of [-.71, .71]) {
      box(igloo, ice[1], x, .25, 1.70, .25, .5, 1.08);
      box(igloo, ice[0], x, .52, 1.70, .24, .13, 1.08);
    }
    for (let i = 0; i < 8; i++) {
      const angle = (i + .5) * Math.PI / 8;
      const brick = box(igloo, ice[i % 3], Math.cos(angle) * .71, .56 + Math.sin(angle) * .71,
        1.7, .27, .29, 1.12);
      brick.rotation.z = angle;
    }
    blob(igloo, snow, 0, 1.32, 1.74, .45, .12, .53);
    blob(igloo, snow, -.74, .07, 2.08, .46, .16, .45);
    blob(igloo, snow, .78, .07, 1.92, .38, .13, .39);
    return igloo;
  }
  const igloo = buildIgloo();
  const smallerIgloos = [[11.76, -10.93, .82], [.9, 15.85, .72]].map(([x, z, scale]) => {
    const smallerIgloo = igloo.clone();
    smallerIgloo.position.set(x, 0, z);
    smallerIgloo.rotation.y = Math.atan2(-x, -z);
    smallerIgloo.scale.setScalar(scale);
    return smallerIgloo;
  });
  igloo.position.set(-9.7 * plazaLayoutScale, 0, 7.1 * plazaLayoutScale);
  igloo.rotation.y = 2.20;
  for (const shelter of [igloo, ...smallerIgloos]) {
    root.add(shelter);
    trackForeground(shelter, 1.92 * shelter.scale.x, 3.2);
  }
  buildSnowman(12.2, -8.0, -.52, .78, pine, red);
  buildSnowman(-1.08, 14.95, 3.07, .76, red, ivory);

  const woodland = { foliage: [], snow: [], trunk: [] };
  const firFar = createPlazaTree({ detail: 'distant', snowPatches: 7 });
  function woodlandTree(x, z, tall, near = false) {
    const scale = tall / firHeight;
    const rotation = random() * Math.PI * 2;
    const tint = new T.Color(random() > .55 ? '#adc4c5' : '#9bb4ba');
    if (near) {
      if (Math.hypot(x, z) * plazaLayoutScale - firNearRadius * scale < plazaRadius) return;
      const treeGroup = outskirts(x, z);
      treeGroup.rotation.y = rotation;
      treeGroup.scale.setScalar(scale);
      mesh(firNear.trunk, wood, treeGroup, 0, -.16, 0, false);
      const branches = mesh(firNear.foliage, forestFoliage, treeGroup, 0, -.16, 0, false);
      mesh(firNear.snow, forestSnow, treeGroup, 0, -.16, 0, false);
      trackForeground(treeGroup, tall * .30, 5.5);
      branches.material.color.copy(tint);
    } else {
      const transform = { x, y: -.16 * scale, z, scale: [scale, scale, scale], rotation };
      woodland.trunk.push(transform);
      woodland.foliage.push({ ...transform, color: tint });
      woodland.snow.push(transform);
    }
  }
  for (const [x, z, tall] of [[-11.2,-6.1,6.9],[-9.1,-8,5.7],[-4.5,-8.6,4.0],
    [-2.7,-11,4.8],[2.8,-11,4.4],[4.5,-8.5,4.4],[8.9,-8.5,5.7],[11.3,-6,7.0],
    [-14,2.8,4.1],[-14.2,8.3,4.7],[-8.9,14.2,4.2],[-4.2,16.2,3.6],
    [2.9,16.4,4.3],[7.2,15.5,4.8],[12.8,10.9,4.5],[15.2,5.8,3.9],[15.4,-1.4,4.2]]) {
    woodlandTree(x, z, tall, true);
  }
  for (let i = 0; i < 108; i++) {
    const angle = (i + random()) / 108 * Math.PI * 2;
    const distance = orbitLimit + 2.0 + random() * 10;
    woodlandTree(Math.cos(angle) * distance, Math.sin(angle) * distance, 2.1 + random() * 3.0);
  }
  instances(firFar.trunk, wood, woodland.trunk);
  instances(firFar.foliage, forestFoliage, woodland.foliage);
  instances(firFar.snow, forestSnow, woodland.snow);

  const roadsideSnow = mesh(snowbank(plazaRadius + .31, 1.9, .22, -.058, .40),
    snow, root, 0, 0, 0, false);
  roadsideSnow.receiveShadow = true;

  const sideMounds = rearDirections.flatMap(({ x, z }) => {
    const side = Math.sign(x);
    const borderAngle = Math.atan2(z, x);
    const profile = side < 0
      ? [[.13, .35, 1.24, .49, .76], [.30, .85, 1.65, .36, .94]]
      : [[.10, .38, 1.05, .43, .73], [.25, .61, 1.32, .52, .86], [.42, 1.25, 1.26, .30, .78]];
    return profile.map(([offset, gap, width, height, depth]) => {
      const angle = borderAngle + side * offset;
      const radius = borderRadius + gap;
      return {
        x: Math.cos(angle) * radius,
        y: -.067,
        z: Math.sin(angle) * radius,
        scale: [width, height, depth],
        rotation: -angle - Math.PI / 2,
      };
    });
  });
  instances(snowMound, snow, sideMounds);

  const flakes = new Float32Array(225 * 3);
  const flakeOrigin = new Float32Array(flakes.length);
  const fallSpeeds = new Float32Array(flakes.length / 3);
  for (let i = 0; i < flakes.length; i += 3) {
    flakeOrigin[i] = (random() - .5) * 30;
    flakeOrigin[i + 1] = random() * 13;
    flakeOrigin[i + 2] = (random() - .5) * 30;
    fallSpeeds[i / 3] = .39 + random() * .60;
  }
  flakes.set(flakeOrigin);
  const snowGeo = new T.BufferGeometry();
  snowGeo.setAttribute('position', new T.BufferAttribute(flakes, 3).setUsage(T.DynamicDrawUsage));
  geometries.add(snowGeo);
  const snowMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { ratio: { value: 1 } },
    vertexShader: `
      uniform float ratio;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = clamp(76.0 / -eye.z, 1.1, 5.4) * ratio;
      }`,
    fragmentShader: `
      void main() {
        float alpha = 1.0 - smoothstep(0.14, 0.50, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(1.0, 0.94, 0.99, alpha * 0.73);
      }`,
  });
  materials.add(snowMat);
  const flurries = new T.Points(snowGeo, snowMat);
  flurries.frustumCulled = false;
  root.add(flurries);

  root.updateMatrixWorld(true);
  return {
    foliage,
    plinth: base,
    orbitLimit,
    setSnowmanFill(strength) {
      snowmanSnow.emissiveIntensity = .18 * strength;
    },
    updateView(position) {
      const distance = Math.hypot(position.x, position.z);
      for (const structure of foregroundStructures) {
        const { object, clearance, nearCamera } = structure;
        const along = (object.position.x * position.x + object.position.z * position.z) / distance;
        const across = Math.abs(object.position.x * position.z - object.position.z * position.x) / distance;
        const cameraGap = Math.hypot(position.x - object.position.x, position.z - object.position.z);
        const sightline = along > 0 && along < distance
          ? T.MathUtils.smoothstep(across, clearance + .40, clearance + 2.1)
          : 1;
        const nearby = nearCamera
          ? T.MathUtils.smoothstep(cameraGap, nearCamera - 1.6, nearCamera + 1.6)
          : 1;
        const opacity = Math.min(sightline, nearby);
        if (Math.abs(opacity - structure.opacity) < .005) continue;
        structure.opacity = opacity;
        object.visible = opacity > .01;
        for (const mat of structure.materials) {
          mat.opacity = opacity;
          mat.transparent = opacity < 1;
          mat.depthWrite = opacity === 1;
        }
      }
    },
    setMobile(mobile, pixelRatio) {
      snowGeo.setDrawRange(0, mobile ? 105 : flakes.length / 3);
      snowMat.uniforms.ratio.value = pixelRatio;
      starsMaterial.uniforms.ratio.value = pixelRatio;
    },
    animate(seconds) {
      for (let i = 0; i < flakes.length; i += 3) {
        flakes[i] = flakeOrigin[i] + Math.sin(seconds * .58 + i * .19) * .58;
        flakes[i + 1] = T.MathUtils.euclideanModulo(flakeOrigin[i + 1] - seconds * fallSpeeds[i / 3], 13);
      }
      snowGeo.attributes.position.needsUpdate = true;
    },
    dispose() {
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(mat => mat.dispose());
    },
  };
}
