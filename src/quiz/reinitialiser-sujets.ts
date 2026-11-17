import { clientSupabase } from "../lib/supabase.js";

const supabase = clientSupabase();
const a = await supabase.from("articles").update({ sujet_id: null }).not("sujet_id", "is", null);
const s = await supabase.from("sujets").delete().gte("id", 0);
console.log("articles détachés :", a.error?.message ?? "ok", "| sujets supprimés :", s.error?.message ?? "ok");
