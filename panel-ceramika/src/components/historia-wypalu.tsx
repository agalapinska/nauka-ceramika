"use client";

import { useState } from "react";
import { History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/status-badge";
import { supabase } from "@/lib/supabase";
import type { StatusWypalu, WpisHistorii } from "@/lib/types";

const ETYKIETY: Record<string, string> = {
  status: "Status",
  etap: "Etap",
  kg: "Waga (kg)",
  termin: "Termin",
  data: "Data oddania",
  asap: "ASAP",
  zgubiony: "Zgubienie",
  dostawa: "Odbiór",
  odbiorca: "Odbiorca",
  szkliwa: "Szkliwa",
  wlasne_szkliwa: "Własne szkliwa",
  cienka: "Cienka praca",
  tylko1: "Tylko 1 w piecu",
  zlecony: "Zlecony",
  zuzycie_szkliwa: "Zużycie szkliwa",
};

function wartosc(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (v === true) return "tak";
  if (v === false) return "nie";
  if (Array.isArray(v)) return v.join(", ") || "—";
  return String(v);
}

function formatKiedy(iso: string) {
  return new Date(iso).toLocaleString("pl-PL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

/** Jedna zmiana w czytelnej formie; status dostaje badge zamiast tekstu. */
function Zmiana({ pole, z, na }: { pole: string; z: unknown; na: unknown }) {
  if (pole === "zgubiony") {
    return <span>{na === true ? "Członek zgłosił, że nie może znaleźć pracy" : "Oznaczono jako znalezione"}</span>;
  }
  if (pole === "status") {
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <StatusBadge value={z as StatusWypalu} /> → <StatusBadge value={na as StatusWypalu} />
      </span>
    );
  }
  return (
    <span>
      {ETYKIETY[pole] ?? pole}: <span className="text-muted-foreground">{wartosc(z)}</span> → <span className="font-medium">{wartosc(na)}</span>
    </span>
  );
}

/**
 * Przycisk z ikoną zegara otwierający oś czasu wypału — wpisy z tabeli `historia`
 * (zapisywane triggerem w bazie, niezmienialne z poziomu aplikacji).
 */
export function HistoriaWypalu({ wypalId }: { wypalId: number }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [wpisy, setWpisy] = useState<WpisHistorii[]>([]);

  async function otworz(o: boolean) {
    setOpen(o);
    if (!o) return;
    setLoading(true);
    const { data } = await supabase
      .from("historia")
      .select("*")
      .eq("tabela", "wypaly")
      .eq("rekord_id", String(wypalId))
      .order("kiedy", { ascending: true });
    setWpisy((data as WpisHistorii[]) ?? []);
    setLoading(false);
  }

  return (
    <>
      <Button size="sm" variant="ghost" aria-label={`Historia wypału W-${wypalId}`} onClick={() => otworz(true)}>
        <History className="size-3.5" />
      </Button>
      <Dialog open={open} onOpenChange={otworz}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Historia wypału W-{wypalId}</DialogTitle>
          <DialogDescription>Każda zmiana zapisuje się automatycznie — kto, co i kiedy.</DialogDescription>
        </DialogHeader>
        {loading ? (
          <p className="py-4 text-sm text-muted-foreground">Wczytywanie…</p>
        ) : wpisy.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            Brak wpisów — historia jest zbierana od wdrożenia dziennika zmian; starsze zdarzenia nie były rejestrowane.
          </p>
        ) : (
          <ol className="relative ml-2 space-y-5 border-l border-border pl-5">
            {wpisy.map((h) => (
              <li key={h.id} className="relative">
                <span className="absolute -left-[26px] top-1.5 size-2.5 rounded-full border-2 border-background bg-primary" />
                <div className="text-xs text-muted-foreground">
                  {formatKiedy(h.kiedy)}
                  {h.kto_imie ? ` · ${h.kto_imie}` : ""}
                </div>
                <div className="mt-0.5 space-y-1 text-sm">
                  {h.akcja === "dodano" && (
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      Zgłoszono wypał {h.migawka?.status ? <StatusBadge value={h.migawka.status as StatusWypalu} /> : null}
                    </span>
                  )}
                  {h.akcja === "usunieto" && <span>Usunięto zgłoszenie</span>}
                  {h.akcja === "zmieniono" &&
                    Object.entries(h.zmiany ?? {}).map(([pole, [z, na]]) => (
                      <div key={pole}>
                        <Zmiana pole={pole} z={z} na={na} />
                      </div>
                    ))}
                </div>
              </li>
            ))}
          </ol>
        )}
        </DialogContent>
      </Dialog>
    </>
  );
}
