import { useState } from "react";
import { Link } from "@tanstack/react-router";
import type { Cat, ResultadoCompleto } from "@/lib/riasec";
import { CATEGORY_NAMES } from "@/lib/site";
import { universidadesDeCarrera } from "@/lib/universidades";
import { HTML_NO_INFORMATIVO, HTML_SATURADO } from "@/lib/result-texts";
import { Hexagon } from "@/components/Hexagon";
import { useAuth } from "@/hooks/use-auth";
import { useFavorites } from "@/hooks/use-favorites";

function CareerItem({ nombre, pct }: { nombre: string; pct?: number | undefined }) {
  const [open, setOpen] = useState(false);
  const { user, openLogin } = useAuth();
  const { isFavorite, toggle } = useFavorites();
  const fav = !!user && isFavorite(nombre);
  const lista = open ? universidadesDeCarrera(nombre) : [];
  return (
    <li>
      <span className="rc-name">{nombre}</span>
      {pct != null && <span className="rc-match" title="Compatibilidad con tu perfil">{pct}%</span>}
      <button type="button" className="rc-uni-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? "Ocultar universidades" : "Ver universidades"}
      </button>
      <button type="button" className="fav-btn" aria-pressed={fav}
        aria-label={fav ? `Quitar ${nombre} de favoritas` : `Guardar ${nombre} en favoritas`}
        onClick={() => (user ? toggle(nombre) : openLogin())}>
        {fav ? "♥ Favorita" : "♡ Guardar"}
      </button>
      {open && (
        <div className="rc-uni-panel">
          {lista.length ? (
            <ul className="rc-uni-list">
              {lista.map(({ u, programas }) => (
                <li key={u.id}>
                  {u.web ? <a href={u.web} target="_blank" rel="noopener noreferrer">{u.nombre}</a> : u.nombre}
                  {u.sigla && <> <small>({u.sigla})</small></>}
                  {programas.length > 0 && <span className="rc-uni-prog">{programas.join(" · ")}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="rc-uni-empty">Por ahora no tenemos universidades de Antioquia registradas con esta carrera.</p>
          )}
        </div>
      )}
    </li>
  );
}

export function ResultView({ res }: { res: ResultadoCompleto }) {
  if (res.perfil_no_informativo) return <div dangerouslySetInnerHTML={{ __html: HTML_NO_INFORMATIVO }} />;
  if (res.perfil_saturado) return <div dangerouslySetInnerHTML={{ __html: HTML_SATURADO }} />;

  const codeNames = res.codigo.split("").map((c) => CATEGORY_NAMES[c as Cat]).join(" – ");
  return (
    <>
      <div className="result-code">Perfil {res.codigo}</div>
      {res.nota_empate && <p className="result-tie-note"><em>{res.nota_empate}</em></p>}
      <p>Tu área con mayor puntaje es <strong>{codeNames}</strong>.</p>
      <Hexagon puntajes={res.puntajes} codigo={res.codigo} />
      <p><strong>Consistencia de tu perfil:</strong> {res.consistencia.nivel}</p>
      <p><strong>Diferenciación de tus intereses:</strong> {res.diferenciacion.nivel}</p>
      {res.carreras_por_nivel.map((nivel) => {
        const pct = Object.fromEntries((nivel.detalle || []).map((d) => [d.nombre, d.compatibilidad]));
        return (
          <section key={nivel.etiqueta}>
            <h3>{nivel.etiqueta}</h3>
            <ul className="result-careers">
              {nivel.carreras.map((c) => <CareerItem key={c} nombre={c} pct={pct[c]} />)}
            </ul>
          </section>
        );
      })}
      <p style={{ marginTop: 18 }}>
        <Link to="/carreras" className="sec-link">Explorar todas las carreras por universidad →</Link>
      </p>
    </>
  );
}
