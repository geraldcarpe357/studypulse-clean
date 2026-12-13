"use client";

import { useState } from "react";
import {
  Sparkles,
  BookOpen,
  Layers,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Trash2,
  FileText,
} from "lucide-react";

type FlashcardItem = Record<string, unknown>;

interface QuizItem {
  question: string;
  options: string[];
  correctAnswer: string;
}

interface StudyKit {
  summary: string[];
  flashcards: FlashcardItem[];
  quiz: QuizItem[];
}

const SAMPLE_NOTES = `Photosynthesis is the process by which green plants, algae, and certain bacteria convert light energy into chemical energy. In plants, this occurs mainly in the chloroplasts using chlorophyll, which absorbs primarily blue and red wavelengths of light. The process has two main stages: the light-dependent reactions in the thylakoid membranes, which produce ATP and NADPH while releasing oxygen from water, and the Calvin cycle in the stroma, which uses ATP and NADPH to fix carbon dioxide into glucose.`;

function getCardSides(card: FlashcardItem | undefined): { front: string; back: string } {
  if (!card) {
    return { front: "No card text found", back: "No card text found" };
  }

  const stringValues = Object.values(card).filter(
    (val): val is string => typeof val === "string" && val.trim().length > 0
  );

  const front =
    (typeof card.question === "string" && card.question.trim() ? card.question : "") ||
    (typeof card.front === "string" && card.front.trim() ? card.front : "") ||
    (typeof card.term === "string" && card.term.trim() ? card.term : "") ||
    (typeof card.prompt === "string" && card.prompt.trim() ? card.prompt : "") ||
    (typeof card.q === "string" && card.q.trim() ? card.q : "") ||
    stringValues[0] ||
    "No card text found";

  const back =
    (typeof card.answer === "string" && card.answer.trim() ? card.answer : "") ||
    (typeof card.back === "string" && card.back.trim() ? card.back : "") ||
    (typeof card.definition === "string" && card.definition.trim() ? card.definition : "") ||
    (typeof card.response === "string" && card.response.trim() ? card.response : "") ||
    (typeof card.a === "string" && card.a.trim() ? card.a : "") ||
    stringValues.find((val) => val !== front) ||
    front;

  return { front, back };
}

