"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";

type Wpis = { id: number; tekst: string };

const ToastCtx = createContext<(tekst: string) => void>(() => {});

export function useToast() {
  return useContext(ToastCtx);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [wpisy, setWpisy] = useState<Wpis[]>([]);
  const licznik = useRef(0);

  const pokaz = useCallback((tekst: string) => {
    const id = ++licznik.current;
    setWpisy((w) => [...w, { id, tekst }]);
    setTimeout(() => setWpisy((w) => w.filter((x) => x.id !== id)), 2500);
  }, []);

  return (
    <ToastCtx.Provider value={pokaz}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2">
        {wpisy.map((w) => (
          <div
            key={w.id}
            className="flex items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm font-medium text-card-foreground shadow-lg animate-in fade-in slide-in-from-bottom-2"
          >
            <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
            {w.tekst}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
