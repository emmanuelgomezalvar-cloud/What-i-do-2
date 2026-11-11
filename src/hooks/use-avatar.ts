import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const AVATAR_PREFIX = "storage:";

/** Convierte el avatar guardado (URL de Google o foto subida) en una URL que se puede mostrar. */
export function useAvatarUrl(avatar: string | null | undefined) {
  const esSubida = !!avatar && avatar.startsWith(AVATAR_PREFIX);
  const { data } = useQuery({
    queryKey: ["avatar-url", avatar],
    enabled: esSubida,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("avatars").createSignedUrl(avatar!.slice(AVATAR_PREFIX.length), 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  if (!avatar) return null;
  return esSubida ? (data ?? null) : avatar;
}
