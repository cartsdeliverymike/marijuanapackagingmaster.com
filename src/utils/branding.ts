import { BrandingSettings } from '../types/cms';

export function clampLogoHeight(val?: number): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return 40;
  return Math.max(32, Math.min(80, Math.round(num)));
}

export function resolveDarkSurfaceLogo(branding?: BrandingSettings): string {
  return String(branding?.logoLightUrl || branding?.logoUrl || '').trim();
}

export function resolveLightSurfaceLogo(branding?: BrandingSettings): string {
  return String(branding?.logoUrl || branding?.logoLightUrl || '').trim();
}

function inferFaviconMime(url: string): string {
  const lower = url.toLowerCase().split('?')[0];
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.ico')) return 'image/x-icon';
  return 'image/png';
}

export function applyDocumentFavicon(faviconUrl?: string): void {
  if (typeof document === 'undefined') return;
  const clean = String(faviconUrl || '').trim();
  const existingManaged = document.head.querySelectorAll('link[data-mpm-favicon="true"]');

  if (!clean) {
    existingManaged.forEach((el) => el.remove());
    return;
  }

  const mime = inferFaviconMime(clean);
  if (existingManaged.length > 0) {
    existingManaged.forEach((el) => {
      el.setAttribute('href', clean);
      el.setAttribute('type', mime);
    });
    return;
  }

  for (const rel of ['icon', 'shortcut icon']) {
    const link = document.createElement('link');
    link.setAttribute('rel', rel);
    link.setAttribute('type', mime);
    link.setAttribute('href', clean);
    link.setAttribute('data-mpm-favicon', 'true');
    document.head.appendChild(link);
  }
}
