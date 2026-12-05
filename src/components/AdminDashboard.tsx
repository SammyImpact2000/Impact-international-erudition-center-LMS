"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FileUp,
  Loader2,
  Lock,
  LogOut,
  Plus,
  Rocket,
  Trash2,
  Users,
  FileText,
  ArrowLeft,
  RefreshCw,
  AlertCircle,
  BookOpen,
} from "lucide-react";
import { IIECLogo } from "@/components/IIECLogo";
import type {
  ActiveTest,
  OptionLetter,
  QuizQuestion,
  StudentSubmission,
} from "@/types/quiz";

const OPTION_LETTERS: OptionLetter[] = ["A", "B", "C", "D"];

const PRESET_SUBJECTS = [
  "Physics",
  "Biology",
  "Chemistry",
  "Mathematics",
  "Use of English",
];

function buildDefaultTitle(subject: string, topic: string): string {
  const s = subject.trim() || "UTME";
  const t = topic.trim();
  return t ? `UTME ${s} Mastery Test: ${t}` : `UTME ${s} Mastery Test`;
}

export function AdminDashboard() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Dashboard tabs
  const [activeTab, setActiveTab] = useState<"builder" | "submissions">(
    "builder"
  );

  // Test Builder state (Multi-Subject!)
  const [subject, setSubject] = useState("Physics");
  const [topic, setTopic] = useState("Motion");
  const [testTitle, setTestTitle] = useState(
    "UTME Physics Mastery Test: Motion"
  );
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Submissions state
  const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);

  // Check existing admin session
  useEffect(() => {
    fetch("/api/admin/auth")
      .then((res) => res.json())
      .then((data) => {
        setAuthenticated(Boolean(data?.authenticated));
      })
      .catch(() => setAuthenticated(false))
      .finally(() => setAuthChecked(true));
  }, []);

  const loadPublishedTest = useCallback(async () => {
    try {
      const res = await fetch("/api/test");
      if (!res.ok) return;
      const data = (await res.json()) as ActiveTest;
      if (Array.isArray(data.questions)) {
        const loadedSubj = data.subject || "Physics";
        const loadedTopic = data.topic || "General Practice";
        setSubject(loadedSubj);
        setTopic(loadedTopic);
        setTestTitle(data.title || buildDefaultTitle(loadedSubj, loadedTopic));
        setDurationMinutes(data.durationMinutes || 15);
        setQuestions(data.questions);
      }
    } catch {
      // ignore if no active test yet
    }
  }, []);

  const loadSubmissions = useCallback(async () => {
    setLoadingSubmissions(true);
    try {
      const res = await fetch("/api/submissions");
      if (res.ok) {
        const data = await res.json();
        setSubmissions(Array.isArray(data.submissions) ? data.submissions : []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingSubmissions(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      loadPublishedTest();
      loadSubmissions();
    }
  }, [authenticated, loadPublishedTest, loadSubmissions]);

  const handleSelectSubject = (nextSubject: string) => {
    setSubject(nextSubject);
    setTestTitle(buildDefaultTitle(nextSubject, topic));
  };

  const handleTopicChange = (nextTopic: string) => {
    setTopic(nextTopic);
    setTestTitle(buildDefaultTitle(subject, nextTopic));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Invalid passcode.");
      } else {
        setAuthenticated(true);
        setPasscode("");
      }
    } catch {
      setAuthError("Could not reach server. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
  };

  const handlePdfUpload = async (file: File) => {
    setStatusMessage(null);
    setExtracting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("subject", subject.trim() || "Auto");
      formData.append("topic", topic.trim() || "All Topics");

      const res = await fetch("/api/admin/extract", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        setStatusMessage({
          type: "error",
          text: data.error || "Failed to extract questions from PDF.",
        });
        return;
      }

      const nextSubj = data.detectedSubject || subject || "Physics";
      const nextTopic = data.detectedTopic || topic || "General Practice";
      setSubject(nextSubj);
      setTopic(nextTopic);
      setTestTitle(buildDefaultTitle(nextSubj, nextTopic));
      setQuestions(data.questions || []);

      setStatusMessage({
        type: "success",
        text: `Extracted ${data.count} ${nextSubj} (${nextTopic}) question(s) from "${data.fileName}". Review below, then click Publish Test to switch the live portal!`,
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while extracting PDF with Gemini API.",
      });
    } finally {
      setExtracting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handlePdfUpload(file);
    }
  };

  const handleUpdateQuestion = (idx: number, patch: Partial<QuizQuestion>) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, ...patch } : q))
    );
  };

  const handleUpdateOption = (qIdx: number, optIdx: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOptions = [...q.options] as [string, string, string, string];
        nextOptions[optIdx] = value;
        return { ...q, options: nextOptions };
      })
    );
  };

  const handleDeleteQuestion = (idx: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}`,
        question: "",
        options: ["", "", "", ""],
        correctAnswer: "A",
        explanation: "",
      },
    ]);
  };

  const handlePublishTest = async () => {
    if (questions.length === 0) {
      setStatusMessage({
        type: "error",
        text: "Add or extract at least one question before publishing.",
      });
      return;
    }

    setPublishing(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: testTitle,
          subject: subject.trim() || "Physics",
          topic: topic.trim() || "General Practice",
          durationMinutes,
          questions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage({
          type: "error",
          text: data.error || "Failed to publish test.",
        });
        return;
      }

      setStatusMessage({
        type: "success",
        text: `Published ${questions.length} ${subject} (${topic}) question(s)! The Student Portal and Shareable Badge have switched to ${subject} immediately.`,
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while publishing test.",
      });
    } finally {
      setPublishing(false);
    }
  };

  if (!authChecked) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <Loader2 className="h-8 w-8 animate-spin text-[#FACC15]" />
      </main>
    );
  }

  // PASSCODE GATE
  if (!authenticated) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4 py-12">
        <IIECLogo size={72} className="mb-4 drop-shadow-lg" />
        <span className="rounded-full border border-[#FACC15]/50 bg-[#FACC15]/15 px-3.5 py-1 text-[11px] font-bold tracking-wider text-[#FACC15] uppercase">
          IIEC Admin Portal
        </span>
        <h1 className="mt-3 text-center text-2xl font-extrabold text-white">
          Protected Admin Dashboard
        </h1>
        <p className="mt-1 text-center text-xs text-white/70">
          Enter your admin passcode configured in{" "}
          <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#FACC15]">
            .env.local
          </code>
          .
        </p>

        <form
          onSubmit={handleLogin}
          className="mt-6 w-full rounded-2xl border border-[#FACC15]/40 bg-[#061854]/85 p-6 shadow-2xl backdrop-blur-md"
        >
          <label
            htmlFor="admin-passcode"
            className="mb-1.5 block text-xs font-bold tracking-wide text-[#FACC15] uppercase"
          >
            Admin Passcode
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/50" />
            <input
              id="admin-passcode"
              type="password"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter passcode..."
              className="w-full rounded-xl border border-white/20 bg-[#0B2A8F]/50 py-3 pr-4 pl-10 text-sm text-white placeholder-white/40 outline-none focus:border-[#FACC15] focus:ring-2 focus:ring-[#FACC15]/30"
            />
          </div>

          {authError && (
            <p className="mt-3 rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-2 text-xs text-red-200">
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FACC15] py-3 text-sm font-extrabold text-[#061854] transition hover:bg-[#FDE047] disabled:opacity-50"
          >
            {authLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            Unlock Dashboard
          </button>
        </form>

        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-white/70 transition hover:text-[#FACC15]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Student Test Portal
        </Link>
      </main>
    );
  }

  // AUTHENTICATED ADMIN DASHBOARD
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
      {/* Header */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#FACC15]/35 bg-[#061854]/85 p-4 shadow-xl backdrop-blur-md">
        <div className="flex items-center gap-3">
          <IIECLogo size={48} />
          <div>
            <p className="text-[11px] font-bold tracking-wider text-[#FACC15] uppercase">
              Impact International Erudition Center
            </p>
            <h1 className="text-lg font-extrabold text-white sm:text-xl">
              Multi-Subject UTME Admin Dashboard
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#FACC15] hover:text-[#FACC15]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Student Portal
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("builder")}
          className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            activeTab === "builder"
              ? "bg-[#FACC15] text-[#061854] shadow-lg shadow-[#FACC15]/20"
              : "border border-white/15 bg-[#061854]/70 text-white/80 hover:border-[#FACC15]/50"
          }`}
        >
          <FileText className="h-4 w-4" />
          Subject Switcher & PDF Extractor ({questions.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("submissions");
            loadSubmissions();
          }}
          className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            activeTab === "submissions"
              ? "bg-[#FACC15] text-[#061854] shadow-lg shadow-[#FACC15]/20"
              : "border border-white/15 bg-[#061854]/70 text-white/80 hover:border-[#FACC15]/50"
          }`}
        >
          <Users className="h-4 w-4" />
          Student Submissions ({submissions.length})
        </button>
      </div>

      {/* Status Alert */}
      {statusMessage && (
        <div
          className={`mb-6 flex items-start gap-2.5 rounded-xl border p-4 text-sm font-medium ${
            statusMessage.type === "success"
              ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-100"
              : "border-rose-400/45 bg-rose-500/15 text-rose-100"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {activeTab === "builder" ? (
        <div className="space-y-6">
          {/* Step 1: Subject & Topic Picker */}
          <section className="rounded-2xl border border-[#FACC15]/40 bg-[#061854]/85 p-5 shadow-xl backdrop-blur-md sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-[#FACC15]" />
                <h2 className="text-base font-extrabold text-white">
                  1. Choose Subject & Topic
                </h2>
              </div>
              <button
                type="button"
                onClick={loadPublishedTest}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/85 transition hover:border-[#FACC15]"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#FACC15]" />
                Reload Active Test
              </button>
            </div>
            <p className="mb-4 text-xs text-white/70">
              Select the subject you want to run next (or upload any PDF and
              Gemini AI will auto-detect the subject and topic).
            </p>

            {/* Quick Subject Pills */}
            <div className="mb-4 flex flex-wrap gap-2">
              {PRESET_SUBJECTS.map((preset) => {
                const isSelected =
                  subject.toLowerCase() === preset.toLowerCase();
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleSelectSubject(preset)}
                    className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold transition ${
                      isSelected
                        ? "bg-[#FACC15] text-[#061854] shadow-md shadow-[#FACC15]/25"
                        : "border border-white/20 bg-[#0B2A8F]/50 text-white/85 hover:border-[#FACC15]/60"
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold tracking-wide text-[#FACC15] uppercase">
                  Subject Name
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => handleSelectSubject(e.target.value)}
                  placeholder="e.g. Biology, Chemistry, Mathematics"
                  className="w-full rounded-xl border border-white/20 bg-[#0B2A8F]/50 px-3.5 py-2.5 text-sm text-white placeholder-white/40 outline-none focus:border-[#FACC15]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold tracking-wide text-[#FACC15] uppercase">
                  Topic Focus
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => handleTopicChange(e.target.value)}
                  placeholder="e.g. Genetics, Organic Chemistry, All Topics"
                  className="w-full rounded-xl border border-white/20 bg-[#0B2A8F]/50 px-3.5 py-2.5 text-sm text-white placeholder-white/40 outline-none focus:border-[#FACC15]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold tracking-wide text-[#FACC15] uppercase">
                  Duration (Minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={durationMinutes}
                  onChange={(e) =>
                    setDurationMinutes(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-full rounded-xl border border-white/20 bg-[#0B2A8F]/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FACC15]"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-bold tracking-wide text-[#FACC15] uppercase">
                Test Display Title
              </label>
              <input
                type="text"
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                className="w-full rounded-xl border border-white/20 bg-[#0B2A8F]/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FACC15]"
              />
            </div>
          </section>

          {/* Step 2: Drag-and-Drop PDF Upload Zone */}
          <section className="rounded-2xl border border-[#FACC15]/40 bg-[#061854]/80 p-5 shadow-xl backdrop-blur-md sm:p-6">
            <div className="mb-4">
              <h2 className="text-base font-extrabold text-white">
                2. Upload {subject || "UTME"} Past Question PDF (Gemini AI
                Extraction)
              </h2>
              <p className="text-xs text-white/70">
                Drop any Physics, Biology, Chemistry, or Mathematics past
                question PDF — Gemini extracts all MCQs, options A–D, answers,
                and worked explanations automatically.
              </p>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => !extracting && fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
                isDragging
                  ? "border-[#FACC15] bg-[#FACC15]/15"
                  : "border-[#FACC15]/45 bg-[#0B2A8F]/35 hover:border-[#FACC15] hover:bg-[#0B2A8F]/55"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handlePdfUpload(file);
                }}
              />

              {extracting ? (
                <>
                  <Loader2 className="mb-3 h-10 w-10 animate-spin text-[#FACC15]" />
                  <p className="text-sm font-bold text-white">
                    Extracting {subject || "UTME"} Questions with Gemini AI...
                  </p>
                  <p className="mt-1 text-xs text-white/70">
                    This may take 10–30 seconds for multi-page PDFs.
                  </p>
                </>
              ) : (
                <>
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FACC15]/15 text-[#FACC15]">
                    <FileUp className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-bold text-white">
                    Drag & drop your {subject || "UTME"} PDF here, or{" "}
                    <span className="text-[#FACC15] underline">
                      browse files
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-white/65">
                    PDF up to 20 MB • Works with Physics, Biology, Chemistry,
                    Mathematics & more
                  </p>
                </>
              )}
            </div>

            {/* Publish Action Bar */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#FACC15]/50 bg-[#0B2A8F]/60 px-4 py-2.5 text-xs font-bold text-[#FACC15] transition hover:bg-[#FACC15]/15"
                >
                  <Plus className="h-4 w-4" />
                  Add Question Manually
                </button>
                {questions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setQuestions([])}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear List
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={publishing || questions.length === 0}
                onClick={handlePublishTest}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#FACC15] px-6 py-3 text-sm font-extrabold text-[#061854] shadow-lg shadow-[#FACC15]/25 transition hover:bg-[#FDE047] disabled:opacity-50"
              >
                {publishing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Rocket className="h-4 w-4" />
                )}
                Publish {subject} Test ({questions.length} Questions)
              </button>
            </div>
          </section>

          {/* Step 3: Editable Preview List */}
          <section className="space-y-4">
            <h2 className="text-base font-extrabold text-white">
              3. Editable Question Preview ({questions.length})
            </h2>

            {questions.length === 0 ? (
              <div className="rounded-2xl border border-white/15 bg-[#061854]/70 p-8 text-center text-sm text-white/65">
                No questions loaded yet. Upload a PDF above or add questions
                manually.
              </div>
            ) : (
              questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-2xl border border-[#FACC15]/30 bg-[#061854]/80 p-5 shadow-lg backdrop-blur-sm"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#FACC15] px-3 py-0.5 text-xs font-black text-[#061854]">
                      Question #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(idx)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-500/10 px-2.5 py-1 text-xs font-bold text-rose-300 transition hover:bg-rose-500/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-white/65 uppercase">
                        Question Text
                      </label>
                      <textarea
                        rows={2}
                        value={q.question}
                        onChange={(e) =>
                          handleUpdateQuestion(idx, {
                            question: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-white/20 bg-[#0B2A8F]/45 px-3 py-2 text-sm text-white outline-none focus:border-[#FACC15]"
                      />
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {OPTION_LETTERS.map((letter, optIdx) => (
                        <div key={letter}>
                          <label className="mb-1 block text-[11px] font-bold text-[#FACC15]">
                            Option {letter}
                          </label>
                          <input
                            type="text"
                            value={q.options[optIdx]}
                            onChange={(e) =>
                              handleUpdateOption(idx, optIdx, e.target.value)
                            }
                            className="w-full rounded-lg border border-white/20 bg-[#0B2A8F]/45 px-3 py-2 text-xs text-white outline-none focus:border-[#FACC15]"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-white/65 uppercase">
                          Correct Answer
                        </label>
                        <select
                          value={q.correctAnswer}
                          onChange={(e) =>
                            handleUpdateQuestion(idx, {
                              correctAnswer: e.target.value as OptionLetter,
                            })
                          }
                          className="w-full rounded-lg border border-[#FACC15]/50 bg-[#0B2A8F] px-3 py-2 text-xs font-bold text-[#FACC15] outline-none"
                        >
                          {OPTION_LETTERS.map((l) => (
                            <option key={l} value={l}>
                              Option {l}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-[11px] font-bold text-white/65 uppercase">
                          Worked Solution / Explanation
                        </label>
                        <input
                          type="text"
                          value={q.explanation}
                          onChange={(e) =>
                            handleUpdateQuestion(idx, {
                              explanation: e.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-white/20 bg-[#0B2A8F]/45 px-3 py-2 text-xs text-white outline-none focus:border-[#FACC15]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </section>
        </div>
      ) : (
        /* STUDENT SUBMISSIONS LOG */
        <section className="rounded-2xl border border-[#FACC15]/40 bg-[#061854]/85 p-5 shadow-xl backdrop-blur-md sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-white">
                Student Participation & Score Log
              </h2>
              <p className="text-xs text-white/70">
                Real-time student completions and scores across all subjects
              </p>
            </div>
            <button
              type="button"
              onClick={loadSubmissions}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-bold text-white hover:border-[#FACC15]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#FACC15] ${
                  loadingSubmissions ? "animate-spin" : ""
                }`}
              />
              Refresh
            </button>
          </div>

          {submissions.length === 0 ? (
            <div className="rounded-xl border border-white/15 bg-[#0B2A8F]/30 p-8 text-center text-sm text-white/65">
              No students have submitted a test yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-white/85">
                <thead className="border-b border-white/15 text-[11px] tracking-wider text-[#FACC15] uppercase">
                  <tr>
                    <th className="py-3 pr-4">Student Name</th>
                    <th className="py-3 pr-4">Email</th>
                    <th className="py-3 pr-4">Subject / Topic</th>
                    <th className="py-3 pr-4">Score</th>
                    <th className="py-3 pr-4">Percentage</th>
                    <th className="py-3">Submitted At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {submissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-white/5">
                      <td className="py-3 pr-4 font-bold text-white">
                        {sub.fullName}
                      </td>
                      <td className="py-3 pr-4 text-white/75">{sub.email}</td>
                      <td className="py-3 pr-4">
                        <span className="rounded-md border border-[#FACC15]/35 bg-[#FACC15]/10 px-2 py-0.5 text-[11px] font-bold text-[#FACC15]">
                          {sub.subject || "Physics"}
                        </span>
                        {sub.topic && (
                          <span className="ml-1.5 text-[11px] text-white/70">
                            {sub.topic}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-semibold">
                        {sub.score} / {sub.totalQuestions}
                      </td>
                      <td className="py-3 pr-4">
                        <span className="rounded-full bg-[#FACC15]/20 px-2.5 py-0.5 font-bold text-[#FACC15]">
                          {sub.percentage}%
                        </span>
                      </td>
                      <td className="py-3 text-white/65">
                        {new Date(sub.submittedAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
