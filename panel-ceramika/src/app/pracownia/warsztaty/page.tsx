"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, ChevronDown, ChevronUp, UserPlus, CalendarDays } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { SkeletonTabeli } from "@/components/wczytywanie";
import { PustyStan } from "@/components/pusty-stan";
import { usePotwierdz } from "@/components/potwierdz";
import { useToast } from "@/components/toast";
import { maUprawnienie, useAuth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/lib/supabase";
import type { Profil, Warsztat, ZapisWarsztat } from "@/lib/types";

function fmtData(w: Warsztat) {
  if (w.data) return new Date(w.data).toLocaleString("pl-PL", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  return w.data_opis || "termin do ustalenia";
}

const pustyForm = { tytul: "", data: "", data_opis: "", miejsca: "8", cena: "160", opis: "" };
const pustyZapis = { czlonekId: "", imie: "", email: "" };

export default function WarsztatyPracowni() {
  const { profil } = useAuth();
  const moze = maUprawnienie(profil, "warsztaty");
  const { potwierdz, dialogPotwierdzenia } = usePotwierdz();
  const pokaz = useToast();
  const [loading, setLoading] = useState(true);
  const [warsztaty, setWarsztaty] = useState<Warsztat[]>([]);
  const [zapisy, setZapisy] = useState<ZapisWarsztat[]>([]);
  const [czlonkowie, setCzlonkowie] = useState<Profil[]>([]);
  const [open, setOpen] = useState(false);
  const [edytowany, setEdytowany] = useState<Warsztat | null>(null);
  const [form, setForm] = useState(pustyForm);
  const [rozwiniety, setRozwiniety] = useState<number | null>(null);
  const [nowyZapis, setNowyZapis] = useState(pustyZapis);

  async function wczytaj() {
    const [w, z, p] = await Promise.all([
      supabase.from("warsztaty").select("*").order("data", { ascending: true, nullsFirst: false }),
      supabase.from("zapisy_warsztaty").select("*").order("created_at"),
      supabase.from("profile").select("*").eq("rola", "czlonek").order("imie"),
    ]);
    setWarsztaty(w.data ?? []);
    setZapisy(z.data ?? []);
    setCzlonkowie(p.data ?? []);
    setLoading(false);
  }
  useEffect(() => { wczytaj(); }, []);

  function otworzNowy() {
    setEdytowany(null);
    setForm(pustyForm);
    setOpen(true);
  }
  function otworzEdycje(w: Warsztat) {
    setEdytowany(w);
    setForm({ tytul: w.tytul, data: w.data ? w.data.slice(0, 16) : "", data_opis: w.data_opis, miejsca: String(w.miejsca), cena: String(w.cena), opis: w.opis });
    setOpen(true);
  }
  async function zapisz() {
    if (!form.tytul.trim()) return;
    const rekord = {
      tytul: form.tytul.trim(),
      data: form.data ? new Date(form.data).toISOString() : null,
      data_opis: form.data_opis,
      miejsca: Number(form.miejsca) || 0,
      cena: Number(form.cena) || 0,
      opis: form.opis,
    };
    if (edytowany) await supabase.from("warsztaty").update(rekord).eq("id", edytowany.id);
    else await supabase.from("warsztaty").insert(rekord);
    setOpen(false);
    pokaz("Zapisano");
    wczytaj();
  }
  async function usunWarsztat(w: Warsztat) {
    if (!(await potwierdz({ tytul: `Usunąć warsztat „${w.tytul}"?`, opis: "Usunie też wszystkie zapisy uczestników." }))) return;
    await supabase.from("zapisy_warsztaty").delete().eq("warsztat_id", w.id);
    await supabase.from("warsztaty").delete().eq("id", w.id);
    wczytaj();
  }

  async function ustawZapis(z: ZapisWarsztat, pole: "oplacone" | "obecnosc", v: boolean) {
    await supabase.from("zapisy_warsztaty").update({ [pole]: v }).eq("id", z.id);
    wczytaj();
  }
  async function usunZapis(z: ZapisWarsztat) {
    await supabase.from("zapisy_warsztaty").delete().eq("id", z.id);
    wczytaj();
  }
  async function dopiszUczestnika(warsztatId: number) {
    const czlonek = czlonkowie.find((c) => c.id === nowyZapis.czlonekId);
    const imie = czlonek ? czlonek.imie : nowyZapis.imie.trim();
    const email = czlonek ? czlonek.email : nowyZapis.email.trim();
    if (!imie) return;
    await supabase.from("zapisy_warsztaty").insert({ warsztat_id: warsztatId, czlonek_id: czlonek?.id ?? null, imie, email, oplacone: false, obecnosc: false });
    setNowyZapis(pustyZapis);
    pokaz("Zapisano");
    wczytaj();
  }

  if (loading) return <SkeletonTabeli wiersze={4} />;

  return (
    <>
      <PageHeader
        title="Warsztaty"
        description="Oferta warsztatów, terminy, miejsca i lista zapisanych z opłatami i obecnością."
        action={moze ? <Button onClick={otworzNowy}><Plus className="size-4" /> Nowy warsztat</Button> : <span className="text-xs text-muted-foreground">Podgląd, edycję włącza właściciel w zakładce Zespół</span>}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{edytowany ? "Edytuj warsztat" : "Nowy warsztat"}</DialogTitle>
            <DialogDescription>Tytuł, termin, liczba miejsc i cena. To widzą zapisujący się.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="tytul">Tytuł</Label>
              <Input id="tytul" placeholder="np. Toczenie na kole dla początkujących" value={form.tytul} onChange={(e) => setForm({ ...form, tytul: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="data">Termin</Label>
                <Input id="data" type="datetime-local" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="data_opis">Opis terminu (gdy brak daty)</Label>
                <Input id="data_opis" placeholder="np. soboty, 10:00–13:00" value={form.data_opis} onChange={(e) => setForm({ ...form, data_opis: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="miejsca">Miejsca</Label>
                <Input id="miejsca" type="number" value={form.miejsca} onChange={(e) => setForm({ ...form, miejsca: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cena">Cena (zł)</Label>
                <Input id="cena" type="number" value={form.cena} onChange={(e) => setForm({ ...form, cena: e.target.value })} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="opis">Opis</Label>
              <Textarea id="opis" value={form.opis} onChange={(e) => setForm({ ...form, opis: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Anuluj</Button>
            <Button onClick={zapisz}>{edytowany ? "Zapisz zmiany" : "Dodaj warsztat"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="grid gap-4">
        {warsztaty.map((w) => {
          const zw = zapisy.filter((z) => z.warsztat_id === w.id);
          const otwarty = rozwiniety === w.id;
          return (
            <Card key={w.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-base">{w.tytul}</CardTitle>
                  <CardDescription>{fmtData(w)} · {w.cena} zł {w.opis && `· ${w.opis}`}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={zw.length >= w.miejsca ? "default" : "secondary"}>{zw.length} / {w.miejsca} miejsc</Badge>
                  <Button size="icon" variant="ghost" aria-label="Edytuj" onClick={() => otworzEdycje(w)}><Pencil className="size-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label="Usuń" onClick={() => usunWarsztat(w)}><Trash2 className="size-4" /></Button>
                  <Button size="sm" variant="outline" onClick={() => { setRozwiniety(otwarty ? null : w.id); setNowyZapis(pustyZapis); }}>
                    Zapisani {otwarty ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                  </Button>
                </div>
              </CardHeader>
              {otwarty && (
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Uczestnik</TableHead>
                        <TableHead>E-mail</TableHead>
                        <TableHead className="text-center">Opłacone</TableHead>
                        <TableHead className="text-center">Obecność</TableHead>
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {zw.map((z) => (
                        <TableRow key={z.id}>
                          <TableCell className="font-medium">{z.imie}{z.czlonek_id && <Badge variant="outline" className="ml-2">członek</Badge>}</TableCell>
                          <TableCell className="text-muted-foreground">{z.email || "—"}</TableCell>
                          <TableCell className="text-center"><Checkbox checked={z.oplacone} onCheckedChange={(v) => ustawZapis(z, "oplacone", !!v)} /></TableCell>
                          <TableCell className="text-center"><Checkbox checked={z.obecnosc} onCheckedChange={(v) => ustawZapis(z, "obecnosc", !!v)} /></TableCell>
                          <TableCell className="text-right"><Button size="icon" variant="ghost" aria-label="Usuń zapis" onClick={() => usunZapis(z)}><Trash2 className="size-4" /></Button></TableCell>
                        </TableRow>
                      ))}
                      {zw.length === 0 && <TableRow><TableCell colSpan={5} className="py-6 text-center text-muted-foreground">Nikt się jeszcze nie zapisał.</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                  <div className="mt-4 flex flex-wrap items-end gap-2">
                    <div className="grid gap-1.5">
                      <Label className="text-xs">Członek</Label>
                      <Select value={nowyZapis.czlonekId} onValueChange={(v) => setNowyZapis({ ...nowyZapis, czlonekId: (v as string) ?? "" })}>
                        <SelectTrigger className="w-44"><SelectValue placeholder="lub gość" /></SelectTrigger>
                        <SelectContent>
                          {czlonkowie.map((c) => <SelectItem key={c.id} value={c.id}>{c.imie}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    {!nowyZapis.czlonekId && (
                      <>
                        <div className="grid gap-1.5">
                          <Label className="text-xs">Imię i nazwisko</Label>
                          <Input className="w-44" placeholder="gość" value={nowyZapis.imie} onChange={(e) => setNowyZapis({ ...nowyZapis, imie: e.target.value })} />
                        </div>
                        <div className="grid gap-1.5">
                          <Label className="text-xs">E-mail</Label>
                          <Input className="w-52" placeholder="opcjonalnie" value={nowyZapis.email} onChange={(e) => setNowyZapis({ ...nowyZapis, email: e.target.value })} />
                        </div>
                      </>
                    )}
                    <Button size="sm" onClick={() => dopiszUczestnika(w.id)}><UserPlus className="size-4" /> Dopisz</Button>
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}
        {warsztaty.length === 0 && (
          <PustyStan
            ikona={CalendarDays}
            tytul="Brak warsztatów"
            opis="Dodaj pierwszy warsztat, a terminy i zapisy pojawią się tutaj."
            akcja={moze ? <Button size="sm" onClick={otworzNowy}><Plus className="size-4" /> Nowy warsztat</Button> : undefined}
          />
        )}
      </div>

      {dialogPotwierdzenia}
    </>
  );
}
