"use client";

import { useState } from "react";
import { Sparkles, BookOpen, Layers, CheckCircle2, Loader2 } from "lucide-react";

type StudyKit = {
  summary: string[];
  flashcards: { front: string; back: string }[];
  quiz: { question: string; options: string[]; answerIndex: number }[];
};

export default function Home() {
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [kit, setKit] = useState<StudyKit | null>(null);
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  const [answers, setAnswers] = useState<Record<number, number>>({});

  async function handleGenerate() {
    setLoading(true);
    setError("");
    setKit(null);
    setFlipped({});
    setAnswers({});

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      setKit(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error generating study kit");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-12">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-sm">
            <Sparkles className="w-4 h-4" /> StudyPulse AI
          </div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            Turn raw notes into an interactive study kit
          </h1>
          <p className="text-slate-400">
            Paste any lecture notes or article below to generate key takeaways, flip flashcards, and a self-graded quiz.
          </p>
        </header>

        <section className="space-y-4 bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
          <textarea
            rows={6}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Paste your study notes here..."
            className="w-full rounded-xl bg-slate-950 border border-slate-800 p-4 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <div className="flex items-center justify-between gap-4">
            {error ? <p className="text-sm text-rose-400">{error}</p> : <span />}
            <button
              onClick={handleGenerate}
              disabled={loading || !notes.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 font-medium transition cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? "Generating..." : "Generate Study Kit"}
            </button>
          </div>
        </section>

        {kit && (
          <div className="space-y-8">
            <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-3">
              <h2 className="flex items-center gap-2 text-xl font-semibold text-indigo-300">
                <BookOpen className="w-5 h-5" /> Key Takeaways
              </h2>
              <ul className="list-disc pl-5 space-y-2 text-slate-300">
                {kit.summary.map((point, i) => (
                  <li key={i}>{point}</li>
                ))}
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-xl font-semibold text-indigo-300">
                <Layers className="w-5 h-5" /> Flashcards (Click to flip)
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {kit.flashcards.map((card, i) => (
                  <button
                    key={i}
                    onClick={() => setFlipped((prev) => ({ ...prev, [i]: !prev[i] }))}
                    className="text-left p-5 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-indigo-500/50 transition min-h-[130px] flex flex-col justify-between cursor-pointer"
                  >
                    <span className="text-xs uppercase tracking-wider text-slate-500">
                      {flipped[i] ? "Answer" : `Card ${i + 1} • Question`}
                    </span>
                    <p className="text-slate-100 font-medium mt-2">
                      {flipped[i] ? card.back : card.front}
                    </p>
                  </button>
                ))}
              </div>
            </section>

            <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-6">
              <h2 className="flex items-center gap-2 text-xl font-semibold text-indigo-300">
                <CheckCircle2 className="w-5 h-5" /> Quick Quiz
              </h2>
              {kit.quiz.map((q, qIdx) => (
                <div key={qIdx} className="space-y-2">
                  <p className="font-medium text-slate-100">
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="grid gap-2">
                    {q.options.map((opt, oIdx) => {
                      const picked = answers[qIdx];
                      const isSelected = picked === oIdx;
                      const isCorrect = q.answerIndex === oIdx;
                      let style = "bg-slate-950 border-slate-800 hover:border-slate-700";
                      if (picked !== undefined) {
                        if (isCorrect) style = "bg-emerald-950/60 border-emerald-500 text-emerald-200";
                        else if (isSelected) style = "bg-rose-950/60 border-rose-500 text-rose-200";
                      }
                      return (
                        <button
                          key={oIdx}
                          onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                          className={`text-left px-4 py-2.5 rounded-xl border text-sm transition cursor-pointer ${style}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}