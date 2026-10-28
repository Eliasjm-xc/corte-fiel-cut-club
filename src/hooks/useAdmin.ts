import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export function useAdmin() {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const check = async (s: Session | null) => {
      if (s) {
        const { data, error } = await supabase.auth.getUser();
        if (error || !data.user?.email_confirmed_at) s = null;
      }
      setSession(s);
      if (!s) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", s.user.id).eq("role", "admin").maybeSingle();
      setIsAdmin(!!data);
      setLoading(false);
    };
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setTimeout(() => check(s), 0);
    });
    supabase.auth.getSession().then(({ data }) => check(data.session));
    const refresh = () => { void supabase.auth.getSession().then(({ data }) => check(data.session)); };
    window.addEventListener("focus", refresh);
    return () => { sub.subscription.unsubscribe(); window.removeEventListener("focus", refresh); };
  }, []);

  return { session, isAdmin, loading };
}
