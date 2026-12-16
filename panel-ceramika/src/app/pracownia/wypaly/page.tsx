"use client";

import { useEffect, useState } from "react";
import { Plus, Truck } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/lib/supabase";
import { terminDomyslny, DOMYSLNY_TERMIN_DNI } from "@/lib/rachunek";
import type { Cennik, Praca, Profil, StatusWypalu, SzkliwoCennik, WypalZPraca } from "@/lib/types";

const DZIS = new Date().toISOString().slice(0, 10);

function nastepnyStatus(w: WypalZPraca): StatusWypalu | null {
  switch (w.status) {
    case "przyjęte": return "zaplanowane";
    case "zaplanowane": return "w piecu";
    case "w piecu": return w.dostawa === "wysyłka" ? "do wysyłki" : "do odbioru";
    case "do odbioru":
    case "do wysyłki": return "rozliczone";
    default: return null;
  }
}
function etykietaAkcji(w: WypalZPraca) {
  if (w.status === "do odbioru") return "Rozlicz";
  if (w.status === "do wysyłki") return "Wysłano";
  if (w.status === "w piecu") return w.dostawa === "wysyłka" ? "Do wysyłki" : "Do odbioru";
  return "Dalej →";
}
function formatTermin(t: string | null) {
  if (!t) return "—";
  return new Date(t).toLocaleDateString("pl-PL", { day: "numeric", month: "short" });
}

const pustyForm = { czlonekId: "", pracaId: "", etap: "1", kg: "0.5", asap: false, wlasneSzkliwa: false, szkliwa: [] as string[], termin: terminDomyslny(DZIS), dostawa: "odbiór", odbiorca: "" };

