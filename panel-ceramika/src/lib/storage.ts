import { supabase } from "@/lib/supabase";

/**
 * Wgrywa zdjęcie do bucketu `zdjecia` (ścieżka zaczyna się od uid — wymóg polityk RLS)
 * i zwraca publiczny URL. Rzuca błąd z czytelnym komunikatem.
 */
export async function wgrajZdjecie(file: File, uid: string): Promise<string> {
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Zdjęcie może mieć maksymalnie 5 MB.");
  }
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const sciezka = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from("zdjecia").upload(sciezka, file, {
    cacheControl: "31536000",
    contentType: file.type || "image/jpeg",
  });
  if (error) throw new Error(`Nie udało się wgrać zdjęcia: ${error.message}`);
  return supabase.storage.from("zdjecia").getPublicUrl(sciezka).data.publicUrl;
}
