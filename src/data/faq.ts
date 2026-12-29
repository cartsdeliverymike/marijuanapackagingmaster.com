export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
  tag: string;
  status?: 'published' | 'draft';
}

export const FAQ_ENTRIES: FaqEntry[] = [
  {
    id: 'full-line-capabilities',
    tag: 'FACTORY SCOPE',
    question: 'Do you only manufacture Child-Resistant (CR) packaging, or also standard custom retail & rigid boxes?',
    answer:
      'We are a one-stop custom paper packaging factory producing both standard retail & luxury rigid packaging (reverse-tuck folding cartons, two-piece lid-and-base rigid gift boxes, magnetic boxes, and countertop POP display trays) AND CPSC-certified CR packaging (push-and-turn tubes, dual-button slide boxes, and pinch-and-pull cartons). Many clients pair standard custom outer cartons or displays with CR primary containers from the same production run.',
  },
  {
    id: 'print-finishes',
    tag: 'PRINT & FINISHES',
    question: 'What specialty printing, foil, embossing, and sustainable substrate options are available?',
    answer:
      'Our 8-color offset and finishing lines support champagne/gold/holographic hot foil stamping (±0.10 mm registration), raised 3D Spot UV (45–80 micron build), soft-touch velvet matte lamination, multi-level blind embossing/debossing, die-cut viewing windows, and thermoformed bagasse/hemp molded pulp cradles—using PFAS-free soy/water-based inks on FSC-certified hemp-kraft and SBS paperboards.',
  },
  {
    id: 'cpsc-iso',
    tag: 'CR CERTIFICATION',
    question: 'Which products are certified to CPSC 16 CFR 1700.20 and ISO 8317?',
    answer:
      'Our dedicated Certified CR Packaging track—Push-and-Turn Paper Tube (MPM-CR-T01), Dual-Button Slide Box (MPM-CR-B02), and Pinch-and-Pull Flat-Ship Carton (MPM-CR-C03)—is protocol-tested by CPSC-accredited laboratories under 16 CFR § 1700.20, ASTM D3475, and ISO 8317 for regulated cannabis products requiring child-resistant primary or secondary packaging.',
  },
  {
    id: 'freight-plastic-tax',
    tag: 'UNIT ECONOMICS',
    question: 'How much freight and EU/UK plastic tax can flat-shipped paper packaging save versus glass jars?',
    answer:
      'Flat-shipped folding cartons (MPM-RT-F01) and CR pinch cartons (MPM-CR-C03) pack 58,000 to 64,000 units per 48×40 GMA pallet compared to 6,300 for 90 ml glass jars—cutting inbound freight and dimensional weight costs by 65% to 82%. Mono-material paperboard construction also avoids UK Plastic Packaging Tax and reduces EU PPWR EPR fees.',
  },
  {
    id: 'moq-dielines',
    tag: 'MOQ & CAD DIELINES',
    question: 'What are the MOQs, lead times, and free CAD dieline options?',
    answer:
      'Custom structural CAD dielines (SVG, DXF, AI) are provided free with ±0.12–0.15 mm tolerances. Production MOQs start at 500 units for rigid gift boxes and countertop POP displays, 1,000 units for tuck-end folding cartons, CR tubes, and slide boxes, and 2,500 units for flat-ship CR cartons—with standard lead times of 10 to 18 business days.',
  },
  {
    id: 'pfas-state-rules',
    tag: 'MATERIAL SAFETY',
    question: 'Are inks, adhesives, and barrier coatings PFAS-free and compliant with US/EU regulations?',
    answer:
      'Yes. All substrates across both our standard retail and certified CR lines use soy/water-based PFAS-free inks compliant with FDA 21 CFR 176.170 and EU REACH, with optional pre-mapped CAD safety zones for universal cannabis warning symbols, UID/Metrc barcodes, and batch panels.',
  },
];
