"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Row, SaveStatus, Session } from "@/lib/types";

const COLUMNS = "page_id, slot, data, sealed";
type Rows = Record<string, Row>;

// ───────────── Brouillons locaux (réponses pas encore envoyées) ─────────────
type Draft = { data: Record<string, unknown>; sealed: boolean };
const draftKey = (bookId: string, pageId: string, slot: string) => `nh-draft:${bookId}:${pageId}:${slot}`;

function readDraft(key: string): Draft | null {
  try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; }
}
function writeDraft(key: string, draft: Draft | null) {
  try {
    if (draft) localStorage.setItem(key, JSON.stringify(draft)); else localStorage.removeItem(key);
  } catch { /* stockage plein ou bloqué : la sauvegarde en ligne continue */ }
}

async function upsert(bookId: string, pageId: string, slot: string, draft: Draft, userId: string) {
  return createClient().from("entries").upsert({
    book_id: bookId, page_id: pageId, slot, data: draft.data, sealed: draft.sealed,
    updated_by: userId, updated_at: new Date().toISOString(),
  });
}

/** Envoie les brouillons restés sur l'appareil (réseau coupé, onglet fermé trop vite). */
export async function flushDrafts(bookId: string, userId: string) {
  const prefix = `nh-draft:${bookId}:`;
  for (const key of Object.keys(localStorage).filter((k) => k.startsWith(prefix) && k.endsWith(`:${userId}`))) {
    const pageId = key.slice(prefix.length, -(userId.length + 1));
    const raw = localStorage.getItem(key);
    const draft = readDraft(key);
    if (!draft) continue;
    const { data: server, error } = await createClient().from("entries").select("sealed")
      .eq("book_id", bookId).eq("page_id", pageId).eq("slot", userId).maybeSingle();
    if (error) return;
    if (server?.sealed && !draft.sealed) { writeDraft(key, null); continue; } // déjà scellé ailleurs
    const res = await upsert(bookId, pageId, userId, draft, userId);
    if (!res.error && localStorage.getItem(key) === raw) writeDraft(key, null);
  }
}

