"use client";

import { useCallback, useEffect, useState } from "react";
import { Heart, MessageCircle, Upload, ShoppingBag, Trash2, Images } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { SkeletonKart } from "@/components/wczytywanie";
import { PustyStan } from "@/components/pusty-stan";
import { usePotwierdz } from "@/components/potwierdz";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { wgrajZdjecie } from "@/lib/storage";
import type { PracaGalerii, Reakcja } from "@/lib/types";

type Wpis = PracaGalerii & { profile: { imie: string } | null };

const KOLORY = [
  "oklch(0.65 0.12 40)",
  "oklch(0.7 0.1 80)",
  "oklch(0.6 0.1 150)",
  "oklch(0.6 0.1 230)",
  "oklch(0.55 0.12 300)",
  "oklch(0.45 0.05 50)",
];

export default function Galeria() {
  const { profil } = useAuth();
  const { potwierdz, dialogPotwierdzenia } = usePotwierdz();
  const [wpisy, setWpisy] = useState<Wpis[]>([]);
  const [reakcje, setReakcje] = useState<Reakcja[]>([]);
  const [laduje, setLaduje] = useState(true);
  const [blad, setBlad] = useState("");

  const [openNowa, setOpenNowa] = useState(false);
  const [nowa, setNowa] = useState({ tytul: "", kolor: KOLORY[0], naSprzedaz: false, cena: "80" });
  const [foto, setFoto] = useState({ url: "", wgrywa: false, blad: "" });

  async function wybierzFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !profil) return;
    setFoto({ url: "", wgrywa: true, blad: "" });
    try {
      const url = await wgrajZdjecie(file, profil.id);
      setFoto({ url, wgrywa: false, blad: "" });
    } catch (err) {
      setFoto({ url: "", wgrywa: false, blad: err instanceof Error ? err.message : String(err) });
    }
  }
  const [komentarzeDla, setKomentarzeDla] = useState<Wpis | null>(null);
  const [nowyKomentarz, setNowyKomentarz] = useState("");

  const [autorzy, setAutorzy] = useState<Record<string, { imie: string; avatar_url: string | null }>>({});

  const wczytaj = useCallback(async () => {
    const [ga, re, pp] = await Promise.all([
      supabase.from("galeria").select("*, profile(imie)").order("id", { ascending: false }),
      supabase.from("reakcje").select("*"),
      supabase.from("profile_public").select("id, imie, avatar_url"),
    ]);
    setWpisy((ga.data as Wpis[]) ?? []);
    setReakcje((re.data as Reakcja[]) ?? []);
    setAutorzy(
      Object.fromEntries(
        (((pp.data as { id: string; imie: string; avatar_url: string | null }[]) ?? [])).map((p) => [
          p.id,
          { imie: p.imie, avatar_url: p.avatar_url },
        ])
      )
    );
    setLaduje(false);
  }, []);

  useEffect(() => {
    wczytaj();
  }, [wczytaj]);

  const lajki = (g: Wpis) => reakcje.filter((r) => r.galeria_id === g.id && r.typ === "lajk");
  const komentarze = (g: Wpis) => reakcje.filter((r) => r.galeria_id === g.id && r.typ === "komentarz").sort((a, b) => a.id - b.id);
  const mojLajk = (g: Wpis) => lajki(g).find((r) => r.autor_id === profil?.id);

  async function przelaczLajk(g: Wpis) {
    if (!profil) return;
    const moj = mojLajk(g);
    if (moj) {
      setReakcje((r) => r.filter((x) => x.id !== moj.id));
      await supabase.from("reakcje").delete().eq("id", moj.id);
    } else {
      const { data, error } = await supabase.from("reakcje").insert({ galeria_id: g.id, autor_id: profil.id, typ: "lajk", tresc: "" }).select().single();
      if (!error && data) setReakcje((r) => [...r, data as Reakcja]);
    }
  }

  async function dodajKomentarz() {
    if (!profil || !komentarzeDla || !nowyKomentarz.trim()) return;
    const { data, error } = await supabase
      .from("reakcje")
      .insert({ galeria_id: komentarzeDla.id, autor_id: profil.id, typ: "komentarz", tresc: nowyKomentarz.trim() })
      .select()
      .single();
    if (error) {
      setBlad(`Nie udało się dodać komentarza: ${error.message}`);
      return;
    }
    if (data) setReakcje((r) => [...r, data as Reakcja]);
    setNowyKomentarz("");
  }

  async function opublikuj() {
    if (!profil || !nowa.tytul.trim()) return;
    setBlad("");
    const { error } = await supabase.from("galeria").insert({
      autor_id: profil.id,
      tytul: nowa.tytul.trim(),
      kolor: nowa.kolor,
      foto_url: foto.url || null,
      na_sprzedaz: nowa.naSprzedaz,
      cena: nowa.naSprzedaz ? Number(nowa.cena) || 0 : 0,
    });
    if (error) {
      setBlad(`Nie udało się opublikować: ${error.message}`);
      return;
    }
    setOpenNowa(false);
    setNowa({ tytul: "", kolor: KOLORY[0], naSprzedaz: false, cena: "80" });
    setFoto({ url: "", wgrywa: false, blad: "" });
    await wczytaj();
  }

  async function usun(g: Wpis) {
    if (!(await potwierdz({ tytul: `Usunąć „${g.tytul}” z galerii?`, opis: "Tego nie da się cofnąć." }))) return;
    const { error } = await supabase.from("galeria").delete().eq("id", g.id);
    if (error) setBlad(`Nie udało się usunąć: ${error.message}`);
    await wczytaj();
  }

  const siatka = (rows: Wpis[]) => (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {rows.map((g) => {
        const liked = !!mojLajk(g);
        const kom = komentarze(g);
        return (
          <Card key={g.id} className="overflow-hidden pt-0">
            {g.foto_url ? (
              <img src={g.foto_url} alt={g.tytul} className="aspect-square w-full object-cover" />
            ) : (
              <div className="aspect-square" style={{ background: `radial-gradient(circle at 35% 30%, white 0%, transparent 45%), ${g.kolor}` }} />
            )}
            <CardContent>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">{g.tytul}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Avatar size="sm">
                      {(autorzy[g.autor_id]?.avatar_url ?? (g.autor_id === profil?.id ? profil?.avatar_url : null)) && (
                        <AvatarImage
                          src={(autorzy[g.autor_id]?.avatar_url ?? profil?.avatar_url) as string}
                          alt=""
                        />
                      )}
                      <AvatarFallback className="text-[10px]">
                        {(autorzy[g.autor_id]?.imie ?? g.profile?.imie ?? "?").slice(0, 1).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span>{g.autor_id === profil?.id ? "Ty" : autorzy[g.autor_id]?.imie ?? g.profile?.imie ?? "Członkini pracowni"}</span>
                  </div>
                </div>
                {g.na_sprzedaz && <Badge variant="secondary">{g.cena} zł</Badge>}
              </div>
              <div className="mt-3 flex items-center gap-1">
                <Button size="sm" variant="ghost" onClick={() => przelaczLajk(g)}>
                  <Heart className={liked ? "size-4 fill-red-500 text-red-500" : "size-4"} /> {lajki(g).length}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setKomentarzeDla(g)}><MessageCircle className="size-4" /> {kom.length}</Button>
                {g.na_sprzedaz && g.autor_id !== profil?.id && <Button size="sm" variant="outline" className="ml-auto"><ShoppingBag className="size-4" /> Kup</Button>}
                {g.autor_id === profil?.id && <Button size="sm" variant="ghost" className="ml-auto" aria-label="Usuń" onClick={() => usun(g)}><Trash2 className="size-4" /></Button>}
              </div>
            </CardContent>
          </Card>
        );
      })}
      {rows.length === 0 && (
        <div className="col-span-full">
          <PustyStan ikona={Images} tytul="Galeria czeka na pierwszą pracę" opis="Opublikuj gotową pracę i pokaż ją całej pracowni." />
        </div>
      )}
    </div>
  );

  if (laduje) {
    return <SkeletonKart ile={6} />;
  }

  return (
    <>
      <PageHeader
        title="Galeria i outlet"
        description="Prace członków pracowni. Odwdzięcz się — kup czyjś kubek."
        action={
          <Dialog open={openNowa} onOpenChange={(v) => { setOpenNowa(v); if (!v) setFoto({ url: "", wgrywa: false, blad: "" }); }}>
            <DialogTrigger render={<Button />}><Upload className="size-4" /> Opublikuj pracę</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Opublikuj pracę</DialogTitle>
                <DialogDescription>Pokaż gotową pracę całej pracowni. Możesz od razu wystawić ją na sprzedaż w outlecie.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4">
                <div className="grid gap-2"><Label htmlFor="gt">Tytuł</Label><Input id="gt" value={nowa.tytul} onChange={(e) => setNowa({ ...nowa, tytul: e.target.value })} placeholder="np. Kubek z uchem-listkiem" /></div>
                <div className="grid gap-2">
                  <Label htmlFor="gf">Zdjęcie pracy (opcjonalnie)</Label>
                  <Input id="gf" type="file" accept="image/*" capture="environment" disabled={foto.wgrywa} onChange={wybierzFoto} />
                  {foto.wgrywa && <p className="text-xs text-muted-foreground">Wgrywanie…</p>}
                  {foto.blad && <p className="text-xs font-medium text-red-700 dark:text-red-400">{foto.blad}</p>}
                  {foto.url && <img src={foto.url} alt="Podgląd zdjęcia" className="h-20 w-20 rounded object-cover" />}
                </div>
                <div className="grid gap-2">
                  <Label>Kolor kafelka (gdy bez zdjęcia)</Label>
                  <div className="flex gap-2">
                    {KOLORY.map((k) => (
                      <button key={k} type="button" aria-label={`Kolor ${k}`} className={`size-9 rounded-full border-2 ${nowa.kolor === k ? "border-foreground" : "border-transparent"}`} style={{ background: k }} onClick={() => setNowa({ ...nowa, kolor: k })} />
                    ))}
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm"><Checkbox checked={nowa.naSprzedaz} onCheckedChange={(v) => setNowa({ ...nowa, naSprzedaz: !!v })} /> Wystaw na sprzedaż w outlecie</label>
                {nowa.naSprzedaz && <div className="grid gap-2"><Label htmlFor="gc">Cena (zł)</Label><Input id="gc" type="number" value={nowa.cena} onChange={(e) => setNowa({ ...nowa, cena: e.target.value })} /></div>}
              </div>
              <DialogFooter><Button variant="outline" onClick={() => setOpenNowa(false)}>Anuluj</Button><Button disabled={!nowa.tytul.trim()} onClick={opublikuj}>Opublikuj</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />
      {blad && <p className="mb-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-400">{blad}</p>}
      <Tabs defaultValue="feed">
        <TabsList className="mb-4">
          <TabsTrigger value="feed">Feed pracowni</TabsTrigger>
          <TabsTrigger value="outlet">Outlet</TabsTrigger>
          <TabsTrigger value="moje">Moje</TabsTrigger>
        </TabsList>
        <TabsContent value="feed">{siatka(wpisy)}</TabsContent>
        <TabsContent value="outlet">{siatka(wpisy.filter((g) => g.na_sprzedaz))}</TabsContent>
        <TabsContent value="moje">{siatka(wpisy.filter((g) => g.autor_id === profil?.id))}</TabsContent>
      </Tabs>

      <Dialog open={!!komentarzeDla} onOpenChange={(v) => !v && setKomentarzeDla(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Komentarze — {komentarzeDla?.tytul}</DialogTitle>
          </DialogHeader>
          <div className="max-h-64 space-y-3 overflow-y-auto">
            {komentarzeDla && komentarze(komentarzeDla).map((k) => (
              <div key={k.id} className="rounded-lg bg-secondary px-3 py-2 text-sm">
                <span className="mr-2 font-medium">{k.autor_id === profil?.id ? "Ty" : autorzy[k.autor_id]?.imie ?? "Członkini"}</span>
                {k.tresc}
              </div>
            ))}
            {komentarzeDla && komentarze(komentarzeDla).length === 0 && <p className="text-sm text-muted-foreground">Jeszcze nikt nie skomentował — bądź pierwsza!</p>}
          </div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); dodajKomentarz(); }}>
            <Input placeholder="Napisz komentarz…" value={nowyKomentarz} onChange={(e) => setNowyKomentarz(e.target.value)} />
            <Button type="submit" disabled={!nowyKomentarz.trim()}>Dodaj</Button>
          </form>
        </DialogContent>
      </Dialog>
      {dialogPotwierdzenia}
    </>
  );
}
