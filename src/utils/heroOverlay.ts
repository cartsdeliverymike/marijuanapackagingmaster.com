export const DEFAULT_HERO_OVERLAY_OPACITY = 35;

/**
 * Computes left-darker, right-transparent overlay gradients from a 0–90% opacity setting
 * so factory video footage shines clearly on the right while white typography stays sharp on the left.
 */
export function computeHeroOverlay(overlayOpacity?: number): {
  pct: number;
  horizontalGradient: string;
  bottomGradient: string;
} {
  const pct =
    overlayOpacity !== undefined && Number.isFinite(overlayOpacity)
      ? Math.max(0, Math.min(90, Math.round(overlayOpacity)))
      : DEFAULT_HERO_OVERLAY_OPACITY;
  const alpha = pct / 100;

  const leftEdge = Math.min(0.95, alpha * 1.55).toFixed(3);
  const midLeft = (alpha * 0.72).toFixed(3);
  const midRight = (alpha * 0.16).toFixed(3);
  const bottomEdge = Math.min(0.82, alpha * 1.15).toFixed(3);

  return {
    pct,
    horizontalGradient: `linear-gradient(90deg, rgba(11,13,14,${leftEdge}) 0%, rgba(11,13,14,${midLeft}) 46%, rgba(11,13,14,${midRight}) 78%, rgba(11,13,14,0) 100%)`,
    bottomGradient: `linear-gradient(to top, rgba(11,13,14,${bottomEdge}) 0%, rgba(11,13,14,0) 32%)`,
  };
}
