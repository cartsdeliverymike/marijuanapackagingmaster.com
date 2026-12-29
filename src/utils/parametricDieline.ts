import {
  CadDielineTemplate,
  CadDimensionSpec,
  ParametricAlgorithmKey,
} from '../types/cms';

export interface ParametricDielineResult {
  algorithm: ParametricAlgorithmKey;
  svgMarkup: string;
  flatBlankWidthMm: number;
  flatBlankHeightMm: number;
  totalAreaCm2: number;
  totalAreaM2: number;
  dimensionsLabel: string;
  isCylinder: boolean;
}

export const SAMPLE_CUSTOM_SVG_TEMPLATE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420" width="640" height="420">
  <rect width="640" height="420" fill="#0B0D0E"/>
  <text x="24" y="28" fill="#D4AF37" font-family="Inter, sans-serif" font-size="12" font-weight="700">CUSTOM PARAMETRIC DIELINE ({{L}} × {{W}} × {{H}} mm)</text>
  <text x="24" y="46" fill="#94A3B8" font-family="Inter, sans-serif" font-size="10">UNFOLDED BLANK AREA: {{AREA_CM2}} cm²</text>
  <rect x="90" y="90" width="460" height="240" fill="rgba(239,68,68,0.05)" stroke="#EF4444" stroke-width="2"/>
  <line x1="205" y1="90" x2="205" y2="330" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="6 4"/>
  <line x1="345" y1="90" x2="345" y2="330" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="6 4"/>
  <line x1="460" y1="90" x2="460" y2="330" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="6 4"/>
  <text x="275" y="205" text-anchor="middle" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="13" font-weight="700">L={{L}}mm × W={{W}}mm × H={{H}}mm</text>
</svg>`;

export function getAlgorithmDefaultDimensions(
  algorithm: ParametricAlgorithmKey
): CadDimensionSpec {
  if (algorithm === 'paper_tube') {
    return {
      length: { default: 32, min: 18, max: 95 },
      width: { default: 30, min: 16, max: 92 },
      height: { default: 112, min: 55, max: 220 },
    };
  }
  if (algorithm === 'rigid_lid_base') {
    return {
      length: { default: 140, min: 55, max: 320 },
      width: { default: 95, min: 45, max: 240 },
      height: { default: 48, min: 22, max: 140 },
    };
  }
  if (algorithm === 'drawer_slide') {
    return {
      length: { default: 98, min: 50, max: 240 },
      width: { default: 68, min: 35, max: 180 },
      height: { default: 24, min: 14, max: 85 },
    };
  }
  return {
    length: { default: 50, min: 25, max: 220 },
    width: { default: 26, min: 15, max: 140 },
    height: { default: 110, min: 40, max: 240 },
  };
}

export function resolveTemplateAlgorithm(
  tpl?: Partial<CadDielineTemplate> | null
): ParametricAlgorithmKey {
  if (
    tpl?.algorithmKey &&
    [
      'folding_tuck_end',
      'rigid_lid_base',
      'drawer_slide',
      'paper_tube',
      'custom_svg',
    ].includes(tpl.algorithmKey)
  ) {
    return tpl.algorithmKey;
  }
  const key = tpl?.svgRendererKey;
  if (key === 'rigid-gift-box') return 'rigid_lid_base';
  if (key === 'slide-box') return 'drawer_slide';
  if (key === 'tube') return 'paper_tube';
  return 'folding_tuck_end';
}

export function resolveTemplateDimensions(
  tpl?: Partial<CadDielineTemplate> | null
): CadDimensionSpec {
  const alg = resolveTemplateAlgorithm(tpl);
  const fallback = getAlgorithmDefaultDimensions(alg);
  const d = tpl?.dimensions;
  if (!d) return fallback;

  const norm = (
    r: { default?: number; min?: number; max?: number } | undefined,
    fb: { default: number; min: number; max: number }
  ) => {
    const min = Math.max(5, Number(r?.min ?? fb.min));
    const max = Math.max(min + 5, Number(r?.max ?? fb.max));
    const def = Math.min(max, Math.max(min, Number(r?.default ?? fb.default)));
    return { default: def, min, max };
  };

  return {
    length: norm(d.length, fallback.length),
    width: norm(d.width, fallback.width),
    height: norm(d.height, fallback.height),
  };
}

function svgDefsAndHeader(title: string, subtitle: string, viewW = 680, viewH = 440): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewW} ${viewH}" width="${viewW}" height="${viewH}">
  <defs>
    <marker id="cad-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#DFBD69"/>
    </marker>
    <pattern id="cad-grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.035)" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="${viewW}" height="${viewH}" fill="#0B0D0E"/>
  <rect width="${viewW}" height="${viewH}" fill="url(#cad-grid)"/>
  <g font-family="Inter, system-ui, sans-serif">
    <text x="24" y="26" font-size="11.5" font-weight="700" fill="#DFBD69">${title}</text>
    <text x="24" y="43" font-size="10" fill="#94A3B8">${subtitle}</text>
  </g>`;
}

