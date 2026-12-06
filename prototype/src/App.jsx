import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {categories, decorations, decorationById, createDecoration, disposeDecoration} from './decorations';
import {DecorationIcon} from './DecorationIcon';
import {buildRoom} from './room';

const DEFAULT_BRIGHTNESS = 70;
function Room({api,catalog,onPlaced,onCancel,onSelected}){const host=useRef();useEffect(()=>{const el=host.current,s=new T.Scene();s.background=new T.Color('#362220');const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(Math.min(devicePixelRatio,1.7));r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.07;el.appendChild(r.domElement);const c=new T.PerspectiveCamera(38,1,.1,60);c.position.set(5.15,4.45,10.8);const ctrl=new OrbitControls(c,r.domElement);ctrl.target.set(.10,2.58,0);ctrl.enableDamping=true;ctrl.enablePan=false;ctrl.minDistance=6;ctrl.maxDistance=15;ctrl.maxPolarAngle=1.5;ctrl.minAzimuthAngle=-.8;ctrl.maxAzimuthAngle=1.1;
const mat=(color,metalness=0,roughness=.7)=>new T.MeshStandardMaterial({color,metalness,roughness});const wood=mat('#604133'),snow=mat('#eeeae1');
const mesh=(g,m,x,y,z,p=s)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;};
const room=buildRoom(s);
let seed=719;const rand=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};const tree=new T.Group();tree.position.x=-.9;s.add(tree);mesh(new T.CylinderGeometry(1.65,1.68,.08,64),snow,0,.03,0,tree);mesh(new T.CylinderGeometry(.16,.23,.6,12),wood,0,.3,0,tree);
// Broad, drooping sprays define the tree. Thin overlapping tips soften the edges.
const tierCount = 15;
const branchesPerTier = 18;
const foliage = new T.InstancedMesh(new T.SphereGeometry(1, 12, 8), room.foliageMaterial, tierCount * branchesPerTier);
const tufts = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), room.foliageMaterial, 2350);
const snowTips = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), snow, 105);
const dummy = new T.Object3D();
const greens = ['#36533b', '#3e6044', '#48694a', '#526e4c'].map(color => new T.Color(color));
for (let tier = 0; tier < tierCount; tier++) {
  const y = .65 + tier * .301;
  const radius = 1.53 * (1 - (y - .4) / 4.95);
  for (let branch = 0; branch < branchesPerTier; branch++) {
    const angle = branch / branchesPerTier * Math.PI * 2 + tier * .34;
    const reach = radius * (.56 + rand() * .075);
    dummy.position.set(Math.cos(angle) * reach, y + (rand() - .5) * .095, Math.sin(angle) * reach);
    dummy.rotation.set(0, -angle, -.30 - rand() * .14);
    dummy.scale.set(radius * (.40 + rand() * .028), .179 + rand() * .049, radius * .23 + .045);
    dummy.updateMatrix();
    const index = tier * branchesPerTier + branch;
    foliage.setMatrixAt(index, dummy.matrix);
    foliage.setColorAt(index, greens[Math.floor(rand() * greens.length)]);
  }
}
for (let i = 0; i < tufts.count; i++) {
  const tier = Math.floor(rand() * tierCount);
  const center = .65 + tier * .301;
  const radius = 1.53 * (1 - (center - .4) / 4.95);
  const angle = rand() * Math.PI * 2;
  const reach = radius * (.64 + rand() * .29);
  const y = center + .16 - .19 * (reach / radius) + (rand() - .5) * .17;
  const size = .039 + rand() * .031;
  dummy.position.set(Math.cos(angle) * reach, y, Math.sin(angle) * reach);
  dummy.rotation.set(0, -angle, -.43 - rand() * .23);
  dummy.scale.set(size * (1.85 + rand() * .85), size * .65, size * .81);
  dummy.updateMatrix();
  tufts.setMatrixAt(i, dummy.matrix);
  tufts.setColorAt(i, greens[Math.floor(rand() * greens.length)]);
}
for (let i = 0; i < snowTips.count; i++) {
  const tier = Math.floor(rand() * tierCount);
  const base = .65 + tier * .301;
  const radius = 1.53 * (1 - (base - .4) / 4.95);
  const angle = rand() * Math.PI * 2;
  const reach = radius * (.79 + rand() * .14);
  dummy.position.set(Math.cos(angle) * reach, base + .065 + rand() * .06, Math.sin(angle) * reach);
  dummy.rotation.set(0, -angle, .10);
  const size = .013 + rand() * .022;
  dummy.scale.set(size * 1.45, size * .58, size);
  dummy.updateMatrix();
  snowTips.setMatrixAt(i, dummy.matrix);
}
foliage.castShadow = foliage.receiveShadow = tufts.receiveShadow = snowTips.receiveShadow = true;
tree.add(foliage, tufts, snowTips);
const ornaments=[];
function register(group,position){group.position.copy(position);s.add(group);ornaments.push(group);r.shadowMap.needsUpdate=true;return group;}
const treeBallPalette=['ball-red','ball-green','ball-gold','ball-red','ball-green','ball-gold','ball-red','ball-green','ball-pearl','ball-silver'];
for(let i=0;i<72;i++){const y=.58+rand()*4,a=rand()*Math.PI*2,rad=1.5*(1-(y-.5)/4.8)+.04;const group=createDecoration(treeBallPalette[i%treeBallPalette.length]);group.scale.setScalar((.045+rand()*.05)/.19);register(group,new T.Vector3(Math.cos(a)*rad-.9,y,Math.sin(a)*rad));}
register(createDecoration('garland'),new T.Vector3(-.9,0,0));
const gifts=[
  ['gift-square',-2.74,.28,.37],['gift-round',-2.49,1.03,-.2],
  ['gift-rectangle',-1.92,1.45,.24],['gift-square',.38,.61,-.4],
];
for(const [id,x,z,rotation] of gifts){
  register(createDecoration(id),new T.Vector3(x,-.055,z)).rotation.y=rotation;
}
let topper=register(createDecoration('topper'),new T.Vector3(-.9,5.15,0));
const bulbPalette=['#f4c95d','#d45c50','#68a76d','#7195d2'].map(color=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.65,roughness:.45}));for(let i=0;i<190;i++){const y=.4+i/190*4.6,a=i*.69,rr=1.52*(1-(y-.4)/4.95);const bulb=mesh(new T.SphereGeometry(.024,8,6),bulbPalette[i%bulbPalette.length],Math.cos(a)*rr,y,Math.sin(a)*rr,tree);bulb.castShadow=false;}
const roomAmbient = new T.HemisphereLight('#fff0dc', '#94716a', .98);
const keyLight = new T.SpotLight('#ffe0bc', 61, 22, .56, .84, 2);
keyLight.position.set(-3.4, 6.1, 6.2);
keyLight.target.position.set(-.85, 2.18, 0);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 2;
keyLight.shadow.camera.far = 22;
keyLight.shadow.radius = 4;
keyLight.shadow.normalBias = .035;
const treeGlow = new T.PointLight('#ffcb94', .48, 8, 2);
treeGlow.position.set(-.8, 2, 2.5);
s.add(roomAmbient, keyLight, keyLight.target, treeGlow);
const litAmbient = roomAmbient.intensity;
const litKey = keyLight.intensity;
const dimAmbient = .28;
let roomLit = true;
function setLighting(enabled, brightness) {
  const strength = enabled ? brightness / DEFAULT_BRIGHTNESS : 0;
  roomAmbient.intensity = dimAmbient + (litAmbient - dimAmbient) * strength;
  keyLight.intensity = litKey * strength;
  if (roomLit === enabled) return;

  roomLit = enabled;
  room.setLit(enabled);
  s.background.set(enabled ? '#362220' : '#171d29');
  r.shadowMap.needsUpdate = true;
}
const mobileLayout=window.matchMedia('(max-width: 800px)');
const composer=new EffectComposer(r);composer.addPass(new RenderPass(s,c));const bloom=new UnrealBloomPass(new T.Vector2(el.clientWidth,el.clientHeight),.19,.78,1.06);composer.addPass(bloom);composer.addPass(new OutputPass());let resizePending=true,lastWidth=0,lastHeight=0;const resize=()=>{resizePending=true;};const ro=new ResizeObserver(resize);ro.observe(el);ro.observe(catalog.current);mobileLayout.addEventListener('change',resize);r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;

