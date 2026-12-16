"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn, UserPlus, MailCheck, ArrowLeft } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Logowanie() {
  const router = useRouter();
  const { sesja, profil, laduje } = useAuth();
  const [email, setEmail] = useState("");
  const [haslo, setHaslo] = useState("");
  const [imie, setImie] = useState("");
  const [blad, setBlad] = useState("");
  const [info, setInfo] = useState("");
  const [wToku, setWToku] = useState(false);
  const [wyslano, setWyslano] = useState(false);

  useEffect(() => {
    if (!laduje && sesja && profil) {
      router.replace(profil.rola === "wlasciciel" ? "/pracownia/" : "/czlonek/");
    }
  }, [laduje, sesja, profil, router]);

  async function zaloguj() {
    setBlad("");
    setInfo("");
    setWToku(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: haslo });
    setWToku(false);
    if (error) setBlad(error.message === "Invalid login credentials" ? "Błędny mail lub hasło." : error.message);
  }

  async function zarejestruj() {
    setBlad("");
    setInfo("");
    if (!imie.trim()) {
      setBlad("Podaj imię i nazwisko.");
      return;
    }
    if (haslo.length < 6) {
      setBlad("Hasło musi mieć co najmniej 6 znaków.");
      return;
    }
    setWToku(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: haslo,
      options: { data: { imie: imie.trim() } },
    });
    setWToku(false);
    if (error) {
      setBlad(error.message);
      return;
    }
    if (!data.session) {
      setWyslano(true);
    }
  }

  if (wyslano) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 size-14 rounded-full bg-primary" />
          <h1 className="text-3xl font-semibold tracking-tight">Panel Ceramika</h1>
        </div>
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
              <MailCheck className="size-6" />
            </div>
            <CardTitle className="text-xl">Sprawdź skrzynkę</CardTitle>
            <CardDescription>
              Konto założone! Wysłaliśmy link potwierdzający na <span className="font-medium text-foreground">{email.trim()}</span>.
              Kliknij go, a trafisz prosto do swojego panelu.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Mail nie dotarł? Zajrzyj do spamu albo spróbuj ponownie za kilka minut.
            </p>
            <Button variant="outline" className="w-full" onClick={() => setWyslano(false)}>
              <ArrowLeft className="size-4" /> Wróć do logowania
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 size-14 rounded-full bg-primary" />
        <h1 className="text-3xl font-semibold tracking-tight">Panel Ceramika</h1>
        <p className="mt-2 text-muted-foreground">Zaloguj się do panelu pracowni albo swojego konta członka.</p>
      </div>
      <Card className="w-full max-w-md">
        <Tabs defaultValue="logowanie">
          <CardHeader>
            <TabsList className="w-full">
              <TabsTrigger value="logowanie" className="flex-1">
                <LogIn className="size-4" /> Logowanie
              </TabsTrigger>
              <TabsTrigger value="rejestracja" className="flex-1">
                <UserPlus className="size-4" /> Rejestracja
              </TabsTrigger>
            </TabsList>
          </CardHeader>
          <CardContent className="space-y-4">
            <TabsContent value="rejestracja" className="space-y-4">
              <CardDescription>Nowe konto członka pracowni — zapisy na warsztaty, Twoje prace i rachunek.</CardDescription>
              <div className="space-y-2">
                <Label htmlFor="imie">Imię i nazwisko</Label>
                <Input id="imie" value={imie} onChange={(e) => setImie(e.target.value)} placeholder="np. Marta Kowal" />
              </div>
            </TabsContent>
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ty@przyklad.pl" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="haslo">Hasło</Label>
              <Input
                id="haslo"
                type="password"
                value={haslo}
                onChange={(e) => setHaslo(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && zaloguj()}
              />
            </div>
            {blad && <p className="text-sm font-medium text-red-700">{blad}</p>}
            {info && <p className="text-sm font-medium text-green-700">{info}</p>}
            <TabsContent value="logowanie">
              <Button className="w-full" size="lg" onClick={zaloguj} disabled={wToku || !email || !haslo}>
                {wToku ? "Logowanie…" : "Zaloguj się"}
              </Button>
            </TabsContent>
            <TabsContent value="rejestracja">
              <Button className="w-full" size="lg" onClick={zarejestruj} disabled={wToku || !email || !haslo}>
                {wToku ? "Tworzenie konta…" : "Utwórz konto"}
              </Button>
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>
    </div>
  );
}
