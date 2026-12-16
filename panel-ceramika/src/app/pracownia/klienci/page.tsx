"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, ChevronDown, ChevronUp, CheckCheck, Link2, Copy, Check, Users } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { SkeletonTabeli } from "@/components/wczytywanie";
import { PustyStan } from "@/components/pusty-stan";
import { usePotwierdz } from "@/components/potwierdz";
import { useToast } from "@/components/toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/lib/supabase";
import { maUprawnienie, useAuth } from "@/lib/auth";
import { rachunekZPrac, type PozycjaRachunku } from "@/lib/rachunek";
import type { Cennik, Kontakt, Oplata, Praca, Pracownia, Profil, SzkliwoCennik, Wypal } from "@/lib/types";

function KartaZaproszenia() {
  const [pracownia, setPracownia] = useState<Pracownia | null>(null);
  const [skopiowano, setSkopiowano] = useState(false);

  useEffect(() => {
    supabase.from("pracownie").select("*").limit(1).single().then(({ data }) => setPracownia((data as Pracownia) ?? null));
  }, []);

  if (!pracownia) return null;
  const link = `${window.location.origin}${window.location.pathname.split("/pracownia")[0]}/logowanie/?kod=${pracownia.kod_zaproszenia}`;

  return (
    <Card className="mb-4">
      <CardContent className="flex flex-wrap items-center gap-3 py-4">
        <div className="flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
          <Link2 className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium">Link zaproszenia dla członków</div>
          <div className="truncate font-mono text-xs text-muted-foreground">{link}</div>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            await navigator.clipboard.writeText(link);
            setSkopiowano(true);
            setTimeout(() => setSkopiowano(false), 2000);
          }}
        >
          {skopiowano ? <Check className="size-4" /> : <Copy className="size-4" />}
          {skopiowano ? "Skopiowano" : "Kopiuj"}
        </Button>
      </CardContent>
    </Card>
  );
}

function inicjaly(imie: string) {
  return imie.split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase() || "?";
}
function fmtData(d: string) {
  return new Date(d).toLocaleDateString("pl-PL", { day: "numeric", month: "short", year: "numeric" });
}

const pustyKontakt = { imie: "", email: "", telefon: "", link: "", komentarz: "", saldo: "0" };
const pustaEdycja = { abonament: "", waznosc: "", saldo: "0" };

