export const TOTAL_CUTS = 10;
export const DISCOUNT_CUT = 5;
export const FREE_CUT = 10;
export const INSTAGRAM_BONUS_CUTS = 2;

export const BUSINESS = {
  name: "JM BARBER",
  phone: "81 1378 3111",
  phoneIntl: "528113783111",
  address: "Cordillera de Los Andes #616",
  instagram: "jmbarber_s",
  instagramUrl: "https://www.instagram.com/jmbarber_s/",
  prices: [
  { name: "Corte", price: 220 },
  { name: "Corte natural", price: 180 },
  { name: "Corte y barba", price: 320 },
  { name: "Barba", price: 130 },
  { name: "Ceja", price: 30 },
  { name: "Black mask", price: 50 },
  { name: "Diseño", price: 20 },
],
hours: [
  { days: "Lunes a viernes", time: "10:30am a 10:00pm" },
  { days: "Sábado", time: "10:30am a 9:00pm" },
  { days: "Domingo", time: "10:30am a 8:00pm" },
  { days: "23, 24, 30 y 31 de Diciembre", time: "9:00am a 8:00pm", highlight: true },
],
};
export type NextReward = "free" | "discount" | "regular" | "complete";

/** stamps = cortes marcados en la tarjeta actual (0..10) */
export function nextReward(stamps: number): NextReward {
  if (stamps >= TOTAL_CUTS) return "complete";
  const next = stamps + 1;
  if (next === FREE_CUT) return "free";
  if (next === DISCOUNT_CUT) return "discount";
  return "regular";
}

export function rewardForCut(cutNumber: number): "free" | "discount" | null {
  if (cutNumber === FREE_CUT) return "free";
  if (cutNumber === DISCOUNT_CUT) return "discount";
  return null;
}

export function buildMessage(firstName: string, stamps: number, code: string): string {
  const r = nextReward(stamps);
  const left = Math.max(0, TOTAL_CUTS - stamps);
  const base = `Consulta tu tarjeta con el código ${code}.`;
  if (r === "free")
    return `¡Hola ${firstName}! 🎉 Tu próximo corte es GRATIS. Llevas ${stamps} de ${TOTAL_CUTS}. Te esperamos en ${BUSINESS.address}. ${base}`;
  if (r === "discount")
    return `¡Hola ${firstName}! 💈 Tu próximo corte tiene 30% de descuento. Llevas ${stamps} de ${TOTAL_CUTS}. Agenda al ${BUSINESS.phone}. ${base}`;
  if (r === "complete")
    return `¡Hola ${firstName}! Completaste tu tarjeta de ${TOTAL_CUTS} cortes. ¡Gracias por tu preferencia! Empezamos una nueva tarjeta en tu próxima visita.`;
  return `¡Hola ${firstName}! ✂️ Ya te toca tu siguiente corte. Llevas ${stamps} de ${TOTAL_CUTS} (te faltan ${left} para tu corte gratis). Agenda al ${BUSINESS.phone}. ${base}`;
}

export function whatsappLink(phone: string, text: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10) digits = "52" + digits;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function generateCode(len = 6): string {
  let out = "";
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  for (const n of arr) out += ALPHABET[n % ALPHABET.length];
  return out;
}
