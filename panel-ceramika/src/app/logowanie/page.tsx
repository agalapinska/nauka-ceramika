"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MailCheck, ArrowLeft, User, Building2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { IkonaMotywu } from "@/components/motyw";
import { LogoCeramiczne } from "@/components/logo-ceramiczne";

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
  const [resetWyslany, setResetWyslany] = useState(false);
  const [zgoda, setZgoda] = useState(false);
  const [typKonta, setTypKonta] = useState<"czlonek" | "wlasciciel">("czlonek");
  const [kod, setKod] = useState("");
  const [nazwaPracowni, setNazwaPracowni] = useState("");
  const [zakladka, setZakladka] = useState("logowanie");

  // Linki ze strony głównej i zaproszenia: ?rejestracja=1, ?typ=pracownia, ?kod=XXXXXXXX
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const k = p.get("kod");
    if (k) {
      setKod(k.toUpperCase());
      setTypKonta("czlonek");
      setZakladka("rejestracja");
    }
    if (p.get("rejestracja")) setZakladka("rejestracja");
    if (p.get("typ") === "pracownia") setTypKonta("wlasciciel");
  }, []);

  async function wyslijReset() {
    setBlad("");
    setInfo("");
    if (!email.trim()) {
      setBlad("Wpisz najpierw swój e-mail, a potem kliknij „Nie pamiętasz hasła?”.");
      return;
    }
    setWToku(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    setWToku(false);
    if (error) {
      setBlad(error.message);
      return;
    }
    setResetWyslany(true);
  }

  useEffect(() => {
    if (!laduje && sesja && profil) {
      router.replace(profil.rola === "czlonek" ? "/czlonek/" : "/pracownia/");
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
    if (!zgoda) {
      setBlad("Zaznacz zgodę na przetwarzanie danych, bez niej nie możemy założyć konta.");
      return;
    }
    if (haslo.length < 6) {
      setBlad("Hasło musi mieć co najmniej 6 znaków.");
      return;
    }
    if (typKonta === "wlasciciel" && !nazwaPracowni.trim()) {
      setBlad("Podaj nazwę swojej pracowni.");
      return;
    }
    setWToku(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: haslo,
      options: {
        data: {
          imie: imie.trim(),
          rola: typKonta,
          pracownia_kod: typKonta === "czlonek" ? kod.trim().toUpperCase() : "",
          pracownia_nazwa: typKonta === "wlasciciel" ? nazwaPracowni.trim() : "",
        },
      },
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

  if (resetWyslany) {
    return (
      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-12">
        <IkonaMotywu className="absolute right-4 top-4" />
        <div className="mb-8 text-center">
          <LogoCeramiczne className="mx-auto mb-4" />
          <h1 className="text-3xl font-semibold tracking-tight">Panel Ceramika</h1>
        </div>
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
              <MailCheck className="size-6" />
            </div>
            <CardTitle className="text-xl">Link do zmiany hasła wysłany</CardTitle>
            <CardDescription>
              Jeśli konto <span className="font-medium text-foreground">{email.trim()}</span> istnieje, za chwilę dostaniesz
              maila. Kliknij link, a przeniesiemy Cię prosto do ustawienia nowego hasła.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" className="w-full" onClick={() => setResetWyslany(false)}>
              <ArrowLeft className="size-4" /> Wróć do logowania
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (wyslano) {
    return (
      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-12">
        <IkonaMotywu className="absolute right-4 top-4" />
        <div className="mb-8 text-center">
          <LogoCeramiczne className="mx-auto mb-4" />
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
    <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-12">
      <IkonaMotywu className="absolute right-4 top-4" />
      <div className="mb-8 text-center">
        <Link href="/" className="group inline-block">
          <LogoCeramiczne className="mx-auto mb-4 transition-transform group-hover:scale-105" />
          <h1 className="text-3xl font-semibold tracking-tight">Panel Ceramika</h1>
        </Link>
        <p className="mt-2 text-muted-foreground">{zakladka === "logowanie" ? "Zaloguj się do panelu pracowni albo swojego konta." : "Załóż konto pracowni albo uczestnika."}</p>
      </div>
      <Card className="w-full max-w-md">
        <CardContent className="space-y-4">
          {zakladka === "rejestracja" && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTypKonta("czlonek")}
                  className={`flex flex-col items-center gap-1 rounded-lg border p-3 text-sm font-medium transition-colors ${
                    typKonta === "czlonek" ? "border-primary bg-secondary" : "text-muted-foreground hover:bg-secondary/50"
                  }`}
                >
                  <User className="size-5" /> Członek pracowni
                </button>
                <button
                  type="button"
                  onClick={() => setTypKonta("wlasciciel")}
                  className={`flex flex-col items-center gap-1 rounded-lg border p-3 text-sm font-medium transition-colors ${
                    typKonta === "wlasciciel" ? "border-primary bg-secondary" : "text-muted-foreground hover:bg-secondary/50"
                  }`}
                >
                  <Building2 className="size-5" /> Pracownia
                </button>
              </div>
              <CardDescription>
                {typKonta === "czlonek"
                  ? "Konto członka: Twoje prace, rachunek, kursy i zapisy na warsztaty."
                  : "Konto pracowni: kolejka wypałów, rozliczenia, magazyn i własny link zaproszeń dla członków."}
              </CardDescription>
              <div className="space-y-2">
                <Label htmlFor="imie">Imię i nazwisko</Label>
                <Input id="imie" value={imie} onChange={(e) => setImie(e.target.value)} placeholder="np. Marta Kowal" />
              </div>
              {typKonta === "czlonek" ? (
                <div className="space-y-2">
                  <Label htmlFor="kod">Kod zaproszenia od pracowni</Label>
                  <Input
                    id="kod"
                    value={kod}
                    onChange={(e) => setKod(e.target.value.toUpperCase())}
                    placeholder="np. A1B2C3D4"
                    className="font-mono"
                  />
                  <p className="text-xs text-muted-foreground">
                    Znajdziesz go w linku od swojej pracowni. Nie masz? Możesz go dodać też po rejestracji.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="nazwaPracowni">Nazwa pracowni</Label>
                  <Input
                    id="nazwaPracowni"
                    value={nazwaPracowni}
                    onChange={(e) => setNazwaPracowni(e.target.value)}
                    placeholder="np. Glina i Ogień"
                  />
                </div>
              )}
            </>
          )}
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
              onKeyDown={(e) => e.key === "Enter" && (zakladka === "logowanie" ? zaloguj() : zarejestruj())}
            />
          </div>
          {blad && <p className="text-sm font-medium text-red-700">{blad}</p>}
          {info && <p className="text-sm font-medium text-green-700">{info}</p>}
          {zakladka === "logowanie" ? (
            <>
              <Button className="w-full" size="lg" onClick={zaloguj} disabled={wToku || !email || !haslo}>
                {wToku ? "Logowanie…" : "Zaloguj się"}
              </Button>
              <button
                type="button"
                onClick={wyslijReset}
                className="w-full text-center text-sm text-muted-foreground underline-offset-4 hover:underline"
              >
                Nie pamiętasz hasła?
              </button>
              <div className="border-t pt-4 text-center">
                <p className="text-sm text-muted-foreground">Nie masz konta?</p>
                <Button
                  variant="outline"
                  className="mt-3 w-full"
                  size="lg"
                  onClick={() => { setZakladka("rejestracja"); setBlad(""); setInfo(""); }}
                >
                  Zarejestruj się
                </Button>
              </div>
            </>
          ) : (
            <>
              <label className="flex items-start gap-2 text-sm text-muted-foreground">
                <Checkbox checked={zgoda} onCheckedChange={(v) => setZgoda(!!v)} className="mt-0.5" />
                <span>
                  Zgadzam się na przetwarzanie moich danych (imię, e-mail, telefon) przez pracownię w celu prowadzenia
                  konta, zgodnie z <Link href="/prywatnosc/" className="underline underline-offset-4">polityką prywatności</Link>.
                </span>
              </label>
              <Button className="w-full" size="lg" onClick={zarejestruj} disabled={wToku || !email || !haslo}>
                {wToku ? "Tworzenie konta…" : "Utwórz konto"}
              </Button>
              <div className="border-t pt-4 text-center">
                <p className="text-sm text-muted-foreground">Masz już konto?</p>
                <Button
                  variant="outline"
                  className="mt-3 w-full"
                  size="lg"
                  onClick={() => { setZakladka("logowanie"); setBlad(""); setInfo(""); }}
                >
                  Zaloguj się
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
