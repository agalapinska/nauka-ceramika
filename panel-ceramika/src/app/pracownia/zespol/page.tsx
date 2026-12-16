"use client";

import { useEffect, useState } from "react";
import { Link2, Copy, Check, Users2, UserMinus } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { UPRAWNIENIA, type Pracownia, type Profil, type Uprawnienie } from "@/lib/types";

function inicjaly(imie: string) {
  return imie.split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase() || "?";
}

function LinkPracownika() {
  const [pracownia, setPracownia] = useState<Pracownia | null>(null);
  const [skopiowano, setSkopiowano] = useState(false);

  useEffect(() => {
    supabase.from("pracownie").select("*").limit(1).single().then(({ data }) => setPracownia((data as Pracownia) ?? null));
  }, []);

  if (!pracownia) return null;
  const link = `${window.location.origin}${window.location.pathname.split("/pracownia")[0]}/logowanie/?kod=${pracownia.kod_pracownika}`;

  return (
    <Card className="mb-4">
      <CardContent className="flex flex-wrap items-center gap-3 py-4">
        <div className="flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
          <Link2 className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium">Link zaproszenia dla pracowników</div>
          <div className="truncate font-mono text-xs text-muted-foreground">{link}</div>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            await navigator.clipboard.writeText(link);
            setSkopiowano(true);
            setTimeout(() => setSkopiowano(false), 2000);
          }}
        >
          {skopiowano ? <Check className="size-4" /> : <Copy className="size-4" />}
          {skopiowano ? "Skopiowano" : "Kopiuj"}
        </Button>
      </CardContent>
    </Card>
  );
}

export default function Zespol() {
  const { profil } = useAuth();
  const [loading, setLoading] = useState(true);
  const [pracownicy, setPracownicy] = useState<Profil[]>([]);

  async function wczytaj() {
    const { data } = await supabase.from("profile").select("*").eq("rola", "pracownik").order("imie");
    setPracownicy((data as Profil[]) ?? []);
    setLoading(false);
  }
  useEffect(() => { wczytaj(); }, []);

  async function przelaczUprawnienie(p: Profil, klucz: Uprawnienie, v: boolean) {
    const uprawnienia = { ...p.uprawnienia, [klucz]: v };
    setPracownicy((lista) => lista.map((x) => (x.id === p.id ? { ...x, uprawnienia } : x)));
    await supabase.from("profile").update({ uprawnienia }).eq("id", p.id);
  }

  async function przeniesDoCzlonkow(p: Profil) {
    if (!confirm(`Przenieść ${p.imie} do członków? Straci dostęp do panelu pracowni.`)) return;
    await supabase.from("profile").update({ rola: "czlonek", uprawnienia: {} }).eq("id", p.id);
    wczytaj();
  }

  if (profil && profil.rola !== "wlasciciel") {
    return (
      <>
        <PageHeader title="Zespół" description="Konta pracowników i ich uprawnienia." />
        <p className="text-muted-foreground">Tylko właściciel pracowni zarządza zespołem.</p>
      </>
    );
  }

  if (loading) return <p className="text-muted-foreground">Ładowanie…</p>;

  return (
    <>
      <PageHeader
        title="Zespół"
        description="Pracownicy z dostępem do panelu pracowni. Odhacz, co każda osoba może zmieniać — resztę widzi tylko w podglądzie."
      />
      <LinkPracownika />

      {pracownicy.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <Users2 className="size-8 text-muted-foreground" />
            <p className="font-medium">Brak pracowników</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Wyślij osobie z zespołu link zaproszenia powyżej — po rejestracji pojawi się tutaj i ustawisz jej uprawnienia.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {pracownicy.map((p) => (
          <Card key={p.id}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar className="size-9"><AvatarFallback>{inicjaly(p.imie)}</AvatarFallback></Avatar>
                <div>
                  <CardTitle className="text-base">{p.imie}</CardTitle>
                  <CardDescription>{p.email}</CardDescription>
                </div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => przeniesDoCzlonkow(p)}>
                <UserMinus className="size-4" /> Przenieś do członków
              </Button>
            </CardHeader>
            <CardContent className="grid gap-3">
              {UPRAWNIENIA.map((u) => (
                <label key={u.klucz} className="flex cursor-pointer items-start gap-3">
                  <Checkbox
                    checked={!!p.uprawnienia?.[u.klucz]}
                    onCheckedChange={(v) => przelaczUprawnienie(p, u.klucz, !!v)}
                  />
                  <span className="grid gap-0.5 text-sm">
                    <span className="font-medium">{u.label}</span>
                    <span className="text-xs text-muted-foreground">{u.opis}</span>
                  </span>
                </label>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
