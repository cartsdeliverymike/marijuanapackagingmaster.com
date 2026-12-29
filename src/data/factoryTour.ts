import { VideoOptimizedVariants } from '../types/cms';

export interface FactoryTourItem {
  id: string;
  stationCode: string;
  title: string;
  subtitle: string;
  caption: string;
  metricLabel: string;
  metricValue: string;
  mediaType: 'video' | 'image';
  imageUrl: string;
  videoUrl?: string;
  videoOptimized?: VideoOptimizedVariants;
  gridSpanClass: string;
  specs: string[];
}

export const FACTORY_TOUR_ITEMS: FactoryTourItem[] = [
  {
    id: 'automated-line',
    stationCode: 'STATION 01 // VIDEO FEED',
    title: 'Automated Spiral Winding & Rigid Assembly Line',
    subtitle: 'High-Speed CR Tube & Drawer Forming',
    caption:
      'Spotless ISO-certified manufacturing bay running automated multi-ply hemp-kraft winding, flush moisture-bead crimping, and automated cartoner tolerances.',
    metricLabel: 'Throughput',
    metricValue: '90 Units / Min',
    mediaType: 'video',
    imageUrl: '/media/factory-automation.jpg',
    videoUrl: '/media/factory-tour-line.mp4',
    gridSpanClass: 'md:col-span-2 md:row-span-2',
    specs: [
      '±0.15 mm optical laser alignment on bayonet locking collars',
      'Inline hermetic EVOH/PLA inner sleeve heat-sealing',
      'Clean-room positive pressure packaging assembly zone',
    ],
  },
  {
    id: 'printing-workshop',
    stationCode: 'STATION 02 // PRESS ROOM',
    title: '8-Color Offset & Foil Stamping Workshop',
    subtitle: 'Heidelberg Speedmaster + Soy-Ink Press',
    caption:
      'Precision CMYK + Pantone soy/water-based printing, blind debossing, and champagne-gold hot foil stamping on FSC unbleached hemp paperboards.',
    metricLabel: 'Color Tolerance',
    metricValue: 'ΔE < 1.2',
    mediaType: 'image',
    imageUrl: '/media/factory-printing.jpg',
    gridSpanClass: 'md:col-span-1 md:row-span-1',
    specs: [
      '100% PFAS-free soy and water-based ink systems (FDA 21 CFR 176.170)',
      'Micro-embossed tactile grip & metallic cold-foil registration',
      'Pre-mapped CA / CO / MI / NY / EU warning zone calibration',
    ],
  },
  {
    id: 'qc-lab',
    stationCode: 'STATION 03 // QUALITY LAB',
    title: 'CPSC Torque, Force & Barrier QC Lab',
    subtitle: 'Lot-by-Lot Mechanical & OTR Verification',
    caption:
      'Every production batch undergoes axial push-turn force verification, bilateral pinch calibration, and WVTR/OTR permeability spot checks before release.',
    metricLabel: 'Batch Pass Rate',
    metricValue: '99.94% QC',
    mediaType: 'image',
    imageUrl: '/media/factory-qc-lab.jpg',
    gridSpanClass: 'md:col-span-1 md:row-span-2',
    specs: [
      'Digital axial push & 60° torque gauge testing (18.0 N ± 2.5 N)',
      'Optical micrometer caliper checks across die-cut creases',
      '90-day terpene & moisture retention environmental chamber',
    ],
  },
  {
    id: 'sample-showroom',
    stationCode: 'STATION 04 // SHOWROOM',
    title: 'Curated CR Paper Sample Showroom',
    subtitle: '200+ Stock Dielines & Pulp Inserts',
    caption:
      'Explore archived luxury finishes, custom bagasse molded pulp cradles, and multi-state compliant structural prototypes ready for immediate dispatch.',
    metricLabel: 'Sample Dispatch',
    metricValue: '48-Hr Express',
    mediaType: 'image',
    imageUrl: '/media/factory-showroom.jpg',
    gridSpanClass: 'md:col-span-1 md:row-span-1',
    specs: [
      'Unbleached hemp-kraft, obsidian soft-touch & textured linen wraps',
      'Zero-EVA molded bagasse & bamboo fiber cartridge cradles',
      'Ready-to-ship physical CR sample kits for brand evaluation',
    ],
  },
  {
    id: 'export-warehouse',
    stationCode: 'STATION 05 // EXPORT STAGING',
    title: 'Flat-Pack GMA Pallet Export Staging',
    subtitle: 'US, Canada & EU/UK Container Fulfillment',
    caption:
      'Moisture-wrapped 48×40 GMA pallets packing up to 58,000 flat-shipped CR cartons per pallet—cutting ocean and LTL freight volume by up to 82%.',
    metricLabel: 'Pallet Density',
    metricValue: '58,000 / Pallet',
    mediaType: 'image',
    imageUrl: '/media/factory-warehouse.jpg',
    gridSpanClass: 'md:col-span-2 md:row-span-1',
    specs: [
      'Up to 9.2× higher pallet density vs. 90 ml glass jars',
      'Consolidated CPSC CoC, ISO 8317 & SGS PFAS-free export packets',
      'DDP air express and ocean FCL/LCL fulfillment lanes',
    ],
  },
];
