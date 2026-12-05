import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { readActiveTest, writeActiveTest } from "@/lib/storage";
import type { ActiveTest, OptionLetter, QuizQuestion } from "@/types/quiz";

export async function GET() {
  try {
    const activeTest = await readActiveTest();
    if (!activeTest) {
      return NextResponse.json(
        { error: "No active test published yet." },
        { status: 404 }
      );
    }
    return NextResponse.json({
      ...activeTest,
      subject: activeTest.subject || "Physics",
    });
  } catch (err) {
    console.error("Failed to read active test:", err);
    return NextResponse.json(
      { error: "Failed to load active test." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const rawQuestions = Array.isArray(body?.questions) ? body.questions : [];

    if (rawQuestions.length === 0) {
      return NextResponse.json(
        { error: "At least one question is required to publish a test." },
        { status: 400 }
      );
    }

    const validLetters = new Set<OptionLetter>(["A", "B", "C", "D"]);

    const questions: QuizQuestion[] = rawQuestions.map(
      (q: Record<string, unknown>, idx: number) => {
        const opts = Array.isArray(q.options) ? q.options : ["", "", "", ""];
        const letter = String(q.correctAnswer ?? "A")
          .trim()
          .toUpperCase()
          .charAt(0) as OptionLetter;
        return {
          id:
            typeof q.id === "string" && q.id.trim()
              ? q.id.trim()
              : `q-${idx + 1}`,
          question: String(q.question ?? "").trim(),
          options: [
            String(opts[0] ?? "").trim(),
            String(opts[1] ?? "").trim(),
            String(opts[2] ?? "").trim(),
            String(opts[3] ?? "").trim(),
          ],
          correctAnswer: validLetters.has(letter) ? letter : "A",
          explanation: String(q.explanation ?? "").trim(),
        };
      }
    );

    const durationMinutes = Math.max(
      1,
      Math.min(180, Number(body?.durationMinutes) || 15)
    );

    const subject =
      typeof body?.subject === "string" && body.subject.trim()
        ? body.subject.trim()
        : "Physics";

    const topic =
      typeof body?.topic === "string" && body.topic.trim()
        ? body.topic.trim()
        : "General Practice";

    const title =
      typeof body?.title === "string" && body.title.trim()
        ? body.title.trim()
        : `UTME ${subject} Mastery Test: ${topic}`;

    const activeTest: ActiveTest = {
      title,
      subject,
      topic,
      durationMinutes,
      updatedAt: new Date().toISOString(),
      questions,
    };

    await writeActiveTest(activeTest);

    return NextResponse.json({
      success: true,
      test: activeTest,
    });
  } catch (err) {
    console.error("Failed to publish active test:", err);
    return NextResponse.json(
      { error: "Failed to save active test." },
      { status: 500 }
    );
  }
}
