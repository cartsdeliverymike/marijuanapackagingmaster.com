import { CadTemplateId, StructureId } from '../data/structures';
import { CadDielineTemplate } from '../types/cms';

export interface DielineConfig {
  structureId: StructureId;
  cadTemplate?: string;
  cadTemplates?: CadDielineTemplate[];
  titleOverride?: string;
  widthOrDia: number;
  depth: number;
  height: number;
  boardStock: '350gsm-hemp' | '400gsm-sbs' | '1200gsm-rigid';
  barrierType: 'evoh-pla' | 'aqueous-pfas-free' | 'metallized-cellulose';
  quantity: number;
}

const VALID_TEMPLATES: CadTemplateId[] = [
  'folding-carton',
  'rigid-gift-box',
  'display-box',
  'tube',
  'slide-box',
  'pinch-carton',
];

export function resolveCadTemplate(
  structureId: StructureId,
  cadTemplate?: string,
  cadTemplates?: CadDielineTemplate[]
): CadTemplateId {
  if (cadTemplate && VALID_TEMPLATES.includes(cadTemplate as CadTemplateId)) {
    return cadTemplate as CadTemplateId;
  }
  if (cadTemplate && Array.isArray(cadTemplates)) {
    const matched = cadTemplates.find((t) => t.id === cadTemplate);
    if (matched && VALID_TEMPLATES.includes(matched.svgRendererKey)) {
      return matched.svgRendererKey;
    }
  }
  if (VALID_TEMPLATES.includes(structureId as CadTemplateId)) {
    return structureId as CadTemplateId;
  }
  return 'folding-carton';
}

export function estimateUnitPrice(cfg: DielineConfig): {
  unitPrice: number;
  toolingFee: number;
  tierLabel: string;
} {
  const tpl = resolveCadTemplate(cfg.structureId, cfg.cadTemplate, cfg.cadTemplates);
  const baseByStructure: Record<CadTemplateId, number> = {
    'folding-carton': 0.24,
    'rigid-gift-box': 1.48,
    'display-box': 0.86,
    tube: 0.62,
    'slide-box': 0.78,
    'pinch-carton': 0.34,
  };

  const sizeFactor =
    tpl === 'tube'
      ? (cfg.widthOrDia * cfg.height) / (32 * 112)
      : (cfg.widthOrDia * cfg.depth * cfg.height) / (68 * 22 * 115);

  const clampedSize = Math.max(0.8, Math.min(1.5, 0.72 + sizeFactor * 0.28));

  const stockMultiplier =
    cfg.boardStock === '1200gsm-rigid' ? 1.18 : cfg.boardStock === '400gsm-sbs' ? 1.0 : 1.05;

  const barrierAdd =
    cfg.barrierType === 'evoh-pla' ? 0.045 : cfg.barrierType === 'metallized-cellulose' ? 0.055 : 0.015;

  let qtyDiscount = 1.0;
  let tierLabel = 'Pilot Batch (500–4.9k)';
  if (cfg.quantity >= 250000) {
    qtyDiscount = 0.56;
    tierLabel = 'Enterprise Wholesale (250k+)';
  } else if (cfg.quantity >= 50000) {
    qtyDiscount = 0.66;
    tierLabel = 'Regional MSO (50k–249k)';
  } else if (cfg.quantity >= 10000) {
    qtyDiscount = 0.78;
    tierLabel = 'Commercial Run (10k–49.9k)';
  } else if (cfg.quantity >= 5000) {
    qtyDiscount = 0.88;
    tierLabel = 'Growth Batch (5k–9.9k)';
  }

  const unitPrice = Number(((baseByStructure[tpl] * clampedSize * stockMultiplier + barrierAdd) * qtyDiscount).toFixed(3));
  const toolingFee = cfg.quantity >= 25000 ? 0 : tpl === 'rigid-gift-box' ? 350 : 240;

  return { unitPrice, toolingFee, tierLabel };
}

const TITLE_MAP: Record<CadTemplateId, string> = {
  'folding-carton': 'MPM-RT-F01 TUCK-END FOLDING CARTON',
  'rigid-gift-box': 'MPM-RT-R02 TWO-PIECE RIGID GIFT BOX',
  'display-box': 'MPM-RT-D03 COUNTERTOP POP DISPLAY (PDQ)',
  tube: 'MPM-CR-T01 PUSH-AND-TURN TUBE',
  'slide-box': 'MPM-CR-B02 DUAL-BUTTON SLIDE BOX',
  'pinch-carton': 'MPM-CR-C03 PINCH-AND-PULL CARTON',
};

