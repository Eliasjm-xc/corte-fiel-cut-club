import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Gift, LogOut, Percent, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AdminGate } from "@/components/AdminGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { generateCode, nextReward, TOTAL_CUTS } from "@/lib/loyalty";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Panel del barbero · JM BARBER" },
      { name: "description", content: "Administra las tarjetas de tus clientes." },
      { property: "og:title", content: "Panel del barbero" },
      { property: "og:description", content: "Administra las tarjetas de tus clientes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <AdminGate>
      <Dashboard />
    </AdminGate>
  ),
});

function Dashboard() {
  const [q, setQ] = useState("");
  const { data: clients = [] } = useQuery({
    queryKey: ["clients"],
    queryFn: async () => {
      const { data, error } = await supabase.from("clients").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const filtered = clients.filter((c) =>
    `${c.first_name} ${c.last_name} ${c.phone} ${c.code}`.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-5 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-5xl">Clientes</h1>
        <div className="flex gap-2">
          <NewClient />
          <Button variant="ghost" size="icon" aria-label="Cerrar sesión" onClick={() => supabase.auth.signOut()}><LogOut /></Button>
        </div>
      </div>
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-9" placeholder="Buscar por nombre, teléfono o código" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <ul className="space-y-2">
        {filtered.map((c) => {
          const r = nextReward(c.stamps);
          return (
            <li key={c.id}>
              <Link to="/admin/cliente/$id" params={{ id: c.id }} className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 hover:border-primary">
                <div className="flex-1">
                  <p className="font-semibold">{c.first_name} {c.last_name}</p>
                  <p className="text-xs text-muted-foreground">{c.phone} · {c.code}</p>
                </div>
                {r === "free" && <span className="flex items-center gap-1 rounded-full bg-primary/15 px-2 py-1 text-xs text-primary"><Gift className="size-3" />Gratis</span>}
                {r === "discount" && <span className="flex items-center gap-1 rounded-full bg-accent/20 px-2 py-1 text-xs text-accent"><Percent className="size-3" />50%</span>}
                <span className="font-display text-2xl text-primary">{c.stamps}/{TOTAL_CUTS}</span>
              </Link>
            </li>
          );
        })}
        {filtered.length === 0 && <p className="py-10 text-center text-muted-foreground">Aún no hay clientes.</p>}
      </ul>
    </main>
  );
}

function NewClient() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ first_name: "", last_name: "", phone: "" });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("clients").insert({ ...f, phone: f.phone.replace(/\D/g, ""), code: generateCode() });
    if (error) {
      toast.error("No se pudo guardar");
      return;
    }
    toast.success("Cliente agregado");
    setF({ first_name: "", last_name: "", phone: "" });
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["clients"] });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button className="bg-brass"><Plus /> Nuevo</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-display text-3xl">Nuevo cliente</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-3">
          <div><Label>Nombre</Label><Input required value={f.first_name} onChange={(e) => setF({ ...f, first_name: e.target.value })} /></div>
          <div><Label>Apellido</Label><Input required value={f.last_name} onChange={(e) => setF({ ...f, last_name: e.target.value })} /></div>
          <div><Label>Teléfono</Label><Input required type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
          <Button type="submit" className="w-full bg-brass">Guardar</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
