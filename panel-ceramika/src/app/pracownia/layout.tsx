"use client";

import { LayoutDashboard, Flame, ClipboardList, Users, Package, Palette, BookOpen, BadgeDollarSign, CalendarDays, Upload } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Chronione, useAuth } from "@/lib/auth";

const nav = [
  { href: "/pracownia", label: "Pulpit", icon: LayoutDashboard },
  { href: "/pracownia/wypaly", label: "Wypały", icon: Flame },
  { href: "/pracownia/zadania", label: "Do zrobienia", icon: ClipboardList },
  { href: "/pracownia/warsztaty", label: "Warsztaty", icon: CalendarDays },
  { href: "/pracownia/klienci", label: "Abonenci", icon: Users },
  { href: "/pracownia/magazyn", label: "Magazyn", icon: Package },
  { href: "/pracownia/szkliwa", label: "Biblioteka szkliw", icon: Palette },
  { href: "/pracownia/tresci", label: "Treści pracowni", icon: BookOpen },
  { href: "/pracownia/cennik", label: "Cennik", icon: BadgeDollarSign },
  { href: "/pracownia/import", label: "Import danych", icon: Upload },
];

function Shell({ children }: { children: React.ReactNode }) {
  const { profil } = useAuth();
  const imie = profil?.imie || "Pracownia";
  const inicjaly = imie
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <AppShell nav={nav} rola="Pracownia" uzytkownik={{ imie, inicjaly, opis: "Właściciel" }}>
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
