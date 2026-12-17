"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Check, Users } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { SkeletonKart } from "@/components/wczytywanie";
import { PustyStan } from "@/components/pusty-stan";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import type { Warsztat, ZapisWarsztat } from "@/lib/types";

const fmtData = (w: Warsztat) =>
  w.data
    ? new Date(w.data).toLocaleString("pl-PL", { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })
    : w.data_opis;

export default function Warsztaty() {
  const { profil } = useAuth();
  const [warsztaty, setWarsztaty] = useState<Warsztat[]>([]);
  const [mojeZapisy, setMojeZapisy] = useState<ZapisWarsztat[]>([]);
  const [laduje, setLaduje] = useState(true);
  const [zapisuje, setZapisuje] = useState<number | null>(null);
  const [blad, setBlad] = useState("");

  const wczytaj = useCallback(async () => {
    if (!profil) return;
    const [wa, za] = await Promise.all([
      supabase.from("warsztaty").select("*").order("data", { ascending: true, nullsFirst: false }),
      supabase.from("zapisy_warsztaty").select("*").eq("czlonek_id", profil.id),
    ]);
    setWarsztaty((wa.data as Warsztat[]) ?? []);
    setMojeZapisy((za.data as ZapisWarsztat[]) ?? []);
    setLaduje(false);
  }, [profil]);

  useEffect(() => {
    wczytaj();
  }, [wczytaj]);

  async function zapiszSie(w: Warsztat) {
    if (!profil) return;
    setZapisuje(w.id);
    setBlad("");
    const { error } = await supabase.from("zapisy_warsztaty").insert({
      warsztat_id: w.id,
      czlonek_id: profil.id,
      imie: profil.imie,
      email: profil.email,
    });
    setZapisuje(null);
    if (error) {
      setBlad(`Nie udało się zapisać: ${error.message}`);
      return;
    }
    await wczytaj();
  }

  if (laduje) {
    return <SkeletonKart ile={3} />;
  }

  return (
    <>
      <PageHeader title="Warsztaty" description="Zapisz się jednorazowo albo kup pakiet. Płatność na miejscu albo przelewem do pracowni." />
      {blad && <p className="mb-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-400">{blad}</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {warsztaty.map((w) => {
          const zapis = mojeZapisy.find((z) => z.warsztat_id === w.id);
          return (
            <Card key={w.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="flex items-center gap-1"><Users className="size-3" /> limit {w.miejsca} miejsc</Badge>
                  <span className="font-semibold">{w.cena} zł</span>
                </div>
                <CardTitle className="text-base">{w.tytul}</CardTitle>
                <CardDescription className="flex items-center gap-2"><CalendarDays className="size-4" /> {fmtData(w)}</CardDescription>
                {w.opis && <CardDescription>{w.opis}</CardDescription>}
              </CardHeader>
              <CardContent className="flex gap-2">
                {zapis ? (
                  <Badge className="flex-1 justify-center border-transparent bg-emerald-100 py-2 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-400"><Check className="size-4" /> Zapisana ✓ {zapis.oplacone ? "· opłacone" : "· płatność na miejscu"}</Badge>
                ) : (
                  <Button className="flex-1" disabled={zapisuje === w.id} onClick={() => zapiszSie(w)}>{zapisuje === w.id ? "Zapisuję…" : "Zapisz się"}</Button>
                )}
              </CardContent>
            </Card>
          );
        })}
        {warsztaty.length === 0 && (
          <div className="col-span-full">
            <PustyStan ikona={CalendarDays} tytul="Brak zaplanowanych warsztatów" opis="Pracownia doda terminy i pojawią się tutaj." />
          </div>
        )}
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-base">Pakiet 3 warsztatów</CardTitle>
            <CardDescription>Dowolne 3 warsztaty w ciągu 6 miesięcy. Oszczędzasz 90 zł.</CardDescription>
          </CardHeader>
          <CardContent><Button variant="secondary">Kup pakiet za 400 zł</Button></CardContent>
        </Card>
      </div>
    </>
  );
}
