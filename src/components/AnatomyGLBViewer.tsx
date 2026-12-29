import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Info, LoaderCircle, Minus, Plus, RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  ANATOMY_MODEL_CATALOG,
  ANATOMY_MODEL_LAYERS,
  ANATOMY_MODEL_REGION_STRUCTURE_KEYS,
  ANATOMY_MODEL_STRUCTURES,
  type AnatomyModelLayerKey,
} from '../data/anatomyModelGroups';

const MODEL_LAYER_NAMES = new Set<string>(ANATOMY_MODEL_LAYERS.map(({ key }) => key));
const MODEL_MESH_LAYER_NAMES = new Set(
  ANATOMY_MODEL_LAYERS.map(({ key }) => key).filter((key) => key !== 'joints')
);
const STRUCTURE_LAYER_BY_KEY = new Map(
  ANATOMY_MODEL_STRUCTURES.map(({ key, system }) => [key, system])
);
const MODEL_ENTRY_BY_KEY = new Map(
  ANATOMY_MODEL_CATALOG.filter((entry) => entry.sex !== 'female').map((entry) => [entry.key, entry])
);
const TARGET = new THREE.Vector3(0, 0.92, 0);
const DEFAULT_DISTANCE = 3.55;
const MIN_DISTANCE = 0.6;
const MAX_DISTANCE = 6;
const JOINT_RADIUS = 0.038;
const noRaycast: THREE.Mesh['raycast'] = () => {};

type SystemMaterialKey = Exclude<AnatomyModelLayerKey, 'skin' | 'joints'>;
const SYSTEM_MATERIAL: Record<SystemMaterialKey | 'joints', { color: string; opacity: number; roughness: number }> = {
  joints: { color: '#ff9a3c', opacity: 0, roughness: 0.4 },
  skeleton: { color: '#efe6d2', opacity: 0.55, roughness: 0.7 },
  muscles: { color: '#b5463d', opacity: 0.85, roughness: 0.6 },
  organs: { color: '#c96f5d', opacity: 1, roughness: 0.45 },
  vessels: { color: '#c0392b', opacity: 1, roughness: 0.35 },
  nerves: { color: '#f2c14e', opacity: 1, roughness: 0.5 },
};
const PICK_PRIORITY: Record<AnatomyModelLayerKey, number> = {
  skin: -1,
  skeleton: 0,
  vessels: 1,
  nerves: 1,
  muscles: 2,
  organs: 3,
  joints: 4,
};

function isModelLayerKey(name: string): name is AnatomyModelLayerKey {
  return MODEL_LAYER_NAMES.has(name);
}

interface AnatomyGLBViewerProps {
  activeId: string | null;
  activeLabel: string | null;
  visibleLayers: ReadonlySet<AnatomyModelLayerKey>;
  visibleStructures: ReadonlySet<string>;
  isolatedStructureId: string | null;
  onSelect: (id: string) => void;
  fallback: ReactNode;
}

type ModelRegion = 'body' | keyof typeof ANATOMY_MODEL_REGION_STRUCTURE_KEYS;

function disposeModel(root: THREE.Object3D) {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material) => {
      Object.values(material).forEach((value) => {
        if (value instanceof THREE.Texture) value.dispose();
      });
      material.dispose();
    });
  });
}

function frameObjects(
  objects: THREE.Object3D[],
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls
) {
  const bounds = new THREE.Box3();
  objects.forEach((object) => bounds.expandByObject(object));
  if (bounds.isEmpty()) return;

  const sphere = bounds.getBoundingSphere(new THREE.Sphere());
  if (sphere.radius <= 0) return;

  const verticalFov = THREE.MathUtils.degToRad(camera.fov);
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect);
  const distance = THREE.MathUtils.clamp(
    Math.max(
      sphere.radius / Math.sin(verticalFov / 2),
      sphere.radius / Math.sin(horizontalFov / 2)
    ) * 1.15,
    MIN_DISTANCE,
    MAX_DISTANCE
  );
  const direction = camera.position.clone().sub(controls.target);
  if (direction.lengthSq() === 0) direction.set(0, 0, 1);
  direction.normalize();

  controls.target.copy(sphere.center);
  camera.position.copy(sphere.center).addScaledVector(direction, distance);
  camera.lookAt(sphere.center);
  controls.update();
}

