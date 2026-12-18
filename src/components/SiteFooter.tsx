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
            <li><strong>Fuente de los datos:</strong> catálogo orientativo de Medellín y su área metropolitana. Los programas con fecha de verificación se contrastaron con páginas oficiales; los demás están pendientes de revisión. Confirma siempre la oferta en la institución.</li>
            <li><strong>Privacidad:</strong> el cálculo del test se hace en tu navegador. Si inicias sesión, tus respuestas y progreso se guardan automáticamente en tu cuenta, junto con tus resultados y carreras favoritas; solo tú puedes verlos. Puedes borrar resultados y favoritas desde "Mi cuenta".</li>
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
