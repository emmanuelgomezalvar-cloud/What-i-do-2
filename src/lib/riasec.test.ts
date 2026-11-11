import { describe, expect, it } from "vitest";
import holland from "@/data/holland.json";
import preguntas from "@/data/preguntas.json";
import * as r from "./riasec";

const H = holland as unknown as r.Holland;
const P = preguntas as r.Pregunta[];
const catDe = (p: Record<string, number>) => Object.entries(p).find(([, v]) => v)?.[0];

function respuestas(radio: Partial<Record<r.Cat, string>>, checkbox: r.Cat[] = []): r.Answers {
  const a: r.Answers = {};
  for (const [n, p] of Object.entries(H.questions)) a[n] = radio[catDe(p) as r.Cat] ?? "neutro";
  for (const [n, ops] of Object.entries(H.checkboxOptions)) {
    const marcadas = ops.map((o, i) => (checkbox.includes(catDe(o) as r.Cat) ? i : -1)).filter((i) => i >= 0);
    for (const i of marcadas.length ? marcadas : [ops.length - 1]) a[`${n}_${i}`] = true;
  }
  return a;
}
const completo = (x: r.Resultado) => {
  if (!x.completo) throw new Error("incompleto");
  return x;
};

describe("motor RIASEC v2", () => {
  it("cada área va de -20 a 34 puntos", () => {
    for (const c of r.CATEGORIAS) expect(r.rangoPorCategoria(H)[c]).toEqual([-20, 34]);
  });

  it("un test incompleto no da resultado aunque no se envíen las preguntas", () => {
    const res = r.calcularResultado({ "1": "acuerdo" }, [], H);
    expect(res.completo).toBe(false);
    if (!res.completo) expect(res.pendientes).toHaveLength(71);
  });

  it("áreas a 2 puntos o menos del primero del grupo cuentan como empate, sin encadenar", () => {
    expect(r.gruposEmpate({ R: 25, I: 23, A: 21, S: 5, E: 0, C: -3 })).toEqual([["R", "I"], ["A"], ["S"]]);
    expect(r.gruposEmpate({ R: 25, I: 22, A: 10, S: 5, E: 0, C: -3 })[0]).toEqual(["R"]);
  });

  it("un empate en las dos primeras áreas igual sugiere carreras", () => {
    const res = completo(
      r.calcularResultado(respuestas({ I: "Totalmente de acuerdo", A: "Totalmente de acuerdo", S: "acuerdo" }), P, H),
    );
    expect(res.empates).toEqual(["IA"]);
    expect(res.codigo_flexible).toBe("[IA]S");
    expect(res.carreras_por_nivel.flatMap((n) => n.carreras).length).toBeGreaterThan(0);
  });

  it("sin información si ningún área llega a 4 puntos", () => {
    expect(r.perfilNoInformativo({ R: 3, I: 0, A: -5, S: 1, E: 0, C: 2 })).toBe(true);
    expect(r.perfilNoInformativo({ R: 4, I: 0, A: -5, S: 1, E: 0, C: 2 })).toBe(false);
  });

  it("todo 'Totalmente de acuerdo' es un perfil saturado sin carreras", () => {
    const res = completo(
      r.calcularResultado(respuestas(Object.fromEntries(r.CATEGORIAS.map((c) => [c, "Totalmente de acuerdo"])), r.CATEGORIAS), P, H),
    );
    expect(res.perfil_saturado).toBe(true);
    expect(res.carreras_por_nivel).toEqual([]);
  });

  it("muestra 9 carreras, máximo 3 con el mismo código, y respeta los umbrales 80 / 65", () => {
    const res = completo(r.calcularResultado(respuestas({ R: "Totalmente de acuerdo", I: "acuerdo", C: "acuerdo" }, ["R"]), P, H));
    expect(res.codigo).toBe("RIC");
    const nombres = res.carreras_por_nivel.flatMap((n) => n.carreras);
    expect(nombres).toHaveLength(9);
    const codigos = Object.fromEntries(H.careers.map((c) => [c.name, c.code]));
    for (const code of new Set(nombres.map((n) => codigos[n]))) {
      expect(nombres.filter((n) => codigos[n] === code).length).toBeLessThanOrEqual(3);
    }
    for (const nivel of res.carreras_por_nivel) {
      for (const d of nivel.detalle) {
        if (nivel.etiqueta === r.ETIQUETAS_NIVELES[0]) expect(d.compatibilidad).toBeGreaterThanOrEqual(80);
        if (nivel.etiqueta === r.ETIQUETAS_NIVELES[1]) {
          expect(d.compatibilidad).toBeGreaterThanOrEqual(65);
          expect(d.compatibilidad).toBeLessThan(80);
        }
      }
    }
  });

  it("diferenciación de Iachan en escala 0-100", () => {
    expect(r.diferenciacion({ R: 34, I: 21, A: 10, S: 7, E: 0, C: -20 }, H).valor).toBeCloseTo(37, 0);
  });
});
