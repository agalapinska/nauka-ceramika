"use client";

import { useCallback, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type Opcje = { tytul: string; opis?: string; przycisk?: string };

/**
 * Zamiennik window.confirm w stylu aplikacji.
 * const { potwierdz, dialogPotwierdzenia } = usePotwierdz();
 * ... if (!(await potwierdz({ tytul: "Usunąć pracę?" }))) return; ...
 * i raz w JSX: {dialogPotwierdzenia}
 */
export function usePotwierdz() {
  const [opcje, setOpcje] = useState<Opcje | null>(null);
  const resolver = useRef<(ok: boolean) => void>(null);

  const potwierdz = useCallback((o: Opcje) => {
    setOpcje(o);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const zamknij = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOpcje(null);
  };

  const dialogPotwierdzenia = (
    <Dialog open={!!opcje} onOpenChange={(open) => !open && zamknij(false)}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{opcje?.tytul}</DialogTitle>
          {opcje?.opis && <DialogDescription>{opcje.opis}</DialogDescription>}
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => zamknij(false)}>
            Anuluj
          </Button>
          <Button variant="destructive" onClick={() => zamknij(true)}>
            {opcje?.przycisk ?? "Usuń"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  return { potwierdz, dialogPotwierdzenia };
}
