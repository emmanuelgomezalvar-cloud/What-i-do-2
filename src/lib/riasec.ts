/**
 * Motor de cálculo del test vocacional (modelo Holland / RIASEC), versión 2.
 * Port directo de riasec.py v2: mismas reglas, mismas salidas.
 */
export type Cat = "R" | "I" | "A" | "S" | "E" | "C";
export type Scores = Record<Cat, number>;
export type Answers = Record<string, string | boolean | null | undefined>;

export interface Pregunta {
  n: number;
  type: "radio" | "checkbox";
  section?: string;
  text?: string;
  opts?: (string | null)[];
}

export interface Holland {
  meta: {
    categorias: Record<string, string>;
    escalaRespuestasRadio: Record<string, number>;
    valorOpcionCheckboxMarcada: number;
    carrerasAMostrar?: number;
  };
  questions: Record<string, Record<string, number>>;
  checkboxOptions: Record<string, Record<string, number>[]>;
  careers: { name: string; code: string }[];
}

export const CATEGORIAS: Cat[] = ["R", "I", "A", "S", "E", "C"];
const HEXAGONO: Cat[] = ["R", "I", "A", "S", "E", "C"];

export const MARGEN_EMPATE = 2;
export const MINIMO_INFORMATIVO = 4;
const PESOS_POSICION = [3, 2, 1];
const PESO_INDICE_C = 0.75;
export const MAX_POR_CODIGO = 3;
export const UMBRAL_MUY_COMPATIBLE = 80;
export const UMBRAL_COMPATIBLE = 65;
const MAX_ORDENES = 720;

export const ETIQUETAS_NIVELES = [
  "Muy compatibles con tu perfil",
  "Compatibles con tu perfil",
  "También podrían interesarte",
];

const ACUERDO = new Set(["Totalmente de acuerdo", "acuerdo"]);
const DESACUERDO = new Set(["Totalmente en desacuerdo", "desacuerdo"]);

const zero = (): Scores => ({ R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 });
const round1 = (x: number) => Math.round(x * 10) / 10;

// --- Completitud ---------------------------------------------------------
function preguntasDesdeHolland(h: Holland): Pregunta[] {
  const out: Pregunta[] = Object.keys(h.questions).map((n) => ({ n: Number(n), type: "radio" }));
  for (const [n, ops] of Object.entries(h.checkboxOptions)) {
    out.push({ n: Number(n), type: "checkbox", opts: ops.map(() => null) });
  }
  return out.sort((a, b) => a.n - b.n);
}

export function preguntaRespondida(p: Pregunta, a: Answers): boolean {
  if (p.type === "radio") return a[String(p.n)] != null;
  return (p.opts ?? []).some((_, i) => Boolean(a[`${p.n}_${i}`]));
}

export function preguntasPendientes(ps: Pregunta[], a: Answers): number[] {
  return ps.filter((p) => !preguntaRespondida(p, a)).map((p) => p.n);
}

// --- Puntajes ------------------------------------------------------------
export function rangoPorCategoria(h: Holland): Record<Cat, [number, number]> {
  const esc = Object.values(h.meta.escalaRespuestasRadio);
  const vmax = Math.max(...esc);
  const vmin = Math.min(...esc);
  const cb = h.meta.valorOpcionCheckboxMarcada;
  const r = Object.fromEntries(CATEGORIAS.map((c) => [c, [0, 0]])) as Record<Cat, [number, number]>;
  for (const pesos of Object.values(h.questions)) {
    for (const [c, w] of Object.entries(pesos)) {
      r[c as Cat][0] += vmin * w;
      r[c as Cat][1] += vmax * w;
    }
  }
  for (const ops of Object.values(h.checkboxOptions)) {
    for (const pesos of ops) for (const [c, w] of Object.entries(pesos)) r[c as Cat][1] += cb * w;
  }
  return r;
}

export function calcularPuntajes(a: Answers, h: Holland): Scores {
  const s = zero();
  const esc = h.meta.escalaRespuestasRadio;
  for (const [n, pesos] of Object.entries(h.questions)) {
    const resp = a[n];
    if (typeof resp !== "string" || !(resp in esc)) continue;
    for (const [c, w] of Object.entries(pesos)) s[c as Cat] += esc[resp]! * w;
  }
  for (const [n, ops] of Object.entries(h.checkboxOptions)) {
    ops.forEach((pesos, i) => {
      if (a[`${n}_${i}`] === true) {
        for (const [c, w] of Object.entries(pesos)) s[c as Cat] += h.meta.valorOpcionCheckboxMarcada * w;
      }
    });
  }
  return s;
}

