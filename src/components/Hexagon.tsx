import { Fragment } from "react";
import type { Cat, Scores } from "@/lib/riasec";
import { CATEGORY_NAMES } from "@/lib/site";

const HEX_HUES: Record<Cat, number> = { R: 14, I: 215, A: 285, S: 150, E: 38, C: 185 };
const ORDEN: Cat[] = ["R", "I", "A", "S", "E", "C"];

/** Hexágono de Holland (mismo dibujo que el sitio original). */
export function Hexagon({ puntajes, codigo }: { puntajes: Scores; codigo: string }) {
  const MAX = 34, cx = 200, cy = 190, radio = 120;
  const punto = (i: number, f: number): [number, number] => {
    const ang = -Math.PI / 2 + (i * Math.PI) / 3;
    return [cx + Math.cos(ang) * radio * f, cy + Math.sin(ang) * radio * f];
  };
  const fmt = (p: number[]) => p.map((n) => n.toFixed(1)).join(",");
  const frac = (c: Cat) => Math.max(0, Math.min(MAX, puntajes[c] || 0)) / MAX;
  const inten = (c: Cat) => Math.pow(frac(c), 0.7);
  const vivo = (c: Cat) => `hsl(${HEX_HUES[c]} ${Math.round(30 + 65 * inten(c))}% ${Math.round(80 - 32 * inten(c))}%)`;
  const tinta = (c: Cat) => `hsl(${HEX_HUES[c]} 70% ${inten(c) > 0.5 ? 36 : 42}%)`;
  const dominantes = codigo.split("");
  const sectores = ORDEN.map((c, i) => {
    const d = ORDEN[(i + 1) % 6]!;
    return { c, d, p1: punto(i, frac(c)), p2: punto((i + 1) % 6, frac(d)), media: (inten(c) + inten(d)) / 2 };
  });
  const resumen = ORDEN.map((c) => `${CATEGORY_NAMES[c]}: ${puntajes[c]}`).join(", ");

  return (
    <figure className="hexagon-chart">
      <svg viewBox="0 0 400 390" role="img" aria-label={`Hexágono de Holland con tus puntajes. ${resumen}`}>
        <defs>
          {sectores.map(({ c, d, p1, p2 }, i) => (
            <linearGradient key={c} id={`hxg${i}`} gradientUnits="userSpaceOnUse" x1={p1[0].toFixed(1)} y1={p1[1].toFixed(1)} x2={p2[0].toFixed(1)} y2={p2[1].toFixed(1)}>
              <stop offset="0" stopColor={`hsl(${HEX_HUES[c]} 90% ${Math.round(70 - 22 * inten(c))}%)`} />
              <stop offset="1" stopColor={`hsl(${HEX_HUES[d]} 90% ${Math.round(70 - 22 * inten(d))}%)`} />
            </linearGradient>
          ))}
        </defs>
        {[1, 0.75, 0.5, 0.25].map((f, k) => (
          <polygon key={f} points={ORDEN.map((_, i) => fmt(punto(i, f))).join(" ")} className={`hx-ring ${k % 2 ? "hx-ring-b" : "hx-ring-a"}`} />
        ))}
        {ORDEN.map((c, i) => (
          <line key={c} x1={cx} y1={cy} x2={punto(i, 1)[0].toFixed(1)} y2={punto(i, 1)[1].toFixed(1)} className="hx-axis" />
        ))}
        {sectores.map(({ c, p1, p2, media }, i) => (
          <polygon key={c} points={`${cx},${cy} ${fmt(p1)} ${fmt(p2)}`} fill={`url(#hxg${i})`} fillOpacity={(0.3 + 0.6 * media).toFixed(2)} stroke={`url(#hxg${i})`} strokeWidth="2.5" strokeLinejoin="round" />
        ))}
        {ORDEN.map((c, i) => {
          const [x, y] = punto(i, frac(c));
          const r = 4 + 5 * inten(c) + (dominantes.includes(c) ? 1.5 : 0);
          return (
            <Fragment key={c}>
              {inten(c) > 0.3 && <circle cx={x.toFixed(1)} cy={y.toFixed(1)} r={(r + 6).toFixed(1)} fill={`hsl(${HEX_HUES[c]} 90% 55%)`} opacity={(0.12 + 0.25 * inten(c)).toFixed(2)} />}
              <circle cx={x.toFixed(1)} cy={y.toFixed(1)} r={r.toFixed(1)} fill={vivo(c)} stroke="#fff" strokeWidth="2" />
            </Fragment>
          );
        })}
        {ORDEN.map((c, i) => {
          const [x, y] = punto(i, 1.2);
          const ancla = Math.abs(x - cx) < 5 ? "middle" : x > cx ? "start" : "end";
          const xx = (x + (ancla === "start" ? -12 : ancla === "end" ? 12 : 0)).toFixed(1);
          return (
            <Fragment key={c}>
              <text x={xx} y={(y - 4).toFixed(1)} textAnchor="middle" className={`hx-label${dominantes.includes(c) ? " hx-label-dom" : ""}`} fill={tinta(c)}>{c} · {CATEGORY_NAMES[c]}</text>
              <text x={xx} y={(y + 12).toFixed(1)} textAnchor="middle" className="hx-score" fill={tinta(c)}>{`${puntajes[c]} pts`}</text>
            </Fragment>
          );
        })}
      </svg>
      <figcaption>Tu hexágono de Holland: cuanto más lejos del centro y más intenso el color, mayor tu puntaje en esa área. Las áreas vecinas se parecen; las opuestas (R–S, I–E, A–C) suelen ir poco juntas.</figcaption>
    </figure>
  );
}
