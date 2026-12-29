"use client";
import { useState } from "react";

export function Flashcards({ cards, sample = false }: { cards: { front: string; back: string }[]; sample?: boolean }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  if (cards.length === 0) return null;
  const card = cards[index];
  const move = (dir: 1 | -1) => {
    setIndex((i) => (i + dir + cards.length) % cards.length);
    setFlipped(false);
  };
  return (
    <div>
      {sample ? <p className="mb-3 text-xs font-medium uppercase tracking-wide text-amber-300">Sample flashcards — for preview only</p> : null}
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-label={`Flashcard ${index + 1} of ${cards.length}. ${flipped ? "Showing answer" : "Showing question"}. Activate to flip.`}
        className="glass flex min-h-44 w-full items-center justify-center rounded-3xl p-8 text-center transition hover:border-cyan-300/50"
      >
        <span>
          <span className="block text-xs uppercase tracking-wide text-cyan-300">{flipped ? "Answer" : "Question"} · tap to flip</span>
          <span className="mt-3 block text-2xl font-semibold text-white">{flipped ? card.back : card.front}</span>
        </span>
      </button>
      <div className="mt-4 flex items-center justify-between">
        <button type="button" className="btn-ghost" onClick={() => move(-1)}>← Previous</button>
        <span className="text-sm text-slate-300" aria-live="polite">{index + 1} / {cards.length}</span>
        <button type="button" className="btn-ghost" onClick={() => move(1)}>Next →</button>
      </div>
    </div>
  );
}
