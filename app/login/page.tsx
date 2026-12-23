"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function french(message: string) {
  if (/invalid login/i.test(message)) return "E-mail ou mot de passe incorrect.";
  if (/already registered/i.test(message)) return "Un compte existe déjà avec cet e-mail. Va sur « Me connecter ».";
  if (/not confirmed/i.test(message)) return "Ouvre d’abord l’e-mail de confirmation, puis reconnecte-toi.";
  if (/rate limit/i.test(message)) return "Trop d’essais : attends un peu avant de recommencer.";
  return message;
}

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [tab, setTab] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(""); setInfo("");
    if (tab === "signup") {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: `${location.origin}/auth/callback` } });
      if (error) setError(french(error.message));
      else if (!data.session) setInfo("Compte créé ! Ouvre l’e-mail de confirmation, puis reviens te connecter.");
      else router.push("/onboarding");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(french(error.message)); else router.push("/livre");
    }
    setLoading(false);
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <form onSubmit={submit} className="card w-full max-w-md p-6 md:p-8">
        <div className="mb-6 text-center">
          <span className="text-5xl">🐻</span>
          <h1 className="mt-3 text-4xl">Bienvenue chez nous</h1>
        </div>
        <div className="mb-5 grid grid-cols-2 rounded-full bg-[#fff2d7] p-1">
          <button type="button" onClick={() => setTab("signup")} className={`rounded-full py-2 font-black ${tab === "signup" ? "bg-white shadow" : ""}`}>Créer mon compte</button>
          <button type="button" onClick={() => setTab("login")} className={`rounded-full py-2 font-black ${tab === "login" ? "bg-white shadow" : ""}`}>Me connecter</button>
        </div>
        {tab === "signup" && <label className="mb-3 block font-bold">Prénom<input className="input mt-1" value={name} onChange={e => setName(e.target.value)} required /></label>}
        <label className="mb-3 block font-bold">E-mail<input className="input mt-1" type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
        <label className="mb-5 block font-bold">Mot de passe<input className="input mt-1" type="password" minLength={6} value={password} onChange={e => setPassword(e.target.value)} required /></label>
        {error && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
        {info && <p role="status" className="mb-4 rounded-xl bg-[#fff2d7] p-3 text-sm font-bold">{info}</p>}
        <button disabled={loading} className="btn btn-primary w-full">{loading ? "Un instant…" : tab === "signup" ? "Entrer dans notre histoire" : "Ouvrir notre livre"}</button>
      </form>
    </main>
  );
}
