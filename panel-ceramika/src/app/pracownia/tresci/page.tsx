"use client";

import { useEffect, useState } from "react";
import { Plus, FileText, PlayCircle, HelpCircle, GraduationCap, Pencil, Trash2, BookOpen } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/lib/supabase";
import type { Pytanie, Tresc } from "@/lib/types";

const ikony = { instrukcja: FileText, tutorial: PlayCircle, faq: HelpCircle, kurs: GraduationCap } as const;
type PytanieZAutorem = Pytanie & { profile: { imie: string } | null };

const pustyForm = { typ: "instrukcja" as Tresc["typ"], tytul: "", opis: "", body: "" };

function fmtData(d: string) {
  return new Date(d).toLocaleDateString("pl-PL", { day: "numeric", month: "short" });
}

export default function Tresci() {
  const { profil } = useAuth();
  const moze = maUprawnienie(profil, "tresci");
  const { potwierdz, dialogPotwierdzenia } = usePotwierdz();
  const pokaz = useToast();
  const [loading, setLoading] = useState(true);
  const [tresci, setTresci] = useState<Tresc[]>([]);
  const [pytania, setPytania] = useState<PytanieZAutorem[]>([]);
  const [open, setOpen] = useState(false);
  const [edytowana, setEdytowana] = useState<Tresc | null>(null);
  const [form, setForm] = useState(pustyForm);
  const [odpowiedzi, setOdpowiedzi] = useState<Record<number, string>>({});

  async function wczytaj() {
    const [t, p] = await Promise.all([
      supabase.from("tresci").select("*").order("tytul"),
      supabase.from("pytania").select("*, profile(imie)").order("created_at", { ascending: false }),
    ]);
    setTresci(t.data ?? []);
    setPytania((p.data as PytanieZAutorem[]) ?? []);
    setLoading(false);
  }
  useEffect(() => { wczytaj(); }, []);

  function otworz(t: Tresc | null) {
    setEdytowana(t);
    setForm(t ? { typ: t.typ, tytul: t.tytul, opis: t.opis, body: t.body } : pustyForm);
    setOpen(true);
  }
  async function zapisz() {
    if (!form.tytul.trim()) return;
    const rekord = { typ: form.typ, tytul: form.tytul.trim(), opis: form.opis, body: form.body };
    if (edytowana) await supabase.from("tresci").update(rekord).eq("id", edytowana.id);
    else await supabase.from("tresci").insert(rekord);
    setOpen(false);
    pokaz("Zapisano");
    wczytaj();
  }
  async function usun(t: Tresc) {
    if (!(await potwierdz({ tytul: `Usunąć treść „${t.tytul}"?` }))) return;
    await supabase.from("tresci").delete().eq("id", t.id);
    wczytaj();
  }

  async function odpowiedz(p: PytanieZAutorem, doFaq: boolean) {
    const tekst = (odpowiedzi[p.id] ?? "").trim();
    if (!tekst) return;
    await supabase.from("pytania").update({ odpowiedz: tekst, status: "odpowiedziane" }).eq("id", p.id);
    if (doFaq) {
      await supabase.from("tresci").insert({ typ: "faq", tytul: p.tresc, opis: tekst.slice(0, 120), body: tekst });
    }
    setOdpowiedzi((o) => ({ ...o, [p.id]: "" }));
    pokaz("Zapisano");
    wczytaj();
  }

  if (loading) return <SkeletonTabeli wiersze={4} />;

  const otwarte = pytania.filter((p) => p.status === "otwarte");
  const odpowiedziane = pytania.filter((p) => p.status === "odpowiedziane");

  return (
    <>
      <PageHeader
        title="Treści pracowni"
        description="Instrukcje, tutoriale, kursy i FAQ. To z tego buddy odpowiada członkom."
        action={moze ? <Button onClick={() => otworz(null)}><Plus className="size-4" /> Nowa treść</Button> : <span className="text-xs text-muted-foreground">Podgląd, edycję włącza właściciel w zakładce Zespół</span>}
      />
      <Tabs defaultValue="tresci">
        <TabsList className="mb-4">
          <TabsTrigger value="tresci">Baza wiedzy ({tresci.length})</TabsTrigger>
          <TabsTrigger value="pytania">Pytania bez odpowiedzi ({otwarte.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="tresci">
          <div className="grid gap-4 md:grid-cols-2">
            {tresci.map((t) => {
              const Icon = ikony[t.typ];
              return (
                <Card key={t.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Icon className="size-4 text-muted-foreground" />
                        <Badge variant="secondary">{t.typ}</Badge>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="ghost" aria-label="Edytuj" onClick={() => otworz(t)}><Pencil className="size-4" /></Button>
                        <Button size="icon" variant="ghost" aria-label="Usuń" onClick={() => usun(t)}><Trash2 className="size-4" /></Button>
                      </div>
                    </div>
                    <CardTitle className="text-base">{t.tytul}</CardTitle>
                    <CardDescription>{t.opis}</CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
            {tresci.length === 0 && (
              <div className="md:col-span-2">
                <PustyStan
                  ikona={BookOpen}
                  tytul="Brak treści"
                  opis="Instrukcje, tutoriale, kursy i FAQ. Dodaj pierwszą treść dla członków."
                  akcja={moze ? <Button size="sm" onClick={() => otworz(null)}><Plus className="size-4" /> Nowa treść</Button> : undefined}
                />
              </div>
            )}
          </div>
        </TabsContent>
        <TabsContent value="pytania">
          <div className="grid gap-4 md:grid-cols-2">
            {otwarte.map((p) => (
              <Card key={p.id}>
                <CardHeader>
                  <CardTitle className="text-base">„{p.tresc}”</CardTitle>
                  <CardDescription>{p.profile?.imie ?? "gość"} · {fmtData(p.created_at)} · buddy nie znalazł odpowiedzi w bazie</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Textarea
                    placeholder="Odpowiedz raz, a odpowiedź trafi do bazy i buddy następnym razem odpowie sam."
                    value={odpowiedzi[p.id] ?? ""}
                    onChange={(e) => setOdpowiedzi((o) => ({ ...o, [p.id]: e.target.value }))}
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => odpowiedz(p, true)}>Odpowiedz i zapisz w FAQ</Button>
                    <Button size="sm" variant="ghost" onClick={() => odpowiedz(p, false)}>Tylko odpowiedz</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {otwarte.length === 0 && <p className="text-muted-foreground">Brak otwartych pytań. 🎉</p>}
          </div>
          {odpowiedziane.length > 0 && (
            <div className="mt-8">
              <h3 className="mb-3 text-sm font-medium text-muted-foreground">Odpowiedziane ({odpowiedziane.length})</h3>
              <div className="grid gap-4 md:grid-cols-2">
                {odpowiedziane.map((p) => (
                  <Card key={p.id}>
                    <CardHeader>
                      <CardTitle className="text-base">„{p.tresc}”</CardTitle>
                      <CardDescription>{p.profile?.imie ?? "gość"} · {fmtData(p.created_at)}</CardDescription>
                    </CardHeader>
                    <CardContent><p className="text-sm">{p.odpowiedz}</p></CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{edytowana ? "Edytuj treść" : "Nowa treść"}</DialogTitle>
            <DialogDescription>Instrukcja, tutorial, FAQ albo kurs. Widoczne dla członków w wiki.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Typ</Label>
                <Select value={form.typ} onValueChange={(v) => setForm({ ...form, typ: ((v as string) ?? "instrukcja") as Tresc["typ"] })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="instrukcja">instrukcja</SelectItem>
                    <SelectItem value="tutorial">tutorial</SelectItem>
                    <SelectItem value="faq">FAQ</SelectItem>
                    <SelectItem value="kurs">kurs</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="ttytul">Tytuł</Label>
                <Input id="ttytul" value={form.tytul} onChange={(e) => setForm({ ...form, tytul: e.target.value })} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="topis">Krótki opis</Label>
              <Input id="topis" value={form.opis} onChange={(e) => setForm({ ...form, opis: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="tbody">Treść</Label>
              <Textarea id="tbody" rows={8} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Anuluj</Button>
            <Button onClick={zapisz}>{edytowana ? "Zapisz" : "Dodaj"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {dialogPotwierdzenia}
    </>
  );
}
