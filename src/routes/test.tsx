import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import welcomeLogoUrl from "@/assets/welcome-logo.svg";
import { calcularResultado, preguntaRespondida, type Answers, type Pregunta } from "@/lib/riasec";
import { HOLLAND, PREGUNTAS } from "@/lib/site";
import { ResultView } from "@/components/ResultView";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

const TITLE = "Test vocacional RIASEC online, 72 preguntas | What I Do?";
const DESC = "Haz gratis el test vocacional de 72 preguntas basado en el modelo Holland (RIASEC) y conoce las carreras que mejor van contigo.";

export const Route = createFileRoute("/test")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/test" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/test" }],
  }),
  component: TestPage,
});

const PROGRESS_KEY = "whatido_progress_v1";
const SAVED_KEY = "whatido_saved_v1";
const RADIO_OPTS: [string, string, string][] = [
  ["ta", "Totalmente de acuerdo", "✔ Totalmente de acuerdo ✔"],
  ["a", "acuerdo", "✔ De acuerdo"],
  ["n", "neutro", "◦ Neutro"],
  ["d", "desacuerdo", "✗ En desacuerdo"],
  ["td", "Totalmente en desacuerdo", "✗ Totalmente en desacuerdo ✗"],
];

function huella(a: Answers) {
  const s = JSON.stringify(Object.keys(a).sort().map((k) => [k, a[k]]));
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return String(h);
}
const top = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });

