export type TextureFitMode = 'full_wrap' | 'center_logo';
export type SpotFoilType = 'none' | 'gold' | 'silver';
export type EmbossMode = 'none' | 'emboss' | 'deboss';
export type InteriorLiningId = 'white_sbs' | 'natural_kraft' | 'printed_interior';
export type InsertTrayType = 'none' | 'eva_preroll' | 'eva_dropper' | 'molded_pulp';
export type StudioEnvironmentId = 'soft_studio' | 'boutique_warm' | 'natural_daylight';
export type CameraPresetId = 'hero' | 'front' | 'top' | 'macro';
export type CanvasBackdropId = 'cyclorama' | 'pure_white' | 'warm_paper' | 'dark_studio';

export interface SpecialtyFinishConfig {
  spotFoil: SpotFoilType;
  spotUv: boolean;
  embossMode: EmbossMode;
  autoDetectHighlights: boolean;
}

export interface ArtworkAnalysisResult {
  width: number;
  height: number;
  aspectRatio: number;
  hasTransparency: boolean;
  transparentRatio: number;
  recommendedMode: TextureFitMode;
  reason: string;
}

export type MockupBaseColorId = 'obsidian' | 'white' | 'kraft' | 'emerald';
export type MockupFinishId = 'matte' | 'glossy' | 'kraft' | 'gold_foil';
export type MockupArtworkPresetId =
  | 'emerald-gold-reserve'
  | 'minimalist-apothecary'
  | 'holographic-prism'
  | 'matte-noir-copper'
  | 'botanical-craft-hemp'
  | 'custom'
  | 'none';

export interface BaseColorPreset {
  id: MockupBaseColorId;
  label: string;
  hex: string;
}

export interface FinishPreset {
  id: MockupFinishId;
  label: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
}

export interface ArtworkPresetOption {
  id: Exclude<MockupArtworkPresetId, 'custom'>;
  label: string;
  tagline: string;
  dataUrl: string;
  recommendedBaseColor: MockupBaseColorId;
  recommendedFinish: MockupFinishId;
}

export const BASE_COLOR_PRESETS: BaseColorPreset[] = [
  { id: 'obsidian', label: 'Matte Black', hex: '#14171A' },
  { id: 'white', label: 'Pure White', hex: '#F4F4F0' },
  { id: 'kraft', label: 'Natural Kraft', hex: '#C4A47C' },
  { id: 'emerald', label: 'Deep Emerald', hex: '#0F241D' },
];

export const FINISH_PRESETS: FinishPreset[] = [
  {
    id: 'matte',
    label: 'Matte',
    roughness: 0.78,
    metalness: 0.04,
    clearcoat: 0.05,
    clearcoatRoughness: 0.85,
  },
  {
    id: 'glossy',
    label: 'Glossy',
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 0.94,
    clearcoatRoughness: 0.07,
  },
  {
    id: 'kraft',
    label: 'Kraft',
    roughness: 0.92,
    metalness: 0.02,
    clearcoat: 0.0,
    clearcoatRoughness: 1.0,
  },
  {
    id: 'gold_foil',
    label: 'Gold Foil Accent',
    roughness: 0.22,
    metalness: 0.86,
    clearcoat: 0.58,
    clearcoatRoughness: 0.16,
  },
];

