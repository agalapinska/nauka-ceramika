"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Flame, Users, TrendingUp, AlertTriangle, ArrowRight, MessageCircleQuestion, BellRing, Plus, Download, CalendarDays } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { SkeletonKart } from "@/components/wczytywanie";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/lib/supabase";
import { maUprawnienie, useAuth } from "@/lib/auth";
import { rachunekZPrac, type PozycjaRachunku } from "@/lib/rachunek";
import type { Cennik, Oplata, PozycjaMagazynu, Praca, Profil, Przypomnienie, Pytanie, SzkliwoCennik, Warsztat, Wypal, WypalZPraca, ZapisWarsztat } from "@/lib/types";

const DZIS = new Date().toISOString().slice(0, 10);

function fmtData(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("pl-PL", { day: "numeric", month: "short" });
}

export default function Pulpit() {
  const { profil } = useAuth();
  const widziRaporty = maUprawnienie(profil, "raporty");
  const [loading, setLoading] = useState(true);
  const [wypaly, setWypaly] = useState<WypalZPraca[]>([]);
  const [czlonkowie, setCzlonkowie] = useState<Profil[]>([]);
  const [prace, setPrace] = useState<Praca[]>([]);
  const [cennik, setCennik] = useState<Cennik | null>(null);
  const [szkliwaCennik, setSzkliwaCennik] = useState<SzkliwoCennik[]>([]);
  const [oplaty, setOplaty] = useState<Oplata[]>([]);
  const [magazyn, setMagazyn] = useState<PozycjaMagazynu[]>([]);
  const [pytania, setPytania] = useState<(Pytanie & { profile: { imie: string } | null })[]>([]);
  const [przypomnienia, setPrzypomnienia] = useState<Przypomnienie[]>([]);
  const [warsztaty, setWarsztaty] = useState<Warsztat[]>([]);
  const [zapisy, setZapisy] = useState<ZapisWarsztat[]>([]);
  const [nowyTekst, setNowyTekst] = useState("");
  const [nowyTermin, setNowyTermin] = useState(DZIS);
  const [miesiac, setMiesiac] = useState(DZIS.slice(0, 7));
  const [stanNa, setStanNa] = useState("");

  async function wczytaj() {
    const [w, p, pr, c, sc, op, mg, py, pp, wa, za] = await Promise.all([
      supabase.from("wypaly").select("*, prace(tytul, glina_kg), profile(imie, email)").order("data", { ascending: false }),
      supabase.from("profile").select("*").eq("rola", "czlonek"),
      supabase.from("prace").select("*"),
      supabase.from("cennik").select("*").limit(1).single(),
      supabase.from("szkliwa_cennik").select("*"),
      supabase.from("oplaty").select("*"),
      supabase.from("magazyn").select("*"),
      supabase.from("pytania").select("*, profile(imie)").eq("status", "otwarte").order("created_at", { ascending: false }),
      supabase.from("przypomnienia").select("*").order("termin"),
      supabase.from("warsztaty").select("*"),
      supabase.from("zapisy_warsztaty").select("*"),
    ]);
    setWypaly((w.data as WypalZPraca[]) ?? []);
    setCzlonkowie(p.data ?? []);
    setPrace(pr.data ?? []);
    setCennik(c.data ?? null);
    setSzkliwaCennik(sc.data ?? []);
    setOplaty(op.data ?? []);
    setMagazyn(mg.data ?? []);
    setPytania((py.data as (Pytanie & { profile: { imie: string } | null })[]) ?? []);
    setPrzypomnienia(pp.data ?? []);
    setWarsztaty(wa.data ?? []);
    setZapisy(za.data ?? []);
    setStanNa(new Date().toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" }));
    setLoading(false);
  }
  useEffect(() => { wczytaj(); }, []);

  /** Pozycje rachunków wszystkich członków (z informacją o członku). */
  const pozycje = useMemo(() => {
    if (!cennik) return [] as (PozycjaRachunku & { czlonek: string })[];
    const r: (PozycjaRachunku & { czlonek: string })[] = [];
    for (const cz of czlonkowie) {
      const oplacone = new Set(oplaty.filter((o) => o.czlonek_id === cz.id).map((o) => o.klucz));
      const poz = rachunekZPrac(
        prace.filter((p) => p.czlonek_id === cz.id),
        wypaly.filter((w) => w.czlonek_id === cz.id) as Wypal[],
        cennik,
        szkliwaCennik,
        oplacone
      );
      for (const p of poz) r.push({ ...p, czlonek: cz.imie });
    }
    return r;
  }, [czlonkowie, prace, wypaly, cennik, szkliwaCennik, oplaty]);

  const aktywne = wypaly.filter((w) => w.status !== "rozliczone");
  const doOdbioru = wypaly.filter((w) => w.status === "do odbioru").length;
  const nieoplacone = pozycje.filter((p) => !p.oplacone).reduce((s, p) => s + p.kwota, 0);
  const ostrzezenia = magazyn.filter((m) => m.srednia > 0 && m.stan < m.srednia);
  const nadchodzace = warsztaty.filter((w) => !w.data || w.data.slice(0, 10) >= DZIS);
  const zapisyNadchodzace = zapisy.filter((z) => nadchodzace.some((w) => w.id === z.warsztat_id)).length;

  const pozycjeMiesiaca = pozycje.filter((p) => p.data.slice(0, 7) === miesiac);
  const przychodOplacony = pozycjeMiesiaca.filter((p) => p.oplacone).reduce((s, p) => s + p.kwota, 0);
  const przychodNieoplacony = pozycjeMiesiaca.filter((p) => !p.oplacone).reduce((s, p) => s + p.kwota, 0);

  async function dodajPrzypomnienie() {
    if (!nowyTekst.trim()) return;
    await supabase.from("przypomnienia").insert({ tekst: nowyTekst.trim(), termin: `${nowyTermin}T08:00:00`, done: false });
    setNowyTekst("");
    wczytaj();
  }
  async function przelaczPrzypomnienie(p: Przypomnienie) {
    await supabase.from("przypomnienia").update({ done: !p.done }).eq("id", p.id);
    wczytaj();
  }

  function eksportCSV() {
    const naglowek = "Członek;Praca;Data;Opis;Ilość;Kwota;Opłacone";
    const wiersze = pozycjeMiesiaca.map((p) =>
      [p.czlonek, p.praca, p.data.slice(0, 10), p.opis, p.ilosc, p.kwota.toFixed(2).replace(".", ","), p.oplacone ? "tak" : "nie"].join(";")
    );
    const suma = `;;;;SUMA;${(przychodOplacony + przychodNieoplacony).toFixed(2).replace(".", ",")};`;
    const csv = "﻿" + [naglowek, ...wiersze, suma].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ceramika-raport-${miesiac}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <SkeletonKart ile={4} />;

  const kpi = [
    { label: "Wypały w toku", value: aktywne.length, hint: `${doOdbioru} do odbioru`, icon: Flame },
    ...(widziRaporty
      ? [{ label: "Do zapłaty (członkowie)", value: `${nieoplacone.toFixed(2).replace(".", ",")} zł`, hint: "nieopłacone pozycje rachunków", icon: TrendingUp }]
      : []),
    { label: "Członkowie", value: czlonkowie.length, hint: "konta w panelu", icon: Users },
    { label: "Zapisy na warsztaty", value: zapisyNadchodzace, hint: `${nadchodzace.length} nadchodzących terminów`, icon: CalendarDays },
    { label: "Ostrzeżenia magazynowe", value: ostrzezenia.length, hint: ostrzezenia.map((o) => o.nazwa).join(", ") || "wszystko OK", icon: AlertTriangle },
  ];

  return (
    <>
      <PageHeader title="Dzień dobry!" description={`${new Date().toLocaleDateString("pl-PL", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} — co się dzieje w pracowni.${stanNa ? ` · stan na ${stanNa}` : ""}`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpi.map((k) => (
          <Card key={k.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription>{k.label}</CardDescription>
              <k.icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{k.value}</div>
              <p className="mt-1 truncate text-xs text-muted-foreground">{k.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Kolejka wypałów</CardTitle>
              <CardDescription>Najbliższe prace do wypalenia i odbioru</CardDescription>
            </div>
            <Button render={<Link href="/pracownia/wypaly" />} nativeButton={false} variant="outline" size="sm">
              Wszystkie <ArrowRight className="size-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Członek</TableHead>
                  <TableHead>Praca</TableHead>
                  <TableHead>Etap</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {aktywne.slice(0, 5).map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="font-medium">{w.profile?.imie ?? "—"}</TableCell>
                    <TableCell>{w.prace?.tytul ?? "—"}</TableCell>
                    <TableCell>{w.etap}. wypał{w.asap ? " · ASAP" : ""}</TableCell>
                    <TableCell><StatusBadge value={w.status} /></TableCell>
                  </TableRow>
                ))}
                {aktywne.length === 0 && (
                  <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">Brak wypałów w toku</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><AlertTriangle className="size-4 text-amber-600" /> Zamów wkrótce</CardTitle>
              <CardDescription>Stan poniżej średniego miesięcznego zużycia</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {ostrzezenia.map((m) => (
                <div key={m.id} className="flex items-center justify-between text-sm">
                  <span>{m.nazwa}</span>
                  <span className="text-muted-foreground">{m.stan} / śr. {m.srednia} {m.jednostka}</span>
                </div>
              ))}
              {ostrzezenia.length === 0 && <p className="text-sm text-muted-foreground">Wszystkie stany w normie.</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><MessageCircleQuestion className="size-4" /> Pytania od członków</CardTitle>
              <CardDescription>Bez odpowiedzi w bazie — odpowiedz raz, baza rośnie</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {pytania.slice(0, 3).map((p) => (
                <div key={p.id} className="text-sm">
                  <div className="font-medium">„{p.tresc}”</div>
                  <div className="text-xs text-muted-foreground">{p.profile?.imie ?? "gość"} · {fmtData(p.created_at)}</div>
                </div>
              ))}
              {pytania.length === 0 && <p className="text-sm text-muted-foreground">Brak otwartych pytań.</p>}
              <Button render={<Link href="/pracownia/tresci" />} nativeButton={false} variant="secondary" size="sm" className="w-full">Odpowiedz</Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><BellRing className="size-4" /> Przypomnienia</CardTitle>
            <CardDescription>Terminy i rzeczy do pamiętania</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input placeholder="np. zamówić glinę" value={nowyTekst} onChange={(e) => setNowyTekst(e.target.value)} />
              <Input type="date" className="w-40" value={nowyTermin} onChange={(e) => setNowyTermin(e.target.value)} />
              <Button size="icon" onClick={dodajPrzypomnienie} aria-label="Dodaj przypomnienie"><Plus className="size-4" /></Button>
            </div>
            <ul className="divide-y">
              {przypomnienia.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2">
                  <Checkbox checked={p.done} onCheckedChange={() => przelaczPrzypomnienie(p)} />
                  <span className={`flex-1 text-sm ${p.done ? "text-muted-foreground line-through" : ""}`}>{p.tekst}</span>
                  <span className={`text-xs ${!p.done && p.termin.slice(0, 10) < DZIS ? "font-medium text-red-700" : "text-muted-foreground"}`}>{fmtData(p.termin)}</span>
                </li>
              ))}
              {przypomnienia.length === 0 && <li className="py-4 text-center text-sm text-muted-foreground">Brak przypomnień.</li>}
            </ul>
          </CardContent>
        </Card>

        {widziRaporty && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Raport miesiąca</CardTitle>
              <CardDescription>Przychód z rachunków członków (glina, wypały, szkliwa)</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Input type="month" className="w-40" value={miesiac} onChange={(e) => setMiesiac(e.target.value)} />
              <Button variant="outline" size="sm" onClick={eksportCSV}><Download className="size-4" /> CSV</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-4 grid grid-cols-3 gap-4 text-center">
              <div><div className="text-xl font-semibold">{(przychodOplacony + przychodNieoplacony).toFixed(2).replace(".", ",")} zł</div><div className="text-xs text-muted-foreground">razem</div></div>
              <div><div className="text-xl font-semibold text-emerald-700">{przychodOplacony.toFixed(2).replace(".", ",")} zł</div><div className="text-xs text-muted-foreground">opłacone</div></div>
              <div><div className="text-xl font-semibold text-amber-700">{przychodNieoplacony.toFixed(2).replace(".", ",")} zł</div><div className="text-xs text-muted-foreground">do zapłaty</div></div>
            </div>
            <p className="text-xs text-muted-foreground">{pozycjeMiesiaca.length} pozycji w miesiącu {miesiac}. Pełna kartoteka per członek w zakładce Abonenci.</p>
          </CardContent>
        </Card>
        )}
      </div>
    </>
  );
}
