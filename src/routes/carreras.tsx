import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { normalizar } from "@/lib/site";
import { siglaCorta, UNIVERSIDADES } from "@/lib/universidades";

const TITLE = "Carreras universitarias en Antioquia por universidad | What I Do?";
const DESC = "Consulta qué universidades de Antioquia ofrecen cada carrera, públicas y privadas, con sus programas y enlaces oficiales.";

export const Route = createFileRoute("/carreras")({
  validateSearch: (s: Record<string, unknown>): { q?: string } => (typeof s["q"] === "string" && s["q"] ? { q: s["q"] } : {}),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: "Qué universidades de Antioquia ofrecen cada carrera, y dónde estudiar las que no hay en la región." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/carreras" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/carreras" }],
  }),
  component: Careers,
});

const MAX_PROG = 3;

function Careers() {
  const { q: q0 } = Route.useSearch();
  const [busqueda, setBusqueda] = useState(q0 ?? "");
  const [filtro, setFiltro] = useState("todas");
  const q = normalizar(busqueda.trim());

  const todas = useMemo(
    () => [...UNIVERSIDADES.universidades].sort((a, b) => b.carreras.length - a.carreras.length || a.nombre.localeCompare(b.nombre, "es")),
    [],
  );
  const cubiertas = useMemo(() => new Set(todas.flatMap((u) => u.carreras.map((c) => c.carrera))), [todas]);
  const totalTest = cubiertas.size + UNIVERSIDADES.sinOferta.length;

  const visibles = todas
    .filter((u) => filtro === "todas" || u.tipo === filtro)
    .map((u) => {
      const coincideUni = q && normalizar(`${u.nombre} ${u.sigla}`).includes(q);
      const filas = !q || coincideUni
        ? u.carreras
        : u.carreras.filter((f) => normalizar(f.carrera).includes(q) || f.programas.some((p) => normalizar(p).includes(q)));
      return { u, filas };
    })
    .filter((x) => x.filas.length);

  return (
    <div id="careers">
      <h1 className="lh-title">Carreras universitarias en Antioquia</h1>
      <p className="lh-sub">
        {cubiertas.size} de las {totalTest} carreras del test vocacional se ofrecen en {todas.length} instituciones de Antioquia.
      </p>

      <div className="careers-toolbar">
        <input type="search" className="careers-search" placeholder="Buscar universidad o carrera…"
          aria-label="Buscar universidad o carrera" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        <div className="careers-filters" role="group" aria-label="Tipo de universidad">
          {([["todas", "Todas"], ["Pública", "Públicas"], ["Privada", "Privadas"]] as const).map(([f, label]) => (
            <button key={f} type="button" className={`careers-filter${filtro === f ? " active" : ""}`} onClick={() => setFiltro(f)}>
              {label}
            </button>
          ))}
        </div>
        <span className="careers-count" aria-live="polite">
          {q || filtro !== "todas" ? `${visibles.length} de ${todas.length} universidades` : `${todas.length} universidades`}
        </span>
      </div>

      <div className="uni-list">
        {visibles.length === 0 && <p className="careers-empty">No encontramos resultados con esa búsqueda.</p>}
        {visibles.map(({ u, filas }) => {
          const n = u.carreras.length;
          return (
            <details className="uni-card" key={u.id + (q ? "-q" : "")} open={!!q}>
              <summary>
                <span className="uni-head">
                  <span className={`uni-logo${u.logo ? "" : " uni-logo-text"}`}>
                    {u.logo ? <img src={u.logo} alt={`Logo de ${u.nombre}`} width={44} height={44} loading="lazy" /> : siglaCorta(u.sigla)}
                  </span>
                  <span className="uni-title">{u.nombre}</span>
                </span>
                <span className="uni-meta">
                  <span className={`uni-badge ${u.tipo === "Pública" ? "uni-badge-pub" : "uni-badge-priv"}`}>{u.tipo}</span>
                  {u.cobertura === "parcial" && <span className="uni-badge uni-badge-warn">Lista parcial</span>}
                  <span className="uni-count">
                    {filas.length}{filas.length !== n ? ` de ${n}` : ""} {n === 1 ? "carrera" : "carreras"}
                  </span>
                </span>
              </summary>
              <div className="uni-body">
                {u.nota && <p className="uni-note">{u.nota}</p>}
                <ul className="careers-grid">
                  {filas.map((f) => {
                    const igual = f.programas.length === 1 && normalizar(f.programas[0] ?? "") === normalizar(f.carrera);
                    const resto = f.programas.length - MAX_PROG;
                    return (
                      <li className="career-chip" key={f.carrera}>
                        <span className="career-name">{f.carrera}</span>
                        {!igual && (
                          <span className="career-prog" title={f.programas.join(" · ")}>
                            {f.programas.slice(0, MAX_PROG).join(" · ")}
                            {resto > 0 && <> · <strong>+{resto} más</strong></>}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {u.web && (
                  <a className="uni-link" href={u.web} target="_blank" rel="noopener noreferrer">Ver oferta oficial ↗</a>
                )}
              </div>
            </details>
          );
        })}
      </div>

      <p className="careers-disclaimer">{UNIVERSIDADES.meta.nota}</p>
      <Link className="home-back" to="/">← Volver al inicio</Link>
    </div>
  );
}
