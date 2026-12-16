"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Flame, Truck, ShoppingBag, Users, Trash2, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { SkeletonTabeli } from "@/components/wczytywanie";
import { PustyStan } from "@/components/pusty-stan";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/lib/supabase";
import type { KategoriaZadania, Zadanie, WypalZPraca } from "@/lib/types";

const DZIS = new Date().toISOString().slice(0, 10);
const kategorieZadan: { id: KategoriaZadania; label: string; opis: string }[] = [
  { id: "sklep", label: "Zamówienia sklepu", opis: "Zamówienia produktów i zleceń ze sklepu" },
  { id: "klient", label: "Sprawy klientów", opis: "Zlecenia i sprawy indywidualne" },
  { id: "asap", label: "Wypały ASAP", opis: "Wypały z dopłatą — do pieca w pierwszej kolejności" },
  { id: "wysylka", label: "Wydania i wysyłki", opis: "Prace do odbioru lub spakowania i wysyłki" },
];
const ikony: Record<KategoriaZadania, typeof Flame> = { sklep: ShoppingBag, klient: Users, asap: Flame, wysylka: Truck };

/** Zadania wyliczone z kolejki wypałów: ASAP w toku oraz prace do odbioru / wysyłki. */
function zadaniaZWypalow(wypaly: WypalZPraca[]): Zadanie[] {
  const z: Zadanie[] = [];
  for (const w of wypaly) {
    if (w.status === "rozliczone") continue;
    const kto = w.odbiorca ? `${w.profile?.imie ?? "—"} → ${w.odbiorca}` : w.profile?.imie ?? "—";
    const praca = w.prace?.tytul ?? `wypał W-${w.id}`;
    if (w.asap && w.status !== "do odbioru" && w.status !== "do wysyłki") {
      z.push({ id: `A-${w.id}`, kategoria: "asap", tytul: `Wypał ASAP: ${praca} (${w.etap}. wypał)`, kto, termin: w.termin, zrobione: false, zrodlo: `W-${w.id}` });
    }
    if (w.status === "do odbioru") {
      z.push({ id: `O-${w.id}`, kategoria: "wysylka", tytul: `Przygotować do odbioru: ${praca}`, kto: w.profile?.imie ?? "—", termin: w.termin, zrobione: false, zrodlo: `W-${w.id}` });
    }
    if (w.status === "do wysyłki") {
      z.push({ id: `S-${w.id}`, kategoria: "wysylka", tytul: `Spakować i wysłać: ${praca}`, kto, termin: w.termin, zrobione: false, zrodlo: `W-${w.id}` });
    }
    if (w.zlecony && w.odbiorca) {
      z.push({ id: `K-${w.id}`, kategoria: "klient", tytul: `Zlecenie: ${praca}`, kto, termin: w.termin, zrobione: false, zrodlo: `W-${w.id}` });
    }
  }
  return z;
}

function formatTermin(t: string | null) {
  if (!t) return "—";
  return new Date(t).toLocaleDateString("pl-PL", { day: "numeric", month: "short" });
}

const pustyForm = { kategoria: "klient" as KategoriaZadania, tytul: "", kto: "", termin: DZIS };

