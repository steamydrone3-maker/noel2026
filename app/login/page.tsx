"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [tab, setTab] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [todoStatus, setTodoStatus] = useState("Test Supabase…");

  useEffect(() => {
    supabase
      .from("todos")
      .select("title")
      .limit(1)
      .single()
      .then(({ data, error }) => {
        setTodoStatus(error ? `Connexion database: ${error.message}` : `Supabase: ${data?.title}`);
      });
  }, [supabase]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    if (tab === "signup") {
      const { error } = await supabase.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: `${location.origin}/auth/callback` } });
      if (error) setError(error.message); else router.push("/onboarding");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message); else router.push("/livre");
    }
    setLoading(false);
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <form onSubmit={submit} className="card w-full max-w-md p-6 md:p-8">
        <div className="mb-6 text-center">
          <span className="text-5xl">🐻</span>
          <h1 className="mt-3 text-4xl">Bienvenue chez nous</h1>
          <p className="mt-3 text-sm font-bold text-[#8a5a2b]">{todoStatus}</p>
        </div>
        <div className="mb-5 grid grid-cols-2 rounded-full bg-[#fff2d7] p-1">
          <button type="button" onClick={() => setTab("signup")} className={`rounded-full py-2 font-black ${tab === "signup" ? "bg-white shadow" : ""}`}>Créer mon compte</button>
          <button type="button" onClick={() => setTab("login")} className={`rounded-full py-2 font-black ${tab === "login" ? "bg-white shadow" : ""}`}>Me connecter</button>
        </div>
        {tab === "signup" && <label className="mb-3 block font-bold">Prénom<input className="input mt-1" value={name} onChange={e => setName(e.target.value)} required /></label>}
        <label className="mb-3 block font-bold">E-mail<input className="input mt-1" type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
        <label className="mb-5 block font-bold">Mot de passe<input className="input mt-1" type="password" minLength={6} value={password} onChange={e => setPassword(e.target.value)} required /></label>
        {error && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
        <button disabled={loading} className="btn btn-primary w-full">{loading ? "Un instant…" : tab === "signup" ? "Entrer dans notre histoire" : "Ouvrir notre livre"}</button>
      </form>
    </main>
  );
}
