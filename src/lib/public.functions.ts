import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateCode, INSTAGRAM_BONUS_CUTS } from "./loyalty";

export const registerClient = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        first_name: z.string().trim().min(1).max(60),
        last_name: z.string().trim().min(1).max(60),
        phone: z.string().trim().regex(/^[\d\s+()-]{8,20}$/),
        follows_instagram: z.boolean(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const phoneDigits = data.phone.replace(/\D/g, "");
    const { data: existing } = await supabaseAdmin
      .from("clients")
      .select("code")
      .eq("phone", phoneDigits)
      .maybeSingle();
    if (existing) return { code: existing.code, existing: true };

    for (let i = 0; i < 20; i++) {
  const code = generateCode();
  const { error } = await supabaseAdmin.from("clients").insert({
    first_name: data.first_name,
    last_name: data.last_name,
    phone: phoneDigits,
    code,
    stamps: data.follows_instagram ? INSTAGRAM_BONUS_CUTS : 0,
    instagram_bonus: data.follows_instagram,
  });
  if (!error) return { code, existing: false };
  if (!error.message.includes("duplicate")) throw error;
}
throw new Error("No se pudo generar el código");
});

export const getCardByCode = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ code: z.string().trim().min(4).max(12) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: c } = await supabaseAdmin
      .from("clients")
      .select("first_name, stamps, cards_completed, instagram_bonus, code")
      .eq("code", data.code.toUpperCase())
      .maybeSingle();
    return c ?? null;
  });
export const createAppointment = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        client_name: z.string().trim().min(1).max(80),
        phone: z.string().trim().regex(/^[\d\s+()-]{8,20}$/),
        service: z.string().trim().min(1).max(80),
        price: z.number().min(0).max(10000),
        payment_method: z.enum(["efectivo", "transferencia"]),
        appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const phoneDigits = data.phone.replace(/\D/g, "");
    const [first_name, ...rest] = data.client_name.trim().split(" ");
    const last_name = rest.join(" ") || "-";

    let { data: client } = await supabaseAdmin
      .from("clients")
      .select("id, stamps, cards_completed")
      .eq("phone", phoneDigits)
      .maybeSingle();

    if (!client) {
      const { data: created, error: createError } = await supabaseAdmin
        .from("clients")
        .insert({
          first_name,
          last_name,
          phone: phoneDigits,
          code: generateCode(),
          stamps: 0,
          cards_completed: 0,
          instagram_bonus: false,
        })
        .select("id, stamps, cards_completed")
        .single();
      if (createError) throw createError;
      client = created;
    }

    const { error: apptError } = await supabaseAdmin.from("appointments").insert({
      client_id: client.id,
      client_name: data.client_name,
      phone: phoneDigits,
      service: data.service,
      price: data.price,
      payment_method: data.payment_method,
      appointment_date: data.appointment_date,
    });
    if (apptError) throw apptError;

    let newStamps = client.stamps + 1;
    let newCards = client.cards_completed;
    if (newStamps >= 10) {
      newStamps = 0;
      newCards = newCards + 1;
    }

    const { error: updateError } = await supabaseAdmin
      .from("clients")
      .update({ stamps: newStamps, cards_completed: newCards, last_visit: new Date().toISOString() })
      .eq("id", client.id);
    if (updateError) throw updateError;

    return { ok: true, newStamps, newCards, reward: newStamps === 5 ? "discount" : newStamps === 0 && newCards > client.cards_completed ? "free" : null };
  });

export const getAppointmentsByDate = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("appointments")
      .select("*")
      .eq("appointment_date", data.date)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return rows ?? [];
  });
