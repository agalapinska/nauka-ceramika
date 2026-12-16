"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, User, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const typyKont = [
  {
    icon: Building2,
    tytul: "Pracownia ceramiczna",
    opis: "Rozliczaj wypały, prowadź magazyn szkliw, zarządzaj abonentami i treściami pracowni.",
    punkty: ["Kolejka wypałów ze statusami", "Magazyn i biblioteka szkliw", "Abonenci i aktywność", "Instrukcje, tutoriale, FAQ"],
  },
  {
    icon: User,
    tytul: "Członek pracowni",
    opis: "Zobacz, gdzie skończyłaś pracę, ucz się na kursach, zapisz na warsztaty i pokaż swoje prace.",
    punkty: ["Moje prace i lista zadań", "Kursy „na konkretną rzecz”", "Warsztaty i wiki", "Buddy — asystent pracowni"],
  },
];

export default function Home() {
  const { sesja, profil, laduje } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!laduje && sesja && profil) {
      router.replace(profil.rola === "wlasciciel" ? "/pracownia/" : "/czlonek/");
    }
  }, [laduje, sesja, profil, router]);

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <div className="mb-10 text-center">
        <div className="mx-auto mb-4 size-14 rounded-full bg-primary" />
        <h1 className="text-3xl font-semibold tracking-tight">Panel Ceramika</h1>
        <p className="mt-2 max-w-md text-muted-foreground">
          Platforma łącząca pracownię ceramiczną z jej członkami: wypały, rachunki, kursy, warsztaty i galeria w jednym miejscu.
        </p>
        <Badge variant="outline" className="mt-3">Dane na żywo — wspólna baza pracowni</Badge>
      </div>
      <div className="grid w-full max-w-4xl gap-6 md:grid-cols-2">
        {typyKont.map((t) => (
          <Card key={t.tytul} className="flex flex-col">
            <CardHeader>
              <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <t.icon className="size-5" />
              </div>
              <CardTitle className="text-xl">{t.tytul}</CardTitle>
              <CardDescription>{t.opis}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-between gap-6">
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                {t.punkty.map((p) => (
                  <li key={p} className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-primary" /> {p}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
      <Button render={<Link href="/logowanie/" />} nativeButton={false} size="lg" className="mt-8 w-full max-w-md">
        Zaloguj się lub załóż konto <ArrowRight className="size-4" />
      </Button>
    </div>
  );
}
