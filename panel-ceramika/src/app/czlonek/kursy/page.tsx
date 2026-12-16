"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, Trophy, Lock, ChevronDown, ChevronUp } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import type { Kurs, Odznaka, PostepKursu } from "@/lib/types";

const WSZYSTKIE_ODZNAKI = ["Pierwszy wypał", "Kubek mistrza", "Szkliwiarz", "Talerzysta", "Pomocna dłoń"];

export default function Kursy() {
  const { profil } = useAuth();
  const [kursy, setKursy] = useState<Kurs[]>([]);
  const [postep, setPostep] = useState<Record<number, number[]>>({});
  const [odznaki, setOdznaki] = useState<Odznaka[]>([]);
  const [otwarty, setOtwarty] = useState<number | null>(null);
  const [laduje, setLaduje] = useState(true);

  const wczytaj = useCallback(async () => {
    if (!profil) return;
    const [ku, po, od] = await Promise.all([
      supabase.from("kursy").select("*").order("id"),
      supabase.from("postep_kursu").select("*").eq("czlonek_id", profil.id),
      supabase.from("odznaki_czlonka").select("*").eq("czlonek_id", profil.id),
    ]);
    setKursy((ku.data as Kurs[]) ?? []);
    const mapa: Record<number, number[]> = {};
    for (const p of (po.data as PostepKursu[]) ?? []) mapa[p.kurs_id] = p.ukonczone;
    setPostep(mapa);
    setOdznaki((od.data as Odznaka[]) ?? []);
    setLaduje(false);
  }, [profil]);

  useEffect(() => {
    wczytaj();
  }, [wczytaj]);

  const ukonczone = (k: Kurs) => postep[k.id]?.length ?? 0;
  const punkty = kursy.reduce((s, k) => s + (k.lekcje.length ? Math.floor((ukonczone(k) / k.lekcje.length) * k.punkty) : 0), 0);
  const ukonczoneKursy = kursy.filter((k) => k.lekcje.length > 0 && ukonczone(k) === k.lekcje.length).length;

  async function przelaczLekcje(k: Kurs, idx: number) {
    if (!profil) return;
    const stare = postep[k.id] ?? [];
    const nowe = stare.includes(idx) ? stare.filter((i) => i !== idx) : [...stare, idx].sort((a, b) => a - b);
    setPostep((p) => ({ ...p, [k.id]: nowe }));
    await supabase.from("postep_kursu").upsert({ czlonek_id: profil.id, kurs_id: k.id, ukonczone: nowe });
  }

  if (laduje) {
    return <p className="py-12 text-center text-sm text-muted-foreground">Ładowanie kursów…</p>;
  }

  return (
    <>
      <PageHeader title="Kursy na konkretną rzecz" description="Krok po kroku — od pomysłu do gotowego przedmiotu. Postęp zapisuje się na Twoim koncie." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2"><CardDescription>Punkty</CardDescription></CardHeader>
          <CardContent className="flex items-center gap-2 text-2xl font-semibold"><Trophy className="size-5 text-amber-500" /> {punkty}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardDescription>Ukończone kursy</CardDescription></CardHeader>
          <CardContent className="text-2xl font-semibold">{ukonczoneKursy} / {kursy.length}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardDescription>Odznaki</CardDescription></CardHeader>
          <CardContent className="text-2xl font-semibold">{odznaki.length} <span className="text-sm font-normal text-muted-foreground">/ {WSZYSTKIE_ODZNAKI.length}</span></CardContent>
        </Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {kursy.map((k) => {
            const u = ukonczone(k);
            const pct = k.lekcje.length ? Math.round((u / k.lekcje.length) * 100) : 0;
            const open = otwarty === k.id;
            return (
              <Card key={k.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-4">
                  <div>
                    <CardTitle className="text-base">{k.tytul}</CardTitle>
                    <CardDescription>{k.opis}</CardDescription>
                  </div>
                  <Badge variant="secondary">{k.punkty} pkt</Badge>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <Progress value={pct} />
                      <p className="mt-1 text-xs text-muted-foreground">{u} z {k.lekcje.length} lekcji</p>
                    </div>
                    <Button size="sm" variant={pct === 100 ? "outline" : "default"} onClick={() => setOtwarty(open ? null : k.id)}>
                      {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                      {pct === 100 ? "Powtórz" : pct === 0 ? "Zacznij" : "Kontynuuj"}
                    </Button>
                  </div>
                  {open && (
                    <div className="space-y-1.5 border-t pt-3">
                      {k.lekcje.map((l, i) => (
                        <label key={i} className="flex items-center gap-2 text-sm">
                          <Checkbox checked={(postep[k.id] ?? []).includes(i)} onCheckedChange={() => przelaczLekcje(k, i)} />
                          <span className={(postep[k.id] ?? []).includes(i) ? "text-muted-foreground line-through" : ""}>{i + 1}. {l}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
          <Card className="border-dashed">
            <CardHeader>
              <CardTitle className="text-base">Lepię w domu? Pakiet startowy</CardTitle>
              <CardDescription>Zestaw DIY + zniżka na wypał w pracowni + dostęp do kursu „Zrób kubek”.</CardDescription>
            </CardHeader>
            <CardContent><Button variant="secondary">Zobacz pakiet — 149 zł</Button></CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><Award className="size-4" /> Odznaki</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            {WSZYSTKIE_ODZNAKI.map((nazwa) => {
              const zdobyta = odznaki.some((o) => o.nazwa === nazwa);
              return (
                <div key={nazwa} className={`flex flex-col items-center gap-2 rounded-lg border p-3 text-center text-xs ${zdobyta ? "bg-secondary" : "opacity-50"}`}>
                  <div className={`flex size-10 items-center justify-center rounded-full ${zdobyta ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                    {zdobyta ? <Award className="size-5" /> : <Lock className="size-4" />}
                  </div>
                  {nazwa}
                </div>
              );
            })}
            {odznaki.filter((o) => !WSZYSTKIE_ODZNAKI.includes(o.nazwa)).map((o) => (
              <div key={o.nazwa} className="flex flex-col items-center gap-2 rounded-lg border bg-secondary p-3 text-center text-xs">
                <div className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground"><Award className="size-5" /></div>
                {o.nazwa}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
