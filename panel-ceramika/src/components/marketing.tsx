"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, LogIn, Mail, MapPin, MousePointer2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

const KROKI_DEMO = [
  { tytul: "Zakładasz konto pracowni", opis: "Nazwa, e-mail, hasło. Panel i cennik dostajesz od razu." },
  { tytul: "Ustawiasz cennik i szkliwa", opis: "Stawki za kilogram, szkliwa z zużyciem, zasady półki." },
  { tytul: "Wysyłasz link uczestnikowi", opis: "Każda pracownia ma swój kod zaproszenia." },
  { tytul: "Widzisz jego działalność", opis: "Zgłoszenia wpadają do kolejki, rachunek liczy się sam." },
];

function ScenaDemo({ krok }: { krok: number }) {
  if (krok === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3">
        <div className="w-56 rounded-lg border bg-background p-3 text-xs shadow-sm">
          <p className="text-muted-foreground">Nazwa pracowni</p>
          <p className="mt-0.5 rounded-md border px-2 py-1 font-medium">Dwa Wypały</p>
          <p className="mt-2 text-muted-foreground">E-mail</p>
          <p className="mt-0.5 rounded-md border px-2 py-1">kontakt@…</p>
        </div>
        <div className="relative">
          <span className="inline-flex h-8 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground">
            Załóż pracownię
          </span>
          <MousePointer2 className="absolute -right-5 -bottom-4 size-5 animate-[demo-kursor_3.2s_ease-in-out_infinite] fill-foreground text-foreground" />
        </div>
      </div>
    );
  }
  if (krok === 1) {
    const wiersze = [
      ["Glina z pracowni", "18 zł / kg"],
      ["2. wypał: szkliwny", "40 zł / kg"],
      ["Seledyn (60 g/kg)", "8 zł / porcja"],
    ];
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2">
        {wiersze.map(([n, c], i) => (
          <div
            key={n}
            className="flex w-64 items-center justify-between rounded-lg border bg-background px-3 py-2 text-xs shadow-sm animate-in fade-in-0 slide-in-from-left-2"
            style={{ animationDelay: `${300 + i * 450}ms`, animationDuration: "500ms", animationFillMode: "backwards" }}
          >
            <span className="font-medium">{n}</span>
            <span className="text-muted-foreground">{c}</span>
          </div>
        ))}
      </div>
    );
  }
  if (krok === 2) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3">
        <div className="flex items-center gap-2 rounded-full border bg-background px-4 py-2 text-xs shadow-sm">
          <span className="text-muted-foreground">panel-ceramika…/?kod=</span>
          <span className="font-mono font-medium">DWA-123</span>
        </div>
        <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground">
          <Send className="size-4 animate-[demo-wyslij_3.2s_ease-in-out_infinite]" /> Wyślij zaproszenie
        </span>
        <p
          className="flex items-center gap-1 text-xs font-medium text-green-700 animate-in fade-in-0 dark:text-green-400"
          style={{ animationDelay: "1600ms", animationDuration: "400ms", animationFillMode: "backwards" }}
        >
          <CheckCircle2 className="size-3.5" /> Wysłano. Marta zakłada konto…
        </p>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2">
      <div
        className="flex w-72 items-center gap-2 rounded-lg border bg-background px-3 py-2 text-xs shadow-sm animate-in fade-in-0 slide-in-from-bottom-2"
        style={{ animationDelay: "300ms", animationDuration: "500ms", animationFillMode: "backwards" }}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">Miska z uchem</p>
          <p className="text-muted-foreground">Marta · 2. wypał · 0,5 kg</p>
        </div>
        <StatusBadge value="przyjęte" />
      </div>
      <div
        className="flex w-72 items-center justify-between rounded-lg border bg-background px-3 py-2 text-xs shadow-sm animate-in fade-in-0 slide-in-from-bottom-2"
        style={{ animationDelay: "1300ms", animationDuration: "500ms", animationFillMode: "backwards" }}
      >
        <span className="font-medium">Rachunek Marty</span>
        <span className="tabular-nums text-muted-foreground">+ 24,00 zł</span>
      </div>
    </div>
  );
}

