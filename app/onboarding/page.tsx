"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [createdCode, setCreatedCode] = useState("");
  const [error, setError] = useState("");

  // Déjà un livre ? On y va directement.
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setName((n) => n || String(user.user_metadata?.name ?? ""));
      const { data } = await supabase.from("book_members").select("book_id").eq("user_id", user.id).limit(1).maybeSingle();
      if (data) router.replace("/livre");
    })();
  }, [supabase, router]);

  async function createBook() {
    setError("");
    const { data, error } = await supabase.rpc("create_book", { p_name: name });
    if (error) return setError(error.message);
    const { data: book } = await supabase.from("books").select("invite_code").eq("id", data).single();
    setCreatedCode(book?.invite_code ?? "");
  }

  async function joinBook() {
    setError("");
    const { error } = await supabase.rpc("join_book", { p_code: code, p_name: name });
    if (error) return setError(error.message);
    router.push("/livre");
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <section className="card w-full max-w-xl p-6 md:p-9">
        <h1 className="text-4xl">Préparons notre livre</h1>
        <label className="mt-6 block font-bold">Votre prénom
          <input className="input mt-1" value={name} onChange={e => setName(e.target.value)} />
        </label>
        {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
        {createdCode ? (
          <div className="mt-7 text-center">
            <p className="font-bold text-[#8a5a2b]">Envoyez ce code à l’autre moitié de votre cœur</p>
            <div className="my-4 rounded-2xl border-2 border-dashed border-[#f2b33d] bg-[#fff8ec] py-5 text-3xl font-black tracking-widest">{createdCode}</div>
            <button className="btn btn-honey" onClick={() => navigator.clipboard.writeText(createdCode)}>Copier le code 📋</button>
            <button className="btn btn-primary ml-2" onClick={() => router.push("/livre")}>Ouvrir le livre</button>
          </div>
        ) : (
          <div className="mt-7 grid gap-4 md:grid-cols-2">
            <button className="card p-5 text-left hover:-translate-y-1" onClick={createBook} disabled={!name}>
              <span className="text-3xl">🎁</span><h2 className="mt-2 text-xl">Créer notre livre</h2><p className="mt-1 text-sm text-[#8a5a2b]">Je commence et je partage le code.</p>
            </button>
            <div className="card p-5">
              <span className="text-3xl">🔑</span><h2 className="mt-2 text-xl">J’ai un code</h2>
              <input className="input mt-3" placeholder="MIEL-XXXX" value={code} onChange={e => setCode(e.target.value.toUpperCase())} />
              <button className="btn btn-honey mt-3 w-full" onClick={joinBook} disabled={!name || !code}>Rejoindre</button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