function svgFooterLegend(areaCm2: number, areaM2: number, viewH = 440): string {
  return `  <g transform="translate(24, ${viewH - 16})" font-family="Inter, system-ui, sans-serif" font-size="9.5" fill="#94A3B8">
    <line x1="0" y1="-3" x2="20" y2="-3" stroke="#EF4444" stroke-width="2"/><text x="25" y="0" fill="#FCA5A5" font-weight="600">CUT LINE</text>
    <line x1="98" y1="-3" x2="118" y2="-3" stroke="#06B6D4" stroke-width="1.6" stroke-dasharray="5 3"/><text x="123" y="0" fill="#67E8F9" font-weight="600">CREASE / FOLD</text>
    <line x1="228" y1="-3" x2="248" y2="-3" stroke="#10B981" stroke-width="1.3" stroke-dasharray="3 3"/><text x="253" y="0" fill="#6EE7B7">3mm BLEED</text>
    <text x="656" y="0" text-anchor="end" fill="#DFBD69" font-weight="700">BLANK AREA: ${areaCm2.toFixed(1)} cm² (${areaM2.toFixed(4)} m²)</text>
  </g>
</svg>`;
}

function dimArrow(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  label: string,
  labelOffsetX = 0,
  labelOffsetY = -6
): string {
  const mx = (x1 + x2) / 2 + labelOffsetX;
  const my = (y1 + y2) / 2 + labelOffsetY;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#DFBD69" stroke-width="1" marker-start="url(#cad-arrow)" marker-end="url(#cad-arrow)"/>
  <text x="${mx}" y="${my}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="700" fill="#DFBD69">${label}</text>`;
}

function evalSimpleExpression(expr: string, vars: Record<string, number>): string {
  const clean = expr.trim();
  if (clean in vars) return String(vars[clean]);
  const match = clean.match(/^([A-Z0-9_.]+)\s*([+\-*/])\s*([A-Z0-9_.]+)$/i);
  if (match) {
    const left = match[1] in vars ? vars[match[1]] : Number(match[1]);
    const right = match[3] in vars ? vars[match[3]] : Number(match[3]);
    if (Number.isFinite(left) && Number.isFinite(right)) {
      let out = 0;
      if (match[2] === '+') out = left + right;
      else if (match[2] === '-') out = left - right;
      else if (match[2] === '*') out = left * right;
      else if (match[2] === '/' && right !== 0) out = left / right;
      return String(Math.round(out * 1000) / 1000);
    }
  }
  return expr;
}

function sanitizeCustomSvg(raw: string): string {
  return raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '');
}

