"use client";

import { useState } from "react";
import { Hammer, Receipt, GraduationCap, CalendarDays, BookOpen, Sparkles, Images, KeyRound, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Chronione, useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const nav = [
  { href: "/czlonek", label: "Moje prace", icon: Hammer },
  { href: "/czlonek/rachunek", label: "Rachunek", icon: Receipt },
  { href: "/czlonek/kursy", label: "Kursy", icon: GraduationCap },
  { href: "/czlonek/warsztaty", label: "Warsztaty", icon: CalendarDays },
  { href: "/czlonek/wiki", label: "Wiki", icon: BookOpen },
  { href: "/czlonek/buddy", label: "Buddy", icon: Sparkles },
  { href: "/czlonek/galeria", label: "Galeria i outlet", icon: Images },
];

function DolaczDoPracowni() {
  const { odswiezProfil, wyloguj } = useAuth();
  const router = useRouter();
  const [kod, setKod] = useState("");
  const [blad, setBlad] = useState("");
  const [wToku, setWToku] = useState(false);

  async function dolacz() {
    setBlad("");
    setWToku(true);
    const { data, error } = await supabase.rpc("dolacz_do_pracowni", { kod_wejsciowy: kod.trim() });
    setWToku(false);
    if (error) {
      setBlad(error.message);
      return;
    }
    if (!data) {
      setBlad("Nie znaleziono pracowni o tym kodzie. Sprawdź link od swojej pracowni.");
      return;
    }
    await odswiezProfil();
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 size-14 rounded-full bg-primary" />
        <h1 className="text-3xl font-semibold tracking-tight">Panel Ceramika</h1>
      </div>
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
            <KeyRound className="size-6" />
          </div>
          <CardTitle className="text-xl">Dołącz do pracowni</CardTitle>
          <CardDescription>
            Twoje konto nie jest jeszcze przypisane do żadnej pracowni. Wpisz kod z linku zaproszenia, który dostałaś/eś od
            swojej pracowni.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-left">
          <div className="space-y-2">
            <Label htmlFor="kodDolacz">Kod zaproszenia</Label>
            <Input
              id="kodDolacz"
              value={kod}
              onChange={(e) => setKod(e.target.value.toUpperCase())}
              placeholder="np. A1B2C3D4"
              className="font-mono"
              onKeyDown={(e) => e.key === "Enter" && dolacz()}
            />
          </div>
          {blad && <p className="text-sm font-medium text-red-700">{blad}</p>}
          <Button className="w-full" size="lg" onClick={dolacz} disabled={wToku || !kod.trim()}>
            {wToku ? "Sprawdzanie…" : "Dołącz"}
          </Button>
          <Button
            variant="ghost"
            className="w-full"
            onClick={async () => {
              await wyloguj();
              router.replace("/logowanie/");
            }}
          >
            <LogOut className="size-4" /> Wyloguj
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { profil } = useAuth();
  if (profil && !profil.pracownia_id) return <DolaczDoPracowni />;
  const imie = profil?.imie || "Członek";
  const inicjaly = imie
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <AppShell nav={nav} rola="Członek" uzytkownik={{ imie, inicjaly, opis: profil?.abonament || "", avatarUrl: profil?.avatar_url ?? null }}>
      {children}
    </AppShell>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Chronione rola="czlonek">
      <Shell>{children}</Shell>
    </Chronione>
  );
}
