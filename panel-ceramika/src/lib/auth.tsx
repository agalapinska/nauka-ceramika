"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Profil, Rola } from "@/lib/types";

type Auth = {
  sesja: Session | null;
  profil: Profil | null;
  laduje: boolean;
  odswiezProfil: () => Promise<void>;
  wyloguj: () => Promise<void>;
};

const AuthCtx = createContext<Auth>({
  sesja: null,
  profil: null,
  laduje: true,
  odswiezProfil: async () => {},
  wyloguj: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [sesja, setSesja] = useState<Session | null>(null);
  const [profil, setProfil] = useState<Profil | null>(null);
  const [laduje, setLaduje] = useState(true);

  async function wczytajProfil(s: Session | null) {
    if (!s) {
      setProfil(null);
      return;
    }
    const { data } = await supabase.from("profile").select("*").eq("id", s.user.id).single();
    setProfil((data as Profil) ?? null);
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSesja(data.session);
      await wczytajProfil(data.session);
      setLaduje(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange(async (_e, s) => {
      setSesja(s);
      await wczytajProfil(s);
      setLaduje(false);
      if (_e === "PASSWORD_RECOVERY") {
        // Link "zapomniałam hasła" loguje sesją odzyskiwania — od razu do zmiany hasła.
        router.replace("/konto/");
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [router]);

  return (
    <AuthCtx.Provider
      value={{
        sesja,
        profil,
        laduje,
        odswiezProfil: async () => {
          const { data } = await supabase.auth.getSession();
          await wczytajProfil(data.session);
        },
        wyloguj: async () => {
          await supabase.auth.signOut();
        },
      }}
    >
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  return useContext(AuthCtx);
}

/** Pilnuje dostępu do sekcji: przekierowuje na /logowanie, a przy złej roli — na właściwy panel. */
export function Chronione({ rola, children }: { rola?: Rola; children: React.ReactNode }) {
  const { sesja, profil, laduje } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (laduje) return;
    if (!sesja) {
      router.replace("/logowanie/");
      return;
    }
    if (rola && profil && profil.rola !== rola) {
      router.replace(profil.rola === "wlasciciel" ? "/pracownia/" : "/czlonek/");
    }
  }, [laduje, sesja, profil, rola, router]);

  if (laduje || !sesja || !profil || (rola && profil.rola !== rola)) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Ładowanie…
      </div>
    );
  }
  return <>{children}</>;
}
