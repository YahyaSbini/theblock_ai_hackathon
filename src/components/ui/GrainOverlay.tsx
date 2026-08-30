const GRAIN_SVG = `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>`;

export default function GrainOverlay() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-50 opacity-[0.04] mix-blend-multiply"
      style={{
        backgroundImage: `radial-gradient(transparent, rgba(0,0,0,0.02)), url("data:image/svg+xml;utf8,${GRAIN_SVG}")`,
        backgroundRepeat: "repeat",
      }}
    />
  );
}
