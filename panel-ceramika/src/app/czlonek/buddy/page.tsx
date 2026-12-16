"use client";

import { useCallback, useEffect, useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status-badge";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import type { Pytanie, Tresc } from "@/lib/types";

type Msg = { rola: "ja" | "buddy"; tresc: string; zrodlo?: string; brak?: boolean };

const sugestie = ["Jakie są godziny otwarcia?", "Gdzie są szkliwa?", "Ile czeka się na wypał?", "Czy mogę przynieść własną glinę?"];

/** Proste dopasowanie: liczy wspólne słowa (min. 4 znaki) pytania z tytułem+opisem+body treści. */
function znajdzTrafienia(q: string, tresci: Tresc[]): Tresc[] {
  const slowa = q.toLowerCase().split(/[^a-ząćęłńóśźż0-9]+/).filter((s) => s.length >= 4);
  if (slowa.length === 0) return [];
  const ocenione = tresci
    .map((t) => {
      const tekst = `${t.tytul} ${t.opis} ${t.body}`.toLowerCase();
      const punkty = slowa.reduce((s, w) => s + (tekst.includes(w) ? 1 : 0), 0);
      return { t, punkty };
    })
    .filter((x) => x.punkty > 0)
    .sort((a, b) => b.punkty - a.punkty);
  return ocenione.slice(0, 2).map((x) => x.t);
}

export default function Buddy() {
  const { profil } = useAuth();
  const [tresci, setTresci] = useState<Tresc[]>([]);
  const [pytania, setPytania] = useState<Pytanie[]>([]);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");

  const wczytaj = useCallback(async () => {
    if (!profil) return;
    const [tr, py] = await Promise.all([
      supabase.from("tresci").select("*"),
      supabase.from("pytania").select("*").eq("autor_id", profil.id).order("id", { ascending: false }),
    ]);
    setTresci((tr.data as Tresc[]) ?? []);
    setPytania((py.data as Pytanie[]) ?? []);
  }, [profil]);

  useEffect(() => {
    wczytaj();
  }, [wczytaj]);

  useEffect(() => {
    if (profil && msgs.length === 0) {
      setMsgs([{ rola: "buddy", tresc: `Cześć ${profil.imie.split(" ")[0]}! Jestem buddy pracowni. Zapytaj mnie, co możesz robić, gdzie co jest albo jak działa wypał. Odpowiadam z treści pracowni — czego nie wiem, przekazuję pracowni.` }]);
    }
  }, [profil, msgs.length]);

  async function wyslij(t: string) {
    const q = t.trim();
    if (!q || !profil) return;
    setText("");
    const trafienia = znajdzTrafienia(q, tresci);
    if (trafienia.length > 0) {
      const odp = trafienia.map((tr) => (tr.body ? `${tr.opis}\n\n${tr.body}` : tr.opis)).join("\n\n—\n\n");
      setMsgs((m) => [...m, { rola: "ja", tresc: q }, { rola: "buddy", tresc: odp, zrodlo: trafienia.map((x) => x.tytul).join(" · ") }]);
      return;
    }
    setMsgs((m) => [...m, { rola: "ja", tresc: q }, { rola: "buddy", tresc: "Nie mam tego jeszcze w bazie pracowni. Przekazałam pytanie pracowni — odpowiedź pojawi się tutaj i w FAQ.", brak: true }]);
    await supabase.from("pytania").insert({ autor_id: profil.id, tresc: q, status: "otwarte" });
    await wczytaj();
  }

  return (
    <>
      <PageHeader title="Buddy pracowni" description="Asystent odpowiada z treści Twojej pracowni. Czego nie wie — przekazuje pracowni." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="flex h-[calc(100vh-14rem)] flex-col lg:col-span-2">
          <CardContent className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
            {msgs.map((m, i) => (
              <div key={i} className={cn("max-w-[80%] rounded-2xl px-4 py-2.5 text-sm", m.rola === "ja" ? "self-end bg-primary text-primary-foreground" : "self-start bg-secondary")}>
                {m.rola === "buddy" && <Sparkles className="mb-1 size-3.5 opacity-60" />}
                <p className="whitespace-pre-wrap">{m.tresc}</p>
                {m.zrodlo && <Badge variant="outline" className="mt-2 bg-background">Źródło: {m.zrodlo}</Badge>}
                {m.brak && <Badge className="mt-2 border-transparent bg-amber-100 text-amber-800 dark:bg-amber-400/10 dark:text-amber-400">Przekazano pracowni</Badge>}
              </div>
            ))}
            {msgs.length <= 1 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {sugestie.map((s) => <Button key={s} size="sm" variant="outline" onClick={() => wyslij(s)}>{s}</Button>)}
              </div>
            )}
          </CardContent>
          <form className="flex gap-2 border-t p-3" onSubmit={(e) => { e.preventDefault(); wyslij(text); }}>
            <Input placeholder="Zapytaj o pracownię…" value={text} onChange={(e) => setText(e.target.value)} />
            <Button type="submit" size="icon" aria-label="Wyślij"><Send className="size-4" /></Button>
          </form>
        </Card>
        <Card className="h-fit">
          <CardHeader><CardTitle className="text-base">Moje pytania do pracowni</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {pytania.length === 0 && <p className="text-sm text-muted-foreground">Jeszcze nic nie pytałaś. Pytania bez odpowiedzi w bazie trafiają tutaj.</p>}
            {pytania.map((p) => (
              <div key={p.id} className="space-y-1 border-b pb-3 text-sm last:border-b-0">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-medium">{p.tresc}</span>
                  <StatusBadge value={p.status === "odpowiedziane" ? "opłacone" : "do zapłaty"}>{p.status}</StatusBadge>
                </div>
                {p.odpowiedz ? <p className="text-muted-foreground">{p.odpowiedz}</p> : <p className="text-xs text-muted-foreground">Czeka na odpowiedź pracowni.</p>}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