export function puntajes100(s: Scores, h: Holland): Scores {
  const r = rangoPorCategoria(h);
  const out = zero();
  for (const c of CATEGORIAS) {
    const [lo, hi] = r[c];
    out[c] = hi > lo ? round1((100 * (s[c] - lo)) / (hi - lo)) : 0;
  }
  return out;
}

// --- Estilo de respuesta -------------------------------------------------
export interface EstiloRespuesta {
  tipo: "uniforme" | "aquiescente" | "negativo" | "normal";
  proporcion_acuerdo: number;
  proporcion_desacuerdo: number;
  proporcion_misma_opcion: number;
}

export function estiloRespuesta(a: Answers, h: Holland): EstiloRespuesta {
  const radios = Object.keys(h.questions)
    .map((n) => a[n])
    .filter((r): r is string => typeof r === "string" && r in h.meta.escalaRespuestasRadio);
  const total = radios.length || 1;
  const acuerdo = radios.filter((r) => ACUERDO.has(r)).length / total;
  const desacuerdo = radios.filter((r) => DESACUERDO.has(r)).length / total;
  const cuenta: Record<string, number> = {};
  radios.forEach((r) => (cuenta[r] = (cuenta[r] ?? 0) + 1));
  const masComun = radios.length ? Math.max(...Object.values(cuenta)) / total : 0;
  const tipo =
    masComun >= 0.9 ? "uniforme" : acuerdo >= 0.85 ? "aquiescente" : desacuerdo >= 0.85 ? "negativo" : "normal";
  const r2 = (x: number) => Math.round(x * 100) / 100;
  return {
    tipo,
    proporcion_acuerdo: r2(acuerdo),
    proporcion_desacuerdo: r2(desacuerdo),
    proporcion_misma_opcion: r2(masComun),
  };
}

// --- Código con empates --------------------------------------------------
export function gruposEmpate(s: Scores, margen = MARGEN_EMPATE): Cat[][] {
  const ordenadas = CATEGORIAS.filter((c) => s[c] > 0).sort(
    (a, b) => s[b] - s[a] || CATEGORIAS.indexOf(a) - CATEGORIAS.indexOf(b),
  );
  const grupos: Cat[][] = [];
  for (const c of ordenadas) {
    const g = grupos[grupos.length - 1];
    if (g && s[g[0]!] - s[c] <= margen) g.push(c);
    else grupos.push([c]);
  }
  return grupos;
}

export function obtenerCodigo(s: Scores, largo = 3): Cat[] {
  return gruposEmpate(s, 0).flat().slice(0, largo);
}

function permutaciones<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs.slice()];
  return xs.flatMap((x, i) => permutaciones([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}

export function ordenesPosibles(grupos: Cat[][], largo = 3): Cat[][] {
  const usados: Cat[][] = [];
  let cuenta = 0;
  for (const g of grupos) {
    if (cuenta >= largo) break;
    usados.push(g);
    cuenta += g.length;
  }
  let combos: Cat[][] = [[]];
  for (const g of usados) {
    const perms = permutaciones(g);
    combos = combos.flatMap((pre) => perms.map((p) => [...pre, ...p]));
    if (combos.length > MAX_ORDENES * 6) break;
  }
  const set = new Map<string, Cat[]>();
  for (const c of combos) {
    const t = c.slice(0, largo);
    set.set(t.join(""), t);
    if (set.size >= MAX_ORDENES) break;
  }
  return [...set.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, v]) => v);
}

export function codigoFlexible(grupos: Cat[][], largo = 3): string {
  let out = "";
  let cuenta = 0;
  for (const g of grupos) {
    if (cuenta >= largo) break;
    out += g.length === 1 ? g[0] : `[${g.join("")}]`;
    cuenta += g.length;
  }
  return out;
}

// --- Hexágono --------------------------------------------------------------
export function distanciaHexagono(a: Cat, b: Cat): number {
  const d = Math.abs(HEXAGONO.indexOf(a) - HEXAGONO.indexOf(b));
  return Math.min(d, 6 - d);
}
export const similitudHexagono = (a: Cat, b: Cat) => 3 - distanciaHexagono(a, b);

export function consistencia(codigo: Cat[]): { valor: number | null; nivel: string } {
  if (codigo.length < 2) return { nivel: "No aplica (perfil de una sola categoría)", valor: null };
  const sim = similitudHexagono(codigo[0]!, codigo[1]!);
  const niveles: Record<number, string> = {
    2: "Alta (tus 2 intereses principales son categorías vecinas: un perfil coherente y típico)",
    1: "Moderada (tus 2 intereses principales son categorías alternas en el hexágono)",
    0: "Baja (tus 2 intereses principales son categorías opuestas: un perfil menos común, pero igual de válido)",
  };
  return { valor: sim, nivel: niveles[sim]! };
}

