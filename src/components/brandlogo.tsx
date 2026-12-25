const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

/**
 * The WingsForShare company logo (transparent PNG). Uses plain <img> so the
 * asset works both at the site root and under a basePath (e.g. /pack-studio).
 */
export function BrandLogo({ className = "h-8 w-auto sm:h-9" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${BASE}/brand/logo-light.png`}
      alt="WingsForShare"
      width={1597}
      height={400}
      className={className}
    />
  );
}
