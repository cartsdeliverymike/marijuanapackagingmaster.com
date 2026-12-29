import { getResolvedRuntimeSecrets } from './systemSecrets.mjs';

const VIEW_W = 680;
const VIEW_H = 440;
const SAFE_BOX_W = 524;
const SAFE_BOX_H = 284;
const CENTER_X = 340;
const CENTER_Y = 216;

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeSvgMarkup(raw) {
  return String(raw || '')
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '');
}

function wrapInParametricBlueprint({
  innerArtworkMarkup,
  sourceBounds,
  templateName,
}) {
  const srcX = Number.isFinite(sourceBounds.x) ? sourceBounds.x : 0;
  const srcY = Number.isFinite(sourceBounds.y) ? sourceBounds.y : 0;
  const srcW = Math.max(1, Number(sourceBounds.width) || VIEW_W);
  const srcH = Math.max(1, Number(sourceBounds.height) || VIEW_H);

  const fitScale = Math.min(SAFE_BOX_W / srcW, SAFE_BOX_H / srcH);
  const tx = CENTER_X - (srcX + srcW / 2) * fitScale;
  const ty = CENTER_Y - (srcY + srcH / 2) * fitScale;
  const titleLabel = escapeXml((templateName || 'AUTO-GENERATED CAD DIELINE').toUpperCase());

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}" width="${VIEW_W}" height="${VIEW_H}">
  <defs>
    <marker id="cad-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#DFBD69"/>
    </marker>
    <pattern id="cad-grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.035)" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="${VIEW_W}" height="${VIEW_H}" fill="#0B0D0E"/>
  <rect width="${VIEW_W}" height="${VIEW_H}" fill="url(#cad-grid)"/>
  <g font-family="Inter, system-ui, sans-serif">
    <text x="24" y="26" font-size="11.5" font-weight="700" fill="#DFBD69">MPM CAD · ${titleLabel}</text>
    <text x="24" y="43" font-size="10" fill="#94A3B8">PARAMETRIC SPEC: L {{L}} × W {{W}} × H {{H}} mm | FLAT BLANK: {{BLANK_W}} × {{BLANK_H}} mm</text>
  </g>
  <g transform="translate(${CENTER_X}, ${CENTER_Y}) scale({{SCALE_X}}, {{SCALE_Y}}) translate(-${CENTER_X}, -${CENTER_Y})">
    <g transform="translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${fitScale.toFixed(4)})">
${innerArtworkMarkup}
    </g>
  </g>
  <!-- Dynamic Parametric Dimension Arrows -->
  <line x1="92" y1="382" x2="588" y2="382" stroke="#DFBD69" stroke-width="1" marker-start="url(#cad-arrow)" marker-end="url(#cad-arrow)"/>
  <text x="340" y="395" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="700" fill="#DFBD69">L {{L}} × W {{W}} mm · FLAT BLANK {{BLANK_W}} mm</text>
  <line x1="52" y1="78" x2="52" y2="354" stroke="#DFBD69" stroke-width="1" marker-start="url(#cad-arrow)" marker-end="url(#cad-arrow)"/>
  <text x="48" y="220" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="700" fill="#DFBD69" transform="rotate(-90 48 220)">H {{H}} mm</text>
  <g transform="translate(24, ${VIEW_H - 16})" font-family="Inter, system-ui, sans-serif" font-size="9.5" fill="#94A3B8">
    <line x1="0" y1="-3" x2="20" y2="-3" stroke="#EF4444" stroke-width="2"/><text x="25" y="0" fill="#FCA5A5" font-weight="600">CUT LINE</text>
    <line x1="98" y1="-3" x2="118" y2="-3" stroke="#06B6D4" stroke-width="1.6" stroke-dasharray="6 4"/><text x="123" y="0" fill="#67E8F9" font-weight="600">CREASE / FOLD</text>
    <text x="656" y="0" text-anchor="end" fill="#DFBD69" font-weight="700">UNFOLDED AREA: {{AREA_CM2}} cm²</text>
  </g>
