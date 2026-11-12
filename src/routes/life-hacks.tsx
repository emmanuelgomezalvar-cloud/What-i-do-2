import { useEffect, useState } from "react";
import { createFileRoute, Link, useLocation, useNavigate } from "@tanstack/react-router";
import { LIFE_HACKS, lhTint, type LifeHack, type LifeHackCategory } from "@/lib/site";
import { Modal } from "@/components/Modal";

const TITLE = "Life hacks para ahorrar, estudiar y organizarte | What I Do?";
const DESC = "Trucos prácticos de dinero, economía, productividad y hogar para estudiantes: pequeños cambios con grandes resultados.";

export const Route = createFileRoute("/life-hacks")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/life-hacks" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/life-hacks" }],
  }),
  component: LifeHacks,
});

function LifeHacks() {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const valido = (id: string) => id === "todos" || LIFE_HACKS.categories.some((c) => c.id === id);
  const [active, setActive] = useState("todos");
  const [open, setOpen] = useState<{ cat: LifeHackCategory; hack: LifeHack } | null>(null);

  useEffect(() => {
    const id = decodeURIComponent(hash || "");
    setActive(id && valido(id) ? id : "todos");
  }, [hash]);

  const elegir = (id: string) => {
    setActive(id);
    navigate({ to: "/life-hacks", hash: id === "todos" ? undefined : id, replace: true, resetScroll: false });
  };

  const tabs = [{ id: "todos", label: "Todos" }, ...LIFE_HACKS.categories.map((c) => ({ id: c.id, label: c.tab || c.title }))];
  const items = LIFE_HACKS.categories.flatMap((cat, ci) =>
    active !== "todos" && cat.id !== active ? [] : cat.hacks.map((h) => ({ cat, ci, h })),
  );

  return (
    <div id="lifeHacks">
      <div className="lh-panel">
        <span className="lh-blob" aria-hidden="true"></span>
        <h1 className="lh-title">Life hacks para ahorrar, estudiar y organizarte</h1>
        <p className="lh-sub">Pequeños cambios, grandes resultados. Elige un truco para ver cómo se hace.</p>
        <div className="lh-tabs" role="group" aria-label="Categorías de life hacks">
          {tabs.map((t) => (
            <button key={t.id} type="button" className="lh-tab" aria-pressed={t.id === active} onClick={() => elegir(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <ul className="lh-grid">
          {items.map(({ cat, ci, h }) => (
            <li key={cat.id + h.title}>
              <button type="button" className={`lh-card ${lhTint(ci)}`} onClick={() => setOpen({ cat, hack: h })}>
                <span className="lh-card-ic" aria-hidden="true">{h.emoji || cat.emoji || "📌"}</span>
                <span>
                  <span className="lh-card-title">{h.title}</span>
                  <span className="lh-card-desc">{h.resumen || ""}</span>
                  <span className="lh-card-more">Ver cómo hacerlo →</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="lh-count" aria-live="polite">{items.length === 1 ? "1 life hack" : `${items.length} life hacks`}</p>
        <Link className="home-back" to="/">← Volver al inicio</Link>
      </div>

      <Modal open={!!open} onClose={() => setOpen(null)} labelledBy="hackModalTitle" className="hack-card">
        {open && (
          <>
            <div className="hack-emoji" aria-hidden="true">{open.hack.emoji || open.cat.emoji || "📌"}</div>
            <span className="hack-cat">{open.cat.tab || open.cat.title}</span>
            <h3 id="hackModalTitle">{open.hack.title}</h3>
            <p>{open.hack.text}</p>
            <button className="btn-start" style={{ marginTop: ".5rem" }} onClick={() => setOpen(null)}>Entendido</button>
          </>
        )}
      </Modal>
    </div>
  );
}
