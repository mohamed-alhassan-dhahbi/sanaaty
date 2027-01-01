"use client";

import { useState, type FormEvent } from "react";

export function FooterContactForm() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setPending(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: "Contact depuis le pied de page",
          message: message.trim(),
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        message?: string;
      } | null;

      if (!response.ok) {
        setFeedback({
          kind: "error",
          text:
            data?.message ||
            "L'envoi a échoué. Veuillez réessayer dans quelques instants.",
        });
        return;
      }

      setFeedback({
        kind: "success",
        text: data?.message || "Votre message a bien été envoyé.",
      });
      setName("");
      setEmail("");
      setMessage("");
    } catch {
      setFeedback({
        kind: "error",
        text: "Impossible de joindre le serveur pour le moment.",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="w-full sm:w-auto">
      <div className="flex flex-wrap items-center gap-3 sm:justify-end">
        <span className="text-caption text-white/80">
          Une question ou une suggestion ?
        </span>
        <button
          type="button"
          onClick={() => {
            setOpen((prev) => !prev);
            setFeedback(null);
          }}
          aria-expanded={open}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-brand-cyan/60 bg-brand-cyan/15 px-3 py-1.5 text-xs font-medium text-brand-cyan transition-colors hover:bg-brand-cyan hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan"
        >
          Envoyez-nous un e-mail
        </button>
      </div>

      {open && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 w-full max-w-md space-y-2.5 rounded-xl border border-white/15 bg-white/10 p-4 text-left backdrop-blur-sm sm:ml-auto"
        >
          <p className="text-xs font-semibold text-brand-cyan">
            Écrire à l’équipe Sana3ty
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              required
              maxLength={120}
              placeholder="Votre nom"
              aria-label="Votre nom"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-lg border border-white/25 bg-black/25 px-3 py-2 text-xs text-white placeholder:text-white/55 focus:border-brand-cyan focus:outline-none"
            />
            <input
              type="email"
              required
              maxLength={150}
              placeholder="Votre e-mail"
              aria-label="Votre e-mail"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-lg border border-white/25 bg-black/25 px-3 py-2 text-xs text-white placeholder:text-white/55 focus:border-brand-cyan focus:outline-none"
            />
          </div>
          <textarea
            required
            rows={3}
            maxLength={2000}
            placeholder="Votre message…"
            aria-label="Votre message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            className="w-full rounded-lg border border-white/25 bg-black/25 px-3 py-2 text-xs text-white placeholder:text-white/55 focus:border-brand-cyan focus:outline-none"
          />
          {feedback && (
            <p
              role={feedback.kind === "error" ? "alert" : "status"}
              className={`text-xs ${
                feedback.kind === "error" ? "text-red-300" : "text-brand-cyan"
              }`}
            >
              {feedback.text}
            </p>
          )}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="cursor-pointer rounded-lg px-3 py-1.5 text-xs text-white/75 hover:text-white"
            >
              Fermer
            </button>
            <button
              type="submit"
              disabled={pending}
              className="cursor-pointer rounded-lg bg-brand-cyan px-3.5 py-1.5 text-xs font-semibold text-brand-primary transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {pending ? "Envoi…" : "Envoyer"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
