import * as T from 'three';
import { canopyRadius } from './treeProfile.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const categories = [
  { id: 'tree', name: '트리' }, { id: 'lights', name: '조명' },
  { id: 'window', name: '창문' }, { id: 'gifts', name: '선물' },
];
export const decorations = [
  { id: 'plush-bear', category: 'gifts', name: '크림 테디', detail: '포근한 곰 인형', target: 'floor', color: '#d5bfa0' },
  { id: 'plush-bunny', category: 'gifts', name: '스노우 버니', detail: '긴 귀 토끼 인형', target: 'floor', color: '#eee7da' },
  { id: 'plush-deer', category: 'gifts', name: '윈터 루돌프', detail: '작은 순록 인형', target: 'floor', color: '#b89b7c' },
  { id: 'ball-gold', category: 'tree', name: '샴페인 골드', detail: '볼 오너먼트', target: 'tree', color: '#d5ae58' },
  { id: 'ball-pearl', category: 'tree', name: '스노우 펄', detail: '볼 오너먼트', target: 'tree', color: '#f1e6d1' },
  { id: 'ball-silver', category: 'tree', name: '실버 글라스', detail: '볼 오너먼트', target: 'tree', color: '#bfc9c6' },
  { id: 'ball-red', category: 'tree', name: '크랜베리 레드', detail: '볼 오너먼트', target: 'tree', color: '#c66d5c' },
  { id: 'ball-green', category: 'tree', name: '포레스트 그린', detail: '볼 오너먼트', target: 'tree', color: '#79a778' },
  { id: 'tree-snowflake', category: 'tree', name: '눈송이', target: 'tree', color: '#faf5e8', hangs: true, treeClearance: .15 },
  { id: 'tree-icicle', category: 'tree', name: '고드름', target: 'tree', color: '#ecf5ff', hangs: true, treeClearance: .15 },
  { id: 'tree-gift', category: 'tree', name: '미니 선물 상자', target: 'tree', color: '#557856', hangs: true,
    wrap: { size: [.28, .23, .25], lid: '#63855e', ribbon: '#e7c17b' } },
  { id: 'tree-gift-dots', category: 'tree', name: '레드 도트 상자', target: 'tree', color: '#aa3f47', hangs: true,
    wrap: { size: [.28, .23, .25], pattern: 'dots', accent: '#f7ce91', lid: '#b74c50', ribbon: '#f2daae' } },
  { id: 'tree-gift-plaid', category: 'tree', name: '네이비 체크 상자', target: 'tree', color: '#314966', hangs: true,
    wrap: { size: [.28, .23, .25], pattern: 'plaid', accent: '#88b1c6', lid: '#456881', ribbon: '#e7bd77' } },
  { id: 'tree-gift-stripes', category: 'tree', name: '크림 줄무늬 상자', target: 'tree', color: '#f0d6ab', hangs: true,
    wrap: { size: [.28, .23, .25], pattern: 'stripes', accent: '#b77853', lid: '#f1dbb7', ribbon: '#ad4e4a' } },
  { id: 'tree-stocking', category: 'tree', name: '크리스마스 양말', target: 'tree', color: '#a84349', hangs: true },
  { id: 'tree-stocking-plaid', category: 'tree', name: '그린 체크 양말', target: 'tree', color: '#35583d', hangs: true,
    pattern: 'plaid', accent: '#c3b777' },
  { id: 'tree-stocking-dots', category: 'tree', name: '블루 도트 양말', target: 'tree', color: '#456c97', hangs: true,
    pattern: 'dots', accent: '#f2e3c8' },
  { id: 'tree-stocking-stripes', category: 'tree', name: '베리 줄무늬 양말', target: 'tree', color: '#914064', hangs: true,
    pattern: 'stripes', accent: '#e8acb4' },
  { id: 'pinecone', category: 'tree', name: '솔방울', target: 'tree', color: '#826044' },
  { id: 'topper', category: 'tree', name: '별 모양 꼭대기 장식', target: 'topper', color: '#d5ae58' },
  { id: 'led', category: 'lights', name: 'LED 줄전구', target: 'tree', color: '#e9c46e' },
  { id: 'star-light', category: 'lights', name: '별 모양 조명', target: 'window', color: '#e9c46e' },
  { id: 'snowflake', category: 'window', name: '눈송이 스티커', target: 'window', color: '#f1e6d1' },
  { id: 'paper-star', category: 'window', name: '종이 별', target: 'window', color: '#f1e6d1' },
  { id: 'hanging', category: 'window', name: '매달이 오너먼트', target: 'window', color: '#d5ae58' },
  { id: 'gift-round', category: 'gifts', name: '크림 원형 상자', target: 'floor', color: '#e9d5ae',
    wrap: { size: [.64, .40, .64], round: true, lid: '#efe1c3', ribbon: '#9d252c' } },
  { id: 'gift-square', category: 'gifts', name: '레드 도트 상자', target: 'floor', color: '#b92e30',
    wrap: { size: [.77, .68, .71], pattern: 'dots', accent: '#db6250', lid: '#b92e30', ribbon: '#c5a059' } },
  { id: 'gift-rectangle', category: 'gifts', name: '그린 체크 상자', target: 'floor', color: '#244638',
    wrap: { size: [.83, .32, .52], pattern: 'plaid', accent: '#769271', lid: '#315440', ribbon: '#d1b67e' } },
  { id: 'gift-striped', category: 'gifts', name: '레드 줄무늬 상자', target: 'floor', color: '#a92f35',
    wrap: { size: [.48, .43, .46], pattern: 'stripes', accent: '#e47766', lid: '#bd4645', ribbon: '#e8cd8d' } },
  { id: 'gift-tall', category: 'gifts', name: '아이보리 키 큰 상자', target: 'floor', color: '#e8d4a6',
    wrap: { size: [.40, .88, .35], lid: '#f2e2bf', ribbon: '#416447' } },
];
export const decorationById = Object.fromEntries(decorations.map(item => [item.id, item]));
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