export function generateParametricDieline(params: {
  template?: Partial<CadDielineTemplate> | null;
  length: number;
  width: number;
  height: number;
}): ParametricDielineResult {
  const { template } = params;
  const algorithm = resolveTemplateAlgorithm(template);
  const L = Math.max(5, Math.round(params.length * 10) / 10);
  const W = Math.max(5, Math.round(params.width * 10) / 10);
  const H = Math.max(5, Math.round(params.height * 10) / 10);
  const titleBase = `${template?.code ? `${template.code} · ` : ''}${
    template?.nameEn || 'PARAMETRIC DIELINE'
  }`.toUpperCase();

  // 1. PAPER TUBE
  if (algorithm === 'paper_tube') {
    const circ = Math.round(Math.PI * L * 10) / 10;
    const blankW = Math.round((circ + 14 + L + 16) * 10) / 10;
    const blankH = Math.round(Math.max(H, L * 2 + 16) * 10) / 10;
    const areaMm2 = circ * H + 2 * Math.PI * (L / 2) * (L / 2);
    const areaCm2 = areaMm2 / 100;
    const areaM2 = areaCm2 / 10000;

    const scale = Math.min(310 / Math.max(circ + 16, 120), 235 / Math.max(H + 20, 100));
    const rectW = Math.round(circ * scale);
    const rectH = Math.round(H * scale);
    const seamW = Math.max(10, Math.round(14 * scale));
    const capR = Math.max(24, Math.min(54, Math.round((L * scale) / 1.35)));
    const x0 = 64;
    const y0 = Math.round((410 - rectH) / 2);

    const svgMarkup = `${svgDefsAndHeader(
      `MPM CAD · ${titleBase}`,
      `OD: Ø${L}mm × H: ${H}mm | WRAP CIRCUMFERENCE (π·D): ${circ}mm | FLAT BLANK: ${blankW} × ${blankH} mm`
    )}
  <rect x="${x0 - 6}" y="${y0 - 6}" width="${rectW + seamW + 12}" height="${rectH + 12}" fill="none" stroke="#10B981" stroke-width="1" stroke-dasharray="3 3"/>
  <!-- Outer Cut -->
  <rect x="${x0}" y="${y0}" width="${rectW}" height="${rectH}" fill="rgba(239,68,68,0.05)" stroke="#EF4444" stroke-width="2"/>
  <rect x="${x0 + rectW}" y="${y0 + 6}" width="${seamW}" height="${rectH - 12}" fill="rgba(245,158,11,0.08)" stroke="#EF4444" stroke-width="1.5"/>
  <!-- Crease lines -->
  <line x1="${x0 + rectW}" y1="${y0}" x2="${x0 + rectW}" y2="${y0 + rectH}" stroke="#06B6D4" stroke-width="1.6" stroke-dasharray="5 3"/>
  <line x1="${x0}" y1="${y0 + 24}" x2="${x0 + rectW}" y2="${y0 + 24}" stroke="#06B6D4" stroke-width="1.4" stroke-dasharray="5 3"/>
  <text x="${x0 + rectW / 2}" y="${y0 + 16}" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" fill="#67E8F9">CR BAYONET COLLAR ENGAGEMENT</text>
  <text x="${x0 + rectW / 2}" y="${y0 + rectH / 2}" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="700" fill="#FFFFFF">OUTER SPIRAL WRAP</text>
  <text x="${x0 + rectW / 2}" y="${y0 + rectH / 2 + 15}" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" fill="#DFBD69">${circ} × ${H} mm</text>
  <!-- Top & Bottom Disks -->
  <g transform="translate(${Math.min(585, x0 + rectW + seamW + capR + 54)}, ${210 - capR - 22})">
    <circle cx="0" cy="0" r="${capR + 5}" fill="none" stroke="#10B981" stroke-width="1" stroke-dasharray="3 3"/>
    <circle cx="0" cy="0" r="${capR}" fill="rgba(239,68,68,0.06)" stroke="#EF4444" stroke-width="2"/>
    <circle cx="0" cy="0" r="${Math.max(10, capR - 8)}" fill="none" stroke="#06B6D4" stroke-width="1.4" stroke-dasharray="4 3"/>
    <text x="0" y="3" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" font-weight="700" fill="#FFFFFF">Ø${L}mm</text>
    <text x="0" y="${capR + 17}" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" fill="#94A3B8">TOP CR CAP</text>
  </g>
  <g transform="translate(${Math.min(585, x0 + rectW + seamW + capR + 54)}, ${210 + capR + 24})">
    <circle cx="0" cy="0" r="${capR}" fill="rgba(239,68,68,0.05)" stroke="#EF4444" stroke-width="2"/>
    <text x="0" y="3" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" font-weight="700" fill="#FFFFFF">Ø${L}mm</text>
    <text x="0" y="${capR + 17}" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" fill="#94A3B8">CRIMPED BASE</text>
  </g>
  ${dimArrow(x0, y0 - 18, x0 + rectW, y0 - 18, `CIRC ${circ} mm`, 0, -6)}
  ${dimArrow(x0 - 22, y0, x0 - 22, y0 + rectH, `H ${H} mm`, 0, 4)}
${svgFooterLegend(areaCm2, areaM2)}`;

    return {
      algorithm,
      svgMarkup,
      flatBlankWidthMm: blankW,
      flatBlankHeightMm: blankH,
      totalAreaCm2: Number(areaCm2.toFixed(1)),
      totalAreaM2: Number(areaM2.toFixed(4)),
      dimensionsLabel: `OD ${L}mm × H ${H}mm (Wrap ${circ}mm)`,
      isCylinder: true,
    };
  }

  // 2. RIGID LID & BASE BOX
  if (algorithm === 'rigid_lid_base') {
    const lidH = Math.max(12, Math.round(H * 0.55));
    const baseBlankW = L + 2 * H + 30;
    const baseBlankH = W + 2 * H + 30;
    const lidBlankW = L + 6 + 2 * lidH + 24;
    const lidBlankH = W + 6 + 2 * lidH + 24;
    const flatW = Math.round(baseBlankW + lidBlankW + 20);
    const flatH = Math.round(Math.max(baseBlankH, lidBlankH));
    const areaCm2 = (baseBlankW * baseBlankH + lidBlankW * lidBlankH) / 100;
    const areaM2 = areaCm2 / 10000;

    const scale = Math.min(250 / baseBlankW, 225 / baseBlankH);
    const lPx = Math.round(L * scale);
    const wPx = Math.round(W * scale);
    const hPx = Math.max(16, Math.round(H * scale));
    const lidHPx = Math.max(12, Math.round(lidH * scale));
    const cx1 = 185;
    const cy = 228;
    const cx2 = 495;

    const svgMarkup = `${svgDefsAndHeader(
      `MPM CAD · ${titleBase}`,
      `BOX SPEC: L ${L} × W ${W} × H ${H} mm | LID FIT (+3mm) | COMBINED BLANK: ${flatW} × ${flatH} mm`
    )}
  <!-- Base Die-Cut Blank -->
  <g transform="translate(${cx1}, ${cy})">
    <rect x="${-lPx / 2 - hPx - 5}" y="${-wPx / 2 - hPx - 5}" width="${lPx + 2 * hPx + 10}" height="${wPx + 2 * hPx + 10}" fill="none" stroke="#10B981" stroke-width="1" stroke-dasharray="3 3"/>
    <!-- Outer Cut Silhouette -->
    <path d="M ${-lPx / 2} ${-wPx / 2 - hPx} H ${lPx / 2} V ${-wPx / 2} H ${lPx / 2 + hPx} V ${wPx / 2} H ${lPx / 2} V ${wPx / 2 + hPx} H ${-lPx / 2} V ${wPx / 2} H ${-lPx / 2 - hPx} V ${-wPx / 2} H ${-lPx / 2} Z" fill="rgba(239,68,68,0.05)" stroke="#EF4444" stroke-width="2"/>
    <!-- 90° V-Groove Crease Box -->
    <rect x="${-lPx / 2}" y="${-wPx / 2}" width="${lPx}" height="${wPx}" fill="rgba(6,182,212,0.07)" stroke="#06B6D4" stroke-width="1.6" stroke-dasharray="5 3"/>
    <text x="0" y="2" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" font-weight="700" fill="#FFFFFF">BASE</text>
    <text x="0" y="15" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" fill="#DFBD69">${L}×${W}mm</text>
    ${dimArrow(-lPx / 2 - hPx, wPx / 2 + hPx + 18, lPx / 2 + hPx, wPx / 2 + hPx + 18, `L+2H = ${L + 2 * H} mm`, 0, 13)}
  </g>
  <!-- Lid Die-Cut Blank -->
  <g transform="translate(${cx2}, ${cy})">
    <rect x="${-(lPx + 6) / 2 - lidHPx - 5}" y="${-(wPx + 6) / 2 - lidHPx - 5}" width="${lPx + 6 + 2 * lidHPx + 10}" height="${wPx + 6 + 2 * lidHPx + 10}" fill="none" stroke="#10B981" stroke-width="1" stroke-dasharray="3 3"/>
    <path d="M ${-(lPx + 6) / 2} ${-(wPx + 6) / 2 - lidHPx} H ${(lPx + 6) / 2} V ${-(wPx + 6) / 2} H ${(lPx + 6) / 2 + lidHPx} V ${(wPx + 6) / 2} H ${(lPx + 6) / 2} V ${(wPx + 6) / 2 + lidHPx} H ${-(lPx + 6) / 2} V ${(wPx + 6) / 2} H ${-(lPx + 6) / 2 - lidHPx} V ${-(wPx + 6) / 2} H ${-(lPx + 6) / 2} Z" fill="rgba(239,68,68,0.05)" stroke="#EF4444" stroke-width="2"/>
    <rect x="${-(lPx + 6) / 2}" y="${-(wPx + 6) / 2}" width="${lPx + 6}" height="${wPx + 6}" fill="rgba(6,182,212,0.07)" stroke="#06B6D4" stroke-width="1.6" stroke-dasharray="5 3"/>
    <text x="0" y="2" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" font-weight="700" fill="#FFFFFF">LID (+3mm)</text>
    <text x="0" y="15" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" fill="#67E8F9">WALL ${lidH}mm</text>
    ${dimArrow(-(lPx + 6) / 2 - lidHPx, (wPx + 6) / 2 + lidHPx + 18, (lPx + 6) / 2 + lidHPx, (wPx + 6) / 2 + lidHPx + 18, `LID BLANK ${L + 3 + 2 * lidH} mm`, 0, 13)}
  </g>
${svgFooterLegend(areaCm2, areaM2)}`;

    return {
      algorithm,
      svgMarkup,
      flatBlankWidthMm: flatW,
      flatBlankHeightMm: flatH,
      totalAreaCm2: Number(areaCm2.toFixed(1)),
      totalAreaM2: Number(areaM2.toFixed(4)),
      dimensionsLabel: `${L} × ${W} × ${H} mm`,
      isCylinder: false,
    };
  }

  // 3. DRAWER SLIDE BOX (Outer Sleeve + Inner Tray)
  if (algorithm === 'drawer_slide') {
    const sleeveW = 2 * W + 2 * H + 18;
    const sleeveH = L + 4;
    const trayBlankW = W + 2 * H + 16;
    const trayBlankH = L + 2 * H + 16;
    const flatW = Math.round(sleeveW + trayBlankW + 18);
    const flatH = Math.round(Math.max(sleeveH, trayBlankH));
    const areaCm2 = (sleeveW * sleeveH + trayBlankW * trayBlankH) / 100;
    const areaM2 = areaCm2 / 10000;

    const scale = Math.min(255 / sleeveW, 230 / trayBlankH);
    const lPx = Math.round(L * scale);
    const wPx = Math.round(W * scale);
    const hPx = Math.max(14, Math.round(H * scale));
    const gluePx = 12;

    const sX = 58;
    const sY = Math.round((420 - lPx) / 2);
    const sp1 = sX;
    const sp2 = sp1 + hPx;
    const sp3 = sp2 + wPx;
    const sp4 = sp3 + hPx;
    const sp5 = sp4 + wPx;
    const sp6 = sp5 + gluePx;

    const tCx = 505;
    const tCy = 215;

    const svgMarkup = `${svgDefsAndHeader(
      `MPM CAD · ${titleBase}`,
      `SLIDE DRAWER: L ${L} × W ${W} × H ${H} mm | OUTER SLEEVE + INNER TRAY | BLANK: ${flatW} × ${flatH} mm`
    )}
  <!-- Outer Protective Sleeve -->
  <rect x="${sp1 - 5}" y="${sY - 5}" width="${sp6 - sp1 + 10}" height="${lPx + 10}" fill="none" stroke="#10B981" stroke-width="1" stroke-dasharray="3 3"/>
  <rect x="${sp1}" y="${sY}" width="${sp6 - sp1}" height="${lPx}" fill="rgba(239,68,68,0.05)" stroke="#EF4444" stroke-width="2"/>
  <line x1="${sp2}" y1="${sY}" x2="${sp2}" y2="${sY + lPx}" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="5 3"/>
  <line x1="${sp3}" y1="${sY}" x2="${sp3}" y2="${sY + lPx}" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="5 3"/>
  <line x1="${sp4}" y1="${sY}" x2="${sp4}" y2="${sY + lPx}" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="5 3"/>
  <line x1="${sp5}" y1="${sY}" x2="${sp5}" y2="${sY + lPx}" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="5 3"/>
  <!-- Dual CR Push Detent Cutouts -->
  <rect x="${sp1 + hPx * 0.25}" y="${sY + lPx * 0.32}" width="${hPx * 0.5}" height="${lPx * 0.16}" rx="3" fill="#0B0D0E" stroke="#EF4444" stroke-width="1.5"/>
  <rect x="${sp3 + hPx * 0.25}" y="${sY + lPx * 0.32}" width="${hPx * 0.5}" height="${lPx * 0.16}" rx="3" fill="#0B0D0E" stroke="#EF4444" stroke-width="1.5"/>
  <text x="${sp2 + wPx / 2}" y="${sY + lPx / 2}" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" font-weight="700" fill="#FFFFFF">SLEEVE TOP</text>
  <text x="${sp2 + wPx / 2}" y="${sY + lPx / 2 + 13}" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" fill="#DFBD69">${W}×${L}mm</text>
  ${dimArrow(sp1, sY - 16, sp5, sY - 16, `SLEEVE WRAP ${2 * (W + H)} mm`, 0, -6)}
  ${dimArrow(sp1 - 18, sY, sp1 - 18, sY + lPx, `L ${L} mm`, 0, 4)}

  <!-- Inner Sliding Tray -->
  <g transform="translate(${tCx}, ${tCy})">
    <rect x="${-wPx / 2 - hPx - 5}" y="${-lPx / 2 - hPx - 5}" width="${wPx + 2 * hPx + 10}" height="${lPx + 2 * hPx + 10}" fill="none" stroke="#10B981" stroke-width="1" stroke-dasharray="3 3"/>
    <path d="M ${-wPx / 2} ${-lPx / 2 - hPx} H ${wPx / 2} V ${-lPx / 2} H ${wPx / 2 + hPx} V ${lPx / 2} H ${wPx / 2} V ${lPx / 2 + hPx} H ${-wPx / 2} V ${lPx / 2} H ${-wPx / 2 - hPx} V ${-lPx / 2} H ${-wPx / 2} Z" fill="rgba(239,68,68,0.05)" stroke="#EF4444" stroke-width="2"/>
    <rect x="${-wPx / 2}" y="${-lPx / 2}" width="${wPx}" height="${lPx}" fill="rgba(6,182,212,0.07)" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="5 3"/>
    <text x="0" y="2" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" font-weight="700" fill="#FFFFFF">INNER TRAY</text>
    <text x="0" y="14" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" fill="#67E8F9">WALL ${H}mm</text>
    ${dimArrow(-wPx / 2, lPx / 2 + hPx + 18, wPx / 2, lPx / 2 + hPx + 18, `W ${W} mm`, 0, 12)}
  </g>
${svgFooterLegend(areaCm2, areaM2)}`;

    return {
      algorithm,
      svgMarkup,
      flatBlankWidthMm: flatW,
      flatBlankHeightMm: flatH,
      totalAreaCm2: Number(areaCm2.toFixed(1)),
      totalAreaM2: Number(areaM2.toFixed(4)),
      dimensionsLabel: `${L} × ${W} × ${H} mm`,
      isCylinder: false,
    };
  }

  // 4. CUSTOM SVG PLACEHOLDER ENGINE ({{L}}, {{W}}, {{H}}, {{D}}, {{CIRC}}, {{AREA_CM2}})
  const flatBlankW = Math.round(2 * L + 2 * W + 16);
  const flatBlankH = Math.round(H + 2 * W + 28);
  const defaultAreaCm2 = (flatBlankW * flatBlankH) / 100;
  const defaultAreaM2 = defaultAreaCm2 / 10000;

  if (algorithm === 'custom_svg' && template?.customSvgTemplate?.trim()) {
    const baseDims = resolveTemplateDimensions(template);
    const baseL = baseDims.length.default;
    const baseW = baseDims.width.default;
    const baseH = baseDims.height.default;
    const baseBlankW = Math.max(20, 2 * baseL + 2 * baseW + 16);
    const baseBlankH = Math.max(20, baseH + 2 * baseW + 28);
    const scaleX = Number(Math.min(1.32, Math.max(0.68, flatBlankW / baseBlankW)).toFixed(3));
    const scaleY = Number(Math.min(1.32, Math.max(0.68, flatBlankH / baseBlankH)).toFixed(3));
    const scaleUniform = Number(Math.min(scaleX, scaleY).toFixed(3));

    const vars: Record<string, number> = {
      L,
      W,
      H,
      D: L,
      CIRC: Math.round(Math.PI * L * 10) / 10,
      AREA_CM2: Number(defaultAreaCm2.toFixed(1)),
      BLANK_W: flatBlankW,
      BLANK_H: flatBlankH,
      SCALE_X: scaleX,
      SCALE_Y: scaleY,
      SCALE_UNIFORM: scaleUniform,
    };
    const rendered = sanitizeCustomSvg(template.customSvgTemplate).replace(
      /\{\{([^}]+)\}\}/g,
      (_full, token) => evalSimpleExpression(String(token), vars)
    );
    return {
      algorithm,
      svgMarkup: rendered,
      flatBlankWidthMm: flatBlankW,
      flatBlankHeightMm: flatBlankH,
      totalAreaCm2: Number(defaultAreaCm2.toFixed(1)),
      totalAreaM2: Number(defaultAreaM2.toFixed(4)),
      dimensionsLabel: `${L} × ${W} × ${H} mm`,
      isCylinder: false,
    };
  }

  // 5. FOLDING TUCK-END BOX (Default Parametric Rectangular Algorithm)
  const scale = Math.min(510 / flatBlankW, 260 / flatBlankH);
  const lPx = Math.round(L * scale);
  const wPx = Math.round(W * scale);
  const hPx = Math.round(H * scale);
  const gluePx = Math.max(10, Math.round(14 * scale));
  const flapPx = Math.max(14, Math.round(W * 0.85 * scale));
  const dustPx = Math.max(10, Math.round(W * 0.65 * scale));

  const originX = Math.round((680 - (2 * lPx + 2 * wPx + gluePx)) / 2) + 8;
  const originY = Math.round((420 - (hPx + 2 * flapPx)) / 2) + 8;

  const p1 = originX;
  const p2 = p1 + wPx;
  const p3 = p2 + lPx;
  const p4 = p3 + wPx;
  const p5 = p4 + lPx;
  const p6 = p5 + gluePx;

  const svgMarkup = `${svgDefsAndHeader(
    `MPM CAD · ${titleBase}`,
    `FOLDING CARTON: L ${L} × W ${W} × H ${H} mm | FLAT BLANK: ${flatBlankW} × ${flatBlankH} mm | TOL: ±0.12 mm`
  )}
  <!-- 3mm Bleed Box -->
  <rect x="${p1 - 6}" y="${originY - flapPx - 6}" width="${p6 - p1 + 12}" height="${hPx + 2 * flapPx + 12}" fill="none" stroke="#10B981" stroke-width="1" stroke-dasharray="3 3"/>

  <!-- Dust Flaps (Top & Bottom Side Wings) -->
  <rect x="${p1}" y="${originY - dustPx}" width="${wPx}" height="${dustPx}" fill="rgba(239,68,68,0.04)" stroke="#EF4444" stroke-width="1.6"/>
  <rect x="${p3}" y="${originY - dustPx}" width="${wPx}" height="${dustPx}" fill="rgba(239,68,68,0.04)" stroke="#EF4444" stroke-width="1.6"/>
  <rect x="${p1}" y="${originY + hPx}" width="${wPx}" height="${dustPx}" fill="rgba(239,68,68,0.04)" stroke="#EF4444" stroke-width="1.6"/>
  <rect x="${p3}" y="${originY + hPx}" width="${wPx}" height="${dustPx}" fill="rgba(239,68,68,0.04)" stroke="#EF4444" stroke-width="1.6"/>

  <!-- Reverse Tuck Flaps + Thumb Notch -->
  <path d="M ${p2} ${originY} V ${originY - flapPx + 5} Q ${p2} ${originY - flapPx} ${p2 + 8} ${originY - flapPx} H ${p3 - 8} Q ${p3} ${originY - flapPx} ${p3} ${originY - flapPx + 5} V ${originY}" fill="rgba(239,68,68,0.06)" stroke="#EF4444" stroke-width="1.8"/>
  <path d="M ${p4} ${originY + hPx} V ${originY + hPx + flapPx - 5} Q ${p4} ${originY + hPx + flapPx} ${p4 + 8} ${originY + hPx + flapPx} H ${p5 - 8} Q ${p5} ${originY + hPx + flapPx} ${p5} ${originY + hPx + flapPx - 5} V ${originY + hPx}" fill="rgba(239,68,68,0.06)" stroke="#EF4444" stroke-width="1.8"/>

  <!-- Main 4-Panel Outer Cut -->
  <rect x="${p1}" y="${originY}" width="${p5 - p1}" height="${hPx}" fill="rgba(239,68,68,0.04)" stroke="#EF4444" stroke-width="2"/>
  <polygon points="${p5},${originY + 5} ${p6},${originY + 11} ${p6},${originY + hPx - 11} ${p5},${originY + hPx - 5}" fill="rgba(245,158,11,0.1)" stroke="#EF4444" stroke-width="1.6"/>

  <!-- Crease Fold Lines (Cyan Dashed) -->
  <line x1="${p2}" y1="${originY}" x2="${p2}" y2="${originY + hPx}" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="5 3"/>
  <line x1="${p3}" y1="${originY}" x2="${p3}" y2="${originY + hPx}" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="5 3"/>
  <line x1="${p4}" y1="${originY}" x2="${p4}" y2="${originY + hPx}" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="5 3"/>
  <line x1="${p5}" y1="${originY}" x2="${p5}" y2="${originY + hPx}" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="5 3"/>
  <line x1="${p1}" y1="${originY}" x2="${p5}" y2="${originY}" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="5 3"/>
  <line x1="${p1}" y1="${originY + hPx}" x2="${p5}" y2="${originY + hPx}" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="5 3"/>

  <!-- Panel Callouts -->
  <g font-family="Inter, sans-serif" font-size="9.5" fill="#E2E8F0" text-anchor="middle">
    <text x="${p2 + lPx / 2}" y="${originY + hPx / 2 - 4}" font-weight="700" fill="#FFFFFF">FRONT</text>
    <text x="${p2 + lPx / 2}" y="${originY + hPx / 2 + 10}" fill="#DFBD69">${L}×${H}</text>
    <text x="${p4 + lPx / 2}" y="${originY + hPx / 2 - 4}" font-weight="700" fill="#FFFFFF">BACK</text>
    <text x="${p4 + lPx / 2}" y="${originY + hPx / 2 + 10}" fill="#94A3B8">${L}×${H}</text>
  </g>

  <!-- Live Dynamic Dimension Arrows -->
  ${dimArrow(p2, originY + hPx + flapPx + 18, p3, originY + hPx + flapPx + 18, `L ${L} mm`, 0, 12)}
  ${dimArrow(p1, originY + hPx + flapPx + 18, p2, originY + hPx + flapPx + 18, `W ${W}`, 0, 12)}
  ${dimArrow(p1 - 22, originY, p1 - 22, originY + hPx, `H ${H} mm`, 0, 4)}
${svgFooterLegend(defaultAreaCm2, defaultAreaM2)}`;

  return {
    algorithm,
    svgMarkup,
    flatBlankWidthMm: flatBlankW,
    flatBlankHeightMm: flatBlankH,
    totalAreaCm2: Number(defaultAreaCm2.toFixed(1)),
    totalAreaM2: Number(defaultAreaM2.toFixed(4)),
    dimensionsLabel: `${L} × ${W} × ${H} mm`,
    isCylinder: false,
  };
}
