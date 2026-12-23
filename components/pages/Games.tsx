"use client";

import { useMyEntry } from "@/lib/entries";
import type { Texts } from "@/lib/types";
import { Loadable, SealButton } from "../ui";
import type { PageProps } from "./Written";

const count = (t: Record<string, unknown>) => Object.values(t).filter((v) => String(v ?? "").trim()).length;

function Banner({ mine, theirs, name }: { mine: boolean; theirs: boolean; name: string }) {
  if (mine && theirs) return null;
  return <p className="mb-5 rounded-2xl bg-[#fff2d7] p-4 text-center font-bold">{mine ? `C'est noté ! On attend les choix de ${name}.` : theirs ? `${name} a terminé. À toi, sans tricher !` : "Vos choix restent secrets jusqu'à ce que vous ayez tous les deux fini."}</p>;
}

/** « Qui de nous deux ? » et « Tu préfères… » : deux boutons par ligne, révélation à la fin. */
export function ChoicePage({ page, session }: PageProps) {
  const entry = useMyEntry<{ picks: Record<string, string | number> }>(session, page.id, { picks: {} });
  const items = page.items ?? [];
  const who = page.type === "whoofus";
  const name = session.partner?.display_name ?? "l'autre";
  const mineDone = count(entry.data.picks) >= items.length;
  const theirsDone = count(entry.other.picks) >= items.length;
  const done = mineDone && theirsDone;
  // « me » pour l'un correspond à « partner » pour l'autre
  const theirPick = (i: number) => {
    const p = entry.other.picks[i];
    return who ? (p === "me" ? "partner" : "me") : p;
  };
  const agreed = items.filter((_, i) => entry.data.picks[i] === theirPick(i)).length;

  return (
    <Loadable entry={entry}>
      <Banner mine={mineDone} theirs={theirsDone} name={name} />
      {done && <p className="reveal mb-5 text-center text-2xl font-bold">{who ? `D’accord sur ${agreed} réponses sur ${items.length}` : `${Math.round((agreed / items.length) * 100)} % de compatibilité`} 💛</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((item, i) => {
          const options = who
            ? [{ v: "me", t: session.me.display_name }, { v: "partner", t: session.partner?.display_name ?? "Toi" }]
            : item.split("|").map((t, v) => ({ v, t: t.trim() }));
          const same = entry.data.picks[i] === theirPick(i);
          return (
            <article key={item} className="card p-5">
              {who && <p className="mb-4 font-bold">{i + 1}. Qui de nous deux{item.replace(/^…/, "")}</p>}
              <div className="grid grid-cols-2 gap-2">
                {options.map((o) => (
                  <button key={o.v} disabled={done} aria-pressed={entry.data.picks[i] === o.v} onClick={() => entry.save({ picks: { ...entry.data.picks, [i]: o.v } })}
                    className={`btn !opacity-100 ${who ? "" : "min-h-20"} ${entry.data.picks[i] === o.v ? "btn-honey" : "border border-[#ead9bc] bg-white"}`}>{o.t}</button>
                ))}
              </div>
              {done && <p className="mt-3 text-center text-sm font-bold">{same ? "D’accord ✅" : `${name} a choisi « ${options.find((o) => o.v === theirPick(i))?.t} » 😂`}</p>}
            </article>
          );
        })}
      </div>
    </Loadable>
  );
}

const plain = (s = "") => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}\p{Extended_Pictographic}]+/gu, " ").replace(/^(le|la|les|l|un|une|des|du|de|mon|ma|mes) /, "").trim();
const matches = (guess?: string, truth?: string) => plain(guess) !== "" && plain(guess) === plain(truth);

export function GuessPage({ page, session }: PageProps) {
  const entry = useMyEntry<{ mine: Texts; guessOther: Texts; ok: Record<string, boolean> }>(session, page.id, { mine: {}, guessOther: {}, ok: {} });
  const items = page.items ?? [];
  const name = session.partner?.display_name ?? "l'autre";
  const ready = count(entry.data.mine) >= items.length && count(entry.data.guessOther) >= items.length;
  const done = entry.sealed && entry.otherSealed;
  // Chacun peut valider une réponse presque juste de l'autre (« bleu » / « bleu ciel »)
  const myPoint = (i: number) => entry.other.ok[i] ?? matches(entry.data.guessOther[i], entry.other.mine[i]);
  const theirPoint = (i: number) => entry.data.ok[i] ?? matches(entry.other.guessOther[i], entry.data.mine[i]);

  return (
    <Loadable entry={entry}>
      <Banner mine={entry.sealed} theirs={entry.otherSealed} name={name} />
      {done && <p className="reveal mb-5 text-center text-2xl font-bold">{session.me.display_name} {items.filter((_, i) => myPoint(i)).length}/{items.length} · {name} {items.filter((_, i) => theirPoint(i)).length}/{items.length} 💛</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((item, i) => (
          <article key={item} className="card p-5">
            <p className="mb-3 font-bold">{i + 1}. {item}</p>
            {!done ? (
              <div className="grid gap-3">
                <label className="text-sm font-bold">Ma réponse
                  <input className="input handwritten mt-1 text-xl font-normal" disabled={entry.sealed} value={entry.data.mine[i] ?? ""} onChange={(e) => entry.save({ ...entry.data, mine: { ...entry.data.mine, [i]: e.target.value } })} /></label>
                <label className="text-sm font-bold">Ce que {name} va répondre
                  <input className="input handwritten mt-1 text-xl font-normal" disabled={entry.sealed} value={entry.data.guessOther[i] ?? ""} onChange={(e) => entry.save({ ...entry.data, guessOther: { ...entry.data.guessOther, [i]: e.target.value } })} /></label>
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                <p><strong>{name} :</strong> <span className="handwritten text-xl">{entry.other.mine[i]}</span><br />Tu avais dit « {entry.data.guessOther[i]} » {myPoint(i) ? "✅" : "❌"}</p>
                <p><strong>{session.me.display_name} :</strong> <span className="handwritten text-xl">{entry.data.mine[i]}</span><br />{name} avait dit « {entry.other.guessOther[i]} » {theirPoint(i) ? "✅" : "❌"}</p>
                <button className="font-bold text-[#c8323c] underline" onClick={() => entry.save({ ...entry.data, ok: { ...entry.data.ok, [i]: !theirPoint(i) } })}>{theirPoint(i) ? "Finalement, non" : "Allez, je compte juste"}</button>
              </div>
            )}
          </article>
        ))}
      </div>
      {!entry.sealed && <SealButton label={ready ? "J’ai fini, on compare !" : "Remplis toutes les cases pour comparer"} disabled={!ready} warning="Tes réponses ne pourront plus changer. On compare ?" onSeal={() => entry.save(entry.data, true)} />}
    </Loadable>
  );
}
