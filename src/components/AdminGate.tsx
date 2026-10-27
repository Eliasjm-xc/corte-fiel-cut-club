import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAdmin } from "@/hooks/useAdmin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AdminGate({ children }: { children: ReactNode }) {
  const { session, isAdmin, loading } = useAdmin();
  if (loading) return <div className="p-10 text-center text-muted-foreground">Cargando…</div>;
  if (!session) return <LoginForm />;
  if (!isAdmin)
    return (
      <div className="mx-auto max-w-sm p-10 text-center">
        <p className="text-muted-foreground">Esta cuenta no tiene acceso de barbero.</p>
        <Button variant="secondary" className="mt-4" onClick={() => supabase.auth.signOut()}>Cerrar sesión</Button>
      </div>
    );
  return <>{children}</>;
}

function LoginForm() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) toast.error("Correo o contraseña incorrectos");
    } else {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { emailRedirectTo: `${window.location.origin}/admin` },
      });
      if (error) toast.error(error.message);
      else if (!data.session) toast.success("Revisa tu correo para confirmar la cuenta");
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5">
      <form onSubmit={submit} className="space-y-4 rounded-xl border border-primary/40 bg-card p-6 shadow-brass">
        <h1 className="text-4xl">{mode === "in" ? "Acceso barbero" : "Crear cuenta de barbero"}</h1>
        <div><Label htmlFor="em">Correo</Label><Input id="em" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><Label htmlFor="pw">Contraseña</Label><Input id="pw" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <Button type="submit" disabled={busy} className="w-full bg-brass font-semibold">{mode === "in" ? "Entrar" : "Crear cuenta"}</Button>
        <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")} className="w-full text-xs text-muted-foreground hover:text-primary">
          {mode === "in" ? "¿Primera vez? Crear cuenta" : "Ya tengo cuenta"}
        </button>
      </form>
    </main>
  );
}
