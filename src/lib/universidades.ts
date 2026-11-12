import data from "@/data/universidades.json";
import { normalizar } from "@/lib/site";

export interface Universidad {
  id: string; nombre: string; sigla: string; tipo: string; web?: string; cobertura?: string; nota?: string;
  carreras: { carrera: string; programas: string[] }[];
}
export const UNIVERSIDADES = data as unknown as { meta: { nota: string }; universidades: Universidad[]; sinOferta: string[] };

export function universidadesDeCarrera(nombre: string) {
  const n = normalizar(nombre);
  const out: { u: Universidad; programas: string[] }[] = [];
  for (const u of UNIVERSIDADES.universidades) {
    const hit = u.carreras.find((c) => normalizar(c.carrera) === n);
    if (hit) out.push({ u, programas: hit.programas || [] });
  }
  return out;
}

export function siglaCorta(sigla: string) {
  const palabras = sigla.split(/\s+/).filter(Boolean);
  const t = palabras.length > 1 ? palabras.slice(0, 3).map((p) => p[0]).join("") : sigla.length <= 6 ? sigla : sigla.slice(0, 3);
  return t.toUpperCase();
}
