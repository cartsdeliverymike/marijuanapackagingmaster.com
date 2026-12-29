export type ComplianceRegion = 'ALL' | 'US' | 'EU_UK' | 'MATERIAL';

export interface ComplianceItem {
  id: string;
  region: Exclude<ComplianceRegion, 'ALL'>;
  code: string;
  title: string;
  authority: string;
  status: 'Certified' | 'Pre-Mapped' | 'Compliant';
  appliesTo: string;
  engineeringDetail: string;
  verificationArtifact: string;
}

export const COMPLIANCE_ITEMS: ComplianceItem[] = [
  {
    id: 'cfr-1700',
    region: 'US',
    code: '16 CFR § 1700.20',
    title: 'Poison Prevention Packaging Act (PPPA)',
    authority: 'U.S. CPSC Accredited Lab',
    status: 'Certified',
    appliesTo: 'CR-T01, CR-B02, CR-C03',
    engineeringDetail:
      'Tested with sequential 50-child (42–51 months) and 100-senior-adult (50–70 yrs) panels. Exceeds ≥85% before demo / ≥80% after demo child resistance and ≥90% senior effectiveness.',
    verificationArtifact: 'Signed CPSC Certificate of Compliance (CoC) + Lab Report #CPSC-2026-MPM',
  },
  {
    id: 'astm-d3475',
    region: 'US',
    code: 'ASTM D3475-20',
    title: 'Standard Classification of Child-Resistant Packages',
    authority: 'ASTM International',
    status: 'Certified',
    appliesTo: 'Type IA (Tube), Type VII (Carton), Type VIIIA (Slide)',
    engineeringDetail:
      'Defines mechanical release geometry, axial push-turn torque windows, and bilateral pinch force tolerances (±0.15 mm die-cut repeatability).',
    verificationArtifact: 'Mechanical Torque & Peel Force Audit Sheet',
  },
  {
    id: 'state-zones',
    region: 'US',
    code: 'CA / CO / MI / NY / MA',
    title: 'Multi-State Cannabis Warning & Metrc Zones',
    authority: 'State Cannabis Control Boards',
    status: 'Pre-Mapped',
    appliesTo: 'All Parametric CAD Dielines',
    engineeringDetail:
      'CAD templates lock minimum 6pt/8pt font clearances, universal THC diamonds, opaque non-appealing color zones, and 2D UID/Metrc barcode quiet zones.',
    verificationArtifact: 'State-by-State CAD Print Overlay Layer',
  },
  {
    id: 'iso-8317',
    region: 'EU_UK',
    code: 'ISO 8317:2015',
    title: 'Child-Resistant Reclosable Packaging Standard',
    authority: 'ISO / European Committee for Standardization',
    status: 'Certified',
    appliesTo: 'CR-T01, CR-B02, CR-C03',
    engineeringDetail:
      'Harmonized international CR protocol for medical cannabis and botanical exports across Germany (MedCanG), Netherlands, Switzerland, and UK.',
    verificationArtifact: 'ISO 8317 Third-Party Summary Packet',
  },
  {
    id: 'eu-ppwr',
    region: 'EU_UK',
    code: 'EU PPWR (2025/40)',
    title: 'Packaging & Packaging Waste Regulation Readiness',
    authority: 'European Commission',
    status: 'Compliant',
    appliesTo: 'CR-C03 (Grade A+), CR-B02, CR-T01',
    engineeringDetail:
      'Eliminates unnecessary void space (< 40% empty volume ratio) and achieves mono-material fiber recyclability to qualify for lowest EPR eco-modulation tier.',
    verificationArtifact: 'Fiber-to-Barrier Mass Ratio Declaration (< 5% non-fiber)',
  },
  {
    id: 'uk-ppt',
    region: 'EU_UK',
    code: 'UK PPT / EPR',
    title: 'UK Plastic Packaging Tax Exemption Architecture',
    authority: 'HM Revenue & Customs',
    status: 'Compliant',
    appliesTo: 'CR-C03, CR-B02 (Pulp Cradle)',
    engineeringDetail:
      'Paper-first construction avoids the £217.85/tonne UK Plastic Packaging Tax imposed on virgin plastic jars, clamshells, and multi-layer mylar films.',
    verificationArtifact: 'Bill of Materials Weight Breakdown Certificate',
  },
  {
    id: 'pfas-fda',
    region: 'MATERIAL',
    code: 'FDA 21 CFR 176.170 & PFAS-Free',
    title: 'Food-Contact Aqueous Barriers & Soy/Water Inks',
    authority: 'U.S. FDA / EU REACH SVHC',
    status: 'Certified',
    appliesTo: 'All Paperboards, Liners & Inks',
    engineeringDetail:
      'Zero intentional fluorinated chemicals (PFAS < 10 ppm total organic fluorine), heavy-metal-free soy inks, and migration-tested inner liners.',
    verificationArtifact: 'SGS Total Fluorine & Migration Test Report',
  },
  {
    id: 'fsc-hemp',
    region: 'MATERIAL',
    code: 'FSC Mix + Hemp Fiber',
    title: 'Chain-of-Custody Sustainable Paperboard',
    authority: 'Forest Stewardship Council',
    status: 'Certified',
    appliesTo: 'Unbleached Hemp-Kraft & SBS Grades',
    engineeringDetail:
      'Traceable agricultural hemp bast blend and FSC-certified virgin/recycled pulp engineered for crisp 90° folding endurance without cracking.',
    verificationArtifact: 'FSC Chain-of-Custody Batch Identifier',
  },
];