function TestPage() {
  const pages = useMemo(() => {
    const out: { section: string | undefined; questions: Pregunta[] }[] = [];
    for (const q of PREGUNTAS) {
      const last = out[out.length - 1];
      if (last && last.section === q.section) last.questions.push(q);
      else out.push({ section: q.section, questions: [q] });
    }
    return out;
  }, []);

  const [stage, setStage] = useState<"welcome" | "test" | "result">("welcome");
  const [answers, setAnswers] = useState<Answers>({});
  const [page, setPage] = useState(0);
  const [pendientes, setPendientes] = useState<Set<number>>(new Set());
  const loaded = useRef(false);

  // Recupera el avance (también al volver de iniciar sesión con Google)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(PROGRESS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        setAnswers(p.answers || {});
        if (Number.isInteger(p.current_page) && p.current_page >= 0 && p.current_page < pages.length) setPage(p.current_page);
        if (p.finished) setStage("result");
      }
    } catch { /* sin avance guardado */ }
    loaded.current = true;
  }, [pages.length]);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      sessionStorage.setItem(PROGRESS_KEY, JSON.stringify({ answers, current_page: page, finished: stage === "result" }));
    } catch { /* almacenamiento no disponible */ }
  }, [answers, page, stage]);

  const res = useMemo(() => (stage === "result" ? calcularResultado(answers, PREGUNTAS, HOLLAND) : null), [stage, answers]);

  function setRadio(n: number, v: string) {
    setAnswers((a) => ({ ...a, [String(n)]: v }));
    setPendientes((p) => { const s = new Set(p); s.delete(n); return s; });
  }
  function setCheck(q: Pregunta, i: number, val: boolean) {
    const total = q.opts?.length ?? 0;
    const esNinguna = i === total - 1;
    setAnswers((a) => {
      const b = { ...a, [`${q.n}_${i}`]: val };
      if (esNinguna && val) for (let j = 0; j < total; j++) { if (j !== i) b[`${q.n}_${j}`] = false; }
      else if (!esNinguna && val) b[`${q.n}_${total - 1}`] = false;
      return b;
    });
    setPendientes((p) => { const s = new Set(p); s.delete(q.n); return s; });
  }

  function changePage(dir: number) {
    const next = page + dir;
    if (next < 0) return;
    if (dir === 1) {
      const faltan = pages[page]!.questions.filter((q) => !preguntaRespondida(q, answers)).map((q) => q.n);
      if (faltan.length) {
        setPendientes(new Set(faltan));
        alert(page === pages.length - 1 ? "Llena todos los campos para completar tu test." : "Completa todos los campos para avanzar en el test.");
        return;
      }
    }
    if (next >= pages.length) { setStage("result"); top(); return; }
    setPage(next);
    top();
  }

  function restart() {
    setAnswers({});
    setPage(0);
    setPendientes(new Set());
    setStage("welcome");
    try { sessionStorage.removeItem(PROGRESS_KEY); } catch { /* nada */ }
    top();
  }

  if (stage === "welcome") {
    return (
      <div id="welcome">
        <img className="welcome-logo" src={welcomeLogoUrl} width="260" height="242" alt="" />
        <h1 className="welcome-title">Antes de empezar</h1>
        <p className="welcome-sub">Descubre tus aptitudes, intereses y proyección laboral con este test vocacional de 72 preguntas.</p>
        <div className="welcome-card">
          <h2>¿Cómo funciona?</h2>
          <ul>
            <li>Responde cada pregunta con honestidad según como eres realmente.</li>
            <li>Cinco opciones: <strong>Totalmente de acuerdo</strong>, <strong>De acuerdo</strong>, <strong>Neutro</strong>, <strong>En desacuerdo</strong> o <strong>Totalmente en desacuerdo</strong>.</li>
            <li>El test se divide en páginas cortas para que sea más cómodo.</li>
            <li>(Puedes volver a páginas anteriores en cualquier momento.)</li>
          </ul>
        </div>
        <button className="btn-start" onClick={() => { setStage("test"); top(); }}>Iniciar test vocacional →</button>
        <Link className="home-back" to="/">← Volver al inicio</Link>
      </div>
    );
  }

  const total = pages.length;
  const actual = pages[page]!;
  return (
    <div id="testScreen">
      <div className="wrap">
        <div className="header">
          <h1><span>What</span> I Do?</h1>
          <p>Responde honestamente según como eres y que te interesa</p>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: stage === "result" ? "100%" : `${Math.round(((page + 1) / total) * 100)}%` }} />
        </div>

        {stage === "test" && (
          <>
            <div className="q-list">
              {actual.questions.map((q) => (
                <div key={q.n} className={`q-item${pendientes.has(q.n) ? " q-item-incompleta" : ""}`}>
                  <div className="q-num" aria-hidden="true">{String(q.n).padStart(2, "0")}</div>
                  <fieldset className="q-fieldset">
                    <legend className="q-text">{q.text}</legend>
                    {q.type === "radio" ? (
                      <div className="q-ans">
                        {RADIO_OPTS.map(([id, value, label]) => (
                          <span key={id} style={{ display: "contents" }}>
                            <input type="radio" id={`q${q.n}_${id}`} name={`q${q.n}`} value={value}
                              checked={answers[String(q.n)] === value} onChange={() => setRadio(q.n, value)} />
                            <label htmlFor={`q${q.n}_${id}`}>{label}</label>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="q-check-list">
                        {(q.opts ?? []).map((opt, i) => (
                          <label className="q-check-item" key={i}>
                            <input type="checkbox" checked={answers[`${q.n}_${i}`] === true}
                              onChange={(e) => setCheck(q, i, e.target.checked)} />
                            {opt}
                          </label>
                        ))}
                      </div>
                    )}
                  </fieldset>
                </div>
              ))}
            </div>
            <div className="nav">
              <button className="btn" onClick={() => changePage(-1)} disabled={page === 0}>← Anterior</button>
              <span className="page-label">Página {page + 1} de {total}</span>
              <button className="btn primary" onClick={() => changePage(1)}>{page === total - 1 ? "Finalizar ✓" : "Siguiente →"}</button>
            </div>
          </>
        )}

        {stage === "result" && res && (
          <div className="result-box">
            <h2>¡Test completado!</h2>
            <p>Gracias por completar el test vocacional. Este es tu perfil:</p>
            {res.completo ? (
              <>
                <SaveNote answers={answers} res={res} />
                <ResultView res={res} />
              </>
            ) : (
              <p>Faltan preguntas por responder.</p>
            )}
            <button className="restart-btn" onClick={restart}>Volver a empezar</button>
          </div>
        )}
      </div>
    </div>
  );
}

const guardando = new Set<string>();

/** Guarda el resultado en la cuenta (una sola vez por test) o invita a iniciar sesión. */
function SaveNote({ answers, res }: { answers: Answers; res: Extract<ReturnType<typeof calcularResultado>, { completo: true }> }) {
  const { user, ready, openLogin } = useAuth();
  const qc = useQueryClient();
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const id = huella(answers);

  const uid = user?.id;
  useEffect(() => {
    if (!uid) { setState("idle"); return; }
    const clave = `${uid}:${id}`;
    if (sessionStorage.getItem(SAVED_KEY) === clave) { setState("saved"); return; }
    if (guardando.has(clave)) return; // ya se está guardando (evita duplicados)
    guardando.add(clave);
    setState("saving");
    supabase.from("test_results").insert({
      user_id: uid,
      codigo: res.codigo,
      puntajes: res.puntajes as unknown as NonNullable<Json>,
      resultado: res as unknown as NonNullable<Json>,
      answers: answers as unknown as NonNullable<Json>,
    }).then(({ error }) => {
      guardando.delete(clave);
      if (error) { setState("error"); return; }
      sessionStorage.setItem(SAVED_KEY, clave);
      qc.invalidateQueries({ queryKey: ["results", uid] });
      setState("saved");
    });
  }, [uid, id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) return null;
  if (!user) {
    return (
      <div className="save-note">
        <span>¿Quieres conservar este resultado?</span>
        <button type="button" onClick={openLogin}>Inicia sesión para guardarlo</button>
      </div>
    );
  }
  if (state === "saving") return <div className="save-note">Guardando en tu cuenta…</div>;
  if (state === "error") return <div className="save-note">No pudimos guardar tu resultado. Recarga la página para intentarlo de nuevo.</div>;
  return (
    <div className="save-note ok">
      <span>✓ Resultado guardado en tu cuenta.</span>
      <Link to="/cuenta" hash="resultados" className="sec-link">Ver mis resultados →</Link>
    </div>
  );
}
