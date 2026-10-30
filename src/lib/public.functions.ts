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
      if (!error.message.includes("duplicate")) throw new Error("No se pudo registrar");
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
