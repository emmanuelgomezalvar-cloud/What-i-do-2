import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Modal } from "@/components/Modal";
import { AFTER_LOGIN_KEY, LoginCard } from "@/components/LoginCard";
import { flushTestProgress } from "@/hooks/use-test-progress";

export interface Profile { id: string; display_name: string | null; avatar_url: string | null }

interface AuthState {
  user: User | null;
  ready: boolean;
  profile: Profile | null;
  openLogin: () => void;
  signOut: () => Promise<void>;
}

const AuthCtx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const router = useRouter();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      setReady(true);
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
      if (event === "SIGNED_IN") {
        setLoginOpen(false);
        const destino = sessionStorage.getItem(AFTER_LOGIN_KEY);
        if (destino) {
          sessionStorage.removeItem(AFTER_LOGIN_KEY);
          if (destino.startsWith("/") && !destino.startsWith("//") && destino !== window.location.pathname) {
            navigate({ to: destino });
          }
        }
      }
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient, navigate]);

  const user = session?.user ?? null;
  const { data: profile = null } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("id, display_name, avatar_url").eq("id", user!.id).maybeSingle();
      if (error) throw error;
      return data as Profile | null;
    },
  });

  const signOut = useCallback(async () => {
    try { await flushTestProgress(); } catch { alert("No pudimos guardar tu progreso. Vuelve al test y reintenta antes de cerrar sesión."); return; }
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }, [queryClient, navigate]);

  const value = useMemo<AuthState>(
    () => ({ user, ready, profile, openLogin: () => setLoginOpen(true), signOut }),
    [user, ready, profile, signOut],
  );

  return (
    <AuthCtx.Provider value={value}>
      {children}
      <Modal open={loginOpen} onClose={() => setLoginOpen(false)} labelledBy="loginTitle" className="login-card">
        <LoginCard onDone={() => setLoginOpen(false)} />
      </Modal>
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}

/** Nombre a mostrar: el del perfil, o el de Google, o el inicio del correo. */
export function nombreVisible(user: User | null, profile: Profile | null) {
  return (
    profile?.display_name ||
    (user?.user_metadata?.["full_name"] as string | undefined) ||
    user?.email?.split("@")[0] ||
    "Mi cuenta"
  );
}
