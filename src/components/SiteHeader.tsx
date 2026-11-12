import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { nombreVisible, useAuth } from "@/hooks/use-auth";
import { Avatar } from "@/components/Avatar";
import { Modal } from "@/components/Modal";

export function SiteHeader() {
  const [navOpen, setNavOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const { user, profile, ready, openLogin, signOut } = useAuth();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cerrar = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("click", cerrar);
    return () => document.removeEventListener("click", cerrar);
  }, []);

  const close = () => { setNavOpen(false); setMenuOpen(false); };
  const name = nombreVisible(user, profile);
  const link = { className: "topnav-link", activeProps: { className: "topnav-link active" }, onClick: close };

  return (
    <header>
      <nav className="topnav" aria-label="Principal">
        <div className="topnav-inner">
          <Link className="topnav-brand" to="/" onClick={close} aria-label="What I Do? - Inicio">
            <img className="topnav-logo" src="/favicon.svg" width="36" height="36" alt="" />
            <span className="topnav-brand-text"><strong>What</strong> <em>I Do?</em></span>
          </Link>

          <button type="button" className="topnav-toggle" aria-label={navOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={navOpen} aria-controls="topnavLinks" onClick={() => setNavOpen((o) => !o)}>
            {navOpen ? "✕" : "☰"}
          </button>

          <div className={`topnav-links${navOpen ? " open" : ""}`} id="topnavLinks">
            <Link to="/" activeOptions={{ exact: true }} {...link}>Inicio</Link>
            <Link to="/test" {...link}>Test vocacional</Link>
            <Link to="/carreras" {...link}>Explorar carreras</Link>
            <Link to="/life-hacks" {...link}>Life hacks</Link>
            <button type="button" className="topnav-link" onClick={() => { close(); setCreditsOpen(true); }}>Sobre nosotros</button>
            {user ? (
              <div className="user-menu" ref={menuRef}>
                <button type="button" className="user-chip" aria-expanded={menuOpen} aria-haspopup="menu"
                  onClick={() => setMenuOpen((o) => !o)}>
                  <Avatar src={profile?.avatar_url} name={name} />
                  <span className="user-chip-name">{name}</span>
                </button>
                {menuOpen && (
                  <div className="user-dropdown" role="menu">
                    <Link to="/cuenta" role="menuitem" onClick={close}>Mi cuenta</Link>
                    <Link to="/cuenta" hash="resultados" role="menuitem" onClick={close}>Mis resultados</Link>
                    <Link to="/cuenta" hash="favoritas" role="menuitem" onClick={close}>Carreras favoritas</Link>
                    <button type="button" role="menuitem" onClick={() => { close(); signOut(); }}>Cerrar sesión</button>
                  </div>
                )}
              </div>
            ) : (
              <button type="button" className="topnav-login" disabled={!ready} onClick={() => { close(); openLogin(); }}>
                Iniciar sesión
              </button>
            )}
          </div>
        </div>
      </nav>

      <Modal open={creditsOpen} onClose={() => setCreditsOpen(false)} labelledBy="creditsModalTitle">
        <h3 id="creditsModalTitle">Sobre nosotros</h3>
        <p>What I Do? es un test vocacional pensado para ayudarte a explorar tus aptitudes, intereses y proyección laboral de forma simple y honesta.</p>
        <p>72 preguntas, gratis y sin necesidad de registrarte. Si inicias sesión con Google, guardamos tus resultados y carreras favoritas en tu cuenta para que puedas consultarlos cuando quieras. Hecho con cariño para quienes están eligiendo qué estudiar o hacia dónde encaminar su carrera.</p>
        <button className="btn-start" style={{ marginTop: ".5rem" }} onClick={() => setCreditsOpen(false)}>Entendido</button>
      </Modal>
    </header>
  );
}
