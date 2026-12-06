import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {categories, decorations, decorationById, createDecoration, disposeDecoration} from './decorations';
import {DecorationIcon} from './DecorationIcon';
function Room({api,catalog,onPlaced,onCancel,onSelected}){const host=useRef();useEffect(()=>{const el=host.current,s=new T.Scene();s.background=new T.Color('#b1aa9e');const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(Math.min(devicePixelRatio,1.7));r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=T.ACESFilmicToneMapping;el.appendChild(r.domElement);const c=new T.PerspectiveCamera(38,1,.1,60);c.position.set(6.7,4.7,9.5);const ctrl=new OrbitControls(c,r.domElement);ctrl.target.set(-.4,2.5,0);ctrl.enableDamping=true;ctrl.enablePan=false;ctrl.minDistance=6;ctrl.maxDistance=15;ctrl.maxPolarAngle=1.5;ctrl.minAzimuthAngle=-.8;ctrl.maxAzimuthAngle=1.1;
const mat=(color,metalness=0,roughness=.7)=>new T.MeshStandardMaterial({color,metalness,roughness});const wall=mat('#b6aea0'),trim=mat('#dcd6c9'),wood=mat('#95826b'),green=mat('#3c5143'),snow=mat('#eeeae1'),gold=mat('#b49b66',.45,.32),pearl=mat('#e5e0d5',.25,.32),silver=mat('#a7afac',.3,.34);
const mesh=(g,m,x,y,z,p=s)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;};const box=(w,h,d,m,x,y,z,p)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p);
box(18,.12,16,wood,0,-.12,2);for(let i=-9;i<10;i++){box(.012,.006,16,mat('#796851'),i*.8,-.05,2);for(let j=-2;j<4;j++)box(.79,.006,.009,mat('#7f6e57'),i*.8+.4,-.05,j*3+(i%2)*1.5);}box(18,9,.15,wall,0,4.4,-2.7);box(.15,9,14,wall,-5.2,4.4,4);box(18,.2,.12,trim,0,.15,-2.55);box(.12,.2,14,trim,-5.05,.15,4);
box(5.1,5.1,.13,trim,2,3.15,-2.5);box(4.8,4.8,.13,mat('#293b40',.45,.16),2,3.15,-2.4);for(const x of [-.45,2,4.45])box(.12,5,.18,trim,x,3.15,-2.25);for(const y of [.7,3.1,5.6])box(5.05,.12,.18,trim,2,y,-2.25);
let seed=719;const rand=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};const tree=new T.Group();tree.position.x=-.9;s.add(tree);mesh(new T.CylinderGeometry(1.65,1.68,.08,64),snow,0,.03,0,tree);mesh(new T.CylinderGeometry(.16,.23,.6,12),wood,0,.3,0,tree);
const branchGeo=new T.SphereGeometry(1,12,10);for(let layer=0;layer<18;layer++){const y=.48+layer*.25,radius=1.48*(1-layer/19);for(let k=0;k<12;k++){const a=k/12*Math.PI*2+layer*.67,len=radius*(.68+rand()*.28);const branch=mesh(branchGeo,green,Math.cos(a)*len*.48,y-.07,Math.sin(a)*len*.48,tree);branch.scale.set(.13,len*.62,.13);branch.rotation.z=(Math.cos(a)*.22);}}
// Rounded foliage clusters create a soft, full canopy instead of sharp, striped boughs.
const foliage=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial({color:'#ffffff',roughness:.88}),5000),snowTips=new T.InstancedMesh(new T.SphereGeometry(1,8,6),snow,300);const dummy=new T.Object3D();const greens=['#345d38','#3e7142','#4d7b49','#597f4d'].map(color=>new T.Color(color));for(let i=0;i<5000;i++){const y=.42+rand()*4.48,rad=1.53*(1-(y-.4)/4.95),a=rand()*Math.PI*2,rr=rad*(.45+rand()*.55);dummy.position.set(Math.cos(a)*rr,y,Math.sin(a)*rr);const direction=new T.Vector3(Math.cos(a)*.65,-.72,Math.sin(a)*.65).normalize();dummy.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction);const size=.042+rand()*.028;dummy.scale.set(size*(.7+rand()*.4),size*(2.2+rand()*1.2),size*(.7+rand()*.4));dummy.updateMatrix();foliage.setMatrixAt(i,dummy.matrix);foliage.setColorAt(i,greens[Math.floor(rand()*greens.length)]);}foliage.instanceColor.needsUpdate=true;for(let i=0;i<300;i++){const y=.55+rand()*4.3,rad=1.53*(1-(y-.4)/4.95),a=rand()*Math.PI*2,rr=rad*(.86+rand()*.15);dummy.position.set(Math.cos(a)*rr,y,Math.sin(a)*rr);dummy.rotation.set(rand()*Math.PI,rand()*Math.PI,rand()*Math.PI);const size=.012+rand()*.018;dummy.scale.set(size*1.4,size,size);dummy.updateMatrix();snowTips.setMatrixAt(i,dummy.matrix);}foliage.castShadow=true;foliage.receiveShadow=true;snowTips.castShadow=false;snowTips.receiveShadow=true;tree.add(foliage,snowTips);
const ornaments=[];
function register(group,position){group.position.copy(position);s.add(group);ornaments.push(group);r.shadowMap.needsUpdate=true;return group;}
const treeBallPalette=['ball-red','ball-green','ball-gold','ball-red','ball-green','ball-gold','ball-red','ball-green','ball-pearl','ball-silver'];
for(let i=0;i<72;i++){const y=.58+rand()*4,a=rand()*Math.PI*2,rad=1.5*(1-(y-.5)/4.8)+.04;const group=createDecoration(treeBallPalette[i%treeBallPalette.length]);group.scale.setScalar((.045+rand()*.05)/.19);register(group,new T.Vector3(Math.cos(a)*rad-.9,y,Math.sin(a)*rad));}
register(createDecoration('garland'),new T.Vector3(-.9,0,0));
const teddy=register(createDecoration('plush-bear'),new T.Vector3(1.35,-.055,1));teddy.rotation.y=.28;
let topper=register(createDecoration('topper'),new T.Vector3(-.9,5.15,0));
const bulbPalette=['#f4c95d','#d45c50','#68a76d','#7195d2'].map(color=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.65,roughness:.45}));for(let i=0;i<190;i++){const y=.4+i/190*4.6,a=i*.69,rr=1.52*(1-(y-.4)/4.95);const bulb=mesh(new T.SphereGeometry(.024,8,6),bulbPalette[i%bulbPalette.length],Math.cos(a)*rr,y,Math.sin(a)*rr,tree);bulb.castShadow=false;}
const roomAmbient=new T.AmbientLight('#ffe8cc',.95);s.add(roomAmbient);const sun=new T.DirectionalLight('#ffe5c4',1.65);sun.position.set(-3,8,7);sun.shadow.radius=7;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-8,right:8,top:9,bottom:-8});sun.shadow.normalBias=.045;s.add(sun);const glow=new T.PointLight('#ffc27c',.85,8,2);glow.position.set(-.8,2,1);s.add(glow);
for(let i=0;i<7;i++){const w=.3+rand()*.35,h=.25+rand()*.4,x=-2.4+rand()*2.3,z=.6+rand()*1.3;box(w,h,w,i%2?pearl:gold,x,h/2+.05,z);box(w+.01,.04,.045,trim,x,h+.06,z);box(.045,h+.02,w+.01,trim,x,h/2+.05,z);}for(let i=0;i<3;i++)mesh(new T.SphereGeometry(.28+i*.055,28,20),[pearl,gold,silver][i],-.6+i*.62,.33,1.45);
const mobileLayout=window.matchMedia('(max-width: 800px)');
const composer=new EffectComposer(r);composer.addPass(new RenderPass(s,c));const bloom=new UnrealBloomPass(new T.Vector2(el.clientWidth,el.clientHeight),.24,.42,.78);composer.addPass(bloom);let resizePending=true,lastWidth=0,lastHeight=0;const resize=()=>{resizePending=true;};const ro=new ResizeObserver(resize);ro.observe(el);ro.observe(catalog.current);mobileLayout.addEventListener('change',resize);r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;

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
api.current={choose,removePicked,clearPicked,light:v=>{roomAmbient.intensity=v?1.8:.12;sun.intensity=v?2:0;s.background.set(v?'#b1aa9e':'#171d29');r.shadowMap.needsUpdate=true;},reset:()=>{c.position.set(6.7,4.7,9.5);ctrl.target.set(-.4,2.5,0);},save:()=>{r.render(s,c);let a=document.createElement('a');a.download='our-christmas-2026.png';a.href=r.domElement.toDataURL();a.click();}};let frame;function tick(){if(resizePending){resizePending=false;const width=el.clientWidth,height=el.clientHeight;if(width>0&&height>0){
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
}}ctrl.update();composer.render();frame=requestAnimationFrame(tick);}tick();return()=>{cancelAnimationFrame(frame);ro.disconnect();mobileLayout.removeEventListener('change',resize);r.domElement.removeEventListener('pointermove',move);r.domElement.removeEventListener('pointerdown',press);r.domElement.removeEventListener('pointerup',release);r.domElement.removeEventListener('pointerleave',leave);r.domElement.removeEventListener('pointercancel',cancel);window.removeEventListener('keydown',key);if(preview){preview.removeFromParent();disposeDecoration(preview);}ornaments.forEach(disposeDecoration);canopy.material.dispose();ctrl.dispose();s.traverse(o=>o.geometry?.dispose());composer.dispose();r.dispose();r.domElement.remove();};},[]);return <div className="scene" ref={host} aria-label="드래그해서 둘러보는 3D 크리스마스 트리"/>;}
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
  const [toast,setToast]=useState('');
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
        <button type="button" role="switch" aria-checked={lit} aria-label="방 조명" title={lit?'방 조명 끄기':'방 조명 켜기'} className={'light-toggle '+(lit?'is-on':'is-off')} onClick={()=>{setLit(!lit);api.current.light(!lit);notify(lit?'방 조명을 껐어요':'방 조명을 켰어요');}}><svg viewBox="-3 -4 38 36" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path className="bulb-glass" d="M11 20c0-3-4-4-4-9a9 9 0 0 1 18 0c0 5-4 6-4 9v2H11z"/><path d="M12 26h8m-6 3h4m-2-7v-7m-3-2 3 2 3-2"/><g className="bulb-rays"><path d="M16 0v-2M3 3l-2-2m28 2 2-2M3 13H0m29 0h3"/></g></svg></button>
        {placing&&<div className="placement-hint desktop-placement">
          <span role="status">{placementText}</span>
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