</svg>`;
}

// ==================== ENGINE 1: .SVG VECTOR SMART STANDARDIZER ====================

function parseTagAttributes(attrString) {
  const attrs = {};
  const attrRe = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = attrRe.exec(attrString)) !== null) {
    attrs[m[1].toLowerCase()] = m[2] !== undefined ? m[2] : m[3];
  }
  return attrs;
}

function parseStyleDeclarations(styleText) {
  const map = {};
  for (const decl of String(styleText || '').split(';')) {
    const colon = decl.indexOf(':');
    if (colon <= 0) continue;
    const key = decl.slice(0, colon).trim().toLowerCase();
    const val = decl.slice(colon + 1).trim();
    if (key) map[key] = val;
  }
  return map;
}

function extractCssClassStyles(svgText) {
  const classRules = {};
  const styleBlockRe = /<style[\s\S]*?>([\s\S]*?)<\/style>/gi;
  let blockMatch;
  while ((blockMatch = styleBlockRe.exec(svgText)) !== null) {
    const css = blockMatch[1].replace(/\/\*[\s\S]*?\*\//g, '');
    const ruleRe = /([^{}]+)\{([^}]*)\}/g;
    let ruleMatch;
    while ((ruleMatch = ruleRe.exec(css)) !== null) {
      const selectors = ruleMatch[1].split(',');
      const decls = parseStyleDeclarations(ruleMatch[2]);
      for (const sel of selectors) {
        const clsMatch = sel.trim().match(/^\.([a-zA-Z0-9_-]+)$/);
        if (clsMatch) {
          classRules[clsMatch[1]] = { ...(classRules[clsMatch[1]] || {}), ...decls };
        }
      }
    }
  }
  return classRules;
}

function parseColorRgb(colorStr) {
  const c = String(colorStr || '').trim().toLowerCase();
  if (!c || c === 'none' || c === 'transparent') return null;
  if (c.startsWith('#')) {
    let hex = c.slice(1);
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    if (hex.length === 6 && /^[0-9a-f]{6}$/i.test(hex)) {
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
      };
    }
  }
  const rgbMatch = c.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgbMatch) {
    return {
      r: Number(rgbMatch[1]),
      g: Number(rgbMatch[2]),
      b: Number(rgbMatch[3]),
    };
  }
  const named = {
    cyan: { r: 0, g: 255, b: 255 },
    aqua: { r: 0, g: 255, b: 255 },
    blue: { r: 0, g: 0, b: 255 },
    green: { r: 0, g: 128, b: 0 },
    lime: { r: 0, g: 255, b: 0 },
    teal: { r: 0, g: 128, b: 128 },
    red: { r: 255, g: 0, b: 0 },
    black: { r: 0, g: 0, b: 0 },
    white: { r: 255, g: 255, b: 255 },
  };
  return named[c] || null;
}

function isCreaseLine({ attrs, resolvedStyle }) {
  const dash = String(resolvedStyle['stroke-dasharray'] || attrs['stroke-dasharray'] || '')
    .trim()
    .toLowerCase();
  if (dash && dash !== 'none' && dash !== '0') {
    return true;
  }

  const semanticName = `${attrs.class || ''} ${attrs.id || ''} ${attrs['data-name'] || ''}`;
  if (/(crease|fold|score|perf|bend|dash|inner|dot|折|压痕)/i.test(semanticName)) {
    return true;
  }

  const strokeVal = String(resolvedStyle.stroke || attrs.stroke || '').trim().toLowerCase();
  if (/(cyan|aqua|blue|green|teal|emerald|sky)/i.test(strokeVal)) {
    return true;
  }
  const rgb = parseColorRgb(strokeVal);
  if (rgb && (rgb.b > rgb.r + 35 || rgb.g > rgb.r + 35)) {
    return true;
  }
  return false;
}

function isBackgroundCanvasRect(attrs, resolvedStyle, vbW, vbH) {
  const wStr = String(attrs.width || '').trim();
  const hStr = String(attrs.height || '').trim();
  const fullPercent = wStr === '100%' && hStr === '100%';
  const wNum = parseFloat(wStr);
  const hNum = parseFloat(hStr);
  const fullPixels =
    Number.isFinite(wNum) &&
    Number.isFinite(hNum) &&
    wNum >= vbW * 0.9 &&
    hNum >= vbH * 0.9;

  if (!fullPercent && !fullPixels) return false;

  const stroke = String(resolvedStyle.stroke || attrs.stroke || 'none').trim().toLowerCase();
  const fill = String(resolvedStyle.fill || attrs.fill || '').trim().toLowerCase();
  if (stroke === 'none' || !stroke) return true;
  const fillRgb = parseColorRgb(fill);
  if (
    fillRgb &&
    ((fillRgb.r > 240 && fillRgb.g > 240 && fillRgb.b > 240) ||
      (fillRgb.r < 25 && fillRgb.g < 25 && fillRgb.b < 25))
  ) {
    return true;
  }
  return false;
}

const GEOMETRY_ATTRS = {
  path: ['d'],
  rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
  line: ['x1', 'y1', 'x2', 'y2'],
  polyline: ['points'],
  polygon: ['points'],
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
};

function standardizeSvgToParametric(svgRaw, templateName) {
  const cleanedRaw = sanitizeSvgMarkup(svgRaw);
  const classRules = extractCssClassStyles(cleanedRaw);

  const svgTagMatch = cleanedRaw.match(/<svg\b([^>]*)>/i);
  if (!svgTagMatch) {
    const err = new Error('Invalid SVG file: missing root <svg> tag.');
    err.statusCode = 400;
    throw err;
  }

  const rootAttrs = parseTagAttributes(svgTagMatch[1]);
  let vbX = 0;
  let vbY = 0;
  let vbW = parseFloat(String(rootAttrs.width || '').replace(/[^\d.-]/g, '')) || VIEW_W;
  let vbH = parseFloat(String(rootAttrs.height || '').replace(/[^\d.-]/g, '')) || VIEW_H;

  if (rootAttrs.viewbox) {
    const parts = rootAttrs.viewbox
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (parts.length === 4 && parts.every(Number.isFinite)) {
      [vbX, vbY, vbW, vbH] = parts;
    }
  }

  const body = cleanedRaw
    .replace(/^[\s\S]*?<svg\b[^>]*>/i, '')
    .replace(/<\/svg>[\s\S]*$/i, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<defs[\s\S]*?>[\s\S]*?<\/defs>/gi, '')
    .replace(/<metadata[\s\S]*?>[\s\S]*?<\/metadata>/gi, '')
    .replace(/<title[\s\S]*?>[\s\S]*?<\/title>/gi, '')
    .replace(/<desc[\s\S]*?>[\s\S]*?<\/desc>/gi, '')
    .replace(/<text[\s\S]*?>[\s\S]*?<\/text>/gi, '');

  const outTokens = [];
  let cutLines = 0;
  let creaseLines = 0;
  const gStack = [];

  const tagRe = /<(\/?)([a-zA-Z0-9:_-]+)([^>]*)(\/?)>/g;
  let match;
  while ((match = tagRe.exec(body)) !== null) {
    const isClosing = match[1] === '/';
    const tag = match[2].toLowerCase();
    const rawAttrStr = match[3] || '';
    const isSelfClosing = match[4] === '/' || /\/\s*$/.test(rawAttrStr);

    if (tag === 'g') {
      if (isClosing) {
        if (gStack.length > 0) {
          gStack.pop();
          outTokens.push('      </g>');
        }
        continue;
      }
      const attrs = parseTagAttributes(rawAttrStr);
      const clsNames = String(attrs.class || '').split(/\s+/).filter(Boolean);
      let inheritedStyle = {};
      for (const cls of clsNames) {
        if (classRules[cls]) inheritedStyle = { ...inheritedStyle, ...classRules[cls] };
      }
      if (attrs.style) {
        inheritedStyle = { ...inheritedStyle, ...parseStyleDeclarations(attrs.style) };
      }
      const groupSemantic = isCreaseLine({ attrs, resolvedStyle: inheritedStyle });
      gStack.push({ isCreaseGroup: groupSemantic });
      const transformAttr = attrs.transform ? ` transform="${escapeXml(attrs.transform)}"` : '';
      outTokens.push(`      <g${transformAttr}>`);
      if (isSelfClosing) {
        gStack.pop();
        outTokens.push('      </g>');
      }
      continue;
    }

    if (isClosing || !(tag in GEOMETRY_ATTRS)) continue;

    const attrs = parseTagAttributes(rawAttrStr);
    const clsNames = String(attrs.class || '').split(/\s+/).filter(Boolean);
    let resolvedStyle = {};
    for (const cls of clsNames) {
      if (classRules[cls]) resolvedStyle = { ...resolvedStyle, ...classRules[cls] };
    }
    if (attrs.style) {
      resolvedStyle = { ...resolvedStyle, ...parseStyleDeclarations(attrs.style) };
    }

    if (tag === 'rect' && isBackgroundCanvasRect(attrs, resolvedStyle, vbW, vbH)) {
      continue;
    }

    const geomPairs = [];
    for (const key of GEOMETRY_ATTRS[tag]) {
      if (attrs[key] !== undefined && attrs[key] !== '') {
        geomPairs.push(`${key}="${escapeXml(attrs[key])}"`);
      }
    }
    if (geomPairs.length === 0) continue;
    if (attrs.transform) {
      geomPairs.push(`transform="${escapeXml(attrs.transform)}"`);
    }

    const parentCrease = gStack.some((g) => g.isCreaseGroup);
    const crease = parentCrease || isCreaseLine({ attrs, resolvedStyle });
    if (crease) {
      creaseLines += 1;
      outTokens.push(
        `        <${tag} ${geomPairs.join(' ')} fill="none" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`
      );
    } else {
      cutLines += 1;
      outTokens.push(
        `        <${tag} ${geomPairs.join(' ')} fill="none" stroke="#EF4444" stroke-width="2" vector-effect="non-scaling-stroke"/>`
      );
    }
  }

  while (gStack.length > 0) {
    gStack.pop();
    outTokens.push('      </g>');
  }

  if (cutLines + creaseLines === 0) {
    const err = new Error(
      'No vector dieline paths or shapes (<path>, <rect>, <line>, <polygon>, etc.) were found inside this SVG.'
    );
    err.statusCode = 400;
    throw err;
  }

  const svg = wrapInParametricBlueprint({
    innerArtworkMarkup: outTokens.join('\n'),
    sourceBounds: { x: vbX, y: vbY, width: vbW, height: vbH },
    templateName,
  });

  return {
    svg,
    engine: 'svg_standardizer',
    summary: `Standardized ${cutLines} cut path(s) (#EF4444) and ${creaseLines} crease/fold path(s) (#06B6D4) into dynamic {{L}}/{{W}}/{{H}} blueprint.`,
    stats: { cutLines, creaseLines },
  };
}

