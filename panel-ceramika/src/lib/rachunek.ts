import type { Cennik, Praca, SzkliwoCennik, Wypal } from "@/lib/types";

export type PozycjaRachunku = {
  id: string;
  pracaId: number;
  praca: string;
  data: string;
  opis: string;
  ilosc: string;
  kwota: number;
  oplacone: boolean;
};

export type KosztSzkliwa = {
  nazwa: string;
  /** Szacowane zużycie w g (≈ml); null przy naliczaniu ryczałtem za porcję. */
  gram: number | null;
  kwota: number;
  opisIlosci: string;
};

/** Stawka zużycia szkliwa w g na kg gliny: własna szkliwa, a gdy jej brak, domyślna z cennika. */
export function stawkaSzkliwa(sz: SzkliwoCennik, c: Cennik) {
  return sz.zuzycie_g_kg > 0 ? sz.zuzycie_g_kg : c.szkliwo_g_kg;
}

/**
 * Koszt szkliw pracowni dla 2. wypału, liczony osobno dla każdego szkliwa:
 * zużycie = kg pracy × stawka tego szkliwa (g/kg gliny; liczba warstw siedzi w stawce),
 * cena proporcjonalnie do porcji (1 g ≈ 1 ml). Szkliwo bez stawki (własnej i domyślnej):
 * ryczałt 1 porcja.
 */
export function kosztSzkliw(
  kg: number,
  nazwy: string[],
  wlasne: boolean,
  c: Cennik,
  szkliwaCennik: SzkliwoCennik[]
): KosztSzkliwa[] {
  if (wlasne || nazwy.length === 0) return [];
  const r: KosztSzkliwa[] = [];
  for (const nazwa of nazwy) {
    const sz = szkliwaCennik.find((x) => x.nazwa === nazwa);
    if (!sz) continue;
    const stawka = stawkaSzkliwa(sz, c);
    if (stawka > 0 && sz.porcja > 0) {
      const gram = kg * stawka;
      r.push({
        nazwa,
        gram,
        kwota: +((gram / sz.porcja) * sz.cena).toFixed(2),
        opisIlosci: `≈${Math.round(gram)} g × ${sz.cena} zł/${sz.porcja} ${sz.jednostka}`,
      });
    } else {
      r.push({ nazwa, gram: null, kwota: sz.cena, opisIlosci: `1 porcja (${sz.porcja} ${sz.jednostka})` });
    }
  }
  return r;
}

/** Rachunek wyliczany z prac i wypałów: glina pracowni, 1. wypał, 2. wypał + szkliwa pracowni, dopłata ASAP. */
export function rachunekZPrac(
  prace: Praca[],
  wypaly: Wypal[],
  c: Cennik,
  szkliwaCennik: SzkliwoCennik[],
  oplacone: Set<string>
): PozycjaRachunku[] {
  const r: PozycjaRachunku[] = [];
  const mnoznik = 1 + c.asap_procent / 100;
  for (const p of prace) {
    if (!p.wlasna_glina && p.glina_kg > 0) {
      r.push({
        id: `G-${p.id}`,
        pracaId: p.id,
        praca: p.tytul,
        data: p.utworzono,
        opis: "Glina z pracowni",
        ilosc: `${p.glina_kg} kg × ${c.glina_kg} zł`,
        kwota: +(p.glina_kg * c.glina_kg).toFixed(2),
        oplacone: oplacone.has(`G-${p.id}`),
      });
    }
    for (const w of wypaly.filter((w) => w.praca_id === p.id)) {
      const m = w.asap ? mnoznik : 1;
      const stawka = w.etap === 1 ? c.biskwit_kg : c.szkliwny_kg;
      const klucz = `W${w.etap}-${w.id}`;
      r.push({
        id: klucz,
        pracaId: p.id,
        praca: p.tytul,
        data: w.data,
        opis: `${w.etap}. wypał (${w.etap === 1 ? "biskwit" : "szkliwny"})${w.asap ? " ASAP" : ""}`,
        ilosc: `${w.kg} kg × ${stawka} zł${w.asap ? ` × ${mnoznik}` : ""}`,
        kwota: +(w.kg * stawka * m).toFixed(2),
        oplacone: oplacone.has(klucz),
      });
      if (w.etap === 2 && !w.wlasne_szkliwa) {
        for (const sz of kosztSzkliw(w.kg, w.szkliwa, false, c, szkliwaCennik)) {
          const k = `S-${w.id}-${sz.nazwa}`;
          r.push({
            id: k,
            pracaId: p.id,
            praca: p.tytul,
            data: w.data,
            opis: `Szkliwo pracowni: ${sz.nazwa}`,
            ilosc: sz.opisIlosci,
            kwota: sz.kwota,
            oplacone: oplacone.has(k),
          });
        }
      }
    }
  }
  return r.sort((a, b) => b.data.localeCompare(a.data));
}

/** Progres wypału w czasie: standard 7 dni 80%, 10 dni 90%, 14 dni 100%; ASAP 3/4/5 dni. */
export function progresWypalu(dataOddania: string, asap: boolean, dzis = new Date().toISOString().slice(0, 10)) {
  const dni = Math.round((new Date(dzis).getTime() - new Date(dataOddania).getTime()) / 86400000);
  const [d80, d90, d100] = asap ? [3, 4, 5] : [7, 10, 14];
  if (dni >= d100) return { procent: 100, dni, naPolce: dni - d100 };
  if (dni >= d90) return { procent: 90, dni, naPolce: 0 };
  if (dni >= d80) return { procent: 80, dni, naPolce: 0 };
  return { procent: Math.max(5, Math.round((dni / d80) * 70)), dni, naPolce: 0 };
}

export const DOMYSLNY_TERMIN_DNI = 14;
export function terminDomyslny(odDaty = new Date().toISOString().slice(0, 10), asap = false) {
  const d = new Date(odDaty);
  d.setDate(d.getDate() + (asap ? 3 : DOMYSLNY_TERMIN_DNI));
  return d.toISOString().slice(0, 10);
}
