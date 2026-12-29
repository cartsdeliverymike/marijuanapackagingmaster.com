/**
 * Client-side PDF Page 1 high-resolution rasterizer using pdfjs-dist v5.
 * Renders vector/raster PDF print artwork locally to a crisp PNG data URL
 * for real-time Three.js 3D packaging texture mapping.
 */
export async function renderPdfFirstPageToDataUrl(
  file: File,
  scale = 2.0
): Promise<string> {
  const [pdfjsLib, workerMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);

  if (pdfjsLib.GlobalWorkerOptions) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;
  }

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
  });

  const pdf = await loadingTask.promise;
  try {
    const page = await pdf.getPage(1);
    const baseViewport = page.getViewport({ scale: 1.0 });
    const maxSide = Math.max(baseViewport.width, baseViewport.height, 1);
    const effectiveScale = Math.min(scale, 2400 / maxSide);
    const viewport = page.getViewport({ scale: effectiveScale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Unable to acquire 2D canvas context for PDF rendering.');
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvas,
      viewport,
      background: 'rgba(0,0,0,0)',
    }).promise;

    return canvas.toDataURL('image/png');
  } finally {
    await loadingTask.destroy();
  }
}