export function DemoPracowni({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [krok, setKrok] = useState(0);
  useEffect(() => {
    if (!open) return;
    setKrok(0);
    const id = setInterval(() => setKrok((k) => (k + 1) % KROKI_DEMO.length), 3200);
    return () => clearInterval(id);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-6 shadow-2xl sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Jak działa Panel Ceramika</DialogTitle>
          <DialogDescription>Od założenia konta do pierwszego zgłoszenia uczestnika.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 md:grid-cols-[240px_1fr]">
          <ol className="flex flex-col gap-1">
            {KROKI_DEMO.map((k, i) => (
              <li key={k.tytul}>
                <button
                  onClick={() => setKrok(i)}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${i === krok ? "bg-secondary font-medium" : "text-muted-foreground hover:bg-secondary/50"}`}
                >
                  <span className="mr-2 font-mono text-xs text-primary">{`0${i + 1}`}</span>
                  {k.tytul}
                </button>
              </li>
            ))}
          </ol>
          <div className="overflow-hidden rounded-lg border bg-secondary/30">
            <div key={krok} className="h-64 animate-in fade-in-0 duration-300">
              <ScenaDemo krok={krok} />
            </div>
          </div>
        </div>
        <p className="text-center text-xs text-muted-foreground">{KROKI_DEMO[krok].opis}</p>
      </DialogContent>
    </Dialog>
  );
}

export function NaglowekMarketing() {
  const [demo, setDemo] = useState(false);
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-6 px-4">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="size-6 rounded-full bg-primary" /> Panel Ceramika
          </Link>
          <nav className="hidden items-center gap-5 text-sm text-muted-foreground md:flex">
            <Link href="/#funkcje" className="transition-colors hover:text-foreground">Funkcje</Link>
            <button onClick={() => setDemo(true)} className="transition-colors hover:text-foreground">Dla pracowni</button>
            <Link href="/#czlonkowie" className="transition-colors hover:text-foreground">Dla uczestników</Link>
            <Link href="/cennik/" className="transition-colors hover:text-foreground">Cennik</Link>
            <Link href="/pracownie/" className="transition-colors hover:text-foreground">Pracownie</Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button render={<Link href="/logowanie/" />} nativeButton={false} variant="ghost">
              <LogIn className="size-4" /> Zaloguj się
            </Button>
            <Button render={<Link href="/logowanie/?rejestracja=1" />} nativeButton={false}>
              Załóż konto
            </Button>
          </div>
        </div>
      </header>
      <DemoPracowni open={demo} onOpenChange={setDemo} />
    </>
  );
}

export function StopkaMarketing() {
  return (
    <footer className="bg-foreground text-background">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <span className="flex items-center gap-2 font-semibold"><span className="size-5 rounded-full bg-primary" /> Panel Ceramika</span>
          <p className="mt-3 max-w-xs text-sm text-background/60">Panel pracowni ceramicznej: wypały, rozliczenia, magazyn i uczestnicy w jednym miejscu.</p>
          <p className="mt-3 flex items-center gap-1.5 text-sm text-background/60"><MapPin className="size-4" /> Polska</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Produkt</h3>
          <ul className="mt-3 space-y-2 text-sm text-background/60">
            <li><Link href="/#funkcje" className="transition-colors hover:text-background">Funkcje</Link></li>
            <li><Link href="/#czlonkowie" className="transition-colors hover:text-background">Dla uczestników</Link></li>
            <li><Link href="/cennik/" className="transition-colors hover:text-background">Cennik</Link></li>
            <li><Link href="/pracownie/" className="transition-colors hover:text-background">Lista pracowni</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Konto</h3>
          <ul className="mt-3 space-y-2 text-sm text-background/60">
            <li><Link href="/logowanie/" className="transition-colors hover:text-background">Zaloguj się</Link></li>
            <li><Link href="/logowanie/?rejestracja=1" className="transition-colors hover:text-background">Załóż konto</Link></li>
            <li><Link href="/prywatnosc/" className="transition-colors hover:text-background">Polityka prywatności</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Kontakt</h3>
          <ul className="mt-3 space-y-2 text-sm text-background/60">
            <li>
              <a href="mailto:agata.kreczkowska@gmail.com" className="flex items-center gap-1.5 transition-colors hover:text-background">
                <Mail className="size-4" /> agata.kreczkowska@gmail.com
              </a>
            </li>
            <li>Pytania o pilotaż? Odpisuję osobiście.</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-background/10">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-background/60">
          <span>© 2026 Panel Ceramika</span>
          <Link href="/prywatnosc/" className="transition-colors hover:text-background">Prywatność</Link>
        </div>
      </div>
    </footer>
  );
}
