import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookPage } from "@/components/BookPage";
import { ALL_PAGES } from "@/content/book";

export function generateStaticParams() {
  return ALL_PAGES.map((p) => ({ pageId: p.id }));
}

export default function Page({ params }: PageProps<"/livre/[pageId]">) {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center">Préparation de la page…</main>}>
      {params.then(({ pageId }) => {
        if (!ALL_PAGES.some((p) => p.id === pageId)) notFound();
        return <BookPage key={pageId} pageId={pageId} />;
      })}
    </Suspense>
  );
}
