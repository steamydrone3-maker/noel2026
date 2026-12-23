"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** Liens temporaires (1 h) vers les photos du bucket privé. */
export function usePhotoUrls(paths: string[]) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const key = [...paths].sort().join("|");
  useEffect(() => {
    if (!key) return;
    let alive = true;
    const load = async () => {
      const { data } = await createClient().storage.from("photos").createSignedUrls(key.split("|"), 3600);
      if (alive && data) setUrls(Object.fromEntries(data.flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl]] : []))));
    };
    void load();
    const again = setInterval(load, 50 * 60_000);
    return () => { alive = false; clearInterval(again); };
  }, [key]);
  return urls;
}
