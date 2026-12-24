import { isPlazaFloor, plazaCanopy, plazaPosition, storedPosition, treeLightPositions } from './plazaPlacement.js';
import { isPlinthGiftPosition, topperCoordinates } from './placement.js';
import { useSharedRoom } from './useSharedRoom.js';
import React,{useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {categories, decorations, decorationById, createDecoration, createTreeLights, disposeDecoration} from './decorations';
import {DecorationIcon} from './DecorationIcon';
import { buildPlaza } from './plaza';
import { WISH_KIND } from './wish.js';
import { WishDialog } from './WishDialog.jsx';

const MIN_BRIGHTNESS = 0;
const REFERENCE_BRIGHTNESS = 70;

function decorationScale(id, stored) {
  const { target, sceneScale } = decorationById[id];
  const baseScale = sceneScale ?? (target === 'tree' || target === 'topper' ? 1.2 : 1);
  if (target !== 'tree' || !stored) return baseScale;

  // Derive size from the saved anchor so every client sees the same result.
  const x = Math.round(stored.x * 8);
  const y = Math.round(stored.y * 8);
  const z = Math.round(stored.z * 8);
  const hash = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791);
  const mixed = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  const fraction = (mixed >>> 0) / 2 ** 32;
  return baseScale * T.MathUtils.lerp(.82, 1.18, fraction);
}

