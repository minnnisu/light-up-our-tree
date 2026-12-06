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
  { id: 'garland', category: 'tree', name: '골드 가랜드', detail: '트리 둘레 장식', target: 'tree', color: '#d2a25d' },
  { id: 'ribbon', category: 'tree', name: '리본', target: 'tree', color: '#a23f42' },
  { id: 'pinecone', category: 'tree', name: '솔방울', target: 'tree', color: '#826044' },
  { id: 'topper', category: 'tree', name: '별 모양 꼭대기 장식', target: 'topper', color: '#d5ae58' },
  { id: 'led', category: 'lights', name: 'LED 줄전구', target: 'tree', color: '#e9c46e' },
  { id: 'curtain', category: 'lights', name: '커튼 조명', target: 'window', color: '#e9c46e' },
  { id: 'star-light', category: 'lights', name: '별 모양 조명', target: 'window', color: '#e9c46e' },
  { id: 'snowflake', category: 'window', name: '눈송이 스티커', target: 'window', color: '#f1e6d1' },
  { id: 'paper-star', category: 'window', name: '종이 별', target: 'window', color: '#f1e6d1' },
  { id: 'hanging', category: 'window', name: '매달이 오너먼트', target: 'window', color: '#d5ae58' },
  { id: 'gift-round', category: 'gifts', name: '원형 선물 박스', target: 'floor', color: '#a23f42' },
  { id: 'gift-square', category: 'gifts', name: '정사각형 선물 박스', target: 'floor', color: '#627d68' },
  { id: 'gift-rectangle', category: 'gifts', name: '직사각형 선물 박스', target: 'floor', color: '#d5ae58' },
];
export const decorationById = Object.fromEntries(decorations.map(item => [item.id, item]));
export function starGeometry(radius = .32, innerRatio = .44, points = 5) {
  const shape = new T.Shape();
  for (let i = 0; i < points * 2; i++) {
    const angle = i * Math.PI / points + Math.PI / 2, r = radius * (i % 2 ? innerRatio : 1);
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(angle) * r, Math.sin(angle) * r);
  }
  shape.closePath();
  return new T.ExtrudeGeometry(shape, { depth: .055, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, steps: 1 });
}