// Each decoration owns its geometries/materials so removing a group is safe.
export function createDecoration(id, lit = true) {
  const item = decorationById[id];
  const group = id === 'tree-icicle' ? createTreeIcicle(.5, lit) : new T.Group();
  group.userData.decorationId = id;
  if (id === 'tree-icicle') return group;
  const material = (color, metalness = .15) => new T.MeshStandardMaterial({ color, metalness, roughness: .56 });
  const isBall = id.startsWith('ball-');
  const main = isBall
    ? new T.MeshPhysicalMaterial({
      color: item.color, metalness: .18, roughness: .39,
      clearcoat: .3, clearcoatRoughness: .28,
    })
    : material(item.color, .12);
  const gold = material('#c6aa6d', .38), white = material('#f0e9da');
  const wire = material('#71684c');
  const luminous = material(lit ? '#fff0be' : '#817c71');
  luminous.emissive.set('#ffda9a'); luminous.emissiveIntensity = lit ? 1.35 : 0;
  luminous.userData.decorationLight = true;
  const ledMaterials = id === 'led' ? ['#f4c542', '#cf4036', '#3eaa5a', '#527dd1'].map(color => {
    const mat = material(color, 0);
    mat.emissive.set(color);
    mat.emissiveIntensity = lit ? 1.45 : 0;
    mat.userData.decorationLight = true;
    return mat;
  }) : [];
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
  } else if (id.startsWith('tree-stocking')) {
    main.metalness = 0;
    main.roughness = .88;
    white.metalness = 0;
    white.roughness = .88;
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
  } else if (id === 'led') {
    const points=[];
    let bulbIndex = 0;
    for(let i=0;i<=60;i++) {const x=(i/60-.5)*1.15,y=-.12*Math.cos(x*Math.PI/1.15);points.push([x,y,.03]);if(i%5===0){const b=mesh(new T.SphereGeometry(.026,8,6),ledMaterials[bulbIndex++%ledMaterials.length],x,y,.03);b.castShadow=false;}}
    line(points);
  } else if (item.wrap) {
    const { size: [width, height, depth], round, pattern, lid, ribbon } = item.wrap;
    const lidHeight = .074;
    const top = height + lidHeight;
    const ribbonWidth = Math.min(width, depth) * .16;
    const ribbonMaterial = material(ribbon, .10);
    main.roughness = .9;
    main.metalness = 0;
    if (pattern) {
      main.map = wrappingTexture(item.color, item.wrap);
      main.color.set('#ffffff');
    }
    mesh(round
      ? roundParcelGeometry(width / 2, height, .028)
      : new RoundedBoxGeometry(width, height, depth, 3, .045), main, 0, height / 2);
    mesh(round
      ? roundParcelGeometry(width / 2 + .023, lidHeight, .022)
      : new RoundedBoxGeometry(width + .045, lidHeight, depth + .045, 3, .030),
    material(lid, 0), 0, height + lidHeight / 2);

    // Lay the ribbons over the lid and run them down the sides of rectangular parcels.
    box(ribbonWidth, .013, depth + .036, ribbonMaterial, 0, top + .006);
    if (!round) {
      box(width + .036, .013, ribbonWidth, ribbonMaterial, 0, top + .006);
      for (const side of [-1, 1]) {
        box(ribbonWidth, height, .009, ribbonMaterial, 0, height / 2, side * depth / 2);
        box(.009, height, ribbonWidth, ribbonMaterial, side * width / 2, height / 2);
        box(ribbonWidth, lidHeight, .009, ribbonMaterial, 0, height + lidHeight / 2, side * (depth + .045) / 2);
        box(.009, lidHeight, ribbonWidth, ribbonMaterial, side * (width + .045) / 2, height + lidHeight / 2);
      }
    }
    const bowSize = Math.min(width, depth) * .21;
    for (const side of [-1, 1]) {
      const loop = mesh(new T.TorusGeometry(bowSize, bowSize * .26, 10, 24),
        ribbonMaterial, side * bowSize * .82, top + bowSize * .54);
      loop.scale.set(1, .58, .89);
      loop.rotation.set(-.85, 0, side * .22);
    }
    mesh(new T.SphereGeometry(bowSize * .40, 12, 8), ribbonMaterial, 0, top + bowSize * .39);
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
  for(const mat of [main,gold,white,wire,luminous,...ledMaterials]) if(!used.has(mat))mat.dispose();
  return group;
}
export function createTreeGarland(surfaceRadius) {
  const group = new T.Group();
  const main = new T.MeshStandardMaterial({
    color: '#be9455', metalness: .13, roughness: .79, side: T.DoubleSide,
  });
  const gold = new T.MeshStandardMaterial({
    color: '#d3ab6c', metalness: .18, roughness: .75, side: T.DoubleSide,
  });
  const mesh = (geometry, material) => group.add(new T.Mesh(geometry, material));

  const turns = 3.05;
  const startHeight = .82;
  const endHeight = 4.68;
  // Sample the outer needles along the spiral, then interpolate to keep the band smooth.
  const sampleCount = 140;
  const offsets = Array.from({ length: sampleCount + 1 }, (_, i) => {
    const t = i / sampleCount;
    const y = startHeight + t * (endHeight - startHeight);
    const angle = .36 + t * Math.PI * 2 * turns;
    return Math.max(0, surfaceRadius(y, angle) - canopyRadius(y, angle));
  });
  const clearance = (t) => {
    const index = T.MathUtils.clamp(t, 0, 1) * sampleCount;
    const lower = Math.floor(index);
    return T.MathUtils.lerp(offsets[lower], offsets[Math.min(lower + 1, sampleCount)], index - lower);
  };
  const point = (t, drop = 0, relief = 0) => {
    const y = startHeight + t * (endHeight - startHeight);
    const angle = .36 + t * Math.PI * 2 * turns;
    const radius = canopyRadius(y - drop, angle) + .065 + relief + clearance(t);
    return [Math.cos(angle) * radius, y - drop, Math.sin(angle) * radius];
  };

  const path = [];
  const band = [];
  const bandIndices = [];
  const fringe = [];
  const steps = 560;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const width = .091 - .029 * t;
    const top = point(t);
    path.push(top);
    band.push(...top, ...point(t, width * .23, .014), ...point(t, width * .46, .009));
    if (i === steps) break;

    const row = i * 3;
    bandIndices.push(row, row + 1, row + 3, row + 3, row + 1, row + 4);
    bandIndices.push(row + 1, row + 2, row + 4, row + 4, row + 2, row + 5);

    const looseEnd = width * (.80 + .09 * Math.sin(i * 2.4));
    const left = point(t + .10 / steps, width * .39, .010);
    const right = point(t + .90 / steps, width * .39, .010);
    const tipLeft = point(t + .23 / steps, looseEnd - .008, .017);
    const tip = point(t + .54 / steps, looseEnd, .019);
    const tipRight = point(t + .83 / steps, looseEnd - .008, .018);
    fringe.push(...left, ...tipLeft, ...tip, ...left, ...tip, ...right, ...right, ...tip, ...tipRight);
  }
  for (const [vertices, surface, indices] of [[band, main, bandIndices], [fringe, gold]]) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    if (indices) geometry.setIndex(indices);
    geometry.computeVertexNormals();
    mesh(geometry, surface);
  }
  const cord = new T.CatmullRomCurve3(path.map(([x, y, z]) => new T.Vector3(x, y, z)));
  mesh(new T.TubeGeometry(cord, steps, .010, 8, false), gold);
  return group;
}

export function disposeDecoration(group) {
  const materials = new Set();
  group.traverse(o => { o.geometry?.dispose(); if(o.material) materials.add(o.material); });
  const maps = new Set();
  materials.forEach(material => {
    if (material.map) maps.add(material.map);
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
