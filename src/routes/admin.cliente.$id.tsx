import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Copy, ImagePlus, MessageCircle, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AdminGate } from "@/components/AdminGate";
import { StampCard } from "@/components/StampCard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useEffect, useState } from "react";
import { buildMessage, rewardForCut, TOTAL_CUTS, whatsappLink } from "@/lib/loyalty";

export const Route = createFileRoute("/admin/cliente/$id")({
  head: () => ({
    meta: [
      { title: "Cliente · JM BARBER" },
      { name: "description", content: "Tarjeta, mensajes y fotos del cliente." },
      { property: "og:title", content: "Cliente · JM BARBER" },
      { property: "og:description", content: "Tarjeta, mensajes y fotos del cliente." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <AdminGate>
      <ClientPage />
    </AdminGate>
  ),
});

function ClientPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: c, refetch } = useQuery({
    queryKey: ["client", id],
    queryFn: async () => (await supabase.from("clients").select("*").eq("id", id).single()).data,
  });
  const { data: photos = [], refetch: refetchPhotos } = useQuery({
    queryKey: ["photos", id],
    queryFn: async () => {
      const { data } = await supabase.from("cut_photos").select("*").eq("client_id", id).order("created_at", { ascending: false });
      if (!data?.length) return [];
      const { data: signed } = await supabase.storage.from("cortes").createSignedUrls(data.map((p) => p.path), 3600);
      return data.map((p, i) => ({ ...p, url: signed?.[i]?.signedUrl ?? "" }));
    },
  });
  const [msg, setMsg] = useState("");
  useEffect(() => { if (c) setMsg(buildMessage(c.first_name, c.stamps, c.code)); }, [c]);

  if (!c) return <div className="p-10 text-center text-muted-foreground">Cargando…</div>;

  async function setStamps(stamps: number, extra: Record<string, unknown> = {}) {
    const { error } = await supabase.from("clients").update({ stamps, ...extra }).eq("id", id);
    if (error) {
      toast.error("No se pudo actualizar");
      return;
    }
    refetch();
    qc.invalidateQueries({ queryKey: ["clients"] });
  }

  function toggle(n: number) {
    if (!c) return;
    if (n <= c.stamps) {
      setStamps(n - 1);
      return;
    }
    const r = rewardForCut(n);
    setStamps(n, { last_visit: new Date().toISOString() });
    toast.success(r === "free" ? `Corte ${n}: ¡GRATIS!` : r === "discount" ? `Corte ${n}: 30% de descuento` : `Corte ${n} marcado`);
  }

  async function upload(files: FileList | null) {
    if (!files) return;
    for (const file of Array.from(files)) {
      const path = `${id}/${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}`;
      const { error } = await supabase.storage.from("cortes").upload(path, file);
      if (error) { toast.error("No se pudo subir la foto"); continue; }
      await supabase.from("cut_photos").insert({ client_id: id, path });
    }
    toast.success("Fotos guardadas");
    refetchPhotos();
  }

  async function removePhoto(pid: string, path: string) {
    await supabase.storage.from("cortes").remove([path]);
    await supabase.from("cut_photos").delete().eq("id", pid);
    refetchPhotos();
  }

  async function deleteClient() {
    if (!confirm("¿Eliminar este cliente y sus fotos?")) return;
    if (photos.length) await supabase.storage.from("cortes").remove(photos.map((p) => p.path));
    await supabase.from("clients").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["clients"] });
    navigate({ to: "/admin" });
  }

  const cardUrl = typeof window !== "undefined" ? `${window.location.origin}/tarjeta/${c.code}` : "";

  return (
    <main className="mx-auto min-h-screen max-w-2xl space-y-6 px-5 py-8">
      <Link to="/admin" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="size-4" /> Clientes
      </Link>
      <div>
        <h1 className="text-5xl">{c.first_name} {c.last_name}</h1>
        <p className="text-sm text-muted-foreground">
          <a href={`tel:${c.phone}`} className="hover:text-primary">{c.phone}</a>
          {c.instagram_bonus && " · Bono Instagram ✓"} · Tarjetas completas: {c.cards_completed}
        </p>
      </div>

      <StampCard stamps={c.stamps} onToggle={toggle} />
            {c.sigue_instagram && !c.instagram_bonus && (
        <section className="rounded-xl border border-amber-300 bg-amber-50 p-5">
          <h2 className="text-2xl">⚠️ Pendiente de verificar Instagram</h2>
          <p className="mt-1 text-sm text-muted-foreground">Este cliente dice que te sigue en Instagram. Verifica en tu Instagram que de verdad te siga antes de darle el bono.</p>
          <div className="mt-3 flex gap-2">
            <Button className="flex-1 bg-green-600" onClick={async () => {
              const { error } = await supabase.from("clients").update({ stamps: c.stamps + 2, instagram_bonus: true }).eq("id", id);
              if (error) { toast.error("No se pudo confirmar"); return; }
              toast.success("¡Bono confirmado! +2 cortes");
              refetch();
            }}>✅ Sí me sigue, dar +2 cortes</Button>
            <Button variant="outline" className="flex-1" onClick={async () => {
              await supabase.from("clients").update({ sigue_instagram: false }).eq("id", id);
              toast.success("Marcado como que no sigue");
              refetch();
            }}>❌ No me sigue</Button>
          </div>
          <a href={`https://www.instagram.com/${"jmbarber_s"}/followers/`} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-primary underline">Ver mis seguidores en Instagram</a>
        </section>
      )}
      <p className="-mt-3 text-center text-xs text-muted-foreground">Toca un círculo para palomear el corte (o quitarlo).</p>
      {c.stamps >= TOTAL_CUTS && (
        <Button className="w-full bg-brass" onClick={() => setStamps(0, { cards_completed: c.cards_completed + 1 })}>
          <RotateCcw /> Empezar tarjeta nueva
        </Button>
      )}

      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="mb-1 text-3xl">Código del cliente</h2>
        <div className="flex items-center gap-3">
          <span className="font-display text-4xl tracking-widest text-primary">{c.code}</span>
          <Button size="sm" variant="secondary" onClick={() => { navigator.clipboard.writeText(cardUrl); toast.success("Enlace copiado"); }}>
            <Copy /> Copiar enlace
          </Button>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="mb-2 text-3xl">Mensaje para el cliente</h2>
        <Textarea rows={4} value={msg} onChange={(e) => setMsg(e.target.value)} />
        <div className="mt-3 flex gap-2">
          <Button asChild className="flex-1 bg-brass">
            <a href={whatsappLink(c.phone, msg + " " + cardUrl)} target="_blank" rel="noreferrer"><MessageCircle /> Enviar por WhatsApp</a>
          </Button>
          <Button variant="secondary" onClick={() => { navigator.clipboard.writeText(msg); toast.success("Mensaje copiado"); }}><Copy /></Button>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-3xl">Fotos de cortes</h2>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-secondary px-3 py-2 text-sm hover:bg-secondary/80">
            <ImagePlus className="size-4" /> Subir
            <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
          </label>
        </div>
        {photos.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Aún no hay fotos.</p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {photos.map((p) => (
              <div key={p.id} className="group relative aspect-square overflow-hidden rounded-md">
                <a href={p.url} target="_blank" rel="noreferrer"><img src={p.url} alt="Corte" className="size-full object-cover" /></a>
                <button onClick={() => removePhoto(p.id, p.path)} aria-label="Borrar foto" className="absolute right-1 top-1 rounded bg-background/80 p-1 text-destructive">
                  <Trash2 className="size-4" />
                </button>
                <span className="absolute bottom-0 left-0 bg-background/80 px-1 text-[10px]">{new Date(p.created_at).toLocaleDateString("es-MX")}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <Button variant="ghost" className="w-full text-destructive" onClick={deleteClient}><Trash2 /> Eliminar cliente</Button>
    </main>
  );
}
