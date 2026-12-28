import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Eye, EyeOff, Info, LoaderCircle, RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ANATOMY_MODEL_GROUP_BY_KEY } from '../data/anatomyModelGroups';

const MODEL_GROUPS = new Set(Object.values(ANATOMY_MODEL_GROUP_BY_KEY));
const MODEL_LAYER_NAMES = new Set([...MODEL_GROUPS, 'skin']);

interface AnatomyGLBViewerProps {
  activeId: string | null;
  visibleParts: Set<string>;
  onSelect: (id: string) => void;
  fallback: ReactNode;
}

type ViewerStatus = 'loading' | 'ready' | 'error';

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

function structureForModelGroup(groupName: string, point: THREE.Vector3) {
  if (groupName === 'lungs') return point.x < 0 ? 'lung_r' : 'lung_l';
  if (groupName === 'kidneys') return point.x < 0 ? 'kidney_r' : 'kidney_l';
  return Object.entries(ANATOMY_MODEL_GROUP_BY_KEY).find(([, name]) => name === groupName)?.[0] ?? null;
}

function syncVisibleGroups(groups: Map<string, THREE.Object3D>, visibleParts: Set<string>, showSkin: boolean) {
  const visibleGroups = new Set(
    [...visibleParts].map((key) => ANATOMY_MODEL_GROUP_BY_KEY[key]).filter((name): name is string => Boolean(name))
  );
  for (const [name, object] of groups) {
    object.visible = name === 'skin' ? showSkin : visibleGroups.has(name);
  }
}

export function AnatomyGLBViewer({ activeId, visibleParts, onSelect, fallback }: AnatomyGLBViewerProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const groupsRef = useRef(new Map<string, THREE.Object3D>());
  const onSelectRef = useRef(onSelect);
  const originalEmissive = useRef(new WeakMap<THREE.Material, { color: THREE.Color; intensity: number }>());
  const [showSkin, setShowSkin] = useState(false);
  const [status, setStatus] = useState<ViewerStatus>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    groupsRef.current.clear();

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.08, 3.9);
    scene.add(new THREE.HemisphereLight(0xd8eaff, 0x14202c, 2.2));

    const keyLight = new THREE.DirectionalLight(0xfff1df, 3.1);
    keyLight.position.set(3, 4, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x5eead4, 1.5);
    rimLight.position.set(-4, 1.5, -3);
    scene.add(rimLight);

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
    renderer.toneMappingExposure = 1.1;
    host.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', 'Modelo anatômico tridimensional. Arraste para girar e use a roda para aproximar.');
    renderer.domElement.setAttribute('role', 'img');

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = true;
    controls.minDistance = 2.25;
    controls.maxDistance = 8;
    controls.maxPolarAngle = Math.PI;
    controls.saveState();
    controlsRef.current = controls;

    const resize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    let disposed = false;
    let modelRoot: THREE.Group | null = null;
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(`${import.meta.env.BASE_URL}draco/`);
    const loader = new GLTFLoader().setDRACOLoader(dracoLoader);

    loader.load(
      `${import.meta.env.BASE_URL}models/human-body.glb`,
      (gltf) => {
        if (disposed) {
          disposeModel(gltf.scene);
          return;
        }

        const groups = new Map<string, THREE.Object3D>();
        for (const name of MODEL_LAYER_NAMES) {
          const object = gltf.scene.getObjectByName(name);
          if (object) groups.set(name, object);
        }

        const missingGroups = [...MODEL_GROUPS].filter((name) => !groups.has(name));
        if (missingGroups.length > 0) {
          disposeModel(gltf.scene);
          renderer.setAnimationLoop(null);
          setError(`O modelo não contém as camadas esperadas: ${missingGroups.join(', ')}.`);
          setStatus('error');
          return;
        }

        gltf.scene.scale.setScalar(1.22);
        const bounds = new THREE.Box3().setFromObject(gltf.scene);
        gltf.scene.position.sub(bounds.getCenter(new THREE.Vector3()));

        gltf.scene.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          object.castShadow = true;
          object.receiveShadow = true;
          const cloneMaterial = (material: THREE.Material) => {
            const clone = material.clone();
            if (clone instanceof THREE.MeshStandardMaterial) {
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

        for (const object of groups.values()) object.visible = false;
        groupsRef.current = groups;
        modelRoot = gltf.scene;
        scene.add(modelRoot);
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
      if (!start || !modelRoot) return;
      const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (moved > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObject(modelRoot, true).find((intersection) => {
        let object: THREE.Object3D | null = intersection.object;
        while (object && object !== modelRoot) {
          if (MODEL_GROUPS.has(object.name)) return object.visible;
          object = object.parent;
        }
        return false;
      });
      if (!hit) return;

      let object: THREE.Object3D | null = hit.object;
      while (object && object !== modelRoot && !MODEL_GROUPS.has(object.name)) object = object.parent;
      if (object && object !== modelRoot) {
        const structureKey = structureForModelGroup(object.name, hit.point);
        if (structureKey) onSelectRef.current(structureKey);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.setAnimationLoop(() => {
      controls.update();
      renderer.render(scene, camera);
    });

    return () => {
      disposed = true;
      renderer.setAnimationLoop(null);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      resizeObserver.disconnect();
      controls.dispose();
      dracoLoader.dispose();
      if (modelRoot) disposeModel(modelRoot);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    syncVisibleGroups(groupsRef.current, visibleParts, showSkin);
  }, [visibleParts, showSkin, status]);

  useEffect(() => {
    const activeGroup = activeId ? ANATOMY_MODEL_GROUP_BY_KEY[activeId] : null;
    for (const [name, group] of groupsRef.current) {
      group.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (!(material instanceof THREE.MeshStandardMaterial)) continue;
          const original = originalEmissive.current.get(material);
          if (!original) continue;
          if (name === activeGroup) {
            material.emissive.set('#5eead4');
            material.emissiveIntensity = 0.5;
          } else {
            material.emissive.copy(original.color);
            material.emissiveIntensity = original.intensity;
          }
        }
      });
    }
  }, [activeId, status]);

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
        <div className="absolute top-3 right-3 flex gap-1.5">
          <button
            type="button"
            aria-pressed={showSkin}
            onClick={() => setShowSkin((visible) => !visible)}
            className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md border border-white/15 bg-[#0b1418]/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur transition-colors hover:bg-white/10"
          >
            {showSkin ? (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {showSkin ? 'Ocultar pele' : 'Mostrar pele'}
          </button>
          <button
            type="button"
            onClick={() => controlsRef.current?.reset()}
            className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md border border-white/15 bg-[#0b1418]/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur transition-colors hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Restaurar vista
          </button>
        </div>
      )}
    </div>
  );
}
