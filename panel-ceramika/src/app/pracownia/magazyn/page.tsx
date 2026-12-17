"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ClipboardCheck, CalendarClock, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { SkeletonKart } from "@/components/wczytywanie";
import { usePotwierdz } from "@/components/potwierdz";
import { useToast } from "@/components/toast";
import { maUprawnienie, useAuth } from "@/lib/auth";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/lib/supabase";
import type { Cennik, PozycjaMagazynu, Przeglad, SzkliwoCennik } from "@/lib/types";
import { stawkaSzkliwa } from "@/lib/rachunek";

const DZIS = new Date().toISOString().slice(0, 10);
const CYKL_PRZEGLADU_DNI = 14;
const dni = (a: string, b: string) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString("pl-PL", { day: "numeric", month: "short" }) : "—");

const pustaPozycja = { nazwa: "", typ: "proszkowe", jednostka: "g", stan: "0", srednia: "0" };

export default function Magazyn() {
  const { profil } = useAuth();
  const moze = maUprawnienie(profil, "magazyn");
  const { potwierdz, dialogPotwierdzenia } = usePotwierdz();
  const pokaz = useToast();
  const [loading, setLoading] = useState(true);
  const [magazyn, setMagazyn] = useState<PozycjaMagazynu[]>([]);
  const [przeglady, setPrzeglady] = useState<Przeglad[]>([]);
  const [cennik, setCennik] = useState<Cennik | null>(null);
  const [wypalySzkliwne, setWypalySzkliwne] = useState<{ kg: number; szkliwa: string[]; data: string }[]>([]);
  const [szkliwaCennik, setSzkliwaCennik] = useState<SzkliwoCennik[]>([]);
  const [open, setOpen] = useState(false);
  const [formStany, setFormStany] = useState<Record<string, string>>({});
  const [dodajOpen, setDodajOpen] = useState(false);
  const [formPozycji, setFormPozycji] = useState(pustaPozycja);

  async function wczytaj() {
    const [m, p, c, w, sc] = await Promise.all([
      supabase.from("magazyn").select("*").order("nazwa"),
      supabase.from("przeglady").select("*").order("data"),
      supabase.from("cennik").select("*").limit(1).single(),
      supabase.from("wypaly").select("kg, szkliwa, data").eq("etap", 2).eq("wlasne_szkliwa", false),
      supabase.from("szkliwa_cennik").select("*"),
    ]);
    setSzkliwaCennik(sc.data ?? []);
    setMagazyn(m.data ?? []);
    setPrzeglady((p.data as Przeglad[]) ?? []);
    setCennik(c.data ?? null);
    setWypalySzkliwne((w.data as { kg: number; szkliwa: string[]; data: string }[]) ?? []);
    setLoading(false);
  }
  useEffect(() => { wczytaj(); }, []);

  const ostatni = magazyn.reduce<string | null>((acc, p) => (p.ostatni_przeglad && (!acc || p.ostatni_przeglad > acc) ? p.ostatni_przeglad : acc), null);
  const dniOdPrzegladu = ostatni ? dni(ostatni, DZIS) : null;
  const czasNaPrzeglad = dniOdPrzegladu === null || dniOdPrzegladu >= CYKL_PRZEGLADU_DNI;

  const pozycje = magazyn.map((p) => {
    const dniZapasu = p.srednia > 0 ? (p.stan / p.srednia) * 30 : Infinity;
    return { ...p, dniZapasu, ostrzezenie: p.srednia > 0 && p.stan < p.srednia };
  });
  const ostrzezenia = pozycje.filter((p) => p.ostrzezenie);

  function otworzPrzeglad(v: boolean) {
    if (v) setFormStany(Object.fromEntries(magazyn.map((p) => [p.nazwa, String(p.stan)])));
    setOpen(v);
  }

  async function zapiszPrzeglad() {
    const stany = Object.fromEntries(magazyn.map((p) => [p.nazwa, Number(formStany[p.nazwa] ?? p.stan)]));
    await supabase.from("przeglady").insert({ data: DZIS, stany });
    await Promise.all(
      magazyn.map((p) => {
        const nowyStan = stany[p.nazwa];
        const dniMiedzy = p.ostatni_przeglad ? Math.max(1, dni(p.ostatni_przeglad, DZIS)) : null;
        const zuzyte = Math.max(0, p.stan - nowyStan);
        const srednia = dniMiedzy ? Math.round(((zuzyte / dniMiedzy) * 30 + p.srednia) / 2) : p.srednia;
        return supabase.from("magazyn").update({ stan: nowyStan, srednia, ostatni_przeglad: DZIS }).eq("id", p.id);
      })
    );
    setOpen(false);
    pokaz("Zapisano");
    wczytaj();
  }

  async function dodajPozycje() {
    if (!formPozycji.nazwa.trim()) return;
    await supabase.from("magazyn").insert({
      nazwa: formPozycji.nazwa.trim(),
      typ: formPozycji.typ,
      jednostka: formPozycji.jednostka,
      stan: Number(formPozycji.stan) || 0,
      srednia: Number(formPozycji.srednia) || 0,
      ostatni_przeglad: DZIS,
      data_zamowienia: DZIS,
    });
    setDodajOpen(false);
    setFormPozycji(pustaPozycja);
    pokaz("Zapisano");
    wczytaj();
  }
  async function usunPozycje(p: PozycjaMagazynu) {
    if (!(await potwierdz({ tytul: `Usunąć „${p.nazwa}" z magazynu?` }))) return;
    await supabase.from("magazyn").delete().eq("id", p.id);
    wczytaj();
  }
  async function zmienStan(p: PozycjaMagazynu, stan: number) {
    await supabase.from("magazyn").update({ stan }).eq("id", p.id);
    setMagazyn((m) => m.map((x) => (x.id === p.id ? { ...x, stan } : x)));
  }

  const dialogPrzegladu = (
    <Dialog open={open} onOpenChange={otworzPrzeglad}>
      <DialogTrigger render={<Button />}><ClipboardCheck className="size-4" /> Zrób przegląd</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Przegląd magazynu</DialogTitle>
          <DialogDescription>Wpisz, ile faktycznie jest na półce. Z różnicy między przeglądami liczy się średnie miesięczne zużycie.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          {magazyn.map((p) => (
            <div key={p.id} className="grid grid-cols-[1fr_120px] items-center gap-3">
              <div>
                <Label htmlFor={`st-${p.id}`}>{p.nazwa}</Label>
                <div className="text-xs text-muted-foreground">przegląd {fmt(p.ostatni_przeglad)}: {p.stan} {p.jednostka}</div>
              </div>
              <div className="flex items-center gap-2">
                <Input id={`st-${p.id}`} type="number" value={formStany[p.nazwa] ?? ""} onChange={(e) => setFormStany({ ...formStany, [p.nazwa]: e.target.value })} />
                <span className="w-6 text-sm text-muted-foreground">{p.jednostka}</span>
              </div>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Anuluj</Button>
          <Button onClick={zapiszPrzeglad}>Zapisz przegląd</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  const dialogDodania = (
    <Dialog open={dodajOpen} onOpenChange={setDodajOpen}>
      <DialogTrigger render={<Button variant="outline" />}><Plus className="size-4" /> Dodaj pozycję</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nowa pozycja magazynu</DialogTitle>
          <DialogDescription>Szkliwo fluidowe (ml), proszkowe (g) albo glina (kg).</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="mnazwa">Nazwa</Label>
            <Input id="mnazwa" placeholder="np. Celadon" value={formPozycji.nazwa} onChange={(e) => setFormPozycji({ ...formPozycji, nazwa: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Typ</Label>
              <Select value={formPozycji.typ} onValueChange={(v) => {
                const typ = (v as string) ?? "proszkowe";
                setFormPozycji({ ...formPozycji, typ, jednostka: typ === "fluidowe" ? "ml" : typ === "glina" ? "kg" : "g" });
              }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="fluidowe">szkliwo fluidowe</SelectItem>
                  <SelectItem value="proszkowe">szkliwo proszkowe</SelectItem>
                  <SelectItem value="glina">glina</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="mstan">Stan ({formPozycji.jednostka})</Label>
              <Input id="mstan" type="number" value={formPozycji.stan} onChange={(e) => setFormPozycji({ ...formPozycji, stan: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="msr">Średnie zużycie / msc ({formPozycji.jednostka})</Label>
            <Input id="msr" type="number" value={formPozycji.srednia} onChange={(e) => setFormPozycji({ ...formPozycji, srednia: e.target.value })} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setDodajOpen(false)}>Anuluj</Button>
          <Button onClick={dodajPozycje}>Dodaj</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  if (loading) return <SkeletonKart ile={4} />;

  /** Szacowany rozchód konkretnych szkliw z wypałów: kg pracy x stawka danego szkliwa (g/kg z cennika). */
  const od30 = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const cennikOk = cennik !== null;
  const zuzycieSzkliw = (() => {
    if (!cennik) return [];
    const stawki = new Map(szkliwaCennik.map((sz) => [sz.nazwa, stawkaSzkliwa(sz, cennik)]));
    const acc = new Map<string, { total: number; m30: number }>();
    for (const w of wypalySzkliwne) {
      for (const n of w.szkliwa ?? []) {
        const st = stawki.get(n) ?? 0;
        if (st <= 0) continue;
        const g = w.kg * st;
        const e = acc.get(n) ?? { total: 0, m30: 0 };
        e.total += g;
        if (w.data >= od30) e.m30 += g;
        acc.set(n, e);
      }
    }
    return [...acc.entries()].map(([nazwa, v]) => ({ nazwa, ...v })).sort((a, b) => b.m30 - a.m30 || b.total - a.total);
  })();
  const jestStawka = cennikOk && (cennik!.szkliwo_g_kg > 0 || szkliwaCennik.some((sz) => sz.zuzycie_g_kg > 0));

  return (
    <>
      <PageHeader
        title="Magazyn szkliw i glin"
        description="Szkliwa kupne (fluidowe w ml, proszkowe w g) i gliny w kg. Średnie zużycie liczone z przeglądów co 2 tygodnie."
        action={moze ? <div className="flex gap-2">{dialogDodania}{dialogPrzegladu}</div> : <span className="text-xs text-muted-foreground">Podgląd, edycję włącza właściciel w zakładce Zespół</span>}
      />

      {czasNaPrzeglad ? (
        <Card className="mb-6 border-amber-200 bg-amber-50 dark:border-amber-400/20 dark:bg-amber-400/10">
          <CardHeader className="flex flex-row items-start gap-3">
            <CalendarClock className="mt-0.5 size-5 text-amber-600 dark:text-amber-400" />
            <div className="flex-1">
              <CardTitle className="text-base">
                {ostatni ? `Sprawdź magazyn, ostatni przegląd ${dniOdPrzegladu} dni temu (${fmt(ostatni)})` : "Zrób pierwszy przegląd magazynu"}
              </CardTitle>
              <CardDescription>Przegląd zamienia szacunki na fakty i aktualizuje średnie zużycie.</CardDescription>
            </div>
          </CardHeader>
        </Card>
      ) : (
        <Card className="mb-6 border-emerald-200 bg-emerald-50 dark:border-emerald-400/20 dark:bg-emerald-400/10">
          <CardHeader className="flex flex-row items-center gap-3">
            <ClipboardCheck className="size-5 text-emerald-700 dark:text-emerald-400" />
            <div>
              <CardTitle className="text-base">Magazyn sprawdzony {fmt(ostatni)}</CardTitle>
              <CardDescription>Następny przegląd za {CYKL_PRZEGLADU_DNI - (dniOdPrzegladu ?? 0)} dni.</CardDescription>
            </div>
          </CardHeader>
        </Card>
      )}

      {ostrzezenia.length > 0 && (
        <Card className="mb-6">
          <CardHeader className="flex flex-row items-start gap-3">
            <AlertTriangle className="mt-0.5 size-5 text-amber-600 dark:text-amber-400" />
            <div>
              <CardTitle className="text-base">Zamów: {ostrzezenia.map((o) => o.nazwa).join(", ")}</CardTitle>
              <CardDescription>
                Stan poniżej średniego miesięcznego zużycia, {ostrzezenia.map((o) => `${o.nazwa}: ~${Math.round(o.dniZapasu)} dni`).join(", ")}.
              </CardDescription>
            </div>
          </CardHeader>
        </Card>
      )}

      <Tabs defaultValue="stany">
        <TabsList className="mb-4">
          <TabsTrigger value="stany">Stany</TabsTrigger>
          <TabsTrigger value="staty">Statystyki zużycia</TabsTrigger>
        </TabsList>

        <TabsContent value="stany">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pozycje.map((p) => {
              const procent = p.srednia > 0 ? Math.min(100, Math.round((p.stan / (p.srednia * 2)) * 100)) : 100;
              return (
                <Card key={p.id}>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base">{p.nazwa}</CardTitle>
                      <StatusBadge value={p.typ} />
                    </div>
                    <div className="flex items-center gap-1">
                      {p.ostrzezenie ? <Badge className="border-transparent bg-amber-100 text-amber-800 dark:bg-amber-400/10 dark:text-amber-400">Zamów</Badge> : <Badge variant="secondary">OK</Badge>}
                      <Button size="icon" variant="ghost" aria-label="Usuń pozycję" onClick={() => usunPozycje(p)}><Trash2 className="size-4" /></Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="mb-2 flex items-baseline justify-between">
                      <span className="flex items-center gap-1 text-2xl font-semibold">
                        <Input
                          type="number"
                          className="h-9 w-24 text-xl font-semibold"
                          value={p.stan}
                          onChange={(e) => zmienStan(p, Number(e.target.value) || 0)}
                        />
                        <span className="text-sm font-normal text-muted-foreground">{p.jednostka}</span>
                      </span>
                      <span className="text-xs text-muted-foreground">śr. {p.srednia} {p.jednostka}/msc</span>
                    </div>
                    <Progress value={procent} />
                    <p className="mt-2 text-xs text-muted-foreground">
                      Przegląd {fmt(p.ostatni_przeglad)}: {p.stan} {p.jednostka}
                      {p.srednia > 0 && Number.isFinite(p.dniZapasu) && <> · przy tym tempie zostało ~{Math.round(p.dniZapasu)} dni</>}
                    </p>
                    {p.typ === "glina" && p.data_zamowienia && (
                      <p className="mt-1 text-xs text-muted-foreground">Zamówiona {fmt(p.data_zamowienia)}{dni(p.data_zamowienia, DZIS) > 75 ? ", leży długo, sprawdź twardość" : ""}</p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
            {pozycje.length === 0 && <p className="text-muted-foreground">Magazyn pusty. Dodaj pierwszą pozycję.</p>}
          </div>
        </TabsContent>

        <TabsContent value="staty">
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">Rozchód szkliw z wypałów</CardTitle>
              <CardDescription>
                {jestStawka
                  ? "Szacunek: waga pracy × stawka zużycia danego szkliwa (g na kg gliny, ustawiana w Cenniku przy każdym szkliwie)."
                  : "Ustaw stawki zużycia szkliw w Cenniku, a pokażemy, ile którego szkliwa schodzi na wypały."}
              </CardDescription>
            </CardHeader>
            {jestStawka && (
              <CardContent className="p-0">
                {zuzycieSzkliw.length === 0 ? (
                  <p className="px-6 pb-6 text-sm text-muted-foreground">Jeszcze żaden wypał szkliwny nie użył szkliw pracowni.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Szkliwo</TableHead>
                        <TableHead className="text-right">Ostatnie 30 dni</TableHead>
                        <TableHead className="text-right">Łącznie</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {zuzycieSzkliw.map((z) => (
                        <TableRow key={z.nazwa}>
                          <TableCell className="font-medium">{z.nazwa}</TableCell>
                          <TableCell className="text-right">≈{Math.round(z.m30)} g</TableCell>
                          <TableCell className="text-right text-muted-foreground">≈{Math.round(z.total)} g</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            )}
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Zużycie między przeglądami</CardTitle>
              <CardDescription>Liczone z faktycznych stanów, nie z szacunków. Z tego powstaje średnia miesięczna i ostrzeżenia.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {przeglady.length < 2 ? (
                <p className="px-6 pb-6 text-sm text-muted-foreground">Za mało przeglądów. Statystyki pojawią się po drugim przeglądzie.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Pozycja</TableHead>
                      {przeglady.slice(1).map((pr, i) => (
                        <TableHead key={pr.id} className="text-right">{fmt(przeglady[i].data)} → {fmt(pr.data)}</TableHead>
                      ))}
                      <TableHead className="text-right">Średnia / msc</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pozycje.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">{p.nazwa} <span className="text-xs text-muted-foreground">({p.jednostka})</span></TableCell>
                        {przeglady.slice(1).map((pr, i) => {
                          const a = przeglady[i].stany[p.nazwa];
                          const b = pr.stany[p.nazwa];
                          return <TableCell key={pr.id} className="text-right">{a !== undefined && b !== undefined ? Math.max(0, a - b) : "—"}</TableCell>;
                        })}
                        <TableCell className="text-right font-medium">{p.srednia}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {dialogPotwierdzenia}
    </>
  );
}
