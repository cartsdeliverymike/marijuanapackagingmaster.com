import { AdminLang } from './adminI18n';

const PRODUCT_ZH_BY_KEY: Record<string, string> = {
  'folding-carton': '高端插口折叠彩盒',
  'luxury tuck-end folding carton': '高端插口折叠彩盒',
  'rigid-gift-box': '天地盖/磁吸精品硬盒',
  'two-piece rigid & magnetic gift box': '天地盖/磁吸精品硬盒',
  'display-box': '台面 POP 陈列展示盒 (PDQ)',
  'countertop pop display box (pdq)': '台面 POP 陈列展示盒',
  tube: 'CPSC 按压旋转 CR 纸管',
  'push-and-turn paper tube': '按压旋转防儿童开启纸管',
  'slide-box': '双按键防儿童开启抽屉盒',
  'dual-button slide box': '双按键防儿童开启抽屉盒',
  'pinch-carton': '全纸质捏拉式扁平 CR 彩盒',
  'pinch-and-pull flat-ship carton': '捏拉式扁平防儿童开启彩盒',
};

const BOARD_ZH: Record<string, { en: string; zh: string }> = {
  '350gsm-hemp': { en: '350gsm Unbleached Hemp', zh: '350克本色大麻纤维纸板' },
  '400gsm-sbs': { en: '400gsm FSC SBS Board', zh: '400克 FSC 高白白卡纸' },
  '1200gsm-rigid': { en: '1200gsm Rigid Greyboard', zh: '1200克高密度灰板裱纸' },
};

const BARRIER_ZH: Record<string, { en: string; zh: string }> = {
  'evoh-pla': { en: 'EVOH/PLA Bio-Liner', zh: 'EVOH/PLA 植物基锁香阻氧内衬' },
  'aqueous-pfas-free': { en: 'Aqueous PFAS-Free', zh: '水性无氟环保阻隔涂层' },
  'metallized-cellulose': { en: 'Metallized Cellulose', zh: '镀铝纤维素高阻隔膜' },
};

export function annotateProductName(
  productName: string,
  structureId: string | undefined,
  lang: AdminLang
): string {
  if (lang === 'en') return productName;
  const exact =
    PRODUCT_ZH_BY_KEY[productName.toLowerCase()] ||
    (structureId ? PRODUCT_ZH_BY_KEY[structureId.toLowerCase()] : '');
  if (exact) return `${productName} (${exact})`;

  const lower = productName.toLowerCase();
  if (lower.includes('folding carton') || lower.includes('tuck')) {
    return `${productName} (折叠彩盒)`;
  }
  if (lower.includes('rigid') || lower.includes('gift box') || lower.includes('magnetic')) {
    return `${productName} (精品硬盒/礼盒)`;
  }
  if (lower.includes('display') || lower.includes('pdq')) {
    return `${productName} (柜台展示盒)`;
  }
  if (lower.includes('tube')) {
    return `${productName} (CR 防儿童纸管)`;
  }
  if (lower.includes('slide')) {
    return `${productName} (CR 双按键抽屉盒)`;
  }
  if (lower.includes('pinch')) {
    return `${productName} (CR 捏拉式折叠盒)`;
  }
  return productName;
}

export function annotateBoardStock(code: string, lang: AdminLang): string {
  const match = BOARD_ZH[code];
  if (!match) return code;
  return lang === 'zh' ? `${match.en} (${match.zh})` : match.en;
}

export function annotateBarrierType(code: string, lang: AdminLang): string {
  const match = BARRIER_ZH[code];
  if (!match) return code;
  return lang === 'zh' ? `${match.en} (${match.zh})` : match.en;
}

export function annotatePersona(persona: string, lang: AdminLang): string {
  if (lang === 'en') {
    return persona === 'distributor' ? 'Wholesale Distributor' : 'Brand Owner';
  }
  return persona === 'distributor' ? 'Wholesale (批发渠道商)' : 'Brand Owner (终端品牌方)';
}

export function annotateEmailStatus(status: string, lang: AdminLang): string {
  if (lang === 'en') return status;
  if (status === 'sent') return 'sent (Resend 已发送)';
  if (status === 'simulated_local') return 'simulated_local (本地预览已存档)';
  if (status === 'failed') return 'failed (发送失败)';
  return status;
}

const NOTE_TERM_MATCHERS: { pattern: RegExp; bilingual: string }[] = [
  { pattern: /\b(hot\s*foil|gold\s*foil|champagne\s*foil|foil)\b/i, bilingual: 'Hot Foil Stamping (烫金工艺)' },
  { pattern: /\b(spot\s*uv|3d\s*uv)\b/i, bilingual: 'Spot UV (局部 UV)' },
  { pattern: /\b(emboss|deboss)\b/i, bilingual: 'Embossing / Debossing (凹凸压纹)' },
  { pattern: /\b(soft[- ]touch|velvet)\b/i, bilingual: 'Soft-Touch Matte (触感哑膜)' },
  { pattern: /\b(bagasse|pulp\s*(tray|cradle|insert))\b/i, bilingual: 'Molded Pulp Insert (环保甘蔗浆内托)' },
  { pattern: /\b(iso\s*8317)\b/i, bilingual: 'ISO 8317 (欧盟防儿童开启认证)' },
  { pattern: /\b(16\s*cfr|cpsc|astm\s*d3475|coc)\b/i, bilingual: 'CPSC 16 CFR 1700.20 (美国 CR 检测证书)' },
  { pattern: /\b(eu\s*ppwr|pfas[- ]free)\b/i, bilingual: 'EU PPWR / PFAS-Free (欧盟无氟环保标准)' },
  { pattern: /\b(510|cartridge|cart|live\s*resin)\b/i, bilingual: '510 Cartridge / Vape (雾化器/烟弹外包装)' },
  { pattern: /\b(pre[- ]?roll|flower)\b/i, bilingual: 'Pre-Roll / Flower (预卷/花朵包装)' },
];

export function extractCraftHintsFromNotes(notes: string): string[] {
  if (!notes) return [];
  const hits: string[] = [];
  for (const m of NOTE_TERM_MATCHERS) {
    if (m.pattern.test(notes) && !hits.includes(m.bilingual)) {
      hits.push(m.bilingual);
    }
  }
  return hits;
}

export function containsChinese(value: string | undefined | null): boolean {
  if (!value) return false;
  return /[\u4e00-\u9fff]/.test(value);
}
