"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { SkeletonTabeli } from "@/components/wczytywanie";
import { usePotwierdz } from "@/components/potwierdz";
import { useToast } from "@/components/toast";
import { maUprawnienie, useAuth } from "@/lib/auth";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/lib/supabase";
import { kosztSzkliw } from "@/lib/rachunek";
import type { Cennik as CennikRow, SzkliwoCennik } from "@/lib/types";

const pusteSzkliwo = { nazwa: "", typ: "fluidowe", porcja: "100", jednostka: "ml", cena: "8", zuzycie: "0" };

export default function Cennik() {
  const { profil } = useAuth();
  const moze = maUprawnienie(profil, "cennik");
  const { potwierdz, dialogPotwierdzenia } = usePotwierdz();
  const pokaz = useToast();
  const [loading, setLoading] = useState(true);
  const [c, setC] = useState<CennikRow | null>(null);
  const [szkliwa, setSzkliwa] = useState<SzkliwoCennik[]>([]);
  const [zapisano, setZapisano] = useState(true);
  const [open, setOpen] = useState(false);
  const [formSzkliwa, setFormSzkliwa] = useState(pusteSzkliwo);

  async function wczytaj() {
    const [cen, sz] = await Promise.all([
      supabase.from("cennik").select("*").limit(1).single(),
      supabase.from("szkliwa_cennik").select("*").order("nazwa"),
    ]);
    setC(cen.data ?? null);
    setSzkliwa(sz.data ?? []);
    setLoading(false);
  }
  useEffect(() => { wczytaj(); }, []);

  async function zapisz() {
    if (!c) return;
    await supabase.from("cennik").update({
      glina_kg: c.glina_kg,
      biskwit_kg: c.biskwit_kg,
      szkliwny_kg: c.szkliwny_kg,
      asap_procent: c.asap_procent,
      limit_polki_dni: c.limit_polki_dni,
      szkliwo_g_kg: c.szkliwo_g_kg,
    }).eq("id", c.id);
    await Promise.all(szkliwa.map((s) => supabase.from("szkliwa_cennik").update({ cena: s.cena, aktywne: s.aktywne, zuzycie_g_kg: s.zuzycie_g_kg }).eq("id", s.id)));
    setZapisano(true);
    pokaz("Zapisano");
  }

  async function dodajSzkliwo() {
    if (!formSzkliwa.nazwa.trim()) return;
    await supabase.from("szkliwa_cennik").insert({
      nazwa: formSzkliwa.nazwa.trim(),
      typ: formSzkliwa.typ,
      porcja: Number(formSzkliwa.porcja) || 0,
      jednostka: formSzkliwa.jednostka,
      cena: Number(formSzkliwa.cena) || 0,
      zuzycie_g_kg: Number(formSzkliwa.zuzycie) || 0,
      aktywne: true,
    });
    setOpen(false);
    setFormSzkliwa(pusteSzkliwo);
    pokaz("Zapisano");
    wczytaj();
  }
  async function usunSzkliwo(s: SzkliwoCennik) {
    if (!(await potwierdz({ tytul: `Usunąć szkliwo „${s.nazwa}" z cennika?` }))) return;
    await supabase.from("szkliwa_cennik").delete().eq("id", s.id);
    wczytaj();
  }

  if (loading || !c) return <SkeletonTabeli wiersze={5} />;

  const pole = (label: string, key: "glina_kg" | "biskwit_kg" | "szkliwny_kg" | "asap_procent" | "limit_polki_dni" | "szkliwo_g_kg", suffix: string) => (
    <div className="grid gap-2">
      <Label htmlFor={key}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input id={key} type="number" className="max-w-32" value={c[key]} onChange={(e) => { setC({ ...c, [key]: Number(e.target.value) }); setZapisano(false); }} />
        <span className="text-sm text-muted-foreground">{suffix}</span>
      </div>
    </div>
  );
  const szkliwoPrzyklad = szkliwa[0] ? kosztSzkliw(0.5, [szkliwa[0].nazwa], false, c, szkliwa).reduce((s, x) => s + x.kwota, 0) : 8;
  const przyklad = 0.55 * c.biskwit_kg + 0.5 * c.szkliwny_kg + szkliwoPrzyklad;

  return (
    <>
      <PageHeader
        title="Cennik"
        description="Stawki za kilogram, które widzą członkowie przy zgłaszaniu prac. Zmiana działa od następnego zgłoszenia."
        action={moze ? <Button onClick={zapisz} disabled={zapisano}>Zapisz cennik</Button> : <span className="text-xs text-muted-foreground">Podgląd, edycję włącza właściciel w zakładce Zespół</span>}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base">Wypały i glina</CardTitle><CardDescription>Rozliczenie za kg wg wagi z wagi przy zgłoszeniu. Sztuka tylko dla zleceń.</CardDescription></CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            {pole("Glina z pracowni", "glina_kg", "zł / kg")}
            {pole("1. wypał: biskwit", "biskwit_kg", "zł / kg")}
            {pole("2. wypał: szkliwny (1050 °C)", "szkliwny_kg", "zł / kg")}
            {pole("Dopłata ASAP", "asap_procent", "% do stawki wypału")}
            {pole("Limit leżenia na półce", "limit_polki_dni", "dni od gotowości")}
            {pole("Domyślne zużycie szkliwa", "szkliwo_g_kg", "g na kg gliny, gdy szkliwo nie ma własnej stawki (0 = ryczałt za porcję)")}
            <div className="grid gap-2 sm:col-span-2 border bg-secondary p-3 text-sm">
              Przykład: kubek 0,55 kg biskwit + 0,5 kg szkliwny + szkliwo pracowni = <span className="font-semibold">{przyklad.toFixed(2).replace(".", ",")} zł</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle className="text-base">Szkliwa pracowni</CardTitle>
              <CardDescription>Każde szkliwo ma własną stawkę zużycia (g na kg gliny), bo liczba warstw bywa różna. Koszt liczymy z wagi pracy. Własne szkliwa członków są bezpłatne.</CardDescription>
            </div>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger render={<Button size="icon" variant="outline" aria-label="Dodaj szkliwo" />}><Plus className="size-4" /></DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Nowe szkliwo w cenniku</DialogTitle>
                  <DialogDescription>Nazwa, typ, wielkość porcji i cena.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="snazwa">Nazwa</Label>
                    <Input id="snazwa" placeholder="np. Celadon" value={formSzkliwa.nazwa} onChange={(e) => setFormSzkliwa({ ...formSzkliwa, nazwa: e.target.value })} />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="grid gap-2">
                      <Label>Typ</Label>
                      <Select value={formSzkliwa.typ} onValueChange={(v) => {
                        const typ = (v as string) ?? "fluidowe";
                        setFormSzkliwa({ ...formSzkliwa, typ, jednostka: typ === "fluidowe" ? "ml" : "g" });
                      }}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="fluidowe">fluidowe</SelectItem>
                          <SelectItem value="proszkowe">proszkowe</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="sporcja">Porcja ({formSzkliwa.jednostka})</Label>
                      <Input id="sporcja" type="number" value={formSzkliwa.porcja} onChange={(e) => setFormSzkliwa({ ...formSzkliwa, porcja: e.target.value })} />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="scena">Cena (zł)</Label>
                      <Input id="scena" type="number" value={formSzkliwa.cena} onChange={(e) => setFormSzkliwa({ ...formSzkliwa, cena: e.target.value })} />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="szuzycie">Zużycie (g na kg gliny)</Label>
                    <Input id="szuzycie" type="number" value={formSzkliwa.zuzycie} onChange={(e) => setFormSzkliwa({ ...formSzkliwa, zuzycie: e.target.value })} />
                    <p className="text-xs text-muted-foreground">Uwzględnij liczbę warstw. 0 = stawka domyślna z cennika, a bez niej ryczałt za porcję.</p>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setOpen(false)}>Anuluj</Button>
                  <Button onClick={dodajSzkliwo}>Dodaj</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader><TableRow><TableHead>Szkliwo</TableHead><TableHead>Porcja</TableHead><TableHead className="text-right">Cena</TableHead><TableHead className="text-right">Zużycie g/kg</TableHead><TableHead className="text-center">Akt.</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>
                {szkliwa.map((s, i) => (
                  <TableRow key={s.id}>
                    <TableCell><div className="flex items-center gap-2 font-medium">{s.nazwa} <StatusBadge value={s.typ} /></div></TableCell>
                    <TableCell className="text-muted-foreground">{s.porcja} {s.jednostka}</TableCell>
                    <TableCell className="text-right">
                      <Input type="number" className="ml-auto h-8 w-20 text-right" value={s.cena} onChange={(e) => { const sz = [...szkliwa]; sz[i] = { ...s, cena: Number(e.target.value) }; setSzkliwa(sz); setZapisano(false); }} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Input type="number" className="ml-auto h-8 w-20 text-right" value={s.zuzycie_g_kg} onChange={(e) => { const sz = [...szkliwa]; sz[i] = { ...s, zuzycie_g_kg: Number(e.target.value) }; setSzkliwa(sz); setZapisano(false); }} />
                    </TableCell>
                    <TableCell className="text-center">
                      <Checkbox checked={s.aktywne} onCheckedChange={(v) => { const sz = [...szkliwa]; sz[i] = { ...s, aktywne: !!v }; setSzkliwa(sz); setZapisano(false); }} />
                    </TableCell>
                    <TableCell><Button size="icon" variant="ghost" aria-label="Usuń" onClick={() => usunSzkliwo(s)}><Trash2 className="size-4" /></Button></TableCell>
                  </TableRow>
                ))}
                {szkliwa.length === 0 && <TableRow><TableCell colSpan={6} className="py-6 text-center text-muted-foreground">Brak szkliw w cenniku.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
      <p className="mt-6 text-sm text-muted-foreground">Ceny warsztatów ustawisz w module <span className="font-medium">Warsztaty</span>.</p>

      {dialogPotwierdzenia}
    </>
  );
}
