/**
 * Standalone interactive 3D HTML embed generator.
 * Customers host their exported .GLB file anywhere (Shopify CDN, S3, their site)
 * and paste this HTML snippet to embed a live 360° interactive pack viewer.
 */
export function buildHtmlEmbedSnippet(params: {
  brandName: string;
  glbFilename: string;
  subtitle?: string;
}): string {
  const safeBrand = params.brandName.replace(/[<>&"]/g, "");
  const safeSub = (params.subtitle || "3D Packaging Preview").replace(/[<>&"]/g, "");
  const file = params.glbFilename.replace(/[<>&"]/g, "");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeBrand} — Interactive 3D Packaging</title>
  <script type="module" src="https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js"></script>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f7f4ef; color: #171412; display: flex; flex-direction: column; min-height: 100vh; }
    model-viewer { width: 100%; flex: 1; min-height: 460px; background: radial-gradient(circle at 50% 35%, #ffffff 0%, #ede7dc 100%); }
    footer { padding: 14px 20px; display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(0,0,0,0.08); font-size: 13px; }
    a { color: #d94b1e; font-weight: 600; text-decoration: none; }
  </style>
</head>
<body>
  <model-viewer
    src="./${file}"
    alt="${safeBrand} — ${safeSub}"
    camera-controls
    auto-rotate
    ar
    shadow-intensity="0.8"
    exposure="1.05"
  ></model-viewer>
  <footer>
    <span><strong>${safeBrand}</strong> · ${safeSub} (Drag to spin 360° · Scroll to zoom)</span>
    <a href="https://wingsforshare-pack-studio.vercel.app" target="_blank" rel="noopener">Made with WingsForShare Pack Studio</a>
  </footer>
</body>
</html>
`;
}
