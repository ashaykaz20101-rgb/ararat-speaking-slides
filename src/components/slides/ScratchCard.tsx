import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSlideMode } from "./slide-context";

/** Lottery-style scratch layer: rub with mouse/finger to reveal children. */
export function ScratchCard({ children, label = "Ջնջել" }: { children: ReactNode; label?: string }) {
  const mode = useSlideMode();
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const c = canvas.current;
    if (!c || mode === "static") return;
    const ctx = c.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, c.width, c.height);
    g.addColorStop(0, "#c9ccd3");
    g.addColorStop(0.45, "#f1f2f5");
    g.addColorStop(0.55, "#aeb2bb");
    g.addColorStop(1, "#d8dae0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.35})`;
      ctx.fillRect(Math.random() * c.width, Math.random() * c.height, 2, 2);
    }
    ctx.fillStyle = "#5b606b";
    ctx.font = "600 26px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`✦ ${label} ✦`, c.width / 2, c.height / 2);
  }, [mode, label]);

  if (mode === "static") return <>{children}</>;

  const scratch = (e: React.PointerEvent) => {
    const c = canvas.current;
    if (!c || done) return;
    const r = c.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * c.width;
    const y = ((e.clientY - r.top) / r.height) * c.height;
    const ctx = c.getContext("2d")!;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.fill();
  };
  const check = () => {
    const c = canvas.current;
    if (!c) return;
    const data = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let clear = 0;
    for (let i = 3; i < data.length; i += 64) if (data[i] === 0) clear++;
    if (clear / (data.length / 64) > 0.45) setDone(true);
  };
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <div className="relative">
      {children}
      <canvas
        ref={canvas}
        width={520}
        height={140}
        aria-label={label}
        data-testid="scratch"
        className={`absolute inset-0 h-full w-full cursor-pointer touch-none rounded-3xl transition-opacity duration-700 ${done ? "pointer-events-none opacity-0" : ""}`}
        onClick={stop}
        onPointerDown={(e) => { stop(e); drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); scratch(e); }}
        onPointerMove={(e) => { if (drawing.current) scratch(e); }}
        onPointerUp={(e) => { stop(e); drawing.current = false; check(); }}
      />
    </div>
  );
}
