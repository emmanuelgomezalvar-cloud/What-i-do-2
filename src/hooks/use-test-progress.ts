import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Answers } from "@/lib/riasec";
import { readProgressAnswers } from "@/lib/test-progress";
import type { Json } from "@/integrations/supabase/types";

let writes = Promise.resolve();
export async function flushTestProgress() { await writes; }
export async function clearTestProgress(uid: string) {
  await writes;
  const { error } = await supabase.from("test_progress").delete().eq("user_id", uid);
  if (error) throw error;
}

export function useTestProgress(uid: string | undefined, authReady: boolean, pages: number) {
  const [stage, setStage] = useState<"welcome" | "test" | "result">("welcome");
  const [answers, setAnswers] = useState<Answers>({});
  const [page, setPage] = useState(0);
  const [lastQuestion, setLastQuestion] = useState<number | null>(null);
  const [owner, setOwner] = useState<string | null>(null);
  const [status, setStatus] = useState("Cargando progreso…");
  const revision = useRef(0);
  const [retry, setRetry] = useState(0);
  const [saveRetry, setSaveRetry] = useState(0);
  const identity = uid ?? "guest";
  const loaded = owner === identity && authReady;

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    setOwner(null);
    setStatus("Cargando progreso…");
    async function load() {
      await flushTestProgress().catch(() => {});
      let nextAnswers: Answers = {}, nextPage = 0, last: number | null = null;
      let nextStage: "welcome" | "test" | "result" = "welcome";
      if (uid) {
        const { data, error } = await supabase.from("test_progress").select("answers,current_page,last_question").eq("user_id", uid).maybeSingle();
        if (!active) return;
        if (error) { setStatus("No pudimos cargar tu progreso. Inténtalo de nuevo."); return; }
        if (data) {
          nextAnswers = readProgressAnswers(data.answers);
          nextPage = Math.max(0, Math.min(pages - 1, data.current_page));
          last = data.last_question;
          nextStage = "test";
        }
      }
      // Only completed guest results survive the Google redirect, never unfinished drafts.
      try {
        const raw = sessionStorage.getItem("whatido_progress_v1");
        sessionStorage.removeItem("whatido_progress_v1");
        if (raw) {
          const p = JSON.parse(raw);
          if (p.finished && !p.user_id) { nextAnswers = readProgressAnswers(p.answers); nextStage = "result"; }
        }
      } catch { /* optional redirect handoff */ }
      if (!active) return;
      setAnswers(nextAnswers); setPage(nextPage); setLastQuestion(last); setStage(nextStage);
      setOwner(identity); setStatus(uid && nextStage === "test" ? "Progreso recuperado de tu cuenta." : "");
    }
    void load();
    return () => { active = false; };
  }, [uid, authReady, pages, identity, retry]);

  useEffect(() => {
    if (!loaded) return;
    if (!uid) {
      try {
        if (stage === "result") sessionStorage.setItem("whatido_progress_v1", JSON.stringify({ answers, finished: true }));
        else sessionStorage.removeItem("whatido_progress_v1");
      } catch { /* optional redirect handoff */ }
      return;
    }
    if (stage !== "test") return;
    const version = ++revision.current;
    setStatus("Guardando progreso…");
    const row = { user_id: uid, answers: answers as NonNullable<Json>, current_page: page, last_question: lastQuestion, updated_at: new Date().toISOString() };
    writes = writes.catch(() => {}).then(async () => {
      const { error } = await supabase.from("test_progress").upsert(row);
      if (version === revision.current) setStatus(error ? "No pudimos guardar tu progreso. Reintentar antes de salir." : "Progreso guardado en tu cuenta.");
      if (error) throw error;
    });
    // Keep failures visible without an unhandled promise rejection.
    void writes.catch(() => {});
  }, [uid, loaded, answers, page, lastQuestion, stage, saveRetry]);

  return { stage, setStage, answers, setAnswers, page, setPage, setLastQuestion, loaded, status,
    retry: () => loaded ? setSaveRetry((n) => n + 1) : setRetry((n) => n + 1) };
}
