import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Gift, LogOut, Percent, Plus, Search, Calendar, Banknote, CreditCard } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AdminGate } from "@/components/AdminGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { generateCode, nextReward, TOTAL_CUTS } from "@/lib/loyalty";
import { BUSINESS } from "@/lib/loyalty";
import { createAppointment, getAppointmentsByDate } from "@/lib/public.functions";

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

function todayLocal() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function Dashboard() {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"clientes" | "agenda">("agenda");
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
        <h1 className="text-5xl">JM BARBER</h1>
        <div className="flex gap-2">
          <NewClient />
          <Button variant="ghost" size="icon" aria-label="Cerrar sesión" onClick={() => supabase.auth.signOut()}><LogOut /></Button>
        </div>
      </div>

      <div className="mb-6 flex gap-2">
        <Button variant={tab === "agenda" ? "default" : "outline"} onClick={() => setTab("agenda")} className="flex-1"><Calendar className="mr-2 size-4" /> Agenda</Button>
        <Button variant={tab === "clientes" ? "default" : "outline"} onClick={() => setTab("clientes")} className="flex-1">Clientes</Button>
      </div>

      {tab === "agenda" ? <Agenda /> : (
        <>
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
                    {r === "discount" && <span className="flex items-center gap-1 rounded-full bg-accent/20 px-2 py-1 text-xs text-accent"><Percent className="size-3" />30%</span>}
                    <span className="font-display text-2xl text-primary">{c.stamps}/{TOTAL_CUTS}</span>
                  </Link>
                </li>
              );
            })}
            {filtered.length === 0 && <p className="py-10 text-center text-muted-foreground">Aún no hay clientes.</p>}
          </ul>
        </>
      )}
    </main>
  );
}

