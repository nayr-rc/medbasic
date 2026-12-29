import anatomyModelCatalog from './anatomyModelCatalog.json';

export interface AnatomyModelCatalogEntry {
  key: string;
  label: string;
  system: AnatomyModelLayerKey | 'joints';
  category: string;
  color: string;
  sex?: 'male' | 'female';
  anchor?: number[];
  anchorFemale?: number[];
}

export const ANATOMY_MODEL_CATALOG = anatomyModelCatalog as AnatomyModelCatalogEntry[];

export const ANATOMY_MODEL_LAYERS = [
  { key: 'skin', label: 'Pele' },
  { key: 'muscles', label: 'Músculos' },
  { key: 'skeleton', label: 'Esqueleto' },
  { key: 'joints', label: 'Articulações' },
  { key: 'organs', label: 'Órgãos' },
  { key: 'vessels', label: 'Vasos' },
  { key: 'nerves', label: 'Nervos' },
] as const;

export type AnatomyModelLayerKey = (typeof ANATOMY_MODEL_LAYERS)[number]['key'];

export const ANATOMY_MODEL_STRUCTURES = ANATOMY_MODEL_CATALOG.filter(
  (entry): entry is AnatomyModelCatalogEntry & { system: Exclude<AnatomyModelLayerKey, 'skin'> } =>
    entry.system !== 'skin' && entry.sex !== 'female'
);

export const ANATOMY_MODEL_REGION_STRUCTURE_KEYS = {
  head: [
    'brain', 'brainstem', 'cerebellum', 'eye_l', 'eye_r', 'cranial_nerves',
    'pituitary', 'tongue', 'pharynx', 'larynx', 'salivary_glands', 'skull',
    'teeth', 'mandible', 'spine_cervical',
  ],
  thorax: [
    'heart', 'lung_l', 'lung_r', 'trachea', 'bronchi', 'aorta', 'esophagus',
    'thymus', 'diaphragm', 'intercostals_l', 'intercostals_r', 'ribs_l',
    'ribs_r', 'sternum', 'spine_thoracic', 'coronary_arteries',
    'pulmonary_vessels', 'vena_cava_superior', 'arteries_thorax', 'veins_thorax',
  ],
  abdomen: [
    'liver', 'stomach', 'gallbladder', 'pancreas', 'spleen', 'kidney_l',
    'kidney_r', 'adrenal_l', 'adrenal_r', 'appendix', 'colon', 'small_intestine',
    'ureter_l', 'ureter_r', 'arteries_abdomen', 'veins_abdomen', 'spine_lumbar',
    'abdominal_muscles',
  ],
  pelvis: [
    'bladder', 'prostate', 'reproductive', 'pelvic_floor', 'pelvis',
    'arteries_pelvis', 'veins_pelvis',
  ],
} as const;