// 1. Emerald Gold Reserve (Deep Forest + Champagne Gold Botanical Gift Reserve)
const EMERALD_GOLD_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs>
    <linearGradient id="egGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F6E5AD"/>
      <stop offset="50%" stop-color="#C5A059"/>
      <stop offset="100%" stop-color="#8C6A28"/>
    </linearGradient>
  </defs>
  <rect x="20" y="20" width="560" height="560" rx="18" fill="#0F241D"/>
  <rect x="40" y="40" width="520" height="520" rx="12" fill="none" stroke="url(#egGold)" stroke-width="4"/>
  <rect x="56" y="56" width="488" height="488" rx="8" fill="none" stroke="rgba(197,160,89,0.45)" stroke-width="1.5"/>
  <circle cx="300" cy="186" r="56" fill="none" stroke="url(#egGold)" stroke-width="3"/>
  <path d="M300 140 C320 174 320 206 300 232 C280 206 280 174 300 140 Z" fill="url(#egGold)"/>
  <path d="M266 174 C290 180 296 198 300 218 C278 210 270 194 266 174 Z" fill="rgba(223,194,124,0.78)"/>
  <path d="M334 174 C310 180 304 198 300 218 C322 210 330 194 334 174 Z" fill="rgba(223,194,124,0.78)"/>
  <text x="300" y="294" text-anchor="middle" fill="url(#egGold)" font-family="Georgia, serif" font-size="38" font-weight="700" letter-spacing="6">EMERALD</text>
  <text x="300" y="330" text-anchor="middle" fill="#F5F2EB" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="8">GOLD RESERVE</text>
  <line x1="150" y1="364" x2="450" y2="364" stroke="url(#egGold)" stroke-width="1.5"/>
  <text x="300" y="406" text-anchor="middle" fill="#DFC27C" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700" letter-spacing="3">3.5G HERITAGE CULTIVAR · CR RIGID</text>
  <text x="300" y="446" text-anchor="middle" fill="#B8C4BE" font-family="Inter, Arial, sans-serif" font-size="12" letter-spacing="2">16 CFR 1700 · HOT FOIL + EMBOSS</text>
</svg>`;

// 2. Minimalist Apothecary (Kraft / Ivory Clean Clinical Grid)
const MINIMALIST_APOTHECARY_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <rect x="24" y="24" width="552" height="552" rx="10" fill="#F5F2EB" stroke="#1C1E21" stroke-width="3"/>
  <line x1="56" y1="106" x2="544" y2="106" stroke="#1C1E21" stroke-width="2"/>
  <text x="58" y="84" fill="#1C1E21" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="800" letter-spacing="4">NO. 04 · APOTHECARY</text>
  <text x="542" y="84" text-anchor="end" fill="#0F241D" font-family="monospace" font-size="16" font-weight="700">RX-920</text>
  <rect x="56" y="130" width="488" height="145" fill="none" stroke="#1C1E21" stroke-width="1.5"/>
  <text x="300" y="196" text-anchor="middle" fill="#0F241D" font-family="Georgia, serif" font-size="40" font-weight="700" letter-spacing="2">PURE LABS</text>
  <text x="300" y="236" text-anchor="middle" fill="#4A4F55" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700" letter-spacing="6">FULL SPECTRUM TINCTURE</text>
  <line x1="56" y1="322" x2="544" y2="322" stroke="#1C1E21" stroke-width="1"/>
  <text x="64" y="362" fill="#1C1E21" font-family="monospace" font-size="15" font-weight="700">DOSAGE: 1000 MG / 30 ML</text>
  <text x="64" y="394" fill="#4A4F55" font-family="monospace" font-size="13">BATCH: ISO-8317 · PFAS-FREE BOARD</text>
  <line x1="56" y1="422" x2="544" y2="422" stroke="#1C1E21" stroke-width="1"/>
  <rect x="56" y="448" width="488" height="84" fill="#0F241D"/>
  <text x="300" y="497" text-anchor="middle" fill="#F5F2EB" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="4">PHARMACEUTICAL GRADE CR CARTON</text>
</svg>`;

// 3. Holographic Prism Edition (Iridescent Chromatic Foil Streetwear)
const HOLOGRAPHIC_PRISM_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs>
    <linearGradient id="holoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#22D3EE"/>
      <stop offset="32%" stop-color="#A855F7"/>
      <stop offset="68%" stop-color="#EC4899"/>
      <stop offset="100%" stop-color="#FACC15"/>
    </linearGradient>
    <linearGradient id="holoDark" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#11131A"/>
      <stop offset="100%" stop-color="#1E1B2E"/>
    </linearGradient>
  </defs>
  <rect x="20" y="20" width="560" height="560" rx="18" fill="url(#holoDark)" stroke="url(#holoGrad)" stroke-width="6"/>
  <polygon points="300,74 470,220 300,366 130,220" fill="url(#holoGrad)" opacity="0.22" stroke="url(#holoGrad)" stroke-width="3"/>
  <polygon points="300,108 424,220 300,332 176,220" fill="none" stroke="#FFFFFF" stroke-width="1.5" opacity="0.65"/>
  <text x="300" y="222" text-anchor="middle" fill="#FFFFFF" font-family="Inter, Arial, sans-serif" font-size="36" font-weight="900" letter-spacing="6">PRISM X</text>
  <text x="300" y="254" text-anchor="middle" fill="url(#holoGrad)" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="800" letter-spacing="5">HOLOGRAPHIC EDITION</text>
  <rect x="92" y="394" width="416" height="52" rx="26" fill="url(#holoGrad)"/>
  <text x="300" y="426" text-anchor="middle" fill="#0B0D0E" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="900" letter-spacing="3">LIVE DIAMONDS · 2000 MG</text>
  <text x="300" y="492" text-anchor="middle" fill="#94A3B8" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700" letter-spacing="3">IRIDESCENT FOIL + 3D SPOT UV</text>
