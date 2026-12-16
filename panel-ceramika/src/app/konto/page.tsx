"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, UserRound } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Chronione, useAuth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

function KontoWidok() {
  const { profil, odswiezProfil } = useAuth();
  const [imie, setImie] = useState("");
  const [telefon, setTelefon] = useState("");
  const [daneInfo, setDaneInfo] = useState("");
  const [daneBlad, setDaneBlad] = useState("");
  const [daneWToku, setDaneWToku] = useState(false);

  const [haslo1, setHaslo1] = useState("");
  const [haslo2, setHaslo2] = useState("");
  const [hasloInfo, setHasloInfo] = useState("");
  const [hasloBlad, setHasloBlad] = useState("");
  const [hasloWToku, setHasloWToku] = useState(false);

  useEffect(() => {
    if (profil) {
      setImie(profil.imie);
      setTelefon(profil.telefon ?? "");
    }
  }, [profil]);

  const panel = profil?.rola === "wlasciciel" ? "/pracownia/" : "/czlonek/";

  async function zapiszDane() {
    if (!profil) return;
    setDaneBlad("");
    setDaneInfo("");
    if (!imie.trim()) {
      setDaneBlad("Imię nie może być puste.");
      return;
    }
    setDaneWToku(true);
    const { error } = await supabase.from("profile").update({ imie: imie.trim(), telefon: telefon.trim() }).eq("id", profil.id);
    setDaneWToku(false);
    if (error) {
      setDaneBlad(error.message);
      return;
    }
    await odswiezProfil();
    setDaneInfo("Dane zapisane.");
  }

  async function zmienHaslo() {
    setHasloBlad("");
    setHasloInfo("");
    if (haslo1.length < 6) {
      setHasloBlad("Hasło musi mieć co najmniej 6 znaków.");
      return;
    }
    if (haslo1 !== haslo2) {
      setHasloBlad("Hasła się różnią.");
      return;
    }
    setHasloWToku(true);
    const { error } = await supabase.auth.updateUser({ password: haslo1 });
    setHasloWToku(false);
    if (error) {
      setHasloBlad(
        error.message.includes("different from the old")
          ? "Nowe hasło musi być inne niż obecne."
          : error.message
      );
      return;
    }
    setHaslo1("");
    setHaslo2("");
    setHasloInfo("Hasło zmienione. Przy następnym logowaniu użyj nowego.");
  }

  return (
    <div className="flex flex-1 flex-col items-center px-4 py-12">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 size-14 rounded-full bg-primary" />
        <h1 className="text-3xl font-semibold tracking-tight">Moje konto</h1>
        <p className="mt-2 text-muted-foreground">
          {profil?.email} <Badge variant="secondary" className="ml-1">{profil?.rola === "wlasciciel" ? "Pracownia" : "Członek"}</Badge>
        </p>
      </div>

      <div className="flex w-full max-w-md flex-col gap-6">
        <Card>
          <CardHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
              <UserRound className="size-5" />
            </div>
            <CardTitle className="text-xl">Dane</CardTitle>
            <CardDescription>Tak widzi Cię pracownia i inni członkowie.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="imie">Imię i nazwisko</Label>
              <Input id="imie" value={imie} onChange={(e) => setImie(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="telefon">Telefon (opcjonalnie)</Label>
              <Input id="telefon" value={telefon} onChange={(e) => setTelefon(e.target.value)} placeholder="np. 600 100 200" />
            </div>
            {daneBlad && <p className="text-sm font-medium text-red-700">{daneBlad}</p>}
            {daneInfo && <p className="text-sm font-medium text-green-700">{daneInfo}</p>}
            <Button className="w-full" onClick={zapiszDane} disabled={daneWToku}>
              {daneWToku ? "Zapisywanie…" : "Zapisz dane"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
              <KeyRound className="size-5" />
            </div>
            <CardTitle className="text-xl">Zmiana hasła</CardTitle>
            <CardDescription>Minimum 6 znaków. Działa od razu po zapisaniu.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="haslo1">Nowe hasło</Label>
              <Input id="haslo1" type="password" value={haslo1} onChange={(e) => setHaslo1(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="haslo2">Powtórz nowe hasło</Label>
              <Input
                id="haslo2"
                type="password"
                value={haslo2}
                onChange={(e) => setHaslo2(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && zmienHaslo()}
              />
            </div>
            {hasloBlad && <p className="text-sm font-medium text-red-700">{hasloBlad}</p>}
            {hasloInfo && <p className="text-sm font-medium text-green-700">{hasloInfo}</p>}
            <Button className="w-full" onClick={zmienHaslo} disabled={hasloWToku || !haslo1 || !haslo2}>
              {hasloWToku ? "Zmienianie…" : "Zmień hasło"}
            </Button>
          </CardContent>
        </Card>

        <Button render={<Link href={panel} />} nativeButton={false} variant="outline" className="w-full">
          <ArrowLeft className="size-4" /> Wróć do panelu
        </Button>
      </div>
    </div>
  );
}

export default function Konto() {
  return (
    <Chronione>
      <KontoWidok />
    </Chronione>
  );
}
