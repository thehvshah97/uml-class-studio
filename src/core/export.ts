export function downloadTextFile(
  filename: string,
  content: string,
  mimeType = 'text/plain;charset=utf-8',
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function inlineSvgStyles(svgElement: SVGSVGElement, background: string): SVGSVGElement {
  const clone = svgElement.cloneNode(true) as SVGSVGElement;
  const computed = getComputedStyle(svgElement);
  const vars = [
    '--canvas-bg',
    '--canvas-dot',
    '--card-bg',
    '--card-border',
    '--card-header-class',
    '--card-header-abstract',
    '--card-header-interface',
    '--card-divider',
    '--text-primary',
    '--text-secondary',
    '--text-muted',
    '--accent',
    '--accent-soft',
    '--line-color',
    '--selection-ring',
  ];
  let styleText = '';
  for (const v of vars) {
    styleText += `${v}: ${computed.getPropertyValue(v).trim()}; `;
  }
  clone.setAttribute('style', `${styleText} background: ${background}; font-family: Inter, system-ui, sans-serif;`);

  // Ensure crisp viewport box matching drawn diagram
  const group = clone.querySelector('[data-export-root="true"]');
  if (group) {
    group.setAttribute('transform', 'translate(0, 0) scale(1)');
  }
  return clone;
}

export function exportSvg(
  svgElement: SVGSVGElement,
  bounds: { x: number; y: number; width: number; height: number } | null,
  filename = 'diagram.svg',
): void {
  const pad = 40;
  const viewBox = bounds
    ? `${bounds.x - pad} ${bounds.y - pad} ${bounds.width + pad * 2} ${bounds.height + pad * 2}`
    : '0 0 800 600';
  const width = bounds ? bounds.width + pad * 2 : 800;
  const height = bounds ? bounds.height + pad * 2 : 600;
  const bg = getComputedStyle(svgElement).getPropertyValue('--canvas-bg').trim() || '#f8fafc';

  const clone = inlineSvgStyles(svgElement, bg);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('viewBox', viewBox);
  clone.setAttribute('width', String(Math.ceil(width)));
  clone.setAttribute('height', String(Math.ceil(height)));

  // Remove grid background rect from export so it stays clean
  const bgRect = clone.querySelector('[data-grid-bg="true"]');
  if (bgRect) bgRect.setAttribute('fill', bg);

  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(clone);
  downloadTextFile(filename, source, 'image/svg+xml;charset=utf-8');
}

export function exportPng(
  svgElement: SVGSVGElement,
  bounds: { x: number; y: number; width: number; height: number } | null,
  filename = 'diagram.png',
): Promise<void> {
  return new Promise((resolve, reject) => {
    const pad = 40;
    const width = Math.ceil(bounds ? bounds.width + pad * 2 : 800);
    const height = Math.ceil(bounds ? bounds.height + pad * 2 : 600);
    const viewBox = bounds
      ? `${bounds.x - pad} ${bounds.y - pad} ${width} ${height}`
      : `0 0 ${width} ${height}`;
    const bg = getComputedStyle(svgElement).getPropertyValue('--canvas-bg').trim() || '#f8fafc';

    const clone = inlineSvgStyles(svgElement, bg);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('viewBox', viewBox);
    clone.setAttribute('width', String(width));
    clone.setAttribute('height', String(height));

    const bgRect = clone.querySelector('[data-grid-bg="true"]');
    if (bgRect) bgRect.setAttribute('fill', bg);

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(clone);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Could not initialize canvas context.'));
        return;
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);

      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Failed to create PNG image.'));
          return;
        }
        const pngUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(pngUrl);
        resolve();
      }, 'image/png');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to render SVG into PNG.'));
    };
    img.src = url;
  });
}
