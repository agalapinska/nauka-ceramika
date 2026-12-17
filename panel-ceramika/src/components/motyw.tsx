"use client";

import { useCallback, useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// Domyślny motyw to jasny; ciemny włącza się tylko świadomym wyborem (zapis w localStorage).
export function useMotyw() {
  const [ciemny, setCiemny] = useState(false);

  useEffect(() => {
    setCiemny(document.documentElement.classList.contains("dark"));
  }, []);

  const przelacz = useCallback(() => {
    const nowy = document.documentElement.classList.contains("dark") ? "jasny" : "ciemny";
    localStorage.setItem("motyw", nowy);
    document.documentElement.classList.toggle("dark", nowy === "ciemny");
    setCiemny(nowy === "ciemny");
  }, []);

  return { ciemny, przelacz };
}

/** Wiersz do stopki sidebara: ikona + etykieta + mały switch. */
export function PrzelacznikMotywu() {
  const { ciemny, przelacz } = useMotyw();
  return (
    <button
      type="button"
      onClick={przelacz}
      role="switch"
      aria-checked={ciemny}
      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent"
    >
      {ciemny ? <Moon className="size-4" /> : <Sun className="size-4" />}
      <span className="flex-1 text-left">Tryb ciemny</span>
      <span
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
          ciemny ? "bg-primary" : "bg-border"
        )}
      >
        <span
          className={cn(
            "inline-block size-4 rounded-full bg-background shadow transition-transform",
            ciemny ? "translate-x-4" : "translate-x-0.5"
          )}
        />
      </span>
    </button>
  );
}

/** Mały okrągły przycisk słońce/księżyc do stron poza shellem (logowanie, konto). */
export function IkonaMotywu({ className }: { className?: string }) {
  const { ciemny, przelacz } = useMotyw();
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={przelacz}
      aria-label={ciemny ? "Włącz jasny motyw" : "Włącz ciemny motyw"}
      className={className}
    >
      {ciemny ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  );
}