// ==================== ENGINE 2: .DXF ASCII CAD PARSER ====================

function isDxfCrease({ layer = '', linetype = '', color = 0 }) {
  if (/(crease|fold|score|perf|bend|dash|inner|折|压痕)/i.test(`${layer} ${linetype}`)) {
    return true;
  }
  if (/^(dashed|hidden|center|dot|acad_iso)/i.test(linetype)) {
    return true;
  }
  // AutoCAD ACI: 3 = green, 4 = cyan, 5 = blue
  return color === 3 || color === 4 || color === 5;
}

function convertDxfToParametricSvg(dxfText, templateName) {
  const lines = String(dxfText || '').split(/\r?\n/);
  const pairs = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = Number(lines[i].trim());
    const value = lines[i + 1].trim();
    if (Number.isFinite(code)) pairs.push([code, value]);
  }

  const entities = [];
  let inEntities = false;
  let current = null;
  let pendingVertex = null;

  const flushVertex = () => {
    if (current && current.type === 'LWPOLYLINE' && pendingVertex && pendingVertex.x !== undefined && pendingVertex.y !== undefined) {
      current.vertices.push({ x: pendingVertex.x, y: pendingVertex.y });
    }
    pendingVertex = null;
  };

  const flushEntity = () => {
    flushVertex();
    if (current) entities.push(current);
    current = null;
  };

  for (let i = 0; i < pairs.length; i++) {
    const [code, val] = pairs[i];
    if (code === 2 && val.toUpperCase() === 'ENTITIES') {
      inEntities = true;
      continue;
    }
    if (inEntities && code === 0 && val.toUpperCase() === 'ENDSEC') {
      flushEntity();
      break;
    }
    if (!inEntities) continue;

    if (code === 0) {
      flushEntity();
      const kind = val.toUpperCase();
      if (['LINE', 'LWPOLYLINE', 'CIRCLE', 'ARC'].includes(kind)) {
        current = {
          type: kind,
          layer: '',
          linetype: '',
          color: 0,
          vertices: [],
          flags: 0,
        };
      }
      continue;
    }
    if (!current) continue;

    if (code === 8) current.layer = val;
    else if (code === 6) current.linetype = val;
    else if (code === 62) current.color = Number(val) || 0;
    else if (code === 70) current.flags = Number(val) || 0;
    else if (current.type === 'LINE') {
      if (code === 10) current.x1 = Number(val);
      else if (code === 20) current.y1 = Number(val);
      else if (code === 11) current.x2 = Number(val);
      else if (code === 21) current.y2 = Number(val);
    } else if (current.type === 'LWPOLYLINE') {
      if (code === 10) {
        flushVertex();
        pendingVertex = { x: Number(val) };
      } else if (code === 20) {
        if (!pendingVertex) pendingVertex = {};
        pendingVertex.y = Number(val);
      }
    } else if (current.type === 'CIRCLE' || current.type === 'ARC') {
      if (code === 10) current.cx = Number(val);
      else if (code === 20) current.cy = Number(val);
      else if (code === 40) current.r = Number(val);
      else if (code === 50) current.startAngle = Number(val);
      else if (code === 51) current.endAngle = Number(val);
    }
  }
  flushEntity();

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const expandBounds = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  };

  const elements = [];
  let cutLines = 0;
  let creaseLines = 0;

  for (const ent of entities) {
    const crease = isDxfCrease(ent);
    const strokeAttrs = crease
      ? 'fill="none" stroke="#06B6D4" stroke-width="1.5" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"'
      : 'fill="none" stroke="#EF4444" stroke-width="2" vector-effect="non-scaling-stroke"';

    if (
      ent.type === 'LINE' &&
      [ent.x1, ent.y1, ent.x2, ent.y2].every(Number.isFinite)
    ) {
      const y1 = -ent.y1;
      const y2 = -ent.y2;
      expandBounds(ent.x1, y1);
      expandBounds(ent.x2, y2);
      elements.push(
        `      <line x1="${ent.x1.toFixed(3)}" y1="${y1.toFixed(3)}" x2="${ent.x2.toFixed(3)}" y2="${y2.toFixed(3)}" ${strokeAttrs}/>`
      );
      if (crease) creaseLines += 1;
      else cutLines += 1;
    } else if (ent.type === 'LWPOLYLINE' && ent.vertices.length >= 2) {
      const pts = ent.vertices
        .filter((v) => Number.isFinite(v.x) && Number.isFinite(v.y))
        .map((v) => {
          const sy = -v.y;
          expandBounds(v.x, sy);
          return `${v.x.toFixed(3)},${sy.toFixed(3)}`;
        });
      if (pts.length >= 2) {
        const tag = (ent.flags & 1) === 1 ? 'polygon' : 'polyline';
        elements.push(`      <${tag} points="${pts.join(' ')}" ${strokeAttrs}/>`);
        if (crease) creaseLines += 1;
        else cutLines += 1;
      }
    } else if (
      ent.type === 'CIRCLE' &&
      [ent.cx, ent.cy, ent.r].every(Number.isFinite) &&
      ent.r > 0
    ) {
      const sy = -ent.cy;
      expandBounds(ent.cx - ent.r, sy - ent.r);
      expandBounds(ent.cx + ent.r, sy + ent.r);
      elements.push(
        `      <circle cx="${ent.cx.toFixed(3)}" cy="${sy.toFixed(3)}" r="${ent.r.toFixed(3)}" ${strokeAttrs}/>`
      );
      if (crease) creaseLines += 1;
      else cutLines += 1;
    } else if (
      ent.type === 'ARC' &&
      [ent.cx, ent.cy, ent.r, ent.startAngle, ent.endAngle].every(Number.isFinite) &&
      ent.r > 0
    ) {
      const a1 = (ent.startAngle * Math.PI) / 180;
      const a2 = (ent.endAngle * Math.PI) / 180;
      const x1 = ent.cx + ent.r * Math.cos(a1);
      const y1 = -(ent.cy + ent.r * Math.sin(a1));
      const x2 = ent.cx + ent.r * Math.cos(a2);
      const y2 = -(ent.cy + ent.r * Math.sin(a2));
      let delta = ent.endAngle - ent.startAngle;
      if (delta <= 0) delta += 360;
      const largeArc = delta > 180 ? 1 : 0;
      expandBounds(x1, y1);
      expandBounds(x2, y2);
      elements.push(
        `      <path d="M ${x1.toFixed(3)} ${y1.toFixed(3)} A ${ent.r.toFixed(3)} ${ent.r.toFixed(3)} 0 ${largeArc} 0 ${x2.toFixed(3)} ${y2.toFixed(3)}" ${strokeAttrs}/>`
      );
      if (crease) creaseLines += 1;
      else cutLines += 1;
    }
  }

  if (elements.length === 0 || !Number.isFinite(minX)) {
    const err = new Error(
      'No supported ASCII DXF entities (LINE, LWPOLYLINE, CIRCLE, ARC) were found in this DXF file. Export as ASCII DXF or SVG.'
    );
    err.statusCode = 400;
    throw err;
  }

  const svg = wrapInParametricBlueprint({
    innerArtworkMarkup: elements.join('\n'),
    sourceBounds: {
      x: minX,
      y: minY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
    },
    templateName,
  });

  return {
    svg,
    engine: 'dxf_parser',
    summary: `Parsed DXF into ${cutLines} cut entities (#EF4444) and ${creaseLines} crease entities (#06B6D4).`,
    stats: { cutLines, creaseLines },
  };
}