export function diferenciacion(s: Scores, h: Holland) {
  const v = Object.values(puntajes100(s, h)).sort((a, b) => b - a);
  const valor = round1(v[0]! - (v[1]! + v[3]!) / 2);
  const nivel =
    valor >= 25
      ? "Muy diferenciado (tus intereses están muy definidos y concentrados en pocas áreas)"
      : valor >= 12
        ? "Diferenciado (tienes intereses relativamente claros, sin ser extremos)"
        : "Poco diferenciado (tus puntajes están bastante parejos entre categorías: un perfil versátil)";
  const vals = Object.values(s);
  return { valor, nivel, amplitud: Math.max(...vals) - Math.min(...vals) };
}

// --- Perfiles especiales -------------------------------------------------
export const perfilNoInformativo = (s: Scores, minimo = MINIMO_INFORMATIVO) =>
  Math.max(...Object.values(s)) < minimo;

export function perfilSaturado(s: Scores, estilo?: EstiloRespuesta): boolean {
  const v = Object.values(s);
  const max = Math.max(...v);
  const min = Math.min(...v);
  const amp = max - min;
  if (amp <= 3 && min >= 15) return true;
  if (amp === 0 && max > 0) return true;
  if (estilo && (estilo.tipo === "aquiescente" || estilo.tipo === "uniforme") && amp <= 5 && min > 0) return true;
  return false;
}

// --- Carreras --------------------------------------------------------------
export function indiceC(codigoUsuario: Cat[], codigoCarrera: string): number {
  let t = 0;
  const n = Math.min(codigoUsuario.length, codigoCarrera.length, 3);
  for (let i = 0; i < n; i++) t += PESOS_POSICION[i]! * similitudHexagono(codigoUsuario[i]!, codigoCarrera[i] as Cat);
  return t;
}

export interface FilaCarrera {
  nombre: string;
  codigo: string;
  compatibilidad: number;
  indice_c: number;
  ajuste_perfil: number;
}

export function rankingCarreras(s: Scores, h: Holland, margen = MARGEN_EMPATE): FilaCarrera[] {
  const grupos = gruposEmpate(s, margen);
  if (!grupos.length) return [];
  const largo = Math.min(3, grupos.flat().length);
  const ordenes = ordenesPosibles(grupos, largo);
  const maxC = 3 * PESOS_POSICION.slice(0, largo).reduce((a, b) => a + b, 0);
  const p100 = puntajes100(s, h);
  const filas = h.careers.map((c, idx) => {
    const vals = ordenes.map((o) => indiceC(o, c.code));
    const cProm = (vals.reduce((a, b) => a + b, 0) / vals.length + Math.max(...vals)) / 2;
    const c100 = (100 * cProm) / maxC;
    const ajuste = [0, 1, 2].reduce((t, i) => t + PESOS_POSICION[i]! * p100[c.code[i] as Cat], 0) / 6;
    const compat = PESO_INDICE_C * c100 + (1 - PESO_INDICE_C) * ajuste;
    return {
      nombre: c.name,
      codigo: c.code,
      compatibilidad: round1(compat),
      indice_c: Math.round(cProm * 100) / 100,
      ajuste_perfil: round1(ajuste),
      _orden: idx,
    };
  });
  filas.sort((a, b) => b.compatibilidad - a.compatibilidad || b.indice_c - a.indice_c || a._orden - b._orden);
  return filas.map(({ _orden: _ignored, ...f }) => f);
}

function conVariedad(filas: FilaCarrera[], topN: number, maxPorCodigo: number): FilaCarrera[] {
  const out: FilaCarrera[] = [];
  const cuenta: Record<string, number> = {};
  for (const f of filas) {
    if ((cuenta[f.codigo] ?? 0) >= maxPorCodigo) continue;
    out.push(f);
    cuenta[f.codigo] = (cuenta[f.codigo] ?? 0) + 1;
    if (out.length === topN) break;
  }
  return out;
}

const nivelDe = (c: number) => (c >= UMBRAL_MUY_COMPATIBLE ? 0 : c >= UMBRAL_COMPATIBLE ? 1 : 2);

export interface NivelCarreras {
  etiqueta: string;
  carreras: string[];
  detalle: { nombre: string; compatibilidad: number }[];
}

