import { useEffect, useState } from "react";

interface Particle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  rot: number;
  color: string;
  size: number;
  shape: "circle" | "pill" | "diamond";
}

const COLORS = ["#0D9488", "#FF5F45", "#F59E0B", "#EC4899", "#7C3AED", "#10B981"];

export function Celebration({ trigger }: { trigger: number }) {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (!trigger) return;
    const shapes: Particle["shape"][] = ["circle", "pill", "diamond"];
    const next: Particle[] = Array.from({ length: 34 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.35;
      const dist = 90 + Math.random() * 190;
      return {
        id: trigger * 100 + i,
        x: 50 + (Math.random() - 0.5) * 14,
        y: 44 + (Math.random() - 0.5) * 8,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 60,
        rot: Math.round((Math.random() - 0.5) * 540),
        color: COLORS[i % COLORS.length],
        size: 7 + Math.random() * 7,
        shape: shapes[i % shapes.length],
      };
    });
    setParticles(next);
    const t = setTimeout(() => setParticles([]), 1200);
    return () => clearTimeout(t);
  }, [trigger]);

  if (particles.length === 0) return null;
  return (
    <div className="burst-layer" aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className={"burst-p " + p.shape}
          style={{
            left: p.x + "%",
            top: p.y + "%",
            width: p.size + "px",
            height: p.shape === "pill" ? p.size * 1.8 + "px" : p.size + "px",
            background: p.color,
            ["--dx" as any]: p.dx + "px",
            ["--dy" as any]: p.dy + "px",
            ["--rot" as any]: p.rot + "deg",
          }}
        />
      ))}
    </div>
  );
}
