import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export function useFavorites() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["favorites", user?.id];

  const { data: favorites = [] } = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("favorite_careers").select("career, created_at").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const toggle = useMutation({
    mutationFn: async (career: string) => {
      if (!user) throw new Error("Sin sesión");
      if (favorites.some((f) => f.career === career)) {
        const { error } = await supabase.from("favorite_careers").delete().eq("user_id", user.id).eq("career", career);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("favorite_careers").insert({ user_id: user.id, career });
        if (error) throw error;
      }
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });

  const names = new Set(favorites.map((f) => f.career));
  return { favorites, isFavorite: (c: string) => names.has(c), toggle: (c: string) => toggle.mutate(c), pending: toggle.isPending, error: toggle.isError };
}
