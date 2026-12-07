import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function makeTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const windowCenter = { x: 1.1, y: 3.37 };
const windowScale = .8;
const glassWidth = 4.84;
const glassHeight = 4.46;
const sillY = -2.35;
const lowerTrimY = -2.28;
const horizontalTrimHeight = .22;

export const windowOpening = {
  left: windowCenter.x - glassWidth * windowScale / 2,
  right: windowCenter.x + glassWidth * windowScale / 2,
  bottom: windowCenter.y - glassHeight * windowScale / 2,
  top: windowCenter.y + glassHeight * windowScale / 2,
  z: -2.12,
};

export function buildRoom(scene) {
  let seed = 581;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }

  const wallBrick = makeTexture(512, 512, (ctx) => {
    ctx.fillStyle = '#9e7d65';
    ctx.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 8; row++) {
      for (let col = -1; col < 4; col++) {
        const x = col * 128 + (row % 2) * 64;
        const y = row * 64;
        const lightness = 50 + random() * 4;
        const hue = 17 + random() * 7;
        const clay = ctx.createLinearGradient(x, y, x + 112, y + 64);
        clay.addColorStop(0, `hsl(${hue} 18% ${lightness + 3}%)`);
        clay.addColorStop(.52, `hsl(${hue} 20% ${lightness}%)`);
        clay.addColorStop(1, `hsl(${hue} 19% ${lightness - 2}%)`);
        ctx.fillStyle = clay;
        ctx.beginPath();
        ctx.roundRect(x + 1.5, y + 1.5, 125, 61, 7);
        ctx.fill();
        ctx.fillStyle = '#ffd7b30b';
        ctx.fillRect(x + 6, y + 3, 116, 2);
        ctx.fillStyle = '#4620160d';
        ctx.fillRect(x + 5, y + 59, 118, 2);
      }
    }
  });

  function paintWoodGrain(ctx, x, y, width, height, grainCount) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    for (let i = 0; i < grainCount; i++) {
      const startX = x - width * .35 + random() * width;
      const startY = y + random() * height;
      const length = width * (.38 + random() * .68);
      const bend = (random() - .5) * height * .14;
      const color = random() < .62 ? '61, 29, 24' : '243, 191, 153';
      const grain = ctx.createLinearGradient(startX, 0, startX + length, 0);
      grain.addColorStop(0, `rgba(${color}, 0)`);
      grain.addColorStop(.37, `rgba(${color}, .065)`);
      grain.addColorStop(.62, `rgba(${color}, .045)`);
      grain.addColorStop(1, `rgba(${color}, 0)`);
      ctx.strokeStyle = grain;
      ctx.lineWidth = .48 + random() * 1.15;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(startX + length * .3, startY + bend, startX + length * .67, startY - bend, startX + length, startY);
      ctx.stroke();
    }
    ctx.restore();
  }

  const flooring = makeTexture(768, 768, (ctx) => {
    ctx.fillStyle = '#4c3028';
    ctx.fillRect(0, 0, 768, 768);
    for (let row = 0; row < 12; row++) {
      const y = row * 64;
      for (let col = -1; col < 3; col++) {
        const x = col * 256 + (row % 3) * 85;
        const hue = 12 + random() * 5;
        const tone = 34 + random() * 3;
        const stain = ctx.createLinearGradient(x, y, x + 84, y + 64);
        stain.addColorStop(0, `hsl(${hue} 33% ${tone + .8}%)`);
        stain.addColorStop(.46, `hsl(${hue} 33% ${tone + 1.7}%)`);
        stain.addColorStop(1, `hsl(${hue} 31% ${tone - .9}%)`);
        ctx.fillStyle = stain;
        ctx.fillRect(x + .6, y + .7, 254.8, 62.6);
        paintWoodGrain(ctx, x + .6, y + .7, 254.8, 62.6, 7);
      }
    }
  });

  const woodGrain = makeTexture(512, 256, (ctx) => {
    const stain = ctx.createLinearGradient(0, 0, 410, 256);
    stain.addColorStop(0, '#e8cba2');
    stain.addColorStop(.44, '#dfbd93');
    stain.addColorStop(1, '#d4af84');
    ctx.fillStyle = stain;
    ctx.fillRect(0, 0, 512, 256);
    paintWoodGrain(ctx, 0, 0, 512, 256, 44);
  });

  const weave = makeTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#b9b9b9';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 32; row++) {
      for (let col = 0; col < 32; col++) {
        const x = col * 8;
        const y = row * 8;
        const horizontal = (row + col) % 2 === 0;
        ctx.fillStyle = random() < .5 ? '#eeeeee' : '#d8d8d8';
        ctx.fillRect(x + 1, y + 1, horizontal ? 7 : 5, horizontal ? 5 : 7);
        ctx.fillStyle = '#8e8e8e';
        ctx.fillRect(x + (horizontal ? 1 : 5), y + (horizontal ? 6 : 1), horizontal ? 7 : 1, horizontal ? 1 : 7);
      }
    }
  });

  const night = makeTexture(512, 512, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#172843');
    sky.addColorStop(1, '#3b687d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = i % 5 === 0 ? '#dbf5eeb0' : '#d2eaec59';
      ctx.beginPath();
      ctx.arc(random() * 512, random() * 512, .5 + random() * 2.3, 0, 2 * Math.PI);
      ctx.fill();
    }
  });

  function mountainTexture(color, points) {
    return makeTexture(1024, 512, (ctx) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const curve of points.slice(1)) ctx.bezierCurveTo(...curve);
      ctx.lineTo(1024, 512);
      ctx.lineTo(0, 512);
      ctx.fill();
    });
  }

  const farMountains = mountainTexture('#809eaf', [
    [0, 401], [85, 391, 150, 332, 228, 357],
    [294, 374, 347, 315, 401, 326], [451, 336, 496, 398, 557, 387],
    [652, 371, 702, 313, 767, 346], [863, 394, 937, 351, 1024, 374],
  ]);
  const nearMountains = mountainTexture('#b6cdd9', [
    [0, 465], [106, 463, 160, 423, 251, 414],
    [400, 385, 524, 476, 651, 449], [793, 421, 854, 382, 1024, 438],
  ]);

  const plaid = makeTexture(128, 128, (ctx) => {
    ctx.fillStyle = '#95604e';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#39564ab9';
    ctx.fillRect(0, 0, 44, 128);
    ctx.fillRect(0, 0, 128, 44);
    ctx.fillStyle = '#f1d0a494';
    for (const offset of [14, 52, 102]) {
      ctx.fillRect(offset, 0, 3, 128);
      ctx.fillRect(0, offset, 128, 3);
    }
    for (let i = 0; i < 128; i += 2) {
      ctx.fillStyle = i % 4 ? '#e9d0ac29' : '#25141028';
      ctx.fillRect(i, 0, 1, 128);
      ctx.fillRect(0, i, 128, 1);
    }
  });

  const materials = [];
  const snowSprite = makeTexture(32, 32, (ctx) => {
    const glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(.38, '#ffffffdf');
    glow.addColorStop(1, '#ffffff00');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 32, 32);
  });
  const textures = [wallBrick, flooring, woodGrain, weave, night, farMountains, nearMountains, plaid, snowSprite];
  function material(options) {
    const result = new T.MeshStandardMaterial({ roughness: .85, ...options });
    materials.push(result);
    return result;
  }
  function repeat(texture, x, y) {
    const copy = texture.clone();
    copy.wrapS = copy.wrapT = T.RepeatWrapping;
    copy.repeat.set(x, y);
    textures.push(copy);
    return copy;
  }
  function mesh(geometry, surface, x, y, z, parent = scene) {
    const item = new T.Mesh(geometry, surface);
    item.position.set(x, y, z);
    item.receiveShadow = true;
    parent.add(item);
    return item;
  }
  const box = (w, h, d, surface, x, y, z, parent) => mesh(new T.BoxGeometry(w, h, d), surface, x, y, z, parent);
  const rounded = (w, h, d, surface, x, y, z, parent) =>
    mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(.13, w * .45, h * .45, d * .45)), surface, x, y, z, parent);
  const pane = (w, h, surface, x, y, z, parent) => mesh(new T.PlaneGeometry(w, h), surface, x, y, z, parent);

  function texturedSurface(texture, bumpScale, options) {
    return material({ map: texture, ...(bumpScale > 0 && { bumpMap: texture, bumpScale }), ...options });
  }

  const foliageMaterial = material({ vertexColors: true, roughness: .94 });
  const walnut = texturedSurface(woodGrain, 0, { color: '#c79d6e', roughness: .84 });
  const windowFrame = material({ color: '#ddc5a4', roughness: .83 });
  const windowTrim = material({ color: '#f1dfc2', roughness: .83 });
  const brass = material({ color: '#c29a62', metalness: .31, roughness: .58 });
  const cream = material({ color: '#ebcfaa', roughness: .73 });
  const fabric = material({ map: repeat(plaid, 3, 2), bumpMap: repeat(weave, 5, 4), bumpScale: .001, roughness: .98 });
  const floor = pane(20, 16, texturedSurface(repeat(flooring, 2.5, 2.3), 0, { roughness: .86 }), 0, -.061, 2);
  floor.rotation.x = -Math.PI / 2;
  const wallHeight = 13;
  const brickWidth = 1.16;
  const brickHeight = .43;
  function brickWall(width, x, z) {
    const texture = repeat(wallBrick, width / (4 * brickWidth), wallHeight / (8 * brickHeight));
    // The pale mortar is brighter than the clay, so invert the bump to recess it.
    const surface = material({ map: texture, bumpMap: texture, bumpScale: -.006, color: '#e6e0db', roughness: 1 });
    return pane(width, wallHeight, surface, x, 6.44, z);
  }
  brickWall(20, 2, -2.62);
  brickWall(14, -5.2, 4.38).rotation.y = Math.PI / 2;
  box(20, .17, .13, walnut, 2, .04, -2.56);
  box(.13, .17, 14, walnut, -5.14, .04, 4.38);

  const windowAssembly = new T.Group();
  windowAssembly.position.set(windowCenter.x, windowCenter.y, 0);
  windowAssembly.scale.set(windowScale, windowScale, 1);
  scene.add(windowAssembly);
  rounded(5.12, 4.66, .18, windowFrame, 0, 0, -2.51, windowAssembly);
  const glass = material({ map: night, emissiveMap: night, emissive: '#ffffff', emissiveIntensity: .57 });
  pane(glassWidth, glassHeight, glass, 0, 0, -2.4, windowAssembly).receiveShadow = false;
  for (const x of [-2.45, 0, 2.45]) rounded(.20, 4.56, .24, windowTrim, x, -.01, -2.28, windowAssembly);
  for (const y of [lowerTrimY, -.14, 2.23]) {
    rounded(5.05, horizontalTrimHeight, .24, windowTrim, 0, y, -2.28, windowAssembly);
  }
  rounded(5.26, .13, .46, windowFrame, 0, sillY, -2.34, windowAssembly);

  // Sample each ridge where the camera ray would hit a plane behind the glass.
  // Both layers remain clipped to the exact dimensions of the window opening.
  for (const [map, depth, z, order] of [
    [farMountains, 1.5, -2.395, -2], [nearMountains, 3.5, -2.39, -1],
  ]) {
    const ridge = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ridgeMap: { value: map }, ridgeDepth: { value: depth } },
      vertexShader: `
        varying vec2 glassUv;
        varying vec3 glassPosition;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          glassUv = uv;
          glassPosition = world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
      fragmentShader: `
        uniform sampler2D ridgeMap;
        uniform float ridgeDepth;
        varying vec2 glassUv;
        varying vec3 glassPosition;
        void main() {
          vec3 viewRay = glassPosition - cameraPosition;
          vec2 parallax = ridgeDepth * viewRay.xy / max(-viewRay.z, 0.1);
          vec2 ridgeUv = glassUv * vec2(0.56, 0.86) + vec2(0.24, 0.06);
          ridgeUv += parallax * vec2(0.115, 0.14);
          gl_FragColor = texture2D(ridgeMap, ridgeUv);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    materials.push(ridge);
    const ridgePane = pane(glassWidth, glassHeight, ridge, 0, 0, z, windowAssembly);
    ridgePane.receiveShadow = false;
    ridgePane.renderOrder = order;
  }

  const snowLayers = [
    { count: 54, size: .034, opacity: .52, speed: .25, drift: .045 },
    { count: 25, size: .056, opacity: .76, speed: .47, drift: .11 },
  ].map(({ count, size, opacity, speed, drift }) => {
    const flakes = Array.from({ length: count }, () => ({
      x: random(),
      y: random(),
      phase: random() * Math.PI * 2,
      speed: speed * (.72 + random() * .55),
    }));
    const positions = new T.BufferAttribute(new Float32Array(count * 3), 3);
    positions.setUsage(T.DynamicDrawUsage);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', positions);
    const surface = new T.PointsMaterial({
      color: '#eff9ff', map: snowSprite, size: size * windowScale, opacity,
      transparent: true, alphaTest: .025, depthWrite: false,
    });
    materials.push(surface);
    const snow = new T.Points(geometry, surface);
    snow.frustumCulled = false;
    windowAssembly.add(snow);
    return { flakes, positions, drift };
  });

  const fireplace = new T.Group();
  fireplace.position.x = windowCenter.x;
  fireplace.scale.set(1.15, 1.15, 1);
  scene.add(fireplace);
  const hearthFront = -2.025;
  const masonry = texturedSurface(repeat(wallBrick, .48, .32), .003, { color: '#e0aa89' });
  const mantel = texturedSurface(woodGrain, 0, { color: '#695046', roughness: .87 });
  const mantelY = .91;
  const mantelHeight = .085;
  const firebox = material({ color: '#33201a', roughness: 1 });
  const stone = material({ color: '#6c5e56' });
  const charredWood = material({ color: '#633828', roughness: 1 });
  const iron = material({ color: '#352d27', metalness: .26, roughness: .83 });
  const flameGradient = makeTexture(8, 128, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 128, 0, 0);
    gradient.addColorStop(0, '#ffdc80');
    gradient.addColorStop(.35, '#ffab48');
    gradient.addColorStop(.76, '#ed6028');
    gradient.addColorStop(1, '#ab3e23');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 8, 128);
  });
  textures.push(flameGradient);
  const outerFlame = new T.MeshBasicMaterial({ map: flameGradient, toneMapped: false });
  const innerFlame = material({ color: '#ffbc60', emissive: '#ffac48', emissiveIntensity: .66 });
  materials.push(outerFlame);
  const ember = material({ color: '#641e12', emissive: '#f84c0e', emissiveIntensity: .60 });

  function arch(radius, topOfSides, bottom) {
    const shape = new T.Shape();
    shape.moveTo(-radius, bottom);
    shape.lineTo(radius, bottom);
    shape.lineTo(radius, topOfSides);
    shape.absellipse(0, topOfSides, radius, radius * .71, 0, Math.PI, false);
    shape.closePath();
    return shape;
  }

  const opening = arch(.58, .37, .054);
  const facade = new T.Shape();
  facade.moveTo(-1.07, -.025);
  facade.lineTo(1.07, -.025);
  facade.lineTo(1.07, .885);
  facade.lineTo(-1.07, .885);
  facade.closePath();
  facade.holes.push(opening);
  const brickShell = new T.ExtrudeGeometry(facade, {
    depth: .53,
    bevelEnabled: false,
  });
  const brickUV = brickShell.getAttribute('uv');
  const { start, count } = brickShell.groups[0];
  for (let index = start; index < start + count; index++) {
    brickUV.setXY(index, brickUV.getX(index) / 2.14 + .5, (brickUV.getY(index) + .025) / .91);
  }
  mesh(brickShell, masonry, 0, 0, hearthFront - .53, fireplace);
  rounded(2.32, .085, .73, stone, 0, .015, -2.21, fireplace);
  rounded(2.24, mantelHeight, .61, mantel, 0, mantelY, -2.24, fireplace);
  mesh(new T.ShapeGeometry(opening), firebox, 0, 0, hearthFront - .45, fireplace);

  const mantelSurface = mantelY + mantelHeight / 2;
  const ornamentWood = material({ color: '#793b32', map: woodGrain, roughness: .68 });
  const snowInside = material({ color: '#f3eee0', emissive: '#dfa35d', emissiveIntensity: .22 });
  const warmWindows = material({ color: '#ffe8a9', emissive: '#ffb43d', emissiveIntensity: 1.45 });
  const evergreen = material({ color: '#3d654f', emissive: '#42684c', emissiveIntensity: .32 });
  const roof = material({ color: '#865b4b', emissive: '#9e6a48', emissiveIntensity: .20 });
  const globe = new T.Group();
  globe.position.set(.24, mantelSurface, -2.095);
  fireplace.add(globe);
  mesh(new T.CylinderGeometry(.163, .168, .048, 36), ornamentWood, 0, .024, 0, globe).castShadow = true;
  mesh(new T.CylinderGeometry(.148, .157, .012, 36), brass, 0, .05, 0, globe);
  mesh(new T.CylinderGeometry(.137, .138, .018, 32), snowInside, 0, .065, 0, globe);
  box(.105, .071, .074, ornamentWood, .040, .109, .006, globe);
  const cabinRoof = mesh(new T.ConeGeometry(.083, .065, 4), roof, .040, .175, .006, globe);
  cabinRoof.rotation.y = Math.PI / 4;
  for (const x of [.020, .063]) {
    box(.021, .028, .004, warmWindows, x, .111, .045, globe);
  }
  for (const [radius, y] of [[.051, .117], [.039, .148], [.024, .177]]) {
    mesh(new T.ConeGeometry(radius, .058, 12), evergreen, -.064, y, .016, globe);
  }

  const globeRadius = .129;
  const globeCenterY = .157;
  const globeGlass = new T.MeshPhysicalMaterial({
    color: '#f3f3eb', transparent: true, opacity: .25, depthWrite: false,
    roughness: .18, clearcoat: 1, clearcoatRoughness: .14,
  });
  materials.push(globeGlass);
  const paneGlass = mesh(new T.SphereGeometry(globeRadius, 36, 24), globeGlass, 0, globeCenterY, 0, globe);
  paneGlass.scale.x = 1.21;
  paneGlass.receiveShadow = false;
  paneGlass.renderOrder = 2;
  const flurryGeometry = new T.BufferGeometry();
  const flurryPositions = [];
  for (let index = 0; index < 26; index++) {
    const angle = index * 2.39996;
    const radius = .057 + (index % 5) * .009;
    flurryPositions.push(Math.cos(angle) * radius, .095 + (index % 9) * .015, Math.sin(angle) * radius);
  }
  flurryGeometry.setAttribute('position', new T.Float32BufferAttribute(flurryPositions, 3));
  const flurrySurface = new T.PointsMaterial({
    color: '#fff3dc', map: snowSprite, size: .015, transparent: true, depthWrite: false,
  });
  materials.push(flurrySurface);
  const flurry = new T.Points(flurryGeometry, flurrySurface);
  globe.add(flurry);
  const globeLight = new T.PointLight('#ffd19a', .07, .44);
  globeLight.position.set(0, .17, .075);
  globe.add(globeLight);

  const musicBox = new T.Group();
  musicBox.position.set(.76, mantelSurface, -2.12);
  musicBox.rotation.y = .12;
  fireplace.add(musicBox);
  rounded(.43, .082, .26, ornamentWood, 0, .041, 0, musicBox).castShadow = true;
  rounded(.39, .020, .22, mantel, 0, .084, 0, musicBox);
  rounded(.43, .014, .26, brass, 0, .024, 0, musicBox);
  const lid = new T.Group();
  lid.position.set(0, .09, -.117);
  lid.rotation.x = -.36;
  musicBox.add(lid);
  rounded(.43, .172, .029, ornamentWood, 0, .086, 0, lid).castShadow = true;
  rounded(.36, .115, .009, brass, 0, .087, .017, lid);
  rounded(.33, .090, .010, ornamentWood, 0, .087, .022, lid);
  const barrel = mesh(new T.CylinderGeometry(.039, .039, .22, 20), brass, -.039, .112, .019, musicBox);
  barrel.rotation.z = Math.PI / 2;
  for (const x of [.096, .108, .120, .132, .144]) {
    box(.006, .009, .075, brass, x, .099, .031, musicBox);
  }
  rounded(.056, .024, .017, brass, 0, .058, .132, musicBox);

  const hearthGlowOpacity = .46;
  const glow = new T.MeshBasicMaterial({
    map: snowSprite, color: '#ff7130', transparent: true, opacity: hearthGlowOpacity,
    depthWrite: false, blending: T.AdditiveBlending,
  });
  materials.push(glow);
  const glowGeometry = new T.ShapeGeometry(opening);
  const glowPositions = glowGeometry.getAttribute('position');
  const glowUV = glowGeometry.getAttribute('uv');
  for (let index = 0; index < glowUV.count; index++) {
    glowUV.setXY(index, .5 + glowPositions.getX(index) / 1.12, .5 + (glowPositions.getY(index) - .19) / .82);
  }
  mesh(glowGeometry, glow, 0, 0, hearthFront - .448, fireplace);

  // Individual voussoirs surround the opening and give the brick arch depth.
  const archBrick = material({ color: '#a36249' });
  for (let i = 0; i < 9; i++) {
    const angle = (i + .5) * Math.PI / 9;
    const piece = box(.20, .17, .10, archBrick,
      .66 * Math.cos(angle), .37 + .48 * Math.sin(angle), hearthFront + .018, fireplace);
    piece.rotation.z = angle - Math.PI / 2;
  }
  for (const side of [-1, 1]) {
    for (const y of [.13, .29]) {
      box(.18, .14, .10, archBrick, side * .66, y, hearthFront + .018, fireplace);
    }
    const log = mesh(new T.CylinderGeometry(.073, .085, .62, 12), charredWood,
      side * .19, .159, hearthFront - .15, fireplace);
    log.rotation.set(.23 * side, 0, Math.PI / 2 - .34 * side);
  }
  for (const [x, z, width] of [[-.26, -.16, .06], [-.13, -.22, .072], [.04, -.15, .093], [.18, -.23, .067], [.28, -.16, .049]]) {
    const coal = mesh(new T.IcosahedronGeometry(width, 1), ember, x, .104, hearthFront + z, fireplace);
    coal.scale.set(1, .54, .7);
  }
  box(.77, .034, .045, iron, 0, .104, hearthFront - .035, fireplace);
  box(.77, .023, .038, iron, 0, .175, hearthFront - .035, fireplace);
  for (const x of [-.33, -.165, 0, .165, .33]) {
    mesh(new T.CylinderGeometry(.014, .018, .143, 8), iron, x, .147, hearthFront - .035, fireplace);
    mesh(new T.ConeGeometry(.023, .039, 8), iron, x, .230, hearthFront - .035, fireplace);
  }

  function flameShape(width, height, lean) {
    const shape = new T.Shape();
    shape.moveTo(-width * .45, 0);
    shape.bezierCurveTo(-width, height * .36, lean, height * .59, lean, height);
    shape.bezierCurveTo(lean + width, height * .67, width, height * .12, width * .45, 0);
    shape.closePath();
    const geometry = new T.ShapeGeometry(shape);
    const position = geometry.getAttribute('position');
    const uv = geometry.getAttribute('uv');
    for (let index = 0; index < uv.count; index++) {
      uv.setXY(index, .5, position.getY(index) / height);
    }
    return geometry;
  }

  const flames = [
    { x: -.22, z: -.25, width: .12, height: .18, lean: .038, phase: .4 },
    { x: -.07, z: -.31, width: .16, height: .29, lean: -.045, phase: 2.6 },
    { x: .034, z: -.20, width: .095, height: .16, lean: -.04, phase: 3.75 },
    { x: .17, z: -.26, width: .13, height: .22, lean: .05, phase: 5.1 },
  ].map(({ x, z, width, height, lean, phase }) => {
    const tongue = new T.Group();
    tongue.position.set(x, .14, hearthFront + z);
    tongue.rotation.y = -.30;
    mesh(flameShape(width, height, lean), outerFlame, 0, 0, 0, tongue);
    mesh(flameShape(width * .53, height * .65, lean * .3), innerFlame, 0, 0, .006, tongue);
    fireplace.add(tongue);
    return { tongue, phase };
  });

  const fireLight = new T.PointLight('#ffa554', .43, 1.46);
  fireLight.position.set(0, .27, hearthFront - .08);
  fireplace.add(fireLight);
  const fireIntensity = fireLight.intensity;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const sofa = new T.Group();
  sofa.rotation.y = Math.PI / 2;
  sofa.position.set(-4.48, -.06, .72);
  scene.add(sofa);
  const sofaWeave = repeat(weave, 1.8, 1.8);
  const sofaFabric = material({ color: '#f1dfc6', bumpMap: sofaWeave, bumpScale: .002, roughness: 1 });
  const sofaFrame = material({ color: '#e4cbaa', bumpMap: sofaWeave, bumpScale: .002, roughness: 1 });
  const seatCushion = new RoundedBoxGeometry(.96, .28, .78, 4, .128);
  const backCushion = new RoundedBoxGeometry(.98, .65, .31, 4, .147);
  const armRoll = new T.CapsuleGeometry(.177, .66, 8, 20);
  rounded(2.48, .36, 1.02, sofaFrame, 0, .32, 0, sofa);
  rounded(2.40, .88, .26, sofaFrame, 0, .70, -.39, sofa).rotation.x = -.08;
  for (const side of [-1, 1]) {
    rounded(.34, .53, 1.01, sofaFrame, side * 1.09, .525, .018, sofa);
    mesh(armRoll, sofaFabric, side * 1.09, .771, .015, sofa).rotation.x = Math.PI / 2;
    mesh(seatCushion, sofaFabric, side * .49, .562, .071, sofa);
    mesh(backCushion, sofaFabric, side * .49, .884, -.233, sofa).rotation.x = -.14;
    for (const z of [-.36, .36]) {
      mesh(new T.CylinderGeometry(.062, .045, .15, 12), walnut, side * 1.01, .075, z, sofa);
    }
  }
  for (const [side, color] of [[-1, '#a0444c'], [1, '#517052']]) {
    const pillowFabric = material({ color, bumpMap: weave, bumpScale: .0015, roughness: .98 });
    const pillow = rounded(.51, .46, .24, pillowFabric, side * .66, .895, -.025, sofa);
    pillow.rotation.set(-.20, 0, side * -.20);
  }
  sofa.traverse((part) => {
    if (part.isMesh) part.castShadow = true;
  });

  const floorLamp = new T.Group();
  floorLamp.position.set(-4.61, -.06, -.99);
  scene.add(floorLamp);
  mesh(new T.CylinderGeometry(.26, .30, .08, 32), brass, 0, .04, 0, floorLamp).castShadow = true;
  mesh(new T.CylinderGeometry(.038, .048, 2.05, 16), brass, 0, 1.08, 0, floorLamp).castShadow = true;
  mesh(new T.CylinderGeometry(.075, .055, .18, 16), brass, 0, 2.08, 0, floorLamp);
  const shade = material({ color: '#f5e9d6', bumpMap: weave, bumpScale: .002, emissive: '#d68f46', emissiveIntensity: .32, side: T.DoubleSide });
  mesh(new T.CylinderGeometry(.29, .43, .46, 40, 1, true), shade, 0, 2.31, 0, floorLamp);
  const shadeTrim = new T.TorusGeometry(1, .025, 8, 40);
  for (const [radius, y] of [[.29, 2.54], [.43, 2.08]]) {
    const rim = mesh(shadeTrim, shade, 0, y, 0, floorLamp);
    rim.rotation.x = Math.PI / 2;
    rim.scale.setScalar(radius);
  }

  const stockingPlaid = makeTexture(128, 192, (ctx) => {
    ctx.fillStyle = '#9e3d34';
    ctx.fillRect(0, 0, 128, 192);
    ctx.translate(64, 96);
    ctx.rotate(-Math.PI / 5);
    for (let offset = -150; offset <= 150; offset += 40) {
      ctx.fillStyle = '#365a42b8';
      ctx.fillRect(offset, -178, 16, 356);
      ctx.fillRect(-178, offset, 356, 16);
      ctx.fillStyle = '#e0b168c4';
      ctx.fillRect(offset + 18, -178, 2.5, 356);
      ctx.fillRect(-178, offset + 18, 356, 2.5);
    }
  });

  const stockingDots = makeTexture(128, 192, (ctx) => {
    ctx.fillStyle = '#e8c99b';
    ctx.fillRect(0, 0, 128, 192);
    const colors = ['#a54435', '#54774b', '#b7813f'];
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 6; col++) {
        ctx.fillStyle = colors[(col + row * 2) % colors.length];
        ctx.beginPath();
        ctx.arc(col * 25 + (row % 2) * 12, row * 25 + 8, 3.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  const stockingHolly = makeTexture(128, 192, (ctx) => {
    ctx.fillStyle = '#a23734';
    ctx.fillRect(0, 0, 128, 192);
    ctx.fillStyle = '#2b6242';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(78, 56);
      ctx.scale(side, 1);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(14, -7, 19, 9);
      ctx.quadraticCurveTo(11, 7, 10, 16);
      ctx.quadraticCurveTo(5, 11, 3, 15);
      ctx.quadraticCurveTo(-3, 9, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#d2604d';
    for (const [x, y] of [[75, 54], [81, 54], [78, 59]]) {
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  textures.push(stockingPlaid, stockingDots, stockingHolly);

  const sockShape = new T.Shape();
  sockShape.moveTo(-.18, .03);
  sockShape.bezierCurveTo(-.16, -.14, -.13, -.30, -.17, -.40);
  sockShape.bezierCurveTo(-.22, -.49, -.37, -.51, -.377, -.64);
  sockShape.bezierCurveTo(-.39, -.77, -.25, -.80, -.16, -.75);
  sockShape.bezierCurveTo(-.06, -.70, -.02, -.62, .09, -.60);
  sockShape.bezierCurveTo(.20, -.58, .22, -.50, .20, -.40);
  sockShape.bezierCurveTo(.18, -.24, .19, -.10, .185, .03);
  sockShape.closePath();

  const cuffShape = new T.Shape();
  cuffShape.moveTo(-.168, -.083);
  cuffShape.bezierCurveTo(-.216, -.079, -.220, -.056, -.219, .003);
  cuffShape.bezierCurveTo(-.218, .062, -.217, .108, -.174, .108);
  cuffShape.quadraticCurveTo(-.010, .085, .174, .111);
  cuffShape.bezierCurveTo(.217, .116, .224, .071, .220, .015);
  cuffShape.bezierCurveTo(.218, -.061, .208, -.081, .169, -.085);
  cuffShape.quadraticCurveTo(.025, -.106, -.168, -.083);
  cuffShape.closePath();

  function stockingGeometry(shape, depth, bevel) {
    const geometry = new T.ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelSegments: 5, bevelSize: bevel,
      bevelThickness: bevel * .55, curveSegments: 16,
    });
    const positions = geometry.getAttribute('position');
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (positions.getX(i) + .41) / .68, (positions.getY(i) + .82) / .96);
    }
    return geometry;
  }

  const stockings = [
    { x: -4.58, map: stockingPlaid, tilt: .24, y: 3.77 },
    { x: -3.95, map: stockingDots, tilt: .24, y: 3.78 },
    { x: -3.29, map: stockingHolly, tilt: .19, y: 3.80 },
    { x: -2.66, color: '#285039', tilt: .20, y: 3.81 },
  ];
  const cuff = material({ color: '#f0d9b7', bumpMap: weave, bumpScale: .001, roughness: 1 });
  const hook = material({ color: '#523c2c', metalness: .24, roughness: .68 });
  const stockingDisplay = new T.Group();
  stockingDisplay.rotation.y = Math.PI / 2;
  stockingDisplay.position.set(-2.55, 0, -2.94);
  scene.add(stockingDisplay);
  for (const { x, y, map, color, tilt } of stockings) {
    const group = new T.Group();
    group.position.set(x, y, -2.54);
    group.rotation.z = tilt;
    stockingDisplay.add(group);

    const knit = material({ map: map ?? null, color: color ?? '#ffffff', bumpMap: weave, bumpScale: .001, roughness: 1 });
    mesh(stockingGeometry(sockShape, .027, .023), knit, 0, 0, .014, group).castShadow = true;
    mesh(stockingGeometry(cuffShape, .036, .021), cuff, 0, 0, .015, group).castShadow = true;
    const loop = mesh(new T.TorusGeometry(.046, .01, 8, 20), hook, .084, .141, .014, group);
    loop.scale.x = .53;
  }

  const rug = mesh(new T.CircleGeometry(1, 64), fabric, -1.08, -.056, .12);
  rug.rotation.x = -Math.PI / 2;
  rug.scale.set(2.48, 1.86, 1);

  const seating = new T.Group();
  seating.position.set(-1.50, -.06, 3.14);
  seating.rotation.y = .12;
  scene.add(seating);
  const tabletop = texturedSurface(woodGrain, 0, { color: '#fff1ca', roughness: .84 });
  const furnitureWood = texturedSurface(woodGrain, 0, { color: '#d2aa72', roughness: .83 });
  const roundedTop = new T.LatheGeometry([
    [0, -.081], [.88, -.081], [.95, -.068], [.986, -.045], [1, -.008],
    [.993, .026], [.966, .057], [.91, .073], [0, .073],
  ].map(([radius, y]) => new T.Vector2(radius, y)), 52);
  const topPositions = roundedTop.getAttribute('position');
  const topUV = roundedTop.getAttribute('uv');
  for (let index = 0; index < topUV.count; index++) {
    topUV.setXY(index, .5 + topPositions.getX(index) * .5, .5 + topPositions.getZ(index) * .5);
  }
  const up = new T.Vector3(0, 1, 0);

  function splayedLeg(parent, x, z, y, spread, width) {
    const base = new T.Vector3(x * spread, 0, z * spread);
    const top = new T.Vector3(x, y, z);
    const midpoint = base.clone().lerp(top, .5);
    const leg = mesh(new T.CylinderGeometry(width, width * .70, base.distanceTo(top), 14),
      furnitureWood, midpoint.x, midpoint.y, midpoint.z, parent);
    leg.quaternion.setFromUnitVectors(up, top.sub(base).normalize());
    leg.castShadow = true;
  }

  const table = new T.Group();
  seating.add(table);
  const top = mesh(roundedTop, tabletop, 0, .58, 0, table);
  top.scale.set(1.06, 1, .55);
  top.castShadow = true;
  for (const x of [-.66, .66]) {
    for (const z of [-.24, .24]) splayedLeg(table, x, z, .534, 1.18, .062);
  }

  for (const [x, z, angle] of [[-1.32, -.30, -.12], [1.30, -.20, .36]]) {
    const stool = new T.Group();
    stool.position.set(x, 0, z);
    stool.rotation.y = angle;
    seating.add(stool);
    const seat = mesh(roundedTop, tabletop, 0, .43, 0, stool);
    seat.scale.set(.35, .92, .35);
    seat.castShadow = true;
    for (const legX of [-.15, .15]) {
      for (const legZ of [-.15, .15]) splayedLeg(stool, legX, legZ, .394, 1.29, .046);
    }
    for (const side of [-1, 1]) {
      rounded(.37, .048, .048, furnitureWood, 0, .17, side * .18, stool).castShadow = true;
    }
  }
  seating.updateMatrixWorld(true);
  const seatingBounds = seating.children.map(furniture => new T.Box3().setFromObject(furniture));

  const flame = material({ color: '#ffda8d', emissive: '#ff9740', emissiveIntensity: 1.7 });
  const candleBaseY = windowCenter.y + (lowerTrimY + horizontalTrimHeight / 2) * windowScale;
  for (const [offset, height] of [[1.48, .26], [1.74, .34]]) {
    const x = windowCenter.x + offset;
    mesh(new T.CylinderGeometry(.11, .13, .035, 18), brass, x, candleBaseY + .0175, -2.27);
    mesh(new T.CylinderGeometry(.064, .068, height, 18), cream, x, candleBaseY + .035 + height / 2, -2.27);
    mesh(new T.SphereGeometry(.033, 12, 8), flame, x, candleBaseY + .065 + height, -2.27).scale.y = 1.8;
  }
  const candleLight = new T.PointLight('#ffcea5', .8, 3.4);
  candleLight.position.set(windowCenter.x + 1.61, candleBaseY + .47, -1.82);
  const lampLight = new T.PointLight('#ffd5a8', 1.55, 4.6);
  lampLight.position.set(.18, 2.10, 0);
  scene.add(candleLight);
  floorLamp.add(lampLight);

  return {
    foliageMaterial,
    seating,
    seatingBounds,
    animate(timeMs) {
      const seconds = timeMs / 1000;
      const motion = reducedMotion.matches ? 0 : 1;
      const snowfallTime = seconds * motion;
      flurry.rotation.y = snowfallTime * .26;
      // Keep the particles behind the mullions and inside the window frame.
      for (const { flakes, positions, drift } of snowLayers) {
        flakes.forEach((flake, index) => {
          const fall = flake.y - snowfallTime * flake.speed / (4.3 * windowScale);
          const y = fall - Math.floor(fall);
          const sway = Math.sin(snowfallTime * 1.2 + flake.phase) * drift;
          const x = (flake.x - .5) * 4.60 + sway;
          positions.setXYZ(index, x, -2.16 + y * 4.30, -2.385);
        });
        positions.needsUpdate = true;
      }
      for (const { tongue, phase } of flames) {
        const rise = Math.sin(seconds * 5.2 + phase) * .11
          + Math.sin(seconds * 8.6 + phase * 2) * .06;
        tongue.scale.set(1 - motion * rise * .42, 1 + motion * rise, 1);
        tongue.rotation.z = motion * (
          Math.sin(seconds * 3.3 + phase) * .13 + Math.sin(seconds * 6.9 + phase) * .045
        );
      }
      // Use a softer variation for reflected light than for the flame tips.
      const flicker = Math.sin(seconds * 4.1) * .045 + Math.sin(seconds * 7.3) * .025;
      fireLight.intensity = fireIntensity * (1 + motion * flicker);
      glow.opacity = hearthGlowOpacity + motion * flicker;
    },
    dispose() {
      textures.forEach((texture) => texture.dispose());
      materials.forEach((surface) => surface.dispose());
    },
  };
}
