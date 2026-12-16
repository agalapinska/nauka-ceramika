"use client";

import { useState } from "react";
import { Upload, Check } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";

/* eslint-disable @typescript-eslint/no-explicit-any */

type Sekcja = {
  klucz: string;
  nazwa: string;
  opis: string;
  wiersze: () => Record<string, unknown>[];
  tabela: string;
};

function tekst(...czesci: unknown[]) {
  return czesci.filter((c) => c !== undefined && c !== null && String(c).trim() !== "").map(String).join(" · ");
}

export default function ImportDanych() {
  const [stan, setStan] = useState<any | null>(null);
  const [nazwaPliku, setNazwaPliku] = useState("");
  const [blad, setBlad] = useState("");
  const [wyniki, setWyniki] = useState<Record<string, string>>({});
  const [trwa, setTrwa] = useState<string | null>(null);

  function wczytajPlik(e: React.ChangeEvent<HTMLInputElement>) {
    const plik = e.target.files?.[0];
    if (!plik) return;
    setNazwaPliku(plik.name);
    setBlad("");
    setWyniki({});
    const czytnik = new FileReader();
    czytnik.onload = () => {
      try {
        const dane = JSON.parse(String(czytnik.result));
        setStan(dane);
      } catch {
        setStan(null);
        setBlad("To nie jest poprawny plik JSON. Wyeksportuj dane z aplikacji nauka-ceramika (kopia zapasowa).");
      }
    };
    czytnik.readAsText(plik);
  }

  const prac = stan?.prac ?? {};

  const sekcje: Sekcja[] = [
    {
      klucz: "todo",
      nazwa: "Do zrobienia",
      opis: "lista zadań → zadania (kategoria: sprawy klientów)",
      tabela: "zadania",
      wiersze: () =>
        (Array.isArray(stan?.todo) ? stan.todo : []).map((t: any) => ({
          kategoria: "klient",
          tytul: tekst(t.t, t.x) || "zadanie",
          kto: t.k ?? "",
          termin: null,
          zrobione: t.s === "zr" || t.done === true,
          zrodlo: "import",
        })),
    },
    {
      klucz: "przyp",
      nazwa: "Przypomnienia",
      opis: "przypomnienia z terminami",
      tabela: "przypomnienia",
      wiersze: () =>
        (Array.isArray(stan?.przyp) ? stan.przyp : []).map((p: any) => ({
          tekst: tekst(p.t, p.tekst, p.x) || "przypomnienie",
          termin: p.d || p.termin ? `${String(p.d ?? p.termin).slice(0, 10)}T08:00:00` : new Date().toISOString(),
          done: !!p.done,
        })),
    },
    {
      klucz: "klienci",
      nazwa: "Klienci",
      opis: "klienci bez kont → kontakty (CRM)",
      tabela: "kontakty",
      wiersze: () =>
        (Array.isArray(prac?.klienci) ? prac.klienci : []).map((k: any) => ({
          imie: k.n ?? "bez nazwy",
          email: k.m ?? "",
          telefon: k.t ?? "",
          link: k.l ?? "",
          komentarz: k.k ?? "",
          saldo: Number(k.saldo) || 0,
        })),
    },
    {
      klucz: "magazyn",
      nazwa: "Surowce i masy",
      opis: "surowce (proszki, g) i masy (gliny, kg) → magazyn",
      tabela: "magazyn",
      wiersze: () => [
        ...(Array.isArray(prac?.surowce) ? prac.surowce : []).map((s: any) => ({
          nazwa: s.n ?? "surowiec",
          typ: "proszkowe",
          jednostka: "g",
          stan: Number(s.stan ?? s.s) || 0,
          srednia: 0,
          ostatni_przeglad: null,
          data_zamowienia: null,
        })),
        ...(Array.isArray(prac?.masy) ? prac.masy : []).map((m: any) => ({
          nazwa: m.n ?? "masa",
          typ: "glina",
          jednostka: "kg",
          stan: 0,
          srednia: 0,
          ostatni_przeglad: null,
          data_zamowienia: null,
        })),
      ],
    },
    {
      klucz: "szkliwa",
      nazwa: "Szkliwa",
      opis: "receptury szkliw → biblioteka szkliw (bez zdjęć)",
      tabela: "biblioteka_szkliw",
      wiersze: () =>
        (Array.isArray(prac?.szkliwa) ? prac.szkliwa : []).map((s: any) => ({
          szkliwo: s.n ?? "szkliwo",
          glina: "—",
          stozek: s.t != null ? String(s.t) : "",
          kolor: "oklch(0.8 0.03 80)",
          uwagi: tekst(s.prod, s.woda, s.u),
        })),
    },
    {
      klucz: "wypaly",
      nazwa: "Zaplanowane wypały",
      opis: "wpisy kalendarza wypałów → przypomnienia",
      tabela: "przypomnienia",
      wiersze: () =>
        (Array.isArray(prac?.wypaly) ? prac.wypaly : []).map((w: any) => ({
          tekst: `Wypał: ${tekst(w.typ, w.uwagi) || "zaplanowany"}`,
          termin: w.data ? `${String(w.data).slice(0, 10)}T08:00:00` : new Date().toISOString(),
          done: false,
        })),
    },
  ];

  async function importuj(s: Sekcja) {
    const wiersze = s.wiersze();
    if (wiersze.length === 0) return;
    setTrwa(s.klucz);
    const { error } = await supabase.from(s.tabela).insert(wiersze);
    setTrwa(null);
    setWyniki((w) => ({ ...w, [s.klucz]: error ? `błąd: ${error.message}` : `zaimportowano ${wiersze.length}` }));
  }

  return (
    <>
      <PageHeader
        title="Import danych"
        description="Przenieś dane ze starej aplikacji nauka-ceramika: wgraj plik kopii zapasowej (.json), a potem zaimportuj sekcje."
      />
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Upload className="size-4" /> Plik kopii zapasowej</CardTitle>
          <CardDescription>
            W starej aplikacji: Pracownia → kopia zapasowa → pobierz .json. Tutaj: wybierz ten plik.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Input type="file" accept=".json,application/json" onChange={wczytajPlik} className="max-w-md" />
          {nazwaPliku && !blad && <p className="mt-2 text-sm text-muted-foreground">Wczytano: {nazwaPliku}</p>}
          {blad && <p className="mt-2 text-sm text-red-700">{blad}</p>}
        </CardContent>
      </Card>

      {stan && (
        <div className="grid gap-4 md:grid-cols-2">
          {sekcje.map((s) => {
            const n = s.wiersze().length;
            const wynik = wyniki[s.klucz];
            return (
              <Card key={s.klucz}>
                <CardHeader>
                  <CardTitle className="text-base">{s.nazwa}</CardTitle>
                  <CardDescription>{s.opis}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{n === 0 ? "nic do zaimportowania" : `znaleziono ${n} pozycji`}</span>
                  {wynik ? (
                    <span className={`flex items-center gap-1 text-sm font-medium ${wynik.startsWith("błąd") ? "text-red-700" : "text-emerald-700"}`}>
                      {!wynik.startsWith("błąd") && <Check className="size-4" />} {wynik}
                    </span>
                  ) : (
                    <Button size="sm" disabled={n === 0 || trwa !== null} onClick={() => importuj(s)}>
                      {trwa === s.klucz ? "Importuję…" : "Importuj"}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {stan && (
        <p className="mt-6 text-sm text-muted-foreground">
          Import dopisuje rekordy (nie nadpisuje) — nie klikaj dwa razy tej samej sekcji, bo dane się zdublują.
          Zdjęcia i prace członków nie są przenoszone: członkowie zgłaszają prace sami ze swoich kont.
        </p>
      )}
    </>
  );
}
