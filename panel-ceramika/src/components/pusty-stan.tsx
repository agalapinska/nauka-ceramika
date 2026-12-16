import type { LucideIcon } from "lucide-react";

/** Pusty stan z ikoną, podpowiedzią i opcjonalnym CTA — zamiast gołego „Brak X". */
export function PustyStan({
  ikona: Ikona,
  tytul,
  opis,
  akcja,
}: {
  ikona: LucideIcon;
  tytul: string;
  opis?: string;
  akcja?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      <div className="flex size-11 items-center justify-center rounded-full bg-secondary">
        <Ikona className="size-5 text-muted-foreground" />
      </div>
      <div className="text-sm font-medium">{tytul}</div>
      {opis && <p className="max-w-sm text-sm text-muted-foreground">{opis}</p>}
      {akcja && <div className="mt-2">{akcja}</div>}
    </div>
  );
}