// ==================== ENGINE 3: MULTIMODAL AI VISION (PNG/JPG/PDF) ====================

function buildVisionPrompt({ templateName, length, width, height }) {
  return `You are a senior structural CAD packaging dieline engineer.
Inspect this uploaded packaging dieline image/PDF (${templateName || 'Custom Box'}) and reverse-engineer its exact flat unfolded dieline into clean parametric SVG code.

STRICT OUTPUT REQUIREMENTS:
1. Return ONLY raw valid <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 440" width="680" height="440">...</svg> code. No markdown fences, no commentary.
2. Dark background: <rect width="680" height="440" fill="#0B0D0E"/>.
3. Top title & dynamic spec text: include placeholders {{L}}, {{W}}, {{H}}, {{BLANK_W}}, {{BLANK_H}}, {{AREA_CM2}} inside <text> labels (reference baseline L=${length}mm, W=${width}mm, H=${height}mm).
4. Wrap all packaging die-cut & crease vector paths inside:
   <g transform="translate(340, 216) scale({{SCALE_X}}, {{SCALE_Y}}) translate(-340, -216)"> ... </g>
5. Outer cut lines MUST use fill="rgba(239,68,68,0.04)" or fill="none", stroke="#EF4444", stroke-width="2".
6. Internal crease/fold lines MUST use fill="none", stroke="#06B6D4", stroke-width="1.5", stroke-dasharray="6 4".
7. Preserve the exact structural panels, tuck flaps, dust flaps, glue tabs, window cutouts, or inserts visible in the drawing. Do not emit <script> or inline event attributes.`;
}

