import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const sky = "bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-300";
const orange = "bg-orange-100 text-orange-800 dark:bg-orange-400/15 dark:text-orange-300";
const emerald = "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300";
const teal = "bg-teal-100 text-teal-800 dark:bg-teal-400/15 dark:text-teal-300";
const pink = "bg-pink-100 text-pink-800 dark:bg-pink-400/15 dark:text-pink-300";
const red = "bg-red-100 text-red-800 dark:bg-red-400/15 dark:text-red-300";
const amber = "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300";
const violet = "bg-violet-100 text-violet-800 dark:bg-violet-400/15 dark:text-violet-300";
const szary = "bg-muted text-muted-foreground";

const kolory: Record<string, string> = {
  "przyjęte": szary,
  "zaplanowane": sky,
  "w piecu": orange,
  "do odbioru": emerald,
  "do wysyłki": teal,
  "wysyłka": teal,
  "odbiór": szary,
  "sklep": pink,
  "klient": sky,
  "wysylka": teal,
  "asap": red,
  "fluidowe": sky,
  "proszkowe": amber,
  "glina": orange,
  "rozliczone": "bg-secondary text-secondary-foreground",
  "aktywny": emerald,
  "wygasa": amber,
  "nieaktywny": szary,
  "schnie": sky,
  "do retuszu": amber,
  "na biskwit": orange,
  "do szkliwienia": violet,
  "gotowe": emerald,
  "przed 1 wypałem": szary,
  "1 wypał in progress": orange,
  "biskwit odebrany": violet,
  "2 wypał in progress": orange,
  "opłacone": emerald,
  "do zapłaty": amber,
  "ASAP": red,
  "standard": szary,
  "zlecony": violet,
};

export function StatusBadge({ value, className, children }: { value: string; className?: string; children?: React.ReactNode }) {
  return <Badge className={cn("border-transparent", kolory[value] ?? "bg-muted", className)}>{children ?? value}</Badge>;
}
