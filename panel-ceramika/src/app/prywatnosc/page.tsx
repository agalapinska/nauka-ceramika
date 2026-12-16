import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Polityka prywatności — Panel Ceramika" };

const sekcje: { tytul: string; tresc: string }[] = [
  {
    tytul: "1. Kto przetwarza Twoje dane",
    tresc:
      "Administratorem danych jest pracownia ceramiczna prowadząca ten panel (dane kontaktowe pracowni znajdziesz w jej siedzibie oraz w sekcji Wiki po zalogowaniu). Panel służy wyłącznie do obsługi członków pracowni: rozliczania wypałów, zapisów na warsztaty i komunikacji wokół Twoich prac.",
  },
  {
    tytul: "2. Jakie dane zbieramy i po co",
    tresc:
      "Imię i nazwisko, adres e-mail oraz opcjonalnie telefon — żeby prowadzić Twoje konto, rozliczać prace (glina, wypały, szkliwa), zapisywać Cię na warsztaty i powiadamiać, że praca czeka do odbioru. Dodatkowo przechowujemy dane, które sama/sam wprowadzasz: opisy prac, zdjęcia, wpisy w galerii, pytania do pracowni.",
  },
  {
    tytul: "3. Gdzie dane są przechowywane",
    tresc:
      "W bazie danych Supabase na serwerach w Unii Europejskiej (Frankfurt, region eu-central-1). Dostęp do danych innych osób ma wyłącznie pracownia (właściciel panelu); Ty widzisz tylko swoje dane oraz wspólne treści (wiki, galeria, warsztaty).",
  },
  {
    tytul: "4. Jak długo trzymamy dane",
    tresc:
      "Przez czas posiadania konta. Gdy poprosisz o usunięcie konta (mailowo lub osobiście w pracowni), usuniemy konto wraz z pracami, wpisami i zdjęciami; dane rozliczeniowe możemy zachować tak długo, jak wymagają tego przepisy podatkowe.",
  },
  {
    tytul: "5. Twoje prawa",
    tresc:
      "Masz prawo dostępu do swoich danych, ich poprawienia (zakładka Moje konto), ograniczenia przetwarzania, przeniesienia oraz usunięcia. Masz też prawo wniesienia skargi do Prezesa Urzędu Ochrony Danych Osobowych (uodo.gov.pl).",
  },
  {
    tytul: "6. Pliki cookie i statystyki",
    tresc:
      "Panel używa wyłącznie technicznego zapisu sesji logowania w Twojej przeglądarce (localStorage). Nie używamy cookies reklamowych ani nie sprzedajemy danych nikomu.",
  },
];

export default function Prywatnosc() {
  return (
    <div className="flex flex-1 flex-col items-center px-4 py-12">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 size-14 rounded-full bg-primary" />
        <h1 className="text-3xl font-semibold tracking-tight">Polityka prywatności</h1>
        <p className="mt-2 max-w-md text-muted-foreground">Krótko i po ludzku — co dzieje się z Twoimi danymi w Panelu Ceramika.</p>
      </div>
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
            <ShieldCheck className="size-5" />
          </div>
          <CardTitle className="text-xl">Zasady przetwarzania danych</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {sekcje.map((s) => (
            <div key={s.tytul}>
              <h2 className="mb-1 text-sm font-semibold">{s.tytul}</h2>
              <p className="text-sm text-muted-foreground">{s.tresc}</p>
            </div>
          ))}
          <Button render={<Link href="/logowanie/" />} nativeButton={false} variant="outline" className="w-full">
            <ArrowLeft className="size-4" /> Wróć do logowania
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
