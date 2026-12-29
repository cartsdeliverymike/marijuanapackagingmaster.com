import { VideoOptimizedVariants } from '../types/cms';

export type CadTemplateId =
  | 'folding-carton'
  | 'rigid-gift-box'
  | 'display-box'
  | 'tube'
  | 'slide-box'
  | 'pinch-carton';

export type StructureId = string;

export type ProductCategory = 'retail-rigid' | 'cr';

export interface MechanicalHotspot {
  id: string;
  label: string;
  code: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  summary: string;
  specValue: string;
}

export interface StructureSpec {
  id: StructureId;
  category: ProductCategory;
  categoryLabel: string;
  cadTemplate?: string;
  sku: string;
  name: string;
  shortName: string;
  mechanismTag: string;
  astmClass: string;
  cfrStandard: string;
  isoStandard: string;
  idealFor: string;
  summary: string;
  boardSpec: string;
  barrierSpec: string;
  otrValue: string;
  wvtrValue: string;
  tolerance: string;
  unitWeightGrams: number;
  unitsPerPallet: number;
  flatShipped: boolean;
  moq: number;
  leadTimeDays: string;
  priceRangeUsd: [number, number];
  imageUrl: string;
  demoVideoUrl: string;
  videoOptimized?: VideoOptimizedVariants;
  demoDurationLabel: string;
  cardHighlights: string[];
  defaultDims: {
    widthOrDia: number;
    depth: number;
    height: number;
  };
  dimConstraints: {
    widthOrDiaLabel: string;
    widthOrDiaMin: number;
    widthOrDiaMax: number;
    depthLabel: string;
    depthMin: number;
    depthMax: number;
    heightLabel: string;
    heightMin: number;
    heightMax: number;
  };
  hotspots: MechanicalHotspot[];
  sortOrder?: number;
  isActive?: boolean;
  status?: 'published' | 'draft';
  internalNameZh?: string;
  internalNotesZh?: string;
}

