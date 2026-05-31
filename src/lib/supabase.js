// Supabase client stub.
//
// This file is intentionally thin: the rest of the app talks to it through
// the modules in src/api/*.js. When you wire up your self-hosted Supabase
// instance, set VITE_USE_SUPABASE=true and fill VITE_SUPABASE_URL +
// VITE_SUPABASE_ANON_KEY in .env. The api/* modules will switch from mock
// data to real queries automatically.

import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const useSupabase =
  String(import.meta.env.VITE_USE_SUPABASE).toLowerCase() === "true" &&
  Boolean(url) &&
  Boolean(anonKey);

export const supabase = useSupabase ? createClient(url, anonKey) : null;

if (!useSupabase) {
  // eslint-disable-next-line no-console
  console.info(
    "[studenthub] Running with mock data. Set VITE_USE_SUPABASE=true in .env to use Supabase."
  );
}
