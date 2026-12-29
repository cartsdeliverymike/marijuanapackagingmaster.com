export interface PrintFinishSpec {
  id: string;
  code: string;
  name: string;
  tagline: string;
  description: string;
  imageUrl: string;
  toleranceOrSpec: string;
  compatibleBoards: string;
  bestFor: string;
}

export const PRINT_FINISHES: PrintFinishSpec[] = [
  {
    id: 'hot-foil',
    code: 'FIN-01 // METALLIC',
    name: 'Champagne & Gold Hot Foil Stamping',
    tagline: 'Precision Micro-Foil Registration',
    description:
      'High-definition brass die hot-foil stamping and inline cold-foil transfers in champagne gold, matte obsidian, copper, and holographic security finishes.',
    imageUrl: '/media/finish-foil.jpg',
    toleranceOrSpec: '±0.10 mm die registration',
    compatibleBoards: '350-400 GSM SBS, Hemp Kraft, 1200+ GSM Rigid',
    bestFor: 'Folding Cartons, Two-Piece Rigid Gift Boxes, Tubes',
  },
  {
    id: 'spot-uv',
    code: 'FIN-02 // TACTILE GLOSS',
    name: 'Raised 3D Spot UV & Soft-Touch Velvet',
    tagline: 'High-Contrast Specular Relief',
    description:
      'Ultra-matte soft-touch aqueous lamination paired with multi-pass raised polymer Spot UV patterns that catch dispensary shelf lighting.',
    imageUrl: '/media/finish-spot-uv.jpg',
    toleranceOrSpec: '45-80 micron raised UV build',
    compatibleBoards: '350 GSM Art Board, 400 GSM SBS, Rigid Wraps',
    bestFor: 'Tuck-End Cartons, Countertop PDQ Displays, Slide Sleeves',
  },
  {
    id: 'emboss-deboss',
    code: 'FIN-03 // SCULPTED',
    name: 'Multi-Level Blind Embossing & Debossing',
    tagline: 'Tactile Botanical Relief',
    description:
      'CNC-engraved brass tooling delivers crisp multi-depth blind debossing and raised crests without metallic ink—ideal for understated luxury hemp packaging.',
    imageUrl: '/media/finish-emboss.jpg',
    toleranceOrSpec: '0.4-0.9 mm sculpted depth',
    compatibleBoards: '350+ GSM Unbleached Hemp, Cotton, Rigid Lid Wraps',
    bestFor: 'Reserve Flower Boxes, Rigid Gift Lids, Pre-Roll Tubes',
  },
  {
    id: 'hemp-pulp',
    code: 'FIN-04 // ECO SUBSTRATE',
    name: 'FSC Hemp-Fiber Board & Molded Pulp',
    tagline: 'PFAS-Free Sustainable Architecture',
    description:
      'Uncoated agricultural hemp-bast paperboards paired with custom thermoformed bagasse and bamboo pulp cradles that completely replace EVA foam.',
    imageUrl: '/media/finish-hemp-fiber.jpg',
    toleranceOrSpec: 'PFAS-Free / FDA 21 CFR 176.170',
    compatibleBoards: '350-950 GSM Hemp Kraft + Molded Bagasse Pulp',
    bestFor: 'All Retail Cartons, Rigid Inserts & Optional CR Lines',
  },
];

export interface StructuralOptionGroup {
  step: string;
  key: 'baseFormat' | 'insertType' | 'closureFinish';
  title: string;
  options: {
    id: string;
    label: string;
    detail: string;
    recommendedStructureId?: 'folding-carton' | 'rigid-gift-box' | 'display-box' | 'tube' | 'slide-box' | 'pinch-carton';
  }[];
}

export const STRUCTURAL_OPTION_GROUPS: StructuralOptionGroup[] = [
  {
    step: '01',
    key: 'baseFormat',
    title: 'Base Packaging Architecture',
    options: [
      {
        id: 'tuck-carton',
        label: 'Reverse / Straight Tuck Folding Carton',
        detail: 'Ships flat (64k/pallet), rapid automated cartoner erection.',
        recommendedStructureId: 'folding-carton',
      },
      {
        id: 'rigid-setup',
        label: 'Two-Piece Rigid Lid & Base / Magnetic Box',
        detail: '1200-1500 GSM luxury gift presentation with crisp 90° edges.',
        recommendedStructureId: 'rigid-gift-box',
      },
      {
        id: 'pdq-display',
        label: 'Perforated Countertop PDQ Display Tray',
        detail: 'Ships flat to distributor; tears open cleanly on retail counters.',
        recommendedStructureId: 'display-box',
      },
      {
        id: 'cr-lock-series',
        label: 'Optional CPSC 16 CFR 1700.20 CR Lock',
        detail: 'Push-and-turn tube, dual-button drawer, or pinch-lock carton.',
        recommendedStructureId: 'tube',
      },
    ],
  },
  {
    step: '02',
    key: 'insertType',
    title: 'Internal Cradle & Fitment',
    options: [
      {
        id: 'molded-pulp',
        label: 'Thermoformed Bagasse / Hemp Molded Pulp',
        detail: 'Zero-EVA compostable cradle custom-contoured to 510 carts or jars.',
      },
      {
        id: 'folded-corrugate',
        label: 'Die-Cut E-Flute / Paperboard Partition',
        detail: 'Flat-packed internal locking divider protecting glass droppers & tins.',
      },
      {
        id: 'evoh-liner',
        label: 'Hermetic EVOH/PLA Barrier Liner',
        detail: 'High-barrier inner sleeve (OTR < 0.65) for fresh flower & pre-rolls.',
      },
    ],
  },
  {
    step: '03',
    key: 'closureFinish',
    title: 'Closure, Window & Surface Spec',
    options: [
      {
        id: 'foil-uv',
        label: 'Champagne Hot Foil + Raised Spot UV',
        detail: 'Soft-touch velvet matte laminate with high-gloss selective highlights.',
      },
      {
        id: 'blind-emboss',
        label: 'Multi-Level Emboss on Unbleached Hemp',
        detail: 'Tactile blind deboss with soy/water-based PFAS-free inks.',
      },
      {
        id: 'die-cut-window',
        label: 'Die-Cut Viewing Window + Tamper Seal',
        detail: 'Cellulose-film or open die-cut window with recessed security seal track.',
      },
    ],
  },
];
