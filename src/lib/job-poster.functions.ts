import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { canExposeJobPoster } from "@/lib/job-poster-access";

export const getPublicJobPosterUrl = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ path: z.string().min(1).max(1024) }).parse(input))
  .handler(async ({ data }) => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) return null;

    const publicClient = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
            headers.delete("Authorization");
          }
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });

    const { data: job, error: jobError } = await publicClient
      .from("jobs")
      .select("poster_path, is_public, status")
      .eq("poster_path", data.path)
      .limit(1)
      .maybeSingle();
    if (jobError || !job || !job.poster_path || !canExposeJobPoster(job.is_public, job.status)) return null;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed, error: signedError } = await supabaseAdmin.storage
      .from("job-posters")
      .createSignedUrl(job.poster_path, 3600);
    if (signedError) return null;
    return signed.signedUrl;
  });