function Agenda() {
  const qc = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(todayLocal());
  const [monthOffset, setMonthOffset] = useState(0);

  const { data: appointments = [] } = useQuery({
    queryKey: ["appointments", selectedDate],
    queryFn: async () => {
      const rows = await getAppointmentsByDate({ data: { date: selectedDate } });
      return rows as any[];
    },
  });

  const efectivo = appointments.filter((a: any) => a.payment_method === "efectivo");
  const transferencia = appointments.filter((a: any) => a.payment_method === "transferencia");
  const totalEfectivo = efectivo.reduce((s: number, a: any) => s + Number(a.price || 0), 0);
  const totalTransferencia = transferencia.reduce((s: number, a: any) => s + Number(a.price || 0), 0);

  const base = new Date();
  const view = new Date(base.getFullYear(), base.getMonth() + monthOffset, 1);
  const year = view.getFullYear();
  const month = view.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = new Date(year, month, 1).getDay();
  const monthName = view.toLocaleDateString("es-MX", { month: "long", year: "numeric" });
  const weekdays = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

  const pickDay = (day: number) => {
    setSelectedDate(`${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <Button variant="outline" size="sm" onClick={() => setMonthOffset(monthOffset - 1)}>{"<"} Mes</Button>
          <h2 className="font-display text-2xl capitalize">{monthName}</h2>
          <Button variant="outline" size="sm" onClick={() => setMonthOffset(monthOffset + 1)}>Mes {">"}</Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
          {weekdays.map((w) => <div key={w} className="py-1">{w}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstWeekday }).map((_, i) => <div key={`empty-${i}`} />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const isSelected = dateStr === selectedDate;
            const isToday = dateStr === todayLocal();
            return (
              <button key={day} onClick={() => pickDay(day)} className={`rounded-lg py-2 text-sm ${isSelected ? "bg-primary text-white" : isToday ? "border border-primary" : "border border-border hover:border-primary"}`}>
                {day}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-center text-sm">Día seleccionado: <b>{selectedDate}</b></p>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border border-border bg-card p-3"><p className="text-xs text-muted-foreground">Cortes</p><p className="font-display text-2xl">{appointments.length}</p></div>
        <div className="rounded-xl border border-border bg-card p-3"><p className="text-xs text-muted-foreground">Efectivo</p><p className="font-display text-2xl text-green-600">${totalEfectivo}</p></div>
        <div className="rounded-xl border border-border bg-card p-3"><p className="text-xs text-muted-foreground">Transferencia</p><p className="font-display text-2xl text-blue-600">${totalTransferencia}</p></div>
      </div>

      <AppointmentForm payment_method="efectivo" selectedDate={selectedDate} onDone={() => qc.invalidateQueries({ queryKey: ["appointments", selectedDate] })} />
      <AppointmentForm payment_method="transferencia" selectedDate={selectedDate} onDone={() => qc.invalidateQueries({ queryKey: ["appointments", selectedDate] })} />

      <div className="space-y-4">
        <AppointmentList title="Efectivo" icon="efectivo" items={efectivo} />
        <AppointmentList title="Transferencia" icon="transferencia" items={transferencia} />
      </div>
    </div>
  );
}

function AppointmentForm({ payment_method, selectedDate, onDone }: { payment_method: "efectivo" | "transferencia"; selectedDate: string; onDone: () => void }) {
  const [f, setF] = useState({ client_name: "", phone: "", service: BUSINESS.prices[0]?.name || "Corte", price: BUSINESS.prices[0]?.price || 180 });
  const [loading, setLoading] = useState(false);
  const isEfectivo = payment_method === "efectivo";

  const onServiceChange = (name: string) => {
    const found = BUSINESS.prices.find((p) => p.name === name);
    setF({ ...f, service: name, price: found ? found.price : f.price });
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const r: any = await createAppointment({ data: { ...f, payment_method, appointment_date: selectedDate } });
      if (r?.reward === "discount") toast.success("¡Este cliente tiene 30% en su 5º corte!");
      else if (r?.reward === "free") toast.success("¡Este cliente tiene su 10º corte GRATIS!");
      else toast.success("Corte registrado +1 en su tarjeta");
      setF({ client_name: "", phone: "", service: BUSINESS.prices[0]?.name || "Corte", price: BUSINESS.prices[0]?.price || 180 });
      onDone();
    } catch (err: any) {
      toast.error("Error: " + (err?.message || "No se pudo guardar"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={save} className={`space-y-3 rounded-xl border p-4 ${isEfectivo ? "border-green-200 bg-green-50/50" : "border-blue-200 bg-blue-50/50"}`}>
      <h3 className="flex items-center gap-2 font-display text-2xl">{isEfectivo ? <><Banknote className="size-5 text-green-600" /> Efectivo</> : <><CreditCard className="size-5 text-blue-600" /> Transferencia</>}</h3>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Nombre</Label><Input required value={f.client_name} onChange={(e) => setF({ ...f, client_name: e.target.value })} placeholder="Nombre del cliente" /></div>
        <div><Label>Teléfono</Label><Input required type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="81 1234 5678" /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Servicio</Label><select className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" value={f.service} onChange={(e) => onServiceChange(e.target.value)}>{BUSINESS.prices.map((p) => <option key={p.name} value={p.name}>{p.name} - ${p.price}</option>)}</select></div>
        <div><Label>Precio</Label><Input required type="number" value={f.price} onChange={(e) => setF({ ...f, price: Number(e.target.value) })} /></div>
      </div>
      <Button type="submit" disabled={loading} className={`w-full ${isEfectivo ? "bg-green-600" : "bg-blue-600"}`}>{loading ? "Guardando..." : `Registrar corte en ${payment_method}`}</Button>
    </form>
  );
}

function AppointmentList({ title, icon, items }: { title: string; icon: string; items: any[] }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <h4 className="mb-3 font-semibold">{title} ({items.length})</h4>
      {items.length === 0 ? <p className="text-sm text-muted-foreground">Aún no hay cortes en {title.toLowerCase()} este día.</p> : (
        <ul className="space-y-2">
          {items.map((a: any) => (
            <li key={a.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
              <div><p className="font-medium">{a.client_name}</p><p className="text-xs text-muted-foreground">{a.phone} · {a.service}</p></div>
              <span className="font-display text-lg">${Number(a.price).toFixed(0)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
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