// Each decoration owns its geometries/materials so removing a group is safe.
export function createDecoration(id, lit = true) {
  const item = decorationById[id], group = new T.Group();
  group.userData.decorationId = id;
  const material = (color, metalness = .15) => new T.MeshStandardMaterial({ color, metalness, roughness: .56 });
  const main = material(item.color, .12);
  if(id.startsWith('ball-')) { main.metalness=.18; main.roughness=.51; }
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
  const bulb = (x,y,z=0) => { const b = mesh(new T.SphereGeometry(.035, 8, 6), luminous,x,y,z); b.castShadow=false; };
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
  } else if (id.startsWith('ball-')) {
    mesh(new T.SphereGeometry(.19, 24, 18), main);
    mesh(new T.CylinderGeometry(.04,.04,.05,8), gold,0,.22);
  } else if (id === 'garland') {
    main.color.set('#ba8a43');
    main.metalness = .16;
    main.roughness = .74;
    main.side = T.DoubleSide;
    gold.color.set('#dcb16a');
    gold.metalness = .23;
    gold.roughness = .67;
    gold.side = T.DoubleSide;

    const turns = 3.05;
    const startHeight = .82;
    const endHeight = 4.68;
    const point = (t, drop = 0, relief = 0) => {
      const y = startHeight + t * (endHeight - startHeight);
      const angle = .36 + t * Math.PI * 2 * turns;
      const radius = canopyRadius(y - drop, angle) + .065 + relief;
      return [Math.cos(angle) * radius, y - drop, Math.sin(angle) * radius];
    };

    const path = [];
    const band = [];
    const fringe = [];
    const steps = 560;
    for (let i = 0; i <= steps; i++) path.push(point(i / steps));
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const next = (i + 1) / steps;
      const width = .091 - .029 * t;
      const a = point(t);
      const b = point(next);
      const c = point(t, width * .44, .007);
      const d = point(next, width * .44, .007);
      band.push(...a, ...c, ...b, ...b, ...c, ...d);

      const looseEnd = width * (.89 + .18 * Math.sin(i * 2.4));
      const left = point(t + .13 / steps, width * .25, .010);
      const right = point(next - .13 / steps, width * .25, .010);
      const tipLeft = point(t + .31 / steps, looseEnd, .023);
      const tipRight = point(next + .02 / steps, looseEnd - .005, .024);
      fringe.push(...left, ...tipLeft, ...right, ...right, ...tipLeft, ...tipRight);
    }
    for (const [vertices, surface] of [[band, main], [fringe, gold]]) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
      geometry.computeVertexNormals();
      mesh(geometry, surface).castShadow = false;
    }
    const cord = new T.CatmullRomCurve3(path.map(([x, y, z]) => new T.Vector3(x, y, z)));
    mesh(new T.TubeGeometry(cord, steps, .010, 5, false), gold).castShadow = false;
  } else if (id === 'ribbon') {
    for (const sign of [-1,1]) {
      const loop = mesh(new T.TorusGeometry(.14,.055,8,24),main,sign*.15,.03); loop.scale.set(1.2,.75,.55); loop.rotation.z=sign*.35;
      const tail = box(.11,.29,.035,main,sign*.09,-.19); tail.rotation.z=sign*.28;
    }
    mesh(new T.SphereGeometry(.075,12,8),gold,0,0,.035);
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
  } else if (id === 'snowflake') {
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3, point=(r,angle)=>[Math.sin(angle)*r,Math.cos(angle)*r,.01];
      line([[0,0,.01],point(.3,a)],white,.012);
      for(const direction of [-1,1]) {
        const base=point(.19,a);line([base,[base[0]+Math.sin(a+direction*1.1)*.1,base[1]+Math.cos(a+direction*1.1)*.1,.01]],white,.01);
      }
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
  } else if (id === 'curtain') {
    line([[-.65,0,0],[.65,0,0]]);
    for(let i=0;i<7;i++) {
      const x=(i-3)*.21,length=i%2?1.05:1.4;
      line([[x,0,0],[x,-length,0]]);
      for(let y=.14;y<length;y+=.18)bulb(x,-y);
    }
  } else {
    main.roughness=.86; main.metalness=0; white.roughness=.69; white.metalness=0;
    const round=id==='gift-round',wide=id==='gift-rectangle',w=wide?.95:.55,h=wide?.38:.55,d=wide?.5:.55;
    mesh(round?new T.CylinderGeometry(.34,.34,h,32):new RoundedBoxGeometry(w,h,d,2,.032),main,0,h/2);
    mesh(round?new T.CylinderGeometry(.36,.36,.07,32):new RoundedBoxGeometry(w+.04,.07,d+.04,2,.023),main,0,h+.015);
    box(.087,h+.09,round?.69:d+.05,white,0,h/2);
    box(round?.69:w+.05,.04,.087,white,0,h+.06);
    for(const sign of [-1,1]) {const loop=mesh(new T.TorusGeometry(.095,.027,8,20),gold,sign*.085,h+.12);loop.rotation.x=Math.PI/2-.35;}
  }
  // Dispose unused materials as well as those attached to meshes.
  const used=new Set(group.children.map(child=>child.material));
  for(const mat of [main,gold,white,wire,luminous,...ledMaterials]) if(!used.has(mat))mat.dispose();
  return group;
}
export function disposeDecoration(group) {
  const materials = new Set();
  group.traverse(o => { o.geometry?.dispose(); if(o.material) materials.add(o.material); });
  materials.forEach(m=>m.dispose());
}

export function createTreeIcicle(length) {
  const group = new T.Group();
  const ice = new T.MeshStandardMaterial({ color: '#ecf5ff', metalness: .15, roughness: .27 });
  const glowingIce = ice.clone();
  glowingIce.emissive.set('#d9eaff');
  glowingIce.emissiveIntensity = 1.7;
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
