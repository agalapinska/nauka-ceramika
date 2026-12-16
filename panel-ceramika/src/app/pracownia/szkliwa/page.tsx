"use client";

import { useEffect, useState } from "react";
import { Search, Plus, Pencil, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { SkeletonKart } from "@/components/wczytywanie";
import { usePotwierdz } from "@/components/potwierdz";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/lib/supabase";
import { wgrajZdjecie } from "@/lib/storage";
import { useAuth } from "@/lib/auth";
import type { WpisBiblioteki } from "@/lib/types";

const pustyForm = { szkliwo: "", glina: "", stozek: "6", kolor: "oklch(0.75 0.08 180)", uwagi: "", fotoUrl: "" };

export default function Szkliwa() {
  const { profil } = useAuth();
  const { potwierdz, dialogPotwierdzenia } = usePotwierdz();
  const [loading, setLoading] = useState(true);
  const [wpisy, setWpisy] = useState<WpisBiblioteki[]>([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [edytowany, setEdytowany] = useState<WpisBiblioteki | null>(null);
  const [form, setForm] = useState(pustyForm);
  const [wgrywa, setWgrywa] = useState(false);
  const [fotoBlad, setFotoBlad] = useState("");

  async function wybierzZdjecie(file: File | undefined) {
    if (!file || !profil) return;
    setFotoBlad("");
    setWgrywa(true);
    try {
      const url = await wgrajZdjecie(file, profil.id);
      setForm((f) => ({ ...f, fotoUrl: url }));
    } catch (e) {
      setFotoBlad(e instanceof Error ? e.message : String(e));
    } finally {
      setWgrywa(false);
    }
  }

  async function wczytaj() {
    const { data } = await supabase.from("biblioteka_szkliw").select("*").order("szkliwo");
    setWpisy(data ?? []);
    setLoading(false);
  }
  useEffect(() => { wczytaj(); }, []);

  function otworz(w: WpisBiblioteki | null) {
    setEdytowany(w);
    setFotoBlad("");
    setForm(w ? { szkliwo: w.szkliwo, glina: w.glina, stozek: w.stozek, kolor: w.kolor, uwagi: w.uwagi, fotoUrl: w.foto_url ?? "" } : pustyForm);
    setOpen(true);
  }
  async function zapisz() {
    if (!form.szkliwo.trim() || !form.glina.trim()) return;
    const rekord = { szkliwo: form.szkliwo.trim(), glina: form.glina.trim(), stozek: form.stozek, kolor: form.kolor, uwagi: form.uwagi, foto_url: form.fotoUrl || null };
    if (edytowany) await supabase.from("biblioteka_szkliw").update(rekord).eq("id", edytowany.id);
    else await supabase.from("biblioteka_szkliw").insert(rekord);
    setOpen(false);
    wczytaj();
  }
  async function usun(w: WpisBiblioteki) {
    if (!(await potwierdz({ tytul: `Usunąć wpis „${w.szkliwo} na ${w.glina}"?` }))) return;
    await supabase.from("biblioteka_szkliw").delete().eq("id", w.id);
    wczytaj();
  }

  if (loading) return <SkeletonKart ile={6} />;

  const rows = wpisy.filter((b) => `${b.szkliwo} ${b.glina}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader
        title="Biblioteka szkliw"
        description="Jak wygląda szkliwo X na glinie Y — wyniki z wypałów."
        action={<Button onClick={() => otworz(null)}><Plus className="size-4" /> Dodaj wpis</Button>}
      />
      <div className="relative mb-6 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-9" placeholder="np. celadon porcelana" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((b) => (
          <Card key={b.id} className="overflow-hidden pt-0">
            {b.foto_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.foto_url} alt={`${b.szkliwo} na ${b.glina}`} className="aspect-[4/3] w-full object-cover" style={{ background: b.kolor }} />
            ) : (
              <div className="aspect-[4/3]" style={{ background: `radial-gradient(circle at 30% 30%, white 0%, transparent 40%), ${b.kolor}` }} />
            )}
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="font-semibold">{b.szkliwo}</div>
                <div className="flex items-center gap-1">
                  <Badge variant="outline">stożek {b.stozek}</Badge>
                  <Button size="icon" variant="ghost" aria-label="Edytuj" onClick={() => otworz(b)}><Pencil className="size-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label="Usuń" onClick={() => usun(b)}><Trash2 className="size-4" /></Button>
                </div>
              </div>
              <div className="text-sm text-muted-foreground">na {b.glina}</div>
              <p className="mt-2 text-sm">{b.uwagi}</p>
            </CardContent>
          </Card>
        ))}
        {rows.length === 0 && <p className="text-muted-foreground">{q ? `Brak wpisów dla „${q}".` : "Biblioteka pusta — dodaj pierwszy wpis."}</p>}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{edytowany ? "Edytuj wpis" : "Nowy wpis"}</DialogTitle>
            <DialogDescription>Połączenie szkliwa z gliną, stożek i uwagi z wypału.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="szkliwo">Szkliwo</Label>
                <Input id="szkliwo" placeholder="np. Celadon" value={form.szkliwo} onChange={(e) => setForm({ ...form, szkliwo: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="glina">Glina</Label>
                <Input id="glina" placeholder="np. porcelana" value={form.glina} onChange={(e) => setForm({ ...form, glina: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="stozek">Stożek</Label>
                <Input id="stozek" placeholder="np. 6" value={form.stozek} onChange={(e) => setForm({ ...form, stozek: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="kolor">Kolor (oklch / hex)</Label>
                <Input id="kolor" placeholder="np. #7fb8a4 lub oklch(0.75 0.08 180)" value={form.kolor} onChange={(e) => setForm({ ...form, kolor: e.target.value })} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="uwagi">Uwagi</Label>
              <Textarea id="uwagi" placeholder="np. ładnie spływa na krawędziach, 2 warstwy" value={form.uwagi} onChange={(e) => setForm({ ...form, uwagi: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="foto">Zdjęcie próbki (opcjonalnie)</Label>
              <Input id="foto" type="file" accept="image/*" disabled={wgrywa} onChange={(e) => wybierzZdjecie(e.target.files?.[0])} />
              {wgrywa && <p className="text-sm text-muted-foreground">Wgrywanie…</p>}
              {fotoBlad && <p className="text-sm font-medium text-red-700">{fotoBlad}</p>}
              {form.fotoUrl && !wgrywa && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.fotoUrl} alt="Podgląd zdjęcia" className="h-24 w-32 rounded-md object-cover" />
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Anuluj</Button>
            <Button onClick={zapisz} disabled={wgrywa}>{edytowany ? "Zapisz" : "Dodaj"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {dialogPotwierdzenia}
    </>
  );
}
