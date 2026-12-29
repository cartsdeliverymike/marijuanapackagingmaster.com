export interface NdaParams {
  companyName: string;
  contactName: string;
  email: string;
  sku: string;
  dimensionsLabel: string;
}

export function generateMutualNdaText(params: NdaParams): string {
  const dateStr = new Date().toISOString().split('T')[0];
  const company = params.companyName.trim() || '[Receiving / Disclosing Client Entity]';
  const contact = params.contactName.trim() || '[Authorized Representative]';
  const email = params.email.trim() || '[client@domain.com]';

  return `MUTUAL NON-DISCLOSURE & PROPRIETARY CAD ENGINEERING AGREEMENT
Document Ref: MPM-MNDA-${dateStr.replace(/-/g, '')}
Effective Date: ${dateStr}

PARTIES:
1. Marijuana Packaging Master Engineering Division (marijuanapackagingmaster.com) ("MPM")
2. ${company} (Attn: ${contact}, Email: ${email}) ("Client")

PROJECT SCOPE:
Custom Paperboard Tooling, Retail/Rigid/CR CAD Dielines, Specialty Print Finishes & Barrier Specifications
Reference Structure: ${params.sku} (${params.dimensionsLabel})

1. CONFIDENTIAL INFORMATION
"Confidential Information" includes all unreleased brand artwork, terpene/formulation weights, parametric CAD dielines (.SVG/.DXF/.AI), custom insert geometries, CPSC 16 CFR 1700.20 / ISO 8317 third-party test reports, wholesale pricing tiers, and supply chain forecasts disclosed between MPM and Client.

2. NON-USE & PROTECTION OBLIGATIONS
Each party agrees to:
(a) Hold all Confidential Information in strict confidence using at least reasonable commercial care;
(b) Not reverse-engineer, redistribute, or share custom brand artwork or proprietary CR lock tooling with third-party competitors;
(c) Restrict access solely to engineering, regulatory, and procurement personnel with a need to know.

3. OWNERSHIP OF BRAND ARTWORK & CAD TOOLING
Client retains 100% exclusive ownership of its trademarks, strain names, regulatory warning layouts, and commercial artwork files. MPM retains ownership of its pre-existing patented CR lock geometries while granting Client a perpetual license to manufacture commercial packaging through MPM.

4. TERM
Confidentiality obligations remain in effect for three (3) years from the Effective Date above.

ACKNOWLEDGED ELECTRONICALLY VIA MARIJUANAPACKAGINGMASTER.COM PORTAL
Client Entity: ${company}
Representative: ${contact} (${email})
Timestamp: ${new Date().toISOString()}
`;
}
