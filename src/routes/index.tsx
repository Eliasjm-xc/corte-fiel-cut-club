import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Clock, Instagram, MapPin, Phone, Scissors } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { BUSINESS, INSTAGRAM_BONUS_CUTS } from "@/lib/loyalty";
import { registerClient } from "@/lib/public.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "JM BARBER · Precios, horario y tarjeta de cliente" },
      { name: "description", content: "Cortes, barba y diseños en Cordillera de Los Andes #616. Regístrate y gana cortes con tu tarjeta de cliente frecuente." },
      { property: "og:title", content: "JM BARBER · Tarjeta de cliente frecuente" },
      { property: "og:description", content: "Regístrate, junta 10 cortes: el 5º con 30% y el 10º gratis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [form, setForm] = useState({ first_name: "", last_name: "", phone: "", follows_instagram: false });
  const [loading, setLoading] = useState(false);

    async function onRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await registerClient({ data: form });
      toast.success(r.existing ? "Ya estabas registrado" : "¡Registro listo!");
      navigate({ to: "/tarjeta/$code", params: { code: r.code } });
    } catch (err) {
      console.error(err);
      toast.error("Error: " + (err as any)?.message);
    } finally {
      setLoading(false);
    }
  }
  return (
    <main className="min-h-screen">
      <div className="h-2 bg-pole" />
      <header className="mx-auto max-w-5xl px-5 pb-10 pt-12 text-center">
       <img src="/jm_barber_logo_cutout.png" alt="JM BARBER SHOP" className="mx-auto mb-3 size-32 rounded-full object-cover" />
<h1 className="text-6xl text-foreground md:text-8xl">{BUSINESS.name}</h1>
        <p className="mt-2 text-muted-foreground">Cortes clásicos y modernos · Monterrey</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm">
          <a href={`tel:+${BUSINESS.phoneIntl}`} className="flex items-center gap-2 rounded-full border border-border px-4 py-2 hover:border-primary">
            <Phone className="size-4 text-primary" /> {BUSINESS.phone}
          </a>
          <a href={`https://maps.google.com/?q=${encodeURIComponent(BUSINESS.address + ", Monterrey")}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-full border border-border px-4 py-2 hover:border-primary">
            <MapPin className="size-4 text-primary" /> {BUSINESS.address}
          </a>
          <a href={BUSINESS.instagramUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-full border border-border px-4 py-2 hover:border-primary">
            <Instagram className="size-4 text-primary" /> @{BUSINESS.instagram}
          </a>
        </div>
      </header>

      <section className="mx-auto grid max-w-5xl gap-6 px-5 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-4xl text-primary">Precios</h2>
          <ul className="space-y-3">
            {BUSINESS.prices.map((p) => (
              <li key={p.name} className="flex items-baseline gap-2">
                <span className="font-medium">{p.name}</span>
                <span className="flex-1 border-b border-dotted border-border" />
                <span className="font-display text-2xl text-foreground">${p.price}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-4xl text-primary"><Clock className="size-6" /> Horario</h2>
          <ul className="space-y-3">
          {BUSINESS.hours.map((h: any) => (
  <li key={h.days} className={`flex justify-between rounded-lg px-2 py-1 ${h.highlight ? "bg-amber-100 font-bold text-amber-800 border border-amber-300" : ""}`}>
    <span className="font-medium">{h.days} {h.highlight ? "⭐" : ""}</span>
    <span>{h.time}</span>
  </li>
))}
          </ul>
        </div>
      </section>

      <section className="mx-auto mt-10 grid max-w-5xl gap-6 px-5 pb-16 md:grid-cols-2">
        <form onSubmit={onRegister} className="space-y-4 rounded-xl border border-primary/40 bg-card p-6 shadow-brass">
          <h2 className="text-4xl text-foreground">Tarjeta de cliente frecuente</h2>
          <p className="text-sm text-muted-foreground">
            Junta 10 cortes: el <b className="text-accent">5º con 30%</b> y el <b className="text-primary">10º gratis</b>.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="fn">Nombre</Label><Input id="fn" required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} /></div>
            <div><Label htmlFor="ln">Apellido</Label><Input id="ln" required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} /></div>
          </div>
          <div><Label htmlFor="ph">Teléfono</Label><Input id="ph" type="tel" required placeholder="81 1234 5678" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <label className="flex items-start gap-3 rounded-lg border border-dashed border-accent/60 p-3 text-sm">
            <Checkbox checked={form.follows_instagram} onCheckedChange={(v) => setForm({ ...form, follows_instagram: v === true })} className="mt-0.5" />
            <span>
              <Instagram className="mr-1 inline size-4 text-accent" />
              Ya sigo a{" "}
              <a href={BUSINESS.instagramUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-primary">
                @{BUSINESS.instagram}
              </a>{" "}
              en Instagram — <b className="text-primary">¡{INSTAGRAM_BONUS_CUTS} cortes de regalo en mi tarjeta!</b>
            </span>
          </label>
          <Button type="submit" disabled={loading} className="w-full bg-brass font-semibold">
            {loading ? "Registrando…" : "Crear mi tarjeta"}
          </Button>
        </form>

        <div className="flex flex-col justify-center rounded-xl border border-border bg-card p-6">
          <h2 className="text-4xl text-foreground">¿Ya tienes código?</h2>
          <p className="mb-4 text-sm text-muted-foreground">Escribe tu código para ver tu avance.</p>
          <form onSubmit={(e) => { e.preventDefault(); if (code.trim()) navigate({ to: "/tarjeta/$code", params: { code: code.trim().toUpperCase() } }); }} className="flex gap-2">
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Ej. K7M2QX" className="font-display text-xl tracking-widest uppercase" />
            <Button type="submit" variant="secondary">Ver</Button>
          </form>
        </div>
      </section>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        <Link to="/admin" className="hover:text-primary">Acceso barbero</Link>
      </footer>
    </main>
  );
}
