import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { decorationById } from './decorationCatalog.js';
import { plinthStoneRadius, plinthWidthScale } from './placement.js';
import { WISH_KIND } from './wish.js';
import { paintWishFace, WISH_FACE_SIZE } from './wishFace.js';
export { categories, decorations, decorationById } from './decorationCatalog.js';

function glitterTexture() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cell = (x >> 1) + (y >> 1) * (size / 2);
      const hash = Math.imul(cell + 1, 0x9e3779b1) >>> 0;
      const value = hash % 17 === 0 ? 255 : 21;
      pixels.set([value, value, value, 255], (y * size + x) * 4);
    }
  }
  const texture = new T.DataTexture(pixels, size, size);
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function wrappingTexture(color, { pattern, accent }) {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  const paper = new T.Color(color).convertLinearToSRGB();
  const ink = new T.Color(accent).convertLinearToSRGB();
  const shade = new T.Color();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const warp = x % 32;
      const weft = y % 32;
      const dotX = (x + (y < size / 2 ? 16 : 0)) % 32 - 16;
      const dotY = y % 64 - 32;
      let coverage;
      if (pattern === 'dots') {
        coverage = Math.min(1, Math.max(0, 8 - Math.hypot(dotX, dotY)));
      } else if (pattern === 'plaid') {
        coverage = .28 * (Number(warp < 9) + Number(weft < 9));
        if (warp === 12 || weft === 12) coverage = .8;
      } else {
        coverage = x % 16 < 6 ? 1 : 0;
      }

      shade.copy(paper).lerp(ink, coverage);
      pixels.set([shade.r * 255, shade.g * 255, shade.b * 255, 255], (y * size + x) * 4);
    }
  }

  const texture = new T.DataTexture(pixels, size, size);
  texture.colorSpace = T.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function starGeometry(radius = .32, innerRatio = .44, points = 5) {
  const shape = new T.Shape();
  for (let i = 0; i < points * 2; i++) {
    const angle = i * Math.PI / points + Math.PI / 2, r = radius * (i % 2 ? innerRatio : 1);
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(angle) * r, Math.sin(angle) * r);
  }
  shape.closePath();
  return new T.ExtrudeGeometry(shape, { depth: .055, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, steps: 1 });
}

function roundParcelGeometry(radius, height, bevel) {
  const bottom = -height / 2;
  const top = height / 2;
  return new T.LatheGeometry([
    [0, bottom], [radius - bevel, bottom], [radius - bevel * .3, bottom + bevel * .3],
    [radius, bottom + bevel], [radius, top - bevel],
    [radius - bevel * .3, top - bevel * .3], [radius - bevel, top], [0, top],
  ].map(([r, y]) => new T.Vector2(r, y)), 40);
}

function giftContactShadow(width, depth, round) {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / (size - 1) - .5) * 2;
      const v = (y / (size - 1) - .5) * 2;
      const distance = round ? Math.hypot(u, v) : Math.hypot(
        Math.max(0, Math.abs(u) - .48), Math.max(0, Math.abs(v) - .48),
      ) / .52;
      pixels[(y * size + x) * 4 + 3] = Math.round(255 * (1 - T.MathUtils.smoothstep(
        distance, round ? .45 : .08, 1,
      )));
    }
  }
  const map = new T.DataTexture(pixels, size, size);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  const shadow = new T.Mesh(new T.PlaneGeometry(width * 1.55, depth * 1.55),
    new T.MeshBasicMaterial({ map, transparent: true, opacity: .36, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .024;
  shadow.raycast = () => {};
  return shadow;
}

function giftGlowTexture() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  const bulbs = [[.21, .21], [.76, .18], [.33, .48], [.69, .56], [.16, .76], [.82, .83]];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const v = y / (size - 1);
      const distance = Math.min(...bulbs.map(([bx, by]) => Math.hypot(u - bx, v - by)));
      const glow = 1 - T.MathUtils.smoothstep(distance, .01, .14);
      const core = 1 - T.MathUtils.smoothstep(distance, .009, .035);
      const grain = (Math.imul(y * size + x + 1, 0x9e3779b1) >>> 24) / 255;
      const edge = T.MathUtils.smoothstep(Math.min(u, v, 1 - u, 1 - v), 0, .08);
      const offset = (y * size + x) * 4;
      pixels.set([
        edge * (49 + grain ** 3 * 42 + glow * 79 + core * 85),
        edge * (5 + grain ** 3 * 10 + glow * 39 + core * 171),
        edge * (2 + glow * 11 + core * 124),
        255,
      ], offset);
    }
  }
  const texture = new T.DataTexture(pixels, size, size);
  texture.colorSpace = T.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function luminousWrapTexture() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + .5) / size;
      const v = (y + .5) / size;
      const grain = (Math.imul(y * size + x + 1, 0x9e3779b1) >>> 24) / 255;
      const fibers = Math.max(
        Math.sin(x * .74 + y * .31 + 2.3 * Math.sin(y * .12)),
        Math.sin(x * .43 - y * .83 + 1.5 * Math.sin(x * .09)),
        Math.sin(x * .2 + y * .54 + 1.7 * Math.sin((x - y) * .1)),
      ) ** 12;
      const center = 1 - T.MathUtils.smoothstep(Math.hypot(u - .5, (v - .47) * .85), .06, .7);
      const edge = T.MathUtils.smoothstep(Math.min(u, v, 1 - u, 1 - v), 0, .075);
      const value = 92 + edge * (29 + 61 * center + 42 * fibers + 29 * grain ** 3);
      pixels.set([value, value, value, 255], (y * size + x) * 4);
    }
  }
  const map = new T.DataTexture(pixels, size, size);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

