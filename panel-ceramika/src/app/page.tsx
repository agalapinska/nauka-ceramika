"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight, BellRing, Boxes, CalendarDays, Flame, GraduationCap, History,
  Images, LinkIcon, LogIn, Receipt, Scale, Users2, Wallet,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const FUNKCJE = [
  { icon: Flame, tytul: "Kolejka wypałów", opis: "Zgłoszenia członków wpadają same. Statusy od „przyjęte” po „rozliczone”, terminy, ASAP i widok kafelków ze zdjęciami prac." },
  { icon: Scale, tytul: "Rozliczenia za kilogram", opis: "Cennik za kg gliny i wypału, szkliwa naliczane proporcjonalnie do wagi pracy. Rachunek członka liczy się sam." },
  { icon: Boxes, tytul: "Magazyn szkliw i glin", opis: "Stany, przeglądy co dwa tygodnie, ostrzeżenia „zamów” i rozchód każdego szkliwa wyliczany z wypałów." },
  { icon: Users2, tytul: "Zespół i uprawnienia", opis: "Konta pracowników z uprawnieniami do odklikania: raporty, cennik, warsztaty, treści, magazyn. Resztą zarządza właścicielka." },
  { icon: History, tytul: "Historia zmian", opis: "Każda zmiana wypału, opłaty czy abonamentu zapisuje się automatycznie: kto, co i kiedy. Nic nie ginie bez śladu." },
  { icon: BellRing, tytul: "Powiadomienia o odbiorze", opis: "Praca wychodzi z pieca, a członek dostaje maila, że czeka na półce. Mniej pisania, mniej leżakowania." },
];

const DLA_CZLONKOW = [
  { icon: Flame, tekst: "Status każdej pracy na żywo, od suszenia po odbiór" },
  { icon: Receipt, tekst: "Rachunek bez niespodzianek, naliczany z wagi" },
  { icon: GraduationCap, tekst: "Kursy „na konkretną rzecz” i wiki pracowni" },
  { icon: CalendarDays, tekst: "Zapisy na warsztaty w dwa kliknięcia" },
  { icon: Images, tekst: "Galeria prac całej pracowni" },
  { icon: Wallet, tekst: "Abonament i punkty w jednym miejscu" },
];

const KROKI = [
  { nr: "01", tytul: "Załóż pracownię", opis: "Rejestracja zajmuje minutę: nazwa pracowni, e-mail, hasło. Cennik i panel dostajesz od razu." },
  { nr: "02", tytul: "Zaproś członków linkiem", opis: "Każda pracownia ma swój kod zaproszenia. Wysyłasz link, członkowie zakładają konta i od razu widzą swoje prace." },
  { nr: "03", tytul: "Wypały rozliczają się same", opis: "Członek zgłasza pracę do pieca, Ty zmieniasz statusy, a rachunki i rozchód szkliw liczą się w tle." },
];

const MOCK_WYPALY = [
  { praca: "Miska z uchem", kto: "Marta", status: "w piecu", cena: "24,00 zł" },
  { praca: "Zestaw kubków", kto: "Ola", status: "do odbioru", cena: "41,50 zł" },
  { praca: "Wazon karbowany", kto: "Jagoda", status: "zaplanowane", cena: "18,20 zł" },
];

