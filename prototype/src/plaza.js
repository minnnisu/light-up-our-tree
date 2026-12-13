import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createPlazaTree, lathe, seededRandom } from './plazaTree.js';
import { centerpieceHeightScale, firHeight, plazaLayoutScale, plazaShop, plinthTop } from './plazaPlacement.js';

export function buildPlaza(scene) {
  const random = seededRandom(581);
  const geometries = new Set();
  const materials = new Set();
  const root = new T.Group();
  scene.add(root);
  const foregroundStructures = [];
  const orbitLimit = 25;
  const plazaRadius = 12.05 * plazaLayoutScale;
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
  const chimneyStone = material('#897180');
  const cedar = material('#ae7652');
  const gold = material('#e6a84e', { metalness: .16, roughness: .49 });
  const dark = material('#453749');
  const cream = material('#efcfac');
  const red = material('#ac4239');
  const pine = material('#355d4b');
  const warm = material('#ffc278', { emissive: '#ff973f', emissiveIntensity: 1.06 });
  const amber = material('#ffd990', { emissive: '#ffae52', emissiveIntensity: 1.65 });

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
    const geometry = new T.ExtrudeGeometry(shape, { depth: .034, bevelEnabled: true,
      bevelSegments: 2, steps: 1, bevelThickness: .022, bevelSize: .043, curveSegments: 1 });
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
      stoneRows[(row + col) % stoneRows.length].push({
        x, y: -.044 + random() * .010, z, rotation: (random() - .5) * .20,
        scale: [.70 + random() * .12, 1, .61 + random() * .11], color,
      });
    }
  }
  stoneRows.forEach(row => instances(buildStoneGeometry(), stone, row));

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

  const plinth = material('#a08b8f');
  const rim = material('#bca299');
  mesh(lathe([[0, .02], [3.05, .02], [3.15, .08], [3.15, .26], [3.05, .34], [0, .34]], 70),
    plinth, root, 0, 0, 0);
  for (let i = 0; i < 34; i++) {
    const a = i * Math.PI * 2 / 34;
    const block = box(root, i % 4 === 0 ? plinth : rim, Math.sin(a) * 3.03, .16, Math.cos(a) * 3.03, .55, .31, .36);
    block.rotation.y = a;
  }

  mesh(snowbank(2.86, .47, .13, .318, .08), snow, root, 0, 0, 0);

  const tree = createPlazaTree();
  const boughs = mesh(tree.foliage, material('#ffffff', { vertexColors: true }), root, 0, 0, 0);
  const treeSnow = mesh(tree.snow, snow, root, 0, 0, 0);
  mesh(tree.trunk, wood, root, 0, 0, 0);
  const foliage = [boughs, treeSnow];

  const uplightCount = 5;
  const uplightRingRadius = 3.06;
  const uplightAxis = new T.Vector3(0, 1, 0);
  for (let i = 0; i < uplightCount; i++) {
    const angle = i * 2 * Math.PI / uplightCount;
    const x = Math.sin(angle);
    const z = Math.cos(angle);
    const fixture = group(x * uplightRingRadius, .34, z * uplightRingRadius);
    cylinder(fixture, dark, 0, .044, 0, .17, .088, false);

    const head = group(0, .19, 0, fixture);
    const target = new T.Object3D();
    target.position.set(x * 1.40, plinthTop + (3.25 - plinthTop) * centerpieceHeightScale, z * 1.40);
    root.add(target);
    const direction = target.position.clone().sub(fixture.position).sub(head.position).normalize();
    head.quaternion.setFromUnitVectors(uplightAxis, direction);
    cylinder(head, dark, 0, 0, 0, .136, .23, false);
    cylinder(head, gold, 0, .108, 0, .140, .040, false);
    cylinder(head, amber, 0, .134, 0, .106, .016, false);

    // Wide, feathered pools illuminate the lower branches on every side.
    const light = new T.SpotLight('#ffd3a0', 27, 7, Math.PI / 7, .78);
    light.position.copy(fixture.position).add(head.position).addScaledVector(direction, .146);
    light.target = target;
    root.add(light);
  }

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
  gift(root, -2.31, .35, 1.21, .72, red, gold, .13);
  gift(root, -1.91, .35, 1.77, .53, pine, gold, -.14);
  gift(root, 2.27, .35, 1.42, .81, red, gold, -.15);
  gift(root, plazaShop.x + .44, .02, plazaShop.z + 1.58, .56, red, gold, .21);

  function warmLight(x, y, z, intensity, distance) {
    const light = new T.PointLight('#ff9e54', intensity, distance, 2);
    light.position.set(x, y, z);
    root.add(light);
  }

  function lantern(parent, x, y, z, scale, light = false) {
    const fixture = group(x, y, z, parent);
    fixture.scale.setScalar(scale);
    mesh(lathe([[0, 0], [.27, 0], [.29, .09], [.25, .14], [0, .14]], 8), dark, fixture, 0, 0, 0);
    mesh(new T.CylinderGeometry(.32, .22, .62, 4, 1), amber, fixture, 0, .43, 0).rotation.y = Math.PI / 4;
    for (const dx of [-1, 1]) {
      for (const dz of [-1, 1]) {
        const strut = box(fixture, dark, dx * .19, .44, dz * .19, .038, .64, .038);
        strut.rotation.z = -dx * .10;
        strut.rotation.x = dz * .10;
      }
    }
    mesh(lathe([[0,.69],[.37,.69],[.38,.73],[.27,.83],[.11,.98],[0,1.01]], 8), dark, fixture, 0, 0, 0);
    blob(fixture, snow, 0, .91, 0, .26, .11, .26);
    blob(fixture, gold, 0, 1.06, 0, .07, .086, .07);
    if (light) {
      const position = fixture.getWorldPosition(new T.Vector3());
      warmLight(position.x, position.y + scale * .36, position.z + scale * .31, 8.5 * scale, 6);
    }
  }

  function lamp(x, z) {
    const pole = outskirts(x, z);
    mesh(lathe([[0,0],[.33,0],[.35,.08],[.26,.7],[.33,.75],[.33,.88],[.16,.95],
      [.11,2.72],[.19,2.82],[.20,2.98],[0,3.0]], 12), dark, pole, 0, 0, 0);
    blob(pole, snow, 0, .05, 0, .63, .21, .48);
    blob(pole, snow, 0, .88, 0, .31, .105, .31);
    lantern(pole, 0, 2.89, 0, 1.05, true);
    for (const sign of [-1, 1]) {
      blob(pole, pine, sign * .12, 2.22, .16, .13, .40, .09).rotation.z = -sign * .30;
      blob(pole, red, sign * .21, 2.54, .19, .29, .14, .10).rotation.z = sign * .32;
      blob(pole, red, sign * .11, 2.29, .22, .085, .28, .046).rotation.z = sign * .43;
    }
    blob(pole, red, 0, 2.54, .29, .115, .13, .07);
    trackForeground(pole, .63, 3.6);
  }
  lamp(-8.77, 1.13);
  lamp(8.77, 1.13);
  lamp(10.6, 5.75);
  lamp(-6.8, 9.6);

  function windows(parent, x, y, z, width, height) {
    box(parent, cedar, x, y, z, width + .18, height + .20, .15);
    box(parent, warm, x, y, z + .085, width, height, .04);
    box(parent, wood, x, y, z + .13, .066, height, .055);
    box(parent, wood, x, y + .03, z + .13, width, .065, .056);
    box(parent, cream, x, y - height * .53, z + .11, width + .19, .085, .22);
  }

  function roofSnow(width, depth, surfaceHeight, phase, thickness) {
    const sides = 96;
    const layers = [
      [.14, .97], [.31, 1], [.51, 1], [.68, .99], [.82, .93], [.90, .80],
      [.95, .60], [.98, .38], [1, .12], [1, -.19], [.98, -.42], [.93, -.55], [.85, -.59],
    ];
    const positions = [0, surfaceHeight(0) + thickness, 0];
    const faces = [];

    for (const [radius, lift] of layers) {
      for (let i = 0; i < sides; i++) {
        const angle = i * Math.PI * 2 / sides;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const ripple = .012 * Math.sin(5 * angle + phase) + .008 * Math.cos(9 * angle - phase);
        const edge = radius ** 4;
        const outline = radius * (1 + ripple * edge);
        const x = Math.sign(cos) * Math.abs(cos) ** .19 * width * .5 * outline;
        const z = Math.sign(sin) * Math.abs(sin) ** .19 * depth * .5 * outline;
        const drift = 1 + .17 * Math.sin(x * 2.1 + z * 1.7 + phase) + .10 * Math.cos(z * 3.2 - x * .8);
        const overhang = edge * (.024 + .032 * Math.sin(x * 3.6 + phase) ** 2);
        positions.push(x, surfaceHeight(x) + thickness * lift * drift - overhang, z);
      }
    }

    for (let i = 0; i < sides; i++) faces.push(0, 1 + (i + 1) % sides, i + 1);
    for (let layer = 0; layer < layers.length - 1; layer++) {
      const first = 1 + layer * sides;
      const outer = first + sides;
      for (let i = 0; i < sides; i++) {
        const next = (i + 1) % sides;
        faces.push(first + i, first + next, outer + i, first + next, outer + next, outer + i);
      }
    }

    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    return geometry;
  }

  const wreathBase = new T.TorusGeometry(.215, .047, 8, 44);
  const wreathGreens = ['#254b39', '#3c6946', '#507851'].map(color => material(color));
  const wreathBerries = material('#b43642', { roughness: .48 });
  const wreathRibbon = material('#ce4c4b');
  const wreathLeaves = wreathGreens.map(() => []);
  for (let i = 0; i < 20; i++) {
    const angle = i * Math.PI * 2 / 20;
    for (let leaf = 0; leaf < 3; leaf++) {
      const bend = leaf - 1;
      const radius = .216 + bend * .031;
      const geometry = sphere.clone()
        .scale(.086 - Math.abs(bend) * .011, .023, .031)
        .rotateZ(angle + 1.16 - bend * .62)
        .translate(Math.cos(angle) * radius, Math.sin(angle) * radius, .019 + (1 - Math.abs(bend)) * .021);
      wreathLeaves[(i + leaf) % wreathGreens.length].push(geometry);
    }
  }
  const wreathSprigs = wreathLeaves.map(leaves => {
    const geometry = mergeGeometries(leaves);
    leaves.forEach(leaf => leaf.dispose());
    return geometry;
  });

  function hangWreath(entrance) {
    const wreath = group(0, 1.67, 1.744, entrance);
    mesh(wreathBase, pine, wreath, 0, 0, 0);
    wreathSprigs.forEach((sprigs, i) => mesh(sprigs, wreathGreens[i], wreath, 0, 0, 0));
    for (const angle of [.18, 2.29, 3.77, 5.18]) {
      const x = Math.cos(angle) * .222;
      const y = Math.sin(angle) * .222;
      blob(wreath, wreathBerries, x - .021, y, .062, .025, .025, .024);
      blob(wreath, wreathBerries, x + .022, y + .012, .069, .021, .021, .021);
      blob(wreath, wreathBerries, x + .004, y - .031, .073, .022, .022, .023);
    }
    for (const side of [-1, 1]) {
      blob(wreath, wreathRibbon, side * .070, .225, .083, .087, .041, .028).rotation.z = side * .27;
      box(wreath, wreathRibbon, side * .050, .149, .077, .043, .125, .014).rotation.z = side * .31;
    }
    blob(wreath, red, 0, .222, .106, .035, .036, .026);
  }

  function buildCabin(x, z, angle, scale = 1) {
    const cabin = outskirts(x, z);
    cabin.rotation.y = angle;
    cabin.scale.setScalar(scale);
    const roof = material('#684250');
    const fascia = material('#9b6655');
    const timber = [cedar, material('#a46d50'), material('#986047')];
    box(cabin, plinth, 0, .16, 0, 4.75, .32, 3.32);
    for (let i = 0; i < 10; i++) {
      box(cabin, timber[i % 3], 0, .40 + i * .27, 0, 4.57, .28, 2.9);
    }
    for (let i = 0; i < 7; i++) {
      box(cabin, timber[i % 3], .35, 3.10 + i * .222, 0, 4.3 - i * .60, .24, 2.87);
    }
    for (const sign of [-1, 1]) {
      const eave = group(.35 + sign * 1.22, 3.85, 0, cabin);
      eave.rotation.z = -sign * .65;
      box(eave, fascia, 0, -.09, 0, 3.06, .25, 3.50);
      box(eave, roof, 0, .045, 0, 3.11, .23, 3.58);
      for (let i = 0; i < 5; i++) {
        blob(eave, amber, -1.30 + i * .63, -.21, 1.76, .061, .085, .061, false);
      }
    }
    // Cap both roof slopes with one drift, softly rounding over the ridge.
    const roofSurface = x => 4.966 - Math.hypot(x, .065) * Math.tan(.65);
    mesh(roofSnow(5.12, 3.75, roofSurface, angle + .55, .19), snow, cabin, .35, 0, 0);
    for (const x of [-2.13, 2.16]) box(cabin, wood, x, 1.55, 1.49, .17, 2.65, .18);
    windows(cabin, -1.41, 1.43, 1.52, .68, .90);
    windows(cabin, 1.67, 1.52, 1.52, .62, .92);
    windows(cabin, .40, 3.65, 1.51, .68, .75);
    const entrance = group(0, 0, 0, cabin);
    box(entrance, wood, 0, 1.25, 1.54, 1.15, 2.05, .14);
    box(entrance, red, 0, 1.25, 1.64, .93, 1.89, .13);
    box(entrance, cedar, 0, 2.21, 1.70, 1.30, .17, .45);
    blob(entrance, snow, 0, 2.32, 1.82, .72, .12, .26);
    blob(entrance, gold, .29, 1.11, 1.725, .058, .062, .045);
    hangWreath(entrance);
    box(entrance, plinth, 0, .19, 1.67, 1.52, .15, .79);
    box(entrance, rim, 0, .075, 1.95, 1.70, .14, .55);
    for (let i = 0; i < 5; i++) {
      box(cabin, i % 2 ? plinth : chimneyStone, -1.20, 3.88 + i * .23, -.17, .55, .24, .59);
    }
    box(cabin, plinth, -1.20, 5.01, -.17, .72, .19, .72);
    mesh(roofSnow(.79, .80, () => 0, .9, .16), snow, cabin, -1.20, 5.13, -.17);
    const rearWindow = group(0, 0, 0, cabin);
    rearWindow.rotation.y = Math.PI;
    windows(rearWindow, -.96, 1.51, 1.48, .68, .86);
    windows(rearWindow, 1.05, 1.51, 1.48, .68, .86);
    const spill = cabin.localToWorld(new T.Vector3(-.14, 1.35, 2.26));
    warmLight(spill.x, spill.y, spill.z, 8, 6);
    trackForeground(cabin, 2.55 * scale, 3.8);
  }
  buildCabin(-6.92, -5.22, 0);
  buildCabin(7.9, 8.65, -2.63, .78);

  function buildShop() {
    const shop = group(plazaShop.x, 0, plazaShop.z);
    box(shop, wood, 0, 1.46, -.04, 3.37, 2.91, 2.54);
    box(shop, cedar, 0, .55, 1.18, 3.48, 1.08, .38);
    for (let i = 0; i < 12; i++) box(shop, i % 3 ? wood : cedar, -1.53 + i * .278, .50, 1.38, .26, .83, .10);
    box(shop, cream, 0, 1.10, 1.36, 3.62, .17, .59);
    // The pane is an open area of uninterrupted glass for existing window items.
    const glass = material('#b87d56', { emissive: '#e59147', emissiveIntensity: .20, roughness: .45 });
    box(shop, glass, 0, 1.99, 1.399, 2.59, 1.74, .035, false);
    box(shop, cedar, 0, 1.67, 1.395, 2.58, .08, .03, false);
    for (let i = 0; i < 6; i++) {
      const x = -.92 + i * .31;
      const mat = i % 3 === 1 ? red : i % 3 === 2 ? pine : gold;
      box(shop, mat, x, 1.30 + i % 2 * .04, 1.414, .18, .25 + i % 2 * .06, .02, false);
      box(shop, gold, x, 1.44 + i % 2 * .05, 1.418, .18, .045, .02, false);
    }
    for (const sign of [-1, 1]) box(shop, wood, sign * 1.48, 1.86, 1.42, .19, 1.65, .17);
    box(shop, cedar, 0, 2.88, 0, 3.66, .35, 2.85);
    mesh(roofSnow(3.77, 2.97, () => 0, 2.1, .21), snow, shop, 0, 3.055, .015);
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * .444;
      const cloth = i % 2 === 0 ? red : cream;
      const stripe = box(shop, cloth, x, 2.61, 1.71, .445, .11, 1.08);
      stripe.rotation.x = .27;
      box(shop, cloth, x, 2.41, 2.21, .446, .28, .10);
      blob(shop, amber, x, 2.79, 1.45, .049, .061, .052, false);
    }
    box(shop, cedar, 0, 3.02, 1.56, 1.50, .73, .20);
    box(shop, wood, 0, 3.03, 1.68, 1.31, .54, .08);
    for (let i = 0; i < 3; i++) {
      box(shop, cream, 0, 3.03, 1.732, .035, .43, .037, false).rotation.z = i * Math.PI / 3;
    }
    lantern(shop, -1.22, 1.18, 1.55, .43);
    const rear = group(0, 0, 0, shop);
    rear.rotation.y = Math.PI;
    windows(rear, -.69, 1.77, 1.35, .72, .66);
    windows(rear, .69, 1.77, 1.35, .72, .66);
    warmLight(plazaShop.x - .45, 1.65, plazaShop.z + 2.27, 6, 5);
    trackForeground(shop, 2.04, 3.5);
  }
  buildShop();

  const bench = outskirts(-6.74, -3.73);
  bench.rotation.y = .12;
  for (const x of [-.89, .89]) {
    box(bench, wood, x, .25, -.35, .16, .50, .16).rotation.x = .16;
    box(bench, wood, x, .27, .36, .16, .54, .16).rotation.x = -.17;
    box(bench, wood, x, .71, -.38, .13, 1.05, .13).rotation.x = -.13;
  }
  box(bench, cedar, 0, .51, 0, 2.27, .14, 1);
  for (let i = 0; i < 2; i++) box(bench, cedar, 0, .84 + i * .26, -.40, 2.26, .22, .15).rotation.x = -.13;
  blob(bench, snow, -.32, .62, -.09, .79, .13, .36);
  blob(bench, snow, .68, 1.19, -.39, .43, .09, .14);
  lantern(root, -4.58 * plazaLayoutScale, .02, -3.55 * plazaLayoutScale, .61, true);

  const carrot = material('#e7863f');
  function buildSnowman(x, z, angle, scale = 1) {
    const snowman = outskirts(x, z);
    snowman.rotation.y = angle;
    snowman.scale.setScalar(scale);
    blob(snowman, snow, 0, .47, 0, .64, .55, .56);
    blob(snowman, snow, 0, 1.09, 0, .49, .47, .44);
    cylinder(snowman, red, 0, .85, 0, .47, .13);
    box(snowman, red, .23, .67, .39, .16, .42, .09).rotation.z = .24;
    const hat = group(0, 1.43, 0, snowman);
    hat.rotation.z = -.12;
    cylinder(hat, pine, 0, 0, 0, .48, .08);
    blob(hat, pine, 0, .16, 0, .36, .26, .36);
    cylinder(hat, gold, 0, .043, 0, .37, .05);
    const nose = mesh(new T.ConeGeometry(.092, .31, 12), carrot, snowman, 0, 1.07, .50);
    nose.rotation.x = Math.PI * .48;
    for (const x of [-.15, .15]) blob(snowman, dark, x, 1.18, .399, .050, .056, .036);
    for (const y of [.46, .67]) blob(snowman, dark, 0, y, .54, .055, .055, .032);

  }
  buildSnowman(8.58, -3.46, -.18);
  buildSnowman(-6.25, 10.5, 2.45, .91);

  function buildIgloo() {
    const igloo = outskirts(-9.7, 7.1);
    igloo.rotation.y = 2.20;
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
    lantern(igloo, 1.04, .01, 2.15, .52, true);
    trackForeground(igloo, 1.92, 3.2);
  }
  buildIgloo();

  const fenceTransforms = [];
  const snowCaps = [];
  for (let i = 0; i < 36; i++) {
    const x = (i - 17.5) * .78;
    if (Math.abs(x) < 3.88) continue;
    fenceTransforms.push({ x, y: .47, z: -5.58 * plazaLayoutScale, scale: [.24, 1.03, .28] });
    if (i < 35) fenceTransforms.push({ x: x + .38, y: .40, z: -5.68 * plazaLayoutScale, scale: [.79, .17, .15] });
    snowCaps.push({ x, y: 1.0, z: -5.58 * plazaLayoutScale, scale: [.15, .105, .17] });
  }
  instances(cube, cedar, fenceTransforms, true);
  instances(sphere, snow, snowCaps, true);

  const woodland = { foliage: [], snow: [], trunk: [] };
  const firNear = createPlazaTree({ detail: 'nearby', snowPatches: 11 });
  const firFar = createPlazaTree({ detail: 'distant', snowPatches: 7 });
  const forestFoliage = material('#ffffff', { vertexColors: true });
  const forestSnow = material('#d8e1f5');
  function woodlandTree(x, z, tall, near = false) {
    const scale = tall / firHeight;
    const rotation = random() * Math.PI * 2;
    const tint = new T.Color(random() > .55 ? '#adc4c5' : '#9bb4ba');
    if (near) {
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
    orbitLimit,
    updateView(position, centerTree) {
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
        const opacity = centerTree ? Math.min(sightline, nearby) : 1;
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
