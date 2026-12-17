/** Typy wierszy bazy, odpowiadają tabelom w Supabase. */

export type Rola = "wlasciciel" | "pracownik" | "czlonek";

/** Klucze uprawnień pracownika (nadaje właściciel w zakładce Zespół). */
export type Uprawnienie = "raporty" | "cennik" | "warsztaty" | "tresci" | "magazyn";

export const UPRAWNIENIA: { klucz: Uprawnienie; label: string; opis: string }[] = [
  { klucz: "raporty", label: "Raporty i rozliczenia", opis: "Raport miesiąca, kartoteki opłat, oznaczanie wpłat" },
  { klucz: "cennik", label: "Cennik", opis: "Zmiana stawek i cen szkliw" },
  { klucz: "warsztaty", label: "Warsztaty", opis: "Dodawanie i edycja terminów warsztatów" },
  { klucz: "tresci", label: "Treści i kursy", opis: "Edycja wiki, instrukcji, FAQ i kursów" },
  { klucz: "magazyn", label: "Magazyn", opis: "Edycja stanów i przeglądy magazynu" },
];

export type Pracownia = {
  id: string;
  nazwa: string;
  kod_zaproszenia: string;
  kod_pracownika: string;
  created_at: string;
  /** Wizytówka na publicznej liście pracowni. */
  logo_url: string | null;
  strona_www: string | null;
  miejscowosc: string | null;
  /** Hasła oferty oddzielone przecinkami, lecą w pasku na liście pracowni. */
  oferta: string | null;
};

export type Profil = {
  id: string;
  pracownia_id: string | null;
  uprawnienia: Partial<Record<Uprawnienie, boolean>>;
  avatar_url: string | null;
  imie: string;
  email: string;
  rola: Rola;
  telefon: string;
  komentarz: string;
  abonament: string;
  waznosc_abonamentu: string | null;
  saldo: number;
  punkty: number;
  created_at: string;
};

export type Cennik = {
  id: number;
  glina_kg: number;
  biskwit_kg: number;
  szkliwny_kg: number;
  asap_procent: number;
  limit_polki_dni: number;
  /** Średnie zużycie szkliwa pracowni w g na kg gliny; 0 = ryczałt „1 porcja za szkliwo”. */
  szkliwo_g_kg: number;
};

export type SzkliwoCennik = {
  id: number;
  nazwa: string;
  typ: "fluidowe" | "proszkowe";
  porcja: number;
  jednostka: "ml" | "g";
  cena: number;
  aktywne: boolean;
  /** Zużycie tego szkliwa w g na kg gliny (liczba warstw w cenie); 0 = domyślna stawka z cennika. */
  zuzycie_g_kg: number;
};

export type PozycjaMagazynu = {
  id: number;
  nazwa: string;
  typ: "fluidowe" | "proszkowe" | "glina";
  jednostka: "ml" | "g" | "kg";
  stan: number;
  srednia: number;
  ostatni_przeglad: string | null;
  data_zamowienia: string | null;
};

export type Przeglad = { id: number; data: string; stany: Record<string, number> };

export type StatusPracy =
  | "przed 1 wypałem"
  | "1 wypał in progress"
  | "biskwit odebrany"
  | "2 wypał in progress"
  | "gotowe";

export type Praca = {
  id: number;
  czlonek_id: string;
  tytul: string;
  co: string;
  metoda: string;
  status: StatusPracy;
  utworzono: string;
  glina_kg: number;
  wlasna_glina: boolean;
  notatka: string;
  tagi: string[];
  zadania: string[];
  foto_url: string | null;
};

export type StatusWypalu = "przyjęte" | "zaplanowane" | "w piecu" | "do odbioru" | "do wysyłki" | "rozliczone";

export type Wypal = {
  id: number;
  praca_id: number;
  czlonek_id: string;
  etap: 1 | 2;
  asap: boolean;
  zlecony: boolean;
  kg: number;
  cienka: boolean;
  tylko1: boolean;
  szkliwa: string[];
  wlasne_szkliwa: boolean;
  status: StatusWypalu;
  data: string;
  termin: string | null;
  dostawa: "odbiór" | "wysyłka";
  odbiorca: string;
  zuzycie_szkliwa: number | null;
  zgubiony: boolean;
};

/** Wypał z dołączonymi danymi pracy i członka (select z joinami). */
export type WypalZPraca = Wypal & {
  prace: Pick<Praca, "tytul" | "glina_kg"> | null;
  profile: Pick<Profil, "imie" | "email"> | null;
};

export type KategoriaZadania = "sklep" | "klient" | "asap" | "wysylka";

export type Zadanie = {
  id: number | string;
  kategoria: KategoriaZadania;
  tytul: string;
  kto: string;
  termin: string | null;
  zrobione: boolean;
  zrodlo: string;
};

export type Przypomnienie = { id: number; tekst: string; termin: string; done: boolean };

export type WpisBiblioteki = {
  id: number;
  szkliwo: string;
  glina: string;
  stozek: string;
  kolor: string;
  uwagi: string;
  foto_url: string | null;
};

export type Tresc = { id: number; typ: "instrukcja" | "tutorial" | "faq" | "kurs"; tytul: string; opis: string; body: string };

export type Pytanie = {
  id: number;
  autor_id: string | null;
  tresc: string;
  odpowiedz: string | null;
  status: "otwarte" | "odpowiedziane";
  created_at: string;
};

export type Kurs = { id: number; tytul: string; opis: string; punkty: number; lekcje: string[] };
export type PostepKursu = { czlonek_id: string; kurs_id: number; ukonczone: number[] };
export type Odznaka = { czlonek_id: string; nazwa: string; zdobyta_at: string };

export type Warsztat = {
  id: number;
  tytul: string;
  data_opis: string;
  data: string | null;
  miejsca: number;
  cena: number;
  opis: string;
};

export type ZapisWarsztat = {
  id: number;
  warsztat_id: number;
  czlonek_id: string | null;
  imie: string;
  email: string;
  oplacone: boolean;
  obecnosc: boolean;
  created_at: string;
};

export type PracaGalerii = {
  id: number;
  autor_id: string;
  tytul: string;
  kolor: string;
  foto_url: string | null;
  na_sprzedaz: boolean;
  cena: number;
  created_at: string;
};

export type Reakcja = {
  id: number;
  galeria_id: number;
  autor_id: string;
  typ: "lajk" | "komentarz";
  tresc: string;
  created_at: string;
};

export type Oplata = { id: number; czlonek_id: string; klucz: string; kwota: number; oplacone_at: string };

export type Kontakt = {
  id: number;
  imie: string;
  email: string;
  telefon: string;
  link: string;
  komentarz: string;
  saldo: number;
  created_at: string;
};

export type Wiadomosc = {
  id: number;
  czlonek_id: string;
  od_pracowni: boolean;
  tresc: string;
  przeczytane: boolean;
  created_at: string;
};

/** Wpis dziennika zmian (tabela `historia`, zapisywana triggerem w bazie, tylko do odczytu). */
export type WpisHistorii = {
  id: number;
  tabela: string;
  rekord_id: string;
  akcja: "dodano" | "zmieniono" | "usunieto";
  /** Przy "zmieniono": { kolumna: [stara wartość, nowa wartość] } */
  zmiany: Record<string, [unknown, unknown]> | null;
  migawka: Record<string, unknown> | null;
  kto: string | null;
  kto_imie: string | null;
  kiedy: string;
};