export function generateDielineSvgMarkup(cfg: DielineConfig): string {
  const { widthOrDia: W, depth: D, height: H } = cfg;
  const tpl = resolveCadTemplate(cfg.structureId, cfg.cadTemplate);
  const titleText = cfg.titleOverride || TITLE_MAP[tpl];
  const viewW = 640;
  const viewH = 420;

  if (tpl === 'tube') {
    const circumference = Math.round(Math.PI * W * 10) / 10;
    const scale = Math.min(260 / Math.max(circumference + 20, 120), 210 / Math.max(H + 35, 110));
    const rectW = Math.round(circumference * scale);
    const rectH = Math.round(H * scale);
    const capDia = Math.round(W * scale * 1.45);
    const startX = 60;
    const startY = Math.round((viewH - rectH) / 2);

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewW} ${viewH}" width="${viewW}" height="${viewH}">
  <rect width="${viewW}" height="${viewH}" fill="#0B0D0E"/>
  <g font-family="Inter, system-ui, sans-serif" font-size="11" fill="#D4AF37">
    <text x="24" y="28" font-weight="700">MPM CAD DIELINE · ${titleText}</text>
    <text x="24" y="46" fill="#94A3B8">OD: ${W}mm | H: ${H}mm | WRAP CIRC: ${circumference}mm | TOL: ±0.15mm</text>
  </g>
  <rect x="${startX - 8}" y="${startY - 8}" width="${rectW + 24}" height="${rectH + 16}" fill="none" stroke="#10B981" stroke-width="1" stroke-dasharray="4 4"/>
  <rect x="${startX}" y="${startY}" width="${rectW}" height="${rectH}" fill="rgba(212,175,55,0.06)" stroke="#D4AF37" stroke-width="1.8"/>
  <rect x="${startX + rectW}" y="${startY + 6}" width="14" height="${rectH - 12}" fill="rgba(245,158,11,0.12)" stroke="#F59E0B" stroke-width="1.2" stroke-dasharray="5 3"/>
  <line x1="${startX}" y1="${startY + 26}" x2="${startX + rectW}" y2="${startY + 26}" stroke="#F43F5E" stroke-width="1.2" stroke-dasharray="6 4"/>
  <text x="${startX + 10}" y="${startY + 18}" font-family="Inter, system-ui, sans-serif" font-size="9.5" fill="#F43F5E">CR CAP ENGAGEMENT ZONE (18mm)</text>
  <text x="${startX + 10}" y="${startY + rectH / 2}" font-family="Inter, system-ui, sans-serif" font-size="11" fill="#E2E8F0">OUTER LABEL WRAP (${circumference} × ${H} mm)</text>
  <text x="${startX + 10}" y="${startY + rectH / 2 + 16}" font-family="Inter, system-ui, sans-serif" font-size="9.5" fill="#D4AF37">EVOH/PLA INNER LINER SEAM ALIGNMENT</text>
  <g transform="translate(${startX + rectW + 125}, ${viewH / 2 - 65})">
    <circle cx="0" cy="0" r="${capDia / 2 + 6}" fill="none" stroke="#10B981" stroke-width="1" stroke-dasharray="3 3"/>
    <circle cx="0" cy="0" r="${capDia / 2}" fill="rgba(212,175,55,0.08)" stroke="#D4AF37" stroke-width="1.8"/>
    <circle cx="0" cy="0" r="${capDia / 2 - 8}" fill="none" stroke="#F43F5E" stroke-width="1" stroke-dasharray="4 3"/>
    <text x="0" y="${capDia / 2 + 22}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="9.5" fill="#E2E8F0">BAYONET CAP Ø${W}mm</text>
  </g>
  <g transform="translate(${startX + rectW + 125}, ${viewH / 2 + 78})">
    <circle cx="0" cy="0" r="${capDia / 2}" fill="rgba(212,175,55,0.06)" stroke="#D4AF37" stroke-width="1.8"/>
    <text x="0" y="${capDia / 2 + 22}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="9.5" fill="#E2E8F0">CRIMPED BASE Ø${W}mm</text>
  </g>
  <g transform="translate(24, 392)" font-family="Inter, system-ui, sans-serif" font-size="9.5" fill="#94A3B8">
    <line x1="0" y1="-3" x2="18" y2="-3" stroke="#D4AF37" stroke-width="2"/><text x="24" y="0">CUT LINE</text>
    <line x1="100" y1="-3" x2="118" y2="-3" stroke="#F43F5E" stroke-width="1.5" stroke-dasharray="4 3"/><text x="124" y="0">CREASE / LOCK</text>
    <line x1="230" y1="-3" x2="248" y2="-3" stroke="#10B981" stroke-width="1.2" stroke-dasharray="3 3"/><text x="254" y="0">3mm BLEED</text>
  </g>
</svg>`;
  }

  if (tpl === 'rigid-gift-box') {
    const lidWall = Math.min(35, Math.round(H * 0.45));
    const baseWrapW = W + 2 * H + 30;
    const baseWrapH = D + 2 * H + 30;
    const scale = Math.min(255 / baseWrapW, 240 / baseWrapH);
    const wPx = Math.round(W * scale);
    const dPx = Math.round(D * scale);
    const hPx = Math.round(H * scale);
    const lidHpx = Math.round(lidWall * scale);
    const cx1 = 175;
    const cy1 = 220;
    const cx2 = 465;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewW} ${viewH}" width="${viewW}" height="${viewH}">
  <rect width="${viewW}" height="${viewH}" fill="#0B0D0E"/>
  <g font-family="Inter, system-ui, sans-serif" font-size="11" fill="#D4AF37">
    <text x="24" y="28" font-weight="700">MPM CAD DIELINE · ${titleText}</text>
    <text x="24" y="46" fill="#94A3B8">TRAY: ${W}×${D}×${H}mm | 1200GSM RIGID BOARD + WRAPS + PULP CAVITY</text>
  </g>
  <!-- Base Cross Blank -->
  <g transform="translate(${cx1}, ${cy1})">
    <rect x="${-wPx / 2}" y="${-dPx / 2}" width="${wPx}" height="${dPx}" fill="rgba(212,175,55,0.12)" stroke="#F43F5E" stroke-width="1.4" stroke-dasharray="4 3"/>
    <rect x="${-wPx / 2}" y="${-dPx / 2 - hPx}" width="${wPx}" height="${hPx}" fill="rgba(212,175,55,0.05)" stroke="#D4AF37" stroke-width="1.6"/>
    <rect x="${-wPx / 2}" y="${dPx / 2}" width="${wPx}" height="${hPx}" fill="rgba(212,175,55,0.05)" stroke="#D4AF37" stroke-width="1.6"/>
    <rect x="${-wPx / 2 - hPx}" y="${-dPx / 2}" width="${hPx}" height="${dPx}" fill="rgba(212,175,55,0.05)" stroke="#D4AF37" stroke-width="1.6"/>
    <rect x="${wPx / 2}" y="${-dPx / 2}" width="${hPx}" height="${dPx}" fill="rgba(212,175,55,0.05)" stroke="#D4AF37" stroke-width="1.6"/>
    <text x="0" y="4" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="9.5" fill="#E2E8F0">BASE (${W}×${D})</text>
    <text x="0" y="${dPx / 2 + hPx + 22}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="9.5" fill="#10B981">BASE CHIPBOARD + WRAP</text>
  </g>
  <!-- Lid Cross Blank -->
  <g transform="translate(${cx2}, ${cy1})">
    <rect x="${-(wPx + 6) / 2}" y="${-(dPx + 6) / 2}" width="${wPx + 6}" height="${dPx + 6}" fill="rgba(245,158,11,0.10)" stroke="#F43F5E" stroke-width="1.4" stroke-dasharray="4 3"/>
    <rect x="${-(wPx + 6) / 2}" y="${-(dPx + 6) / 2 - lidHpx}" width="${wPx + 6}" height="${lidHpx}" fill="rgba(212,175,55,0.06)" stroke="#D4AF37" stroke-width="1.6"/>
    <rect x="${-(wPx + 6) / 2}" y="${(dPx + 6) / 2}" width="${wPx + 6}" height="${lidHpx}" fill="rgba(212,175,55,0.06)" stroke="#D4AF37" stroke-width="1.6"/>
    <rect x="${-(wPx + 6) / 2 - lidHpx}" y="${-(dPx + 6) / 2}" width="${lidHpx}" height="${dPx + 6}" fill="rgba(212,175,55,0.06)" stroke="#D4AF37" stroke-width="1.6"/>
    <rect x="${(wPx + 6) / 2}" y="${-(dPx + 6) / 2}" width="${lidHpx}" height="${dPx + 6}" fill="rgba(212,175,55,0.06)" stroke="#D4AF37" stroke-width="1.6"/>
    <text x="0" y="4" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="9.5" fill="#E2E8F0">LID (+3mm FIT)</text>
    <text x="0" y="${dPx / 2 + lidHpx + 22}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="9.5" fill="#F59E0B">FOIL / EMBOSS LID ZONE</text>
  </g>
  <g transform="translate(24, 396)" font-family="Inter, system-ui, sans-serif" font-size="9.5" fill="#94A3B8">
    <line x1="0" y1="-3" x2="18" y2="-3" stroke="#D4AF37" stroke-width="2"/><text x="24" y="0">CUT / V-GROOVE</text>
    <line x1="125" y1="-3" x2="143" y2="-3" stroke="#F43F5E" stroke-width="1.5" stroke-dasharray="4 3"/><text x="149" y="0">90° RIGID SCORE</text>
  </g>
</svg>`;
  }

  // Rectangular layouts (Folding Carton, Display Box, Slide Box, Pinch Carton)
  const flatW = 2 * W + 2 * D + 16;
  const flatH = H + 2 * D + 26;
  const scale = Math.min(520 / flatW, 280 / flatH);

  const wPx = Math.round(W * scale);
  const dPx = Math.round(D * scale);
  const hPx = Math.round(H * scale);
  const gluePx = Math.round(14 * scale);
  const flapPx = Math.round(D * 0.85 * scale);

  const originX = Math.round((viewW - (2 * wPx + 2 * dPx + gluePx)) / 2);
  const originY = Math.round((viewH - (hPx + 2 * flapPx)) / 2) + 8;

  const p1 = originX;
  const p2 = p1 + dPx;
  const p3 = p2 + wPx;
  const p4 = p3 + dPx;
  const p5 = p4 + wPx;
  const p6 = p5 + gluePx;

  let featureSvg = '';
  if (tpl === 'slide-box') {
    featureSvg = `<rect x="${p1 + dPx * 0.25}" y="${originY + hPx * 0.35}" width="${dPx * 0.5}" height="${hPx * 0.16}" rx="4" fill="#0B0D0E" stroke="#D4AF37" stroke-width="1.6"/>
       <rect x="${p3 + dPx * 0.25}" y="${originY + hPx * 0.35}" width="${dPx * 0.5}" height="${hPx * 0.16}" rx="4" fill="#0B0D0E" stroke="#D4AF37" stroke-width="1.6"/>`;
  } else if (tpl === 'pinch-carton') {
    featureSvg = `<circle cx="${p1 + dPx * 0.5}" cy="${originY + hPx * 0.45}" r="${Math.max(7, Math.round(dPx * 0.28))}" fill="#0B0D0E" stroke="#D4AF37" stroke-width="1.6"/>
       <path d="M ${p2 + 8} ${originY + 14} L ${p3 - 8} ${originY + 14}" stroke="#F43F5E" stroke-width="1.5" stroke-dasharray="3 2"/>`;
  } else if (tpl === 'display-box') {
    featureSvg = `<path d="M ${p2} ${originY + hPx * 0.4} L ${p3} ${originY + hPx * 0.4}" stroke="#F59E0B" stroke-width="1.8" stroke-dasharray="3 3"/>
       <text x="${p2 + wPx / 2}" y="${originY + hPx * 0.34}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="8.5" fill="#F59E0B">PDQ TEAR PERF</text>`;
  } else {
    // folding-carton: thumb notch & reverse tuck arc
    featureSvg = `<path d="M ${p2 + wPx * 0.35} ${originY - flapPx} Q ${p2 + wPx * 0.5} ${originY - flapPx - 8} ${p2 + wPx * 0.65} ${originY - flapPx}" fill="none" stroke="#F59E0B" stroke-width="1.5"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewW} ${viewH}" width="${viewW}" height="${viewH}">
  <rect width="${viewW}" height="${viewH}" fill="#0B0D0E"/>
  <g font-family="Inter, system-ui, sans-serif" font-size="11" fill="#D4AF37">
    <text x="24" y="28" font-weight="700">MPM CAD DIELINE · ${titleText}</text>
    <text x="24" y="46" fill="#94A3B8">W: ${W}mm × D: ${D}mm × H: ${H}mm | FLAT BLANK: ${Math.round(flatW)}×${Math.round(flatH)}mm | TOL: ±0.12mm</text>
  </g>
  <rect x="${p1 - 6}" y="${originY - flapPx - 6}" width="${p6 - p1 + 12}" height="${hPx + 2 * flapPx + 12}" fill="none" stroke="#10B981" stroke-width="1" stroke-dasharray="3 3"/>
  <rect x="${p2}" y="${originY - flapPx}" width="${wPx}" height="${flapPx}" fill="rgba(212,175,55,0.08)" stroke="#D4AF37" stroke-width="1.6"/>
  <rect x="${p4}" y="${originY + hPx}" width="${wPx}" height="${flapPx}" fill="rgba(212,175,55,0.08)" stroke="#D4AF37" stroke-width="1.6"/>
  <rect x="${p1}" y="${originY}" width="${p5 - p1}" height="${hPx}" fill="rgba(212,175,55,0.05)" stroke="#D4AF37" stroke-width="1.8"/>
  <polygon points="${p5},${originY + 5} ${p6},${originY + 11} ${p6},${originY + hPx - 11} ${p5},${originY + hPx - 5}" fill="rgba(245,158,11,0.12)" stroke="#D4AF37" stroke-width="1.4"/>
  <line x1="${p2}" y1="${originY}" x2="${p2}" y2="${originY + hPx}" stroke="#F43F5E" stroke-width="1.3" stroke-dasharray="5 3"/>
  <line x1="${p3}" y1="${originY}" x2="${p3}" y2="${originY + hPx}" stroke="#F43F5E" stroke-width="1.3" stroke-dasharray="5 3"/>
  <line x1="${p4}" y1="${originY}" x2="${p4}" y2="${originY + hPx}" stroke="#F43F5E" stroke-width="1.3" stroke-dasharray="5 3"/>
  <line x1="${p5}" y1="${originY}" x2="${p5}" y2="${originY + hPx}" stroke="#F43F5E" stroke-width="1.3" stroke-dasharray="5 3"/>
  <line x1="${p2}" y1="${originY}" x2="${p3}" y2="${originY}" stroke="#F43F5E" stroke-width="1.3" stroke-dasharray="5 3"/>
  <line x1="${p4}" y1="${originY + hPx}" x2="${p5}" y2="${originY + hPx}" stroke="#F43F5E" stroke-width="1.3" stroke-dasharray="5 3"/>
  ${featureSvg}
  <g font-family="Inter, system-ui, sans-serif" font-size="9.5" fill="#E2E8F0" text-anchor="middle">
    <text x="${p2 + wPx / 2}" y="${originY + hPx / 2}">FRONT</text>
    <text x="${p2 + wPx / 2}" y="${originY + hPx / 2 + 13}" fill="#D4AF37">${W}×${H}</text>
    <text x="${p4 + wPx / 2}" y="${originY + hPx / 2}">BACK</text>
    <text x="${p4 + wPx / 2}" y="${originY + hPx / 2 + 13}" fill="#94A3B8">FOIL / PRINT</text>
  </g>
  <g transform="translate(24, 396)" font-family="Inter, system-ui, sans-serif" font-size="9.5" fill="#94A3B8">
    <line x1="0" y1="-3" x2="18" y2="-3" stroke="#D4AF37" stroke-width="2"/><text x="24" y="0">CUT LINE</text>
    <line x1="100" y1="-3" x2="118" y2="-3" stroke="#F43F5E" stroke-width="1.5" stroke-dasharray="4 3"/><text x="124" y="0">90° CREASE</text>
    <line x1="210" y1="-3" x2="228" y2="-3" stroke="#10B981" stroke-width="1.2" stroke-dasharray="3 3"/><text x="234" y="0">3mm BLEED</text>
  </g>
</svg>`;
}

export function triggerTextDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