function Room({api,catalog,onPlaced,onCancel,onSelected,sharedConnection}) {
  const host = useRef();
  useEffect(() => {
    const el = host.current;
    const s = new T.Scene();
    const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFSoftShadowMap;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.1;
    el.appendChild(r.domElement);

    const c = new T.PerspectiveCamera(33, 1, .1, 135);
    const ctrl = new OrbitControls(c, r.domElement);
    ctrl.enableDamping = true;
    ctrl.enablePan = false;
    ctrl.zoomToCursor = true;
    ctrl.minDistance = 10;
    ctrl.minPolarAngle = .78;
    ctrl.maxPolarAngle = 1.54;

    const plaza = buildPlaza(s);
    const environment = new RoomEnvironment();
    const pmrem = new T.PMREMGenerator(r);
    const ornamentReflections = pmrem.fromScene(environment, .04);
    environment.dispose();
    pmrem.dispose();
    const treeLights = createTreeLights(treeLightPositions(plaza.foliage));
    s.add(treeLights);
    ctrl.maxDistance = plaza.orbitLimit;
    const maxTargetOffset = 1;
    const maxTargetHeight = plazaPosition({ target: 'topper' }).y;
    const homeTarget = new T.Vector3();
    const orbitTarget = new T.Vector3();
    const boundedTarget = new T.Vector3();
    let homeDistance;
    let orbitDistance;
    function constrainOrbitTarget() {
      const { x, y, z } = ctrl.target;
      const distance = c.position.distanceTo(ctrl.target);
      if (distance > orbitDistance + .001) {
        // Restore the wide framing as the orbit returns to its starting distance.
        const progress = distance >= homeDistance ? 1 : (distance - orbitDistance) / (homeDistance - orbitDistance);
        boundedTarget.lerpVectors(orbitTarget, homeTarget, progress);
      } else {
        // Keep some space above the crown when zooming toward the top edge.
        const crownLift = distance < orbitDistance - .001 ? Math.max(0, y - orbitTarget.y) * .22 : 0;
        const horizontalScale = maxTargetOffset / Math.max(maxTargetOffset, Math.hypot(x, z));
        boundedTarget.set(
          x * horizontalScale,
          T.MathUtils.clamp(y + crownLift, plazaCanopy.bottom, maxTargetHeight),
          z * horizontalScale,
        );
      }
      orbitDistance = distance;
      orbitTarget.copy(boundedTarget);
      if (boundedTarget.equals(ctrl.target)) return;
      // Move the camera and its target together to retain the orbit angle and distance.
      c.position.add(boundedTarget).sub(ctrl.target);
      ctrl.target.copy(boundedTarget);
      c.updateMatrixWorld();
    }
    ctrl.addEventListener('change', constrainOrbitTarget);
    const mobileLayout = window.matchMedia('(max-width: 800px)');
    function resetCamera() {
      if (mobileLayout.matches) {
        c.position.set(.275, 6.82, 21.01);
        ctrl.target.set(0, 4.95, 0);
      } else {
        c.position.set(0, 6.315, 21.489);
        ctrl.target.set(0, 4.4, 0);
      }
      homeDistance = c.position.distanceTo(ctrl.target);
      homeTarget.copy(ctrl.target);
      orbitDistance = homeDistance;
      orbitTarget.copy(homeTarget);
      ctrl.update();
    }
    resetCamera();

    const surfaceRay = new T.Raycaster();
    const outward = new T.Vector3();
    const inward = new T.Vector3();
    function treeSurfaceAt(height, angle, clearance) {
      outward.set(Math.cos(angle), 0, Math.sin(angle));
      inward.copy(outward).negate();
      // Search inward from outside the crown so snow is treated as part of
      // the surface. The small vertical retry also covers pointed branch tips.
      for (const offset of [0, -.025, .025, -.07, .07, -.15, .15]) {
        surfaceRay.ray.origin.copy(outward).multiplyScalar(plazaCanopy.radius + .9).setY(height + offset);
        surfaceRay.ray.direction.copy(inward);
        const hit = surfaceRay.intersectObjects(plaza.foliage)[0];
        if (hit) return hit.point.addScaledVector(outward, clearance);
      }
      return new T.Vector3(0, plazaCanopy.top + clearance, 0).addScaledVector(outward, .14);
    }

    const ornaments = [];
    const sharedGroups = new Map();
    const sharedOrnaments = new Map();
    const pendingEdits = new Map();
    let sharedSceneDirty = false;
    let sharedSnapshot = false;
    let topper = null;
    function register(group, position) {
      group.position.copy(position);
      s.add(group);
      ornaments.push(group);
      r.shadowMap.needsUpdate = true;
      return group;
    }

    const roomAmbient = new T.HemisphereLight('#b4caff', '#9695b4', 2.23);
    const keyLight = new T.DirectionalLight('#c9dbff', 1.53);
    keyLight.position.set(-4, 8, 13);
    keyLight.target.position.set(0, 2.5, 0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    Object.assign(keyLight.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 29 });
    keyLight.shadow.normalBias = .035;
    const rimLight = new T.DirectionalLight('#b4c5ff', .37);
    rimLight.position.set(7, 6, -10);
    s.add(roomAmbient, keyLight, keyLight.target, rimLight);
    const referenceAmbient = roomAmbient.intensity;
    const referenceKey = keyLight.intensity;
    const dimAmbient = .96;
    function setBrightness(brightness) {
      const strength = brightness / REFERENCE_BRIGHTNESS;
      roomAmbient.intensity = dimAmbient + (referenceAmbient - dimAmbient) * strength;
      keyLight.intensity = .23 + referenceKey * strength;
      plaza.setSnowmanFill(Math.max(0, 1 - strength));
    }
    setBrightness(MIN_BRIGHTNESS);
    const composer = new EffectComposer(r);
    const bloom = new UnrealBloomPass(new T.Vector2(el.clientWidth, el.clientHeight), .15, .58, 1.21);
    const output = new OutputPass();
    composer.addPass(new RenderPass(s, c));
    composer.addPass(bloom);
    composer.addPass(output);
    let resizePending = true;
    const resize = () => { resizePending = true; };
    function changeLayout() {
      resetCamera();
      resize();
    }
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    ro.observe(catalog.current);
    mobileLayout.addEventListener('change', changeLayout);
    r.shadowMap.autoUpdate = false;
    r.shadowMap.needsUpdate = true;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const settling = new Map();
    function animatePlacement(time) {
      for (const [group, start] of settling) {
        const progress = reducedMotion.matches ? 1 : Math.min(1, (time - start) / 240);
        const bounce = 1 - .23 * (1 - progress) ** 2 + .06 * Math.sin(Math.PI * progress);
        group.scale.setScalar(group.userData.placedScale * bounce);
        r.shadowMap.needsUpdate = true;
        if (progress === 1) settling.delete(group);
      }
    }

    const ray = new T.Raycaster();
    const pointer = new T.Vector2();
    let preview = null;
    let selectedWish;
    let selected = null;
    let down = null;
    let picked = null;

    function clearPicked() {
      if (picked) {
        picked.scale.copy(picked.userData.originalScale);
        picked = null;
      }
      onSelected(false);
    }

    function setRay(event, offsetX = 0, offsetY = 0) {
      const bounds = el.getBoundingClientRect();
      pointer.set(
        (event.clientX + offsetX - bounds.left) / bounds.width * 2 - 1,
        1 - (event.clientY + offsetY - bounds.top) / bounds.height * 2,
      );
      ray.setFromCamera(pointer, c);
    }

    function visibleOrnamentHit(event, offsetX, offsetY) {
      setRay(event, offsetX, offsetY);
      const hit = ray.intersectObjects(ornaments, true)[0];
      if (!hit) return null;
      const occlusion = ray.intersectObjects(plaza.foliage)[0];
      return occlusion && occlusion.distance < hit.distance ? null : hit;
    }

    function pickOrnament(event) {
      // Selected ornaments may have a new scale since the last frame.
      for (const ornament of ornaments) ornament.updateMatrixWorld(true);
      let hit = visibleOrnamentHit(event);
      // Search outward in screen pixels so thin ornaments are easier to select at any zoom.
      const tolerance = event.pointerType === 'touch' ? 16 : 8;
      for (let radius = 4; ornaments.length && !hit && radius <= tolerance; radius += 4) {
        const steps = Math.ceil(2 * Math.PI * radius / 4);
        for (let step = 0; !hit && step < steps; step++) {
          const angle = 2 * Math.PI * step / steps;
          hit = visibleOrnamentHit(event, radius * Math.cos(angle), radius * Math.sin(angle));
        }
      }
      clearPicked();
      if (!hit) return;
      picked = hit.object;
      while (picked.parent !== s) picked = picked.parent;
      if (settling.delete(picked)) picked.scale.setScalar(picked.userData.placedScale);
      picked.userData.originalScale = picked.scale.clone();
      picked.scale.multiplyScalar(1.12);
      onSelected(true);
    }

    function removeGroup(group) {
      if (group === picked) clearPicked();
      settling.delete(group);
      group.removeFromParent();
      ornaments.splice(ornaments.indexOf(group), 1);
      if (group === topper) topper = null;
      disposeDecoration(group);
      r.shadowMap.needsUpdate = true;
    }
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
    function applyPendingEdit(edit) {
      pendingEdits.set(edit.requestId, edit);
      sharedSceneDirty = true;
    }
    function clearPendingEdit(requestId) {
      if (pendingEdits.delete(requestId)) sharedSceneDirty = true;
    }
    function createSceneDecoration(kind, stored, wish) {
      const group = createDecoration(kind, true, wish);
      group.userData.placedScale = decorationScale(kind, stored);
      group.scale.setScalar(group.userData.placedScale);
      if (['tree', 'topper'].includes(decorationById[kind].target)) {
        group.traverse(object => {
          if (!object.material?.isMeshStandardMaterial) return;
          object.material.envMap = ornamentReflections.texture;
          object.material.envMapIntensity = .65;
        });
      }
      return group;
    }
    function addDecoration(kind, stored, animate, previewPoint, wish) {
      const item = decorationById[kind];
      const point = previewPoint ?? plazaPosition(item, stored, treeSurfaceAt);
      const group = createSceneDecoration(kind, stored, wish);
      if (item.hangs) group.rotation.y = Math.atan2(point.x, point.z);
      if (kind === 'topper' && topper) removeGroup(topper);
      register(group, point);
      if (kind === 'topper') topper = group;
      if (animate && !reducedMotion.matches) {
        group.scale.multiplyScalar(.77);
        settling.set(group, performance.now());
      }
      return group;
    }
    function updateSharedScene() {
      if (!sharedSceneDirty) return;
      const visibleOrnaments = new Map(sharedOrnaments);
      for (const edit of pendingEdits.values()) {
        if (edit.type === 'remove') {
          visibleOrnaments.delete(edit.id);
        } else if (!visibleOrnaments.has(edit.requestId)) {
          visibleOrnaments.set(edit.requestId, { ...edit, id: edit.requestId });
        }
      }
      let visibleTopper;
      for (const [id, ornament] of visibleOrnaments) {
        if (ornament.kind !== 'topper') continue;
        visibleOrnaments.delete(visibleTopper);
        visibleTopper = id;
      }
      for (const [id, group] of sharedGroups) {
        if (visibleOrnaments.has(id)) continue;
        removeGroup(group);
        sharedGroups.delete(id);
      }
      for (const { id, kind, x, y, z, wish } of visibleOrnaments.values()) {
        // Older rooms may still contain placed LEDs and window decorations.
        if (kind === 'led' || decorationById[kind].target === 'window' || sharedGroups.has(id)) continue;
        const group = addDecoration(kind, new T.Vector3(x, y, z), !sharedSnapshot, undefined, wish);
        group.userData.sharedId = id;
        sharedGroups.set(id, group);
      }
      sharedSceneDirty = false;
      sharedSnapshot = false;
    }
    const groundPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
    function locate(e) {
      setRay(e);
      const item = decorationById[selected];
      let hitPoint;
      if (item.target === 'tree') {
        const hit = ray.intersectObjects(plaza.foliage)[0];
        if (!hit) return null;
        hitPoint = hit.point;
      } else {
        const foregroundHit = ray.intersectObjects(plaza.floorObstacles)[0];
        if (item.category === 'gifts') {
          if (!foregroundHit) return null;
          const { object, face, point } = foregroundHit;
          if (object !== plaza.plinthStone || face.normal.y < .99
            || !isPlinthGiftPosition(item, point.x, point.y, point.z)) return null;
          hitPoint = point;
        } else {
          hitPoint = ray.ray.intersectPlane(groundPlane, new T.Vector3());
          if (!hitPoint || !isPlazaFloor(hitPoint)
            || (foregroundHit && foregroundHit.distance < ray.ray.origin.distanceTo(hitPoint))) return null;
        }
      }
      const stored = storedPosition(item, hitPoint);
      const point = plazaPosition(item, stored, treeSurfaceAt);
      if (item.hangs) preview.rotation.y = Math.atan2(point.x, point.z);
      return { point, stored };
    }
    function clearPreview() {
      if (preview) {
        preview.removeFromParent();
        disposeDecoration(preview);
        preview = null;
      }
    }
    function createPreview(id) {
      clearPreview();
      preview = createSceneDecoration(id, undefined, selectedWish);
      preview.traverse(object => {
        if (!object.material) return;
        object.material.transparent = true;
        object.material.opacity *= .55;
        object.material.depthWrite = false;
      });
      preview.visible = false;
      s.add(preview);
    }
    function choose(id, wish) {
      clearPicked();
      selected = id;
      selectedWish = wish;
      clearPreview();
      r.domElement.style.cursor = id === null ? 'grab' : 'crosshair';
      if (id === null) return;
      createPreview(id);
    }
    function move(e) {
      if (selected === null) return;
      const placement = locate(e);
      if (!preview) return;
      preview.visible = !!placement;
      if (placement) {
        preview.position.copy(placement.point);
        preview.scale.setScalar(decorationScale(selected, placement.stored));
      }
    }
    function placeDecoration(kind, stored, point, wish) {
      if (sharedConnection) {
        const { x, y, z } = stored;
        sharedConnection.current?.submit({ type: 'add', kind, x, y, z, wish });
        choose(null);
        onCancel();
        return;
      }
      addDecoration(kind, stored, true, point, wish);
      choose(null);
      onPlaced();
    }
    function placeTopper() {
      placeDecoration('topper', new T.Vector3(...topperCoordinates));
    }
    function press(e) {
      if (e.pointerType === 'touch' && !e.isPrimary) {
        down = null;
        return;
      }
      down = { x: e.clientX, y: e.clientY, id: e.pointerId };
    }
    function release(e) {
      if (!down || e.pointerId !== down.id) return;
      const distance = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (distance > 7 || catalog.current.parentElement.inert) return;
      if (selected === null) {
        pickOrnament(e);
        return;
      }
      const placement = locate(e);
      if (!placement) return;
      placeDecoration(selected, placement.stored, placement.point, selectedWish);
    }
    function leave(){if(preview)preview.visible=false;}
    function cancel(){down=null;}
    function key(e){if(e.key==='Escape'){clearPicked();if(selected!==null){choose(null);onCancel();}}}
    r.domElement.addEventListener('pointermove',move);r.domElement.addEventListener('pointerdown',press);r.domElement.addEventListener('pointerup',release);r.domElement.addEventListener('pointerleave',leave);r.domElement.addEventListener('pointercancel',cancel);window.addEventListener('keydown',key);
    api.current = { choose, placeTopper, removePicked, clearPicked, applySnapshot, applyChange,
      applyPendingEdit, clearPendingEdit, setBrightness, reset: resetCamera,
      save: () => {
        composer.render();
        const download = document.createElement('a');
        download.download = 'our-christmas-2026.png';
        download.href = r.domElement.toDataURL();
        download.click();
      },
    };
    let frame;
    const mobilePixelRatios = [1.5, 1.35, 1.15, 1];
    const mobileFrameInterval = 1000 / 60;
    let mobileQuality = 0;
    let nextMobileFrame = 0;
    let previousFrame = 0;
    let sampleTime = 0;
    let sampleFrames = 0;
    let slowSamples = 0;
    function resizeScene() {
      const { clientWidth: width, clientHeight: height } = el;
      if (!width || !height) return;
      const mobile = mobileLayout.matches;
      const pixelRatio = Math.min(devicePixelRatio, mobile ? mobilePixelRatios[mobileQuality] : 1.7);
      r.setPixelRatio(pixelRatio);
      r.setSize(width, height, false);
      composer.setPixelRatio(pixelRatio);
      composer.setSize(width, height);
      plaza.setMobile(mobile, pixelRatio);
      bloom.enabled = !mobile;
      if (mobile) {
        // Use the space above the catalog for composition while rendering the
        // same projection under the catalog and the shorter placement bar.
        const panelStyle = getComputedStyle(catalog.current.parentElement);
        const panelInsets = ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth', 'marginBottom']
          .reduce((total, property) => total + parseFloat(panelStyle[property]), 0);
        const visibleHeight = Math.max(1, height - catalog.current.offsetHeight - panelInsets);
        c.zoom = Math.min(.96, width / visibleHeight / .79);
        c.setViewOffset(width, visibleHeight, 0, -Math.round(visibleHeight * .027), width, height);
      } else {
        c.aspect = width / height;
        c.zoom = Math.min(1, c.aspect / 1.52);
        c.clearViewOffset();
      }
    }
    function tick(time = performance.now()) {
      frame = requestAnimationFrame(tick);
      if (mobileLayout.matches) {
        if (time < nextMobileFrame - 1) return;
        nextMobileFrame = Math.max(nextMobileFrame + mobileFrameInterval, time);
        const elapsed = time - previousFrame;
        previousFrame = time;
        if (elapsed < 250 && !resizePending) {
          sampleTime += elapsed;
          sampleFrames++;
        } else {
          sampleTime = sampleFrames = slowSamples = 0;
        }
        if (sampleTime >= 2000) {
          slowSamples = sampleFrames * 1000 / sampleTime < 48 ? slowSamples + 1 : 0;
          sampleTime = sampleFrames = 0;
          if (slowSamples >= 2 && mobilePixelRatios[mobileQuality] > 1) {
            // Keep the lower tier for this session to avoid repeated reallocations.
            const currentRatio = Math.min(devicePixelRatio, mobilePixelRatios[mobileQuality]);
            while (mobileQuality < mobilePixelRatios.length - 1 && mobilePixelRatios[mobileQuality] >= currentRatio) {
              mobileQuality++;
            }
            resizePending = mobilePixelRatios[mobileQuality] < currentRatio;
            slowSamples = 0;
          }
        }
      }
      if (resizePending) {
        resizePending = false;
        resizeScene();
      }
      ctrl.update();
      plaza.updateView(c.position);
      if (!reducedMotion.matches) plaza.animate(time / 1000);
      updateSharedScene();
      animatePlacement(time);
      composer.render();
    }
    tick();
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      mobileLayout.removeEventListener('change', changeLayout);
      r.domElement.removeEventListener('pointermove', move);
      r.domElement.removeEventListener('pointerdown', press);
      r.domElement.removeEventListener('pointerup', release);
      r.domElement.removeEventListener('pointerleave', leave);
      r.domElement.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', key);
      if (preview) {
        preview.removeFromParent();
        disposeDecoration(preview);
      }
      ornaments.forEach(disposeDecoration);
      ornamentReflections.dispose();
      disposeDecoration(treeLights);
      treeLights.dispose();
      ctrl.removeEventListener('change', constrainOrbitTarget);
      ctrl.dispose();
      keyLight.dispose();
      plaza.dispose();
      bloom.dispose();
      composer.dispose();
      r.dispose();
      r.domElement.remove();
    };
  }, []);
  return <div className="scene" ref={host} aria-label="드래그해서 둘러보는 3D 크리스마스 트리와 마을 광장"/>;
}

