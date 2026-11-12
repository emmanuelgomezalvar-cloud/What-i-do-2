import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-col site-footer-about">
          <span className="site-footer-brand">What I Do?</span>
          <p>Test vocacional basado en el modelo RIASEC de John Holland y guía de carreras de las universidades de Medellín y su área metropolitana.</p>
        </div>
        <nav className="site-footer-col" aria-label="Pie de página">
          <h4>Explora</h4>
          <ul>
            <li><Link to="/test">Test vocacional</Link></li>
            <li><Link to="/carreras">Carreras</Link></li>
            <li><Link to="/life-hacks">Life hacks</Link></li>
          </ul>
        </nav>
        <div className="site-footer-col">
          <h4>Información</h4>
          <ul>
            <li><strong>Fuente de los datos:</strong> oferta de programas recopilada de los sitios oficiales de cada universidad (Medellín y área metropolitana, octubre 2026). Puede cambiar: confirma siempre en la página de la institución.</li>
            <li><strong>Privacidad:</strong> tus respuestas del test se procesan en tu navegador. Solo si inicias sesión, tu resultado y tus carreras favoritas se guardan en tu cuenta, y solo tú puedes verlos. Puedes borrarlos cuando quieras desde "Mi cuenta".</li>
          </ul>
        </div>
      </div>
      <div className="site-footer-legal">
        <p><strong>Aviso:</strong> el test RIASEC es una orientación, no un diagnóstico ni una decisión definitiva. Úsalo como punto de partida y complementa con un orientador profesional.</p>
        <div>© <strong>What I Do?</strong> · 2026</div>
      </div>
    </footer>
  );
}