function normalizeAiReturnedSvg(rawText, templateName) {
  const match = String(rawText || '').match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) {
    const err = new Error('AI Vision model returned a response without a valid <svg> block.');
    err.statusCode = 502;
    throw err;
  }
  let svg = sanitizeSvgMarkup(match[0]);

  const hasPlaceholders =
    svg.includes('{{L}}') &&
    svg.includes('{{W}}') &&
    svg.includes('{{H}}') &&
    svg.includes('{{AREA_CM2}}');

  if (!hasPlaceholders) {
    const titleLabel = escapeXml((templateName || 'AI VISION DIELINE').toUpperCase());
    const overlay = `
  <g font-family="Inter, system-ui, sans-serif">
    <text x="24" y="26" font-size="11.5" font-weight="700" fill="#DFBD69">MPM AI CAD · ${titleLabel}</text>
    <text x="24" y="43" font-size="10" fill="#94A3B8">PARAMETRIC: L {{L}} × W {{W}} × H {{H}} mm | AREA: {{AREA_CM2}} cm²</text>
  </g>
</svg>`;
    svg = svg.replace(/<\/svg>\s*$/i, overlay);
  }
  return svg;
}

async function callGeminiVision({ apiKey, model, base64, mimeType, prompt }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: base64 } },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.15,
        maxOutputTokens: 8192,
      },
    }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = payload?.error?.message || `Gemini API HTTP ${res.status}`;
    const err = new Error(`Gemini Vision error: ${msg}`);
    err.statusCode = 502;
    throw err;
  }
  const text = (payload?.candidates?.[0]?.content?.parts || [])
    .map((p) => p.text || '')
    .join('\n');
  return text;
}

