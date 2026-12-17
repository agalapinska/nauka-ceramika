"use client";

import { useEffect, useState } from "react";
import { Plus, Truck, Search, X, Check, Flame, List, LayoutGrid, ImageOff } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { HistoriaWypalu } from "@/components/historia-wypalu";
import { SkeletonTabeli } from "@/components/wczytywanie";
import { PustyStan } from "@/components/pusty-stan";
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
import type { Cennik, Praca, Profil, StatusWypalu, SzkliwoCennik, Wypal, WypalZPraca } from "@/lib/types";

const DZIS = new Date().toISOString().slice(0, 10);

/** Wypał z pracą rozszerzoną o zdjęcie (potrzebne w widoku kafelków). */
type WypalZFoto = Wypal & {
  prace: Pick<Praca, "tytul" | "glina_kg" | "foto_url"> | null;
  profile: Pick<Profil, "imie" | "email"> | null;
};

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
  const [wypaly, setWypaly] = useState<WypalZFoto[]>([]);
  const [widok, setWidok] = useState<"lista" | "kafelki">("lista");
  const [sortKier, setSortKier] = useState<"najnowsze" | "najstarsze">("najnowsze");
  const [odDaty, setOdDaty] = useState("");
  const [tylkoZgubione, setTylkoZgubione] = useState(false);
  const [czlonkowie, setCzlonkowie] = useState<Profil[]>([]);
  const [prace, setPrace] = useState<Praca[]>([]);
  const [cennik, setCennik] = useState<Cennik | null>(null);
  const [szkliwaCennik, setSzkliwaCennik] = useState<SzkliwoCennik[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(pustyForm);
  const [infoPowiadomienie, setInfoPowiadomienie] = useState("");

  async function wczytaj() {
    const [w, p, pr, c, sc] = await Promise.all([
      supabase.from("wypaly").select("*, prace(tytul, glina_kg, foto_url), profile(imie, email)").order("data", { ascending: false }),
      supabase.from("profile").select("*").eq("rola", "czlonek").order("imie"),
      supabase.from("prace").select("*"),
      supabase.from("cennik").select("*").limit(1).single(),
      supabase.from("szkliwa_cennik").select("*").eq("aktywne", true).order("nazwa"),
    ]);
    setWypaly((w.data as unknown as WypalZFoto[]) ?? []);
    setCzlonkowie(p.data ?? []);
    setPrace(pr.data ?? []);
    setCennik(c.data ?? null);
    setSzkliwaCennik(sc.data ?? []);
    setLoading(false);
  }
  useEffect(() => { wczytaj(); }, []);

  useEffect(() => {
    if (localStorage.getItem("wypaly-widok") === "kafelki") setWidok("kafelki");
  }, []);
  function zmienWidok(w: "lista" | "kafelki") {
    setWidok(w);
    localStorage.setItem("wypaly-widok", w);
  }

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

  async function znalezione(w: WypalZPraca) {
    await supabase.from("wypaly").update({ zgubiony: false }).eq("id", w.id);
    wczytaj();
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

  /** Wspólne przyciski akcji wypału (lista i kafelki). */
  const akcje = (w: WypalZFoto) => (
    <div className="flex flex-wrap justify-end gap-1">
      <HistoriaWypalu wypalId={w.id} />
      {w.zgubiony && (
        <Button size="sm" variant="outline" onClick={() => znalezione(w)}><Check className="size-3.5" /> Znalezione</Button>
      )}
      {w.status !== "rozliczone" && (
        <Button size="sm" variant="ghost" onClick={() => dalej(w)}>{etykietaAkcji(w)}</Button>
      )}
    </div>
  );

  const lista = (rows: WypalZFoto[]) => (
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
                  {w.zgubiony && (
                    <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-red-700">
                      <Search className="size-3" /> nie może znaleźć
                    </span>
                  )}
                </TableCell>
                <TableCell className="hidden text-muted-foreground lg:table-cell">{w.wlasne_szkliwa ? "własne" : (w.szkliwa ?? []).join(", ") || "—"}</TableCell>
                <TableCell>{w.etap}. {w.asap && <StatusBadge value="ASAP" />}</TableCell>
                <TableCell className="text-right text-muted-foreground">{w.kg}</TableCell>
                <TableCell className={w.termin && w.termin < DZIS && w.status !== "rozliczone" ? "font-medium text-red-700" : ""}>{formatTermin(w.termin)}</TableCell>
                <TableCell><StatusBadge value={w.status} /></TableCell>
                <TableCell className="text-right">{cenaWypalu(w).toFixed(2).replace(".", ",")} zł</TableCell>
                <TableCell className="text-right">{akcje(w)}</TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={10}>
                  <PustyStan ikona={Flame} tytul="Brak wypałów w tym widoku" opis="Zgłoszenia członków pojawią się tutaj automatycznie." />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );

  const kafelki = (rows: WypalZFoto[]) =>
    rows.length === 0 ? (
      <Card>
        <CardContent>
          <PustyStan ikona={Flame} tytul="Brak wypałów w tym widoku" opis="Zgłoszenia członków pojawią się tutaj automatycznie." />
        </CardContent>
      </Card>
    ) : (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((w) => (
          <Card key={w.id} className="overflow-hidden pt-0 transition-all hover:-translate-y-0.5 hover:shadow-md">
            {w.prace?.foto_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={w.prace.foto_url} alt={w.prace?.tytul ?? "Zdjęcie pracy"} className="aspect-video w-full object-cover" />
            ) : (
              <div className="flex aspect-video w-full items-center justify-center bg-secondary">
                <ImageOff className="size-6 text-muted-foreground" />
              </div>
            )}
            <CardContent>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{w.prace?.tytul ?? "—"}</div>
                  <div className="truncate text-sm text-muted-foreground">
                    {w.profile?.imie ?? "—"}{w.odbiorca ? ` → ${w.odbiorca}` : ""}
                  </div>
                </div>
                <StatusBadge value={w.status} />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                <span>{w.etap}. wypał</span>
                {w.asap && <StatusBadge value="ASAP" />}
                <span>· {w.kg} kg</span>
                <span>· {cenaWypalu(w).toFixed(2).replace(".", ",")} zł</span>
              </div>
              {w.zgubiony && (
                <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-red-700 dark:text-red-400">
                  <Search className="size-3" /> nie może znaleźć
                </span>
              )}
              <div className="mt-3">{akcje(w)}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    );

  const pokaz = widok === "kafelki" ? kafelki : lista;

  if (loading) return <SkeletonTabeli wiersze={6} />;

  const przefiltruj = (rows: WypalZFoto[]) =>
    rows
      .filter((w) => !odDaty || w.data >= odDaty)
      .filter((w) => !tylkoZgubione || w.zgubiony)
      .sort((a, b) => (sortKier === "najnowsze" ? b.data.localeCompare(a.data) || b.id - a.id : a.data.localeCompare(b.data) || a.id - b.id));

  const aktywne = wypaly.filter((w) => w.status !== "rozliczone");
  const zgubioneN = wypaly.filter((w) => w.zgubiony).length;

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
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Select value={sortKier} onValueChange={(v) => setSortKier((v as "najnowsze" | "najstarsze") ?? "najnowsze")}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="najnowsze">Najpierw najnowsze</SelectItem>
            <SelectItem value="najstarsze">Najpierw najstarsze</SelectItem>
          </SelectContent>
        </Select>
        <Label htmlFor="od-daty" className="ml-1 text-sm text-muted-foreground">Oddane od:</Label>
        <Input id="od-daty" type="date" className="w-40" value={odDaty} onChange={(e) => setOdDaty(e.target.value)} />
        {odDaty && (
          <Button size="sm" variant="ghost" aria-label="Wyczyść datę" onClick={() => setOdDaty("")}><X className="size-4" /></Button>
        )}
        <Button
          size="sm"
          variant={tylkoZgubione ? "default" : "outline"}
          onClick={() => setTylkoZgubione((v) => !v)}
        >
          <Search className="size-3.5" /> Zgubione ({zgubioneN})
        </Button>
        <div className="ml-auto flex gap-1">
          <Button size="icon" variant={widok === "lista" ? "secondary" : "ghost"} aria-label="Widok listy" onClick={() => zmienWidok("lista")}><List className="size-4" /></Button>
          <Button size="icon" variant={widok === "kafelki" ? "secondary" : "ghost"} aria-label="Widok kafelków" onClick={() => zmienWidok("kafelki")}><LayoutGrid className="size-4" /></Button>
        </div>
      </div>
      <Tabs defaultValue="aktywne">
        <TabsList className="mb-4">
          <TabsTrigger value="aktywne">W toku ({aktywne.length})</TabsTrigger>
          <TabsTrigger value="asap">ASAP ({aktywne.filter((w) => w.asap).length})</TabsTrigger>
          <TabsTrigger value="wydanie">Do odbioru / wysyłki ({aktywne.filter((w) => w.status === "do odbioru" || w.status === "do wysyłki").length})</TabsTrigger>
          <TabsTrigger value="rozliczone">Rozliczone</TabsTrigger>
        </TabsList>
        <TabsContent value="aktywne">{pokaz(przefiltruj(aktywne))}</TabsContent>
        <TabsContent value="asap">{pokaz(przefiltruj(aktywne.filter((w) => w.asap)))}</TabsContent>
        <TabsContent value="wydanie">{pokaz(przefiltruj(aktywne.filter((w) => w.status === "do odbioru" || w.status === "do wysyłki")))}</TabsContent>
        <TabsContent value="rozliczone">{pokaz(przefiltruj(wypaly.filter((w) => w.status === "rozliczone")))}</TabsContent>
      </Tabs>
    </>
  );
}
