import { createClient } from "@supabase/supabase-js";

// 3. Verify exactly: process.env.NEXT_PUBLIC_SUPABASE_URL and process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;

// 5. Add temporary console logs
if (typeof window !== "undefined") {
  console.log("--- Supabase Browser Client Diagnostics ---");
  console.log("Supabase URL:", supabaseUrl);
  console.log("Anon key exists?", !!supabaseAnonKey);
  console.log("URL starts with https:// ?", supabaseUrl?.startsWith("https://"));
  console.log("-------------------------------------------");
}

// 6. Clean standard Supabase browser client implementation
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
