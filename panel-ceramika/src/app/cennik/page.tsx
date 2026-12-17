"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { NaglowekMarketing, StopkaMarketing } from "@/components/marketing";

const W_PILOTAZU = [
  "Pełny panel: wypały, rozliczenia, magazyn, warsztaty, treści",
  "Nielimitowana liczba uczestników i pracowników",
  "Powiadomienia e-mail o odbiorze prac",
  "Historia zmian i rozchód szkliw",
  "Pomoc mailowa od autorki",
];

export default function CennikPubliczny() {
  return (
    <div className="flex min-h-svh flex-col">
      <NaglowekMarketing />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-16 md:py-20">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Cennik</h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          Każda nowa pracownia zaczyna od darmowego konta na 31 dni, bez karty i zobowiązań.
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <Card className="border-primary/30">
            <CardContent>
              <h2 className="text-lg font-semibold">Pilotaż</h2>
            <p className="mt-1 text-3xl font-semibold tracking-tight">0 zł</p>
              <p className="mt-1 text-sm text-muted-foreground">przez cały czas trwania pilotażu</p>
              <ul className="mt-4 space-y-2 text-sm">
                {W_PILOTAZU.map((p) => (
                  <li key={p} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" /> {p}
                  </li>
                ))}
              </ul>
              <Button render={<Link href="/logowanie/?rejestracja=1&typ=pracownia" />} nativeButton={false} size="lg" className="mt-6">
                Załóż darmowe konto na 31 dni <ArrowRight className="size-4" />
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <h2 className="text-lg font-semibold">Po pilotażu</h2>
              <p className="mt-1 text-3xl font-semibold tracking-tight">wkrótce</p>
              <p className="mt-4 text-sm text-muted-foreground">
                Stawki ogłosimy pod koniec pilotażu, razem z pracowniami, które go z nami przeszły.
                Pracownie z pilotażu dostaną najlepsze warunki i zachowają wszystkie dane.
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                Masz pytania o warunki? Napisz, zanim założysz konto: odpowiadam osobiście.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
      <StopkaMarketing />
    </div>
  );
}
