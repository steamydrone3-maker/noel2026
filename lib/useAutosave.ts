"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Status = "idle" | "saving" | "saved" | "offline" | "error";
const QUEUE_KEY = "nh-queue";

export function useAutosave(bookId: string, pageId: string, slot: string) {
  const supabase = createClient();
  const [status, setStatus] = useState<Status>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<{ data: unknown; sealed?: boolean } | null>(null);

  const push = useCallback(async () => {
    if (!latest.current) return;
    const row = {
      book_id: bookId, page_id: pageId, slot,
      data: latest.current.data, sealed: latest.current.sealed ?? false,
      updated_at: new Date().toISOString(),
    };
    if (!navigator.onLine) {
      enqueue(row); setStatus("offline"); return;
    }
    setStatus("saving");
    const { error } = await supabase.from("entries").upsert(row);
    setStatus(error ? "error" : "saved");
    if (error) enqueue(row);
  }, [bookId, pageId, slot, supabase]);

  const save = useCallback((data: unknown, sealed?: boolean) => {
    latest.current = { data, sealed };
    localStorage.setItem(`nh-${bookId}-${pageId}-${slot}`, JSON.stringify(data));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(push, 900);
  }, [bookId, pageId, slot, push]);

  useEffect(() => {
    const flush = async () => {
      const q = JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
      if (!q.length) return;
      const { error } = await supabase.from("entries").upsert(q);
      if (!error) { localStorage.removeItem(QUEUE_KEY); setStatus("saved"); }
    };
    window.addEventListener("online", flush);
    void flush();
    return () => window.removeEventListener("online", flush);
  }, [supabase]);

  return { save, status };
}

function enqueue(row: Record<string, unknown>) {
  const q = JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]") as Record<string, unknown>[];
  const i = q.findIndex((r) => r.book_id === row.book_id && r.page_id === row.page_id && r.slot === row.slot);
  if (i >= 0) q[i] = row; else q.push(row);
  localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
}