export default function Zadania() {
  const [loading, setLoading] = useState(true);
  const [wypaly, setWypaly] = useState<WypalZPraca[]>([]);
  const [reczne, setReczne] = useState<Zadanie[]>([]);
  const [filtr, setFiltr] = useState<KategoriaZadania | "wszystko">("wszystko");
  const [pokazZrobione, setPokazZrobione] = useState(false);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(pustyForm);

  async function wczytaj() {
    const [w, z] = await Promise.all([
      supabase.from("wypaly").select("*, prace(tytul, glina_kg), profile(imie, email)").neq("status", "rozliczone"),
      supabase.from("zadania").select("*").order("termin"),
    ]);
    setWypaly((w.data as WypalZPraca[]) ?? []);
    setReczne(z.data ?? []);
    setLoading(false);
  }
  useEffect(() => { wczytaj(); }, []);

  async function dodaj() {
    if (!form.tytul.trim()) return;
    await supabase.from("zadania").insert({ kategoria: form.kategoria, tytul: form.tytul.trim(), kto: form.kto.trim(), termin: form.termin || null, zrobione: false, zrodlo: "" });
    setOpen(false);
    setForm(pustyForm);
    wczytaj();
  }
  async function przelacz(z: Zadanie) {
    await supabase.from("zadania").update({ zrobione: !z.zrobione }).eq("id", z.id);
    wczytaj();
  }
  async function usun(z: Zadanie) {
    await supabase.from("zadania").delete().eq("id", z.id);
    wczytaj();
  }

  const wszystkie = useMemo(
    () => [...zadaniaZWypalow(wypaly), ...reczne].sort((a, b) => (a.termin ?? "9999").localeCompare(b.termin ?? "9999")),
    [wypaly, reczne]
  );
  const liczby = Object.fromEntries(kategorieZadan.map((k) => [k.id, wszystkie.filter((z) => z.kategoria === k.id && !z.zrobione).length])) as Record<KategoriaZadania, number>;
  const widoczne = wszystkie.filter((z) => (filtr === "wszystko" || z.kategoria === filtr) && (pokazZrobione || !z.zrobione));

  if (loading) return <SkeletonTabeli wiersze={6} />;

  return (
    <>
      <PageHeader
        title="Do zrobienia"
        description="Jedna kolejka operacyjna pracowni. Wypały ASAP i prace do wydania dochodzą same z kolejki wypałów."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={<Button />}><Plus className="size-4" /> Dodaj zadanie</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nowe zadanie</DialogTitle>
                <DialogDescription>Zadanie ręczne — zamówienie, sprawa klienta, cokolwiek do zrobienia.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label>Kategoria</Label>
                  <Select value={form.kategoria} onValueChange={(v) => setForm({ ...form, kategoria: ((v as string) ?? "klient") as KategoriaZadania })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {kategorieZadan.map((k) => <SelectItem key={k.id} value={k.id}>{k.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="tytul">Co zrobić</Label>
                  <Input id="tytul" placeholder="np. Zamówić pudełka wysyłkowe" value={form.tytul} onChange={(e) => setForm({ ...form, tytul: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="kto">Kogo dotyczy</Label>
                    <Input id="kto" placeholder="np. Kasia Wrzos" value={form.kto} onChange={(e) => setForm({ ...form, kto: e.target.value })} />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="termin">Termin</Label>
                    <Input id="termin" type="date" value={form.termin} onChange={(e) => setForm({ ...form, termin: e.target.value })} />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Anuluj</Button>
                <Button onClick={dodaj}>Dodaj</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button size="sm" variant={filtr === "wszystko" ? "default" : "outline"} onClick={() => setFiltr("wszystko")}>
          Wszystko <Badge variant="secondary" className="ml-1">{Object.values(liczby).reduce((a, b) => a + b, 0)}</Badge>
        </Button>
        {kategorieZadan.map((k) => {
          const Icon = ikony[k.id];
          return (
            <Button key={k.id} size="sm" variant={filtr === k.id ? "default" : "outline"} onClick={() => setFiltr(k.id)} title={k.opis}>
              <Icon className="size-4" /> {k.label} <Badge variant="secondary" className="ml-1">{liczby[k.id]}</Badge>
            </Button>
          );
        })}
        <label className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
          <Checkbox checked={pokazZrobione} onCheckedChange={(v) => setPokazZrobione(!!v)} /> pokaż zrobione
        </label>
      </div>
      <Card>
        <CardContent className="p-0">
          <ul className="divide-y">
            {widoczne.map((z) => {
              const Icon = ikony[z.kategoria];
              const auto = typeof z.id === "string";
              const spoznione = z.termin && z.termin < DZIS && !z.zrobione;
              return (
                <li key={z.id} className="flex items-center gap-3 px-4 py-3">
                  <Checkbox checked={z.zrobione} disabled={auto} onCheckedChange={() => !auto && przelacz(z)} />
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <div className={`truncate text-sm font-medium ${z.zrobione ? "text-muted-foreground line-through" : ""}`}>{z.tytul}</div>
                    <div className="text-xs text-muted-foreground">{z.kto}</div>
                  </div>
                  <StatusBadge value={z.kategoria} className="hidden sm:inline-flex" />
                  <span className={`w-16 text-right text-sm ${spoznione ? "font-medium text-red-700" : "text-muted-foreground"}`}>{formatTermin(z.termin)}</span>
                  {auto ? (
                    <Button size="sm" variant="ghost" render={<Link href="/pracownia/wypaly" />} nativeButton={false} className="hidden sm:inline-flex">{z.zrodlo}</Button>
                  ) : (
                    <Button size="icon" variant="ghost" aria-label="Usuń zadanie" onClick={() => usun(z)}><Trash2 className="size-4" /></Button>
                  )}
                </li>
              );
            })}
            {widoczne.length === 0 && (
              <li>
                <PustyStan ikona={CheckCircle2} tytul="Wszystko zrobione" opis="Nic do zrobienia w tej kategorii." />
              </li>
            )}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