export const STRUCTURES: StructureSpec[] = [
  {
    id: 'folding-carton',
    category: 'retail-rigid',
    categoryLabel: 'Retail & Rigid Boxes',
    sku: 'MPM-RT-F01',
    internalNameZh: '高端插口折叠彩盒（510电子烟/滴管通用）',
    internalNotesZh: '海德堡8色UV印刷 · 350-400g白卡/大麻纸板 · 支持3D局部UV与烫金，常备1000起订',
    name: 'Luxury Tuck-End Folding Carton',
    shortName: 'Tuck-End Carton',
    mechanismTag: 'Spot UV · Hot Foil · Reverse/Straight Tuck',
    astmClass: 'ECMA A2020 Standard',
    cfrStandard: 'FDA 21 CFR 176.170',
    isoStandard: 'FSC Mix / EU PPWR A+',
    idealFor: 'Vape 510 boxes, tincture droppers, pre-roll packs, retail sleeves',
    summary:
      'High-speed flat-shipped folding carton printed on 350-400 GSM FSC hemp-kraft or SBS board with raised 3D Spot UV, hot foil stamping, and blind embossing.',
    boardSpec: '350-400 GSM FSC Unbleached Hemp-Kraft or Virgin SBS Board',
    barrierSpec: 'Soft-Touch Velvet Matte + Raised Spot UV & PFAS-Free Soy Inks',
    otrValue: 'Secondary Outer Shell',
    wvtrValue: 'Aqueous Varnish Option',
    tolerance: '±0.10 mm',
    unitWeightGrams: 13,
    unitsPerPallet: 64000,
    flatShipped: true,
    moq: 1000,
    leadTimeDays: '10–14 business days',
    priceRangeUsd: [0.11, 0.32],
    imageUrl: '/media/product-folding-carton.jpg',
    demoVideoUrl: '/media/demo-folding-carton.mp4',
    demoDurationLabel: '10s Print & Craft Demo',
    cardHighlights: ['Spot UV & Foil', '64,000 / Pallet', '1,000 MOQ'],
    defaultDims: {
      widthOrDia: 42,
      depth: 22,
      height: 112,
    },
    dimConstraints: {
      widthOrDiaLabel: 'Carton Width (mm)',
      widthOrDiaMin: 24,
      widthOrDiaMax: 150,
      depthLabel: 'Carton Depth (mm)',
      depthMin: 16,
      depthMax: 90,
      heightLabel: 'Carton Height (mm)',
      heightMin: 60,
      heightMax: 200,
    },
    hotspots: [
      {
        id: 'tuck-tab',
        label: 'Friction-Lock Reverse Tuck Flap',
        code: 'FOLD-01',
        x: 50,
        y: 20,
        summary:
          'Die-cut slit-lock tuck flap clicks securely on automated cartoners up to 110 units/min without tape or hot-melt glue.',
        specValue: 'Up to 110 units/min',
      },
      {
        id: 'spot-uv-panel',
        label: '45–80µm Raised Spot UV & Hot Foil',
        code: 'FIN-02',
        x: 42,
        y: 48,
        summary:
          'Inline multi-pass Spot UV relief paired with ±0.10 mm brass-die champagne gold foil stamping over velvet matte laminate.',
        specValue: '±0.10 mm foil alignment',
      },
      {
        id: 'internal-cradle',
        label: 'Optional Die-Cut Cartridge Partition',
        code: 'INSR-03',
        x: 68,
        y: 64,
        summary:
          'Integrated single-piece folding divider or separate corrugated sleeve centers glass droppers and 510 carts cleanly.',
        specValue: 'Zero plastic foam',
      },
      {
        id: 'flat-blank',
        label: '100% Flat-Shipped Pre-Glued Seam',
        code: 'LOGI-04',
        x: 32,
        y: 80,
        summary:
          'Packs 64,000 units per standard 48×40 GMA pallet—reducing inbound freight cost by up to 82% versus rigid jars.',
        specValue: '10.1× pallet density vs. glass',
      },
    ],
  },
  {
    id: 'rigid-gift-box',
    category: 'retail-rigid',
    categoryLabel: 'Retail & Rigid Boxes',
    sku: 'MPM-RT-R02',
    internalNameZh: '天地盖/磁吸精品硬盒（配甘蔗浆内托）',
    internalNotesZh: '1200-1500g高密度灰板90度V槽 · 环保植物浆内托替代EVA泡棉 · 500套低起订',
    name: 'Two-Piece Rigid & Magnetic Gift Box',
    shortName: 'Rigid Gift Box',
    mechanismTag: '1200 GSM Setup Box · Molded Pulp Cradle',
    astmClass: 'V-Grooved 90° Rigid Setup',
    cfrStandard: 'FDA 21 CFR 176.170',
    isoStandard: 'FSC / Compostable Insert',
    idealFor: 'Reserve flower kits, vape gift sets, collector editions, PR kits',
    summary:
      'Architectural two-piece lid-and-base or magnetic book-style rigid box crafted from 1200–1500 GSM board, hemp linen wrap, and custom molded bagasse pulp trays.',
    boardSpec: '1200–1500 GSM High-Density Greyboard + 157 GSM Hemp/Linen Wrap',
    barrierSpec: 'Blind Deboss / Hot Foil Lid + Thermoformed Bagasse Pulp Cradle',
    otrValue: 'Display & Kit Outer',
    wvtrValue: 'PFAS-Free Velvet Laminate',
    tolerance: '±0.15 mm',
    unitWeightGrams: 112,
    unitsPerPallet: 9600,
    flatShipped: false,
    moq: 500,
    leadTimeDays: '14–18 business days',
    priceRangeUsd: [0.85, 2.1],
    imageUrl: '/media/product-rigid-box.jpg',
    demoVideoUrl: '/media/demo-rigid-box.mp4',
    demoDurationLabel: '10s Luxury Set Demo',
    cardHighlights: ['Molded Pulp Tray', '500 Low MOQ', '90° V-Groove'],
    defaultDims: {
      widthOrDia: 160,
      depth: 110,
      height: 45,
    },
    dimConstraints: {
      widthOrDiaLabel: 'Box Width (mm)',
      widthOrDiaMin: 80,
      widthOrDiaMax: 280,
      depthLabel: 'Box Depth (mm)',
      depthMin: 60,
      depthMax: 220,
      heightLabel: 'Box Height (mm)',
      heightMin: 28,
      heightMax: 110,
    },
    hotspots: [
      {
        id: 'v-groove-lid',
        label: 'CNC 90° V-Grooved Sharp Corners',
        code: 'RIGD-01',
        x: 34,
        y: 26,
        summary:
          'Precision V-grooved 1200–1500 GSM greyboard eliminates rounded bends for razor-sharp luxury retail edges.',
        specValue: '0.4 mm corner radius',
      },
      {
        id: 'pulp-cradle',
        label: 'Custom Molded Bagasse Pulp Tray',
        code: 'INSR-02',
        x: 56,
        y: 55,
        summary:
          'Home-compostable molded plant-fiber insert cradles jars, pre-roll tubes, and batteries securely without EVA foam.',
        specValue: '100% EVA-free fiber',
      },
      {
        id: 'foil-emboss-lid',
        label: 'Sculpted Lid Emboss & Foil Zone',
        code: 'FIN-03',
        x: 28,
        y: 66,
        summary:
          'Deep multi-level blind debossing and metallic hot foil stamping calibrated on textured hemp or soft-touch wrap.',
        specValue: '0.8 mm deboss depth',
      },
      {
        id: 'telescoping-fit',
        label: 'Calibrated Air-Cushion Lid Fit',
        code: 'TOL-04',
        x: 72,
        y: 38,
        summary:
          'Engineered 0.35 mm side-wall clearance creates a controlled luxury slow-drop unboxing reveal.',
        specValue: '2.5s slow-release fit',
      },
    ],
  },
  {
    id: 'display-box',
    category: 'retail-rigid',
    categoryLabel: 'Retail & Rigid Boxes',
    sku: 'MPM-RT-D03',
    internalNameZh: '台面 POP 撕拉陈列展示盒 (PDQ)',
    internalNotesZh: '450g卡纸或E瓦楞微瓦楞 · 易撕拉虚线刀模 · 扁平出货适应药房柜台陈列',
    name: 'Countertop POP Display Box (PDQ)',
    shortName: 'POP Display Box',
    mechanismTag: 'Perforated Tear-Away Counter Tray',
    astmClass: 'FEFCO 0427 / PDQ Tray',
    cfrStandard: 'FDA 21 CFR 176.170',
    isoStandard: 'FSC / 100% Recyclable',
    idealFor: 'Dispensary counter pre-roll tubes, 510 carts, gummy multipacks',
    summary:
      'High-impact retail countertop PDQ tray engineered from 450 GSM SBS or E-Flute kraft—shipping flat to co-packers and tearing cleanly open at dispensary POS.',
    boardSpec: '450 GSM Heavy Kraft / E-Flute Corrugated Micro-Flute',
    barrierSpec: 'Soy-Ink Full-Bleed Litho + Gloss or Matte Aqueous Overprint',
    otrValue: 'Retail Merchandiser',
    wvtrValue: 'Scuff-Resistant AQ Coat',
    tolerance: '±0.20 mm',
    unitWeightGrams: 84,
    unitsPerPallet: 28000,
    flatShipped: true,
    moq: 500,
    leadTimeDays: '10–14 business days',
    priceRangeUsd: [0.48, 1.25],
    imageUrl: '/media/product-display-box.jpg',
    demoVideoUrl: '/media/demo-display-box.mp4',
    demoDurationLabel: '10s Retail PDQ Demo',
    cardHighlights: ['Tear-Away Header', '500 Low MOQ', 'Flat-Shipped'],
    defaultDims: {
      widthOrDia: 190,
      depth: 135,
      height: 115,
    },
    dimConstraints: {
      widthOrDiaLabel: 'Tray Width (mm)',
      widthOrDiaMin: 110,
      widthOrDiaMax: 340,
      depthLabel: 'Tray Depth (mm)',
      depthMin: 80,
      depthMax: 240,
      heightLabel: 'Tray Height (mm)',
      heightMin: 60,
      heightMax: 210,
    },
    hotspots: [
      {
        id: 'tear-perf',
        label: 'Zipper-Rule Tear-Away Hood',
        code: 'PDQ-01',
        x: 50,
        y: 26,
        summary:
          'Precision nicked perforation tears cleanly in one pull to convert shipping shipper into an angled dispensary display.',
        specValue: '2mm / 4mm zipper rule',
      },
      {
        id: 'pop-header',
        label: 'Pop-Up Die-Cut Brand Header',
        code: 'DISP-02',
        x: 38,
        y: 16,
        summary:
          'Fold-back riser card locks upright at 90° with double-sided Spot UV or foil branding above counter eye-line.',
        specValue: 'Double-sided litho mount',
      },
      {
        id: 'slot-dividers',
        label: 'Custom Tube / Carton Slot Dividers',
        code: 'DIV-03',
        x: 56,
        y: 58,
        summary:
          'Modular 5-pack to 24-pack tiered grid dividers keep pre-roll tubes and folding cartons upright at retail.',
        specValue: 'Custom 5–24 cavity grid',
      },
      {
        id: 'double-wall',
        label: 'Double-Laminated Side Walls',
        code: 'STR-04',
        x: 24,
        y: 74,
        summary:
          'Fold-over reinforced front lip and side walls support up to 8 kg stacked transit load without bulging.',
        specValue: '8 kg vertical stack load',
      },
    ],
  },
  {
    id: 'tube',
    category: 'cr',
    categoryLabel: 'Certified CR Packaging',
    sku: 'MPM-CR-T01',
    internalNameZh: '按压旋转 CR 防儿童开启纸管（预卷/花朵）',
    internalNotesZh: '螺旋卷纸+16 CFR 1700.20 60度卡口盖+EVOH/PLA锁香内衬，可附带CPSC CoC证书',
    name: 'Push-and-Turn Paper Tube',
    shortName: 'Push-and-Turn Tube',
    mechanismTag: 'Axial Spring + 60° Bayonet Lock',
    astmClass: 'ASTM D3475 Type IA / IB',
    cfrStandard: '16 CFR § 1700.20',
    isoStandard: 'ISO 8317',
    idealFor: 'Pre-rolls, 1g–3.5g flower, vape cartridges',
    summary:
      'Cylindrical hemp-kraft and obsidian spiral-wound paperboard tube featuring an internal CPSC push-down bayonet collar and zero-permeation EVOH/PLA terpene liner.',
    boardSpec: '950 GSM Multi-Ply Hemp-Kraft Core + 120 GSM Uncoated Wrap',
    barrierSpec: 'Co-extruded EVOH/PLA Terpene-Lock Liner (100% Aluminum-Free)',
    otrValue: '< 0.65 cc/m²/24h',
    wvtrValue: '< 1.10 g/m²/24h',
    tolerance: '±0.15 mm',
    unitWeightGrams: 24,
    unitsPerPallet: 22400,
    flatShipped: false,
    moq: 1000,
    leadTimeDays: '12–16 business days',
    priceRangeUsd: [0.34, 0.88],
    imageUrl: '/media/product-tube.jpg',
    demoVideoUrl: '/media/demo-tube.mp4',
    demoDurationLabel: '10s CR Lock Demo',
    cardHighlights: ['16 CFR 1700.20', 'EVOH/PLA Barrier', '1,000 MOQ'],
    defaultDims: {
      widthOrDia: 32,
      depth: 32,
      height: 112,
    },
    dimConstraints: {
      widthOrDiaLabel: 'Outer Diameter (mm)',
      widthOrDiaMin: 22,
      widthOrDiaMax: 65,
      depthLabel: 'Inner Collar Bore (mm)',
      depthMin: 18,
      depthMax: 60,
      heightLabel: 'Tube Height (mm)',
      heightMin: 75,
      heightMax: 145,
    },
    hotspots: [
      {
        id: 'bayonet-collar',
        label: '60° Bayonet Engagement Ring',
        code: 'LOCK-01',
        x: 50,
        y: 23,
        summary:
          'Requires simultaneous 18 N axial compression and 60° counter-clockwise torque to disengage dual molded cellulose/bio-PP lugs.',
        specValue: '18.0 N ± 2.5 N axial release',
      },
      {
        id: 'terpene-sleeve',
        label: 'EVOH/PLA Terpene-Lock Core',
        code: 'BARR-02',
        x: 34,
        y: 52,
        summary:
          'Continuous hermetically seamed inner sleeve prevents monoterpene scalping and blocks UV photodegradation.',
        specValue: 'OTR < 0.65 cc/m²/24h',
      },
      {
        id: 'rolled-bezel',
        label: 'Flush Rolled Moisture Bead',
        code: 'SEAL-03',
        x: 68,
        y: 35,
        summary:
          'Micro-crimped upper compression lip creates a 360° silicone-free gasket interface when the cap locks home.',
        specValue: 'RH drift < 1.8% over 90d',
      },
      {
        id: 'base-disc',
        label: 'Tamper-Proof Recess Base',
        code: 'BASE-04',
        x: 50,
        y: 82,
        summary:
          'Double-seamed 1.6 mm compressed fiber base disk resists prying while reserving a flat QR/Metrc batch zone.',
        specValue: '420 N crush resistance',
      },
    ],
  },
  {
    id: 'slide-box',
    category: 'cr',
    categoryLabel: 'Certified CR Packaging',
    sku: 'MPM-CR-B02',
    internalNameZh: '双按键防儿童开启抽屉硬盒（510雾化器/糖果）',
    internalNotesZh: '1200g灰板外套+双侧捏合锁扣+甘蔗浆内托+防篡改封口贴区，通过ISO 8317',
    name: 'Dual-Button Slide Box',
    shortName: 'Dual-Button Slide Box',
    mechanismTag: 'Opposing Bio-Latch Squeeze Release',
    astmClass: 'ASTM D3475 Type VIIIA',
    cfrStandard: '16 CFR § 1700.20',
    isoStandard: 'ISO 8317',
    idealFor: '510 cartridges, disposables, multi-pack pre-rolls, edibles',
    summary:
      'Rigid architectural drawer box integrating dual opposing pinch-buttons that lock the inner sliding tray inside a reinforced paperboard outer sleeve.',
    boardSpec: '1200 GSM Greyboard Core + 157 GSM FSC Hemp-Textured Art Wrap',
    barrierSpec: 'PFAS-Free Matte Cellulose Varnish + Optional Foil-Free Barrier Pouch Insert',
    otrValue: '< 0.80 cc/m²/24h',
    wvtrValue: '< 1.25 g/m²/24h',
    tolerance: '±0.15 mm',
    unitWeightGrams: 38,
    unitsPerPallet: 18600,
    flatShipped: false,
    moq: 1000,
    leadTimeDays: '14–18 business days',
    priceRangeUsd: [0.42, 1.15],
    imageUrl: '/media/product-slide-box.jpg',
    demoVideoUrl: '/media/demo-slide-box.mp4',
    demoDurationLabel: '10s Dual-Latch Demo',
    cardHighlights: ['1200 GSM Rigid', 'Bagasse Pulp Cradle', '1,000 MOQ'],
    defaultDims: {
      widthOrDia: 68,
      depth: 22,
      height: 115,
    },
    dimConstraints: {
      widthOrDiaLabel: 'Box Width (mm)',
      widthOrDiaMin: 45,
      widthOrDiaMax: 120,
      depthLabel: 'Box Depth (mm)',
      depthMin: 16,
      depthMax: 48,
      heightLabel: 'Box Height (mm)',
      heightMin: 75,
      heightMax: 150,
    },
    hotspots: [
      {
        id: 'dual-buttons',
        label: 'Opposing Dual-Squeeze Latches',
        code: 'LOCK-01',
        x: 24,
        y: 44,
        summary:
          'Requires bilateral thumb-and-index compression across 68 mm span—exceeding child hand span while remaining effortless for seniors.',
        specValue: '24 N bilateral pinch force',
      },
      {
        id: 'molded-cradle',
        label: 'Zero-EVA Molded Pulp Cradle',
        code: 'INSR-02',
        x: 64,
        y: 54,
        summary:
          'Custom thermoformed bagasse/hemp pulp insert replaces EVA foam, holding 510 carts or glass droppers under 2.5G drop shock.',
        specValue: '100% home-compostable insert',
      },
      {
        id: 'tamper-zone',
        label: 'Perforated Tamper-Evident Bridge',
        code: 'TAMP-03',
        x: 50,
        y: 19,
        summary:
          'Recessed label track aligns flush with the drawer lip so state-mandated tamper seals cannot be bypassed without visible tear.',
        specValue: '12 mm recessed band channel',
      },
      {
        id: 'stop-flange',
        label: 'Anti-Overtravel Drawer Stop',
        code: 'MECH-04',
        x: 72,
        y: 78,
        summary:
          'Die-cut internal paperboard catch prevents the inner tray from pulling completely out and spilling contents.',
        specValue: '500+ open/close cycle rating',
      },
    ],
  },
  {
    id: 'pinch-carton',
    category: 'cr',
    categoryLabel: 'Certified CR Packaging',
    sku: 'MPM-CR-C03',
    internalNameZh: '全纸质捏拉式扁平 CR 折叠彩盒（纯纸无塑）',
    internalNotesZh: '400g撕不烂白卡三层锁舌 · 无塑全纸可回收 · 1.8mm扁平装运，58000个/托盘',
    name: 'Pinch-and-Pull Flat-Ship Carton',
    shortName: 'Pinch-and-Pull Carton',
    mechanismTag: 'Mono-Material Internal Hook + Pinch Aperture',
    astmClass: 'ASTM D3475 Type VII',
    cfrStandard: '16 CFR § 1700.20',
    isoStandard: 'ISO 8317 / EU PPWR A+',
    idealFor: 'Gummy pouches, flower tins, concentrates, retail multipacks',
    summary:
      '100% plastic-free, flat-shipped folding carton engineered with a single-piece die-cut internal locking tongue and thumb-release window for maximum freight density.',
    boardSpec: '400 GSM Tear-Resistant Virgin/Hemp SBS Paperboard (Mono-Material)',
    barrierSpec: 'Aqueous Bio-Dispersion Moisture Barrier (PFAS-Free, Curbside Recyclable)',
    otrValue: '< 1.20 cc/m²/24h (with inner pouch)',
    wvtrValue: '< 2.40 g/m²/24h',
    tolerance: '±0.12 mm',
    unitWeightGrams: 16,
    unitsPerPallet: 58000,
    flatShipped: true,
    moq: 2500,
    leadTimeDays: '10–14 business days',
    priceRangeUsd: [0.18, 0.49],
    imageUrl: '/media/product-pinch-carton.jpg',
    demoVideoUrl: '/media/demo-pinch-carton.mp4',
    demoDurationLabel: '10s Flat-Pack Demo',
    cardHighlights: ['9.2× Pallet Density', '100% Plastic-Free', '2,500 MOQ'],
    defaultDims: {
      widthOrDia: 85,
      depth: 32,
      height: 110,
    },
    dimConstraints: {
      widthOrDiaLabel: 'Carton Width (mm)',
      widthOrDiaMin: 50,
      widthOrDiaMax: 150,
      depthLabel: 'Carton Depth (mm)',
      depthMin: 20,
      depthMax: 75,
      heightLabel: 'Carton Height (mm)',
      heightMin: 70,
      heightMax: 180,
    },
    hotspots: [
      {
        id: 'catch-hook',
        label: '3-Ply Reinforced Lock Tongue',
        code: 'LOCK-01',
        x: 52,
        y: 25,
        summary:
          'Folded triple-thickness paperboard hook seats behind an internal shoulder tab; pulling without pinching increases lock friction.',
        specValue: 'Zero plastic / 100% curbside paper',
      },
      {
        id: 'pinch-aperture',
        label: 'Die-Cut Thumb Pinch Release',
        code: 'ERGO-02',
        x: 27,
        y: 50,
        summary:
          'Half-moon side aperture depresses the internal spring flange while the opposite hand extracts the top slide tab.',
        specValue: '98.4% senior pass rate',
      },
      {
        id: 'flat-crease',
        label: '1.8 mm Flat-Shipped Pre-Glued Seam',
        code: 'LOGI-03',
        x: 68,
        y: 66,
        summary:
          'Ships completely flat at 58,000 units per GMA pallet and pops square on high-speed automated cartoners (up to 90 units/min).',
        specValue: '9.2× pallet density vs. glass',
      },
      {
        id: 'compliance-canvas',
        label: '6-Panel Regulatory Print Area',
        code: 'LABL-04',
        x: 48,
        y: 82,
        summary:
          'Eliminates secondary stickers with direct soy-ink print zones for CA/CO/NY/EU warnings, Braille embossing, and QR batch COAs.',
        specValue: '420+ cm² printable area',
      },
    ],
  },
];

