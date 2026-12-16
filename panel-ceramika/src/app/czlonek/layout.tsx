"use client";

import { Hammer, Receipt, GraduationCap, CalendarDays, BookOpen, Sparkles, Images } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Chronione, useAuth } from "@/lib/auth";

const nav = [
  { href: "/czlonek", label: "Moje prace", icon: Hammer },
  { href: "/czlonek/rachunek", label: "Rachunek", icon: Receipt },
  { href: "/czlonek/kursy", label: "Kursy", icon: GraduationCap },
  { href: "/czlonek/warsztaty", label: "Warsztaty", icon: CalendarDays },
  { href: "/czlonek/wiki", label: "Wiki", icon: BookOpen },
  { href: "/czlonek/buddy", label: "Buddy", icon: Sparkles },
  { href: "/czlonek/galeria", label: "Galeria i outlet", icon: Images },
];

function Shell({ children }: { children: React.ReactNode }) {
  const { profil } = useAuth();
  const imie = profil?.imie || "Członek";
  const inicjaly = imie
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <AppShell nav={nav} rola="Członek" uzytkownik={{ imie, inicjaly, opis: profil?.abonament || "" }}>
      {children}
    </AppShell>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Chronione rola="czlonek">
      <Shell>{children}</Shell>
    </Chronione>
  );
}
