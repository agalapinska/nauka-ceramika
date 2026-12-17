"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Globe, MapPin } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { NaglowekMarketing, StopkaMarketing } from "@/components/marketing";

type PracowniaPubliczna = {
  nazwa: string;
  created_at: string;
  logo_url: string | null;
  strona_www: string | null;
  miejscowosc: string | null;
  oferta: string | null;
};

function PasekOferty({ oferta }: { oferta: string }) {
  const hasla = oferta.split(",").map((s) => s.trim()).filter(Boolean);
  if (hasla.length === 0) return null;
  const tasma = [...hasla, ...hasla];
  return (
    <div className="marquee mt-1 border-t pt-3">
      <div className="marquee-tasma">
        {tasma.map((h, i) => (
          <span key={i} className="mr-1.5 inline-block rounded-full bg-secondary px-2.5 py-0.5 text-xs whitespace-nowrap text-secondary-foreground">
            {h}
          </span>
        ))}
      </div>
    </div>
  );
}

function inicjaly(nazwa: string) {
  return nazwa
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");
}

export default function ListaPracowni() {
  const [rows, setRows] = useState<PracowniaPubliczna[]>([]);
  const [laduje, setLaduje] = useState(true);

  useEffect(() => {
    supabase
      .from("pracownie_publiczne")
      .select("*")
      .then(({ data }) => {
        setRows(data ?? []);
        setLaduje(false);
      });
  }, []);

  return (
    <div className="flex min-h-svh flex-col">
      <NaglowekMarketing />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-16 md:py-20">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Pracownie w Panelu</h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          Pracownie ceramiczne, które prowadzą u nas wypały, rozliczenia i zapisy.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((p) => (
            <Card key={p.nazwa}>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  {p.logo_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={p.logo_url} alt={`Logo ${p.nazwa}`} className="size-11 shrink-0 rounded-full border object-cover" />
                  ) : (
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground">
                      {inicjaly(p.nazwa)}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-semibold">{p.nazwa}</h2>
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      {p.miejscowosc && <span className="flex items-center gap-1"><MapPin className="size-3.5" /> {p.miejscowosc}</span>}
                      <span>w Panelu od {new Date(p.created_at).toLocaleDateString("pl-PL", { month: "long", year: "numeric" })}</span>
                    </p>
                  </div>
                  {p.strona_www && (
                    <a
                      href={p.strona_www}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Strona pracowni ${p.nazwa}`}
                      className="flex size-8 shrink-0 items-center justify-center rounded-full border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <Globe className="size-4" />
                    </a>
                  )}
                </div>
                {p.oferta && <PasekOferty oferta={p.oferta} />}
              </CardContent>
            </Card>
          ))}
        </div>
        {!laduje && rows.length === 0 && (
          <p className="mt-8 text-muted-foreground">Lista pojawi się tutaj razem z pierwszymi pracowniami.</p>
        )}
        <Card className="mt-10 border-primary/20 bg-secondary/40">
          <CardContent className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold">Dołącz do nich ze swoją pracownią</h2>
              <p className="text-sm text-muted-foreground">Konto zakładasz w minutę, pierwsze 31 dni jest darmowe.</p>
            </div>
            <Button render={<Link href="/logowanie/?rejestracja=1&typ=pracownia" />} nativeButton={false} size="lg" className="shrink-0">
              Załóż pracownię <ArrowRight className="size-4" />
            </Button>
          </CardContent>
        </Card>
      </main>
      <StopkaMarketing />
    </div>
  );
}
