import { StructureId } from './structures';

export type PersonaType = 'brand' | 'distributor';

export interface PersonaProfile {
  id: PersonaType;
  label: string;
  badge: string;
  headline: string;
  subheadline: string;
  heroFocus: string;
  primaryKpis: {
    label: string;
    value: string;
    note: string;
  }[];
  priorities: {
    title: string;
    detail: string;
  }[];
  recommendedSku: StructureId;
  recommendedReason: string;
  defaultVolume: number;
}

export const PERSONA_PROFILES: Record<PersonaType, PersonaProfile> = {
  brand: {
    id: 'brand',
    label: 'Brand Owners',
    badge: 'MSO & Craft Brand Track',
    headline: 'Custom Cannabis Paper Packaging & Certified CR Solutions',
    subheadline:
      'Your one-stop paper packaging factory for luxury folding cartons, two-piece rigid gift boxes, countertop POP displays, and certified child-resistant structures—finished with hot foil, Spot UV, and unbleached hemp substrates.',
    heroFocus: 'Bespoke retail shelf presence + luxury finishes + optional CPSC CR compliance',
    primaryKpis: [
      { label: 'Retail & Rigid MOQ', value: '500–1,000 units', note: 'Digital + offset agile runs' },
      { label: 'Specialty Finishes', value: 'Foil · UV · Emboss', note: '±0.10 mm brass die tooling' },
      { label: 'Artwork-to-Dock', value: '10–16 days', note: 'Free custom CAD dielines' },
    ],
    priorities: [
      {
        title: 'Standard Retail Cartons & Rigid Gift Sets',
        detail: 'Produce reverse-tuck folding cartons, magnetic/lid-and-base rigid boxes, and countertop POP displays alongside CR SKUs under one roof.',
      },
      {
        title: 'Luxury Print & Tactile Finishes',
        detail: 'In-house 8-color soy-ink offset presses, champagne hot foil stamping, raised 3D Spot UV, and deep blind embossing on FSC hemp paperboard.',
      },
      {
        title: 'Certified CR When Required',
        detail: 'Seamlessly add 16 CFR 1700.20 / ISO 8317 certified push-turn tubes, dual-button drawers, or pinch cartons for regulated primary SKUs.',
      },
    ],
    recommendedSku: 'folding-carton',
    recommendedReason: 'MPM-RT-F01 Tuck-End Folding Carton pairs Spot UV & Foil finishes at 1,000 MOQ.',
    defaultVolume: 100000,
  },
  distributor: {
    id: 'distributor',
    label: 'Wholesale Distributors',
    badge: 'High-Volume Fulfillment Track',
    headline: 'Wholesale Custom Paper Boxes & Certified CR Packaging',
    subheadline:
      'Scale multi-state and export programs from one audited plant—combining flat-shipped retail folding cartons, PDQ counter displays, rigid gift sets, and certified CR structures with 9.2x pallet compression.',
    heroFocus: 'Flat-shipped pallet density + full-line wholesale capacity + audited compliance',
    primaryKpis: [
      { label: 'Flat Carton Density', value: '64,000 / pallet', note: '9.2×–10.1× vs. glass jars' },
      { label: 'Freight Cost Drop', value: '65% – 82%', note: 'Dimensional weight elimination' },
      { label: 'Cartoner Throughput', value: 'Up to 110/min', note: 'Pre-glued ±0.12 mm tolerances' },
    ],
    priorities: [
      {
        title: 'Consolidated One-Stop Packaging Supply',
        detail: 'Source secondary retail cartons, dispensary PDQ display trays, rigid gift boxes, and certified CR tubes from a single factory.',
      },
      {
        title: 'Warehouse Cubic Footprint Multiplier',
        detail: 'Store up to 64,000 flat-shipped folding cartons in the exact rack space occupied by 6,300 empty glass jars.',
      },
      {
        title: 'EU PPWR & Material Audit Packets',
        detail: 'Mono-material fiber constructions sidestep plastic taxes and ship with FSC, SGS PFAS-free, and optional CPSC/ISO certificates.',
      },
    ],
    recommendedSku: 'pinch-carton',
    recommendedReason: 'MPM-CR-C03 & MPM-RT-F01 deliver 58,000–64,000 flat units per GMA pallet.',
    defaultVolume: 500000,
  },
};
