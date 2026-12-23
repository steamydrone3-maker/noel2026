"use client";

import { useEffect } from "react";
import { ALL_PAGES, type PageType } from "@/content/book";
import { useBook } from "@/lib/useBook";
import { PageShell } from "./PageShell";
import { LoadError, NoBook } from "./ui";
import { DrawingPage } from "./pages/DrawingPage";
import { ChoicePage, GuessPage } from "./pages/Games";
import { AdventPage, BingoPage, HoneyJarPage, PhotoPage } from "./pages/Shared";
import { LetterPage, PourToiPage, QuestionPage, type PageProps } from "./pages/Written";

const COMPONENTS: Record<PageType, React.ComponentType<PageProps>> = {
  questions: QuestionPage, pourtoi: PourToiPage, letter: LetterPage,
  whoofus: ChoicePage, rather: ChoicePage, guess: GuessPage,
  bingo: BingoPage, advent: AdventPage, honeyjar: HoneyJarPage,
  photo: PhotoPage, drawing: DrawingPage,
};

export function BookPage({ pageId }: { pageId: string }) {
  const { state, reload } = useBook();
  const index = ALL_PAGES.findIndex((p) => p.id === pageId);
  const page = ALL_PAGES[index];
  useEffect(() => { try { localStorage.setItem("nh-last-page", pageId); } catch {} }, [pageId]);

  if (state.status === "nobook") return <NoBook />;
  const link = (i: number) => (ALL_PAGES[i] ? `/livre/${ALL_PAGES[i].id}` : undefined);
  const Content = COMPONENTS[page.type];
  return (
    <PageShell title={page.title} intro={page.intro} variant={page.variant} previous={link(index - 1)} next={link(index + 1)}>
      {state.status === "loading" && <p className="text-center">Préparation de la page…</p>}
      {state.status === "error" && <LoadError message={state.message} retry={reload} />}
      {state.status === "ready" && <Content key={page.id} page={page} session={state.session} />}
    </PageShell>
  );
}
