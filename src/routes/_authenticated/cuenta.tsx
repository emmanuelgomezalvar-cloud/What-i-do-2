import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { nombreVisible, useAuth } from "@/hooks/use-auth";
import { useFavorites } from "@/hooks/use-favorites";
import { AVATAR_PREFIX } from "@/hooks/use-avatar";
import { Avatar } from "@/components/Avatar";
import { ResultView } from "@/components/ResultView";
import type { ResultadoCompleto } from "@/lib/riasec";

export const Route = createFileRoute("/_authenticated/cuenta")({
  head: () => ({
    meta: [
      { title: "Mi cuenta | What I Do?" },
      { name: "description", content: "Tus resultados del test vocacional y tus carreras favoritas." },
      { property: "og:title", content: "Mi cuenta | What I Do?" },
      { property: "og:description", content: "Tus resultados del test vocacional y tus carreras favoritas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Cuenta,
});

function Cuenta() {
  return (
    <div className="account">
      <ProfileCard />
      <Results />
      <Favorites />
    </div>
  );
}

function ProfileCard() {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const name = nombreVisible(user, profile);
  const [draft, setDraft] = useState(name);
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => setDraft(name), [name]);

  const save = useMutation({
    mutationFn: async (patch: { display_name?: string; avatar_url?: string | null }) => {
      const { error } = await supabase.from("profiles").upsert({ id: user!.id, ...patch });
      if (error) throw error;
    },
    onSuccess: () => { setMsg("Cambios guardados."); qc.invalidateQueries({ queryKey: ["profile", user?.id] }); },
    onError: () => setMsg("No se pudieron guardar los cambios."),
  });

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) { setMsg("Elige una imagen (JPG, PNG o WebP)."); return; }
    if (file.size > 5 * 1024 * 1024) { setMsg("La foto debe pesar menos de 5 MB."); return; }
    setMsg("Subiendo foto…");
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${user.id}/avatar-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type });
    if (error) { setMsg("No se pudo subir la foto."); return; }
    save.mutate({ avatar_url: AVATAR_PREFIX + path });
  }

  return (
    <section className="account-head" aria-label="Tu perfil">
      <Avatar src={profile?.avatar_url} name={name} large />
      <div className="grow">
        <h1>Hola, {name}</h1>
        <p>{user?.email}</p>
        <form className="account-form" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) save.mutate({ display_name: draft.trim().slice(0, 80) }); }}>
          <label className="sr-only" htmlFor="displayName">Tu nombre</label>
          <input id="displayName" type="text" value={draft} maxLength={80} onChange={(e) => setDraft(e.target.value)} />
          <button className="btn-solid" type="submit" disabled={save.isPending || !draft.trim() || draft.trim() === name}>Guardar nombre</button>
          <button className="btn-soft" type="button" onClick={() => fileRef.current?.click()}>Cambiar foto</button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
        </form>
        {msg && <p role="status" style={{ marginTop: 8 }}>{msg}</p>}
      </div>
    </section>
  );
}

function Results() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState<string | null>(null);
  const { data = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["results", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("test_results").select("id, codigo, resultado, created_at").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("test_results").delete().eq("id", id);
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["results", user?.id] }),
  });

  return (
    <section className="account-section" id="resultados">
      <h2>Mis resultados</h2>
      {isError ? <p role="alert">No pudimos cargar tus resultados. <button className="btn-soft" onClick={() => refetch()}>Reintentar</button></p> : isLoading ? (
        <p className="account-empty">Cargando…</p>
      ) : data.length === 0 ? (
        <p className="account-empty">Aún no tienes resultados guardados. <Link to="/test" className="sec-link">Hacer el test →</Link></p>
      ) : (
        <ul className="history">
          {data.map((r) => {
            const res = r.resultado as unknown as ResultadoCompleto;
            const top = res.carreras_por_nivel?.flatMap((n) => n.carreras).slice(0, 3) ?? [];
            const fecha = new Date(r.created_at).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
            return (
              <li className="history-item" key={r.id} data-testid={`result-${r.id}`}>
                <div className="history-row">
                  <span className="history-code">{r.codigo || "—"}</span>
                  <div className="history-meta">
                    <strong>{fecha}</strong>
                    {top.length ? top.join(" · ") : "Sin carreras sugeridas en este intento"}
                  </div>
                  <button className="btn-soft" type="button" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                    {open === r.id ? "Ocultar" : "Ver detalle"}
                  </button>
                  <button className="btn-danger" type="button" disabled={remove.isPending} onClick={() => confirm("¿Borrar este resultado?") && remove.mutate(r.id)}>Borrar</button>
                </div>
                {open === r.id && <div className="history-detail"><ResultView res={res} /></div>}
              </li>
            );
          })}
        </ul>
      )}
      {remove.isError && <p role="alert">No pudimos borrar el resultado. Inténtalo de nuevo.</p>}
    </section>
  );
}

function Favorites() {
  const { favorites, toggle, pending, error } = useFavorites();
  return (
    <section className="account-section" id="favoritas">
      <h2>Carreras favoritas</h2>
      {favorites.length === 0 ? (
        <p className="account-empty">Todavía no guardas carreras. En tu resultado del test, toca "♡ Guardar" en las que te interesen.</p>
      ) : (
        <ul className="fav-list">
          {favorites.map((f) => (
            <li key={f.career}>
              <strong>{f.career}</strong>
              <span className="fav-actions">
                <Link to="/carreras" search={{ q: f.career }}>Dónde estudiarla →</Link>
                <button className="btn-danger" type="button" disabled={pending} onClick={() => toggle(f.career)}>Quitar</button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert">No pudimos actualizar tus favoritas. Inténtalo de nuevo.</p>}
    </section>
  );
}
