"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Grid2X2,
  Mail,
  RotateCcw,
  Send,
  ShieldCheck,
  User,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { IIECLogo } from "@/components/IIECLogo";
import { BadgeGenerator } from "@/components/BadgeGenerator";
import type { ActiveTest, OptionLetter } from "@/types/quiz";

const OPTION_LETTERS: OptionLetter[] = ["A", "B", "C", "D"];

interface StudentPortalProps {
  initialTest: ActiveTest | null;
}

type Stage = "register" | "quiz" | "results";

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function StudentPortal({ initialTest }: StudentPortalProps) {
  const [test] = useState<ActiveTest | null>(initialTest);
  const [stage, setStage] = useState<Stage>("register");

  const subject = test?.subject?.trim() || "Physics";
  const topic = test?.topic?.trim() || "General Practice";

  // Registration state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [formError, setFormError] = useState("");

  // Quiz state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, OptionLetter>>({});
  const [secondsLeft, setSecondsLeft] = useState(
    (initialTest?.durationMinutes ?? 15) * 60
  );
  const [showNavigator, setShowNavigator] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  // Results state
  const [completionDate, setCompletionDate] = useState<Date>(new Date());
  const [timeTakenSeconds, setTimeTakenSeconds] = useState(0);
  const [reviewFilter, setReviewFilter] = useState<"missed" | "all">("missed");
  const startTimeRef = useRef<number>(0);
  const submittedRef = useRef<boolean>(false);

  const questions = useMemo(() => test?.questions ?? [], [test]);
  const totalQuestions = questions.length;
  const answeredCount = Object.keys(answers).length;

  const submitQuiz = useCallback(async () => {
    if (!test || submittedRef.current) return;
    submittedRef.current = true;
    setShowSubmitConfirm(false);
    setShowNavigator(false);

    const now = new Date();
    const elapsed = startTimeRef.current
      ? Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))
      : test.durationMinutes * 60 - secondsLeft;

    let score = 0;
    for (const q of test.questions) {
      if (answers[q.id] === q.correctAnswer) {
        score += 1;
      }
    }

    setCompletionDate(now);
    setTimeTakenSeconds(elapsed);
    setStage("results");

    try {
      await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          score,
          totalQuestions: test.questions.length,
          timeTakenSeconds: elapsed,
          testTitle: test.title,
          subject,
          topic,
        }),
      });
    } catch {
      // Non-blocking: results & badge still render immediately for the student
    }
  }, [answers, email, fullName, secondsLeft, subject, test, topic]);

  // Countdown timer
  useEffect(() => {
    if (stage !== "quiz") return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          submitQuiz();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [stage, submitQuiz]);

  const handleStartTest = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setFormError("Please enter your full name to continue.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError("Please enter a valid email address.");
      return;
    }

    setFormError("");
    submittedRef.current = false;
    setAnswers({});
    setCurrentIndex(0);
    setSecondsLeft((test?.durationMinutes ?? 15) * 60);
    startTimeRef.current = Date.now();
    setStage("quiz");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectOption = (questionId: string, letter: OptionLetter) => {
    setAnswers((prev) => ({ ...prev, [questionId]: letter }));
  };

  const handleRetake = () => {
    submittedRef.current = false;
    setAnswers({});
    setCurrentIndex(0);
    setSecondsLeft((test?.durationMinutes ?? 15) * 60);
    startTimeRef.current = Date.now();
    setStage("quiz");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Compute results summary
  const results = useMemo(() => {
    if (!test) return null;
    let score = 0;
    const missed: Array<{
      index: number;
      question: (typeof test.questions)[number];
      selected?: OptionLetter;
    }> = [];
    const allItems: Array<{
      index: number;
      question: (typeof test.questions)[number];
      selected?: OptionLetter;
      isCorrect: boolean;
    }> = [];

    test.questions.forEach((q, idx) => {
      const selected = answers[q.id];
      const isCorrect = selected === q.correctAnswer;
      if (isCorrect) {
        score += 1;
      } else {
        missed.push({ index: idx, question: q, selected });
      }
      allItems.push({ index: idx, question: q, selected, isCorrect });
    });

    const percentage =
      test.questions.length > 0
        ? Math.round((score / test.questions.length) * 100)
        : 0;

    return { score, percentage, missed, allItems };
  }, [answers, test]);

  // Empty state if no active test is published
  if (!test || totalQuestions === 0) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-4 py-12 text-center">
        <IIECLogo size={76} className="mb-5" />
        <h1 className="text-2xl font-extrabold text-white">
          Impact International Erudition Center
        </h1>
        <p className="mt-3 text-sm text-white/75">
          No UTME test is currently published. Please check back shortly or sign
          in to the Admin Dashboard to publish a test.
        </p>
        <Link
          href="/admin"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#FACC15] px-5 py-3 text-sm font-bold text-[#061854] transition hover:bg-[#FDE047]"
        >
          <ShieldCheck className="h-4 w-4" />
          Go to Admin Dashboard
        </Link>
      </main>
    );
  }

  // STAGE 1: REGISTRATION GATE
  if (stage === "register") {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-between px-4 py-6 sm:py-10">
        <div>
          {/* Header */}
          <header className="mb-6 flex flex-col items-center text-center">
            <IIECLogo size={74} className="mb-3 drop-shadow-lg" />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FACC15]/50 bg-[#FACC15]/15 px-3.5 py-1 text-[11px] font-bold tracking-wider text-[#FACC15] uppercase">
              Impact International Erudition Center
            </span>
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
              <span className="rounded-full bg-[#FACC15] px-3 py-0.5 text-[11px] font-black tracking-wide text-[#061854] uppercase">
                {subject}
              </span>
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-0.5 text-[11px] font-semibold text-white">
                {topic}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {test.title}
            </h1>
            <p className="mt-1.5 text-sm text-white/75">
              Hosted with{" "}
              <span className="font-bold text-[#FACC15]">JESURANTI</span> •
              Prepare. Practice. Excel.
            </p>
          </header>

          {/* Test Overview Pills */}
          <div className="mb-6 grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[#FACC15]/30 bg-[#061854]/70 p-3 text-center backdrop-blur-sm">
              <BookOpen className="mx-auto mb-1 h-4 w-4 text-[#FACC15]" />
              <div className="text-base font-extrabold text-white">
                {totalQuestions}
              </div>
              <div className="text-[11px] text-white/70">Questions</div>
            </div>
            <div className="rounded-xl border border-[#FACC15]/30 bg-[#061854]/70 p-3 text-center backdrop-blur-sm">
              <Clock className="mx-auto mb-1 h-4 w-4 text-[#FACC15]" />
              <div className="text-base font-extrabold text-white">
                {test.durationMinutes} min
              </div>
              <div className="text-[11px] text-white/70">Time Limit</div>
            </div>
            <div className="rounded-xl border border-[#FACC15]/30 bg-[#061854]/70 p-3 text-center backdrop-blur-sm">
              <Award className="mx-auto mb-1 h-4 w-4 text-[#FACC15]" />
              <div className="text-base font-extrabold text-white">HD PNG</div>
              <div className="text-[11px] text-white/70">Instant Badge</div>
            </div>
          </div>

          {/* Registration Card */}
          <form
            onSubmit={handleStartTest}
            className="rounded-2xl border border-[#FACC15]/40 bg-[#061854]/80 p-5 shadow-2xl backdrop-blur-md sm:p-6"
          >
            <h2 className="text-lg font-bold text-white">
              Student Registration
            </h2>
            <p className="mt-1 text-xs text-white/70">
              Enter your details below. Your name will appear on your official
              IIEC {subject} Badge of Participation.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="student-name"
                  className="mb-1.5 block text-xs font-semibold tracking-wide text-[#FACC15] uppercase"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/50" />
                  <input
                    id="student-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Adebayo Oluwaseun"
                    className="w-full rounded-xl border border-white/20 bg-[#0B2A8F]/50 py-3 pr-4 pl-10 text-sm text-white placeholder-white/40 outline-none transition focus:border-[#FACC15] focus:ring-2 focus:ring-[#FACC15]/30"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="student-email"
                  className="mb-1.5 block text-xs font-semibold tracking-wide text-[#FACC15] uppercase"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/50" />
                  <input
                    id="student-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. adebayo@example.com"
                    className="w-full rounded-xl border border-white/20 bg-[#0B2A8F]/50 py-3 pr-4 pl-10 text-sm text-white placeholder-white/40 outline-none transition focus:border-[#FACC15] focus:ring-2 focus:ring-[#FACC15]/30"
                  />
                </div>
              </div>
            </div>

            {formError && (
              <p className="mt-3 rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-2 text-xs font-medium text-red-200">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FACC15] px-5 py-3.5 text-sm font-extrabold text-[#061854] shadow-lg shadow-[#FACC15]/20 transition hover:bg-[#FDE047] active:scale-[0.99]"
            >
              Start {subject} Test
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Footer */}
        <footer className="mt-8 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-white/55">
          <span>IIEC • Prepare. Practice. Excel.</span>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 font-medium text-[#FACC15]/80 transition hover:text-[#FACC15]"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Portal
          </Link>
        </footer>
      </main>
    );
  }

  // STAGE 2: QUIZ INTERFACE
  if (stage === "quiz") {
    const currentQuestion = questions[currentIndex];
    const selectedLetter = answers[currentQuestion.id];
    const progressPercent = Math.round(
      ((currentIndex + 1) / totalQuestions) * 100
    );
    const isLowTime = secondsLeft <= 120;

    return (
      <main className="mx-auto flex min-h-screen max-w-2xl flex-col px-4 pt-4 pb-8">
        {/* Sticky Top Bar */}
        <header className="sticky top-3 z-20 mb-5 rounded-2xl border border-[#FACC15]/35 bg-[#061854]/92 p-3.5 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <IIECLogo size={38} className="shrink-0" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#FACC15] uppercase">
                  IIEC UTME {subject} • {topic}
                </p>
                <p className="truncate text-xs text-white/75">{fullName}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-sm font-bold ${
                  isLowTime
                    ? "animate-pulse border-red-400 bg-red-500/20 text-red-200"
                    : "border-[#FACC15]/50 bg-[#0B2A8F]/70 text-[#FACC15]"
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {formatClock(secondsLeft)}
              </div>

              <button
                type="button"
                onClick={() => setShowNavigator((v) => !v)}
                className="flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:border-[#FACC15]/60"
                title="Question Navigator"
              >
                <Grid2X2 className="h-3.5 w-3.5 text-[#FACC15]" />
                <span className="hidden sm:inline">Map</span>
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-white/75">
              <span>
                Question{" "}
                <strong className="text-white">{currentIndex + 1}</strong> of{" "}
                {totalQuestions}
              </span>
              <span>
                Answered:{" "}
                <strong className="text-[#FACC15]">
                  {answeredCount}/{totalQuestions}
                </strong>
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FACC15] to-[#FDE047] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </header>

        {/* Collapsible Question Navigator */}
        {showNavigator && (
          <div className="mb-5 rounded-2xl border border-[#FACC15]/35 bg-[#061854]/90 p-4 backdrop-blur-md">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold tracking-wide text-[#FACC15] uppercase">
                Jump to Question
              </span>
              <span className="text-[11px] text-white/65">
                Gold = Answered • White = Current
              </span>
            </div>
            <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-13">
              {questions.map((q, idx) => {
                const isAnswered = Boolean(answers[q.id]);
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setShowNavigator(false);
                    }}
                    className={`h-8 cursor-pointer rounded-lg text-xs font-bold transition ${
                      isCurrent
                        ? "border-2 border-white bg-[#0B2A8F] text-white"
                        : isAnswered
                        ? "bg-[#FACC15] text-[#061854]"
                        : "border border-white/15 bg-white/5 text-white/70 hover:bg-white/15"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Question Card */}
        <section className="flex-1 rounded-2xl border border-[#FACC15]/35 bg-[#061854]/80 p-5 shadow-2xl backdrop-blur-md sm:p-7">
          <div className="mb-3 inline-flex items-center rounded-full border border-[#FACC15]/40 bg-[#FACC15]/15 px-3 py-1 text-xs font-bold text-[#FACC15]">
            Question {currentIndex + 1}
          </div>

          <h2 className="text-base leading-relaxed font-semibold text-white sm:text-lg">
            {currentQuestion.question}
          </h2>

          {/* A-D Selectable Cards */}
          <div className="mt-5 space-y-3">
            {OPTION_LETTERS.map((letter, optIdx) => {
              const optionText = currentQuestion.options[optIdx];
              const isSelected = selectedLetter === letter;
              return (
                <button
                  key={letter}
                  type="button"
                  onClick={() => handleSelectOption(currentQuestion.id, letter)}
                  className={`group flex w-full cursor-pointer items-start gap-3.5 rounded-xl border-2 p-4 text-left transition active:scale-[0.99] ${
                    isSelected
                      ? "border-[#FACC15] bg-[#FACC15]/15 shadow-[0_0_20px_rgba(250,204,21,0.18)]"
                      : "border-white/15 bg-[#0B2A8F]/40 hover:border-[#FACC15]/50 hover:bg-[#0B2A8F]/65"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold transition ${
                      isSelected
                        ? "bg-[#FACC15] text-[#061854]"
                        : "border border-white/25 bg-[#061854]/70 text-white group-hover:border-[#FACC15]"
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="pt-1 text-sm leading-snug font-medium text-white sm:text-base">
                    {optionText}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Bottom Navigation & Submit */}
        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/25 bg-[#061854]/75 px-4 py-3 text-sm font-bold text-white transition hover:border-[#FACC15] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Prev
          </button>

          <button
            type="button"
            onClick={() => setShowSubmitConfirm(true)}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#FACC15] bg-[#FACC15]/15 px-4 py-3 text-sm font-extrabold text-[#FACC15] transition hover:bg-[#FACC15] hover:text-[#061854]"
          >
            <Send className="h-4 w-4" />
            Submit Test
          </button>

          <button
            type="button"
            disabled={currentIndex === totalQuestions - 1}
            onClick={() =>
              setCurrentIndex((i) => Math.min(totalQuestions - 1, i + 1))
            }
            className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FACC15] px-4 py-3 text-sm font-extrabold text-[#061854] transition hover:bg-[#FDE047] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Submit Confirmation Modal */}
        {showSubmitConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-[#FACC15]/50 bg-[#061854] p-6 shadow-2xl">
              <div className="flex items-center gap-2.5 text-[#FACC15]">
                <AlertTriangle className="h-6 w-6 shrink-0" />
                <h3 className="text-lg font-extrabold text-white">
                  Submit {subject} Test?
                </h3>
              </div>
              <p className="mt-3 text-sm text-white/80">
                You have answered{" "}
                <strong className="text-[#FACC15]">
                  {answeredCount} of {totalQuestions}
                </strong>{" "}
                questions.
                {answeredCount < totalQuestions
                  ? ` ${totalQuestions - answeredCount} question(s) are still unanswered.`
                  : " Great job answering every question!"}
              </p>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowSubmitConfirm(false)}
                  className="flex-1 cursor-pointer rounded-xl border border-white/25 py-2.5 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  Continue Quiz
                </button>
                <button
                  type="button"
                  onClick={submitQuiz}
                  className="flex-1 cursor-pointer rounded-xl bg-[#FACC15] py-2.5 text-sm font-extrabold text-[#061854] transition hover:bg-[#FDE047]"
                >
                  Yes, Submit
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  // STAGE 3: RESULTS SCREEN + INSTANT SHAREABLE BADGE
  const score = results?.score ?? 0;
  const percentage = results?.percentage ?? 0;
  const missed = results?.missed ?? [];
  const allItems = results?.allItems ?? [];
  const reviewItems =
    reviewFilter === "missed"
      ? missed.map((m) => ({ ...m, isCorrect: false }))
      : allItems;

  return (
    <main className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      {/* Top Branding */}
      <header className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <IIECLogo size={48} />
          <div>
            <p className="text-[11px] font-bold tracking-wider text-[#FACC15] uppercase">
              Impact International Erudition Center
            </p>
            <h1 className="text-lg font-extrabold text-white sm:text-xl">
              {subject} Results & Mastery Report
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRetake}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#FACC15]/50 bg-[#061854]/70 px-3 py-2 text-xs font-bold text-[#FACC15] transition hover:bg-[#FACC15] hover:text-[#061854]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Retake
        </button>
      </header>

      {/* Score Summary Card */}
      <section className="mb-6 rounded-2xl border border-[#FACC15]/45 bg-[#061854]/85 p-6 text-center shadow-2xl backdrop-blur-md">
        <span className="inline-block rounded-full bg-[#FACC15] px-4 py-1 text-xs font-black tracking-wider text-[#061854] uppercase">
          {percentage >= 75
            ? "Distinction Mastery"
            : percentage >= 50
            ? "Solid Performance"
            : "Keep Practicing"}
        </span>

        <div className="mt-4 flex items-baseline justify-center gap-2">
          <span className="text-5xl font-black text-white sm:text-6xl">
            {percentage}%
          </span>
        </div>

        <p className="mt-2 text-sm font-semibold text-[#FACC15]">
          {score} out of {totalQuestions} correct • Completed in{" "}
          {formatClock(timeTakenSeconds)}
        </p>
        <p className="mt-1 text-xs text-white/70">
          {subject} ({topic}) • Student:{" "}
          <strong className="text-white">{fullName}</strong> ({email})
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2.5 border-t border-white/10 pt-4 text-center">
          <div>
            <div className="text-lg font-extrabold text-emerald-400">
              {score}
            </div>
            <div className="text-[11px] text-white/65">Correct</div>
          </div>
          <div>
            <div className="text-lg font-extrabold text-rose-400">
              {missed.length}
            </div>
            <div className="text-[11px] text-white/65">Missed</div>
          </div>
          <div>
            <div className="text-lg font-extrabold text-[#FACC15]">
              {totalQuestions}
            </div>
            <div className="text-[11px] text-white/65">Total</div>
          </div>
        </div>
      </section>

      {/* Instant Shareable 1080x1080 PNG Badge */}
      <section className="mb-8">
        <BadgeGenerator
          studentName={fullName}
          subject={subject}
          topic={topic}
          completionDate={completionDate}
        />
      </section>

      {/* Review of Missed Questions */}
      <section className="rounded-2xl border border-[#FACC15]/35 bg-[#061854]/80 p-5 shadow-2xl backdrop-blur-md sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-white">
              Question Review & Worked Explanations
            </h2>
            <p className="text-xs text-white/70">
              Study the step-by-step {subject.toLowerCase()} explanations for
              every missed item.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-white/15 bg-[#0B2A8F]/60 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setReviewFilter("missed")}
              className={`cursor-pointer rounded-lg px-3 py-1.5 transition ${
                reviewFilter === "missed"
                  ? "bg-[#FACC15] text-[#061854]"
                  : "text-white/75 hover:text-white"
              }`}
            >
              Missed ({missed.length})
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter("all")}
              className={`cursor-pointer rounded-lg px-3 py-1.5 transition ${
                reviewFilter === "all"
                  ? "bg-[#FACC15] text-[#061854]"
                  : "text-white/75 hover:text-white"
              }`}
            >
              All ({totalQuestions})
            </button>
          </div>
        </div>

        {reviewItems.length === 0 ? (
          <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-6 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-400" />
            <p className="text-base font-bold text-white">
              Perfect Score! Zero Missed Questions!
            </p>
            <p className="mt-1 text-xs text-white/75">
              You aced every single {subject} ({topic}) question. Download your
              badge and share your achievement!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviewItems.map(({ index, question, selected, isCorrect }) => {
              const correctIdx = OPTION_LETTERS.indexOf(question.correctAnswer);
              const selectedIdx = selected
                ? OPTION_LETTERS.indexOf(selected)
                : -1;
              return (
                <article
                  key={question.id}
                  className={`rounded-xl border p-4 ${
                    isCorrect
                      ? "border-emerald-400/35 bg-emerald-500/10"
                      : "border-rose-400/35 bg-rose-500/10"
                  }`}
                >
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs font-bold text-[#FACC15]">
                      Q{index + 1}
                    </span>
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" /> Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-300">
                        <XCircle className="h-4 w-4" /> Missed
                      </span>
                    )}
                  </div>

                  <p className="text-sm leading-relaxed font-semibold text-white">
                    {question.question}
                  </p>

                  <div className="mt-3 space-y-1.5 text-xs">
                    {!isCorrect && (
                      <p className="text-rose-200">
                        <span className="font-bold">Your Answer:</span>{" "}
                        {selected
                          ? `${selected}. ${question.options[selectedIdx]}`
                          : "Unanswered"}
                      </p>
                    )}
                    <p className="text-emerald-200">
                      <span className="font-bold">Correct Answer:</span>{" "}
                      {question.correctAnswer}. {question.options[correctIdx]}
                    </p>
                  </div>

                  {question.explanation && (
                    <div className="mt-3 rounded-lg border border-[#FACC15]/25 bg-[#061854]/75 p-3 text-xs leading-relaxed text-white/90">
                      <span className="font-bold text-[#FACC15]">
                        Worked Solution:{" "}
                      </span>
                      {question.explanation}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