// ───────────── Lecture + temps réel ─────────────
/** Réponses d'une page (ou de tout le livre si pageId est absent), tenues à jour en direct. */
export function useRows(bookId: string, pageId?: string) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const generation = useRef(0); // une sauvegarde pendant une lecture rend cette lecture périmée

  const refresh = useCallback(async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const started = generation.current;
      let query = createClient().from("entries").select(COLUMNS).eq("book_id", bookId);
      if (pageId) query = query.eq("page_id", pageId);
      const { data, error } = await query;
      if (error) { setError(error.message); return; }
      if (started !== generation.current) continue;
      setError("");
      setRows((data ?? []) as Row[]);
      return;
    }
  }, [bookId, pageId]);

  const patch = useCallback((row: Row) => {
    generation.current++;
    setRows((old) => [...(old ?? []).filter((r) => r.page_id !== row.page_id || r.slot !== row.slot), row]);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- les setState arrivent après la requête
    void refresh();
    const channel = supabase
      .channel(`entries-${bookId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "entries", filter: `book_id=eq.${bookId}` }, (payload) => {
        if (!pageId || (payload.new as Partial<Row>)?.page_id === pageId) void refresh();
      })
      .subscribe();
    // Filet de sécurité si le temps réel est coupé
    const visible = () => { if (document.visibilityState === "visible") void refresh(); };
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("online", visible);
    const poll = setInterval(visible, 30_000);
    return () => {
      void supabase.removeChannel(channel);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("online", visible);
      clearInterval(poll);
    };
  }, [bookId, pageId, refresh]);

  const bySlot = useMemo<Rows>(() => Object.fromEntries((rows ?? []).map((r) => [r.slot, r])), [rows]);
  return { rows: rows ?? [], bySlot, loaded: rows !== null, error, refresh, patch };
}

// ───────────── Ma réponse personnelle (slot = mon identifiant) ─────────────
export function useMyEntry<T extends object>(session: Session, pageId: string, empty: T) {
  const { bookId, me, partner } = session;
  const userId = me.user_id;
  const key = draftKey(bookId, pageId, userId);
  const { bySlot, loaded, error, refresh, patch } = useRows(bookId, pageId);
  const [local, setLocal] = useState<Draft | null>(() => readDraft(key));
  const [status, setStatus] = useState<SaveStatus>("idle");
  const latest = useRef<Draft | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const push = useCallback(async function send(): Promise<void> {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    const draft = latest.current;
    if (!draft) return;
    if (!navigator.onLine) { setStatus("offline"); return; }
    setStatus("saving");
    const res = await upsert(bookId, pageId, userId, draft, userId);
    if (latest.current !== draft) return; // une version plus récente est déjà prévue
    if (res.error) {
      setStatus("error");
      timer.current = setTimeout(() => void send(), 8000);
      return;
    }
    latest.current = null;
    writeDraft(key, null);
    patch({ page_id: pageId, slot: userId, data: draft.data, sealed: draft.sealed });
    setLocal(null);
    setStatus("saved");
    void refresh(); // l'autre a peut-être répondu entre-temps
  }, [bookId, pageId, userId, key, patch, refresh]);

  const server = bySlot[userId];
  const current = server?.sealed && !local?.sealed ? server : local ?? server;
  const data = { ...empty, ...(current?.data ?? {}) } as T;
  const sealed = current?.sealed ?? false;

  const save = (next: T, seal = sealed) => {
    const draft: Draft = { data: next as Record<string, unknown>, sealed: seal };
    latest.current = draft;
    writeDraft(key, draft);
    setLocal(draft);
    if (timer.current) clearTimeout(timer.current);
    if (seal && !sealed) void push(); else timer.current = setTimeout(() => void push(), 900);
  };

  useEffect(() => {
    const now = () => void push();
    window.addEventListener("online", now);
    window.addEventListener("pagehide", now);
    return () => {
      window.removeEventListener("online", now);
      window.removeEventListener("pagehide", now);
      if (timer.current) void push(); // on quitte la page : on envoie tout de suite
    };
  }, [push]);

  const other = partner ? bySlot[partner.user_id] : undefined;
  return {
    data, sealed, save, status, loaded, error, refresh,
    other: { ...empty, ...(other?.data ?? {}) } as T,
    otherSealed: other?.sealed ?? false,
  };
}

// ───────────── Réponse commune (slot = 'shared') ─────────────
/** Chaque modification est rejouée sur la dernière version en ligne : on ne s'écrase pas l'un l'autre. */
export function useSharedEntry<T extends object>(session: Session, pageId: string, empty: T) {
  const { bookId, me } = session;
  const userId = me.user_id;
  const { bySlot, loaded, error, refresh, patch } = useRows(bookId, pageId);
  const [pending, setPending] = useState<((d: T) => T)[]>([]);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const queue = useRef<((d: T) => T)[]>([]);
  const running = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const base = useRef(empty);

  const push = useCallback(async function send(): Promise<void> {
    if (running.current || !queue.current.length) return;
    if (!navigator.onLine) { setStatus("offline"); return; }
    running.current = true;
    setStatus("saving");
    while (queue.current.length) {
      const ops = [...queue.current];
      const read = await createClient().from("entries").select(COLUMNS)
        .eq("book_id", bookId).eq("page_id", pageId).eq("slot", "shared").maybeSingle();
      const start = { ...base.current, ...((read.data?.data as object) ?? {}) } as T;
      const next = ops.reduce((d, op) => op(d), start) as Record<string, unknown>;
      const res = read.error ? read : await upsert(bookId, pageId, "shared", { data: next, sealed: false }, userId);
      if (res.error) {
        running.current = false;
        setStatus("error");
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => void send(), 8000);
        return;
      }
      queue.current = queue.current.slice(ops.length);
      patch({ page_id: pageId, slot: "shared", data: next, sealed: false });
      setPending(queue.current);
    }
    running.current = false;
    setStatus("saved");
  }, [bookId, pageId, userId, patch]);

  const change = useCallback((op: (d: T) => T) => {
    queue.current = [...queue.current, op];
    setPending(queue.current);
    void push();
  }, [push]);

  useEffect(() => {
    const now = () => void push();
    window.addEventListener("online", now);
    return () => { window.removeEventListener("online", now); if (timer.current) clearTimeout(timer.current); };
  }, [push]);

  const data = pending.reduce((d, op) => op(d), { ...empty, ...(bySlot.shared?.data ?? {}) } as T);
  return { data, change, status, loaded, error, refresh };
}
