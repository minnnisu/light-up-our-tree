import { canopyRadius } from './treeProfile.js';
import { floorBounds, floorY, topperCoordinates, treeBase, treeFootprint, treeTip, treeX, windowOpening } from './placement.js';
import { roomIdFromPath } from './sharedProtocol.js';
import { useSharedRoom } from './useSharedRoom.js';
import { createBranchGeometry } from './treeBranches.js';
import React,{useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {categories, decorations, decorationById, createDecoration, disposeDecoration} from './decorations';
import {DecorationIcon} from './DecorationIcon';
import {buildRoom} from './room';

const DEFAULT_BRIGHTNESS = 30;
const REFERENCE_BRIGHTNESS = 70;
function Room({api,catalog,onPlaced,onCancel,onSelected,sharedConnection}){const host=useRef();useEffect(()=>{const el=host.current,s=new T.Scene();s.background=new T.Color('#e9dbb8');const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(Math.min(devicePixelRatio,1.7));r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.0;el.appendChild(r.domElement);const c=new T.PerspectiveCamera(32,1,.1,60);const ctrl=new OrbitControls(c,r.domElement);ctrl.enableDamping=true;ctrl.enablePan=false;ctrl.minDistance=6;ctrl.maxDistance=24;ctrl.minPolarAngle=.63;ctrl.maxPolarAngle=1.4;ctrl.minAzimuthAngle=-.8;ctrl.maxAzimuthAngle=1.1;
const mat=(color,metalness=0,roughness=.7)=>new T.MeshStandardMaterial({color,metalness,roughness});const wood=mat('#967252'),snow=mat('#fff4da');
const mesh=(g,m,x,y,z,p=s)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;};
const room=buildRoom(s);
const foliageOnly = import.meta.env.DEV && new URLSearchParams(location.search).has('foliage-only');
const mobileLayout = window.matchMedia('(max-width: 800px)');
function resetCamera() {
  if (mobileLayout.matches) {
    c.position.set(4, 7, 11.6);
    ctrl.target.set(-.9, 2.35, 0);
  } else {
    c.position.set(5.8, 10.5, 13);
    ctrl.target.set(.25, 2.05, 0);
  }
  if (foliageOnly) c.position.x = ctrl.target.x;
}
resetCamera();
const tree = new T.Group();
tree.position.x = treeX;
s.add(tree);
const snowSkirt = new T.LatheGeometry([
  [0, -.09], [1.69, -.09], [1.76, -.075], [1.80, -.045], [1.80, -.02],
  [1.77, .012], [1.69, .036], [1.55, .045], [0, .045],
].map(([radius, height]) => new T.Vector2(radius, height)), 64);
mesh(snowSkirt,snow,0,.03,0,tree);
mesh(new T.CylinderGeometry(.16,.23,.6,12),wood,0,.3,0,tree);
// Fill the gaps between the outer branch sprays with a shaded inner canopy.
const canopyGeometry = new T.CylinderGeometry(1, 1, treeTip - treeBase, 90, 144, true);
const vertices = canopyGeometry.attributes.position;
const colors = [];
const lightGreen = new T.Color('#4e6540');
const deepGreen = new T.Color('#23392a');
const color = new T.Color();
for (let i = 0; i < vertices.count; i++) {
  const y = vertices.getY(i) + (treeBase + treeTip) / 2;
  const angle = Math.atan2(vertices.getZ(i), vertices.getX(i));
  const radius = canopyRadius(y, angle) * .84;
  vertices.setXYZ(i, Math.cos(angle) * radius, y, Math.sin(angle) * radius);
  const slope = canopyRadius(y + .03, angle) - canopyRadius(y - .03, angle);
  color.copy(deepGreen).lerp(lightGreen, T.MathUtils.clamp(.39 + y * .045 - slope * 2, 0, 1));
  colors.push(color.r, color.g, color.b);
}
canopyGeometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
canopyGeometry.computeVertexNormals();
const canopy = mesh(canopyGeometry, room.foliageMaterial, 0, 0, 0, tree);
const branches = mesh(createBranchGeometry(), room.foliageMaterial, 0, 0, 0, tree);
const foliage = [branches, canopy];
tree.updateMatrixWorld(true);
const surfaceRay = new T.Raycaster();
function treeSurfaceAt(height, angle, clearance = 0) {
  const outward = new T.Vector3(Math.cos(angle), 0, Math.sin(angle));
  surfaceRay.set(new T.Vector3(tree.position.x, height, 0).addScaledVector(outward, 3), outward.clone().negate());
  const hit = surfaceRay.intersectObjects(foliage)[0];
  return hit?.point.addScaledVector(outward, clearance);
}

const topperPosition = new T.Vector3(...topperCoordinates);
const ornaments=[];
const sharedGroups = new Map();
const sharedOrnaments = new Map();
let sharedSceneDirty = false;
let sharedSnapshot = false;
function register(group,position){group.position.copy(position);s.add(group);ornaments.push(group);r.shadowMap.needsUpdate=true;return group;}
let topper = null;
const bulbPalette = ['#fff1c6', '#ffcf80'].map(color =>
  new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2, roughness: .55 }),
);
if (!foliageOnly) {
  const bulbGeometry = new T.SphereGeometry(.035, 10, 8);
  for (let i = 0; i < 66; i++) {
    const height = .76 + i / 65 * 3.88;
    const angle = i * .57;
    const position = treeSurfaceAt(height, angle, .055);
    if (!position) continue;
    const bulb = mesh(bulbGeometry, bulbPalette[i % bulbPalette.length],
      position.x - tree.position.x, position.y, position.z, tree);
    bulb.castShadow = false;
  }
}
const roomAmbient = new T.HemisphereLight('#fff3de', '#d1b6a2', 2.45);
const keyLight = new T.DirectionalLight('#fff0df', 1.25);
keyLight.position.set(-3.4, 8.1, 6.2);
keyLight.target.position.set(-.85, 2.18, 0);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
Object.assign(keyLight.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: .5, far: 22 });
keyLight.shadow.normalBias = .035;
const treeGlow = new T.PointLight('#ffcb94', .48, 8, 2);
treeGlow.position.set(-.8, 2, 2.5);
treeGlow.visible = !foliageOnly;
s.add(roomAmbient, keyLight, keyLight.target, treeGlow);
const referenceAmbient = roomAmbient.intensity;
const referenceKey = keyLight.intensity;
const dimAmbient = .32;
function setBrightness(brightness) {
  const strength = brightness / REFERENCE_BRIGHTNESS;
  roomAmbient.intensity = dimAmbient + (referenceAmbient - dimAmbient) * strength;
  keyLight.intensity = referenceKey * strength;
}
setBrightness(DEFAULT_BRIGHTNESS);
const composer=new EffectComposer(r);composer.addPass(new RenderPass(s,c));const bloom=new UnrealBloomPass(new T.Vector2(el.clientWidth,el.clientHeight),.12,.66,1.16);composer.addPass(bloom);composer.addPass(new OutputPass());let resizePending=true,lastWidth=0,lastHeight=0;const resize=()=>{resizePending=true;};
function changeLayout() {
  resetCamera();
  resize();
}
const ro=new ResizeObserver(resize);ro.observe(el);ro.observe(catalog.current);mobileLayout.addEventListener('change',changeLayout);r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const settling = new Map();
function animatePlacement(time) {
  for (const [group, start] of settling) {
    const progress = reducedMotion.matches ? 1 : Math.min(1, (time - start) / 240);
    group.scale.setScalar(1 - .23 * (1 - progress) ** 2 + .06 * Math.sin(Math.PI * progress));
    r.shadowMap.needsUpdate = true;
    if (progress === 1) settling.delete(group);
  }
}

