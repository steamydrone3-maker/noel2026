"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { flushDrafts } from "@/lib/entries";
import type { Member, Session } from "@/lib/types";

export type BookState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "nobook" }
  | { status: "ready"; session: Session; inviteCode: string };

/** Charge le livre de la personne connectée et ses membres. */
export function useBook() {
  const [state, setState] = useState<BookState>({ status: "loading" });

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { location.href = "/login"; return; }
    const userId = auth.user.id;

    const membership = await supabase.from("book_members").select("book_id").eq("user_id", userId).limit(1).maybeSingle();
    if (membership.error) return setState({ status: "error", message: membership.error.message });
    if (!membership.data) return setState({ status: "nobook" });
    const bookId = membership.data.book_id as string;

    const [book, members] = await Promise.all([
      supabase.from("books").select("invite_code").eq("id", bookId).single(),
      supabase.from("book_members").select("user_id, display_name").eq("book_id", bookId),
    ]);
    const error = book.error ?? members.error;
    if (error) return setState({ status: "error", message: error.message });

    await flushDrafts(bookId, userId); // avant d'ouvrir la page, pour ne pas renvoyer une vieille version après

    const list = (members.data ?? []) as Member[];
    const me = list.find((m) => m.user_id === userId) ?? { user_id: userId, display_name: "Moi" };
    const partner = list.find((m) => m.user_id !== userId) ?? null;
    setState({ status: "ready", session: { bookId, me, partner }, inviteCode: book.data?.invite_code ?? "" });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- les setState arrivent après les requêtes
    void load();
  }, [load]);

  // Tant que l'autre n'a pas rejoint, on revérifie au retour sur l'onglet.
  const waiting = state.status === "ready" && !state.session.partner;
  useEffect(() => {
    if (!waiting) return;
    const check = () => { if (document.visibilityState === "visible") void load(); };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [waiting, load]);

  return { state, reload: load };
}
