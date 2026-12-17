"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Flame, ClipboardList, Users, Users2, Package, Palette, BookOpen, BadgeDollarSign, CalendarDays, Upload, Settings } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Chronione, useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const nav = [
  { href: "/pracownia", label: "Pulpit", icon: LayoutDashboard },
  { href: "/pracownia/wypaly", label: "Wypały", icon: Flame },
  { href: "/pracownia/zadania", label: "Do zrobienia", icon: ClipboardList },
  { href: "/pracownia/warsztaty", label: "Warsztaty", icon: CalendarDays },
  { href: "/pracownia/klienci", label: "Abonenci", icon: Users },
  { href: "/pracownia/magazyn", label: "Magazyn", icon: Package },
  { href: "/pracownia/szkliwa", label: "Biblioteka szkliw", icon: Palette },
  { href: "/pracownia/tresci", label: "Treści pracowni", icon: BookOpen },
  { href: "/pracownia/zespol", label: "Zespół", icon: Users2, tylkoWlasciciel: true },
  { href: "/pracownia/cennik", label: "Cennik", icon: BadgeDollarSign },
  { href: "/pracownia/import", label: "Import danych", icon: Upload, tylkoWlasciciel: true },
  { href: "/pracownia/ustawienia", label: "Ustawienia", icon: Settings, tylkoWlasciciel: true },
];

function Shell({ children }: { children: React.ReactNode }) {
  const { profil } = useAuth();
  const pathname = usePathname();
  const [liczniki, setLiczniki] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!profil) return;
    let aktualny = true;
    async function pobierzLiczniki() {
      const [w, z, p] = await Promise.all([
        supabase.from("wypaly").select("id", { count: "exact", head: true }).in("status", ["przyjęte", "zaplanowane", "w piecu"]),
        supabase.from("zadania").select("id", { count: "exact", head: true }).eq("zrobione", false),
        supabase.from("pytania").select("id", { count: "exact", head: true }).eq("status", "otwarte"),
      ]);
      if (!aktualny) return;
      setLiczniki({
        "/pracownia/wypaly": w.count ?? 0,
        "/pracownia/zadania": z.count ?? 0,
        "/pracownia/tresci": p.count ?? 0,
      });
    }
    pobierzLiczniki();
    return () => { aktualny = false; };
  }, [profil, pathname]);

  const wlasciciel = profil?.rola === "wlasciciel";
  const widoczneNav = nav
    .filter((n) => wlasciciel || !n.tylkoWlasciciel)
    .map(({ href, label, icon }) => ({ href, label, icon }));
  const imie = profil?.imie || "Pracownia";
  const inicjaly = imie
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <AppShell
      nav={widoczneNav}
      rola="Pracownia"
      uzytkownik={{ imie, inicjaly, opis: wlasciciel ? "Właściciel" : "Pracownik", avatarUrl: profil?.avatar_url }}
      liczniki={liczniki}
    >
      {children}
    </AppShell>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Chronione rola="wlasciciel">
      <Shell>{children}</Shell>
    </Chronione>
  );
}