function resetView(camera: THREE.PerspectiveCamera, controls: OrbitControls) {
  controls.target.copy(TARGET);
  camera.position.set(TARGET.x, TARGET.y + 0.1, TARGET.z + DEFAULT_DISTANCE);
  controls.update();
}

function createSkinMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    uniforms: {
      uColor: { value: new THREE.Color('#e9b596') },
      uRim: { value: new THREE.Color('#d98c6a') },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;

      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uRim;
      varying vec3 vNormal;
      varying vec3 vView;

      void main() {
        float f = 1.0 - abs(dot(normalize(vNormal), normalize(vView)));
        float rim = pow(f, 2.2);
        vec3 color = mix(uColor, uRim, rim);
        float light = 0.75 + 0.25 * max(dot(normalize(vNormal), normalize(vec3(0.3, 0.6, 0.8))), 0.0);
        gl_FragColor = vec4(color * light, 0.07 + 0.5 * rim);
      }
    `,
  });
}

function isEffectivelyVisible(object: THREE.Object3D) {
  let current: THREE.Object3D | null = object;
  while (current) {
    if (!current.visible) return false;
    current = current.parent;
  }
  return true;
}

export function AnatomyGLBViewer({
  activeId,
  activeLabel,
  visibleLayers,
  visibleStructures,
  isolatedStructureId,
  onSelect,
  fallback,
}: AnatomyGLBViewerProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const layerGroupsRef = useRef(new Map<string, THREE.Object3D>());
  const structuresRef = useRef(new Map<string, THREE.Object3D>());
  const onSelectRef = useRef(onSelect);
  const activeIdRef = useRef(activeId);
  const hoveredIdRef = useRef<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedRegion, setFocusedRegion] = useState<ModelRegion>('body');

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    hoveredIdRef.current = hoveredId;
  }, [hoveredId]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    layerGroupsRef.current.clear();
    structuresRef.current.clear();

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
    camera.position.set(TARGET.x, TARGET.y + 0.1, TARGET.z + DEFAULT_DISTANCE);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a58f, 1.1));

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(2, 4, 3);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffffff, 0.7);
    fillLight.position.set(-3, 2, -2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.5);
    rimLight.position.set(0, 1, -4);
    scene.add(rimLight);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch (rendererError) {
      // oxlint-disable-next-line react/set-state-in-effect -- Surface WebGL setup failures in the viewer.
      setError(rendererError instanceof Error ? rendererError.message : 'WebGL não está disponível neste navegador.');
      // oxlint-disable-next-line react/set-state-in-effect -- Switch to the fallback after renderer setup fails.
      setStatus('error');
      return;
    }

    renderer.setPixelRatio(Math.max(1, Math.min(window.devicePixelRatio || 1, 2)));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1;
    host.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', 'Modelo anatômico tridimensional. Arraste para girar e use Ctrl+roda, os botões ou pinça para aproximar.');
    renderer.domElement.setAttribute('role', 'img');

    const labelRenderer = new CSS2DRenderer();
    labelRenderer.domElement.className = 'pointer-events-none absolute inset-0 overflow-hidden';
    labelRenderer.domElement.style.zIndex = '1';
    host.appendChild(labelRenderer.domElement);
    sceneRef.current = scene;
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = MIN_DISTANCE;
    controls.maxDistance = MAX_DISTANCE;
    controls.minPolarAngle = Math.PI * 0.12;
    controls.maxPolarAngle = Math.PI * 0.88;
    controls.rotateSpeed = 0.7;
    controls.enableZoom = false;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controlsRef.current = controls;

    const resize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      labelRenderer.setSize(width, height);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    let disposed = false;
    let modelRoot: THREE.Group | null = null;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

    loader.load(
      `${import.meta.env.BASE_URL}models/anatomy-male.glb`,
      (gltf) => {
        if (disposed) {
          disposeModel(gltf.scene);
          return;
        }

        const layers = new Map<string, THREE.Object3D>();
        for (const name of MODEL_MESH_LAYER_NAMES) {
          const object = gltf.scene.getObjectByName(name);
          if (object) layers.set(name, object);
        }

        const missingLayers = [...MODEL_MESH_LAYER_NAMES].filter((name) => !layers.has(name));
        if (missingLayers.length > 0) {
          disposeModel(gltf.scene);
          renderer.setAnimationLoop(null);
          setError(`O modelo não contém as camadas esperadas: ${missingLayers.join(', ')}.`);
          setStatus('error');
          return;
        }

        const jointsGroup = new THREE.Group();
        jointsGroup.name = 'joints';
        gltf.scene.add(jointsGroup);
        layers.set('joints', jointsGroup);

        const structures = new Map<string, THREE.Object3D>();
        const jointGeometry = new THREE.SphereGeometry(JOINT_RADIUS, 24, 16);
        for (const entry of ANATOMY_MODEL_STRUCTURES) {
          if (entry.system !== 'joints') continue;
          if (!entry.anchor) continue;
          const joint = new THREE.Mesh(
            jointGeometry,
            new THREE.MeshStandardMaterial({
              color: entry.color,
              roughness: SYSTEM_MATERIAL.joints.roughness,
              transparent: true,
              opacity: SYSTEM_MATERIAL.joints.opacity,
              depthWrite: false,
            })
          );
          joint.name = entry.key;
          joint.userData.anatomyKey = entry.key;
          joint.userData.system = 'joints';
          joint.position.fromArray(entry.anchor);
          joint.renderOrder = 5;
          jointsGroup.add(joint);
          structures.set(entry.key, joint);
        }

        for (const entry of ANATOMY_MODEL_STRUCTURES) {
          if (entry.system === 'joints') continue;
          const object = gltf.scene.getObjectByName(entry.key);
          if (object) structures.set(entry.key, object);
        }

        const skinMaterial = createSkinMaterial();
        gltf.scene.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          let owner: THREE.Object3D | null = object;
          while (owner && !MODEL_ENTRY_BY_KEY.has(owner.name)) owner = owner.parent;
          if (!owner) return;

          const entry = MODEL_ENTRY_BY_KEY.get(owner.name);
          if (!entry) return;
          object.userData.anatomyKey = entry.key;
          object.userData.system = entry.system;
          if (entry.system === 'skin') {
            object.material = skinMaterial;
            object.raycast = noRaycast;
            object.renderOrder = 10;
            return;
          }
          if (entry.system === 'joints') return;

          const systemMaterial = SYSTEM_MATERIAL[entry.system];
          object.material = new THREE.MeshStandardMaterial({
            color: new THREE.Color(entry.color ?? systemMaterial.color),
            roughness: systemMaterial.roughness,
            metalness: 0,
            transparent: systemMaterial.opacity < 1,
            opacity: systemMaterial.opacity,
            depthWrite: systemMaterial.opacity >= 1,
          });
        });

        gltf.scene.updateMatrixWorld(true);
        modelRoot = gltf.scene;
        layerGroupsRef.current = layers;
        structuresRef.current = structures;
        scene.add(modelRoot);
        resetView(camera, controls);
        setStatus('ready');
      },
      undefined,
      (loadError: unknown) => {
        if (disposed) return;
        renderer.setAnimationLoop(null);
        setError(loadError instanceof Error ? loadError.message : 'Não foi possível carregar os arquivos do modelo 3D.');
        setStatus('error');
      }
    );

    let pointerStart: { x: number; y: number } | null = null;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const pickStructureAt = (clientX: number, clientY: number) => {
      const root = modelRoot;
      if (!root) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(pointer, camera);

      let best: THREE.Intersection | null = null;
      for (const hit of raycaster.intersectObject(root, true)) {
        const system = hit.object.userData.system as AnatomyModelLayerKey | undefined;
        if (!system || system === 'skin' || !isEffectivelyVisible(hit.object)) continue;
        if (!best) {
          best = hit;
          continue;
        }
        const bestSystem = best.object.userData.system as AnatomyModelLayerKey;
        if (
          PICK_PRIORITY[system] > PICK_PRIORITY[bestSystem] &&
          (system === 'organs' || system === 'joints')
        ) {
          best = hit;
        }
      }
      const key: unknown = best?.object.userData.anatomyKey;
      return typeof key === 'string' ? key : null;
    };
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const cameraOffset = camera.position.clone().sub(controls.target);
      const distance = THREE.MathUtils.clamp(
        cameraOffset.length() * Math.exp(event.deltaY * 0.0025),
        MIN_DISTANCE,
        MAX_DISTANCE
      );
      camera.position.copy(controls.target).add(cameraOffset.setLength(distance));
      controls.update();
    };
    const onPointerDown = (event: PointerEvent) => {
      pointerStart = null;
      if (event.button !== 0) return;
      pointerStart = { x: event.clientX, y: event.clientY };
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.buttons) {
        setHoveredId(null);
        return;
      }
      const key = pickStructureAt(event.clientX, event.clientY);
      setHoveredId((current) => (current === key ? current : key));
    };
    const onPointerLeave = () => setHoveredId(null);
    const onPointerUp = (event: PointerEvent) => {
      const start = pointerStart;
      pointerStart = null;
      if (!start) return;
      const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (moved > 6) return;
      const key = pickStructureAt(event.clientX, event.clientY);
      if (key) onSelectRef.current(key);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    host.addEventListener('wheel', onWheel, { passive: false });
    const animationStart = performance.now();
    let previousActiveId: string | null = null;
    let previousHoveredId: string | null = null;
    const updateHighlight = (
      key: string,
      mode: 'selected' | 'hovered' | 'clear',
      intensity = 0
    ) => {
      const object = structuresRef.current.get(key);
      const system = STRUCTURE_LAYER_BY_KEY.get(key);
      if (!object || !system) return;
      const systemMaterial = SYSTEM_MATERIAL[system];
      const highlighted = mode !== 'clear';
      const opacity = highlighted ? (system === 'joints' ? 0.55 : 1) : systemMaterial.opacity;
      object.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const material of materials) {
          if (!(material instanceof THREE.MeshStandardMaterial)) continue;
          material.emissive.set(
            mode === 'hovered' ? '#ff7a2f' : mode === 'selected' ? '#e5391b' : '#000000'
          );
          material.emissiveIntensity = mode === 'hovered' ? 0.75 : intensity;
          if (material.opacity !== opacity) {
            material.opacity = opacity;
            material.needsUpdate = true;
          }
          const transparent = opacity < 1;
          const depthWrite = opacity >= 1 && system !== 'joints';
          if (material.transparent !== transparent || material.depthWrite !== depthWrite) {
            material.transparent = transparent;
            material.depthWrite = depthWrite;
            material.needsUpdate = true;
          }
        }
      });
    };
    renderer.setAnimationLoop(() => {
      controls.update();
      const elapsed = (performance.now() - animationStart) / 1000;
      const pulse = 0.35 + 0.25 * Math.sin(elapsed * 3);
      const activeKey = activeIdRef.current;
      const hoveredKey = hoveredIdRef.current;
      if (previousActiveId && previousActiveId !== activeKey && previousActiveId !== hoveredKey) {
        updateHighlight(previousActiveId, 'clear');
      }
      if (previousHoveredId && previousHoveredId !== hoveredKey && previousHoveredId !== activeKey) {
        updateHighlight(previousHoveredId, 'clear');
      }
      if (activeKey && activeKey !== hoveredKey) updateHighlight(activeKey, 'selected', pulse);
      if (hoveredKey) updateHighlight(hoveredKey, 'hovered');
      previousActiveId = activeKey;
      previousHoveredId = hoveredKey;
      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    });

    return () => {
      disposed = true;
      renderer.setAnimationLoop(null);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      host.removeEventListener('wheel', onWheel);
      resizeObserver.disconnect();
      controls.dispose();
      if (modelRoot) disposeModel(modelRoot);
      const label = scene.getObjectByName('active-anatomy-label');
      if (label instanceof CSS2DObject) label.element.remove();
      renderer.dispose();
      labelRenderer.domElement.remove();
      renderer.domElement.remove();
      controlsRef.current = null;
      cameraRef.current = null;
      sceneRef.current = null;
      layerGroupsRef.current.clear();
      structuresRef.current.clear();
    };
  }, []);

  useEffect(() => {
    for (const [name, object] of layerGroupsRef.current) {
      // oxlint-disable-next-line react/immutability -- Three.js layer nodes are updated imperatively.
      object.visible = isModelLayerKey(name) && visibleLayers.has(name);
    }
    for (const [key, object] of structuresRef.current) {
      // oxlint-disable-next-line react/immutability -- Three.js structure nodes are updated imperatively.
      object.visible =
        visibleStructures.has(key) &&
        (isolatedStructureId === null || isolatedStructureId === key);
    }
  }, [visibleLayers, visibleStructures, isolatedStructureId, status]);

  useEffect(() => {
    const displayedId = hoveredId ?? activeId;
    const activeObject = displayedId ? structuresRef.current.get(displayedId) : null;
    const labelText = hoveredId
      ? MODEL_ENTRY_BY_KEY.get(hoveredId)?.label ?? activeLabel
      : activeLabel;
    const scene = sceneRef.current;
    const oldLabel = scene?.getObjectByName('active-anatomy-label');
    if (oldLabel instanceof CSS2DObject) oldLabel.element.remove();
    oldLabel?.removeFromParent();
    if (!scene || !activeObject || !labelText || !isEffectivelyVisible(activeObject)) return;

    const element = document.createElement('div');
    element.className = 'rounded-md border border-[#e5391b]/50 bg-[#141417]/90 px-2.5 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur';
    element.textContent = labelText;
    element.setAttribute('role', 'status');
    const label = new CSS2DObject(element);
    label.name = 'active-anatomy-label';
    label.position.copy(new THREE.Box3().setFromObject(activeObject).getCenter(new THREE.Vector3()));
    scene.add(label);
  }, [activeId, activeLabel, hoveredId, visibleLayers, visibleStructures, isolatedStructureId, status]);

  const zoomBy = (factor: number) => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const offset = camera.position.clone().sub(controls.target);
    const distance = THREE.MathUtils.clamp(offset.length() * factor, MIN_DISTANCE, MAX_DISTANCE);
    camera.position.copy(controls.target).add(offset.setLength(distance));
    controls.update();
  };

  const focusRegion = (region: ModelRegion) => {
    setFocusedRegion(region);
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    if (region === 'body') {
      resetView(camera, controls);
      return;
    }

    const objects = ANATOMY_MODEL_REGION_STRUCTURE_KEYS[region]
      .map((key) => structuresRef.current.get(key))
      .filter((object): object is THREE.Object3D => Boolean(object));
    frameObjects(objects, camera, controls);
  };

  return (
    <div className="w-full">
      {status === 'ready' && (
        <div className="mb-3 flex gap-1.5 overflow-x-auto" role="group" aria-label="Focar região">
          {([
            ['body', 'Corpo'],
            ['head', 'Cabeça'],
            ['thorax', 'Tórax'],
            ['abdomen', 'Abdome'],
            ['pelvis', 'Pelve'],
          ] as const).map(([region, label]) => (
            <button
              key={region}
              type="button"
              aria-pressed={focusedRegion === region}
              onClick={() => focusRegion(region)}
              className={`inline-flex min-h-8 shrink-0 cursor-pointer items-center rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                focusedRegion === region
                  ? 'border-teal-300/50 bg-teal-700/80 text-white'
                  : 'border-white/15 text-slate-200 hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="relative aspect-[1/1.08] min-h-[460px] max-h-[700px] w-full overflow-hidden rounded-xl">
        <div ref={hostRef} className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" />
        {status === 'loading' && (
          <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0b1418]/60 text-sm text-slate-200 backdrop-blur-[2px]">
            <LoaderCircle className="h-6 w-6 animate-spin text-teal-300" aria-hidden="true" />
            Carregando modelo anatômico…
          </div>
        )}
        {status === 'error' && (
          <div className="absolute inset-0 overflow-y-auto bg-[#0b1418]/95 p-4">
            <div role="alert" className="mx-auto max-w-md rounded-lg border border-amber-300/25 bg-[#141c21] p-4 text-sm text-slate-200">
              <div className="mb-1.5 flex items-center gap-2 font-semibold text-amber-200">
                <Info className="h-4 w-4" aria-hidden="true" />
                Visualizador 3D indisponível
              </div>
              <p className="text-xs leading-relaxed text-slate-400">{error}</p>
            </div>
            <div className="mx-auto mt-4 max-w-sm overflow-hidden rounded-lg border border-white/10">{fallback}</div>
          </div>
        )}
        {status === 'ready' && (
          <>
            <div className="absolute top-3 right-3 z-10">
              <button
                type="button"
                onClick={() => focusRegion('body')}
                className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md border border-white/15 bg-[#141417]/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur transition-colors hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Corpo inteiro
              </button>
            </div>
            <div className="absolute top-1/2 right-3 z-10 flex -translate-y-1/2 flex-col gap-1">
              <button
                type="button"
                aria-label="Afastar"
                onClick={() => zoomBy(1.2)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-white/15 bg-[#141417]/80 text-slate-200 backdrop-blur transition-colors hover:bg-white/10"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Aproximar"
                onClick={() => zoomBy(1 / 1.2)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-white/15 bg-[#141417]/80 text-slate-200 backdrop-blur transition-colors hover:bg-white/10"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
