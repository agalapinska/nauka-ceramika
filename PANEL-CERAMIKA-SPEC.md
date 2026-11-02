# Panel Ceramika — specyfikacja nowego produktu

> Dokument startowy dla nowego repozytorium. Powstał na bazie tablicy FigJam
> „Panel Ceramika" (drzewo potrzeb, mapa wartości, inspiracje) oraz doświadczeń
> z aplikacji [nauka-ceramika](https://agalapinska.github.io/nauka-ceramika/).
> Służy jako brief dla zespołu / agenta AI budującego aplikację.

---

## 1. Wizja i zmiana kierunku

**Było (nauka-ceramika):** narzędzie dla jednej osoby — kompendium wiedzy,
ścieżka nauki, kalkulatory, prywatna pracownia w `localStorage`.

**Jest (Panel Ceramika):** **platforma dwustronna** łącząca pracownie ceramiczne
z ich klientami (abonentami, kursantami, początkującymi ceramikami).

- **Płacący klient:** pracownia ceramiczna (B2B, model SaaS/abonament).
- **Użytkownik końcowy:** ceramik początkujący → z czasem „znawca" (B2B2C).
- **Treści edukacyjne** (wiedza, kursy, kalkulatory) przestają być produktem
  samym w sobie — stają się **infrastrukturą**, którą pracownia daje swoim
  ludziom, żeby mieli autonomię i zostawali na dłużej.

**Teza wartości:**
- Pracownia: mniej pytań i obsługi ręcznej (autonomia klientów), rozliczone
  wypały, przewidywalny przychód z abonamentów, społeczność która sama się
  aktywizuje.
- Początkujący: wie co może robić, czuje się pewnie i samodzielnie, ma gotowy
  kurs „na konkretną rzecz", widzi swój postęp, może pokazać i sprzedać prace.

---

## 2. Aktorzy

### 2.1 Ceramik początkujący (użytkownik końcowy)
Potrzeby z tablicy (jobs-to-be-done):

| Job | Potrzeby szczegółowe |
|---|---|
| **Chcę iść na pracownię open** | wiedzieć co mogę robić; kontynuować swoją pracę (wiedzieć gdzie dokładnie skończyłam, zostawić sobie listę zadań); czuć się samodzielnie; poczuć się pewnie mając dostęp do wiedzy; gotowy kurs na konkretną rzecz, żeby nie wymyślać |
| **Chcę lepić w domu** | pakiet startowy bez dużego wkładu: zestaw DIY + zniżka na wypał + dostęp do platformy na ten konkretny kurs |
| **Chcę iść na warsztaty** | zobaczyć jakie są; zapisać się jednorazowo; kupić pakiet |
| **Opublikować swoją pracę** | outlet prac, zdjęcia, lajki/komentarze |
| **Zapytać o radę** | społeczność; wiki (przepisy na szkliwa, podstawy wypału, zasady wypału „żeby praca przeżyła") |

Motywacja/grywalizacja: widzieć swój progress, zdobywać punkty za kurs, odznaki.

### 2.2 Pracownia ceramiczna (klient płacący)
| Job | Potrzeby szczegółowe |
|---|---|
| **Rozliczyć wypały** | wg szkliwa, gliny; wypały ASAP i wszystkie inne; widzieć kto generuje przychód; zużycie szkliwa (ile zużyto, średnia miesięczna, ostrzeżenie „tego dnia miesiąca zwykle schodzi więcej — zamów") |
| **Biblioteka szkliw** | wyszukiwanie: jak wygląda szkliwo na danej glinie, na zdjęciach z wypałów |
| **Sprzedawać abonamenty** | płatność za abonament; kontrola czasu abonamentów |
| **Widzieć aktywność abonentów** | → budować społeczność swojej pracowni |
| **Autonomia dla abonentów** | instrukcja pracowni; tutoriale; kursy pracowni; porządkowanie pracy klientów (zdjęcie etapu pracy którą się zostawia + opis, biblioteka zdjęć) |
| **Outlet prac** | kanał sprzedaży prac klientów |

### 2.3 Ceramik „znawca" (rola wyłaniająca się)
- Początkujący przechodzi Kroki 1→4 i staje się znawcą (**do zdefiniowania:
  jakie warunki musi spełnić — otwarte pytanie z tablicy**).
- Znawca: może dawać feedback, może zarabiać na abonament (prowadzi kursy —
  efekty dokumentowane zdjęciami), może sprzedawać swój skill — kursy;
  „znawcy jeżdżą i nagrywają kursy w pracowniach w ramach rozliczenia za
  warsztaty".
- Value emocjonalne: „czuję się ważny".

### 2.4 Kupujący ceramikę (aktor zewnętrzny)
- Kupuje w outlecie prac („odwdzięcz się i kup mój kubek").
- Może kupić zestaw np. „zrób kubek" (prezent/własny start).
- Nie wymaga konta pracowni — wchodzi z zewnątrz.

---

## 3. Pętle wartości (dlaczego to się kręci)

1. **Pętla nauki i retencji:** kurs na konkretną rzecz (kubek) → praca
   zostawiona w pracowni → zdjęcie etapu + opis → wypał rozliczony →
   gotowy kubek + odznaka → następny kurs (talerz…).
2. **Pętla społeczności:** zdjęcia prac w bibliotece → lajki, komentarze →
   aktywizacja abonentów → outlet prac → sprzedaż → „odwdzięcz się i kup
   mój kubek" → nowi kupujący poznają pracownię.
3. **Pętla autonomii (AI):** klient pyta „buddy" agenta → jeśli odpowiedź jest
   w bazie, dostaje ją od razu (co można w pracowni, gdzie co jest) → jeśli
   nie ma, pytanie wpada na listę pracowni → pracownia nagrywa/odpowiada raz →
   baza rośnie → mniej pytań na żywo.
4. **Pętla znawcy:** początkujący → kroki 1–4 → znawca → prowadzi kursy →
   przyciąga nowych początkujących.
5. **Pętla operacyjna pracowni:** rozliczenia wypałów → dane o zużyciu szkliwa
   → ostrzeżenia magazynowe → oszczędności → uzasadnienie abonamentu platformy.

---

## 4. Moduły produktu

### A. Panel pracowni (core B2B — tu jest pieniądz)
1. **Rozliczanie wypałów**
   - zgłoszenie wypału: klient, praca, glina, szkliwo, typ (ASAP / standard / zlecony), stawka
   - kolejka wypałów + statusy (przyjęte → zaplanowane → w piecu → do odbioru → rozliczone)
   - raport przychodu per klient / per miesiąc
2. **Magazyn szkliw i surowców**
   - stany, zużycie per wypał, średnie miesięczne
   - ostrzeżenia predykcyjne („zwykle w tym tygodniu schodzi więcej — domów")
3. **Biblioteka szkliw** (wizualna)
   - wpis: szkliwo × glina × stożek/temperatura × zdjęcie z wypału × uwagi
   - wyszukiwanie „jak wygląda X na glinie Y"
4. **Abonamenty**
   - plany (open studio, pakiety godzin), płatności cykliczne, kontrola czasu
   - lista abonentów = dzisiejsi „klienci" z nauka-ceramika (imię, kontakt, komentarz)
5. **Aktywność i społeczność**
   - feed prac abonentów, lajki/komentarze, statystyki aktywności
6. **Treści pracowni**
   - instrukcja pracowni, tutoriale, kursy pracowni, FAQ zasilające agenta

### B. Aplikacja klienta pracowni (B2C w ramach pracowni)
1. **Moja praca w pracowni**
   - „gdzie skończyłam": zdjęcie etapu + opis + lista zadań na następną wizytę
   - statusy prac (schnie / do retuszu / na biskwit / do szkliwienia / gotowe)
2. **Kursy na konkretną rzecz** („zrób kubek", „zrób talerz")
   - lekcje krok po kroku, progress, punkty, odznaki
   - wariant domowy: pakiet startowy = zestaw DIY + zniżka na wypał + dostęp do kursu
3. **Warsztaty**: katalog, zapis jednorazowy, pakiety
4. **Wiki / wiedza** (przeniesione z nauka-ceramika)
   - przepisy na szkliwa, podstawy i zasady wypału, techniki, kalkulatory
5. **„Buddy" — agent AI pracowni**
   - odpowiada: co mogę robić, gdzie co jest, zasady pracowni
   - źródło: treści pracowni (moduł A6); brak odpowiedzi → pytanie na listę pracowni
6. **Publikacja prac**: galeria własna → feed pracowni → outlet

### C. Outlet prac (publiczny)
- strona publiczna pracowni (wizytówka + sklep z pracami klientów)
- w przyszłości: własna strona pracowni jako rozszerzenie, dokupowane widgety

### D. Ścieżka znawcy (później)
- kryteria awansu Krok 1→4 (do zdefiniowania), uprawnienia znawcy,
  rozliczanie kursów znawców, „kursy za warsztaty"

---

## 5. MVP i kolejność budowy

**Zasada: najpierw moduł, za który pracownia zapłaci od razu.**

### Faza 1 — MVP: „Rozliczanie wypałów + prace klientów" (4–6 tyg.)
- konto pracowni, zaproszenia klientów (link/mail)
- zgłoszenie i kolejka wypałów ze statusami + proste cenniki
- karta pracy klienta: zdjęcie etapu + opis + „gdzie skończyłam" + lista zadań
- lista klientów/abonentów (bez płatności — ręczne oznaczanie)
- powiadomienie „Twoja praca jest po wypale, do odbioru"
  (e-mail; to killer-feature wg konkurencji — ClayTrack robi z tego core)

### Faza 2 — Magazyn i biblioteka szkliw
- zużycie szkliwa per wypał, stany, średnie, ostrzeżenia
- biblioteka szkliwo×glina ze zdjęciami (zasilana danymi z wypałów!)

### Faza 3 — Abonamenty i płatności
- plany, Stripe (subskrypcje + jednorazowe), kontrola czasu

### Faza 4 — Kursy, wiki, grywalizacja
- import treści z nauka-ceramika (ścieżka → kursy „na rzecz": kubek, talerz)
- punkty, odznaki, progress; pakiet startowy DIY

### Faza 5 — Społeczność, outlet, buddy AI
- feed + lajki/komentarze, publiczny outlet, agent AI na bazie treści pracowni

---

## 6. Rekomendacje techniczne

Dotychczasowa architektura (single-file HTML + `localStorage`) **nie uniesie**
platformy: potrzebne są konta, relacje pracownia↔klient, zdjęcia, płatności.

- **Backend + baza:** Supabase lub Firebase (auth, Postgres/Firestore, storage
  na zdjęcia, row-level security per pracownia) — szybki start bez własnego
  serwera. Alternatywa later: Next.js + Postgres na Vercel/Railway.
- **Frontend:** Next.js (React) + istniejący design system **Material Design 3,
  seed #8F4C38** — tokeny, komponenty i ekrany są już zaprojektowane
  (plik .pen `ceramik-panel`: 15 widoków desktop + 15 mobile) i wdrożone
  w nauka-ceramika; to gotowy język wizualny nowej aplikacji.
- **PWA od pierwszego dnia** (manifest + service worker — wzorce gotowe
  w starym repo), bo klienci pracowni używają telefonu przy stanowisku.
- **Multi-tenant:** jedna instancja, dane izolowane per pracownia
  (`pracownia_id` wszędzie + RLS). Subdomeny/slugi: `/p/{slug-pracowni}`.
- **Płatności:** Stripe Billing (abonamenty) + Checkout (outlet, pakiety).
- **Zdjęcia:** kompresja po stronie klienta przed uploadem (wzorzec canvas →
  JPEG już napisany w nauka-ceramika), miniatury generowane w storage.
- **AI buddy:** API Claude (model `claude-haiku-5-5` do Q&A na bazie treści
  pracowni — tanio i szybko; RAG po treściach modułu A6).
- **Analityka:** GoatCounter + Cookiebot — konfiguracja do przeniesienia 1:1.

### Szkic modelu danych (rdzeń)

```
pracownia(id, nazwa, slug, logo, ustawienia, plan_platformy)
uzytkownik(id, email, imie, rola: wlasciciel|staff|klient|znawca)
czlonkostwo(uzytkownik_id, pracownia_id, typ_abonamentu, waznosc_do, status)
praca(id, pracownia_id, klient_id, tytul, status, glina_id, utworzono)
etap_pracy(id, praca_id, zdjecie_url, opis, lista_zadan[], data)
wypal(id, pracownia_id, typ: asap|standard|zlecony, status, data, temperatura, stozek)
pozycja_wypalu(wypal_id, praca_id, szkliwo_id, ilosc_szkliwa, cena)
szkliwo(id, pracownia_id, nazwa, producent|receptura, stan_magazynowy, jednostka)
glina(id, pracownia_id, nazwa, skurcz, zakres_temp)
wpis_biblioteki(id, szkliwo_id, glina_id, stozek, zdjecie_url, uwagi)  -- z wypałów
kurs(id, pracownia_id|globalny, cel: "kubek", lekcje[], punkty)
postep(uzytkownik_id, kurs_id, lekcja_id, ukonczono, punkty, odznaki[])
tresc_pracowni(id, pracownia_id, typ: instrukcja|tutorial|faq, tytul, body, media)
pytanie(id, pracownia_id, autor_id, tresc, status: otwarte|odpowiedziane, odpowiedz)
reakcja(uzytkownik_id, cel: etap_pracy|praca, typ: lajk|komentarz, tresc)
oferta_outlet(id, pracownia_id, praca_id, cena, status: dostepna|sprzedana)
```

---

## 7. Co przenieść z nauka-ceramika (reuse)

| Z nauka-ceramika | Do Panelu Ceramika |
|---|---|
| Tab Wiedza (7 działów, zweryfikowane źródła) | Wiki globalna platformy (moduł B4) |
| Ścieżka nauki (33 lekcje, quizy, fiszki) | Baza do kursów; przekroić na kursy „na rzecz" |
| Kalkulatory (skurcz, harmonogram wypału, wypał zlecony) | Narzędzia w wiki + cennik wypałów pracowni |
| Moje szkliwa + Surowce (receptury, zdjęcia, stożek) | Zalążek modułu magazyn + biblioteka szkliw |
| Klienci (imię, mail, telefon, komentarz) | Model abonenta |
| Do zrobienia (wysyłka/produkt/wypał/kupno) | Kolejka operacyjna pracowni |
| Design system M3 #8F4C38 + plik .pen (30 ekranów) | Design system nowej aplikacji |
| PWA (manifest, SW), kompresja zdjęć, FormSubmit feedback | Wzorce do przeniesienia |
| Notatki z tagami | „Lista zadań przy pracy" + notatki klienta |

---

## 8. Konkurencja i inspiracje (z tablicy)

| Produkt | Czego się uczyć |
|---|---|
| **Kiln Fire** (kilnfire.com) | zarządzanie pracownią, rezerwacje pieca |
| **ClayTrack** (claytrack.com) | śledzenie prac + automatyczne powiadomienia o odbiorze — benchmark Fazy 1; mają też porównanie rynku „Best Pottery Studio Software in 2026" |
| **PotteryStudio.app** | all-in-one: harmonogram pieców, członkostwa |
| **Ceramik.app** | zapisy na zajęcia, obecności, członkostwa, kiln tracking |
| **Classly** (classly.com) | zapisy/warsztaty |
| **Kilnfox** (kilnfox.com) | konkurent z polską wersją — uwaga na rynek PL |
| **Glazy** (glazy.org) | biblioteka szkliw ze zdjęciami — wzór dla modułu A3 |
| **ceramicy.art** | katalog pracowni PL — potencjalny kanał/partner |
| **Warszawscy Rzemieślnicy** (rzemieslnicy.waw.pl) | mapa/katalog lokalny |
| **ceramic.school** | treści edukacyjne o pracowniach społecznościowych |

**Wyróżniki Panelu Ceramika na tle konkurencji:**
1. ścieżka edukacyjna zintegrowana z operacjami pracowni (nikt tego nie łączy),
2. buddy AI dający autonomię klientom,
3. outlet prac (monetyzacja dla klienta końcowego),
4. ścieżka początkujący→znawca (retencja + podaż instruktorów),
5. polski rynek jako pierwszy (konkurencja głównie EN; Kilnfox już po polsku — działać szybko).

---

## 9. Otwarte pytania (z tablicy — do rozstrzygnięcia przed Fazą 4/5)

1. **Jakie warunki musi spełnić ceramik, żeby zostać „znawcą"?** (wprost
   zaznaczone na tablicy jako nierozstrzygnięte)
2. Czym dokładnie są Kroki 1–4 progresji?
3. Model rozliczeń znawców: „kursy w ramach za warsztaty" — barter czy udział w przychodzie?
4. Czy outlet obsługuje płatności i wysyłkę, czy tylko kontakt kupujący↔autor?
5. Pakiet startowy DIY — logistyka fizycznych zestawów (kto pakuje i wysyła)?
6. Cennik platformy dla pracowni (flat / per abonent / prowizja od outletu?)
7. Jedna globalna wiki czy wiki per pracownia z globalną bazą wspólną?

---

## 10. Metryki sukcesu (propozycja)

- **Pracownia:** liczba rozliczonych wypałów/msc, czas od wypału do odbioru,
  % pytań obsłużonych przez buddy bez udziału człowieka, churn abonentów.
- **Klient:** liczba aktywnych prac, ukończone kursy, powroty/tydzień.
- **Platforma:** liczba pracowni, MRR, GMV outletu.