export default function Home() {
  const [notes, setNotes] = useState("");
  const [studyKit, setStudyKit] = useState<StudyKit | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"summary" | "flashcards" | "quiz">("summary");
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});

  const handleGenerate = async (inputNotes?: string) => {
    const textToProcess = (inputNotes ?? notes).trim();
    if (!textToProcess) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: textToProcess }),
      });

      const rawText = await res.text();
      if (!res.ok) {
        throw new Error(`Request failed (${res.status}): ${rawText.slice(0, 140)}`);
      }

      const data: StudyKit = JSON.parse(rawText);
      setStudyKit({
        summary: Array.isArray(data.summary) ? data.summary : [],
        flashcards: Array.isArray(data.flashcards) ? data.flashcards : [],
        quiz: Array.isArray(data.quiz) ? data.quiz : [],
      });
      setActiveTab("summary");
      setCardIndex(0);
      setIsFlipped(false);
      setSelectedAnswers({});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate study kit.");
    } finally {
      setLoading(false);
    }
  };

  const handleUseSample = () => {
    setNotes(SAMPLE_NOTES);
    handleGenerate(SAMPLE_NOTES);
  };

  const handleClear = () => {
    setNotes("");
    setStudyKit(null);
    setError(null);
    setSelectedAnswers({});
    setCardIndex(0);
    setIsFlipped(false);
  };

  const quizScore = studyKit
    ? studyKit.quiz.reduce((acc, item, idx) => {
        return selectedAnswers[idx] === item.correctAnswer ? acc + 1 : acc;
      }, 0)
    : 0;

  const currentCardSides = studyKit?.flashcards?.length
    ? getCardSides(studyKit.flashcards[cardIndex])
    : { front: "No card text found", back: "No card text found" };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="truncate">
              <span className="font-semibold text-base tracking-tight text-white">
                StudyPulse AI
              </span>
              <span className="hidden sm:inline text-xs text-slate-400 ml-2.5">
                Interactive Study Workspace
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleUseSample}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 transition disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-400" />
              Try Sample
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={loading || (!notes && !studyKit)}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Source Input */}
          <section className="lg:col-span-5 lg:sticky lg:top-24 rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <label htmlFor="notes-input" className="text-sm font-semibold text-white">
                Source Material
              </label>
              <span className="text-xs tabular-nums text-slate-400">
                {notes.length} chars
              </span>
            </div>

            <textarea
              id="notes-input"
              rows={9}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Paste lecture notes, textbook excerpts, or study articles here..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500 transition resize-y leading-relaxed"
            />

            <button
              type="button"
              onClick={() => handleGenerate()}
              disabled={loading || !notes.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {loading ? "Generating Study Kit..." : "Generate Study Kit"}
            </button>

            {error && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300 leading-relaxed">
                {error}
              </div>
            )}
          </section>

          {/* Right Column: Study Output */}
          <section className="lg:col-span-7 space-y-4">
            {!studyKit && !loading && (
              <div className="rounded-2xl bg-slate-900/40 border border-dashed border-slate-800 p-10 text-center space-y-2">
                <p className="text-sm font-medium text-slate-300">
                  Your study kit will appear here
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Paste notes on the left and click Generate Study Kit, or click Try Sample in the top bar to test immediately.
                </p>
              </div>
            )}

            {loading && (
              <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-6 space-y-4 animate-pulse">
                <div className="h-9 w-full bg-slate-800/80 rounded-xl" />
                <div className="h-4 w-2/3 bg-slate-800/80 rounded" />
                <div className="h-4 w-full bg-slate-800/80 rounded" />
                <div className="h-4 w-5/6 bg-slate-800/80 rounded" />
              </div>
            )}

            {studyKit && !loading && (
              <>
                {/* Segmented Tabs */}
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setActiveTab("summary")}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs sm:text-sm font-medium transition ${
                      activeTab === "summary"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span>Takeaways ({studyKit.summary.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("flashcards")}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs sm:text-sm font-medium transition ${
                      activeTab === "flashcards"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Layers className="w-4 h-4 shrink-0" />
                    <span>Flashcards ({studyKit.flashcards.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("quiz")}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs sm:text-sm font-medium transition ${
                      activeTab === "quiz"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Quiz ({studyKit.quiz.length})</span>
                  </button>
                </div>

                {/* Takeaways */}
                {activeTab === "summary" && (
                  <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-semibold text-white">Key Takeaways</h2>
                      <span className="text-xs text-slate-400">
                        {studyKit.summary.length} points
                      </span>
                    </div>
                    {studyKit.summary.length === 0 ? (
                      <p className="text-sm text-slate-400">No takeaways returned.</p>
                    ) : (
                      <ul className="space-y-3">
                        {studyKit.summary.map((point, index) => (
                          <li
                            key={index}
                            className="flex items-start gap-3 rounded-xl bg-slate-950/50 border border-slate-800/70 p-3.5 text-sm text-slate-200 leading-relaxed"
                          >
                            <span className="mt-0.5 h-5 w-5 rounded-md bg-indigo-500/15 text-indigo-300 text-xs font-semibold flex items-center justify-center shrink-0">
                              {index + 1}
                            </span>
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {/* Flashcards */}
                {activeTab === "flashcards" && (
                  <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 space-y-4">
                    {studyKit.flashcards.length === 0 ? (
                      <p className="text-sm text-slate-400 text-center py-8">
                        No flashcards returned for these notes. Try generating again.
                      </p>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-xs text-slate-400">
                          <span className="tabular-nums font-medium text-slate-300">
                            Card {cardIndex + 1} of {studyKit.flashcards.length}
                          </span>
                          <span>Click card to flip</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setIsFlipped((prev) => !prev)}
                          className="w-full min-h-[230px] rounded-2xl bg-slate-950 border border-slate-800 hover:border-indigo-500/50 p-7 text-center flex flex-col items-center justify-center gap-3 transition"
                        >
                          <span className="text-[11px] uppercase tracking-wider font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                            {isFlipped ? "Answer" : "Question"}
                          </span>
                          <p className="text-base sm:text-lg font-medium text-white leading-relaxed max-w-xl">
                            {isFlipped ? currentCardSides.back : currentCardSides.front}
                          </p>
                        </button>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setIsFlipped(false);
                              setCardIndex((prev) =>
                                prev === 0 ? studyKit.flashcards.length - 1 : prev - 1
                              );
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs sm:text-sm text-slate-200 transition"
                          >
                            <ChevronLeft className="w-4 h-4" />
                            Prev
                          </button>

                          <button
                            type="button"
                            onClick={() => setIsFlipped((prev) => !prev)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs sm:text-sm text-slate-300 transition"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Flip
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setIsFlipped(false);
                              setCardIndex((prev) =>
                                prev === studyKit.flashcards.length - 1 ? 0 : prev + 1
                              );
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs sm:text-sm text-slate-200 transition"
                          >
                            Next
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Quiz */}
                {activeTab === "quiz" && (
                  <div className="space-y-4">
                    {studyKit.quiz.length === 0 ? (
                      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 text-center text-sm text-slate-400">
                        No quiz questions returned for these notes.
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between rounded-xl bg-slate-900/80 border border-slate-800 px-4 py-3">
                          <span className="text-sm font-medium text-slate-200 tabular-nums">
                            Score:{" "}
                            <strong className="text-indigo-400">{quizScore}</strong> /{" "}
                            {studyKit.quiz.length}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedAnswers({})}
                            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Reset Quiz
                          </button>
                        </div>

                        {studyKit.quiz.map((item, qIdx) => {
                          const chosen = selectedAnswers[qIdx];
                          return (
                            <div
                              key={qIdx}
                              className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-3"
                            >
                              <p className="text-sm font-medium text-white leading-snug">
                                {qIdx + 1}. {item.question}
                              </p>

                              <div className="grid gap-2">
                                {item.options.map((option, oIdx) => {
                                  const isSelected = chosen === option;
                                  const isCorrect = option === item.correctAnswer;

                                  let style =
                                    "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600";
                                  if (chosen) {
                                    if (isCorrect) {
                                      style =
                                        "bg-emerald-500/15 border-emerald-500/50 text-emerald-200";
                                    } else if (isSelected) {
                                      style =
                                        "bg-rose-500/15 border-rose-500/50 text-rose-200";
                                    } else {
                                      style =
                                        "bg-slate-950/40 border-slate-800/60 text-slate-500";
                                    }
                                  }

                                  return (
                                    <button
                                      key={oIdx}
                                      type="button"
                                      onClick={() =>
                                        setSelectedAnswers((prev) => ({
                                          ...prev,
                                          [qIdx]: option,
                                        }))
                                      }
                                      className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm flex items-center justify-between gap-3 transition ${style}`}
                                    >
                                      <span>{option}</span>
                                      {chosen && isCorrect && (
                                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                      )}
                                      {chosen && isSelected && !isCorrect && (
                                        <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}