export default function Wypaly() {
  const [loading, setLoading] = useState(true);
  const [wypaly, setWypaly] = useState<WypalZPraca[]>([]);
  const [czlonkowie, setCzlonkowie] = useState<Profil[]>([]);
  const [prace, setPrace] = useState<Praca[]>([]);
  const [cennik, setCennik] = useState<Cennik | null>(null);
  const [szkliwaCennik, setSzkliwaCennik] = useState<SzkliwoCennik[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(pustyForm);
  const [infoPowiadomienie, setInfoPowiadomienie] = useState("");

  async function wczytaj() {
    const [w, p, pr, c, sc] = await Promise.all([
      supabase.from("wypaly").select("*, prace(tytul, glina_kg), profile(imie, email)").order("data", { ascending: false }),
      supabase.from("profile").select("*").eq("rola", "czlonek").order("imie"),
      supabase.from("prace").select("*"),
      supabase.from("cennik").select("*").eq("id", 1).single(),
      supabase.from("szkliwa_cennik").select("*").eq("aktywne", true).order("nazwa"),
    ]);
    setWypaly((w.data as WypalZPraca[]) ?? []);
    setCzlonkowie(p.data ?? []);
    setPrace(pr.data ?? []);
    setCennik(c.data ?? null);
    setSzkliwaCennik(sc.data ?? []);
    setLoading(false);
  }
  useEffect(() => { wczytaj(); }, []);

  function cenaWypalu(w: WypalZPraca) {
    if (!cennik) return 0;
    const stawka = w.etap === 1 ? cennik.biskwit_kg : cennik.szkliwny_kg;
    return +(w.kg * stawka * (w.asap ? 1 + cennik.asap_procent / 100 : 1)).toFixed(2);
  }

  async function dalej(w: WypalZPraca) {
    const nowy = nastepnyStatus(w);
    if (!nowy) return;
    const { error } = await supabase.from("wypaly").update({ status: nowy }).eq("id", w.id);
    wczytaj();
    if (!error && (nowy === "do odbioru" || nowy === "do wysyłki")) {
      setInfoPowiadomienie("");
      supabase.functions
        .invoke("powiadom-odbior", { body: { wypal_id: w.id } })
        .then(({ data }) => {
          if (data?.wyslano) setInfoPowiadomienie(`Powiadomienie wysłane do ${data.do ?? w.profile?.imie ?? "członka"}.`);
        })
        .catch(() => {});
    }
  }

  async function dodaj() {
    if (!form.czlonekId || !form.pracaId) return;
    await supabase.from("wypaly").insert({
      praca_id: Number(form.pracaId),
      czlonek_id: form.czlonekId,
      etap: Number(form.etap),
      asap: form.asap,
      zlecony: false,
      kg: Number(form.kg) || 0,
      cienka: false,
      tylko1: false,
      szkliwa: form.wlasneSzkliwa ? [] : form.szkliwa,
      wlasne_szkliwa: form.wlasneSzkliwa,
      status: "przyjęte",
      data: DZIS,
      termin: form.termin,
      dostawa: form.dostawa,
      odbiorca: form.odbiorca,
    });
    setOpen(false);
    setForm(pustyForm);
    wczytaj();
  }

  const praceCzlonka = prace.filter((p) => p.czlonek_id === form.czlonekId);

  const lista = (rows: WypalZPraca[]) => (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nr</TableHead>
              <TableHead>Członek / odbiorca</TableHead>
              <TableHead>Praca</TableHead>
              <TableHead className="hidden lg:table-cell">Szkliwa</TableHead>
              <TableHead>Etap</TableHead>
              <TableHead className="text-right">kg</TableHead>
              <TableHead>Termin</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Cena</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((w) => (
              <TableRow key={w.id}>
                <TableCell className="font-mono text-xs text-muted-foreground">W-{w.id}</TableCell>
                <TableCell>
                  <div className="font-medium">{w.profile?.imie ?? "—"}</div>
                  {w.odbiorca && <div className="text-xs text-muted-foreground">→ {w.odbiorca}</div>}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    {w.prace?.tytul ?? "—"}
                    {w.dostawa === "wysyłka" && <Truck className="size-3.5 text-muted-foreground" aria-label="wysyłka" />}
                  </div>
                </TableCell>
                <TableCell className="hidden text-muted-foreground lg:table-cell">{w.wlasne_szkliwa ? "własne" : (w.szkliwa ?? []).join(", ") || "—"}</TableCell>
                <TableCell>{w.etap}. {w.asap && <StatusBadge value="ASAP" />}</TableCell>
                <TableCell className="text-right text-muted-foreground">{w.kg}</TableCell>
                <TableCell className={w.termin && w.termin < DZIS && w.status !== "rozliczone" ? "font-medium text-red-700" : ""}>{formatTermin(w.termin)}</TableCell>
                <TableCell><StatusBadge value={w.status} /></TableCell>
                <TableCell className="text-right">{cenaWypalu(w).toFixed(2).replace(".", ",")} zł</TableCell>
                <TableCell className="text-right">
                  {w.status !== "rozliczone" && (
                    <Button size="sm" variant="ghost" onClick={() => dalej(w)}>{etykietaAkcji(w)}</Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow><TableCell colSpan={10} className="py-8 text-center text-muted-foreground">Brak wypałów</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );

  if (loading) return <p className="text-muted-foreground">Ładowanie…</p>;

  const aktywne = wypaly.filter((w) => w.status !== "rozliczone");

  return (
    <>
      <PageHeader
        title="Wypały"
        description="Zgłoszenia, kolejka ze statusami i rozliczenia za kilogram. Termin domyślnie za 14 dni."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={<Button />}><Plus className="size-4" /> Zgłoś wypał</DialogTrigger>
            <DialogContent className="max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Nowe zgłoszenie wypału</DialogTitle>
                <DialogDescription>Członek, jego praca, etap, waga, szkliwa, termin i sposób odbioru.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Członek</Label>
                    <Select value={form.czlonekId} onValueChange={(v) => setForm({ ...form, czlonekId: (v as string) ?? "", pracaId: "" })}>
                      <SelectTrigger><SelectValue placeholder="Wybierz członka" /></SelectTrigger>
                      <SelectContent>
                        {czlonkowie.map((k) => <SelectItem key={k.id} value={k.id}>{k.imie}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label>Praca</Label>
                    <Select value={form.pracaId} onValueChange={(v) => setForm({ ...form, pracaId: (v as string) ?? "" })}>
                      <SelectTrigger><SelectValue placeholder={form.czlonekId ? "Wybierz pracę" : "Najpierw członek"} /></SelectTrigger>
                      <SelectContent>
                        {praceCzlonka.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.tytul}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="grid gap-2">
                    <Label>Etap</Label>
                    <Select value={form.etap} onValueChange={(v) => setForm({ ...form, etap: (v as string) ?? "1" })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1. wypał — biskwit ({cennik?.biskwit_kg} zł/kg)</SelectItem>
                        <SelectItem value="2">2. wypał — szkliwny ({cennik?.szkliwny_kg} zł/kg)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="kg">Waga (kg)</Label>
                    <Input id="kg" type="number" step="0.05" value={form.kg} onChange={(e) => setForm({ ...form, kg: e.target.value })} />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="termin">Termin</Label>
                    <Input id="termin" type="date" value={form.termin} onChange={(e) => setForm({ ...form, termin: e.target.value })} />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={form.asap} onCheckedChange={(v) => setForm({ ...form, asap: !!v, termin: terminDomyslny(DZIS, !!v) })} />
                  ASAP (+{cennik?.asap_procent}% do stawki, termin 3 dni)
                </label>
                {form.etap === "2" && (
                  <div className="grid gap-2">
                    <Label>Szkliwa pracowni</Label>
                    <label className="flex items-center gap-2 text-sm">
                      <Checkbox checked={form.wlasneSzkliwa} onCheckedChange={(v) => setForm({ ...form, wlasneSzkliwa: !!v })} />
                      własne szkliwa członka (bezpłatne)
                    </label>
                    {!form.wlasneSzkliwa && (
                      <div className="grid grid-cols-2 gap-1.5">
                        {szkliwaCennik.map((s) => (
                          <label key={s.id} className="flex items-center gap-2 text-sm">
                            <Checkbox
                              checked={form.szkliwa.includes(s.nazwa)}
                              onCheckedChange={(v) => setForm({ ...form, szkliwa: v ? [...form.szkliwa, s.nazwa] : form.szkliwa.filter((n) => n !== s.nazwa) })}
                            />
                            {s.nazwa} <span className="text-xs text-muted-foreground">({s.cena} zł)</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Odbiór</Label>
                    <Select value={form.dostawa} onValueChange={(v) => setForm({ ...form, dostawa: (v as string) ?? "odbiór" })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="odbiór">Odbiór osobisty w pracowni</SelectItem>
                        <SelectItem value="wysyłka">Wysyłka</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="odbiorca">Odbiorca (jeśli inny)</Label>
                    <Input id="odbiorca" placeholder="np. Kawiarnia Pora" value={form.odbiorca} onChange={(e) => setForm({ ...form, odbiorca: e.target.value })} />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Termin domyślnie {DOMYSLNY_TERMIN_DNI} dni od dziś. Wypały ASAP trafiają automatycznie do „Do zrobienia".</p>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Anuluj</Button>
                <Button onClick={dodaj}>Dodaj do kolejki</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />
      {infoPowiadomienie && <p className="mb-4 text-sm font-medium text-green-700">{infoPowiadomienie}</p>}
      <Tabs defaultValue="aktywne">
        <TabsList className="mb-4">
          <TabsTrigger value="aktywne">W toku ({aktywne.length})</TabsTrigger>
          <TabsTrigger value="asap">ASAP ({aktywne.filter((w) => w.asap).length})</TabsTrigger>
          <TabsTrigger value="wydanie">Do odbioru / wysyłki ({aktywne.filter((w) => w.status === "do odbioru" || w.status === "do wysyłki").length})</TabsTrigger>
          <TabsTrigger value="rozliczone">Rozliczone</TabsTrigger>
        </TabsList>
        <TabsContent value="aktywne">{lista(aktywne)}</TabsContent>
        <TabsContent value="asap">{lista(aktywne.filter((w) => w.asap))}</TabsContent>
        <TabsContent value="wydanie">{lista(aktywne.filter((w) => w.status === "do odbioru" || w.status === "do wysyłki"))}</TabsContent>
        <TabsContent value="rozliczone">{lista(wypaly.filter((w) => w.status === "rozliczone"))}</TabsContent>
      </Tabs>
    </>
  );
}
