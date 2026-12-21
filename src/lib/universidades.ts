import data from "@/data/universidades.json";
import { normalizar } from "@/lib/site";

export interface Universidad {
  id: string; nombre: string; sigla: string; tipo: string; web?: string; cobertura?: string; nota?: string;
  /** URL del logo oficial. Si falta, se muestran las iniciales. */
  logo?: string;
  carreras: { carrera: string; programas: string[]; enlaces?: EnlacePrograma[] }[];
}
export interface EnlacePrograma { programa: string; url: string; fuente: string; verificado_el: string; tipo: string }
export const UNIVERSIDADES = data as unknown as { meta: { nota: string }; universidades: Universidad[]; sinOferta: string[] };

export function universidadesDeCarrera(nombre: string) {
  const n = normalizar(nombre);
  const out: { u: Universidad; programas: string[]; enlaces: EnlacePrograma[] }[] = [];
  for (const u of UNIVERSIDADES.universidades) {
    const hit = u.carreras.find((c) => normalizar(c.carrera) === n);
    if (hit) out.push({ u, programas: hit.programas || [], enlaces: (hit.enlaces ?? []).filter((e) => enlaceProgramaVerificado(e, u)) });
  }
  return out;
}

export function enlaceProgramaVerificado(enlace: EnlacePrograma, u: Universidad) {
  try {
    const url = new URL(enlace.url), source = new URL(enlace.fuente), official = new URL(u.web ?? "");
    const host = official.hostname.replace(/^www\./, "");
    const isOfficial = (v: URL) => v.protocol === "https:" && !v.username && !v.password && (v.hostname === host || v.hostname.endsWith(`.${host}`));
    return !!enlace.programa && /^\d{4}-\d{2}-\d{2}$/.test(enlace.verificado_el) && isOfficial(url) && isOfficial(source) && url.pathname !== "/";
  } catch { return false; }
}

export function siglaCorta(sigla: string) {
  const palabras = sigla.split(/\s+/).filter(Boolean);
  const t = palabras.length > 1 ? palabras.slice(0, 3).map((p) => p[0]).join("") : sigla.length <= 6 ? sigla : sigla.slice(0, 3);
  return t.toUpperCase();
}
