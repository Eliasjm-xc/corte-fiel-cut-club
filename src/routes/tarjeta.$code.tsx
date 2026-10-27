import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Instagram } from "lucide-react";
import { StampCard } from "@/components/StampCard";
import { getCardByCode } from "@/lib/public.functions";
import { BUSINESS, nextReward, TOTAL_CUTS } from "@/lib/loyalty";

export const Route = createFileRoute("/tarjeta/$code")({
  loader: ({ params }) => getCardByCode({ data: { code: params.code } }),
  head: () => ({
    meta: [
      { title: "Mi tarjeta · JM BARBER" },
      { name: "description", content: "Consulta cuántos cortes llevas en tu tarjeta." },
      { property: "og:title", content: "Mi tarjeta · JM BARBER" },
      { property: "og:description", content: "Consulta cuántos cortes llevas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CardPage,
});

function CardPage() {
  const card = Route.useLoaderData();
  const { code } = Route.useParams();

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <Link to="/" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="size-4" /> {BUSINESS.name}
      </Link>
      {!card ? (
        <div className="rounded-xl border border-border bg-card p-6 text-center">
          <h1 className="text-4xl">Código no encontrado</h1>
          <p className="mt-2 text-sm text-muted-foreground">Revisa el código "{code}" o pregunta en la barbería.</p>
        </div>
      ) : (
        <>
          <StampCard stamps={card.stamps} name={card.first_name} />
          <div className="mt-5 rounded-xl border border-border bg-card p-5 text-center">
            <Status stamps={card.stamps} />
            <p className="mt-4 text-xs text-muted-foreground">
              Tu código: <span className="font-display text-xl tracking-widest text-primary">{card.code}</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Guárdalo para consultar tu avance.</p>
            {card.cards_completed > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">Tarjetas completadas: {card.cards_completed}</p>
            )}
            <a
              href={BUSINESS.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-primary"
            >
              <Instagram className="size-4" /> Síguenos @{BUSINESS.instagram}
            </a>
          </div>
        </>
      )}
    </main>
  );
}

function Status({ stamps }: { stamps: number }) {
  const r = nextReward(stamps);
  if (r === "free") return <h2 className="text-3xl text-primary">¡Tu próximo corte es GRATIS! 🎉</h2>;
  if (r === "discount") return <h2 className="text-3xl text-accent">Tu próximo corte tiene 50% de descuento</h2>;
  if (r === "complete") return <h2 className="text-3xl text-primary">¡Tarjeta completa! Gracias 💈</h2>;
  return <h2 className="text-3xl">Te faltan {TOTAL_CUTS - stamps} cortes para tu corte gratis</h2>;
}