export default function Klienci() {
  const { profil } = useAuth();
  const widziRozliczenia = maUprawnienie(profil, "raporty");
  const { potwierdz, dialogPotwierdzenia } = usePotwierdz();
  const pokaz = useToast();
  const [loading, setLoading] = useState(true);
  const [czlonkowie, setCzlonkowie] = useState<Profil[]>([]);
  const [prace, setPrace] = useState<Praca[]>([]);
  const [wypaly, setWypaly] = useState<Wypal[]>([]);
  const [cennik, setCennik] = useState<Cennik | null>(null);
  const [szkliwaCennik, setSzkliwaCennik] = useState<SzkliwoCennik[]>([]);
  const [oplaty, setOplaty] = useState<Oplata[]>([]);
  const [kontakty, setKontakty] = useState<Kontakt[]>([]);
  const [q, setQ] = useState("");
  const [kartoteka, setKartoteka] = useState<string | null>(null);
  const [edytowany, setEdytowany] = useState<Profil | null>(null);
  const [formEdycji, setFormEdycji] = useState(pustaEdycja);
  const [kontaktOpen, setKontaktOpen] = useState(false);
  const [edytowanyKontakt, setEdytowanyKontakt] = useState<Kontakt | null>(null);
  const [formKontaktu, setFormKontaktu] = useState(pustyKontakt);

  async function wczytaj() {
    const [p, pr, w, c, sc, op, k] = await Promise.all([
      supabase.from("profile").select("*").eq("rola", "czlonek").order("imie"),
      supabase.from("prace").select("*"),
      supabase.from("wypaly").select("*"),
      supabase.from("cennik").select("*").limit(1).single(),
      supabase.from("szkliwa_cennik").select("*"),
      supabase.from("oplaty").select("*"),
      supabase.from("kontakty").select("*").order("imie"),
    ]);
    setCzlonkowie(p.data ?? []);
    setPrace(pr.data ?? []);
    setWypaly(w.data ?? []);
    setCennik(c.data ?? null);
    setSzkliwaCennik(sc.data ?? []);
    setOplaty(op.data ?? []);
    setKontakty(k.data ?? []);
    setLoading(false);
  }
  useEffect(() => { wczytaj(); }, []);

  /** Rachunek per członek: pozycje, suma, nieopłacone. */
  const rachunki = useMemo(() => {
    const m = new Map<string, { pozycje: PozycjaRachunku[]; suma: number; doZaplaty: number; prace: number }>();
    if (!cennik) return m;
    for (const cz of czlonkowie) {
      const oplacone = new Set(oplaty.filter((o) => o.czlonek_id === cz.id).map((o) => o.klucz));
      const praceCz = prace.filter((p) => p.czlonek_id === cz.id);
      const pozycje = rachunekZPrac(praceCz, wypaly.filter((w) => w.czlonek_id === cz.id), cennik, szkliwaCennik, oplacone);
      m.set(cz.id, {
        pozycje,
        suma: pozycje.reduce((s, p) => s + p.kwota, 0),
        doZaplaty: pozycje.filter((p) => !p.oplacone).reduce((s, p) => s + p.kwota, 0),
        prace: praceCz.length,
      });
    }
    return m;
  }, [czlonkowie, prace, wypaly, cennik, szkliwaCennik, oplaty]);

  async function przelaczOplate(czlonekId: string, poz: PozycjaRachunku) {
    if (poz.oplacone) await supabase.from("oplaty").delete().eq("czlonek_id", czlonekId).eq("klucz", poz.id);
    else {
      await supabase.from("oplaty").insert({ czlonek_id: czlonekId, klucz: poz.id, kwota: poz.kwota });
      pokaz("Oznaczono jako opłacone");
    }
    wczytaj();
  }
  async function oplacWszystko(czlonekId: string) {
    const r = rachunki.get(czlonekId);
    if (!r) return;
    const brakujace = r.pozycje.filter((p) => !p.oplacone).map((p) => ({ czlonek_id: czlonekId, klucz: p.id, kwota: p.kwota }));
    if (brakujace.length === 0) return;
    await supabase.from("oplaty").insert(brakujace);
    pokaz("Oznaczono jako opłacone");
    wczytaj();
  }

  function otworzEdycje(cz: Profil) {
    setEdytowany(cz);
    setFormEdycji({ abonament: cz.abonament, waznosc: cz.waznosc_abonamentu ?? "", saldo: String(cz.saldo) });
  }
  async function zapiszEdycje() {
    if (!edytowany) return;
    await supabase.from("profile").update({
      abonament: formEdycji.abonament,
      waznosc_abonamentu: formEdycji.waznosc || null,
      saldo: Number(formEdycji.saldo) || 0,
    }).eq("id", edytowany.id);
    setEdytowany(null);
    pokaz("Zapisano");
    wczytaj();
  }

  function otworzKontakt(k: Kontakt | null) {
    setEdytowanyKontakt(k);
    setFormKontaktu(k ? { imie: k.imie, email: k.email, telefon: k.telefon, link: k.link, komentarz: k.komentarz, saldo: String(k.saldo) } : pustyKontakt);
    setKontaktOpen(true);
  }
  async function zapiszKontakt() {
    if (!formKontaktu.imie.trim()) return;
    const rekord = { imie: formKontaktu.imie.trim(), email: formKontaktu.email, telefon: formKontaktu.telefon, link: formKontaktu.link, komentarz: formKontaktu.komentarz, saldo: Number(formKontaktu.saldo) || 0 };
    if (edytowanyKontakt) await supabase.from("kontakty").update(rekord).eq("id", edytowanyKontakt.id);
    else await supabase.from("kontakty").insert(rekord);
    setKontaktOpen(false);
    pokaz("Zapisano");
    wczytaj();
  }
  async function usunKontakt(k: Kontakt) {
    if (!(await potwierdz({ tytul: `Usunąć kontakt „${k.imie}"?` }))) return;
    await supabase.from("kontakty").delete().eq("id", k.id);
    wczytaj();
  }

  if (loading) return <SkeletonTabeli wiersze={6} />;

  const widoczni = czlonkowie.filter((c) => `${c.imie} ${c.email}`.toLowerCase().includes(q.toLowerCase()));
  const widoczneKontakty = kontakty.filter((k) => `${k.imie} ${k.email}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader
        title="Abonenci"
        description="Członkowie z kontami w panelu oraz kontakty bez konta (CRM). Kartoteka = pozycje rachunku z odhaczaniem opłat."
        action={<Button onClick={() => otworzKontakt(null)}><Plus className="size-4" /> Dodaj kontakt</Button>}
      />
      <KartaZaproszenia />
      <div className="mb-4 flex gap-2">
        <Input placeholder="Szukaj po imieniu lub mailu…" className="max-w-sm" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <Tabs defaultValue="czlonkowie">
        <TabsList className="mb-4">
          <TabsTrigger value="czlonkowie">Członkowie ({czlonkowie.length})</TabsTrigger>
          <TabsTrigger value="kontakty">Kontakty bez konta ({kontakty.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="czlonkowie">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Członek</TableHead>
                    <TableHead>Abonament</TableHead>
                    <TableHead className="hidden md:table-cell">Ważny do</TableHead>
                    <TableHead className="text-right">Prace</TableHead>
                    {widziRozliczenia && <TableHead className="text-right">Rachunek</TableHead>}
                    {widziRozliczenia && <TableHead className="text-right">Do zapłaty</TableHead>}
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {widoczni.map((k) => {
                    const r = rachunki.get(k.id);
                    const otwarta = kartoteka === k.id;
                    return (
                      <React.Fragment key={k.id}>
                        <TableRow>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="size-8">
                                {k.avatar_url && <AvatarImage src={k.avatar_url} alt="" />}
                                <AvatarFallback>{inicjaly(k.imie)}</AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-medium">{k.imie}</div>
                                <div className="text-xs text-muted-foreground">{k.email}</div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{k.abonament || "—"}</TableCell>
                          <TableCell className="hidden md:table-cell">{k.waznosc_abonamentu ? fmtData(k.waznosc_abonamentu) : "—"}</TableCell>
                          <TableCell className="text-right">{r?.prace ?? 0}</TableCell>
                          {widziRozliczenia && (
                            <TableCell className="text-right font-medium">{(r?.suma ?? 0).toFixed(2).replace(".", ",")} zł</TableCell>
                          )}
                          {widziRozliczenia && (
                            <TableCell className="text-right">
                              {(r?.doZaplaty ?? 0) > 0
                                ? <StatusBadge value="do zapłaty" className="font-mono">{r!.doZaplaty.toFixed(2).replace(".", ",")} zł</StatusBadge>
                                : <StatusBadge value="opłacone">opłacone</StatusBadge>}
                            </TableCell>
                          )}
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              {widziRozliczenia && (
                                <>
                                  <Button size="icon" variant="ghost" aria-label="Edytuj abonament" onClick={() => otworzEdycje(k)}><Pencil className="size-4" /></Button>
                                  <Button size="sm" variant="outline" onClick={() => setKartoteka(otwarta ? null : k.id)}>
                                    Kartoteka {otwarta ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                        {otwarta && (
                          <TableRow>
                            <TableCell colSpan={7} className="bg-secondary/40 p-4">
                              <div className="mb-3 flex items-center justify-between">
                                <div className="text-sm font-medium">Kartoteka — pozycje rachunku</div>
                                {(r?.doZaplaty ?? 0) > 0 && (
                                  <Button size="sm" onClick={() => oplacWszystko(k.id)}><CheckCheck className="size-4" /> Oznacz wszystko jako opłacone</Button>
                                )}
                              </div>
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead className="w-10">Opł.</TableHead>
                                    <TableHead>Data</TableHead>
                                    <TableHead>Praca</TableHead>
                                    <TableHead>Opis</TableHead>
                                    <TableHead className="hidden md:table-cell">Ilość</TableHead>
                                    <TableHead className="text-right">Kwota</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {(r?.pozycje ?? []).map((p) => (
                                    <TableRow key={p.id}>
                                      <TableCell><Checkbox checked={p.oplacone} onCheckedChange={() => przelaczOplate(k.id, p)} /></TableCell>
                                      <TableCell className="text-muted-foreground">{p.data.slice(0, 10)}</TableCell>
                                      <TableCell className="font-medium">{p.praca}</TableCell>
                                      <TableCell>{p.opis}</TableCell>
                                      <TableCell className="hidden text-muted-foreground md:table-cell">{p.ilosc}</TableCell>
                                      <TableCell className={`text-right ${p.oplacone ? "text-muted-foreground" : "font-medium"}`}>{p.kwota.toFixed(2).replace(".", ",")} zł</TableCell>
                                    </TableRow>
                                  ))}
                                  {(r?.pozycje ?? []).length === 0 && <TableRow><TableCell colSpan={6} className="py-6 text-center text-muted-foreground">Brak pozycji — członek nie zgłosił jeszcze prac ani wypałów.</TableCell></TableRow>}
                                </TableBody>
                              </Table>
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    );
                  })}
                  {widoczni.length === 0 && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Brak członków.</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="kontakty">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kontakt</TableHead>
                    <TableHead className="hidden md:table-cell">Telefon</TableHead>
                    <TableHead className="hidden lg:table-cell">Komentarz</TableHead>
                    <TableHead className="text-right">Saldo</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {widoczneKontakty.map((k) => (
                    <TableRow key={k.id}>
                      <TableCell>
                        <div className="font-medium">{k.imie}</div>
                        <div className="text-xs text-muted-foreground">{k.email || k.link || "—"}</div>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground md:table-cell">{k.telefon || "—"}</TableCell>
                      <TableCell className="hidden max-w-xs truncate text-muted-foreground lg:table-cell">{k.komentarz || "—"}</TableCell>
                      <TableCell className={`text-right ${k.saldo < 0 ? "font-medium text-red-700" : ""}`}>{k.saldo.toFixed(2).replace(".", ",")} zł</TableCell>
                      <TableCell className="text-right">
                        <Button size="icon" variant="ghost" aria-label="Edytuj" onClick={() => otworzKontakt(k)}><Pencil className="size-4" /></Button>
                        <Button size="icon" variant="ghost" aria-label="Usuń" onClick={() => usunKontakt(k)}><Trash2 className="size-4" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {widoczneKontakty.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5}>
                        <PustyStan
                          ikona={Users}
                          tytul="Brak kontaktów"
                          opis="Klienci bez konta w panelu — zamówienia, zlecenia, vouchery."
                          akcja={<Button size="sm" onClick={() => otworzKontakt(null)}><Plus className="size-4" /> Dodaj kontakt</Button>}
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!edytowany} onOpenChange={(v) => !v && setEdytowany(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Abonament: {edytowany?.imie}</DialogTitle>
            <DialogDescription>Nazwa abonamentu, ważność i saldo (nadpłata dodatnia, dług ujemny).</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="abonament">Abonament</Label>
              <Input id="abonament" placeholder="np. Open 8h / msc" value={formEdycji.abonament} onChange={(e) => setFormEdycji({ ...formEdycji, abonament: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="waznosc">Ważny do</Label>
                <Input id="waznosc" type="date" value={formEdycji.waznosc} onChange={(e) => setFormEdycji({ ...formEdycji, waznosc: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="saldo">Saldo (zł)</Label>
                <Input id="saldo" type="number" step="0.01" value={formEdycji.saldo} onChange={(e) => setFormEdycji({ ...formEdycji, saldo: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEdytowany(null)}>Anuluj</Button>
            <Button onClick={zapiszEdycje}>Zapisz</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={kontaktOpen} onOpenChange={setKontaktOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{edytowanyKontakt ? "Edytuj kontakt" : "Nowy kontakt"}</DialogTitle>
            <DialogDescription>Klient bez konta w panelu — zamówienia, zlecenia, vouchery.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="kimie">Imię i nazwisko</Label>
              <Input id="kimie" value={formKontaktu.imie} onChange={(e) => setFormKontaktu({ ...formKontaktu, imie: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="kemail">E-mail</Label>
                <Input id="kemail" value={formKontaktu.email} onChange={(e) => setFormKontaktu({ ...formKontaktu, email: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="ktel">Telefon</Label>
                <Input id="ktel" value={formKontaktu.telefon} onChange={(e) => setFormKontaktu({ ...formKontaktu, telefon: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="klink">Link (IG, strona)</Label>
                <Input id="klink" value={formKontaktu.link} onChange={(e) => setFormKontaktu({ ...formKontaktu, link: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="ksaldo">Saldo (zł)</Label>
                <Input id="ksaldo" type="number" step="0.01" value={formKontaktu.saldo} onChange={(e) => setFormKontaktu({ ...formKontaktu, saldo: e.target.value })} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="kkom">Komentarz</Label>
              <Input id="kkom" placeholder="np. zamówiła 6 kubków na grudzień" value={formKontaktu.komentarz} onChange={(e) => setFormKontaktu({ ...formKontaktu, komentarz: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setKontaktOpen(false)}>Anuluj</Button>
            <Button onClick={zapiszKontakt}>{edytowanyKontakt ? "Zapisz" : "Dodaj"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {dialogPotwierdzenia}
    </>
  );
}
