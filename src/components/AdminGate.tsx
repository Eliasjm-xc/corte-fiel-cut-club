import { useState, type ReactNode } from "react";
import { CheckCircle2, Mail } from "lucide-react";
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
  return <><div role="status" className="mx-auto flex max-w-3xl items-center gap-2 px-5 pt-5 text-primary"><CheckCircle2 className="size-5" />Correo confirmado. Ya tienes acceso al panel.</div>{children}</>;
}

function LoginForm() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [resending, setResending] = useState(false);

  async function resend() {
    const address = email.trim();
    if (!address || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setNotice("Escribe el correo con el que creaste tu cuenta.");
      return;
    }
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email: address, options: { emailRedirectTo: `${window.location.origin}/admin` } });
      if (error) {
        setNotice(error.status === 429 ? "Espera unos minutos antes de volver a solicitar el correo." : "No se pudo reenviar el correo. Inténtalo de nuevo.");
      } else {
        setNotice("Solicitud enviada. Si tu cuenta está pendiente, recibirás un correo: pulsa Confirmar cuenta y vuelve aquí. Revisa también correo no deseado.");
      }
    } catch {
      setNotice("No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setResending(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    try {
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) setNotice(error.code === "email_not_confirmed" ? "Tu correo aún no está confirmado. Abre el correo de confirmación o solicita otro abajo." : "Correo o contraseña incorrectos. Revisa tus datos y confirma tu correo si aún no lo has hecho.");
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}/admin` },
      });
      if (error) toast.error(error.message);
      else if (!data.session) setNotice("Cuenta creada; correo pendiente de confirmación. Abre el correo recibido y pulsa Confirmar cuenta para entrar.");
    }
    } catch {
      setNotice("No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5">
      <form onSubmit={submit} className="space-y-4 rounded-lg border border-primary/40 bg-card p-6 shadow-brass">
        <h1 className="text-4xl">{mode === "in" ? "Acceso barbero" : "Crear cuenta de barbero"}</h1>
        <div><Label htmlFor="em">Correo</Label><Input id="em" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><Label htmlFor="pw">Contraseña</Label><Input id="pw" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <Button type="submit" disabled={busy} className="w-full bg-brass font-semibold">{mode === "in" ? "Entrar" : "Crear cuenta"}</Button>
        {notice && <p role="status" aria-live="polite" className="text-sm text-foreground">{notice}</p>}
        <Button type="button" variant="outline" disabled={resending || busy} onClick={resend} className="h-auto w-full whitespace-normal"><Mail className="size-4 shrink-0" />{resending ? "Enviando…" : "Reenviar correo de confirmación"}</Button>
        <Button variant="ghost" type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setNotice(""); }} className="w-full text-xs text-muted-foreground hover:text-primary">
          {mode === "in" ? "¿Primera vez? Crear cuenta" : "Ya tengo cuenta"}
        </Button>
      </form>
    </main>
  );
}