export interface ComparisonRow {
  metric: string;
  unit: string;
  retailRigid: string;
  tube: string;
  slideBox: string;
  pinchCarton: string;
  glassJar: string;
  mylarPouch: string;
  advantageNote: string;
}

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    metric: 'Packaging Role & Certification',
    unit: 'Compliance Tier',
    retailRigid: 'Secondary Retail / Gift / POP (FDA Ink)',
    tube: '16 CFR 1700.20 / ASTM IA',
    slideBox: '16 CFR 1700.20 / ISO 8317',
    pinchCarton: '16 CFR 1700.20 / ASTM VII',
    glassJar: '16 CFR 1700.20 (PP cap)',
    mylarPouch: '16 CFR 1700.20 (zipper)',
    advantageNote: 'Full-line retail + CR plant',
  },
  {
    metric: 'Print & Specialty Finishes',
    unit: 'Craft Options',
    retailRigid: 'Foil + 3D Spot UV + Emboss',
    tube: 'Hot Foil + Matte Wrap + Deboss',
    slideBox: 'Foil + Soft-Touch + Pulp Tray',
    pinchCarton: 'Soy Offset + Spot UV + Braille',
    glassJar: 'Adhesive Label Only',
    mylarPouch: 'Gravure / Digital Film',
    advantageNote: 'High-impact shelf equity',
  },
  {
    metric: 'Oxygen Transmission (OTR)',
    unit: 'cc/m²/24h',
    retailRigid: 'Outer Carton / Pulp Cradle',
    tube: '< 0.65 (EVOH/PLA)',
    slideBox: '< 0.80 (w/ barrier insert)',
    pinchCarton: '< 1.20 (aqueous/pouch)',
    glassJar: '0.05 (cap liner leaks 0.4)',
    mylarPouch: '0.50 – 1.80',
    advantageNote: 'Preserves 96%+ monoterpenes',
  },
  {
    metric: 'Empty Unit Weight',
    unit: 'grams / unit',
    retailRigid: '13 g (Carton) / 112 g (Rigid)',
    tube: '24 g',
    slideBox: '38 g',
    pinchCarton: '16 g',
    glassJar: '138 g (90ml + PP lid)',
    mylarPouch: '11 g',
    advantageNote: 'Up to 90% lighter than glass',
  },
  {
    metric: '48×40 GMA Pallet Density',
    unit: 'units / pallet',
    retailRigid: '64,000 (Flat Carton)',
    tube: '22,400',
    slideBox: '18,600',
    pinchCarton: '58,000 (Flat-Ship)',
    glassJar: '6,300',
    mylarPouch: '44,000',
    advantageNote: 'Up to 10.1× freight gain',
  },
  {
    metric: 'Transit Breakage Rate',
    unit: '% damaged',
    retailRigid: '< 0.1%',
    tube: '< 0.1%',
    slideBox: '< 0.1%',
    pinchCarton: '< 0.1%',
    glassJar: '2.8% – 4.2%',
    mylarPouch: '0.4% (crushed buds)',
    advantageNote: 'Zero shatter claims',
  },
  {
    metric: 'EU PPWR & UK Plastic Tax',
    unit: 'Exposure',
    retailRigid: 'Grade A+ (100% paper)',
    tube: 'Exempt (≤ 5% bio-liner)',
    slideBox: 'Exempt (mono-fiber)',
    pinchCarton: 'Grade A+ (100% paper)',
    glassJar: 'Plastic lid taxed + high CO₂',
    mylarPouch: 'Full multi-layer tax penalty',
    advantageNote: 'Avoids £217+/t UK PPT & EU EPR',
  },
  {
    metric: 'Standard Lead Time / MOQ',
    unit: 'days / units',
    retailRigid: '10–14d / 500–1,000 MOQ',
    tube: '12–16d / 1,000 MOQ',
    slideBox: '14–18d / 1,000 MOQ',
    pinchCarton: '10–14d / 2,500 MOQ',
    glassJar: '28–45d / 10,000 MOQ',
    mylarPouch: '14–21d / 5,000 MOQ',
    advantageNote: 'Low MOQ + 3× faster turns',
  },
];
