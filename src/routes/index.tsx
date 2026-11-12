import { createFileRoute, Link } from "@tanstack/react-router";
import logoAsset from "@/assets/logo.svg.asset.json";
import { LIFE_HACKS, lhTint } from "@/lib/site";
import { useAuth } from "@/hooks/use-auth";

const TITLE = "Test vocacional gratis (RIASEC) y carreras en Antioquia | What I Do?";
const DESC = "Test vocacional gratis de 72 preguntas basado en el modelo Holland (RIASEC). Descubre tus intereses y consulta qué universidades de Antioquia ofrecen cada carrera.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: "72 preguntas, gratis y en pocos minutos. Descubre tu perfil Holland y qué universidades de Antioquia ofrecen tus carreras." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Home,
});

function Home() {
  const { user, openLogin } = useAuth();
  return (
    <div id="home">
      <section className="hero">
        <span className="blob blob-pu" aria-hidden="true"></span>
        <span className="blob blob-or" aria-hidden="true"></span>
        <span className="blob blob-bl" aria-hidden="true"></span>
        <div className="hero-inner">
          <div className="hero-txt">
            <h1 className="hero-title">
              <span className="sr-only">Test vocacional gratis: </span>
              <span className="t-a">Conócete.</span>{" "}
              <span className="t-b">Descubre.</span>{" "}
              <span className="t-c">Elige tu camino.</span>
            </h1>
            <p className="hero-lead">Nuestro test vocacional te ayuda a descubrir tus fortalezas, intereses y las carreras que mejor van contigo.</p>
            <Link to="/test" className="btn-start" style={{ textDecoration: "none" }}>
              Realiza tu test vocacional <span aria-hidden="true">→</span>
            </Link>
            <p className="hero-free"><span aria-hidden="true">🕒</span> 72 preguntas, es gratis y toma unos 15 minutos</p>
          </div>
          <div className="hero-art">
            <img className="hero-logo" src={logoAsset.url} width="300" height="300" alt="" />
            <aside className="hero-chip">
              <strong>¿Qué incluye el test?</strong>
              <p>Evaluación de intereses según el modelo Holland (RIASEC), sugerencias de carreras y un perfil de 3 letras personalizado.</p>
            </aside>
          </div>
        </div>
      </section>

      <div className="container home-body">
        <section className="features" aria-label="Qué puedes hacer en What I Do?">
          <ul className="feat-grid">
            <li>
              <Link className="feat f1" to="/test">
                <span className="feat-ic" aria-hidden="true">🧭</span>
                <h2>Test vocacional</h2>
                <p>Responde preguntas científicamente diseñadas para conocerte mejor.</p>
                <span className="feat-link">Comenzar test →</span>
              </Link>
            </li>
            <li>
              <Link className="feat f2" to="/carreras">
                <span className="feat-ic" aria-hidden="true">🔭</span>
                <h2>Explorar carreras</h2>
                <p>Consulta qué universidades de Antioquia ofrecen cada carrera.</p>
                <span className="feat-link">Explorar →</span>
              </Link>
            </li>
            <li>
              <Link className="feat f3" to="/life-hacks">
                <span className="feat-ic" aria-hidden="true">⚡</span>
                <h2>Life hacks</h2>
                <p>Trucos prácticos de dinero, estudio, productividad y hogar para el día a día.</p>
                <span className="feat-link">Ver hacks →</span>
              </Link>
            </li>
            <li>
              {user ? (
                <Link className="feat f4" to="/cuenta">
                  <span className="feat-ic" aria-hidden="true">♥️</span>
                  <h2>Para ti</h2>
                  <p>Consulta tus resultados guardados y tus carreras favoritas.</p>
                  <span className="feat-link">Ir a mi cuenta →</span>
                </Link>
              ) : (
                <button type="button" className="feat f4" onClick={openLogin} style={{ textAlign: "left", font: "inherit", width: "100%" }}>
                  <span className="feat-ic" aria-hidden="true">♥️</span>
                  <h2>Para ti</h2>
                  <p>Inicia sesión con Google para guardar tus resultados y tus carreras favoritas.</p>
                  <span className="feat-soon on">Iniciar sesión</span>
                </button>
              )}
            </li>
          </ul>
        </section>

        <section className="life-preview">
          <div className="sec-head">
            <h2>Life hacks para tu día a día</h2>
            <Link className="sec-link" to="/life-hacks">Ver todos →</Link>
          </div>
          <ul className="life-grid">
            {LIFE_HACKS.categories.slice(0, 4).map((cat, i) => (
              <li key={cat.id}>
                <Link className={`tip ${lhTint(i)}`} to="/life-hacks" hash={cat.id}>
                  <span className="tip-emoji" aria-hidden="true">{cat.emoji || "📌"}</span>
                  <span>
                    <span className="tip-title">{cat.title}</span>
                    <span className="tip-desc">{cat.desc}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="banner">
          <div>
            <h2>No se trata de adivinar tu futuro, sino de crearlo.</h2>
            <p>Estamos aquí para acompañarte.</p>
          </div>
          <div className="banner-art" aria-hidden="true">
            <span className="banner-dash"></span>
            <svg className="banner-plane" width="54" height="54" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M2 21L23 12L2 3L8 12L2 21Z" fill="white" opacity="0.95" />
            </svg>
          </div>
        </section>
      </div>
    </div>
  );
}