export function App(){
  const api=useRef();
  const catalog=useRef();
  const choices=useRef();
  const placementCancel=useRef();
  const viewToggle=useRef();
  const lastChoice=useRef(null);
  const [category,setCategory]=useState(categories[0].id);
  const [selections,setSelections]=useState({});
  const [placing,setPlacing]=useState(false);
  const [editingWish,setEditingWish]=useState(false);
  const [viewing,setViewing]=useState(false);
  const [selectedOrnament,setSelectedOrnament]=useState(false);
  const [brightness,setBrightness]=useState(MIN_BRIGHTNESS);
  const [brightnessOpen,setBrightnessOpen]=useState(false);
  const [toast,setToast]=useState('');
  const toastTimer=useRef();
  const shareAvailable=import.meta.env.MODE==='cloudflare';
  const notify=useCallback((message)=>{
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current=setTimeout(()=>setToast(''),3200);
  },[]);
  useEffect(()=>()=>clearTimeout(toastTimer.current),[]);
  const shared=useSharedRoom(shareAvailable,api,notify);
  const roomStatus={
    connecting:'방에 연결 중이에요.',
    reconnecting:'연결이 끊겼어요. 다시 연결 중이에요.',
    full:'방이 가득 찼어요.',
  }[shared.status];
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

  const categoryItems=decorations.filter(d=>d.category===category);
  const type=selections[category] ?? categoryItems[0].id;
  const item=decorationById[type];
  const placementText=item.category==='gifts' ? '트리 아래 회색 받침대의 빈 곳을 눌러주세요'
    : ({floor:'광장 바닥',tree:'트리'}[item.target])+'의 원하는 위치를 눌러주세요';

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
    const tab=document.getElementById('tab-'+categories[next].id);
    tab.focus({preventScroll:true});
    tab.scrollIntoView({block:'nearest',inline:'nearest'});
  }

  function select(id,button){
    if (id === 'topper') {
      api.current.placeTopper();
      return;
    }
    lastChoice.current={
      button,
      list:choices.current,
      scrollLeft:choices.current.scrollLeft,
      focused:document.activeElement===button,
    };
    setSelections(v=>({...v,[category]:id}));
    if (id === WISH_KIND) {
      api.current.choose(null);
      setEditingWish(true);
      return;
    }
    setPlacing(true);
    api.current.choose(id);
  }

  function placeWish(wish) {
    setEditingWish(false);
    setPlacing(true);
    api.current.choose(WISH_KIND, wish);
  }

  function cancelPlacement(){
    api.current.choose(null);
    setPlacing(false);
  }

  function toggleView(){
    if(!viewing){
      cancelPlacement();
      setBrightnessOpen(false);
      setToast('');
    }
    setViewing(!viewing);
  }

  return <main>
    <div className="workspace" data-placing={placing} data-viewing={viewing}>
      <section className="canvas-area">
        <Room api={api} catalog={catalog} onSelected={setSelectedOrnament} sharedConnection={shareAvailable ? shared.connection : null} onPlaced={()=>{setPlacing(false);notify('원하는 위치에 장식을 달았어요');}} onCancel={()=>setPlacing(false)}/>
        <button
          ref={viewToggle}
          type="button"
          className="view-toggle"
          aria-label={viewing?'UI 보이기':'UI 숨기기'}
          onClick={toggleView}
        >
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 16V6a2 2 0 0 1 2-2h12"/>
            <rect x="7" y="8" width="14" height="12" rx="2"/>
            <path d={viewing?'m11 15 3-3 3 3':'m11 13 3 3 3-3'}/>
          </svg>
        </button>
        {!viewing&&shareAvailable&&(roomStatus||shared.error)&&<div className="share-controls">
          <div className="share-status" role="status">
            {shared.error||roomStatus}
            {shared.status==='full'&&<button type="button" onClick={()=>shared.connection.current?.retry()}>다시 연결</button>}
          </div>
        </div>}
        {!viewing&&<div className="brightness-control" onKeyDown={event=>{
          if(event.key!=='Escape'||!brightnessOpen)return;
          event.stopPropagation();
          setBrightnessOpen(false);
          event.currentTarget.querySelector('button').focus();
        }}>
          <button type="button" className="brightness-toggle" aria-label="주변 밝기"
            aria-expanded={brightnessOpen} aria-controls="brightness-slider"
            onClick={()=>setBrightnessOpen(open=>!open)}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4"/>
              <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>
            </svg>
          </button>
          <label id="brightness-slider" className="brightness-slider" hidden={!brightnessOpen}>
            <span>주변 밝기</span>
            <input
              type="range"
              min={MIN_BRIGHTNESS}
              max="100"
              value={brightness}
              aria-valuetext={`${brightness}%`}
              onChange={event => setBrightness(event.currentTarget.valueAsNumber)}
            />
          </label>
        </div>}
        {!viewing&&placing&&<div className="placement-hint desktop-placement">
          <DecorationIcon item={item}/><div className="placement-copy" role="status"><strong>{item.name}</strong><span>{placementText}</span></div>
          <button onClick={cancelPlacement}>취소</button>
        </div>}
        {!viewing&&selectedOrnament&&!placing&&<div className="placement-hint ornament-selection">
          <span className="ornament-selection-label">선택한 장식</span>
          <button className="delete-ornament" disabled={shareAvailable&&shared.status!=='ready'}
            onClick={()=>{if(api.current.removePicked()&&!shareAvailable)notify('장식을 삭제했어요');}}>
            삭제
          </button>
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
              {categoryItems.map(d=>{
                const selected=placing&&type===d.id;
                return <button key={d.id} className={selected?'choice selected':'choice'}
                  onClick={e=>select(d.id,e.currentTarget)} aria-pressed={selected}>
                  <DecorationIcon item={d}/>
                  <span>{d.name}{d.detail&&<small>{d.detail}</small>}</span>
                </button>;
              })}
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
    {editingWish && <WishDialog onCancel={() => setEditingWish(false)} onConfirm={placeWish}/>}
    {!viewing&&toast&&<div className="toast" role="status">{toast}</div>}
  </main>;
}
