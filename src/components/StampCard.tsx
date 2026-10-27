import { Check, Gift, Percent, Scissors } from "lucide-react";
import { cn } from "@/lib/utils";
import { rewardForCut, TOTAL_CUTS } from "@/lib/loyalty";

export function StampCard({
  stamps,
  onToggle,
  name,
}: {
  stamps: number;
  onToggle?: (cutNumber: number) => void;
  name?: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-primary/40 bg-card p-5 shadow-brass">
      <div className="absolute inset-x-0 top-0 h-2 bg-pole opacity-80" />
      <div className="mb-4 mt-2 flex items-end justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Cliente frecuente</p>
          {name && <h3 className="text-3xl text-foreground">{name}</h3>}
        </div>
        <p className="font-display text-4xl text-primary">
          {Math.min(stamps, TOTAL_CUTS)}/{TOTAL_CUTS}
        </p>
      </div>
      <div className="grid grid-cols-5 gap-3">
        {Array.from({ length: TOTAL_CUTS }, (_, i) => {
          const n = i + 1;
          const done = n <= stamps;
          const reward = rewardForCut(n);
          return (
            <button
              key={n}
              type="button"
              disabled={!onToggle}
              onClick={() => onToggle?.(n)}
              aria-label={`Corte ${n}${done ? " marcado" : ""}`}
              className={cn(
                "relative flex aspect-square flex-col items-center justify-center rounded-full border-2 transition-all",
                done
                  ? "border-primary bg-brass text-primary-foreground"
                  : reward
                    ? "border-dashed border-accent text-accent"
                    : "border-dashed border-border text-muted-foreground",
                onToggle && "cursor-pointer hover:scale-105",
              )}
            >
              {done ? (
                <Check className="size-6" strokeWidth={3} />
              ) : reward === "free" ? (
                <Gift className="size-5" />
              ) : reward === "discount" ? (
                <Percent className="size-5" />
              ) : (
                <Scissors className="size-4" />
              )}
              <span className="absolute -bottom-1 text-[10px] font-semibold">{n}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-5 flex justify-between text-xs text-muted-foreground">
        <span>5º corte: <b className="text-accent">50% descuento</b></span>
        <span>10º corte: <b className="text-primary">GRATIS</b></span>
      </div>
    </div>
  );
}
