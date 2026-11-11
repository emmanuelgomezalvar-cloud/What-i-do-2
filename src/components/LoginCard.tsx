import { useState } from "react";
import { lovable } from "@/integrations/lovable";
import { GoogleButton } from "@/components/GoogleButton";

export const AFTER_LOGIN_KEY = "whatido_after_login";

/** Contenido del inicio de sesión (se usa en la ventana emergente y en /auth). */
export function LoginCard({ returnTo, onDone }: { returnTo?: string; onDone?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signIn() {
    setBusy(true);
    setError("");
    try {
      if (returnTo) sessionStorage.setItem(AFTER_LOGIN_KEY, returnTo);
      // Vuelve a la misma página pública donde estaba la persona
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin + window.location.pathname,
      });
      if (result.error) {
        setError("No se pudo iniciar sesión con Google. Inténtalo de nuevo.");
        return;
      }
      if (result.redirected) return;
      onDone?.();
    } catch {
      setError("No se pudo iniciar sesión con Google. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <img className="login-mark" src="/favicon.svg" width="56" height="56" alt="" />
      <h3 id="loginTitle">Inicia sesión en What I Do?</h3>
      <p>Tu cuenta es gratis y te permite:</p>
      <ul className="login-perks">
        <li><span aria-hidden="true">📊</span> Guardar los resultados de cada test que hagas</li>
        <li><span aria-hidden="true">♥️</span> Guardar tus carreras favoritas</li>
        <li><span aria-hidden="true">👤</span> Tener tu perfil con nombre y foto</li>
      </ul>
      <GoogleButton onClick={signIn} disabled={busy} />
      {error && <p className="login-error" role="alert">{error}</p>}
      <p className="login-fine">Puedes seguir usando el test sin cuenta. Solo guardamos tus resultados si inicias sesión.</p>
    </>
  );
}
