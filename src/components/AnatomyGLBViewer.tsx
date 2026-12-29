import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Info, LoaderCircle, RotateCcw } from 'lucide-react';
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
const STRUCTURE_LAYER_BY_KEY = new Map(
  ANATOMY_MODEL_STRUCTURES.map(({ key, system }) => [key, system])
);
const STRUCTURE_COLOR_BY_KEY = new Map(
  ANATOMY_MODEL_CATALOG.map(({ key, color }) => [key, color])
);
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
  const distance =
    Math.max(
      sphere.radius / Math.sin(verticalFov / 2),
      sphere.radius / Math.sin(horizontalFov / 2)
    ) * 1.15;
  const direction = camera.position.clone().sub(controls.target);
  if (direction.lengthSq() === 0) direction.set(0, 0, 1);
  direction.normalize();

  controls.target.copy(sphere.center);
  camera.position.copy(sphere.center).addScaledVector(direction, distance);
  camera.near = Math.max(0.001, distance / 1000);
  camera.far = Math.max(100, distance * 20);
  camera.updateProjectionMatrix();
  camera.lookAt(sphere.center);
  controls.update();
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
  const modelRootRef = useRef<THREE.Group | null>(null);
  const layerGroupsRef = useRef(new Map<string, THREE.Object3D>());
  const structuresRef = useRef(new Map<string, THREE.Object3D>());
  const onSelectRef = useRef(onSelect);
  const originalEmissive = useRef(new WeakMap<THREE.Material, { color: THREE.Color; intensity: number }>());
  const originalMaterialState = useRef(
    new WeakMap<THREE.Material, { opacity: number; transparent: boolean; depthWrite: boolean }>()
  );
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [focusedRegion, setFocusedRegion] = useState<ModelRegion>('body');

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    layerGroupsRef.current.clear();
    structuresRef.current.clear();

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 100);
    camera.position.set(0, 0.8, 3.9);
    scene.add(new THREE.HemisphereLight(0xe5efff, 0x18232b, 1.6));

    const keyLight = new THREE.DirectionalLight(0xffefdc, 2);
    keyLight.position.set(3, 4, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xb4d5df, 0.7);
    fillLight.position.set(-4, 1.5, -3);
    scene.add(fillLight);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch (rendererError) {
      // oxlint-disable-next-line react/set-state-in-effect -- Surface WebGL setup failures in the viewer.
      setError(rendererError instanceof Error ? rendererError.message : 'WebGL não está disponível neste navegador.');
      // oxlint-disable-next-line react/set-state-in-effect -- Switch to the fallback after renderer setup fails.
      setStatus('error');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    host.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', 'Modelo anatômico tridimensional. Arraste para girar e use a roda para aproximar.');
    renderer.domElement.setAttribute('role', 'img');

    const labelRenderer = new CSS2DRenderer();
    labelRenderer.domElement.className = 'pointer-events-none absolute inset-0 overflow-hidden';
    labelRenderer.domElement.style.zIndex = '1';
    host.appendChild(labelRenderer.domElement);
    sceneRef.current = scene;
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.8, 0);
    controls.enableDamping = true;
    controls.minDistance = 0.08;
    controls.maxDistance = 10;
    controls.maxPolarAngle = Math.PI;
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
        for (const name of MODEL_LAYER_NAMES) {
          const object = gltf.scene.getObjectByName(name);
          if (object) layers.set(name, object);
        }

        const missingLayers = [...MODEL_LAYER_NAMES].filter((name) => !layers.has(name));
        if (missingLayers.length > 0) {
          disposeModel(gltf.scene);
          renderer.setAnimationLoop(null);
          setError(`O modelo não contém as camadas esperadas: ${missingLayers.join(', ')}.`);
          setStatus('error');
          return;
        }

        const structures = new Map<string, THREE.Object3D>();
        for (const entry of ANATOMY_MODEL_CATALOG) {
          if (!STRUCTURE_LAYER_BY_KEY.has(entry.key)) continue;
          const object = gltf.scene.getObjectByName(entry.key);
          if (object) structures.set(entry.key, object);
        }

        gltf.scene.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          object.castShadow = true;
          object.receiveShadow = true;
          const structureColor = STRUCTURE_COLOR_BY_KEY.get(object.name);
          const cloneMaterial = (material: THREE.Material) => {
            const clone = material.clone();
            if (clone instanceof THREE.MeshStandardMaterial) {
              if (structureColor) clone.color.set(structureColor);
              originalMaterialState.current.set(clone, {
                opacity: clone.opacity,
                transparent: clone.transparent,
                depthWrite: clone.depthWrite,
              });
              originalEmissive.current.set(clone, {
                color: clone.emissive.clone(),
                intensity: clone.emissiveIntensity,
              });
            }
            return clone;
          };
          object.material = Array.isArray(object.material)
            ? object.material.map(cloneMaterial)
            : cloneMaterial(object.material);
        });

        const originalBounds = new THREE.Box3().setFromObject(gltf.scene);
        gltf.scene.position.sub(originalBounds.getCenter(new THREE.Vector3()));
        gltf.scene.updateMatrixWorld(true);
        modelRoot = gltf.scene;
        modelRootRef.current = modelRoot;
        layerGroupsRef.current = layers;
        structuresRef.current = structures;
        scene.add(modelRoot);
        frameObjects([modelRoot], camera, controls);
        controls.saveState();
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
    const onPointerDown = (event: PointerEvent) => {
      pointerStart = null;
      if (event.button !== 0) return;
      pointerStart = { x: event.clientX, y: event.clientY };
    };
    const onPointerUp = (event: PointerEvent) => {
      const start = pointerStart;
      pointerStart = null;
      const root = modelRootRef.current;
      if (!start || !root) return;
      const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (moved > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObject(root, true).find((intersection) => {
        let object: THREE.Object3D | null = intersection.object;
        while (object && object !== root && !STRUCTURE_LAYER_BY_KEY.has(object.name)) {
          object = object.parent;
        }
        return Boolean(object && object !== root && isEffectivelyVisible(object));
      });
      if (!hit) return;

      let object: THREE.Object3D | null = hit.object;
      while (object && object !== root && !STRUCTURE_LAYER_BY_KEY.has(object.name)) {
        object = object.parent;
      }
      if (object && object !== root) onSelectRef.current(object.name);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.setAnimationLoop(() => {
      controls.update();
      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    });

    return () => {
      disposed = true;
      renderer.setAnimationLoop(null);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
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
      modelRootRef.current = null;
      layerGroupsRef.current.clear();
      structuresRef.current.clear();
    };
  }, []);

  useEffect(() => {
    for (const [name, object] of layerGroupsRef.current) {
      // oxlint-disable-next-line react/immutability -- Three.js layer nodes are updated imperatively.
      object.visible = isModelLayerKey(name) && visibleLayers.has(name);
      const translucent = visibleLayers.has('organs') && (name === 'skeleton' || name === 'skin');
      object.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const material of materials) {
          const original = originalMaterialState.current.get(material);
          if (!(material instanceof THREE.MeshStandardMaterial) || !original) continue;
          material.transparent = translucent || original.transparent;
          material.opacity = translucent ? (name === 'skin' ? 0.12 : 0.18) : original.opacity;
          material.depthWrite = translucent ? false : original.depthWrite;
        }
      });
    }
    for (const [key, object] of structuresRef.current) {
      // oxlint-disable-next-line react/immutability -- Three.js structure nodes are updated imperatively.
      object.visible =
        visibleStructures.has(key) &&
        (isolatedStructureId === null || isolatedStructureId === key);
    }
  }, [visibleLayers, visibleStructures, isolatedStructureId, status]);

  useEffect(() => {
    const activeObject = activeId ? structuresRef.current.get(activeId) : null;
    for (const [key, object] of structuresRef.current) {
      object.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const material of materials) {
          if (!(material instanceof THREE.MeshStandardMaterial)) continue;
          const original = originalEmissive.current.get(material);
          if (!original) continue;
          if (key === activeId) {
            material.emissive.set('#5eead4');
            material.emissiveIntensity = 0.35;
          } else {
            material.emissive.copy(original.color);
            material.emissiveIntensity = original.intensity;
          }
        }
      });
    }

    const scene = sceneRef.current;
    const oldLabel = scene?.getObjectByName('active-anatomy-label');
    if (oldLabel instanceof CSS2DObject) oldLabel.element.remove();
    oldLabel?.removeFromParent();
    if (!scene || !activeObject || !activeLabel || !isEffectivelyVisible(activeObject)) return;

    const element = document.createElement('div');
    element.className = 'rounded-md border border-teal-300/40 bg-[#0b1418]/90 px-2.5 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur';
    element.textContent = activeLabel;
    element.setAttribute('role', 'status');
    const label = new CSS2DObject(element);
    label.name = 'active-anatomy-label';
    label.position.copy(new THREE.Box3().setFromObject(activeObject).getCenter(new THREE.Vector3()));
    scene.add(label);
  }, [activeId, activeLabel, visibleLayers, visibleStructures, isolatedStructureId, status]);

  const focusRegion = (region: ModelRegion) => {
    setFocusedRegion(region);
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    if (region === 'body') {
      const root = modelRootRef.current;
      if (root) frameObjects([root], camera, controls);
      return;
    }

    const objects = ANATOMY_MODEL_REGION_STRUCTURE_KEYS[region]
      .map((key) => structuresRef.current.get(key))
      .filter((object): object is THREE.Object3D => Boolean(object));
    frameObjects(objects, camera, controls);
  };

  return (
    <div className="relative h-[480px] w-full sm:h-[560px]">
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
              className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md border border-white/15 bg-[#0b1418]/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur transition-colors hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Corpo inteiro
            </button>
          </div>
          <div className="absolute right-3 bottom-3 left-3 z-10 flex gap-1.5 overflow-x-auto">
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
                className={`inline-flex min-h-8 shrink-0 cursor-pointer items-center rounded-md border px-2.5 py-1.5 text-xs font-medium backdrop-blur transition-colors ${
                  focusedRegion === region
                    ? 'border-teal-300/50 bg-teal-700/80 text-white'
                    : 'border-white/15 bg-[#0b1418]/80 text-slate-200 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
