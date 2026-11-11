import hollandJson from "@/data/holland.json";
import preguntasJson from "@/data/preguntas.json";
import lifehacksJson from "@/data/lifehacks.json";
import type { Cat, Holland, Pregunta } from "@/lib/riasec";

export const HOLLAND = hollandJson as unknown as Holland;
export const PREGUNTAS = preguntasJson as Pregunta[];

export interface LifeHack { emoji?: string; title: string; resumen?: string; text: string }
export interface LifeHackCategory { id: string; emoji?: string; tab?: string; title: string; desc: string; hacks: LifeHack[] }
export const LIFE_HACKS = lifehacksJson as { categories: LifeHackCategory[] };

export const CATEGORY_NAMES: Record<Cat, string> = {
  R: "Realista", I: "Investigador", A: "Artístico", S: "Social", E: "Emprendedor", C: "Convencional",
};

const LH_TINTS = ["t1", "t2", "t3", "t4"];
export const lhTint = (i: number) => LH_TINTS[i % LH_TINTS.length];

export function normalizar(s: string) {
  return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Ruta interna segura (evita redirecciones a otros sitios). */
export function rutaSegura(p: unknown, fallback = "/cuenta"): string {
  return typeof p === "string" && p.startsWith("/") && !p.startsWith("//") ? p : fallback;
}
