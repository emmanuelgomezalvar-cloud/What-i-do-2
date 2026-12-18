import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useBlocker } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import welcomeLogoUrl from "@/assets/welcome-logo.svg";
import { calcularResultado, preguntaRespondida, type Answers, type Pregunta } from "@/lib/riasec";
import { HOLLAND, PREGUNTAS } from "@/lib/site";
import { ResultView } from "@/components/ResultView";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { clearTestProgress, flushTestProgress, useTestProgress } from "@/hooks/use-test-progress";
import { shouldWarnGuest } from "@/lib/test-progress";
import { Modal } from "@/components/Modal";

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

  const { user, ready } = useAuth();
  const { stage, setStage, answers, setAnswers, page, setPage, setLastQuestion, loaded, status, retry } = useTestProgress(user?.id, ready, pages.length);
  const [pendientes, setPendientes] = useState<Set<number>>(new Set());
  const warn = loaded && shouldWarnGuest(user?.id, stage, answers);
  const blocker = useBlocker({
    shouldBlockFn: async ({ current, next }) => {
      if (current.pathname === next.pathname) return false;
      if (user && stage === "test") { try { await flushTestProgress(); } catch { return true; } }
      return warn;
    },
    enableBeforeUnload: warn || (!!user && stage === "test" && status !== "Progreso guardado en tu cuenta."),
    withResolver: true,
  });

  const res = useMemo(() => (stage === "result" ? calcularResultado(answers, PREGUNTAS, HOLLAND) : null), [stage, answers]);

  function setRadio(n: number, v: string) {
    setLastQuestion(n);
    setAnswers((a) => ({ ...a, [String(n)]: v }));
    setPendientes((p) => { const s = new Set(p); s.delete(n); return s; });
  }
  function setCheck(q: Pregunta, i: number, val: boolean) {
    setLastQuestion(q.n);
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

  async function restart() {
    if (user) { try { await clearTestProgress(user.id); } catch { return; } }
    setAnswers({});
    setPage(0);
    setPendientes(new Set());
    setStage("welcome");
    setLastQuestion(null);
    try { sessionStorage.removeItem("whatido_progress_v1"); sessionStorage.removeItem(SAVED_KEY); } catch { /* nada */ }
    top();
  }

  if (!loaded) return <div className="wrap"><p role="status">{status}</p>{status.includes("No pudimos") && <button className="btn" onClick={retry}>Reintentar</button>}</div>;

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
        <p>{user ? "Tu progreso se guarda automáticamente en tu cuenta para que puedas retomarlo." : "Puedes hacerlo sin registrarte. Si sales antes de terminar, perderás el progreso."}</p>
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
              {user && <p role="status">{status}{status.includes("No pudimos") && <button className="btn" onClick={retry}>Reintentar guardado</button>}</p>}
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
      <Modal open={blocker.status === "blocked"} onClose={() => blocker.reset?.()} labelledBy="exitTestTitle">
        <h3 id="exitTestTitle">{user ? "Tu progreso aún no está guardado" : "¿Salir del test?"}</h3>
        <p>{user ? "No pudimos guardar tus últimas respuestas. Continúa y reintenta el guardado antes de salir." : "Si sales en este momento, perderás todo tu progreso y tendrás que comenzar el test nuevamente. ¿Estás seguro?"}</p>
        {!user && <button className="btn-danger" onClick={() => { setAnswers({}); try { sessionStorage.removeItem("whatido_progress_v1"); } catch {} blocker.proceed?.(); }}>Sí, salir</button>}
        <button className="btn-soft" onClick={() => blocker.reset?.()}>No, continuar</button>
      </Modal>
    </div>
  );
}

const guardando = new Set<string>();

/** Guarda el resultado en la cuenta (una sola vez por test) o invita a iniciar sesión. */
function SaveNote({ answers, res }: { answers: Answers; res: Extract<ReturnType<typeof calcularResultado>, { completo: true }> }) {
  const { user, ready, openLogin } = useAuth();
  const qc = useQueryClient();
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [attempt, setAttempt] = useState(0);
  const id = huella(answers);

  const uid = user?.id;
  useEffect(() => {
    if (!uid) { setState("idle"); return; }
    const clave = `${uid}:${id}`;
    if (sessionStorage.getItem(SAVED_KEY) === clave) {
      setState("saving");
      clearTestProgress(uid).then(() => setState("saved"), () => setState("error"));
      return;
    }
    if (guardando.has(clave)) return; // ya se está guardando (evita duplicados)
    guardando.add(clave);
    setState("saving");
    supabase.from("test_results").insert({
      user_id: uid,
      codigo: res.codigo,
      puntajes: res.puntajes as unknown as NonNullable<Json>,
      resultado: res as unknown as NonNullable<Json>,
      answers: answers as unknown as NonNullable<Json>,
    }).select("id").single().then(async ({ error }) => {
      guardando.delete(clave);
      if (error) { setState("error"); return; }
      sessionStorage.setItem(SAVED_KEY, clave);
      try { await clearTestProgress(uid); } catch { setState("error"); return; }
      qc.invalidateQueries({ queryKey: ["results", uid] });
      setState("saved");
    });
  }, [uid, id, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) return null;
  if (!user) {
    return (
      <div className="save-note">
        <span>¿Quieres conservar este resultado?</span>
        <button type="button" onClick={openLogin}>Inicia sesión para guardarlo</button>
      </div>
    );
  }
  if (state === "idle" || state === "saving") return <div className="save-note">Guardando en tu cuenta…</div>;
  if (state === "error") return <div className="save-note">No pudimos completar el guardado. <button onClick={() => setAttempt((n) => n + 1)}>Reintentar guardado</button></div>;
  return (
    <div className="save-note ok">
      <span>✓ Resultado guardado en tu cuenta.</span>
      <Link to="/cuenta" hash="resultados" className="sec-link">Ver mis resultados →</Link>
    </div>
  );
}