</svg>`;

// 4. Matte Noir & Copper (Pre-Roll / Cigar Atelier Rose-Copper Foil)
const MATTE_NOIR_COPPER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs>
    <linearGradient id="copperFoil" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F6CEB8"/>
      <stop offset="50%" stop-color="#D4846A"/>
      <stop offset="100%" stop-color="#8F4934"/>
    </linearGradient>
  </defs>
  <rect x="20" y="20" width="560" height="560" rx="14" fill="#121316"/>
  <rect x="48" y="48" width="504" height="504" rx="6" fill="none" stroke="url(#copperFoil)" stroke-width="3"/>
  <line x1="120" y1="138" x2="480" y2="138" stroke="url(#copperFoil)" stroke-width="2"/>
  <text x="300" y="114" text-anchor="middle" fill="url(#copperFoil)" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700" letter-spacing="6">ATELIER RESERVA</text>
  <text x="300" y="246" text-anchor="middle" fill="#FFFFFF" font-family="Georgia, serif" font-size="42" font-weight="700" letter-spacing="5">VELVET</text>
  <text x="300" y="294" text-anchor="middle" fill="url(#copperFoil)" font-family="Georgia, serif" font-size="34" font-weight="700" letter-spacing="6">COPPER</text>
  <circle cx="300" cy="368" r="32" fill="none" stroke="url(#copperFoil)" stroke-width="2.5"/>
  <text x="300" y="375" text-anchor="middle" fill="url(#copperFoil)" font-family="Georgia, serif" font-size="22" font-weight="700">5×0.7</text>
  <line x1="120" y1="432" x2="480" y2="432" stroke="url(#copperFoil)" stroke-width="1.5"/>
  <text x="300" y="472" text-anchor="middle" fill="#D6D3D1" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700" letter-spacing="3">ARTISAN INFUSED PRE-ROLL PACK</text>
  <text x="300" y="504" text-anchor="middle" fill="#9CA3AF" font-family="Inter, Arial, sans-serif" font-size="11" letter-spacing="2">SOFT-TOUCH MATTE + COPPER STAMP</text>
</svg>`;

// 5. Botanical Craft Hemp (Natural Unbleached Fiber + Soy-Ink Illustration)
const BOTANICAL_HEMP_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <rect x="20" y="20" width="560" height="560" rx="16" fill="#EDE5D5" stroke="#1D4031" stroke-width="4"/>
  <circle cx="300" cy="204" r="92" fill="#DCE4D7" stroke="#1D4031" stroke-width="2.5"/>
  <path d="M300 128 C326 168 326 218 300 264 C274 218 274 168 300 128 Z" fill="#1D4031"/>
  <path d="M244 176 C276 184 290 212 300 246 C268 238 250 210 244 176 Z" fill="#2F664D"/>
  <path d="M356 176 C324 184 310 212 300 246 C332 238 350 210 356 176 Z" fill="#2F664D"/>
  <text x="300" y="346" text-anchor="middle" fill="#0F241D" font-family="Georgia, serif" font-size="34" font-weight="700" letter-spacing="2">BOTANICAL</text>
  <text x="300" y="384" text-anchor="middle" fill="#1D4031" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="800" letter-spacing="6">CRAFT HEMP FIBER</text>
  <rect x="130" y="420" width="340" height="44" rx="22" fill="#1D4031"/>
  <text x="300" y="447" text-anchor="middle" fill="#F5F2EB" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700" letter-spacing="2">100% SOY INK · COMPOSTABLE</text>
  <text x="300" y="508" text-anchor="middle" fill="#4A4F55" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="600" letter-spacing="2">350GSM HEMP PAPERBOARD · PFAS-FREE</text>