export default function Home() {
  const { sesja, profil, laduje } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!laduje && sesja && profil) {
      router.replace(profil.rola === "czlonek" ? "/czlonek/" : "/pracownia/");
    }
  }, [laduje, sesja, profil, router]);

  return (
    <div className="flex flex-1 flex-col">
      {/* Nawigacja */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-6 px-4">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="size-6 rounded-full bg-primary" /> Panel Ceramika
          </Link>
          <nav className="hidden items-center gap-5 text-sm text-muted-foreground md:flex">
            <a href="#funkcje" className="transition-colors hover:text-foreground">Funkcje</a>
            <a href="#czlonkowie" className="transition-colors hover:text-foreground">Dla członków</a>
            <a href="#start" className="transition-colors hover:text-foreground">Jak zacząć</a>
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

      {/* Hero */}
      <section className="border-b bg-gradient-to-b from-secondary/50 to-background">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-16 md:py-24 lg:grid-cols-2">
          <div className="animate-in fade-in-0 slide-in-from-bottom-4 duration-700">
            <Badge variant="outline" className="mb-4">Pilotaż z prawdziwymi pracowniami, bez opłat</Badge>
            <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">
              Pracownia ceramiczna bez zeszytu, karteczek i arkuszy
            </h1>
            <p className="mt-4 max-w-xl text-lg text-muted-foreground">
              Panel Ceramika łączy pracownię z jej członkami: kolejka wypałów, rozliczenia za kilogram,
              magazyn szkliw, kursy i warsztaty. Wszystko w jednym miejscu, na żywo.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button render={<Link href="/logowanie/?rejestracja=1&typ=pracownia" />} nativeButton={false} size="lg">
                Załóż pracownię <ArrowRight className="size-4" />
              </Button>
              <Button render={<Link href="/logowanie/?rejestracja=1" />} nativeButton={false} size="lg" variant="outline">
                Mam kod zaproszenia
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Konto członka zakładasz z kodem od swojej pracowni.</p>
          </div>

          {/* Podgląd panelu (mock) */}
          <Card className="animate-in fade-in-0 slide-in-from-bottom-4 overflow-hidden shadow-lg duration-700 [animation-delay:150ms]">
            <CardContent className="p-0">
              <div className="flex items-center justify-between border-b bg-secondary/40 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-semibold"><Flame className="size-4 text-primary" /> Kolejka wypałów</div>
                <span className="text-xs text-muted-foreground">W toku (3)</span>
              </div>
              <ul className="divide-y">
                {MOCK_WYPALY.map((w) => (
                  <li key={w.praca} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-secondary/40">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{w.praca}</div>
                      <div className="text-xs text-muted-foreground">{w.kto}</div>
                    </div>
                    <StatusBadge value={w.status} />
                    <span className="w-16 text-right text-sm tabular-nums">{w.cena}</span>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between border-t px-4 py-2.5 text-xs text-muted-foreground">
                <span>Rozchód szkliw liczy się automatycznie</span>
                <span className="inline-flex items-center gap-1"><History className="size-3" /> pełna historia zmian</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Funkcje */}
      <section id="funkcje" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-16 md:py-20">
        <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Wszystko, co dzieje się w pracowni</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">Od przyjęcia pracy do rozliczenia, bez przepisywania między zeszytem, Messengerem i Excelem.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FUNKCJE.map((f) => (
            <Card key={f.tytul} className="transition-all hover:-translate-y-0.5 hover:shadow-md">
              <CardContent className="pt-6">
                <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <f.icon className="size-5" />
                </div>
                <h3 className="font-semibold">{f.tytul}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.opis}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Dla członków */}
      <section id="czlonkowie" className="border-y bg-secondary/30">
        <div className="mx-auto grid w-full max-w-6xl scroll-mt-20 gap-10 px-4 py-16 md:py-20 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Członkowie zawsze wiedzą, co z ich pracami</h2>
            <p className="mt-2 max-w-xl text-muted-foreground">
              Każda osoba z pracowni ma własne konto: wie, co się dzieje z jej pracą, ile zapłaci i kiedy odebrać,
              bez dopytywania na grupie.
            </p>
            <Button render={<Link href="/logowanie/?rejestracja=1" />} nativeButton={false} variant="outline" className="mt-6">
              <LinkIcon className="size-4" /> Dołącz z kodem zaproszenia
            </Button>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {DLA_CZLONKOW.map((p) => (
              <li key={p.tekst} className="flex items-start gap-3 rounded-lg border bg-background p-3 text-sm transition-colors hover:bg-secondary/40">
                <p.icon className="mt-0.5 size-4 shrink-0 text-primary" /> {p.tekst}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Jak zacząć */}
      <section id="start" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-16 md:py-20">
        <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Start w trzy kroki</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {KROKI.map((k) => (
            <div key={k.nr} className="relative rounded-xl border p-5">
              <span className="font-mono text-sm text-primary">{k.nr}</span>
              <h3 className="mt-2 font-semibold">{k.tytul}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{k.opis}</p>
            </div>
          ))}
        </div>
        <Card className="mt-10 border-primary/20 bg-secondary/40">
          <CardContent className="flex flex-col items-start justify-between gap-4 pt-6 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-semibold">Prowadzisz pracownię ceramiczną?</h3>
              <p className="text-sm text-muted-foreground">Załóż konto, ustaw cennik i zaproś członków jednym linkiem. W pilotażu bez opłat.</p>
            </div>
            <Button render={<Link href="/logowanie/?rejestracja=1&typ=pracownia" />} nativeButton={false} size="lg" className="shrink-0">
              Załóż pracownię <ArrowRight className="size-4" />
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* Stopka */}
      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground">
          <span className="flex items-center gap-2"><span className="size-4 rounded-full bg-primary" /> Panel Ceramika © 2026</span>
          <nav className="flex items-center gap-4">
            <Link href="/prywatnosc/" className="transition-colors hover:text-foreground">Prywatność</Link>
            <Link href="/logowanie/" className="transition-colors hover:text-foreground">Logowanie</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
