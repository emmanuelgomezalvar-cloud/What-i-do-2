import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LoginCard } from "@/components/LoginCard";
import { useAuth } from "@/hooks/use-auth";
import { rutaSegura } from "@/lib/site";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string } =>
    typeof s["redirect"] === "string" ? { redirect: s["redirect"] } : {},
  head: () => ({
    meta: [
      { title: "Iniciar sesión | What I Do?" },
      { name: "description", content: "Inicia sesión con Google para guardar tus resultados del test vocacional y tus carreras favoritas." },
      { property: "og:title", content: "Iniciar sesión | What I Do?" },
      { property: "og:description", content: "Guarda tus resultados del test vocacional y tus carreras favoritas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { redirect } = Route.useSearch();
  const { user } = useAuth();
  const navigate = useNavigate();
  const destino = rutaSegura(redirect ? new URL(redirect, "http://x").pathname : undefined);

  useEffect(() => {
    if (user) navigate({ to: destino, replace: true });
  }, [user, destino, navigate]);

  return (
    <div className="auth-page">
      <div className="modal-card login-card" role="region" aria-labelledby="loginTitle">
        <LoginCard returnTo={destino} />
      </div>
    </div>
  );
}
