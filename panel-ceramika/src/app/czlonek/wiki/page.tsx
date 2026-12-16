"use client";

import { useEffect, useState } from "react";
import { Search, Calculator, BookOpen } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { SkeletonTabeli } from "@/components/wczytywanie";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/lib/supabase";
import type { Tresc } from "@/lib/types";

const skurcze: Record<string, number> = { "Kamionka biała": 12, "Kamionka czerwona": 11, "Porcelana": 14 };
const DZIALY: { typ: Tresc["typ"]; nazwa: string }[] = [
  { typ: "instrukcja", nazwa: "Instrukcje pracowni" },
  { typ: "tutorial", nazwa: "Tutoriale" },
  { typ: "faq", nazwa: "FAQ" },
  { typ: "kurs", nazwa: "Materiały kursowe" },
];

export default function Wiki() {
  const [tresci, setTresci] = useState<Tresc[]>([]);
  const [laduje, setLaduje] = useState(true);
  const [q, setQ] = useState("");
  const [otwarte, setOtwarte] = useState<number | null>(null);
  const [wymiar, setWymiar] = useState("10");
  const [glina, setGlina] = useState("Kamionka biała");

  useEffect(() => {
    supabase.from("tresci").select("*").order("id").then(({ data }) => {
      setTresci((data as Tresc[]) ?? []);
      setLaduje(false);
    });
  }, []);

  const rows = tresci.filter((t) => `${t.typ} ${t.tytul} ${t.opis} ${t.body}`.toLowerCase().includes(q.toLowerCase()));
  const poWypale = (Number(wymiar) * (1 - skurcze[glina] / 100)).toFixed(1);

  return (
    <>
      <PageHeader title="Wiki" description="Przepisy, zasady wypału, techniki i kalkulatory — treści Twojej pracowni." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Szukaj w wiki…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {laduje && <SkeletonTabeli wiersze={5} />}
          {!laduje && rows.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nic nie znalazłam. Zapytaj Buddy’ego — przekaże pytanie pracowni.</p>}
          <div className="space-y-6">
            {DZIALY.map((d) => {
              const wDziale = rows.filter((t) => t.typ === d.typ);
              if (wDziale.length === 0) return null;
              return (
                <div key={d.typ}>
                  <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground"><BookOpen className="size-4" /> {d.nazwa}</h2>
                  <div className="space-y-3">
                    {wDziale.map((w) => (
                      <Card key={w.id} className="cursor-pointer transition-colors hover:bg-accent/40" onClick={() => setOtwarte(otwarte === w.id ? null : w.id)}>
                        <CardHeader>
                          <Badge variant="outline" className="w-fit">{d.nazwa}</Badge>
                          <CardTitle className="text-base">{w.tytul}</CardTitle>
                          <CardDescription>{w.opis}</CardDescription>
                        </CardHeader>
                        {otwarte === w.id && w.body && (
                          <CardContent className="whitespace-pre-wrap border-t pt-4 text-sm">{w.body}</CardContent>
                        )}
                      </Card>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><Calculator className="size-4" /> Kalkulator skurczu</CardTitle>
            <CardDescription>Ile będzie miała praca po wypale?</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="wymiar">Wymiar surowy (cm)</Label>
              <Input id="wymiar" type="number" value={wymiar} onChange={(e) => setWymiar(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Glina</Label>
              <Select value={glina} onValueChange={(v) => setGlina(v ?? glina)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.keys(skurcze).map((g) => <SelectItem key={g} value={g}>{g} ({skurcze[g]}%)</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-lg bg-secondary p-4 text-center">
              <div className="text-xs text-muted-foreground">Po wypale</div>
              <div className="text-3xl font-semibold">{poWypale} cm</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