</svg>`;

export function svgStringToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const ARTWORK_PRESETS: ArtworkPresetOption[] = [
  {
    id: 'emerald-gold-reserve',
    label: 'Emerald Gold Reserve',
    tagline: 'Deep Forest + Foil Crest',
    dataUrl: svgStringToDataUrl(EMERALD_GOLD_SVG),
    recommendedBaseColor: 'emerald',
    recommendedFinish: 'gold_foil',
  },
  {
    id: 'minimalist-apothecary',
    label: 'Minimalist Apothecary',
    tagline: 'Kraft Clinical Grid',
    dataUrl: svgStringToDataUrl(MINIMALIST_APOTHECARY_SVG),
    recommendedBaseColor: 'kraft',
    recommendedFinish: 'kraft',
  },
  {
    id: 'holographic-prism',
    label: 'Holographic Prism',
    tagline: 'Iridescent Chromatic Edition',
    dataUrl: svgStringToDataUrl(HOLOGRAPHIC_PRISM_SVG),
    recommendedBaseColor: 'obsidian',
    recommendedFinish: 'glossy',
  },
  {
    id: 'matte-noir-copper',
    label: 'Matte Noir & Copper',
    tagline: 'Pre-Roll & Cigar Atelier',
    dataUrl: svgStringToDataUrl(MATTE_NOIR_COPPER_SVG),
    recommendedBaseColor: 'obsidian',
    recommendedFinish: 'matte',
  },
  {
    id: 'botanical-craft-hemp',
    label: 'Botanical Craft Hemp',
    tagline: 'Eco Botanical + Soy Ink',
    dataUrl: svgStringToDataUrl(BOTANICAL_HEMP_SVG),
    recommendedBaseColor: 'white',
    recommendedFinish: 'kraft',
  },
  {
    id: 'none',
    label: 'Blank White-Model',
    tagline: 'Pure Substrate Only',
    dataUrl: '',
    recommendedBaseColor: 'white',
    recommendedFinish: 'matte',
  },
];

function drawKraftNoise(ctx: CanvasRenderingContext2D, w: number, h: number) {
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 4500; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 2 + rand() * 8;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(65, 42, 18, 0.08)' : 'rgba(255, 244, 224, 0.08)';
    ctx.fillRect(x, y, len, 1.2);
  }
}

export function createKraftBumpCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 512, 512);
    let seed = 4242;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 5500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const shade = rand() > 0.5 ? '#A8A8A8' : '#585858';
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, 1 + rand() * 4, 1);
    }
  }
  return canvas;
}

export function analyzeArtworkImage(
  img: HTMLImageElement,
  _fileName?: string
): ArtworkAnalysisResult {
  const width = Math.max(1, img.naturalWidth || img.width || 1);
  const height = Math.max(1, img.naturalHeight || img.height || 1);
  const aspectRatio = width / height;

  let transparentRatio = 0;
  try {
    const sampleSize = 64;
    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = sampleSize;
    probeCanvas.height = sampleSize;
    const pctx = probeCanvas.getContext('2d', { willReadFrequently: true });
    if (pctx) {
      pctx.clearRect(0, 0, sampleSize, sampleSize);
      pctx.drawImage(img, 0, 0, sampleSize, sampleSize);
      const data = pctx.getImageData(0, 0, sampleSize, sampleSize).data;
      let transparentPixels = 0;
      const totalPixels = sampleSize * sampleSize;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] < 245) {
          transparentPixels += 1;
        }
      }
      transparentRatio = transparentPixels / totalPixels;
    }
  } catch {
    transparentRatio = 0;
  }

  const hasTransparency = transparentRatio >= 0.08;
  const isSquareLogo = aspectRatio >= 0.8 && aspectRatio <= 1.25 && Math.max(width, height) <= 1400;
  const isCompactMark = Math.min(width, height) <= 640;

  let recommendedMode: TextureFitMode = 'full_wrap';
  let reason =
    'Auto-selected Full Wrap (full-bleed layout aspect detected across die panels).';

  if (hasTransparency) {
    recommendedMode = 'center_logo';
    reason =
      'Auto-selected Center Logo Stamp (transparent background detected — filled with active cardstock color).';
  } else if (isSquareLogo) {
    recommendedMode = 'center_logo';
    reason =
      'Auto-selected Center Logo Stamp (square emblem ratio detected — prevents panel stretch).';
  } else if (isCompactMark) {
    recommendedMode = 'center_logo';
    reason =
      'Auto-selected Center Logo Stamp (compact mark dimensions detected — centered cleanly).';
  }

  return {
    width,
    height,
    aspectRatio,
    hasTransparency,
    transparentRatio,
    recommendedMode,
    reason,
  };
}

function computeArtworkDrawRect(params: {
  canvasSize: number;
  imgW: number;
  imgH: number;
  isCustomUpload: boolean;
  textureMode: TextureFitMode;
  panelAspect?: number;
  artworkScale: number;
  offsetX: number;
  offsetY: number;
  isCylinder?: boolean;
}): { x: number; y: number; w: number; h: number } {
  const S = params.canvasSize;
  const scaleFactor = Math.max(0.3, Math.min(1.8, params.artworkScale));
  const cx = S / 2 + (params.offsetX / 100) * (S * 0.36);
  const cy = S / 2 + (params.offsetY / 100) * (S * 0.36);

  let drawW: number;
  let drawH: number;

  if (!params.isCustomUpload) {
    const baseMaxBox = params.isCylinder ? S * 0.56 : S * 0.86;
    const ratio = Math.min(baseMaxBox / params.imgW, baseMaxBox / params.imgH) * scaleFactor;
    drawW = params.imgW * ratio;
    drawH = params.imgH * ratio;
  } else {
    const panelAspect = Math.max(0.25, Math.min(4.5, params.panelAspect || 1.0));
    const imgAspect = params.imgW / Math.max(1, params.imgH);
    const targetCanvasAspect = Math.max(0.15, Math.min(6.0, imgAspect / panelAspect));

    if (params.textureMode === 'center_logo') {
      const maxFrac = params.isCylinder ? 0.44 : 0.68;
      const maxW = S * maxFrac;
      const maxH = S * maxFrac;
      if (targetCanvasAspect >= 1) {
        drawW = maxW * scaleFactor;
        drawH = (maxW / targetCanvasAspect) * scaleFactor;
      } else {
        drawH = maxH * scaleFactor;
        drawW = maxH * targetCanvasAspect * scaleFactor;
      }
    } else {
      if (targetCanvasAspect >= 1) {
        drawH = S * scaleFactor;
        drawW = S * targetCanvasAspect * scaleFactor;
      } else {
        drawW = S * scaleFactor;
        drawH = (S / targetCanvasAspect) * scaleFactor;
      }
    }
  }

  return {
    x: cx - drawW / 2,
    y: cy - drawH / 2,
    w: drawW,
    h: drawH,
  };
}

export function renderPackagingTextureCanvas(params: {
  canvas?: HTMLCanvasElement;
  baseColorHex: string;
  finishId: MockupFinishId;
  artworkPresetId?: MockupArtworkPresetId;
  textureMode?: TextureFitMode;
  panelAspect?: number;
  artworkImg: HTMLImageElement | null;
  maskImg?: HTMLImageElement | null;
  spotFoil?: SpotFoilType;
  artworkScale: number;
  offsetX: number;
  offsetY: number;
  isCylinder?: boolean;
}): HTMLCanvasElement {
  const canvas = params.canvas || document.createElement('canvas');
  const W = 1536;
  const H = 1536;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const effectiveBg =
    params.finishId === 'kraft' && params.baseColorHex === '#14171A'
      ? '#C4A47C'
      : params.baseColorHex;

  // Always fill 100% opaque paperboard substrate so transparent PNGs/PDFs never leave voids
  ctx.fillStyle = effectiveBg;
  ctx.fillRect(0, 0, W, H);

  if (params.finishId === 'kraft' || effectiveBg.toLowerCase() === '#c4a47c') {
    drawKraftNoise(ctx, W, H);
  }

  // Subtle holographic iridescence wash for Holographic Prism Edition
  if (params.artworkPresetId === 'holographic-prism') {
    const holo = ctx.createLinearGradient(0, 0, W, H);
    holo.addColorStop(0, 'rgba(34,211,238,0.14)');
    holo.addColorStop(0.5, 'rgba(168,85,247,0.12)');
    holo.addColorStop(1, 'rgba(236,72,153,0.14)');
    ctx.fillStyle = holo;
    ctx.fillRect(0, 0, W, H);
  }

  // Soft studio surface gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(255,255,255,0.035)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.055)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const mode: TextureFitMode = params.textureMode || 'full_wrap';
  const isCustomUpload = params.artworkPresetId === 'custom';
  const isSilverFoil = params.spotFoil === 'silver';

  // Metallic Foil accent border (gold champagne or silver foil)
  if (params.finishId === 'gold_foil' && (!isCustomUpload || mode === 'full_wrap')) {
    ctx.strokeStyle = isSilverFoil ? 'rgba(216, 224, 234, 0.88)' : 'rgba(197, 160, 89, 0.85)';
    ctx.lineWidth = 10;
    ctx.strokeRect(32, 32, W - 64, H - 64);
    ctx.strokeStyle = isSilverFoil ? 'rgba(236, 241, 248, 0.42)' : 'rgba(223, 194, 124, 0.38)';
    ctx.lineWidth = 3;
    ctx.strokeRect(54, 54, W - 108, H - 108);
  }

  // Draw buyer artwork or selected preset centered & scaled with aspect compensation
  if (params.artworkImg && params.artworkImg.naturalWidth > 0) {
    const rect = computeArtworkDrawRect({
      canvasSize: W,
      imgW: params.artworkImg.naturalWidth,
      imgH: params.artworkImg.naturalHeight,
      isCustomUpload,
      textureMode: mode,
      panelAspect: params.panelAspect,
      artworkScale: params.artworkScale,
      offsetX: params.offsetX,
      offsetY: params.offsetY,
      isCylinder: params.isCylinder,
    });

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(params.artworkImg, rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
  }

  // Stamp metallic gold/silver tint strictly on uploaded B&W mask regions if active
  if (params.maskImg && params.maskImg.naturalWidth > 0 && params.spotFoil && params.spotFoil !== 'none') {
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = W;
    maskCanvas.height = H;
    const mctx = maskCanvas.getContext('2d');
    if (mctx) {
      const mRect = computeArtworkDrawRect({
        canvasSize: W,
        imgW: params.maskImg.naturalWidth,
        imgH: params.maskImg.naturalHeight,
        isCustomUpload: true,
        textureMode: mode,
        panelAspect: params.panelAspect,
        artworkScale: params.artworkScale,
        offsetX: params.offsetX,
        offsetY: params.offsetY,
        isCylinder: params.isCylinder,
      });
      mctx.clearRect(0, 0, W, H);
      mctx.drawImage(params.maskImg, mRect.x, mRect.y, mRect.w, mRect.h);
      mctx.globalCompositeOperation = 'source-in';
      const foilGrad = mctx.createLinearGradient(0, 0, W, H);
      if (isSilverFoil) {
        foilGrad.addColorStop(0, 'rgba(235, 240, 246, 0.92)');
        foilGrad.addColorStop(0.5, 'rgba(202, 212, 224, 0.92)');
        foilGrad.addColorStop(1, 'rgba(164, 174, 186, 0.92)');
      } else {
        foilGrad.addColorStop(0, 'rgba(244, 222, 152, 0.92)');
        foilGrad.addColorStop(0.5, 'rgba(212, 175, 55, 0.92)');
        foilGrad.addColorStop(1, 'rgba(166, 126, 53, 0.92)');
      }
      mctx.fillStyle = foilGrad;
      mctx.fillRect(0, 0, W, H);
      ctx.drawImage(maskCanvas, 0, 0);
    }
  }

  return canvas;
}

export interface SpecialtyPbrCanvasSet {
  metalnessCanvas: HTMLCanvasElement;
  roughnessCanvas: HTMLCanvasElement;
  clearcoatCanvas: HTMLCanvasElement;
  bumpCanvas: HTMLCanvasElement;
}

export function renderSpecialtyPbrMaps(params: {
  sourceCanvas: HTMLCanvasElement;
  config: SpecialtyFinishConfig;
  maskImg?: HTMLImageElement | null;
  textureMode: TextureFitMode;
  panelAspect?: number;
  artworkScale: number;
  offsetX: number;
  offsetY: number;
  isCylinder?: boolean;
  isKraft?: boolean;
  cached?: SpecialtyPbrCanvasSet;
}): SpecialtyPbrCanvasSet {
  const S = 512;
  const ensureCanvas = (existing?: HTMLCanvasElement) => {
    const c = existing || document.createElement('canvas');
    if (c.width !== S) c.width = S;
    if (c.height !== S) c.height = S;
    return c;
  };

  const metalnessCanvas = ensureCanvas(params.cached?.metalnessCanvas);
  const roughnessCanvas = ensureCanvas(params.cached?.roughnessCanvas);
  const clearcoatCanvas = ensureCanvas(params.cached?.clearcoatCanvas);
  const bumpCanvas = ensureCanvas(params.cached?.bumpCanvas);

  // 1. Build 512x512 finish mask intensity buffer [0..255]
  const maskBuf = new Uint8ClampedArray(S * S);
  const probe = document.createElement('canvas');
  probe.width = S;
  probe.height = S;
  const pctx = probe.getContext('2d', { willReadFrequently: true });

  if (pctx) {
    if (params.maskImg && params.maskImg.naturalWidth > 0) {
      pctx.fillStyle = '#000000';
      pctx.fillRect(0, 0, S, S);
      const mRect = computeArtworkDrawRect({
        canvasSize: S,
        imgW: params.maskImg.naturalWidth,
        imgH: params.maskImg.naturalHeight,
        isCustomUpload: true,
        textureMode: params.textureMode,
        panelAspect: params.panelAspect,
        artworkScale: params.artworkScale,
        offsetX: params.offsetX,
        offsetY: params.offsetY,
        isCylinder: params.isCylinder,
      });
      pctx.drawImage(params.maskImg, mRect.x, mRect.y, mRect.w, mRect.h);
      const pixels = pctx.getImageData(0, 0, S, S).data;
      for (let i = 0; i < S * S; i++) {
        const lum = Math.max(pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]);
        maskBuf[i] = lum > 30 ? Math.min(255, Math.round((lum - 30) * 1.15)) : 0;
      }
    } else if (params.config.autoDetectHighlights) {
      pctx.drawImage(params.sourceCanvas, 0, 0, S, S);
      const pixels = pctx.getImageData(0, 0, S, S).data;
      // Corner background sample to separate paper substrate from graphic strokes
      const bgIdx = (8 * S + 8) * 4;
      const bgLum = 0.299 * pixels[bgIdx] + 0.587 * pixels[bgIdx + 1] + 0.114 * pixels[bgIdx + 2];

      for (let i = 0; i < S * S; i++) {
        const r = pixels[i * 4];
        const g = pixels[i * 4 + 1];
        const b = pixels[i * 4 + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const isWarmGold = r > 125 && g > 92 && r - b > 32 && r >= g * 0.92;
        const isBrightFoilHighlight = lum > 150 && Math.abs(lum - bgLum) > 52;
        const isDarkInkOnLight = bgLum > 180 && lum < 110;
        if (isWarmGold) {
          maskBuf[i] = 245;
        } else if (isBrightFoilHighlight) {
          maskBuf[i] = 215;
        } else if (isDarkInkOnLight) {
          maskBuf[i] = 180;
        } else {
          maskBuf[i] = 0;
        }
      }
    }
  }

  const writeChannelCanvas = (target: HTMLCanvasElement, valueForMask: (m: number) => number) => {
    const ctx = target.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(S, S);
    const out = img.data;
    for (let i = 0; i < S * S; i++) {
      const v = valueForMask(maskBuf[i]);
      const o = i * 4;
      out[o] = v;
      out[o + 1] = v;
      out[o + 2] = v;
      out[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  };

  const hasFoil = params.config.spotFoil !== 'none';
  const hasUv = params.config.spotUv;

  writeChannelCanvas(metalnessCanvas, (m) => {
    if (!hasFoil) return 10;
    return Math.round(8 + (m / 255) * 238);
  });

  writeChannelCanvas(roughnessCanvas, (m) => {
    if (!hasFoil && !hasUv) return 212;
    // Matte unmasked paperboard (218) vs mirror-smooth UV / foil (20)
    return Math.round(218 - (m / 255) * 198);
  });

  writeChannelCanvas(clearcoatCanvas, (m) => {
    if (hasUv) return m;
    if (hasFoil) return Math.round(m * 0.55);
    return 0;
  });

  // Beveled 3D Emboss / Deboss bump height map via smooth Gaussian blur slope
  const bRaw = document.createElement('canvas');
  bRaw.width = S;
  bRaw.height = S;
  const rawCtx = bRaw.getContext('2d');
  const bumpCtx = bumpCanvas.getContext('2d');
  if (rawCtx && bumpCtx) {
    if (params.config.embossMode === 'none') {
      bumpCtx.fillStyle = '#808080';
      bumpCtx.fillRect(0, 0, S, S);
    } else {
      const img = rawCtx.createImageData(S, S);
      for (let i = 0; i < S * S; i++) {
        const v = Math.round(128 + (maskBuf[i] / 255) * 124);
        const o = i * 4;
        img.data[o] = v;
        img.data[o + 1] = v;
        img.data[o + 2] = v;
        img.data[o + 3] = 255;
      }
      rawCtx.putImageData(img, 0, 0);
      bumpCtx.fillStyle = '#808080';
      bumpCtx.fillRect(0, 0, S, S);
      bumpCtx.save();
      bumpCtx.filter = 'blur(2.4px)';
      bumpCtx.drawImage(bRaw, 0, 0);
      bumpCtx.restore();
    }
    if (params.isKraft) {
      bumpCtx.save();
      bumpCtx.globalAlpha = 0.22;
      drawKraftNoise(bumpCtx, S, S);
      bumpCtx.restore();
    }
  }

  return { metalnessCanvas, roughnessCanvas, clearcoatCanvas, bumpCanvas };
}

export function renderInteriorLiningCanvas(
  liningId: InteriorLiningId,
  existingCanvas?: HTMLCanvasElement
): HTMLCanvasElement {
  const S = 512;
  const canvas = existingCanvas || document.createElement('canvas');
  if (canvas.width !== S) canvas.width = S;
  if (canvas.height !== S) canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  if (liningId === 'natural_kraft') {
    ctx.fillStyle = '#B8956A';
    ctx.fillRect(0, 0, S, S);
    drawKraftNoise(ctx, S, S);
    return canvas;
  }

  if (liningId === 'printed_interior') {
    ctx.fillStyle = '#0F241D';
    ctx.fillRect(0, 0, S, S);
    const step = 64;
    ctx.strokeStyle = 'rgba(197, 160, 89, 0.36)';
    ctx.lineWidth = 1.4;
    for (let y = 0; y <= S; y += step) {
      for (let x = 0; x <= S; x += step) {
        ctx.beginPath();
        ctx.moveTo(x + step / 2, y + 6);
        ctx.lineTo(x + step - 6, y + step / 2);
        ctx.lineTo(x + step / 2, y + step - 6);
        ctx.lineTo(x + 6, y + step / 2);
        ctx.closePath();
        ctx.stroke();

        ctx.fillStyle = 'rgba(223, 194, 124, 0.24)';
        ctx.beginPath();
        ctx.arc(x + step / 2, y + step / 2, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return canvas;
  }

  // Coated White SBS interior
  ctx.fillStyle = '#F2EFE6';
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = 'rgba(15, 36, 29, 0.02)';
  for (let i = 0; i < 1600; i++) {
    ctx.fillRect((i * 73) % S, (i * 137) % S, 1.5, 1.5);
  }
  return canvas;
}