// Raycast a continuous canopy so tiny gaps between needles do not reject placement.
const canopy=new T.Mesh(new T.ConeGeometry(1.58,4.6,64),new T.MeshBasicMaterial({visible:false}));canopy.position.y=2.7;tree.add(canopy);
let preview=null;
const ray=new T.Raycaster(),pointer=new T.Vector2();let selected=null,down=null,picked=null;
function clearPicked(){if(picked){picked.scale.copy(picked.userData.originalScale);picked=null;}onSelected(false);}
function setRay(e){const rect=el.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,c);s.updateMatrixWorld(true);}
function pickOrnament(e){setRay(e);const hit=ray.intersectObjects(ornaments,true)[0];clearPicked();if(hit){let root=hit.object;while(!ornaments.includes(root))root=root.parent;picked=root;picked.userData.originalScale=picked.scale.clone();picked.scale.multiplyScalar(1.12);onSelected(true);}}
function removeGroup(group){group.removeFromParent();ornaments.splice(ornaments.indexOf(group),1);if(group===topper)topper=null;disposeDecoration(group);r.shadowMap.needsUpdate=true;}
function removePicked(){if(!picked)return false;const group=picked;clearPicked();removeGroup(group);return true;}
function locate(e){
  setRay(e);const item=decorationById[selected];
  if(item.target==='tree'||item.target==='topper'){
    const hit=ray.intersectObject(canopy)[0];if(!hit)return null;
    if(selected==='garland')return new T.Vector3(-.9,0,0);
    if(item.target==='topper')return new T.Vector3(-.9,5.15,0);
    const point=tree.worldToLocal(hit.point.clone());if(point.y<.55||point.y>4.8)return null;
    point.add(new T.Vector3(point.x,0,point.z).normalize().multiplyScalar(.16));return tree.localToWorld(point);
  }
  const plane=new T.Plane(item.target==='window'?new T.Vector3(0,0,1):new T.Vector3(0,1,0),item.target==='window'?2.12:.055);
  const point=ray.ray.intersectPlane(plane,new T.Vector3());if(!point)return null;
  if(item.target==='floor')return point.x>=-4.5&&point.x<=5&&point.z>=-1.5&&point.z<=5&&Math.hypot(point.x+.9,point.z)>1.8?point:null;
  // Keep the entire hanging decoration within the window frame.
  const bounds=selected==='curtain'?[.25,3.75,2.25,5.45]:selected==='hanging'?[-.2,4.2,1.65,5.45]:[-.05,4.05,1.1,4.85];
  return point.x>=bounds[0]&&point.x<=bounds[1]&&point.y>=bounds[2]&&point.y<=bounds[3]?point:null;
}
function choose(id){clearPicked();selected=id;if(preview){preview.removeFromParent();disposeDecoration(preview);preview=null;}r.domElement.style.cursor=id===null?'grab':'crosshair';if(id!==null){preview=createDecoration(id);preview.traverse(o=>{if(o.material){o.material.transparent=true;o.material.opacity=.55;o.material.depthWrite=false;}});preview.visible=false;s.add(preview);}}
function move(e){if(selected===null)return;const point=locate(e);preview.visible=!!point;if(point)preview.position.copy(point);}
function press(e){down={x:e.clientX,y:e.clientY,id:e.pointerId};}
function release(e){if(!down||e.pointerId!==down.id)return;const distance=Math.hypot(e.clientX-down.x,e.clientY-down.y);down=null;if(distance>7)return;if(selected===null){pickOrnament(e);return;}const point=locate(e);if(!point)return;const group=createDecoration(selected);if(selected==='topper'&&topper)removeGroup(topper);register(group,point);if(selected==='topper')topper=group;choose(null);onPlaced();}
function leave(){if(preview)preview.visible=false;}
function cancel(){down=null;}
function key(e){if(e.key==='Escape'){clearPicked();if(selected!==null){choose(null);onCancel();}}}
r.domElement.addEventListener('pointermove',move);r.domElement.addEventListener('pointerdown',press);r.domElement.addEventListener('pointerup',release);r.domElement.addEventListener('pointerleave',leave);r.domElement.addEventListener('pointercancel',cancel);window.addEventListener('keydown',key);
api.current={choose,removePicked,clearPicked,light:setLighting,reset:()=>{c.position.set(5.15,4.45,10.8);ctrl.target.set(.10,2.58,0);},save:()=>{composer.render();let a=document.createElement('a');a.download='our-christmas-2026.png';a.href=r.domElement.toDataURL();a.click();}};let frame;function tick(time=performance.now()){if(resizePending){resizePending=false;const width=el.clientWidth,height=el.clientHeight;if(width>0&&height>0){
  if(width!==lastWidth||height!==lastHeight){
    lastWidth=width;lastHeight=height;
    r.setSize(width,height,false);composer.setSize(width,height);
  }
  if(mobileLayout.matches){
    // Frame the catalog view at the top of the full canvas. The extended
    // floor stays behind the panel as it switches to the compact bar.
    const panelStyle=getComputedStyle(catalog.current.parentElement);
    const panelInsets=['paddingTop','paddingBottom','borderTopWidth','borderBottomWidth','marginBottom']
      .reduce((total,property)=>total+parseFloat(panelStyle[property]),0);
    const visibleHeight=Math.max(1,height-catalog.current.offsetHeight-panelInsets);
    c.zoom=Math.min(.86,width/visibleHeight/.83);
    c.setViewOffset(width,visibleHeight,0,0,width,height);
  }else{
    c.aspect=width/height;
    c.zoom=1;
    c.clearViewOffset();
  }
}}ctrl.update();room.animate(time);composer.render();frame=requestAnimationFrame(tick);}tick();return()=>{cancelAnimationFrame(frame);ro.disconnect();mobileLayout.removeEventListener('change',resize);r.domElement.removeEventListener('pointermove',move);r.domElement.removeEventListener('pointerdown',press);r.domElement.removeEventListener('pointerup',release);r.domElement.removeEventListener('pointerleave',leave);r.domElement.removeEventListener('pointercancel',cancel);window.removeEventListener('keydown',key);if(preview){preview.removeFromParent();disposeDecoration(preview);}ornaments.forEach(disposeDecoration);canopy.material.dispose();ctrl.dispose();keyLight.dispose();room.dispose();foliage.dispose();tufts.dispose();snowTips.dispose();wood.dispose();snow.dispose();bulbPalette.forEach(material=>material.dispose());s.traverse(o=>o.geometry?.dispose());composer.dispose();r.dispose();r.domElement.remove();};},[]);return <div className="scene" ref={host} aria-label="드래그해서 둘러보는 3D 크리스마스 트리"/>;}
export function App(){
  const api=useRef();
  const catalog=useRef();
  const choices=useRef();
  const placementCancel=useRef();
  const lastChoice=useRef(null);
  const [category,setCategory]=useState('tree');
  const [selections,setSelections]=useState({tree:'ball-gold',lights:'led',window:'snowflake',gifts:'gift-round'});
  const [placing,setPlacing]=useState(false);
  const [selectedOrnament,setSelectedOrnament]=useState(false);
  const [lit,setLit]=useState(true);
  const [brightness,setBrightness]=useState(DEFAULT_BRIGHTNESS);
  const [toast,setToast]=useState('');
  useEffect(() => {
    api.current?.light(lit, brightness);
  }, [lit, brightness]);

  const type=selections[category];
  const item=decorationById[type];
  const placementText=item.target==='topper'
    ? '트리를 누르면 꼭대기에 별을 달아요'
    : ({window:'창문',floor:'바닥',tree:'트리'}[item.target])+'의 원하는 위치를 눌러주세요';

  useLayoutEffect(()=>{
    const choice=lastChoice.current;
    if(!choice)return;
    if(placing){
      if(choice.focused && placementCancel.current.getClientRects().length){
        placementCancel.current.focus({preventScroll:true});
      }
      return;
    }
    lastChoice.current=null;
    if(choice.list!==choices.current)return;
    if(choice.focused && document.activeElement===document.body){
      choice.button.focus({preventScroll:true});
    }
    choices.current.scrollLeft=choice.scrollLeft;
  },[placing]);

  function changeCategory(id){
    lastChoice.current=null;
    api.current.choose(null);
    setPlacing(false);
    setCategory(id);
  }

  function tabKey(e,index){
    let next;
    if(e.key==='ArrowRight')next=(index+1)%categories.length;
    else if(e.key==='ArrowLeft')next=(index+categories.length-1)%categories.length;
    else if(e.key==='Home')next=0;
    else if(e.key==='End')next=categories.length-1;
    else return;
    e.preventDefault();
    changeCategory(categories[next].id);
    document.getElementById('tab-'+categories[next].id).focus();
  }

  function notify(t){
    setToast(t);
    setTimeout(()=>setToast(''),3200);
  }

  function select(id,button){
    lastChoice.current={
      button,
      list:choices.current,
      scrollLeft:choices.current.scrollLeft,
      focused:document.activeElement===button,
    };
    setSelections(v=>({...v,[category]:id}));
    setPlacing(true);
    api.current.choose(id);
  }

  function cancelPlacement(){
    api.current.choose(null);
    setPlacing(false);
  }

  return <main className={lit?'':'room-dark'}>
    <div className="workspace" data-placing={placing}>
      <section className="canvas-area">
        <Room api={api} catalog={catalog} onSelected={setSelectedOrnament} onPlaced={()=>{setPlacing(false);notify('원하는 위치에 장식을 달았어요');}} onCancel={()=>setPlacing(false)}/>
        <div className="room-light-controls">
          <button type="button" role="switch" aria-checked={lit} aria-label="방 조명" title={lit?'방 조명 끄기':'방 조명 켜기'} className={'light-toggle '+(lit?'is-on':'is-off')} onClick={()=>{setLit(!lit);notify(lit?'방 조명을 껐어요':'방 조명을 켰어요');}}><svg viewBox="-3 -4 38 36" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path className="bulb-glass" d="M11 20c0-3-4-4-4-9a9 9 0 0 1 18 0c0 5-4 6-4 9v2H11z"/><path d="M12 26h8m-6 3h4m-2-7v-7m-3-2 3 2 3-2"/><g className="bulb-rays"><path d="M16 0v-2M3 3l-2-2m28 2 2-2M3 13H0m29 0h3"/></g></svg></button>
          <label className="brightness-control">
            <span>주변 밝기</span>
            <input
              type="range"
              min="0"
              max="100"
              value={brightness}
              aria-valuetext={`${brightness}%`}
              disabled={!lit}
              onChange={event => setBrightness(event.currentTarget.valueAsNumber)}
            />
          </label>
        </div>
        {placing&&<div className="placement-hint desktop-placement">
          <DecorationIcon item={item}/><div className="placement-copy" role="status"><strong>{item.name}</strong><span>{placementText}</span></div>
          <button onClick={cancelPlacement}>취소</button>
        </div>}
        {selectedOrnament&&!placing&&<div className="placement-hint">
          선택한 장식
          <button className="delete-ornament" onClick={()=>{if(api.current.removePicked())notify('장식을 삭제했어요');}}>삭제</button>
          <button onClick={()=>api.current.clearPicked()}>취소</button>
        </div>}
      </section>
      <aside id="decoration-panel">
        <div className="panel-body" ref={catalog}>
          <div className="category-tabs" role="tablist" aria-label="장식 종류">
            {categories.map((tab,i)=><button key={tab.id} id={'tab-'+tab.id} role="tab"
              aria-selected={category===tab.id} aria-controls={'panel-'+tab.id} tabIndex={category===tab.id?0:-1}
              onKeyDown={e=>tabKey(e,i)} onClick={()=>changeCategory(tab.id)}>{tab.name}</button>)}
          </div>
          <div id={'panel-'+category} role="tabpanel" aria-labelledby={'tab-'+category} className="decoration-list">
            <div className="choices" key={category} ref={choices}>
              {decorations.filter(d=>d.category===category).map(d=><button key={d.id}
                className={'choice '+(type===d.id?'selected':'')} onClick={e=>select(d.id,e.currentTarget)} aria-pressed={type===d.id}>
                <DecorationIcon item={d}/>
                <span>{d.name}{d.detail&&<small>{d.detail}</small>}</span>
              </button>)}
            </div>
          </div>
        </div>
        {placing&&<div className="mobile-placement">
          <DecorationIcon item={item}/>
          <div className="placement-copy" role="status">
            <strong>{item.name}</strong>
            <span>{placementText}</span>
          </div>
          <button ref={placementCancel} onClick={cancelPlacement}>취소</button>
        </div>}
      </aside>
    </div>
    {toast&&<div className="toast" role="status">{toast}</div>}
  </main>;
}