async function callOpenAiVision({ apiKey, model, base64, mimeType, filename, prompt }) {
  const isPdf = mimeType === 'application/pdf';
  const contentParts = [{ type: 'text', text: prompt }];
  if (isPdf) {
    contentParts.push({
      type: 'file',
      file: {
        filename: filename || 'dieline.pdf',
        file_data: `data:application/pdf;base64,${base64}`,
      },
    });
  } else {
    contentParts.push({
      type: 'image_url',
      image_url: {
        url: `data:${mimeType};base64,${base64}`,
        detail: 'high',
      },
    });
  }

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.15,
      max_tokens: 4096,
      messages: [{ role: 'user', content: contentParts }],
    }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = payload?.error?.message || `OpenAI API HTTP ${res.status}`;
    const err = new Error(`OpenAI Vision error: ${msg}`);
    err.statusCode = 502;
    throw err;
  }
  return payload?.choices?.[0]?.message?.content || '';
}

async function generateSvgWithVisionAi({
  buffer,
  mimeType,
  filename,
  templateName,
  length,
  width,
  height,
}) {
  const cfg = await getResolvedRuntimeSecrets();
  if (!cfg.geminiApiKey && !cfg.openaiApiKey) {
    const err = new Error(
      'AI Vision API key is not configured. Configure GEMINI_API_KEY or OPENAI_API_KEY in System & API Settings (/admin/system-settings) or .env.local to convert PNG/JPG/PDF drawings, or upload a .svg / .dxf vector file directly.'
    );
    err.statusCode = 422;
    err.code = 'MISSING_AI_API_KEY';
    throw err;
  }

  const base64 = buffer.toString('base64');
  const prompt = buildVisionPrompt({ templateName, length, width, height });

  let rawResponse = '';
  let engine = 'gemini_vision';

  if (cfg.geminiApiKey) {
    rawResponse = await callGeminiVision({
      apiKey: cfg.geminiApiKey,
      model: cfg.geminiVisionModel,
      base64,
      mimeType,
      prompt,
    });
    engine = 'gemini_vision';
  } else {
    rawResponse = await callOpenAiVision({
      apiKey: cfg.openaiApiKey,
      model: cfg.openaiVisionModel,
      base64,
      mimeType,
      filename,
      prompt,
    });
    engine = 'openai_vision';
  }

  const svg = normalizeAiReturnedSvg(rawResponse, templateName);
  const cutMatches = (svg.match(/#ef4444/gi) || []).length;
  const creaseMatches = (svg.match(/#06b6d4/gi) || []).length;

  return {
    svg,
    engine,
    summary: `Generated parametric SVG via ${engine === 'gemini_vision' ? 'Gemini AI Vision' : 'OpenAI Vision'} with {{L}}/{{W}}/{{H}}/{{AREA_CM2}} placeholders.`,
    stats: { cutLines: cutMatches, creaseLines: creaseMatches },
  };
}

// ==================== UNIFIED ENTRYPOINT ====================

export async function generateParametricSvgFromUpload({
  buffer,
  filename = 'dieline',
  contentType = '',
  templateName = '',
  length = 80,
  width = 45,
  height = 120,
}) {
  const lowerName = String(filename || '').toLowerCase();
  const mime = String(contentType || '').toLowerCase();

  if (!buffer || !buffer.length) {
    const err = new Error('Uploaded file is empty.');
    err.statusCode = 400;
    throw err;
  }

  // 1. Vector .SVG
  if (lowerName.endsWith('.svg') || mime.includes('image/svg')) {
    return standardizeSvgToParametric(buffer.toString('utf8'), templateName || filename);
  }

  // 2. Vector .DXF
  if (lowerName.endsWith('.dxf') || mime.includes('dxf')) {
    return convertDxfToParametricSvg(buffer.toString('utf8'), templateName || filename);
  }

  // 3. Raster Image / PDF -> Multimodal AI Vision
  const isPng = lowerName.endsWith('.png') || mime === 'image/png';
  const isJpg = lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg') || mime === 'image/jpeg';
  const isWebp = lowerName.endsWith('.webp') || mime === 'image/webp';
  const isPdf = lowerName.endsWith('.pdf') || mime === 'application/pdf';

  if (isPng || isJpg || isWebp || isPdf) {
    const resolvedMime = isPdf
      ? 'application/pdf'
      : isPng
      ? 'image/png'
      : isWebp
      ? 'image/webp'
      : 'image/jpeg';
    return generateSvgWithVisionAi({
      buffer,
      mimeType: resolvedMime,
      filename,
      templateName,
      length,
      width,
      height,
    });
  }

  const err = new Error(
    'Unsupported dieline file format. Please upload .svg, .dxf, .png, .jpg, .webp, or .pdf.'
  );
  err.statusCode = 400;
  throw err;
}