function giftLightSpill(width, depth, color) {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4).fill(255);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const radius = Math.hypot(x / (size - 1) - .5, y / (size - 1) - .5) * 2;
      pixels[(y * size + x) * 4 + 3] = 255 * (1 - T.MathUtils.smoothstep(radius, .32, 1));
    }
  }
  const map = new T.DataTexture(pixels, size, size);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  const material = new T.MeshBasicMaterial({
    color, map, blending: T.AdditiveBlending, opacity: .23, transparent: true, depthWrite: false,
  });
  // Fade out on the raised stone edge so the light stays on the receiving surface.
  material.onBeforeCompile = shader => {
    shader.uniforms.plinthRadius = { value: plinthStoneRadius * plinthWidthScale };
    shader.vertexShader = 'varying vec3 spillWorld;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nspillWorld = (modelMatrix * vec4(position, 1.0)).xyz;',
    );
    shader.fragmentShader = 'varying vec3 spillWorld;\nuniform float plinthRadius;\n'
      + shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        if (spillWorld.y > 0.2) {
          diffuseColor.a *= 1.0 - smoothstep(plinthRadius - 0.15, plinthRadius, length(spillWorld.xz));
        }
      `);
  };
  const spill = new T.Mesh(new T.PlaneGeometry(width * 2.5, depth * 2.5), material);
  spill.rotation.x = -Math.PI / 2;
  spill.position.y = .023;
  spill.renderOrder = -1;
  spill.raycast = () => {};
  return spill;
}

function ribbonLoopGeometry(size, side) {
  const curve = new T.CatmullRomCurve3([
    [0, .10, 0], [.51, .86, .05], [1.18, .94, .06], [1.32, .48, .02], [.83, .21, 0], [0, .10, 0],
  ].map(([x, y, z]) => new T.Vector3(side * x * size, y * size, z * size)));
  const positions = [];
  const indices = [];
  const segments = 24;
  for (let index = 0; index <= segments; index++) {
    const t = index / segments;
    const point = curve.getPoint(t);
    const halfWidth = size * (.18 + .15 * Math.sin(Math.PI * t));
    const twist = halfWidth * Math.sin(t * Math.PI) * .40;
    positions.push(point.x, point.y - twist, point.z - halfWidth,
      point.x, point.y + twist, point.z + halfWidth);
    const i = index * 2;
    if (index < segments) indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Each decoration owns its geometries/materials so removing a group is safe.
export function createDecoration(id, lit = true, wish) {
  const item = decorationById[id];
  const group = id === 'tree-icicle' ? createTreeIcicle(.5, lit) : new T.Group();
  group.userData.decorationId = id;
  if (id === 'tree-icicle') return group;
  const material = (color, metalness = .15) => new T.MeshStandardMaterial({ color, metalness, roughness: .56 });
  const isBall = id.startsWith('ball-');
  const isTree = item.target === 'tree';
  const main = isBall
    ? new T.MeshPhysicalMaterial({
      color: item.color, metalness: .62, roughness: item.glitter ? .34 : .22,
      clearcoat: .85, clearcoatRoughness: .15,
      emissive: item.color, emissiveIntensity: item.glitter ? 1.3 : .12,
      emissiveMap: item.glitter ? glitterTexture() : null,
    })
    : material(item.color, isTree ? .44 : .12);
  if (isTree && !isBall) main.roughness = .32;
  const gold = material('#c6aa6d', .38), white = material('#f0e9da');
  const wire = material('#71684c');
  const luminous = material(lit ? '#fff0be' : '#817c71');
  luminous.emissive.set('#ffda9a'); luminous.emissiveIntensity = lit ? 1.35 : 0;
  luminous.userData.decorationLight = true;
  const mesh = (geometry, mat, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(geometry, mat); m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true; group.add(m); return m;
  };
  const box = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z);
  const line = (points, mat = wire, radius = .009) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), Math.max(8, points.length * 3), radius, 5, false), mat);
  if (id.startsWith('plush-')) {
    const bunny=id==='plush-bunny', deer=id==='plush-deer';
    main.metalness=0; main.roughness=1; white.metalness=0; white.roughness=1;
    const face=material('#3d342e',0), inner=material('#b59a82',0), scarf=material('#526554',0);
    scarf.roughness=1;
    const soft=(mat,x,y,z,sx,sy,sz)=>{const m=mesh(new T.SphereGeometry(1,28,20),mat,x,y,z);m.scale.set(sx,sy,sz);return m;};
    soft(main,0,.49,0,.34,.4,.26);
    soft(white,0,.46,.225,.235,.28,.07);
    for(const side of [-1,1]) {
      const arm=soft(main,side*.33,.48,.02,.13,.25,.14);arm.rotation.z=side*.27;
      soft(main,side*.23,.145,.19,.19,.145,.24);
      soft(white,side*.23,.145,.395,.11,.085,.035);
      const ear=soft(main,side*.235,bunny?1.37:1.11,-.025,bunny?.115:.145,bunny?.36:.15,.10);ear.rotation.z=side*-.13;
      const inset=soft(inner,side*.235,bunny?1.39:1.12,.06,bunny?.060:.083,bunny?.245:.085,.025);inset.rotation.z=side*-.13;
    }
    soft(main,0,.91,.015,.345,.30,.28);
    soft(white,0,.80,.265,.18,.12,.08);
    for(const side of [-1,1]) {
      soft(face,side*.112,.945,.273,.024,.029,.014);
      soft(white,side*.112-.006,.956,.285,.007,.008,.004);
    }
    soft(face,0,.845,.343,.044,.032,.022);
    line([[0,.82,.345],[0,.79,.346],[-.035,.775,.334]],face,.008);
    line([[0,.79,.346],[.035,.775,.334]],face,.008);
    const collar=mesh(new T.TorusGeometry(.255,.06,10,40),scarf,0,.685,.025);collar.rotation.x=Math.PI/2;
    const tail=soft(scarf,.15,.55,.285,.075,.19,.035);tail.rotation.z=.16;
    soft(gold,.15,.61,.323,.026,.026,.012);
    if(deer) for(const side of [-1,1]) {
      line([[side*.18,1.1,-.06],[side*.25,1.3,-.06],[side*.28,1.46,-.06]],inner,.035);
      line([[side*.25,1.3,-.06],[side*.38,1.38,-.06]],inner,.028);
    }
  } else if (isBall) {
    mesh(new T.SphereGeometry(.19, 24, 18), main);
    mesh(new T.CylinderGeometry(.04,.04,.05,8), gold,0,.22);
  } else if (id === WISH_KIND) {
    const radius = .25;
    const centerY = -.32;
    const centerZ = .08;
    main.metalness = 0;
    main.emissive.set('#ffebc6');
    main.emissiveIntensity = .22;
    const disc = mesh(new T.CylinderGeometry(radius, radius, .044, 48), main, 0, centerY, centerZ);
    disc.rotation.x = Math.PI / 2;
    mesh(new T.CylinderGeometry(.025, .03, .035, 12), gold, 0, -.06, centerZ);
    line([[0, 0, -.075], [0, -.018, .025], [0, -.05, centerZ]], gold, .007);
    if (wish && typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = WISH_FACE_SIZE;
      paintWishFace(canvas, wish);
      const texture = new T.CanvasTexture(canvas);
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = 8;
      let disposed = false;
      texture.addEventListener('dispose', () => { disposed = true; });
      document.fonts.load('32px Jua', wish.text).then(() => {
        if (disposed) return;
        paintWishFace(canvas, wish);
        texture.needsUpdate = true;
      }).catch(() => {});
      const face = new T.MeshLambertMaterial({
        map: texture,
        emissive: '#ffebc6',
        emissiveMap: texture,
        emissiveIntensity: .08,
      });
      mesh(new T.CircleGeometry(radius - .007, 48), face, 0, centerY, centerZ + .023).castShadow = false;
    }
  } else if (id === 'tree-candy-cane') {
    const points = [[-.042, -.36, .10], [-.042, -.16, .10], [-.042, -.101, .10],
      [-.017, -.051, .10], [.031, -.044, .10], [.070, -.074, .10], [.075, -.119, .10]];
    const curve = new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)));
    const radialSegments = 12;
    const indexedTube = new T.TubeGeometry(curve, 48, .029, radialSegments, false);
    const tube = indexedTube.toNonIndexed();
    indexedTube.dispose();
    const colors = new Float32Array(tube.attributes.position.count * 3);
    // Shift the stripe along the tube and around its circumference.
    for (let segment = 0; segment < 48; segment++) {
      for (let side = 0; side < radialSegments; side++) {
        const stripe = (segment + side) % 12 < 6 ? main.color : white.color;
        const faceStart = (segment * radialSegments + side) * 6;
        for (let vertex = 0; vertex < 6; vertex++) stripe.toArray(colors, (faceStart + vertex) * 3);
      }
    }
    tube.setAttribute('color', new T.BufferAttribute(colors, 3));
    const striped = new T.MeshStandardMaterial({ vertexColors: true, roughness: main.roughness, metalness: main.metalness });
    mesh(tube, striped);
    mesh(new T.SphereGeometry(.029, 12, 8), white, ...points[0]);
    mesh(new T.SphereGeometry(.029, 12, 8), white, ...points.at(-1));
    line([[0, 0, -.06], [.01, -.02, .04], [.018, -.045, .10]], gold, .007);
  } else if (id === 'tree-bell') {
    main.metalness = .62;
    main.roughness = .27;
    main.emissive.copy(main.color);
    main.emissiveIntensity = .09;
    const profile = [
      [0, -.07], [.054, -.081], [.088, -.112], [.105, -.216],
      [.146, -.283], [.145, -.3], [.124, -.3], [.085, -.226],
      [.067, -.129], [0, -.099],
    ];
    mesh(new T.LatheGeometry(profile.reverse().map(point => new T.Vector2(...point)), 36), main, 0, 0, .10);
    const rim = mesh(new T.TorusGeometry(.138, .013, 8, 36), gold, 0, -.293, .10);
    rim.rotation.x = Math.PI / 2;
    mesh(new T.SphereGeometry(.031, 14, 10), gold, 0, -.311, .10);
    line([[0, 0, -.06], [0, -.027, .04], [0, -.076, .10]], gold, .010);
  } else if (id === 'tree-ribbon') {
    main.roughness = .39;
    for (const side of [-1, 1]) {
      const loop = mesh(new T.SphereGeometry(1, 18, 12), main, side * .084, -.117, .10);
      loop.scale.set(.102, .067, .030);
      loop.rotation.z = side * .35;
      const tail = new T.Shape();
      tail.moveTo(side * .023, -.145);
      tail.lineTo(side * .070, -.145);
      tail.quadraticCurveTo(side * .077, -.255, side * .125, -.319);
      tail.lineTo(side * .077, -.296);
      tail.lineTo(side * .058, -.328);
      tail.quadraticCurveTo(side * .025, -.25, side * .023, -.145);
      mesh(new T.ExtrudeGeometry(tail, { depth: .012, bevelEnabled: false }), main, 0, 0, .088);
    }
    mesh(new RoundedBoxGeometry(.076, .080, .064, 3, .021), main, 0, -.131, .12);
    line([[0, 0, -.06], [0, -.036, .041], [0, -.107, .09]], gold, .007);
  } else if (id === 'tree-gingerbread') {
    const cookie = new T.Shape();
    cookie.moveTo(-.036, -.145);
    cookie.bezierCurveTo(-.12, -.038, .12, -.038, .036, -.145);
    cookie.bezierCurveTo(.21, -.135, .155, -.228, .061, -.205);
    cookie.bezierCurveTo(.075, -.264, .153, -.341, .071, -.349);
    cookie.quadraticCurveTo(.039, -.35, 0, -.279);
    cookie.quadraticCurveTo(-.039, -.35, -.071, -.349);
    cookie.bezierCurveTo(-.153, -.341, -.075, -.264, -.061, -.205);
    cookie.bezierCurveTo(-.155, -.228, -.21, -.135, -.036, -.145);
    mesh(new T.ExtrudeGeometry(cookie, { depth: .038, bevelSize: .008, bevelThickness: .006, bevelSegments: 2 }), main, 0, 0, .077);
    for (const x of [-.022, .022]) mesh(new T.SphereGeometry(.009, 10, 8), white, x, -.099, .122);
    line([[-.022, -.117, .122], [0, -.125, .122], [.022, -.117, .122]], white, .005);
    for (const y of [-.176, -.214]) mesh(new T.SphereGeometry(.012, 10, 8), white, 0, y, .122);
    line([[0, 0, -.06], [0, -.024, .045], [0, -.059, .10]], gold, .007);
  } else if (id.startsWith('tree-stocking')) {
    main.roughness = .4;
    white.roughness = .42;
    const shape = new T.Shape();
    shape.moveTo(-.092, 0);
    shape.lineTo(.084, 0);
    shape.bezierCurveTo(.077, -.08, .074, -.119, .091, -.173);
    shape.bezierCurveTo(.111, -.237, .078, -.273, .018, -.294);
    shape.bezierCurveTo(-.045, -.317, -.102, -.332, -.151, -.314);
    shape.bezierCurveTo(-.205, -.295, -.221, -.256, -.190, -.226);
    shape.bezierCurveTo(-.164, -.2, -.127, -.198, -.106, -.177);
    shape.bezierCurveTo(-.082, -.153, -.087, -.075, -.092, 0);
    shape.closePath();
    const stocking = new T.ExtrudeGeometry(shape, {
      depth: .026, bevelSize: .019, bevelThickness: .011, bevelSegments: 5, curveSegments: 16,
    });
    if (item.pattern) {
      const positions = stocking.getAttribute('position');
      const uv = stocking.getAttribute('uv');
      for (let index = 0; index < uv.count; index++) {
        uv.setXY(index, (positions.getX(index) + .24) / .39, (positions.getY(index) + .35) / .37);
      }
      main.map = wrappingTexture(item.color, item);
      main.color.set('#ffffff');
    }
    stocking.translate(0, 0, -.013);
    mesh(stocking, main, .022, -.106, .105);
    const cuff = new RoundedBoxGeometry(.217, .086, .117, 5, .040);
    cuff.scale(1, 1, .48);
    mesh(cuff, white, .018, -.106, .105);
    line([[0, 0, -.073], [-.028, -.035, .018], [.012, -.075, .107]], gold, .012);
  } else if (id === 'pinecone') {
    const core = mesh(new T.SphereGeometry(.14,12,12),main);core.scale.y=1.6;
    for(let row=0;row<5;row++) for(let k=0;k<7;k++) {
      const a=k*Math.PI*2/7+row*.4, radius=.12*Math.sin((row+1)*Math.PI/6);
      const scale=mesh(new T.SphereGeometry(.07,7,5),main,Math.cos(a)*radius,(row-2)*.08,Math.sin(a)*radius);
      scale.scale.set(1,.45,1);scale.rotation.z=Math.cos(a)*.3;
    }
  } else if (id === 'topper') {
    luminous.emissiveIntensity = lit ? 2.8 : 0;
    mesh(starGeometry(.31, .32, 8), luminous).castShadow = false;
    const reverseStar = mesh(starGeometry(.28, .32, 8), luminous);
    reverseStar.rotation.y = Math.PI / 2;
    reverseStar.castShadow = false;
  } else if (['paper-star','star-light'].includes(id)) {
    mesh(starGeometry(),id==='star-light'?luminous:main);
    line([[0,.32,0],[0,.65,0]],white,.006);
  } else if (id === 'snowflake' || id === 'tree-snowflake') {
    const flake = id === 'tree-snowflake' ? main : white;
    if (id === 'tree-snowflake') {
      flake.emissive.copy(flake.color);
      flake.emissiveIntensity = lit ? 1.65 : 0;
      flake.userData.decorationLight = true;
    }
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3, point=(r,angle)=>[Math.sin(angle)*r,Math.cos(angle)*r,.01];
      line([[0,0,.01],point(.3,a)],flake,.012);
      for(const direction of [-1,1]) {
        const base=point(.19,a);line([base,[base[0]+Math.sin(a+direction*1.1)*.1,base[1]+Math.cos(a+direction*1.1)*.1,.01]],flake,.01);
      }
    }
    if (id === 'tree-snowflake') {
      const stem = mesh(new T.CylinderGeometry(.009, .009, .19, 6), wire, 0, 0, -.095);
      stem.rotation.x = Math.PI / 2;
    }
  } else if (id === 'hanging') {
    line([[0,0,0],[0,-.55,0]],gold,.007);
    mesh(new T.SphereGeometry(.17,20,16),main,0,-.65);
    mesh(new T.CylinderGeometry(.035,.035,.04,8),gold,0,-.47);
  } else if (item.wrap) {
    const { size: [width, height, depth], round, pattern, lid, ribbon, illuminated, glow } = item.wrap;
    const lidHeight = .074;
    const top = height + lidHeight;
    const lidOverhang = glow ? 0 : .045;
    const ribbonWidth = Math.min(width, depth) * (glow ? .22 : .16);
    const ribbonMaterial = material(ribbon, glow ? .38 : isTree ? .52 : .10);
    if (isTree) ribbonMaterial.roughness = .27;
    else {
      main.roughness = .9;
      main.metalness = 0;
    }
    if (pattern) {
      main.map = wrappingTexture(item.color, item.wrap);
      main.color.set('#ffffff');
    }
    if (illuminated) {
      main.emissive.set('#ffffff');
      main.emissiveMap = giftGlowTexture();
      main.emissiveIntensity = lit ? 1.7 : 0;
      main.userData.decorationLight = true;
      ribbonMaterial.roughness = .68;
      ribbonMaterial.emissive.set(ribbon);
      ribbonMaterial.emissiveIntensity = lit ? .11 : 0;
    }
    if (glow) {
      main.color.multiplyScalar(.38);
      main.emissive.set(glow);
      main.emissiveMap = luminousWrapTexture();
      main.emissiveIntensity = lit ? 2.35 : 0;
      main.userData.decorationLight = true;
      ribbonMaterial.roughness = .38;
      ribbonMaterial.side = T.DoubleSide;
      ribbonMaterial.emissive.set(ribbon);
      ribbonMaterial.emissiveIntensity = lit ? .39 : 0;
      if (lit) group.add(giftLightSpill(width, depth, glow));
    }
    mesh(round
      ? roundParcelGeometry(width / 2, height, .028)
      : new RoundedBoxGeometry(width, height, depth, glow ? 5 : 3, glow ? .108 : .045), main, 0, height / 2);
    mesh(round
      ? roundParcelGeometry(width / 2 + .023, lidHeight, .022)
      : new RoundedBoxGeometry(width + lidOverhang, lidHeight, depth + lidOverhang, glow ? 5 : 3, glow ? .036 : .030),
    glow ? main : material(lid, isTree ? .4 : 0), 0, height + lidHeight / 2);

    // Lay the ribbons over the lid and run them down the sides of rectangular parcels.
    const topRibbonOverhang = glow ? .009 : .036;
    const sideRibbonHeight = glow ? top : height;
    box(ribbonWidth, .013, depth + topRibbonOverhang, ribbonMaterial, 0, top + .006);
    if (!round) {
      box(width + topRibbonOverhang, .013, ribbonWidth, ribbonMaterial, 0, top + .006);
      for (const side of [-1, 1]) {
        box(ribbonWidth, sideRibbonHeight, .009, ribbonMaterial, 0, sideRibbonHeight / 2, side * depth / 2);
        box(.009, sideRibbonHeight, ribbonWidth, ribbonMaterial, side * width / 2, sideRibbonHeight / 2);
        if (lidOverhang) {
          box(ribbonWidth, lidHeight, .009, ribbonMaterial, 0, height + lidHeight / 2, side * (depth + lidOverhang) / 2);
          box(.009, lidHeight, ribbonWidth, ribbonMaterial, side * (width + lidOverhang) / 2, height + lidHeight / 2);
        }
      }
    }
    const bowSize = Math.min(width, depth) * (glow ? .30 : .21);
    for (const side of [-1, 1]) {
      if (glow) {
        const loop = mesh(ribbonLoopGeometry(bowSize, side), ribbonMaterial, 0, top);
        loop.rotation.y = side * -.24;
        continue;
      }
      const loop = mesh(new T.TorusGeometry(bowSize, bowSize * .26, 10, 24),
        ribbonMaterial, side * bowSize * .82, top + bowSize * .54);
      loop.scale.set(1, .58, .89);
      loop.rotation.set(-.85, 0, side * .22);
    }
    mesh(new T.SphereGeometry(bowSize * .40, 12, 8), ribbonMaterial, 0, top + bowSize * .39);
    if (item.category === 'gifts') group.add(giftContactShadow(width, depth, round));
  }
  if (item.hangs && item.wrap) {
    for (const part of group.children) {
      part.position.y -= .44;
      part.position.z += .11;
    }
    line([[0, 0, -.073], [.02, -.055, .022], [0, -.10, .11]], gold, .012);
  }
  if (isBall || id === 'pinecone') {
    for (const part of group.children) {
      part.position.multiplyScalar(.8);
      part.scale.multiplyScalar(.8);
    }
  }
  // Dispose unused materials as well as those attached to meshes.
  const used=new Set(group.children.map(child=>child.material));
  for(const mat of [main,gold,white,wire,luminous]) if(!used.has(mat))mat.dispose();
  return group;
}
export function createTreeLights(positions) {
  const geometry = new T.SphereGeometry(.034, 8, 6);
  const material = new T.MeshStandardMaterial({
    color: '#fff6de', emissive: '#ffe8b7', emissiveIntensity: 2.3,
  });
  const bulbs = new T.InstancedMesh(geometry, material, positions.length);
  const transform = new T.Matrix4();
  positions.forEach((position, index) => {
    const scale = .82 + (index % 7) * .065;
    bulbs.setMatrixAt(index, transform.makeScale(scale, scale, scale).setPosition(position));
  });
  return bulbs;
}

export function disposeDecoration(group) {
  const materials = new Set();
  group.traverse(o => { o.geometry?.dispose(); if(o.material) materials.add(o.material); });
  const maps = new Set();
  materials.forEach(material => {
    if (material.map) maps.add(material.map);
    if (material.emissiveMap) maps.add(material.emissiveMap);
    material.dispose();
  });
  maps.forEach(map => map.dispose());
}

function createTreeIcicle(length, lit) {
  const group = new T.Group();
  const ice = new T.MeshStandardMaterial({ color: '#ecf5ff', metalness: .15, roughness: .27 });
  const glowingIce = ice.clone();
  glowingIce.emissive.set('#d9eaff');
  glowingIce.emissiveIntensity = lit ? 1.7 : 0;
  glowingIce.userData.decorationLight = true;
  const profile = [[0, -1], [.016, -.83], [.031, -.58], [.026, -.42], [.048, -.15], [.036, -.08], [0, -.08]];
  const crystal = new T.Mesh(new T.LatheGeometry(profile.map(([radius, y]) => new T.Vector2(radius, y * length)), 7), glowingIce);
  const hook = new T.Mesh(new T.CylinderGeometry(.008, .008, .08 * length, 6), ice);
  hook.position.y = -.04 * length;
  const stem = new T.Mesh(new T.CylinderGeometry(.007, .007, .16, 6), ice);
  stem.rotation.x = Math.PI / 2;
  stem.position.z = -.08;
  group.add(crystal, hook, stem);
  return group;
}
