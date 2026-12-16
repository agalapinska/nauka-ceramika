import { createClient } from "@supabase/supabase-js";

/** Klucz publiczny (publishable) — bezpieczny w kodzie frontendu; dostęp do danych pilnują polityki RLS. */
const URL = "https://jvilvxdypgcgpjlybfcq.supabase.co";
const KEY = "sb_publishable_AsgxL9MwXxcNIKJscYLpmQ_gCnBWkzT";

export const supabase = createClient(URL, KEY);