let preview=null;
const previewBounds = new T.Box3();
const floorPreviewBounds = new T.Box3();
const ray=new T.Raycaster(),pointer=new T.Vector2();let selected=null,down=null,picked=null;
function clearPicked(){if(picked){picked.scale.copy(picked.userData.originalScale);picked=null;}onSelected(false);}
function setRay(e){const rect=el.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,c);s.updateMatrixWorld(true);}
function pickOrnament(e){setRay(e);const hit=ray.intersectObjects(ornaments,true)[0];clearPicked();if(hit){let root=hit.object;while(!ornaments.includes(root))root=root.parent;picked=root;if(settling.delete(picked))picked.scale.setScalar(1);picked.userData.originalScale=picked.scale.clone();picked.scale.multiplyScalar(1.12);onSelected(true);}}
function removeGroup(group){if(group===picked)clearPicked();settling.delete(group);group.removeFromParent();ornaments.splice(ornaments.indexOf(group),1);if(group===topper)topper=null;disposeDecoration(group);r.shadowMap.needsUpdate=true;}
function removePicked() {
  if (!picked) return false;
  if (sharedConnection) {
    return sharedConnection.current?.submit({ type: 'remove', id: picked.userData.sharedId });
  }
  removeGroup(picked);
  return true;
}
function applySnapshot(list) {
  sharedOrnaments.clear();
  for (const ornament of list) sharedOrnaments.set(ornament.id, ornament);
  sharedSceneDirty = true;
  sharedSnapshot = true;
}
function applyChange({ removedId, ornament }) {
  if (removedId) sharedOrnaments.delete(removedId);
  if (ornament) sharedOrnaments.set(ornament.id, ornament);
  sharedSceneDirty = true;
}
function addDecoration(kind, point, animate) {
  const group = createDecoration(kind);
  if (decorationById[kind].hangs) group.rotation.y = Math.atan2(point.x - treeX, point.z);
  if (kind === 'topper' && topper) removeGroup(topper);
  register(group, point);
  if (kind === 'topper') topper = group;
  if (animate && !reducedMotion.matches) {
    group.scale.setScalar(.77);
    settling.set(group, performance.now());
  }
  return group;
}
function updateSharedScene() {
  if (!sharedSceneDirty) return;
  for (const [id, group] of sharedGroups) {
    if (sharedOrnaments.has(id)) continue;
    removeGroup(group);
    sharedGroups.delete(id);
  }
  for (const { id, kind, x, y, z } of sharedOrnaments.values()) {
    if (sharedGroups.has(id)) continue;
    const group = addDecoration(kind, new T.Vector3(x, y, z), !sharedSnapshot);
    group.userData.sharedId = id;
    sharedGroups.set(id, group);
  }
  sharedSceneDirty = false;
  sharedSnapshot = false;
}
function locate(e){
  setRay(e);const item=decorationById[selected];
  if(item.target==='tree'||item.target==='topper'){
    const hit=ray.intersectObjects(foliage)[0];if(!hit)return null;
    if(item.target==='topper')return topperPosition;
    const point=tree.worldToLocal(hit.point.clone());
    const outward = new T.Vector3(point.x, 0, point.z).normalize();
    if (item.hangs) preview.rotation.y = Math.atan2(outward.x, outward.z);
    point.addScaledVector(outward, item.treeClearance ?? .10);
    return tree.localToWorld(point);
  }
  const plane=new T.Plane(item.target==='window'?new T.Vector3(0,0,1):new T.Vector3(0,1,0),item.target==='window'?-windowOpening.z:-floorY);
  const point=ray.ray.intersectPlane(plane,new T.Vector3());if(!point)return null;
  if(item.target==='floor'){
    if(point.x < floorBounds.left || point.x > floorBounds.right || point.z < floorBounds.back || point.z > floorBounds.front
      || Math.hypot(point.x-tree.position.x,point.z) <= treeFootprint) return null;
    floorPreviewBounds.copy(previewBounds).translate(point);
    if(room.seatingBounds.some(bounds => bounds.intersectsBox(floorPreviewBounds))) return null;
    const hit = ray.intersectObject(room.seating, true)[0];
    return hit && hit.distance < ray.ray.origin.distanceTo(point) ? null : point;
  }
  const { min, max } = previewBounds;
  return point.x + min.x >= windowOpening.left && point.x + max.x <= windowOpening.right
    && point.y + min.y >= windowOpening.bottom && point.y + max.y <= windowOpening.top ? point : null;
}
function choose(id){clearPicked();selected=id;if(preview){preview.removeFromParent();disposeDecoration(preview);preview=null;}r.domElement.style.cursor=id===null?'grab':'crosshair';if(id!==null){preview=createDecoration(id);const target=decorationById[id].target;if(target==='window'||target==='floor')previewBounds.setFromObject(preview).expandByScalar(.04);preview.traverse(o=>{if(o.material){o.material.transparent=true;o.material.opacity=.55;o.material.depthWrite=false;}});preview.visible=false;s.add(preview);}}
function move(e){if(selected===null)return;const point=locate(e);preview.visible=!!point;if(point)preview.position.copy(point);}
function press(e){down={x:e.clientX,y:e.clientY,id:e.pointerId};}
function release(e) {
  if (!down || e.pointerId !== down.id) return;
  const distance = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  down = null;
  if (distance > 7 || catalog.current.parentElement.inert) return;
  if (selected === null) {
    pickOrnament(e);
    return;
  }
  const point = locate(e);
  if (!point) return;
  if (sharedConnection) {
    const { x, y, z } = point;
    if (!sharedConnection.current?.submit({ type: 'add', kind: selected, x, y, z })) return;
    choose(null);
    onCancel();
    return;
  }
  addDecoration(selected, point, true);
  choose(null);
  onPlaced();
}
function leave(){if(preview)preview.visible=false;}
function cancel(){down=null;}
function key(e){if(e.key==='Escape'){clearPicked();if(selected!==null){choose(null);onCancel();}}}
r.domElement.addEventListener('pointermove',move);r.domElement.addEventListener('pointerdown',press);r.domElement.addEventListener('pointerup',release);r.domElement.addEventListener('pointerleave',leave);r.domElement.addEventListener('pointercancel',cancel);window.addEventListener('keydown',key);
api.current={choose,removePicked,clearPicked,applySnapshot,applyChange,setBrightness,reset:resetCamera,save:()=>{composer.render();let a=document.createElement('a');a.download='our-christmas-2026.png';a.href=r.domElement.toDataURL();a.click();}};let frame;function tick(time=performance.now()){if(resizePending){resizePending=false;const width=el.clientWidth,height=el.clientHeight;if(width>0&&height>0){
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
    c.zoom=Math.min(.90,width/visibleHeight/.84);
    c.setViewOffset(width,visibleHeight,-Math.round(width*.01),-Math.round(visibleHeight*.023),width,height);
  }else{
    c.aspect=width/height;
    c.zoom=1;
    c.clearViewOffset();
  }
}}ctrl.update();room.animate(time);updateSharedScene();animatePlacement(time);composer.render();frame=requestAnimationFrame(tick);}tick();return()=>{cancelAnimationFrame(frame);ro.disconnect();mobileLayout.removeEventListener('change',changeLayout);r.domElement.removeEventListener('pointermove',move);r.domElement.removeEventListener('pointerdown',press);r.domElement.removeEventListener('pointerup',release);r.domElement.removeEventListener('pointerleave',leave);r.domElement.removeEventListener('pointercancel',cancel);window.removeEventListener('keydown',key);if(preview){preview.removeFromParent();disposeDecoration(preview);}ornaments.forEach(disposeDecoration);ctrl.dispose();keyLight.dispose();room.dispose();wood.dispose();snow.dispose();bulbPalette.forEach(material=>material.dispose());s.traverse(o=>o.geometry?.dispose());composer.dispose();r.dispose();r.domElement.remove();};},[]);return <div className="scene" ref={host} aria-label="드래그해서 둘러보는 3D 크리스마스 트리"/>;}
export function App(){
  const api=useRef();
  const catalog=useRef();
  const choices=useRef();
  const placementCancel=useRef();
  const viewToggle=useRef();
  const lastChoice=useRef(null);
  const [category,setCategory]=useState('tree');
  const [selections,setSelections]=useState({tree:'ball-gold',lights:'led',window:'snowflake',gifts:'gift-round'});
  const [placing,setPlacing]=useState(false);
  const [viewing,setViewing]=useState(false);
  const [selectedOrnament,setSelectedOrnament]=useState(false);
  const [brightness,setBrightness]=useState(DEFAULT_BRIGHTNESS);
  const [toast,setToast]=useState('');
  const [showInvite,setShowInvite]=useState(false);
  const toastTimer=useRef();
  const shareAvailable=import.meta.env.MODE==='cloudflare';
  const roomId=shareAvailable ? roomIdFromPath(location.pathname) : null;
  const invalidRoom=shareAvailable && location.pathname.startsWith('/tree/') && !roomId;
  const notify=useCallback((message)=>{
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current=setTimeout(()=>setToast(''),3200);
  },[]);
  useEffect(()=>()=>clearTimeout(toastTimer.current),[]);
  const shared=useSharedRoom(roomId,api,notify);
  const roomStatus={
    connecting:'방에 연결 중이에요.',
    reconnecting:'연결이 끊겼어요. 다시 연결 중이에요.',
    full:'방이 가득 찼어요.',
    ready:shared.saving ? '장식을 저장 중이에요.' : '',
  }[shared.status];
  const inviteUrl=roomId ? new URL(`/tree/${roomId}`,location.origin).href : '';

  async function copyInvite(){
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setShowInvite(false);
      notify('초대 링크를 복사했어요');
    } catch {
      setShowInvite(true);
    }
  }
  useEffect(() => {
    api.current?.setBrightness(brightness);
  }, [brightness]);

  useEffect(() => {
    if(!viewing)return;
    function exitView(event){
      if(event.key!=='Escape')return;
      setViewing(false);
      viewToggle.current.focus({preventScroll:true});
    }
    window.addEventListener('keydown',exitView);
    return () => window.removeEventListener('keydown',exitView);
  }, [viewing]);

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

  function toggleView(){
    if(!viewing){
      cancelPlacement();
      setToast('');
    }
    setViewing(!viewing);
  }

  if(invalidRoom)return <main className="invalid-room">
    <p>올바른 초대 링크가 아니에요.</p>
    <a href="/">트리로 돌아가기</a>
  </main>;

  return <main>
    <div className="workspace" data-placing={placing} data-viewing={viewing}>
      <section className="canvas-area">
        <Room api={api} catalog={catalog} onSelected={setSelectedOrnament} sharedConnection={roomId ? shared.connection : null} onPlaced={()=>{setPlacing(false);notify('원하는 위치에 장식을 달았어요');}} onCancel={()=>setPlacing(false)}/>
        <button
          ref={viewToggle}
          type="button"
          className="view-toggle"
          onClick={toggleView}
        >{viewing?'UI 보이기':'UI 숨기기'}</button>
        {!viewing&&shareAvailable&&<div className="share-controls">
          {roomId ? <button type="button" onClick={copyInvite}>초대 링크 복사</button>
            : <button type="button" onClick={()=>location.assign(`/tree/${crypto.randomUUID()}`)}>함께 꾸미기</button>}
          {showInvite&&<input aria-label="초대 링크" readOnly value={inviteUrl}
            autoFocus onFocus={event=>event.currentTarget.select()} />}
          {roomId&&(roomStatus||shared.error)&&<div className="share-status" role="status">
            {shared.error||roomStatus}
            {shared.status==='full'&&<button type="button" onClick={()=>shared.connection.current?.retry()}>다시 연결</button>}
          </div>}
        </div>}
        {!viewing&&<label className="brightness-control">
          <span>주변 밝기</span>
          <input
            type="range"
            min="0"
            max="100"
            value={brightness}
            aria-valuetext={`${brightness}%`}
            onChange={event => setBrightness(event.currentTarget.valueAsNumber)}
          />
        </label>}
        {!viewing&&placing&&<div className="placement-hint desktop-placement">
          <DecorationIcon item={item}/><div className="placement-copy" role="status"><strong>{item.name}</strong><span>{placementText}</span></div>
          <button onClick={cancelPlacement}>취소</button>
        </div>}
        {!viewing&&selectedOrnament&&!placing&&<div className="placement-hint">
          선택한 장식
          <button className="delete-ornament" disabled={!!roomId&&(shared.status!=='ready'||shared.saving)}
            onClick={()=>{if(api.current.removePicked()&&!roomId)notify('장식을 삭제했어요');}}>삭제</button>
          <button onClick={()=>api.current.clearPicked()}>취소</button>
        </div>}
      </section>
      <aside id="decoration-panel" inert={viewing}>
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
    {!viewing&&toast&&<div className="toast" role="status">{toast}</div>}
  </main>;
}
