"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Camera, Bell, Flame, Scale, Receipt, Trash2, Search, Palette } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { SkeletonKart } from "@/components/wczytywanie";
import { PustyStan } from "@/components/pusty-stan";
import { usePotwierdz } from "@/components/potwierdz";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { wgrajZdjecie } from "@/lib/storage";
import { kosztSzkliw, progresWypalu, rachunekZPrac, terminDomyslny } from "@/lib/rachunek";
import type { Cennik, Oplata, Praca, SzkliwoCennik, Wypal } from "@/lib/types";

const CO = ["kubek", "miseczka", "misa", "talerz", "wazon", "doniczka", "inne"];
const METODY = ["lepienie", "wałki", "toczenie", "z plastra"];
const fmt = (d: string) => new Date(d).toLocaleDateString("pl-PL", { day: "numeric", month: "short" });
const zl = (n: number) => `${n.toFixed(2).replace(".", ",")} zł`;
const dzis = () => new Date().toISOString().slice(0, 10);

export default function MojePrace() {
  const { profil } = useAuth();
  const { potwierdz, dialogPotwierdzenia } = usePotwierdz();
  const [prace, setPrace] = useState<Praca[]>([]);
  const [wypaly, setWypaly] = useState<Wypal[]>([]);
  const [zgloszonaZguba, setZgloszonaZguba] = useState<number | null>(null);
  const [cennik, setCennik] = useState<Cennik | null>(null);
  const [szkliwa, setSzkliwa] = useState<SzkliwoCennik[]>([]);
  const [oplacone, setOplacone] = useState<Set<string>>(new Set());
  const [laduje, setLaduje] = useState(true);
  const [blad, setBlad] = useState("");

  const [nowa, setNowa] = useState({ co: "kubek", metoda: "lepienie", glinaKg: "1", wlasna: false, notatka: "" });
  const [openNowa, setOpenNowa] = useState(false);
  const [zapis, setZapis] = useState(false);
  const [zglos, setZglos] = useState<{ praca: Praca; etap: 1 | 2 } | null>(null);
  const [f1, setF1] = useState({ foto: false, kg: "", cienka: false, asap: false, tylko1: false });
  const [f2, setF2] = useState({ foto: false, kg: "", asap: false, szkliwa: [] as string[], wlasne: false, dostawa: "odbiór" as "odbiór" | "wysyłka", odbiorca: "" });
  const [foto, setFoto] = useState({ url: "", wgrywa: false, blad: "" });

  async function wybierzFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !profil) return;
    setFoto({ url: "", wgrywa: true, blad: "" });
    try {
      const url = await wgrajZdjecie(file, profil.id);
      setFoto({ url, wgrywa: false, blad: "" });
      if (zglos?.etap === 1) setF1((f) => ({ ...f, foto: true }));
      else setF2((f) => ({ ...f, foto: true }));
    } catch (err) {
      setFoto({ url: "", wgrywa: false, blad: err instanceof Error ? err.message : String(err) });
    }
  }

  const wczytaj = useCallback(async () => {
    if (!profil) return;
    const [pr, wy, ce, sz, op] = await Promise.all([
      supabase.from("prace").select("*").eq("czlonek_id", profil.id).order("id", { ascending: false }),
      supabase.from("wypaly").select("*").eq("czlonek_id", profil.id).order("id", { ascending: false }),
      supabase.from("cennik").select("*").limit(1).single(),
      supabase.from("szkliwa_cennik").select("*").eq("aktywne", true).order("nazwa"),
      supabase.from("oplaty").select("*").eq("czlonek_id", profil.id),
    ]);
    setPrace((pr.data as Praca[]) ?? []);
    setWypaly((wy.data as Wypal[]) ?? []);
    setCennik((ce.data as Cennik) ?? null);
    setSzkliwa((sz.data as SzkliwoCennik[]) ?? []);
    setOplacone(new Set(((op.data as Oplata[]) ?? []).map((o) => o.klucz)));
    setLaduje(false);
  }, [profil]);

  useEffect(() => {
    wczytaj();
  }, [wczytaj]);

  const doZaplaty = cennik
    ? rachunekZPrac(prace, wypaly, cennik, szkliwa, oplacone).filter((p) => !p.oplacone).reduce((s, p) => s + p.kwota, 0)
    : 0;

  /** Ostatni wypał danej pracy (najwyższe id = najnowszy). */
  const ostatniWypal = (p: Praca) => wypaly.find((w) => w.praca_id === p.id) ?? null;

  const doOdbioru = prace.filter((p) => {
    const w = ostatniWypal(p);
    return (p.status === "1 wypał in progress" || p.status === "2 wypał in progress") && w?.status === "do odbioru";
  });

  async function dodajPrace() {
    if (!profil) return;
    setZapis(true);
    setBlad("");
    const kg = Number(nowa.glinaKg) || 0;
    const tytul = `${nowa.co[0].toUpperCase()}${nowa.co.slice(1)} (${nowa.metoda})`;
    const { error } = await supabase.from("prace").insert({
      czlonek_id: profil.id,
      tytul,
      co: nowa.co,
      metoda: nowa.metoda,
      status: "przed 1 wypałem",
      utworzono: dzis(),
      glina_kg: kg,
      wlasna_glina: nowa.wlasna,
      notatka: nowa.notatka,
      tagi: [nowa.co, nowa.metoda],
      zadania: [],
    });
    setZapis(false);
    if (error) {
      setBlad(`Nie udało się zapisać pracy: ${error.message}`);
      return;
    }
    setOpenNowa(false);
    setNowa({ co: "kubek", metoda: "lepienie", glinaKg: "1", wlasna: false, notatka: "" });
    await wczytaj();
  }

  async function usunPrace(p: Praca) {
    if (!(await potwierdz({ tytul: `Usunąć pracę „${p.tytul}”?`, opis: "Tego nie da się cofnąć." }))) return;
    const { error } = await supabase.from("prace").delete().eq("id", p.id);
    if (error) setBlad(`Nie udało się usunąć: ${error.message}`);
    await wczytaj();
  }

  async function zapiszZadania(p: Praca, zadania: string[]) {
    setPrace((ps) => ps.map((x) => (x.id === p.id ? { ...x, zadania } : x)));
    await supabase.from("prace").update({ zadania }).eq("id", p.id);
  }

  async function dodajZadanie(p: Praca) {
    const t = prompt("Co zrobić na następnej wizycie?");
    if (!t?.trim()) return;
    await zapiszZadania(p, [...p.zadania, t.trim()]);
  }

  function otworzZgloszenie(praca: Praca, etap: 1 | 2) {
    const w1 = wypaly.find((w) => w.praca_id === praca.id && w.etap === 1);
    setF1({ foto: false, kg: "", cienka: false, asap: false, tylko1: false });
    setF2({ foto: false, kg: w1 ? String(w1.kg) : "", asap: false, szkliwa: [], wlasne: false, dostawa: "odbiór", odbiorca: "" });
    setFoto({ url: "", wgrywa: false, blad: "" });
    setZglos({ praca, etap });
  }

  const mozna1 = f1.foto && Number(f1.kg) > 0;
  const mozna2 = f2.foto && Number(f2.kg) > 0 && (f2.wlasne || f2.szkliwa.length > 0);
  const asapM = cennik ? 1 + cennik.asap_procent / 100 : 1;
  const koszt1 = cennik ? Number(f1.kg) * cennik.biskwit_kg * (f1.asap ? asapM : 1) : 0;
  const koszt2 = cennik
    ? Number(f2.kg) * cennik.szkliwny_kg * (f2.asap ? asapM : 1) +
      kosztSzkliw(Number(f2.kg) || 0, f2.szkliwa, f2.wlasne, cennik, szkliwa).reduce((s, x) => s + x.kwota, 0)
    : 0;

  async function wstawDoPieca() {
    if (!zglos || !profil) return;
    setZapis(true);
    setBlad("");
    const d = dzis();
    const asap = zglos.etap === 1 ? f1.asap : f2.asap;
    const { error } = await supabase.from("wypaly").insert({
      praca_id: zglos.praca.id,
      czlonek_id: profil.id,
      etap: zglos.etap,
      asap,
      zlecony: false,
      kg: Number(zglos.etap === 1 ? f1.kg : f2.kg),
      cienka: zglos.etap === 1 ? f1.cienka : false,
      tylko1: zglos.etap === 1 ? f1.tylko1 : false,
      szkliwa: zglos.etap === 2 && !f2.wlasne ? f2.szkliwa : [],
      wlasne_szkliwa: zglos.etap === 2 ? f2.wlasne : false,
      status: "przyjęte",
      data: d,
      termin: terminDomyslny(d, asap),
      dostawa: zglos.etap === 2 ? f2.dostawa : "odbiór",
      odbiorca: zglos.etap === 2 ? f2.odbiorca : "",
    });
    if (error) {
      setZapis(false);
      setBlad(`Nie udało się zgłosić wypału: ${error.message}`);
      return;
    }
    await supabase
      .from("prace")
      .update({
        status: zglos.etap === 1 ? "1 wypał in progress" : "2 wypał in progress",
        zadania: [],
        ...(foto.url ? { foto_url: foto.url } : {}),
      })
      .eq("id", zglos.praca.id);
    setZapis(false);
    setZglos(null);
    await wczytaj();
  }

  async function zglosZgubienie(w: Wypal, p: Praca) {
    setBlad("");
    const { error } = await supabase.rpc("zglos_zgubienie", { wypal: w.id });
    if (error) {
      setBlad(`Nie udało się zgłosić: ${error.message}`);
      return;
    }
    setZgloszonaZguba(p.id);
    await wczytaj();
  }

  async function odbierz(p: Praca) {
    const w = ostatniWypal(p);
    const nowy = p.status === "1 wypał in progress" ? (w?.tylko1 ? "gotowe" : "biskwit odebrany") : "gotowe";
    await supabase.from("prace").update({ status: nowy }).eq("id", p.id);
    await wczytaj();
  }

  if (laduje || !cennik) {
    return <SkeletonKart ile={4} />;
  }

  return (
    <>
      <PageHeader
        title="Moje prace w pracowni"
        description="Gdzie skończyłam, co zgłaszam do pieca i ile to kosztuje. Rozliczenie za kilogram."
        action={
          <div className="flex gap-2">
            <Button variant="outline" render={<Link href="/czlonek/rachunek" />} nativeButton={false}><Receipt className="size-4" /> Do zapłaty: {zl(doZaplaty)}</Button>
            <Dialog open={openNowa} onOpenChange={setOpenNowa}>
              <DialogTrigger render={<Button />}><Plus className="size-4" /> Nowa praca</DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Zacznij nową pracę</DialogTitle>
                  <DialogDescription>Co robisz, jaką metodą i ile gliny bierzesz z pracowni.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2"><Label>Co</Label>
                      <Select value={nowa.co} onValueChange={(v) => setNowa({ ...nowa, co: v ?? "kubek" })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{CO.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
                    <div className="grid gap-2"><Label>Metoda</Label>
                      <Select value={nowa.metoda} onValueChange={(v) => setNowa({ ...nowa, metoda: v ?? "lepienie" })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{METODY.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select></div>
                  </div>
                  {nowa.co === "kubek" && nowa.metoda === "lepienie" && (
                    <div className="flex items-start justify-between gap-3 border bg-secondary p-3 text-sm">
                      <span>Do „kubek + lepienie” jest kurs pracowni. Chcesz skorzystać z instruktażu?</span>
                      <Button size="sm" variant="outline" render={<Link href="/czlonek/kursy" />} nativeButton={false}>Otwórz kurs</Button>
                    </div>
                  )}
                  <div className="grid gap-2">
                    <Label htmlFor="glina">Ilość pobranej gliny z pracowni (kg)</Label>
                    <Input id="glina" type="number" step="0.1" value={nowa.glinaKg} disabled={nowa.wlasna} onChange={(e) => setNowa({ ...nowa, glinaKg: e.target.value })} />
                    {!nowa.wlasna && <p className="text-xs text-muted-foreground">{cennik.glina_kg} zł/kg → {zl((Number(nowa.glinaKg) || 0) * cennik.glina_kg)} na rachunek</p>}
                  </div>
                  <label className="flex items-center gap-2 text-sm"><Checkbox checked={nowa.wlasna} onCheckedChange={(v) => setNowa({ ...nowa, wlasna: !!v })} /> Przyniosłam własną glinę (bez opłaty za glinę)</label>
                  <div className="grid gap-2"><Label htmlFor="notatka">Notatka (opcjonalnie)</Label><Input id="notatka" value={nowa.notatka} onChange={(e) => setNowa({ ...nowa, notatka: e.target.value })} placeholder="np. prezent dla mamy" /></div>
                </div>
                <DialogFooter><Button variant="outline" onClick={() => setOpenNowa(false)}>Anuluj</Button><Button disabled={zapis} onClick={dodajPrace}>{zapis ? "Zapisuję…" : "Zacznij tworzyć"}</Button></DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      {blad && <p className="mb-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-400">{blad}</p>}

      {doOdbioru.length > 0 && (
        <Card className="mb-6 border-emerald-200 bg-emerald-50 dark:border-emerald-400/20 dark:bg-emerald-400/10">
          <CardHeader className="flex flex-row items-center gap-3">
            <Bell className="size-5 text-emerald-700 dark:text-emerald-400" />
            <div><CardTitle className="text-base">Praca po wypale czeka do odbioru!</CardTitle><CardDescription>{doOdbioru.map((p) => p.tytul).join(", ")} czeka na półce odbiorczej.</CardDescription></div>
          </CardHeader>
        </Card>
      )}

      {prace.length === 0 && (
        <PustyStan
          ikona={Palette}
          tytul="Nie masz jeszcze prac"
          opis="Dodaj pierwszą pracę, a policzymy glinę i wypały za Ciebie."
          akcja={
            <Button onClick={() => setOpenNowa(true)}>
              <Plus className="size-4" /> Nowa praca
            </Button>
          }
        />
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {prace.map((p) => {
          const w = ostatniWypal(p);
          const wTrakcie = p.status === "1 wypał in progress" || p.status === "2 wypał in progress";
          const prog = wTrakcie && w ? progresWypalu(w.data, w.asap) : null;
          const naPolce = prog && prog.naPolce > 0 ? prog.naPolce : 0;
          return (
            <Card key={p.id} className="flex flex-col pt-0">
              {p.foto_url ? (
                <img src={p.foto_url} alt={p.tytul} className="aspect-[4/3] w-full object-cover" />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center bg-secondary text-secondary-foreground"><Camera className="size-8 opacity-60" /></div>
              )}
              <CardHeader>
                <div className="flex items-center justify-between gap-2"><CardTitle className="text-base">{p.tytul}</CardTitle><StatusBadge value={p.status} /></div>
                <CardDescription>{p.wlasna_glina ? "własna glina" : `${p.glina_kg} kg gliny`} · od {fmt(p.utworzono)}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-3">
                {prog && w && (
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-muted-foreground"><span>{w.asap ? "ASAP" : "standard"} · oddane {fmt(w.data)} · <StatusBadge value={w.status} className="text-[10px]" /></span><span>{prog.procent}%</span></div>
                    <Progress value={prog.procent} />
                    {naPolce > 0 && <p className={`mt-1 text-xs ${naPolce > cennik.limit_polki_dni ? "text-red-700 dark:text-red-400" : "text-muted-foreground"}`}>Na półce od {naPolce} dni{naPolce > cennik.limit_polki_dni ? `, ponad limit ${cennik.limit_polki_dni} dni` : ""}</p>}
                  </div>
                )}
                {p.notatka && <p className="text-sm">{p.notatka}</p>}
                <div className="space-y-1.5">
                  {p.zadania.length > 0 && <Label className="text-xs uppercase tracking-wide text-muted-foreground">Na następną wizytę</Label>}
                  {p.zadania.map((z, i) => (
                    <label key={`${z}-${i}`} className="flex items-center gap-2 text-sm">
                      <Checkbox onCheckedChange={(v) => { if (v) zapiszZadania(p, p.zadania.filter((_, j) => j !== i)); }} /> {z}
                    </label>
                  ))}
                  <button className="text-xs text-muted-foreground underline-offset-2 hover:underline" onClick={() => dodajZadanie(p)}>+ dodaj zadanie</button>
                </div>
                <div className="flex flex-wrap gap-1">{p.tagi.map((t) => <Badge key={t} variant="outline">{t}</Badge>)}</div>
                <div className="mt-auto flex gap-2 pt-1">
                  {p.status === "przed 1 wypałem" && <Button size="sm" className="flex-1" onClick={() => otworzZgloszenie(p, 1)}><Flame className="size-4" /> Zgłoś do 1. wypału</Button>}
                  {p.status === "biskwit odebrany" && <Button size="sm" className="flex-1" onClick={() => otworzZgloszenie(p, 2)}><Flame className="size-4" /> Zgłoś do 2. wypału</Button>}
                  {wTrakcie && w?.status === "do odbioru" && <Button size="sm" variant="secondary" className="flex-1" onClick={() => odbierz(p)}>Odebrałam z półki</Button>}
                  {p.status === "gotowe" && <Button size="sm" variant="outline" className="flex-1" render={<Link href="/czlonek/galeria" />} nativeButton={false}>Podziel się w Inspiracjach</Button>}
                  {p.status === "przed 1 wypałem" && <Button size="sm" variant="ghost" aria-label="Usuń pracę" onClick={() => usunPrace(p)}><Trash2 className="size-4" /></Button>}
                </div>
                {wTrakcie && w?.status === "do odbioru" && (
                  w.zgubiony ? (
                    <p className="flex items-center gap-1 text-xs text-muted-foreground"><Search className="size-3" /> zgłoszone, pracownia szuka</p>
                  ) : (
                    <button className="self-start text-xs text-muted-foreground underline-offset-2 hover:underline" onClick={() => zglosZgubienie(w, p)}>
                      Nie mogę znaleźć pracy na półce
                    </button>
                  )
                )}
                {zgloszonaZguba === p.id && (
                  <p className="text-xs font-medium text-green-700 dark:text-green-400">Daliśmy znać pracowni. Poszukają i odezwą się.</p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={!!zglos} onOpenChange={(v) => !v && setZglos(null)}>
        <DialogContent>
          {zglos?.etap === 1 && (
            <>
              <DialogHeader><DialogTitle>Gotowa do 1. wypału! Gratulacje</DialogTitle><DialogDescription>{zglos.praca.tytul}. Waga na wadze to podstawa ceny: {cennik.biskwit_kg} zł/kg biskwitu.</DialogDescription></DialogHeader>
              <div className="grid gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="foto1" className="flex items-center gap-2"><Scale className="size-4 text-muted-foreground" /> Zdjęcie pracy na wadze</Label>
                  <Input id="foto1" type="file" accept="image/*" capture="environment" disabled={foto.wgrywa} onChange={wybierzFoto} />
                  {foto.wgrywa && <p className="text-xs text-muted-foreground">Wgrywanie…</p>}
                  {foto.blad && <p className="text-xs font-medium text-red-700 dark:text-red-400">{foto.blad}</p>}
                  {foto.url && <img src={foto.url} alt="Zdjęcie pracy na wadze" className="h-20 w-20 rounded object-cover" />}
                </div>
                <div className="grid gap-2"><Label htmlFor="kg1">Waga (kg)</Label><Input id="kg1" type="number" step="0.05" placeholder="np. 0.55" value={f1.kg} onChange={(e) => setF1({ ...f1, kg: e.target.value })} /></div>
                <label className="flex items-center gap-2 text-sm"><Checkbox checked={f1.cienka} onCheckedChange={(v) => setF1({ ...f1, cienka: !!v })} /> Praca cienka lub do 7 cm</label>
                <label className="flex items-center gap-2 text-sm"><Checkbox checked={f1.asap} onCheckedChange={(v) => setF1({ ...f1, asap: !!v })} /> ASAP (+{cennik.asap_procent}%, gotowe w 5 dni zamiast 14)</label>
                <label className="flex items-center gap-2 text-sm"><Checkbox checked={f1.tylko1} onCheckedChange={(v) => setF1({ ...f1, tylko1: !!v })} /> Tylko 1 wypał (bez szkliwienia)</label>
                <div className="border bg-secondary p-3 text-sm">Na rachunek: <span className="font-semibold">{zl(koszt1 || 0)}</span></div>
              </div>
              <DialogFooter><Button variant="outline" onClick={() => setZglos(null)}>Anuluj</Button><Button disabled={!mozna1 || zapis} onClick={wstawDoPieca}><Flame className="size-4" /> {zapis ? "Zgłaszam…" : "Wstaw do pieca"}</Button></DialogFooter>
            </>
          )}
          {zglos?.etap === 2 && (
            <>
              <DialogHeader><DialogTitle>Gotowa do 2. wypału! Gratulacje</DialogTitle><DialogDescription>{zglos.praca.tytul}. {cennik.szkliwny_kg} zł/kg biskwitu plus szkliwa pracowni. Bez wpisania szkliw nie da się wstawić do pieca.</DialogDescription></DialogHeader>
              <div className="grid gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="foto2" className="flex items-center gap-2"><Scale className="size-4 text-muted-foreground" /> Zdjęcie biskwitu na wadze</Label>
                  <Input id="foto2" type="file" accept="image/*" capture="environment" disabled={foto.wgrywa} onChange={wybierzFoto} />
                  {foto.wgrywa && <p className="text-xs text-muted-foreground">Wgrywanie…</p>}
                  {foto.blad && <p className="text-xs font-medium text-red-700 dark:text-red-400">{foto.blad}</p>}
                  {foto.url && <img src={foto.url} alt="Zdjęcie biskwitu na wadze" className="h-20 w-20 rounded object-cover" />}
                </div>
                <div className="grid gap-2"><Label htmlFor="kg2">Waga biskwitu (kg)</Label><Input id="kg2" type="number" step="0.05" value={f2.kg} onChange={(e) => setF2({ ...f2, kg: e.target.value })} /></div>
                <div className="grid gap-2">
                  <Label>Użyte szkliwa pracowni</Label>
                  <div className="grid gap-1.5">
                    {szkliwa.map((s) => (
                      <label key={s.id} className={`flex items-center justify-between gap-2 border px-3 py-2 text-sm ${f2.wlasne ? "opacity-50" : ""}`}>
                        <span className="flex items-center gap-2"><Checkbox disabled={f2.wlasne} checked={f2.szkliwa.includes(s.nazwa)} onCheckedChange={(v) => setF2({ ...f2, szkliwa: v ? [...f2.szkliwa, s.nazwa] : f2.szkliwa.filter((x) => x !== s.nazwa) })} /> {s.nazwa} <StatusBadge value={s.typ} /></span>
                        <span className="text-muted-foreground">{s.cena} zł / {s.porcja} {s.jednostka}</span>
                      </label>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-sm"><Checkbox checked={f2.wlasne} onCheckedChange={(v) => setF2({ ...f2, wlasne: !!v, szkliwa: [] })} /> Użyłam własnych szkliw (nie wpisuję)</label>
                </div>
                <label className="flex items-center gap-2 text-sm"><Checkbox checked={f2.asap} onCheckedChange={(v) => setF2({ ...f2, asap: !!v })} /> ASAP (+{cennik.asap_procent}%)</label>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2"><Label>Po wypale</Label>
                    <Select value={f2.dostawa} onValueChange={(v) => setF2({ ...f2, dostawa: (v as "odbiór" | "wysyłka") ?? "odbiór" })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="odbiór">Odbiorę osobiście</SelectItem><SelectItem value="wysyłka">Wysyłka</SelectItem></SelectContent></Select></div>
                  {f2.dostawa === "wysyłka" && <div className="grid gap-2"><Label htmlFor="odb">Odbiorca / adres</Label><Input id="odb" value={f2.odbiorca} onChange={(e) => setF2({ ...f2, odbiorca: e.target.value })} /></div>}
                </div>
                <div className="border bg-secondary p-3 text-sm">Na rachunek: <span className="font-semibold">{zl(koszt2 || 0)}</span></div>
              </div>
              <DialogFooter><Button variant="outline" onClick={() => setZglos(null)}>Anuluj</Button><Button disabled={!mozna2 || zapis} onClick={wstawDoPieca}><Flame className="size-4" /> {zapis ? "Zgłaszam…" : "Wstaw do pieca"}</Button></DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      {dialogPotwierdzenia}
    </>
  );
}
