"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Globe, MapPin, Upload } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { wgrajZdjecie } from "@/lib/storage";
import type { Pracownia } from "@/lib/types";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function UstawieniaPracowni() {
  const { sesja } = useAuth();
  const [pracownia, setPracownia] = useState<Pracownia | null>(null);
  const [www, setWww] = useState("");
  const [miejscowosc, setMiejscowosc] = useState("");
  const [oferta, setOferta] = useState("");
  const [zapisano, setZapisano] = useState(true);
  const [wToku, setWToku] = useState(false);
  const [blad, setBlad] = useState("");
  const plikRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.from("pracownie").select("*").limit(1).single().then(({ data }) => {
      const p = (data as Pracownia) ?? null;
      setPracownia(p);
      setWww(p?.strona_www ?? "");
      setMiejscowosc(p?.miejscowosc ?? "");
      setOferta(p?.oferta ?? "");
    });
  }, []);

  async function wgrajLogo(file: File) {
    if (!pracownia || !sesja) return;
    setBlad("");
    setWToku(true);
    try {
      const url = await wgrajZdjecie(file, sesja.user.id);
      const { error } = await supabase.from("pracownie").update({ logo_url: url }).eq("id", pracownia.id);
      if (error) throw new Error(error.message);
      setPracownia({ ...pracownia, logo_url: url });
    } catch (e) {
      setBlad(e instanceof Error ? e.message : "Nie udało się wgrać logo.");
    } finally {
      setWToku(false);
    }
  }

  async function zapisz() {
    if (!pracownia) return;
    setBlad("");
    setWToku(true);
    const dane = {
      strona_www: www.trim() || null,
      miejscowosc: miejscowosc.trim() || null,
      oferta: oferta.trim() || null,
    };
    const { error } = await supabase.from("pracownie").update(dane).eq("id", pracownia.id);
    setWToku(false);
    if (error) {
      setBlad(error.message);
      return;
    }
    setPracownia({ ...pracownia, ...dane });
    setZapisano(true);
  }

  const haslaOferty = oferta.split(",").map((s) => s.trim()).filter(Boolean);

  return (
    <>
      <PageHeader
        title="Ustawienia"
        description="Wizytówka Twojej pracowni na publicznej liście pracowni w Panelu."
        action={<Button onClick={zapisz} disabled={zapisano || wToku}>Zapisz zmiany</Button>}
      />
      <div className="grid max-w-3xl gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Logo pracowni</CardTitle>
            <CardDescription>Pokazuje się przy nazwie na liście pracowni. Kwadratowe wygląda najlepiej, do 5 MB.</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-4">
            {pracownia?.logo_url ? (
              <Image
                src={pracownia.logo_url}
                alt={`Logo ${pracownia.nazwa}`}
                width={64}
                height={64}
                unoptimized
                className="size-16 rounded-full border object-cover"
              />
            ) : (
              <span className="flex size-16 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground">
                {pracownia?.nazwa?.slice(0, 2).toUpperCase() ?? "…"}
              </span>
            )}
            <input
              ref={plikRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && wgrajLogo(e.target.files[0])}
            />
            <Button variant="outline" onClick={() => plikRef.current?.click()} disabled={wToku || !pracownia}>
              <Upload className="size-4" /> {pracownia?.logo_url ? "Zmień logo" : "Wgraj logo"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Dane wizytówki</CardTitle>
            <CardDescription>Link i miejscowość pokazujemy na karcie pracowni, a hasła oferty lecą w pasku pod nazwą.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="www" className="flex items-center gap-1.5"><Globe className="size-4" /> Strona pracowni</Label>
              <Input
                id="www"
                type="url"
                placeholder="https://twojapracownia.pl"
                value={www}
                onChange={(e) => { setWww(e.target.value); setZapisano(false); }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="miejscowosc" className="flex items-center gap-1.5"><MapPin className="size-4" /> Miejscowość</Label>
              <Input
                id="miejscowosc"
                placeholder="np. Warszawa"
                value={miejscowosc}
                onChange={(e) => { setMiejscowosc(e.target.value); setZapisano(false); }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="oferta">Oferta (hasła oddzielone przecinkami)</Label>
              <Input
                id="oferta"
                placeholder="np. warsztaty z toczenia, kurs ręcznego lepienia, wypały na zlecenie"
                value={oferta}
                onChange={(e) => { setOferta(e.target.value); setZapisano(false); }}
              />
              {haslaOferty.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {haslaOferty.map((h) => (
                    <span key={h} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">{h}</span>
                  ))}
                </div>
              )}
            </div>
            {blad && <p className="text-sm font-medium text-red-700 dark:text-red-400">{blad}</p>}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
