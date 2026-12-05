import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import type { OptionLetter, QuizQuestion } from "@/types/quiz";

export const maxDuration = 60;

function buildExtractionPrompt(subject: string, topic: string): string {
  const subjectInstruction =
    subject && subject.toLowerCase() !== "auto"
      ? `Target Subject: "${subject}".`
      : `Automatically detect the UTME/WAEC/NECO subject (e.g., Physics, Biology, Chemistry, Mathematics, English, etc.) from the PDF.`;

  const topicInstruction =
    topic && topic.trim() && topic.trim().toLowerCase() !== "all topics"
      ? `Focus on extracting all multiple-choice questions on the topic "${topic.trim()}" (if the entire PDF is about this subject/topic, extract every multiple-choice question in the document).`
      : `Extract ALL multiple-choice questions contained in the PDF and infer a concise topic name summarizing them.`;

  return `You are an expert UTME/WAEC/NECO examiner for Impact International Erudition Center (IIEC).
${subjectInstruction}
${topicInstruction}

Strict instructions:
1. Return a JSON object with:
   - detectedSubject: clean subject name (e.g. "Physics", "Biology", "Chemistry", "Mathematics").
   - detectedTopic: concise topic name (e.g. "Motion", "Genetics & Heredity", "Organic Chemistry", "Calculus", or "General Practice").
   - questions: an array of ALL multiple-choice questions extracted, where each item has:
     - id: unique string like "q-1", "q-2", etc.
     - question: the clean question stem (include exam year tag like "(JAMB 2015)" if present, and keep scientific notation, chemical formulas like H₂SO₄, math symbols like √2, π, x², or units like m/s² cleanly formatted).
     - options: an array of EXACTLY 4 strings corresponding to options A, B, C, D WITHOUT leading "A. ", "B. ", "C. ", "D. " prefixes.
     - correctAnswer: one of "A", "B", "C", or "D". Use the PDF's answer key if present; otherwise solve the question accurately.
     - explanation: a concise, clear worked solution or explanation showing the key concept, reaction, formula, or reasoning.
2. Do not skip valid multiple-choice questions in the PDF.
3. Ensure every question has exactly 4 options and a valid correctAnswer ("A", "B", "C", or "D").`;
}

export async function POST(request: Request) {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured. Add your Gemini API key to .env.local and restart the server.",
      },
      { status: 500 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const requestedSubject = String(formData.get("subject") ?? "").trim();
    const requestedTopic = String(formData.get("topic") ?? "").trim();

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a PDF file." },
        { status: 400 }
      );
    }

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      return NextResponse.json(
        { error: "Only PDF files are supported." },
        { status: 400 }
      );
    }

    const maxBytes = 20 * 1024 * 1024; // 20 MB
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: "PDF file exceeds the 20 MB limit." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64Pdf = Buffer.from(arrayBuffer).toString("base64");

    const ai = new GoogleGenAI({ apiKey });

    const candidateModels = ["gemini-3.5-flash", "gemini-3.5-flash-lite"];
    let response = null;
    let lastError: unknown = null;

    for (const modelName of candidateModels) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: [
            {
              role: "user",
              parts: [
                {
                  inlineData: {
                    mimeType: "application/pdf",
                    data: base64Pdf,
                  },
                },
                {
                  text: buildExtractionPrompt(requestedSubject, requestedTopic),
                },
              ],
            },
          ],
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                detectedSubject: { type: Type.STRING },
                detectedTopic: { type: Type.STRING },
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      question: { type: Type.STRING },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      correctAnswer: { type: Type.STRING },
                      explanation: { type: Type.STRING },
                    },
                    required: [
                      "id",
                      "question",
                      "options",
                      "correctAnswer",
                      "explanation",
                    ],
                  },
                },
              },
              required: ["detectedSubject", "detectedTopic", "questions"],
            },
          },
        });
        break;
      } catch (err) {
        lastError = err;
      }
    }

    if (!response) {
      throw lastError instanceof Error
        ? lastError
        : new Error("Gemini failed to process the PDF.");
    }

    const rawText = response.text?.trim();
    if (!rawText) {
      return NextResponse.json(
        { error: "Gemini returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText);
    const rawQuestions = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.questions)
      ? parsed.questions
      : null;

    if (!rawQuestions) {
      return NextResponse.json(
        { error: "Gemini response did not contain a valid questions array." },
        { status: 502 }
      );
    }

    const validLetters = new Set<OptionLetter>(["A", "B", "C", "D"]);

    const questions: QuizQuestion[] = rawQuestions
      .map((item: Record<string, unknown>, idx: number): QuizQuestion | null => {
        const rawOptions = Array.isArray(item.options) ? item.options : [];
        if (rawOptions.length < 4 || typeof item.question !== "string") {
          return null;
        }
        const cleanedOptions = rawOptions.slice(0, 4).map((opt) =>
          String(opt ?? "")
            .replace(/^[A-Da-d][\.\)]\s*/, "")
            .trim()
        ) as [string, string, string, string];

        const rawLetter = String(item.correctAnswer ?? "A")
          .trim()
          .toUpperCase()
          .charAt(0) as OptionLetter;
        const correctAnswer: OptionLetter = validLetters.has(rawLetter)
          ? rawLetter
          : "A";

        return {
          id:
            typeof item.id === "string" && item.id.trim()
              ? item.id.trim()
              : `q-${idx + 1}`,
          question: item.question.trim(),
          options: cleanedOptions,
          correctAnswer,
          explanation:
            typeof item.explanation === "string"
              ? item.explanation.trim()
              : "",
        };
      })
      .filter((q: QuizQuestion | null): q is QuizQuestion => q !== null);

    const detectedSubject =
      typeof parsed?.detectedSubject === "string" &&
      parsed.detectedSubject.trim()
        ? parsed.detectedSubject.trim()
        : requestedSubject && requestedSubject.toLowerCase() !== "auto"
        ? requestedSubject
        : "General Science";

    const detectedTopic =
      typeof parsed?.detectedTopic === "string" && parsed.detectedTopic.trim()
        ? parsed.detectedTopic.trim()
        : requestedTopic || "General Practice";

    return NextResponse.json({
      questions,
      count: questions.length,
      fileName: file.name,
      detectedSubject,
      detectedTopic,
    });
  } catch (err: unknown) {
    console.error("Gemini extraction error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to extract questions from PDF.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