export function sugerirCarrerasPorNivel(
  s: Scores,
  h: Holland,
  topN?: number,
  maxPorCodigo = MAX_POR_CODIGO,
): NivelCarreras[] {
  const n = topN ?? h.meta.carrerasAMostrar ?? 9;
  const filas = rankingCarreras(s, h);
  if (!filas.length) return [];
  const codigo = obtenerCodigo(s);
  let bloques: [string, FilaCarrera[]][];

  // Perfil dividido: 2 intereses principales opuestos en el hexágono (R-S, I-E, A-C).
  if (codigo.length >= 2 && similitudHexagono(codigo[0]!, codigo[1]!) === 0) {
    const a = codigo[0]!;
    const b = codigo[1]!;
    const na = h.meta.categorias[a] ?? a;
    const nb = h.meta.categorias[b] ?? b;
    const porGrupo = Math.max(1, Math.floor(n / 3));
    const usadas = new Set<string>();
    const tomar = (cands: FilaCarrera[]) => {
      const el = conVariedad(cands.filter((f) => !usadas.has(f.nombre)), porGrupo, maxPorCodigo);
      el.forEach((f) => usadas.add(f.nombre));
      return el;
    };
    bloques = [
      [`Combinan tus dos intereses (${na} + ${nb})`, tomar(filas.filter((f) => f.codigo.includes(a) && f.codigo.includes(b)))],
      [`Por tu interés ${na.toLowerCase()}`, tomar(filas.filter((f) => f.codigo[0] === a))],
      [`Por tu interés ${nb.toLowerCase()}`, tomar(filas.filter((f) => f.codigo[0] === b))],
    ];
  } else {
    const elegidas = conVariedad(filas, n, maxPorCodigo);
    bloques = ETIQUETAS_NIVELES.map((et, i) => [et, elegidas.filter((f) => nivelDe(f.compatibilidad) === i)]);
  }
  return bloques
    .filter(([, l]) => l.length)
    .map(([etiqueta, l]) => ({
      etiqueta,
      carreras: l.map((f) => f.nombre),
      detalle: l.map((f) => ({ nombre: f.nombre, compatibilidad: Math.round(f.compatibilidad) })),
    }));
}

// --- Resultado completo --------------------------------------------------
export interface ResultadoCompleto {
  completo: true;
  version: 2;
  puntajes: Scores;
  puntajes_100: Scores;
  codigo: string;
  codigo_flexible: string;
  empates: string[];
  consistencia: { valor: number | null; nivel: string };
  diferenciacion: { valor: number; nivel: string; amplitud: number };
  estilo_respuesta: EstiloRespuesta;
  perfil_no_informativo: boolean;
  perfil_saturado: boolean;
  empate_en_corte: boolean;
  codigo_parcial: false;
  nota_empate: string;
  carreras_por_nivel: NivelCarreras[];
}
export type Resultado = ResultadoCompleto | { completo: false; pendientes: number[] };

export function calcularResultado(a: Answers, preguntas: Pregunta[], h: Holland): Resultado {
  const ps = preguntas.length ? preguntas : preguntasDesdeHolland(h);
  const pend = preguntasPendientes(ps, a);
  if (pend.length) return { completo: false, pendientes: pend };

  const s = calcularPuntajes(a, h);
  const estilo = estiloRespuesta(a, h);
  const noInfo = perfilNoInformativo(s);
  const saturado = !noInfo && perfilSaturado(s, estilo);
  const codigo = obtenerCodigo(s, 3);
  const grupos = gruposEmpate(s);
  const empates = grupos.filter((g) => g.length > 1 && g.some((c) => codigo.includes(c)));
  let nota = "";
  if (empates.length && !(noInfo || saturado)) {
    const txt = empates.map((g) => g.map((c) => h.meta.categorias[c] ?? c).join(" y ")).join("; ");
    nota = `Algunas áreas quedaron prácticamente empatadas (${txt}). Las carreras sugeridas tienen en cuenta todos los órdenes posibles.`;
  }
  return {
    completo: true,
    version: 2,
    puntajes: s,
    puntajes_100: puntajes100(s, h),
    codigo: codigo.join(""),
    codigo_flexible: codigoFlexible(grupos),
    empates: empates.map((g) => g.join("")),
    consistencia: consistencia(codigo),
    diferenciacion: diferenciacion(s, h),
    estilo_respuesta: estilo,
    perfil_no_informativo: noInfo,
    perfil_saturado: saturado,
    empate_en_corte: empates.length > 0,
    codigo_parcial: false,
    nota_empate: nota,
    carreras_por_nivel: !noInfo && !saturado && codigo.length ? sugerirCarrerasPorNivel(s, h) : [],
  };
}
